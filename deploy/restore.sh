#!/usr/bin/env bash
# Replaces the live database with a backup. The replaced database is kept as
# <name>_before_restore until the next restore.
set -euo pipefail
backup_file=$(realpath "${1:?Usage: deploy/restore.sh <backup-file>}")
cd "$(dirname "$0")/.."

mkdir -p backups
exec 9> backups/lock
flock --nonblock 9 || { echo "A deployment or restore is already running."; exit 1; }

read -rp "Replace the live database with $backup_file? Type yes: " answer
[[ $answer == yes ]] || { echo "Cancelled."; exit 1; }

# Load the backup next to the live database first, so a broken file changes nothing.
docker compose exec -T postgres sh -c '
  dropdb --if-exists -U "$POSTGRES_USER" restoring &&
  createdb -U "$POSTGRES_USER" restoring &&
  pg_restore -U "$POSTGRES_USER" -d restoring --no-owner --exit-on-error' < "$backup_file"

# Stop the frontend too: its health check must start over to cover the new database.
docker compose stop frontend backend
docker compose exec -T postgres sh -c '
  dropdb --if-exists -U "$POSTGRES_USER" "${POSTGRES_DB}_before_restore" &&
  psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
    -c "ALTER DATABASE \"$POSTGRES_DB\" RENAME TO \"${POSTGRES_DB}_before_restore\"" \
    -c "ALTER DATABASE restoring RENAME TO \"$POSTGRES_DB\""' < /dev/null
docker compose up --detach --wait --wait-timeout 300
echo "Restored $backup_file"
