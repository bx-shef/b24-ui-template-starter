#!/usr/bin/env bash
# Build only in an isolated checkout. Never run this step with deployment secrets.
set -euo pipefail
revision=$(git rev-parse HEAD)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/app"
git archive "$revision" | tar -x -C "$tmp/app"
(
  cd "$tmp/app"
  cp examples/vibe/DealList.vue app/pages/vibe.vue
  cp examples/vibe/b24.get.ts server/api/b24.get.ts
  # The portal catalog opens /, while the OAuth application opens /vibe.
  cp app/pages/vibe.vue app/pages/index.vue
  npm ci --include=dev
  npm run build
)
test ! -L vibe-dist
mkdir -p vibe-dist
# Replace only the previous generated output. Never merge stale files.
if [[ -e vibe-dist/.revision ]]; then mv vibe-dist "$tmp/previous"; else rmdir vibe-dist; fi
echo "$revision" > "$tmp/app/.output/.revision"
mv "$tmp/app/.output" vibe-dist
