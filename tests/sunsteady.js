/* nothing may flicker: what the light thinks, frame after frame, while walking in and out of places. Save 01-worldmap-baron */
var R=[],LAST='';
function look(){var s=H.lightSay(),g=function(x){return (x.exec(s)||[])[1];};var k=[g(/name (\S*)/),g(/scene (\d)/),g(/own (\d)/),g(/hero (\d)/),g(/amt ([\d.]+)/)].join(' ');if(k!==LAST){R.push(H.frames()+' '+k+' veil '+g(/veil (\w\w)/));LAST=k;}}
function hold(b,n){for(var i=0;i<n;i++)step(function(){H.force(b?B[b]:0);look();},1);}
play(null);load(1);step(function(){H.mouse(0,0,0);setSun('cycle');H.hour(22);A.toast=null;},3);
hold('right',60);hold('left',60);hold('up',40);hold('down',40);hold('',30);
['left','up','right','down','left','left','up','right'].forEach(function(d){hold(d,25);});
step(function(){H.saveState('walk.st',spotWords());},3);
(typeof INTO==='undefined'?[[2,24,50],[27,13,20],[43,20,16]]:INTO).forEach(function(q){step(function(){H.loadState('walk.st');for(var k=0;k<40;k++)H.poke(0x08804000+0x2BF808+28*k,new Uint8Array([q[0]&255,q[0]>>8,0,0,q[1],0,0,0,q[2],0,0,0]));},2);hold('right',200);hold('down',90);hold('up',120);hold('left',60);hold('triangle',8);hold('',90);hold('circle',8);hold('',90);});
step(function(){log(R.length+' changes of state\n'+R.join('\n'));},1);
