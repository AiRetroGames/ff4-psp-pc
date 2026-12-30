#!/bin/bash
# The PSP inside the program: fetches PPSSPP 2.0.2, puts our small changes on it (tools/core.patch) and builds it in core/.
# Needs git, cmake, ninja and a MinGW-w64 gcc (WinLibs 16 was used). Then: make SDL=<SDL2-devel mingw>/x86_64-w64-mingw32
set -e; cd "$(dirname "$0")/.."; R=ref/ppsspp
if [ ! -d $R ]; then mkdir -p ref; git clone --depth 1 --branch v2.0.2 --recurse-submodules --shallow-submodules https://github.com/hrydgard/ppsspp.git $R; git -C $R apply "$PWD/tools/core.patch"; fi
W=$(cygpath -m "$PWD" 2>/dev/null || pwd); F="-ffile-prefix-map=$W/="
cmake -S $R -B core -G Ninja -DCMAKE_BUILD_TYPE=Release -DLIBRETRO=ON -DUSE_DISCORD=OFF -DUSE_MINIUPNPC=OFF -DCMAKE_C_COMPILER=gcc -DCMAKE_CXX_COMPILER=g++ -DCMAKE_C_FLAGS="$F" -DCMAKE_CXX_FLAGS="$F"
ninja -C core -k 0 -j ${JOBS:-16} ppsspp_libretro || true   # its own last step (a dll) may fail; only the parts are used
mkdir -p nomani; [ -f nomani/default-manifest.o ] || echo "" | gcc -c -x c - -o nomani/default-manifest.o   # the program has a manifest of its own
ls core/lib/libCore.a
