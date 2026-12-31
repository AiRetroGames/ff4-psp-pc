/* scrolling: what every dot is, picture after picture; and every window shape */
play(null);step(function(){fullLook(true);H.hour(9);},1);step(function(){},200);step(function(){loadState(1);},40);
for(var i=0;i<60;i++)(function(i){step(function(){H.force(B.right);},1);step(function(){H.raw('w'+(100+i)+'.pgm',true);log('W'+(100+i)+' '+H.lightSay());},1);})(i);
tap('right',200,40);
for(i=0;i<8;i++)tap('up',20,8);
for(i=0;i<70;i++)(function(i){step(function(){H.force(i<35?B.up:B.right);},1);step(function(){H.raw('q'+(100+i)+'.pgm',true);log('T'+(100+i)+' '+H.lightSay());},1);})(i);
[17.6,23,12].forEach(function(h,k){for(var s=0;s<3;s++)(function(s){step(function(){H.force(0);OPT.shape=s;OPT.stats=(s+k)%2===1;H.hour(h);},4);step(function(){H.shot('p-s'+k+s+'.bmp');},3);})(s);});
