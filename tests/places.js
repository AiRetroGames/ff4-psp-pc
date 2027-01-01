/* every place that can be clicked on every page, and the ones the arrow keys or the D-pad get to. Needs the counting build: make -f tests/places.mk; fill in @MODE@ key|pad, @PAGES@ (page or page:button), @CAP@ presses, @SHOW@ misses, @OLD@ 0 */
var MODE='@MODE@',PG='@PAGES@'.split(','),KEY={u:11,d:12,l:13,r:14};
function key(k,on){if(MODE==='key')H.navKey(k,on);else H.virtualPad(KEY[k],on);}
function list(){return H.places().filter(function(p){return !(p[5]&3)&&p[6].indexOf('/side_')<0&&p[3]>0;});}
function name(p){return (p[7]||'?').replace(/##.*/,'')+' @'+Math.round(p[1])+','+Math.round(p[2])+' '+Math.round(p[3])+'x'+Math.round(p[4])+' '+p[6].replace(/_[0-9A-F]{8}/g,'').replace('##page/','');}
until(function(){return !A.wait;},30);if(MODE==='pad')step(function(){H.virtualPad(0,0);},30);step(function(){H.places();A.toast=null;log(MODE+' pads '+JSON.stringify(H.pads()));},5);
PG.forEach(function(P){var q=P.split(':'),p=q[0],ALL={},n=0,hit={},G={},cur,pr=0,st=0,nn,re=0;
 step(function(){A.page='home';},10);step(function(){if(p==='saves')saveList();else if(p==='home')goHome();else go(p);H.drawAll(1);},30);until(function(){return !A.wait;},40);step(function(){},12);
 if(q[1]==='rnd')step(function(){A.page='home';pickSetup('rnd');},40);if(q[1]==='rnd')until(function(){return !A.wait;},40);
 if(q[1])step(function(){if(q[1]==='rnd'){if(p==='home')goHome();else go(p);return;}var b=null;(function f(n){(n.kids||[]).forEach(function(k){if(b)return;if(k.tag==='button'&&k.textContent.replace(/[^A-Za-z ]/g,'').trim().indexOf(q[1])===0)b=k;else f(k);});})(A.root);if(b)b.fire('click');else log('NO BUTTON '+q[1]);},40);if(q[1])until(function(){return !A.wait;},40);step(function(){},15);
 step(function(){list().forEach(function(x){ALL[x[0]]=x;n++;});nn=H.places().filter(function(x){return (x[5]&1)&&!(x[5]&2)&&x[7]&&x[6].indexOf('/side_')<0;}).map(name);H.drawAll(@OLD@);},8);
 var k=null,from=null;
 function node(id){return G[id]||(G[id]={});}
 var wait={};function near(id){var a=ALL[id];if(!a)return null;var best=null;Object.keys(ALL).forEach(function(i){if(hit[i])return;var b=ALL[i];if(b[6]!==a[6])return;var same=Math.abs(b[2]-a[2])<a[4]/2,c=same?(b[1]>a[1]?'r':'l'):b[2]>a[2]?'d':'u',d=same?0:c==='u'?2:1;if(!best||d<best[0])best=[d,c];});if(!best)return null;var w=id+best[1];wait[w]=(wait[w]||0)+1;return wait[w]>2?null:best[1];}
 function pick(id){var ne=near(id);if(ne)return ne;var N=node(id),side=H.navAt()[1]===1,w=side?['r','d','u']:['d','r','l','u'];for(var i=0;i<w.length;i++)if(N[w[i]]===undefined)return w[i];
  if(rnd()<.2)return w[Math.floor(rnd()*w.length)];
  var seen={},Qq=[[id,null]];seen[id]=1;while(Qq.length){var z=Qq.shift(),O=node(z[0]),cs=['d','r','l','u'];for(var ci=0;ci<4;ci++){var c=cs[ci];if(!O[c])continue;for(var t in O[c]){if(seen[t])continue;seen[t]=1;var f=z[1]||c,M=node(t);if((!M.side||M.r===undefined)&&cs.some(function(y){return M[y]===undefined;}))return f;Qq.push([t,f]);}}}return w[Math.floor(rnd()*w.length)];}
 var sd=7;function rnd(){sd=(sd*1103515245+12345)%2147483648;return sd/2147483648;}
 Q.push([function(){
  if(st===0){cur=H.navAt();node(cur[0]).side=cur[1]===1;if(ALL[cur[0]])hit[cur[0]]=1;if(from!==null)(node(from)[k]||(node(from)[k]={}))[cur[0]]=1;
   if(Object.keys(hit).length>=n||pr>=@CAP@){k=null;}else k=pick(cur[0]);if(!k){if(Object.keys(hit).length>=n||pr>=@CAP@||re++>=12)return;st=-45;delete G[cur[0]];A.page="home";from=null;return true;}from=cur[0];pr++;key(k,1);st=1;return true;}
  if(st<0){st++;if(st===-32){if(p==='saves')saveList();else if(p==='home')goHome();else go(p);}return true;}
  st++;if(st===3)key(k,0);if(st<(k==='l'||k==='r'?12:6))return true;st=0;return true;},1]);
 step(function(){var miss=Object.keys(ALL).filter(function(i){return !hit[i];}).map(function(i){return name(ALL[i]);});log('PAGE '+P+' '+A.page+' places '+n+' reached '+Object.keys(hit).length+' presses '+pr+' opened again '+re+(nn.length?' | mouse only: '+nn.slice(0,8).join(' ; '):''));miss.slice(0,+'@SHOW@').forEach(function(m){log('   miss '+m);});},1);
});
