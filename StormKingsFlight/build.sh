#!/bin/sh
set -eu
cd "$(dirname "$0")"
obj=$(mktemp)
trap 'rm -f "$obj"' EXIT
"${ZIG:-zig}" c++ -std=c++17 -O3 -Wno-c++11-narrowing -fno-exceptions -fno-rtti -fno-math-errno -target wasm32-freestanding -nostdlib -mbulk-memory -c engine/north.cpp -o "$obj"
"${ZIG:-zig}" wasm-ld --no-entry --allow-undefined --export-memory --export=__wasm_call_ctors --strip-all "$obj" -o dist/north.wasm
