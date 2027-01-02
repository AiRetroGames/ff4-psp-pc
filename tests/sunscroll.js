/* scrolling: what every dot is, picture after picture (sunscroll.py looks for dots that change their kind). Save 01-worldmap-baron */
var TOUR=['town_kaipo_01','town_mist_01','cave1_antlion_03','castle1_fabul_01'];
var to={},ids={},w;
play(null);load(1);step(function(){H.mouse(0,0,0);setSun('cycle');A.toast=null;H.saveState('walk.st',spotWords());w=S.w;for(var m=0;m<900;m++){var f='';try{f=w.mapFile(m);}catch(e){break;}f=(f||'').toLowerCase().replace(/\.cn2$/,'');if(f&&ids[f]===undefined)ids[f]=m;}
  for(var q=0;q<900;q++){var L;try{L=w.exits(q);}catch(e){break;}L.forEach(function(e){if(!to[e.target])to[e.target]=[e.x,e.y];});}w.entrances().forEach(function(e){if(!to[e.map]){var d=w.v(0x2BF808+28*e.id);to[e.map]=[w.elf[d+4],w.elf[d+8]];}});},2);
TOUR.forEach(function(f){var m;step(function(){m=ids[f];if(/^m-?\d/.test(f)){var q=f.slice(1).split(',');m=+q[0];if(q[1])to[m]=[+q[1],+q[2]];}if(m===undefined){log('no map '+f);return;}for(var k=0;k<900&&!to[m];k++){try{if(w.mapFile(k).toLowerCase().replace(/\.cn2$/,'')===f&&to[k])m=k;}catch(e){break;}}if(!to[m])to[m]=[8,8];H.loadState('walk.st');},30);
  step(function(){if(m===undefined)return;for(var k=0;k<40;k++)H.poke(0x08804000+0x2BF808+28*k,new Uint8Array([m&255,m>>8&255,m<0?255:0,m<0?255:0,to[m][0],0,0,0,to[m][1],0,0,0]));},4);tap('right',220,40);
  ['down','right','left'].forEach(function(d,j){for(var i=0;i<16;i++)(function(i){step(function(){H.force(B[d]);},1);step(function(){var n='abcd'[TOUR.indexOf(f)]+(100+j*16+i);H.raw(n+'.raw',true);log('T '+n+' '+H.lightSay());},1);})(i);});});
