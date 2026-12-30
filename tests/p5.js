play('mild');load(3);shot('a');findFight();shot('b');winFight();shot('c');tap('triangle',90);shot('d');
step(function(){log('saved list');H.mouse(0,0,0);park();},5);step(function(){H.stop();openSave(saves().list[0]);},5);until(function(){return H.ready()&&!A.wait&&playing();},40,'go on');step(function(){},60);step(function(){log((A.toast&&A.toast.t)+' '+pos());},1);shot('e');
