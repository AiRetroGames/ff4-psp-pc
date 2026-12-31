H.write('ff-options.json',JSON.stringify({volume:70,filter:2,light:{on:1}}));
play(null);step(function(){log('new game takes: vol '+OPT.volume+' filter '+OPT.filter+' keys '+OPT.keys.length);},1);
step(function(){OPT.volume=30;OPT.filter=3;OPT.keys[0]=H.keyCode('B');setSide(4);setRace(true);log('A set '+H.readText('save-1-options.json').length);},1);
step(function(){newSave('Second');},1);until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},30,'second');
step(function(){log('B vol '+OPT.volume+' filter '+OPT.filter+' side '+OPT.side+' race '+OPT.race+' key '+(OPT.keys[0]===H.keyCode('X')));OPT.volume=90;setSide(1);},1);
step(function(){openSave(saves().list.filter(function(c){return c.id===1;})[0]);},1);until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},30,'first again');
step(function(){log('A vol '+OPT.volume+' filter '+OPT.filter+' side '+OPT.side+' race '+OPT.race+' key B '+(OPT.keys[0]===H.keyCode('B')));openSave(null);},1);until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},30,'none');
step(function(){log('none vol '+OPT.volume+' filter '+OPT.filter+' side '+OPT.side+' race '+OPT.race);var g=JSON.parse(H.readText('ff-options.json'));log('own file vol '+g.volume+' filter '+g.filter+' disc '+!!g.disc+' light '+g.light);},1);
