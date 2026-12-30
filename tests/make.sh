#!/bin/bash
cd "$(dirname "$0")/.."; export TMP=$(cygpath -w $PWD/tmp) TEMP=$(cygpath -w $PWD/tmp); python tools/build_tool.py tooldata/live.html app/logic >/dev/null && make -j16 out/win/app.done 2>&1 | grep -i "error" | head; for f in app/*.js; do node --check $f || echo BAD $f; done
