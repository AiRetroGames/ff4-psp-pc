/* the sun by key, by controller, on its page, in every side layout, and kept apart per save game. Save 01-worldmap-baron */
play(null);load(1);step(function(){H.mouse(0,0,0);A.toast=null;},20);
function say(n){step(function(){log(n+': sun '+OPT.sun+' side '+OPT.side+' filter '+OPT.filter+' stats '+OPT.stats+' page '+A.page+' quick '+QM.on+' toast '+(A.toast&&A.toast.t));},1);}
function k(n){step(function(){A.toast=null;appKey(n,false,false);},3);say(n);}
say('start');k('F8');k('F9');k('F8');k('F9');k('F4');k('F4');
function vp(b){step(function(){H.virtualPad(b,1);},4);step(function(){H.virtualPad(b,0);},12);}
function both(){step(function(){H.virtualPad(7,1);H.virtualPad(8,1);},4);step(function(){H.virtualPad(7,0);H.virtualPad(8,0);},25);}
step(function(){H.virtualPad(1,1);},6);step(function(){H.virtualPad(1,0);},60);both();say('quick menu by pad');for(var i=0;i<5;i++)vp(12);step(function(){log('line '+QM.i);},1);vp(14);say('right');vp(14);say('right');vp(13);say('left');vp(1);say('B');
function nk(c){step(function(){H.navKey(c,1);},3);step(function(){H.navKey(c,0);},9);}
step(function(){setSun('off');A.page='home';},12);step(function(){go('video');},25);['r','r','a'].forEach(nk);shot('box');['d','a'].forEach(nk);say('page by keys');shot('page');step(function(){A.page=null;},10);
step(function(){setSun('cycle');H.hour(19);},5);[0,1,2,3,4].forEach(function(n){step(function(){A.toast=null;setSide(n);},30);shot('L'+n);});
step(function(){setSide(0);},5);[0,1,2,3,4,5].forEach(function(n){step(function(){OPT.filter=n;},20);shot('F'+n);});[1,2].forEach(function(n){step(function(){OPT.filter=0;OPT.shape=n;},20);shot('S'+n);});
step(function(){OPT.shape=0;OPT.filter=0;saveOpt();A.one=saves().list[0];newSave('Second');},20);until(function(){return !A.wait;},30);step(function(){setSun('off');},5);say('second save, switched off');step(function(){openSave(saves().list.filter(function(c){return c.name!=='Second';})[0]);},5);until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},40,'open');say('first save again');
