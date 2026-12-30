#!/bin/bash
# pages.sh <window size> pages...   e.g. pages.sh 1200x768 maps items
D=$(cd "$(dirname "$0")/.." && pwd); z=$1; shift; n=pg-$1; (echo "var WHICH='$*'.split(' ');"; cat $D/tests/lib.js $D/tests/pages.js) > $D/out/cmp/$n.js; FF_WINSIZE=${z/x/,} PRE=../warm/ff-pots.dat bash $D/tests/run.sh $D/out/cmp/$n.js $n 2>&1 | grep -v "^tail"
