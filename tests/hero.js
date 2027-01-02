/* The After Years, from a spot on the world map next to Mythril: into the town, one step at a time, with the whole memory after each */
var N=0;function sh(){step(function(){N++;log('S'+N+' '+H.lightSay().slice(0,500));H.shot('w'+(100+N)+'.bmp');if(DUMP)H.ramOut('ram'+N+'.bin');},3);}
play(null);step(function(){setSun('cycle');H.hour(23);loadState(1);},200);
var IN=false;function chk(){step(function(){if(/name town/.test(H.lightSay()))IN=true;},1);}
function mv(d){Q.push([function(){if(!IN)H.force(B[d]);},9]);step(function(){H.force(0);},40);chk();}
sh();['left','left','left','up','left','up','left','right','right','down','left','left','up','left','right','right'].forEach(mv);
for(var j=0;j<52;j++)tap('cross',100);sh();
WALK.split(' ').forEach(function(d){tap({l:'left',r:'right',u:'up',d:'down'}[d[0]],40,+d.slice(1)||9);sh();});
