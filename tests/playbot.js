/* plays a new game by itself from Home to the village of Mist (tests/playmist.js goes on from there). @PICK@ = lv1 or rnd, @SEED@ = a seed or - */
/* a new game with a choice of Home, by script */
var PK='@PICK@',SEED='@SEED@',LASTM=-1;
openGame();step(function(){pickSetup(PK);},1);until(function(){return hm().pick===PK;},30,'pick');step(function(){if(SEED!=='-')rzSet({seed:SEED});log(PK+' '+(S.st.rz&&S.st.rz.on?'seed '+S.st.rz.seed:'')+' level 1 '+!!T.hero().lv1);},2);
step(function(){newSave('Bot');},1);shot('w');shot('w');until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},90,'boot');step(function(){A.toast=null;setSide(2);},1);
function watch(){if(M()!==LASTM){LASTM=M();log('   '+H.count()+' map '+pos()+' time '+H.peek(0x08BF73F5,1)+':'+H.peek(0x08BF73F4,1)+' fight '+!!H.peek(0x08AB789C,4));}}
function mash(n,end){var k=0;step(function(){k=0;},1);Q.push([function(){watch();if(++k>n||(end&&end())){H.force(0);return;}H.force(k%2?B.cross:0);return true;},8]);}
function heroes(){var o=[];for(var i=0;i<5;i++){var h=H.peek(0x08BF73F8+i,1);if(h>15)continue;var a=0x08BF742C+h*0x170;o.push('hero '+h+' level '+H.peek(a+11,1)+' life '+H.peek(a,2)+'/'+H.peek(a+2,2));}return o.join(', ')+', gil '+H.peek(0x08BFB500,4);}
step(function(){},200);tap('cross',760);tap('start',120);tap('start',200);tap('cross',200);tap('cross',300);
/* walking through doors by script: the walls and doors of every map come from the disc */
var HM={},FAR={},ST={},FIGHTS=0,INF=0,AR=[];
step(function(){AR=Object.keys(FF4_NAMES.area).map(function(a){return 'data/'+a+'.lzs';});log('places '+AR.length);},1);
function readMaps(re){step(function(){AR.filter(function(p){return re.test(p);}).forEach(function(p){FF4.file(S.g,p).then(function(d){var E={};FF4.entries(d).forEach(function(e){E[e.name.toLowerCase()]=e;});Object.keys(E).forEach(function(n){if(!/\.cn2$/.test(n))return;var m=E[n],h=E[n.replace('.cn2','_hit.cns')];if(!h)return;var w=d[m.off]|d[m.off+1]<<8,hh=d[m.off+2]|d[m.off+3]<<8;HM[n]={w:w,h:hh,b:Array.from(d.subarray(h.off,h.off+w*hh))};});},function(e){log('read '+p+' '+e);});});},60);}
function inFight(){return !!H.peek(0x08AB789C,4);}
function cur(){var m=M();if(m>=0xFD00||m===0)return {world:1,w:256,h:256,b:null};return HM[(S.w.mapFile(m)||'').toLowerCase()]||{w:128,h:128,b:null};}
function doorCells(t){var c=cur(),o=[];if(!c.b)return o;S.w.exits(M()).forEach(function(e){if(t!==null&&e.target!==t)return;c.b.forEach(function(v,i){if((v&0xC0)===0x40&&(v&0x3f)===e.n)o.push([i%c.w,Math.floor(i/c.w),e.target]);});});return o;}
function dirTo(goals){if(!goals)return 0;var c=cur(),w=c.w,n=w*c.h,k=M(),st=ST[k]=ST[k]||{},from=Y()*w+X(),p=new Int32Array(n).fill(-1),q=[from],i,x,G={},hit=-1;goals.forEach(function(g){G[g[1]*w+g[0]]=1;}); p[from]=from;if(!c.b)S.w.entrances().forEach(function(e){if(e.world!==0)return;for(var a=0;a<e.w;a++)for(var b=0;b<e.h;b++){var z=(e.y+b)*w+e.x+a;if(!G[z]&&p[z]<0)p[z]=z;}});
 for(i=0;i<q.length;i++){x=q[i];if(G[x]&&x!==from){hit=x;break;}[1,-1,w,-w].forEach(function(d){var t=x+d;if(t<0||t>=n||p[t]>=0||(Math.abs(d)===1&&Math.floor(t/w)!==Math.floor(x/w))||st[x+':'+d])return;if(c.b&&!G[t]){var b=c.b[t];if(!okCell(b))return;}p[t]=x;q.push(t);});}
 if(hit<0)return 0;while(p[hit]!==from)hit=p[hit];return hit-from;}
/* go to one of the goals (a function that gives squares) until done() is true; talks and fights are pressed away */
function trip(name,goals,done,sec){var k=0,last='',same=0,m=-1,press=0,f0=false,note='';step(function(){A0=H.now();},1);Q.push([function(){watch();k++;if(LK&&(M()===0||M()===0xFC00)){LOST++;H.force(0);f0=false;log('   the party fell ('+LOST+'), back to '+LK+': '+H.loadState(LK+'.st')+' '+heroes());ST={};return true;}if(inFight()){if(!f0){f0=true;FIGHTS++;note=pos();}H.force(k%2?B.cross:0);return true;}if(f0){f0=false;log('   fight '+FIGHTS+' over at '+note+': '+heroes());}
 if(done()){H.force(0);log('OK '+name+': '+pos()+' '+Math.round(H.now()-A0)+' s');return;}
 if(H.now()-A0>(sec||60)){H.force(0);log('LATE '+name+': '+pos()+' doors '+JSON.stringify(doorCells(null)).slice(0,200));return;}
 var p=X()+','+Y()+','+M();if(p===last)same++;else{same=0;last=p;}
 var d=dirTo(goals()),c=cur(),w=c.w;if(!d){if(k%40===0)ST[M()]={};H.force(k%2?B.cross:0);return true;}
 if(same>10){if(same%24<12){H.force(k%2?B.cross:0);return true;}if(same>70){ST[M()][(Y()*w+X())+':'+d]=1;same=0;}}
 H.force(d===1?B.right:d===-1?B.left:d>0?B.down:B.up);return true;},5]);step(function(){H.force(0);},20);}
function via(t,sec){trip('door to '+t,function(){return doorCells(t);},function(){return M()===t;},sec);}
function toXY(x,y,sec){var m;step(function(){m=M();},1);trip('to '+x+','+y,function(){return[[x,y]];},function(){return M()!==m||(X()===x&&Y()===y);},sec);}
function face(d){tap(d,20,4);tap('cross',40);mash(60);}
function resumeBot(){openGame();step(function(){openLast();},5);step(function(){contGame();},1);shot('w');until(function(){waitTick();return H.isOn()&&H.ready()&&!A.wait;},60,'resume');step(function(){A.toast=null;log('loaded '+H.loadState('ctl.st')+' '+pos());},60);}
/* the way through several maps: doors from (map, square) to a map, worked out from the disc */
function okCell(b){return !(((b&1)&&(b&0xF0)!==0x10&&b!==5)||b>=0x20);}
function flood(mid,x,y){var c=HM[(S.w.mapFile(mid)||'').toLowerCase()],out={},seen={},q;if(!c)return out;q=[y*c.w+x];seen[q[0]]=1;for(var i=0;i<q.length;i++){var at=q[i];[1,-1,c.w,-c.w].forEach(function(d){var t=at+d;if(t<0||t>=c.w*c.h||seen[t])return;var b=c.b[t];if((b&0xC0)===0x40){seen[t]=1;out[b&63]=[t%c.w,Math.floor(t/c.w)];return;}if(!okCell(b))return;seen[t]=1;q.push(t);});}return out;}
function plan(mid,x,y,goal){var q=[{m:mid,x:x,y:y,p:[]}],seen={},all=[];for(var i=0;i<q.length&&i<400;i++){var s=q[i],f=flood(s.m,s.x,s.y);if(s.m===goal&&s.p.length)return s.p;S.w.exits(s.m).forEach(function(e){if(!f[e.n]||e.target<0){if(f[e.n]&&e.target<0&&goal<0&&!all.w)all.w=s.p.concat([[s.m,e.n,f[e.n],e.target]]);return;}var k=s.m+':'+e.n;if(seen[k])return;seen[k]=1;all.push(s.m+'>'+e.target);q.push({m:e.target,x:e.x,y:e.y,p:s.p.concat([[s.m,e.n,f[e.n],e.target]])});});}return goal<0?all.w||null:(log('no plan to '+goal+', reached '+all.join(' ')),null);}
/* follow the plan, one door after the other, planning again after each */
function journey(goal,sec){step(function(){var n=0;(function leg(){var end=goal<0?function(){return M()>=0xFD00||M()===0;}:function(){return M()===goal;};if(end()||n++>14){log('ARRIVED? '+goal+' now '+pos());return;}var p=plan(M(),X(),Y(),goal);if(!p){log('stuck at '+pos());return;}log('   plan '+p.map(function(l){return l[0]+'>'+l[3];}).join(' '));var keep=Q.slice(1);Q.length=1;var m0=M();var cell=p[0][2];trip('door '+m0+'>'+p[0][3],function(){return[cell];},function(){return M()!==m0;},sec);step(function(){},50);step(leg,1);Q=Q.concat(keep);})();},1);}
function byDoor(n,sec){var m;step(function(){m=M();},1);trip('way out '+n,function(){var c=cur(),o=[];c.b.forEach(function(v,i){if((v&0xC0)===0x40&&(v&63)===n)o.push([i%c.w,Math.floor(i/c.w)]);});return o;},function(){return M()!==m;},sec);step(function(){},60);}
var LK=null,LOST=0;
function keep(n){step(function(){log('kept '+n+' '+H.saveState(n+'.st',spotWords())+' '+pos()+' '+heroes());LK=n;},5);}
function lives(){var o=[];for(var i=0;i<5;i++){var h=H.peek(0x08BF73F8+i,1);if(h>15)continue;var a=0x08BF742C+h*0x170;o.push([H.peek(a,2),H.peek(a+2,2),H.peek(a+11,1)]);}return o;}
function oneFight(sec){var n,t=0;step(function(){n=FIGHTS;},1);trip('a fight',function(){if(X()===100&&Y()===147)t=1;if(X()===104&&Y()===147)t=0;return t?[[104,147]]:[[100,147]];},function(){return FIGHTS>n&&!inFight()&&M()===0xFFFD;},sec||60);step(function(){log('   fight '+FIGHTS+': '+heroes());},30);}
function inn(n){trip('to Baron',function(){return[[105,145],[105,144]];},function(){return M()===27;},60);step(function(){},60);journey(30,40);toXY(15,16,10);tap('up',30,4);tap('cross',90);tap('cross',60);mash(80);step(function(){},250);step(function(){log('   after the inn: '+heroes());},1);toXY(15,18,8);journey(27,40);step(function(){},60);byDoor(0,40);keep(n);}
function train(n){for(var i=0;i<3;i++)oneFight(40);inn(n);}
readMaps(/baron|mist/i);
step(function(){A0=H.now();},1);mash(20000,function(){return M()===4&&H.peek(0x08BF73F4,1)>=3;});mash(400);keep('s1');shot('c1');
journey(15,60);toXY(5,5,12);toXY(2,5,10);mash(20000,function(){return M()===0xFFFD;});step(function(){},400);keep('s2');shot('c2');
trip('to the Mist Cave',function(){return[[81,119]];},function(){return M()===43;},130);step(function(){},60);keep('s3');shot('c3');
byDoor(1,150);step(function(){},60);step(function(){if(M()===0xFFFD){log('through the cave');}},1);keep('s4');shot('c4');
trip('to Mist',function(){return[[101,106]];},function(){return M()===44||M()===623;},60);shot('c5');mash(600);shot('c6');mash(1500);shot('c7');keep('s5');step(function(){log('END fights '+FIGHTS+' lost '+LOST+' changes '+changeCount()+' dirty '+isDirty());},1);
