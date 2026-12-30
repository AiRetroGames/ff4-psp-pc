openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');step(function(){},100);step(function(){log('UP');},1);
