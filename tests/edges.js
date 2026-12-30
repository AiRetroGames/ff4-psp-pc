/* what the smart edges learn from each world map: the same from the C++ loops and from the tool's own */
var F=FF4AUTO.learn;FF4AUTO.learn=function(o){var t=H.now(),a=F(o),t1=H.now(),b=FF4AUTO.learnJs(o);log(S.area+' '+(JSON.stringify(a)===JSON.stringify(b)?'the same':'DIFFERENT')+' '+JSON.stringify(a).length+' C++ '+(t1-t).toFixed(2)+'s script '+(H.now()-t1).toFixed(1)+'s');return a;};
openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');step(function(){H.mouse(0,0,0);S.area=WLD;S.mode='paint';go('maps');},60);
