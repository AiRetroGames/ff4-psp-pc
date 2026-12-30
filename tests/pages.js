openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');
step(function(){A.toast=null;go("keys");},4);shot("x");shot("x");WHICH.forEach(function(p){var t;step(function(){t=H.now();go(p);},25);until(function(){return !A.wait;});step(function(){log('page '+p+' '+(H.now()-t).toFixed(1)+'s');},60);shot(p);shot(p);});
