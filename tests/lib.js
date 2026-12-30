/* small helpers for the tests that run inside the program */
var ISO='@GAME@/Final Fantasy IV - The Complete Collection (USA) (En,Ja,Fr).iso';
var log=function(s){H.log(String(s));},Q=[],W=0,A0=0;
function step(f,w){Q.push([f,w||1]);} function shot(n){step(function(){H.shot('p-'+n+'.bmp');},2);}
function until(f,n,what){step(function(){A0=H.now();},1);Q.push([function(){if(!f()){if(H.now()-A0<(n||30))return true;{log('TIMEOUT '+(what||f));H.quit();return;}}},1]);}
function testFrame(){if(W-->0)return;if(!Q.length){H.quit();return;}var q=Q[0],r;try{r=q[0]();}catch(e){log('STEP FAILED '+e+' '+e.stack);H.quit();return;}if(r===true)return;Q.shift();W=q[1];}
function openGame(){step(function(){takeFile({name:'x.iso',path:ISO,size:880771072});},3);until(function(){return !A.wait;},30,'open');step(function(){if(!S.g)log('NOT OPEN '+JSON.stringify(A.toast));});}
function hex(b){return Array.from(b).map(function(x){return(x<16?'0':'')+x.toString(16);}).join('');}
function fileText(p){var f=H.openPath(p);return f&&f.data?H.fromUtf8(f.data):null;}
