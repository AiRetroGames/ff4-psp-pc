/* two virtual controllers: the second alone works the menus; the Controls page listens to a controller; nothing is stuck */
function rest(s){var t;step(function(){t=H.now();},1);until(function(){return H.now()-t>s;},9);}
function vp(b,w){step(function(){H.virtualPad(b,1,w);},3);rest(.07);step(function(){H.virtualPad(b,0,w);},10);rest(.2);}
function at(n){step(function(){log(n+': page '+A.page+' cursor '+H.navAt().join(',')+' '+H.navWin().replace(/_[0-9A-F]{8}/g,'').replace(/ child.*layer 0/,'')+' pads '+JSON.stringify(H.pads()));},1);}
function keys(n){step(function(){log(n+': waiting '+(CAP?(CAP.k===1?'key':'pad'):'no')+' page '+A.page+' first key '+H.keyName(OPT.keys[4])+' first pad '+OPT.pads[4]+' same '+(JSON.stringify([OPT.keys,OPT.pads])===A.was)+' cursor '+H.navAt()[0]+' shown '+H.navAt()[2]);},1);}
function secs(s){var t;step(function(){t=H.now();},1);until(function(){return H.now()-t>s;},s+5);}
until(function(){return !A.wait;},30);step(function(){H.virtualPad(0,0,0);},20);at('one controller');step(function(){H.virtualPad(0,0,1);},20);at('second plugged in later');
step(function(){A.toast=null;goHome();},20);at('C home');[12,12,14,12].forEach(function(b){vp(b,1);at('C home '+b);});
step(function(){go('video');},25);vp(14,1);at('C video right');vp(12,1);at('C video down');step(function(){log('stats '+OPT.stats);},1);vp(0,1);step(function(){log('after A: stats '+OPT.stats);},1);vp(0,1);vp(13,1);at('C side bar');
/* B: the Controls page, with the FIRST and then the second controller */
[0,1].forEach(function(w){step(function(){A.page='home';},8);step(function(){go('controls');A.was=JSON.stringify([OPT.keys,OPT.pads]);},25);vp(14,w);keys('B pad '+w+' on a key box');vp(0,w);keys('  A');vp(2,w);keys('  X is not for a key box');vp(1,w);keys('  B leaves');vp(12,w);keys('  down still walks');vp(0,w);keys('  A');secs(5);keys('  after 5 s');secs(1.5);keys('  after 6.5 s');
 vp(11,w);vp(14,w);keys('  the controller box');vp(0,w);keys('  A');secs(6.5);keys('  after 6.5 s');vp(0,w);vp(3,w);keys('  A, then Y is taken');vp(0,w);keys('  A');vp(0,w);keys('  A is taken, and it does not wait again');vp(0,w);vp(1,w);keys('  A, then B is taken');vp(12,w);keys('  down still walks');step(function(){var b=JSON.parse(A.was);OPT.keys=b[0];OPT.pads=b[1];saveOpt();},2);});
/* the quick menu in the game with the second controller alone */
step(function(){H.mouse(2,790,0);contGame();},5);   /* the mouse: so that the menus are drawn during the game as well */
until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait&&!A.job&&!A.page;},60,'game');step(function(){},60);
function both(w){step(function(){H.virtualPad(7,1,w);H.virtualPad(8,1,w);},3);rest(.07);step(function(){H.virtualPad(7,0,w);H.virtualPad(8,0,w);},10);rest(.3);}
[1,0].forEach(function(w){both(w);step(function(){log('quick menu pad '+w+' open '+QM.on+' line '+QM.i);},1);vp(12,w);vp(12,w);step(function(){log('  two down: line '+QM.i+' stats '+OPT.stats);},1);vp(0,w);step(function(){log('  A: stats '+OPT.stats);},1);vp(0,w);vp(1,w);step(function(){log('  B: open '+QM.on+' page '+A.page);},1);});
