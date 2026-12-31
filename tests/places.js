/* pictures of chosen places at chosen hours. AT = [[map number, file name, x, y, [hours]], ...], in memory only */
var BASE=0x08804000;
play(null);step(function(){fullLook(true);H.hour(9);},1);load(1);step(function(){saveState(1);},60);
AT.forEach(function(a){step(function(){loadState(1);},30);step(function(){for(var k=0;k<40;k++)H.poke(BASE+0x2BF808+28*k,new Uint8Array([a[0]&255,a[0]>>8,0,0,a[2],0,0,0,a[3],0,0,0]));},4);tap('right',260,40);
  a[4].forEach(function(h){step(function(){H.hour(h);A.toast=null;},6);step(function(){log(a[1]+' '+h+' '+H.lightSay().replace(/^.*name/,''));H.shot('q-'+a[1]+'-'+h+'.bmp');},2);});});
