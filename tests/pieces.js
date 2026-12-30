/* the C++ finder of single things against the tool's own, on the real rooms: every value */
var good=0,bad=0,tj=0,tf=0,F0=FF4PIECES.scan;
function eqA(a,b){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
FF4PIECES.scan=function(R){var t=H.now(),a=FF4PIECES.scanJs(R);tj+=H.now()-t;t=H.now();var b=F0(R);tf+=H.now()-t;
var k=['F','lab','kind','bg','reach'].filter(function(k){return !eqA(a[k],b[k]);});if(JSON.stringify(a.comps)!==JSON.stringify(b.comps))k.push('comps '+a.comps.length+' '+b.comps.length);if(k.length){bad++;log('BAD '+S.area+' '+R.w+'x'+R.h+' '+k);}else good++;return b;};
var cg=0,cb=0,C0=H.cut,seenC={};H.cut=function(b,f){var m=C0(b,f),i,x=[],y=[];if(cg+cb<1500){for(i=0;i<1024;i++){x.push([b[i*3],b[i*3+1],b[i*3+2]]);y.push([f[i*3],f[i*3+1],f[i*3+2]]);}if(eqA(m,FF4POTS.cutMaskJs(x,y)))cg++;else cb++;}return m;};
openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');step(function(){H.mouse(0,0,0);go("maps");},60);
var L=[],i=0,end;step(function(){L=T.areas().filter(function(a,k){return k%PARTS[1]===PARTS[0];});end=H.now()+40;log(L.length+' places');},1);
for(var z=0;z<60;z++)step(function(){if(i>=L.length||H.now()>end)return;S.area=L[i++];S.map=null;S.mode='paint';redraw();},6);
step(function(){log(good+' rooms the same, '+bad+' different; '+cg+' cut-outs the same, '+cb+' different; '+i+' places; script '+tj.toFixed(1)+'s, C++ '+tf.toFixed(2)+'s');},1);
