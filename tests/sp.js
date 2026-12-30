/* speed: game frames in 4 seconds at full speed */
play(null);load(1);function sp(n){step(function(){F0=H.count();A0=H.now();},1);Q.push([function(){if(H.now()-A0<4)return true;log(n+': '+((H.count()-F0)/(H.now()-A0)).toFixed(0)+' frames a second');},1]);}
sp('world map');findFight();step(function(){},300);sp('fight');step(function(){H.scale(5);},30);sp('fight x5');
