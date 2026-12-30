/* files: the ISO and the patch the program saves, read back in */
var O='@ROOT@/out/files/',R0;play('edits');step(function(){H.mouse(0,0,0);build(S.st,function(b){R0=b;});},10);until(function(){return R0;},30,'build');
step(function(){log('iso '+H.saveDisc(O+'me.iso',R0.reps,R0.size));},1);until(function(){var j=H.job();return !j||j.done;},60,'iso');step(function(){log('patch '+H.savePatch(O+'me.bps',R0.reps,R0.size,T.tool));},1);until(function(){var j=H.job();return !j||j.done;},60,'bps');
step(function(){H.write('x.json',JSON.stringify(S.st,null,1));var c=seedMake('Test',S.st),r=seedRead(c);log('code '+c.length+' letters, '+(keyOf(mergeState(r.s))===keyOf(S.st)?'same setup':'DIFFERENT'));
['','FF4PC-abc',c.slice(0,-9),'hello'].forEach(function(x){try{seedRead(x);log('BAD CODE TAKEN '+x);}catch(e){log('refused: '+e.message);}});
var st=copy(S.st);replaceMain(T.fresh());log('fresh '+changeCount());takeSettings(H.utf8(JSON.stringify(st)));log('settings file: '+changeCount()+' '+(keyOf(S.st)===keyOf(st)?'same':'DIFFERENT')+' '+A.toast.t);replaceMain(T.fresh());
takeFile({name:'me.bps',size:1,data:H.openPath(O+'me.bps').data});log(JSON.stringify(A.wait));},1);until(function(){return !A.wait&&H.isOn()&&H.ready();},60,'open patch');step(function(){log(A.toast.t+' run '+A.run.name);},30);load(1);shot('a');
step(function(){['a.zip','a.cso','a.rom'].forEach(function(n){takeFile({name:n,size:5,data:new Uint8Array(5)});log(n+': '+A.toast.t);});},1);
