#!/bin/sh
# Builds dist/: the WebAssembly module, the loader and the demo page.
# Needs LLVM's clang and wasm-ld: brew install llvm lld
set -eu
cd "$(dirname "$0")/.."
LLVM=${LLVM:-/opt/homebrew/opt/llvm/bin}
export PATH="$HOME/.blood/bin:$LLVM:$PATH"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/opt/lld/bin/wasm-ld}"
mkdir -p dist
blood build packages/web --target wasm32-unknown-unknown --emit cdylib --release --opt z --lto full ${1:+"$@"} -o dist/pele.wasm
cp web/pele.js web/index.html dist/
ls -l dist
