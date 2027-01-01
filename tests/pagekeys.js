var PG=['rules','rnd','items','heroes','monsters','text','title','save','video','sound','controls','race','keys','about','saves','maps'],RES={};
function at(){return H.navAt();}
function press(k){step(function(){if(MODE==='key')H.navKey(k,1);else H.virtualPad({u:11,d:12,l:13,r:14,a:0,b:1}[k],1);},3);step(function(){if(MODE==='key')H.navKey(k,0);else H.virtualPad({u:11,d:12,l:13,r:14,a:0,b:1}[k],0);},8);}
var MODE='key';
until(function(){return !A.wait;},30);if(MODE==='pad')step(function(){H.virtualPad(0,0);},30);step(function(){A.toast=null;log(MODE+' pads '+JSON.stringify(H.pads()));},5);
PG.forEach(function(p,n){var L=[];function rec(k){press(k);step(function(){L.push(k+':'+at()[1]+'/'+(at()[0]%9973));},1);}
 step(function(){A.page='home';},12);step(function(){if(p==='saves')saveList();else go(p);},25);step(function(){L.push('start:'+at()[1]+'/'+(at()[0]%9973));},1);
 ['d','d','r','d','d','d','u','l'].forEach(rec);if(['video','rnd','items','saves'].indexOf(p)>=0)shot('f'+p);step(function(){log(p+' '+A.page+'  '+L.join(' '));},1);});
/* Enter / A on a page really does something: the first switch on the video page */
step(function(){A.page='home';},12);step(function(){go('sound');},25);['r','d','d'].forEach(press);step(function(){log('before '+JSON.stringify([OPT.mute,OPT.volume,OPT.bgPause,A.page]));},1);press('a');step(function(){log('after '+JSON.stringify([OPT.mute,OPT.volume,OPT.bgPause,A.page]));},1);shot('fsound');
/* the frame after the size changed */
step(function(){A.page='home';},20);press('d');press('u');shot('s0');step(function(){H.uiScale(1.25);},20);shot('s1');press('d');shot('s2');step(function(){H.uiScale(1);},20);press('d');shot('s3');
step(function(){A.page='home';},12);step(function(){go('video');},25);press('r');press('d');shot('s4');step(function(){H.uiScale(1.25);},20);press('d');shot('s5');
