#!/bin/bash
# pl.sh <saves folder> <test>... : play tests, at the same time
D=$(cd "$(dirname "$0")/.." && pwd); V=$1; shift; for n in $*; do (cat $D/tests/states.js $D/tests/lib.js $D/tests/play.js $D/tests/$n.js > $D/out/cmp/one-$n.js; S=${S:-100} PRE="../saves/$V/save-1-psp ../warm/ff-pots.dat" bash $D/tests/run.sh $D/out/cmp/one-$n.js $n 2>&1 | grep -v "^tail" | sed "s/^/$n: /") & done; wait
