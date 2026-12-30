#!/bin/bash
# same.sh "names" "names" ...: each group in a program of its own, at the same time
D=$(cd "$(dirname "$0")/.." && pwd); rm -f $(for n in $*; do echo $D/out/cmp/pc-$n.bps; done); i=0; for g in "$@"; do i=$((i+1)); echo $g > $D/out/cmp/todo-$i.txt; (echo "var PART='todo-$i.txt';"; cat $D/tests/states.js $D/tests/lib.js $D/tests/same.js) > $D/out/cmp/s$i.js; S=${S:-110} bash $D/tests/run.sh $D/out/cmp/s$i.js same$i > $D/out/cmp/s$i.txt 2>&1 & done; wait
for k in $(seq $i); do cat $D/out/cmp/s$k.txt; done
for n in $*; do [ -f $D/out/cmp/pc-$n.bps ] && echo "$n patch $(stat -c %s $D/out/cmp/pc-$n.bps):$(sha256sum $D/out/cmp/pc-$n.bps | cut -c1-16) web $(python -c "import json;print(json.load(open(r'$(cygpath -w $D/out/cmp/web-$n.json)')).get('bps'))")"; done
