var TOUR=['town_baron','town_mist','town_troia','castle1_damcyan','castle1_ta','mountain_new','town_ta','town_lode','castle1_eblan'];
/* a walk to every place under the open sky: the way into Baron leads somewhere else each time (in memory only). TOUR = names, or a piece of one */
function pic(n){step(function(){H.raw('k-'+n+'.pgm',true);H.raw('r-'+n+'.ppm');log(n+' '+pos()+' | '+H.lightSay().replace(/^.*scene/,'scene'));H.shot('p-'+n+'.bmp');},2);}
function hr(h){step(function(){H.hour(h);},4);}
var BASE=0x08804000,WANT=[],HRS=[9,15,18,23];
play(null);step(function(){setSun('cycle');H.hour(9);},1);step(function(){setSun('cycle');H.hour(10);},1);toTitle();tap('right',60);tap('right',60);tap('cross',300);tap('right',120);tap('cross',300);tap('cross',300);for(var i=0;i<30;i++)tap('cross',160);step(function(){log('here '+pos());},1);step(function(){saveState(1);
  var w=S.w,to={};for(var m=0;m<900;m++){var f;try{f=w.mapFile(m).toLowerCase();}catch(e){break;}if(!f)continue;for(var q=0;q<900;q++){var L;try{L=w.exits(q);}catch(e){break;}L.forEach(function(e){if(e.target===m&&!to[m])to[m]=[e.x,e.y];});}
    if(!to[m])w.entrances().forEach(function(e){if(e.map===m&&!to[m]){var d=w.v(0x2BF808+28*e.id);to[m]=[w.elf[d+4],w.elf[d+8]];}});}
  var seen={};for(m=0;m<900;m++){try{f=w.mapFile(m).toLowerCase();}catch(e){break;}f=f.replace(/\.cn2$/,'');if(!f||seen[f]||!to[m]||!TOUR.some(function(t){return f.indexOf(t)===0;}))continue;seen[f]=1;WANT.push([m,f,to[m]]);}
  log(WANT.length+' places: '+WANT.map(function(x){return x[0]+' '+x[1]+' '+x[2];}).join('; '));
  var i=0;WANT.forEach(function(x,i){step(function(){loadState(1);},30);step(function(){H.poke(BASE+2969488-0xC0,new Uint8Array([x[0]&255,x[0]>>8,0,0,x[2][0],0,0,0,x[2][1],0,0,0]));},4);tap('right',260,110);var h=HRS[i%4];hr(h);pic(x[1]);});
},60);
