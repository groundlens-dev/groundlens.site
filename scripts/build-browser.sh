#!/usr/bin/env bash
# Requires Rust with wasm32-unknown-unknown and wasm-bindgen-cli 0.2.128.
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
out="$root/public/engine/v7.0.1"
sha=b3b7bd4e4d33ac4bc919656771801a98e0e0d28d
[[ "$(wasm-bindgen --version)" == "wasm-bindgen 0.2.128" ]]
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
git init -q
git fetch --depth 1 https://github.com/groundlens-dev/groundlens.git "$sha"
git checkout -q --detach "$sha"
git apply --unidiff-zero "$root/scripts/browser.patch"
cargo build --locked --target wasm32-unknown-unknown -p groundlens --release
wasm-bindgen --target web --out-dir web target/wasm32-unknown-unknown/release/groundlens.wasm
cp LICENSE web/groundlens.js web/groundlens_bg.wasm "$out/"
cd "$root"
node scripts/test-browser.mjs
