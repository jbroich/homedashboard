#!/usr/bin/env bash
# Writes a database backup to backups/, keeps the newest five, and prints its path.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."

mkdir -p backups
backup_file="backups/homedashboard-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$backup_file.partial"
mv "$backup_file.partial" "$backup_file"

ls -1t backups/homedashboard-*.dump | tail -n +6 | xargs -r rm --
echo "$backup_file"
