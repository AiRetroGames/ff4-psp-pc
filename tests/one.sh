#!/bin/bash
# one.sh <test> : lib + test
D=$(cd "$(dirname "$0")/.." && pwd); cat $D/tests/states.js $D/tests/lib.js $D/tests/$1.js > $D/out/cmp/one-$1.js; PRE=${PRE:-../warm/ff-pots.dat} bash $D/tests/run.sh $D/out/cmp/one-$1.js $1 2>&1 | grep -v "^tail"
