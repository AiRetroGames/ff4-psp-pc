var TOUR=['town_baron','town_mythril','town_kaipo','castle1_fabul','castle1_ta','town_ta','mountain_mist','town_agart'];
/* a walk to every place under the open sky: the way into Baron leads somewhere else each time (in memory only). TOUR = names, or a piece of one */
function pic(n){step(function(){H.raw('k-'+n+'.pgm',true);H.raw('r-'+n+'.ppm');log(n+' '+pos()+' | '+H.lightSay().replace(/^.*scene/,'scene'));H.shot('p-'+n+'.bmp');},2);}
function hr(h){step(function(){H.hour(h);},4);}
var BASE=0x08804000,WANT=[],HRS=[9,15,18,23];
play(null);step(function(){fullLook(true);H.hour(10);},1);toTitle();tap('right',60);tap('right',60);tap('cross',300);tap('right',120);tap('right',120);tap('cross',300);tap('cross',300);for(var i=0;i<30;i++)tap('cross',160);step(function(){log('here '+pos());H.shot('w0.bmp');},1);
var N=0;function sh(){step(function(){N++;log(N+' '+H.lightSay().slice(0,600));H.raw('k-'+(100+N)+'.pgm',true);H.raw('r-'+(100+N)+'.ppm');H.shot('w'+(100+N)+'.bmp');},2);}
function px(){return H.peek(0x08C4E5C8,2);}function py(){return H.peek(0x08C4E5CA,2);}
function to(x,y){var n=0,same=0,l='';Q.push([function(){n++;var dx=x-px(),dy=y-py(),p=dx+','+dy;same=p===l?same+1:0;l=p;if((!dx&&!dy)||n>1500){H.force(0);if(dx||dy)log('stuck '+px()+','+py()+' for '+x+','+y);return;}var c=same%70;H.force(c>50?(c<55?B.cross:0):dy?(dy>0?B.down:B.up):(dx>0?B.right:B.left));return true;},1]);step(function(){},30);}
function talk(d){tap(d,30,2);tap('cross',120);sh();}
to(8,11);talk('right');to(8,12);talk('left');to(8,11);to(6,11);talk('left');to(6,9);talk('right');to(6,10);to(6,9);talk('up');sh();for(var j=0;j<64;j++){tap('cross',160);if(j%4==2)sh();}
tap('right',200,150);for(var j=0;j<70;j++)tap('cross',60);N=30;function s2(){sh();step(function(){},50);}sh();step(function(){saveState(1);},20);
var IN=false;function chk(){step(function(){if(/name town/.test(H.lightSay()))IN=true;},1);}
function mv(d){Q.push([function(){if(!IN)H.force(B[d]);},9]);step(function(){H.force(0);},40);chk();}
step(function(){},1);['left','left','left','up','left','up','left','right','right','down','left','left','up','left','right','right'].forEach(mv);sh();
for(j=0;j<12;j++){tap('cross',120);}sh();for(j=0;j<40;j++)tap('cross',100);
[12,18,23,6].forEach(function(h){step(function(){H.hour(h);},4);sh();});
tap('left',60,40);sh();tap('down',60,40);sh();tap('down',60,40);sh();
