#!/usr/bin/env bash
# Deploys the newest commit on main once its images are published.
# Returns to the previous version if the new one does not become healthy.
set -euo pipefail
cd "$(dirname "$0")/.."

failed_version_file=backups/failed-version

switch_to_version() {
  local commit=$1 image_tag=$2
  git checkout --quiet --detach "$commit" &&
    sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$image_tag/" .env &&
    docker compose up --detach --wait --wait-timeout 300
}

remove_old_images() {
  docker image ls --format '{{.Repository}}:{{.Tag}}' |
    grep -E '/homedashboard-(backend|frontend):' |
    grep -v -e ":$1\$" -e ":$2\$" |
    xargs -r docker image rm || true
}

main() {
  mkdir -p backups
  exec 9> backups/lock
  flock --nonblock 9 || { echo "A deployment or restore is already running."; exit 0; }

  git fetch --quiet origin main
  local new_version previous_commit previous_image_tag
  new_version=$(git rev-parse origin/main)
  previous_commit=$(git rev-parse HEAD)
  previous_image_tag=$(sed -n 's/^IMAGE_TAG=//p' .env)

  if [[ $new_version == "$previous_image_tag" ]]; then
    exit 0
  fi
  if [[ $new_version == "$(cat "$failed_version_file" 2>/dev/null)" ]]; then
    exit 0
  fi
  if ! IMAGE_TAG=$new_version docker compose pull --quiet backend frontend; then
    echo "Could not pull the images for $new_version yet. Trying again later."
    exit 0
  fi

  local backup_file
  backup_file=$(deploy/backup.sh) || { echo "The backup failed. Nothing was deployed."; exit 1; }
  echo "Backup: $backup_file"
  echo "Deploying $new_version"
  if switch_to_version "$new_version" "$new_version"; then
    remove_old_images "$new_version" "$previous_image_tag"
    echo "Deployed $new_version"
    exit 0
  fi

  echo "$new_version is not healthy. Returning to $previous_image_tag."
  docker compose logs --tail 50 backend || true
  echo "$new_version" > "$failed_version_file"
  switch_to_version "$previous_commit" "$previous_image_tag"
  exit 1
}

main
