/* the program's own build of each setup against out/cmp/web-<name>.json. Names come from out/cmp/todo-<FF part>.txt */
var DIR='@ROOT@/', R='@ROOT@/out/cmp/';
openGame();
var names=(fileText(R+PART)||'').trim().split(/\s+/);
names.forEach(function(n){var b=null,t=0;
 step(function(){t=H.now();var st=STATES[n]||JSON.parse(fileText(DIR+'tests/setups/'+n+'.json'));build(mergeState(st),function(x){b=x||{bad:1};});if(!b&&!A.wait)b={bad:2};},3);
 until(function(){return b;},200,'build '+n);
 step(function(){var w=JSON.parse(fileText(R+'web-'+n+'.json')||'{}');if(!b||b.bad){log(n+' NO BUILD '+JSON.stringify(A.toast)+' web: '+(w.msg||''));return;}
  var L=b.reps.map(function(r){return [r.path||'',r.at,r.bytes.length,hex(H.hash(256,r.bytes)).slice(0,16)].join(':');}),W0=w.reps||[],bad=[];L.forEach(function(x,i){if(x!==W0[i])bad.push(x+' <> '+W0[i]);});
  b.reps.forEach(function(r,i){if(L[i]!==W0[i]&&/title|PAC1/.test(r.path||''))H.write('raw-pc-'+n+'-'+r.at+'.bin',r.bytes);});
  log(n+(L.length===W0.length&&!bad.length?' SAME ':' DIFFERENT ')+L.length+' parts, web '+W0.length+', '+(b.took||0).toFixed(1)+'s '+bad.slice(0,8).join('\n   '));b.reps.length&&H.savePatch(R+'pc-'+n+'.bps',b.reps,b.size,T.tool);A.wait={t:'x',job:true,done:function(j){if(!j.ok)log(n+' patch failed '+j.err);}};},2);
 until(function(){return !A.wait;},120,'patch');
});
