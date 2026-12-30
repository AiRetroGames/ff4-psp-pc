var AREAS=typeof WHAT==='undefined'?['CN_baron_town']:WHAT;
openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');step(function(){H.mouse(0,0,0);S.area=AREAS[0];go('maps');},60);
AREAS.forEach(function(a){var t;step(function(){if(typeof TPA!=='undefined'){TPA={};TPT=H.now();}S.area=a;S.map=null;S.mode='paint';S.ptab='decor';t=H.now();redraw();},20);
step(function(){log(a+' '+(H.now()-t).toFixed(1)+'s');if(typeof TPA!=='undefined')Object.keys(TPA).sort(function(a,b){return TPA[b]-TPA[a];}).slice(0,16).forEach(function(k){log('   '+k+' '+TPA[k].toFixed(2));});},1);});shot('decor');shot('decor');
