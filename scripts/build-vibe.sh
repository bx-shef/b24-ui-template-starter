#!/usr/bin/env bash
# Build only in an isolated checkout. Never run this step with deployment secrets.
set -euo pipefail
sdk_sha=d93637ac2bbd21cd219e3118857c42556efb5dca
revision=$(git rev-parse HEAD)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/app"
git archive "$revision" | tar -x -C "$tmp/app"
git init -q "$tmp/sdk"
git -C "$tmp/sdk" fetch --quiet --depth=1 https://github.com/bx-shef/b24-js-sdk.git "$sdk_sha"
git -C "$tmp/sdk" checkout --quiet --detach "$sdk_sha"
(
  cd "$tmp/sdk"
  pnpm --filter @bxshefby/b24jssdk --filter . install --ignore-scripts --frozen-lockfile
  pnpm --filter @bxshefby/b24jssdk run build
  pnpm --dir packages/jssdk --config.ignore-scripts=true pack --pack-destination "$tmp"
)
(
  cd "$tmp/app"
  cp -R "$tmp/sdk/examples/vibe-starter/app" "$tmp/sdk/examples/vibe-starter/server" .
  # The portal catalog opens /, while the OAuth application opens /vibe.
  cp app/pages/vibe.vue app/pages/index.vue
  npm ci --include=dev
  npm install --no-save --ignore-scripts "$tmp"/bxshefby-b24jssdk-*.tgz
  npm run build
)
echo "SDK $sdk_sha"
test ! -L vibe-dist
mkdir -p vibe-dist
# Replace only the previous generated output. Never merge stale files.
if [[ -e vibe-dist/.revision ]]; then mv vibe-dist "$tmp/previous"; else rmdir vibe-dist; fi
echo "$revision" > "$tmp/app/.output/.revision"
mv "$tmp/app/.output" vibe-dist
