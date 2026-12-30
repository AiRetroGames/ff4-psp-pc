var log=function(s){H.log(String(s));},Q=[],W=0;
function step(f,w){Q.push([f,w||1]);} function shot(n){step(function(){H.shot('p-'+n+'.bmp');},2);}
function until(f,n){step(function(){A.t0=H.now();},1);Q.push([function(){if(!f()&&H.now()-A.t0<(n||30))return true;log('  waited '+(H.now()-A.t0).toFixed(2)+'s');},1]);}
function testFrame(){if(W-->0)return;if(!Q.length){H.quit();return;}var q=Q[0],r=q[0]();if(r===true)return;Q.shift();W=q[1];}
var ISO='@GAME@/'+'Final Fantasy IV - The Complete Collection (USA) (En,Ja,Fr).iso';
shot('welcome');
step(function(){A.t1=H.now();takeFile({name:'x.iso',path:ISO,size:H.openPath(ISO).size});},3);
until(function(){return !A.wait;});
step(function(){log('open '+(H.now()-A.t1).toFixed(2)+' page '+A.page+' g '+!!S.g+' w '+!!S.w+' toast '+JSON.stringify(A.toast));},20);
shot('saves');
step(function(){newSave('Tester');},1);until(function(){return H.isOn()&&H.ready()&&!A.wait;});
step(function(){log('on '+H.isOn());},200);shot('game');
