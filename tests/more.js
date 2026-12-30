openGame();step(function(){newSave('Tester');A.toast=null;});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');
function find(n,t){var r=null;(function w(x){(x.kids||[]).forEach(function(k){if(r)return;if(k.tag==='button'&&k.textContent.indexOf(t)>=0)r=k;else w(k);});})(n);return r;}
function pg(p,name,f){step(function(){A.toast=null;if(f)f();go(p);redraw&&redraw();},12);shot(name);shot(name);}
function press(t,name){step(function(){var b=find(T.view(A.page),t);if(!b)log('no '+t);else b.fire('click');redraw();},8);shot(name);shot(name);}
pg('heroes','h1');press('Battle commands','h2');press('Level-up growth','h3');press('Spells learned','h4');pg('text','x1');pg('monsters','mo');pg('title','t1');press('Add text','t2');
