#!/bin/bash
# ui.sh names... : make setups with a mouse (tests/<name>.js on top of mouse.js), several at once
D=$(cd "$(dirname "$0")/.." && pwd); for n in $*; do (cat $D/tests/lib.js $D/tests/mouse.js $D/tests/$n.js > $D/out/cmp/one-$n.js; S=${S:-100} PRE=../warm/ff-pots.dat bash $D/tests/run.sh $D/out/cmp/one-$n.js $n 2>&1 | grep -v "^tail" | sed "s/^/$n: /"; cp $D/run/t-$n/ui*.json $D/tests/setups/ 2>/dev/null) & done; wait
