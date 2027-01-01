/* two spots an automatic walk misses, by exact steps: the row under the map (Event), the help text of an ability */
function w(){return H.navWin().replace(/_[0-9A-F]{8}/g,'');}
function kk(c){step(function(){H.navKey(c,1);},3);step(function(){H.navKey(c,0);},14);step(function(){log(c+' -> '+w());},1);}
function open(p,b){step(function(){A.page='home';},10);step(function(){go(p);},40);until(function(){return !A.wait;},40);step(function(){(function f(n){(n.kids||[]).forEach(function(k){if(k.tag==='button'&&k.textContent.trim().indexOf(b)>=0&&k.textContent.length<20)k.fire('click');else f(k);});})(A.root);},40);}
until(function(){return !A.wait;},30);open('maps','Event');['r','d','d','d','r','r','r','r'].forEach(kk);open('items','Abilities');['r','d','d','r','r','r','r'].forEach(kk);
