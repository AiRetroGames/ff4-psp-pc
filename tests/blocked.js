function k(c){step(function(){H.navKey(c,1);},3);step(function(){H.navKey(c,0);},10);}
var F=null,oo=H.open,ou=H.url;
until(function(){return !A.wait;},30);step(function(){A.toast=null;go('about');},25);k('r');k('d');step(function(){log('on the page '+H.navWin());},1);k('a');k('d');k('a');
step(function(){go('save');},25);['r','d','d','d','a'].forEach(k);step(function(){log('save page '+H.navWin()+' toast '+(A.toast&&A.toast.t));},20);
step(function(){appKey('O',true,false);},5);step(function(){setFull(true);},5);step(function(){setFull(false);},5);step(function(){A0=H.now();},1);until(function(){return H.now()-A0>6;},20);step(function(){log('end');},1);
