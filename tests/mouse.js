/* helpers: a mouse on the map at 1200x768, zoom 100% */
function mv(x,y,b,w,c){step(function(){H.mouse(x,y,b||0,w||0,!!c);},2);} function clk(x,y,b){mv(x,y);mv(x,y,b||1);mv(x,y,0);step(function(){},12);}
var X0=238;function sq(x,y){return [X0+32*x+16,123+32*y+16];} function on(x,y){var p=sq(x,y);clk(p[0],p[1]);}
function find(n,f){var r=null;(function w(x){(x.kids||[]).forEach(function(k){if(r)return;if(f(k))r=k;else w(k);});})(n);return r;}
function press(t,k){step(function(){var i=0,b=find(T.view(A.page),function(n){return n.tag==='button'&&(typeof t==='string'?n.textContent.trim().indexOf(t)===0:t(n))&&i++===(k||0);});if(!b)log('no button '+t);else b.fire('click');redraw();},10);}
function mode(m,f){step(function(){S.mode=m;X0=m==='look'?238:372;if(f)f();redraw();},20);}
function keep(name){step(function(){var o=JSON.stringify(S.st);H.write(name+'.json',H.utf8(o));log(name+' '+o.length+' letters: '+Object.keys(S.st).map(function(k){var v=S.st[k];return typeof v==='object'?k+':'+Object.keys(v).length:'';}).join(' ').replace(/\S+:0 ?/g,'')+(A.toast?' | '+JSON.stringify(A.toast):''));},1);}
openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');
