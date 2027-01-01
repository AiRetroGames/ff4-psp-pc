#!/bin/bash
# run.sh <test.js> [name]: runs a test inside the program, hidden and silent, in a folder of its own. ISO = the player's disc (only read)
D=$(cd "$(dirname "$0")/.." && pwd); T=$(cd "$(dirname "$1")" && pwd)/$(basename $1); R=${RUN:-$D/run}/t-${2:-$(basename $1 .js)}; mkdir -p "$R"; cp -u "${EXE:-$D/out/win/Final Fantasy IV Complete Collection.exe}" "$R/ff4t.exe"; cd "$R"; rm -f p-*.bmp p-*.png ff-log.txt; [ -n "$KEEP" ] || rm -rf ff-* save-*
G=${FF4_GAME:?set FF4_GAME to the folder of your own disc file}; sed "s#@GAME@#$(cygpath -m "$G")#g; s#@ROOT@#$(cygpath -m "$D")#g" "$T" > test.js; T=$(cygpath -w "$R/test.js"); [ -n "$PRE" ] && cp -r $PRE .
FF_TEST="$T" FF_HIDE=1 SDL_AUDIODRIVER=dummy timeout ${S:-55} ./ff4t.exe; echo "exit $?"; tail -${N:-60} ff-log.txt | cut -c1-${W:-600}
for f in p-*.bmp; do [ -f $f ] && python -c "from PIL import Image;import sys;Image.open(sys.argv[1]).save(sys.argv[1][:-3]+'png')" $f && rm $f; done; ls p-*.png 2>/dev/null | tr '\n' ' '
