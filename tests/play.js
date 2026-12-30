/* playing by script. SETUP: a name in states.js or tests/setups */
var B={cross:1,square:2,select:4,start:8,up:16,down:32,left:64,right:128,circle:256,triangle:512,l:1024,r:2048};
function tap(b,wait,hold){step(function(){H.force(B[b]);},hold||6);step(function(){H.force(0);},wait||60);}
function pos(){return H.peek(0x08C4C6B4,2)+' ('+H.peek(0x08C4F5F8,2)+','+H.peek(0x08C4F5FA,2)+') '+where();}
function play(setup){openGame();step(function(){var G=saves();if(setup){var st=typeof setup==='string'?(STATES[setup]||JSON.parse(fileText('@ROOT@/tests/setups/'+setup+'.json'))):setup;H.write('save-1-setup.json',JSON.stringify(st));}newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},60,'boot');step(function(){A.toast=null;A.t0=H.now();log('on, '+changeCount()+' changes');},1);}
function toTitle(){step(function(){},200);tap('cross',760);tap('start',120);tap('start',200);tap('cross',200);tap('cross',300);}

/* load the save in slot n (1 = first) and be on the map */
function load(n){toTitle();tap('cross',150);tap('cross',150);tap('cross',400);step(function(){log('loaded '+pos());},1);}
/* walk with the d-pad until a square is reached (straight lines) */
function X(){return H.peek(0x08C4F5F8,2);}function Y(){return H.peek(0x08C4F5FA,2);}function M(){return H.peek(0x08C4C6B4,2);}
function walk(tx,ty,sec){var m0;step(function(){m0=M();A0=H.now();},1);Q.push([function(){var dx=tx-X(),dy=ty-Y();if(M()!==m0||(!dx&&!dy)||H.now()-A0>(sec||20)){H.force(0);log('walked to '+pos());return;}H.force(dx?(dx>0?B.right:B.left):(dy>0?B.down:B.up));return true;},30]);}
/* walk to a square by the shortest way, round walls and people. Reads the walls of the map from the disc */
var WALLS={},stuck={};
function wallsOf(area,file,also){step(function(){FF4.file(S.g,'data/'+area+'.lzs').then(function(d){var E={};FF4.entries(d).forEach(function(e){E[e.name.toLowerCase()]=e;});var m=E[file+'.cn2'],h=E[file+'_hit.cns'],w=d[m.off]|d[m.off+1]<<8,hh=d[m.off+2]|d[m.off+3]<<8;WALLS={w:w,h:hh,b:Array.from(d.subarray(h.off,h.off+w*hh))};(also||[]).forEach(function(q){WALLS.b[q[1]*w+q[0]]=q[2];});});},20);}
function route(tx,ty){var w=WALLS.w,n=w*WALLS.h,from=Y()*w+X(),to=ty*w+tx,p=new Int32Array(n).fill(-1),q=[from],i,c;p[from]=from;for(i=0;i<q.length;i++){c=q[i];if(c===to)break;[[1,'right'],[-1,'left'],[w,'down'],[-w,'up']].forEach(function(d){var t=c+d[0];if(t<0||t>=n||p[t]>=0||(Math.abs(d[0])===1&&Math.floor(t/w)!==Math.floor(c/w)))return;var b=WALLS.b[t];if(t!==to&&(((b&1)&&(b&0xF0)!==0x10)||b>=0x20||stuck[t]))return;p[t]=c;q.push(t);});}if(p[to]<0)return null;while(p[to]!==from)to=p[to];return to-from===1?'right':to-from===-1?'left':to-from>0?'down':'up';}
function goTo(tx,ty,sec){var m0,last=-1,same=0;step(function(){m0=M();A0=H.now();stuck={};},1);Q.push([function(){var at=Y()*WALLS.w+X();if(M()!==m0||(X()===tx&&Y()===ty)||H.now()-A0>(sec||30)){H.force(0);log('at '+pos()+(X()===tx&&Y()===ty?'':' (wanted '+tx+','+ty+')'));return;}var d=route(tx,ty);if(at===last){if(++same>14){var o={right:1,left:-1,up:-WALLS.w,down:WALLS.w}[d];if(d)stuck[at+o]=1;same=0;}}else{same=0;last=at;}if(!d){log('no way to '+tx+','+ty+' from '+pos());stuck={};H.force(0);return;}H.force(B[d]);return true;},4]);step(function(){},20);}

/* a fight: the hero no longer moves on the map while left and right are held in turn */
function findFight(sec){var last='',same=0;step(function(){A0=H.now();NF=0;},1);Q.push([function(){NF++;var p=pos();if(p===last)same++;else{same=0;last=p;}if(same>60||H.now()-A0>(sec||40)){H.force(0);log(same>60?'a fight after '+NF+' looks':'no fight');return;}H.force(NF%50<25?B.left:B.right);return true;},4]);step(function(){},60);}
function winFight(n){step(function(){NF=0;},1);Q.push([function(){if(++NF>(n||500)){H.force(0);return;}H.force(NF%2?B.cross:0);return true;},8]);step(function(){},100);var p;step(function(){p=pos();H.force(B.left);},40);step(function(){H.force(B.right);if(pos()===p)p='';},40);step(function(){H.force(0);log(p||pos()!==p&&p!==''?'fight over, walking again '+pos():'not walking '+pos());},1);}
