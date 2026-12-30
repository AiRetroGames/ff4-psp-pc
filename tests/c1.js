play(null);load(1);
function hold(n,bits,fr){step(function(){PX=X();PY=Y();H.force(bits);},fr);step(function(){log(n+': moved '+(X()-PX)+','+(Y()-PY)+' in '+fr);H.force(0);},40);}
tap('right',200,40);hold('up',B.up,50);hold('down',B.down,50);hold('circle+up',B.up|B.circle,50);hold('circle+down',B.down|B.circle,50);hold('square+up',B.up|B.square,50);hold('square+down',B.down|B.square,50);
tap('l',90);shot('l');tap('r',90);shot('r');tap('square',60);shot('sq');
