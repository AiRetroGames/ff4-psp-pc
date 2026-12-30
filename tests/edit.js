/* the map editor with a mouse: paint, wall, erase, undo, an event, zoom */
function mv(x,y,b,w,c){step(function(){H.mouse(x,y,b||0,w||0,!!c);},2);} function clk(x,y,b){mv(x,y);mv(x,y,b||1);mv(x,y,0);} function n(){return JSON.stringify({cells:S.st.cells,hit:S.st.hit,add:S.st.add,shift:S.st.shift});}
function say(t){step(function(){log(t+' '+n().slice(0,300));},1);}
openGame();step(function(){newSave('Tester');});until(function(){return H.isOn()&&H.ready()&&!A.wait;},20,'boot');step(function(){A.toast=null;H.mouse(0,0,0);go("maps");},90);shot('m0');
step(function(){S.mode='paint';redraw();},120);shot('paint');say('before');
step(function(){S.brush=70;S.tool='pencil';redraw();},40);clk(500,300);step(function(){},60);say('one square');shot('painted');
mv(520,360,0);mv(520,360,1);mv(560,360,1);mv(600,360,1);mv(600,360,0);step(function(){},60);say('a line');shot('line');
step(function(){undo();},60);say('undo');step(function(){undo();},60);say('undo 2');
step(function(){S.mode='walls';redraw();},60);clk(500,300);step(function(){},60);say('wall');shot('walls');step(function(){undo();},30);
step(function(){S.mode='look';S.evMenu=true;redraw();},60);shot('event');
step(function(){S.evMenu=false;S.mode='look';redraw();},40);clk(478,523);step(function(){},60);shot('door');
mv(600,400,0,1,true);step(function(){log('zoom '+S.zoom);},30);shot('zoom');
step(function(){S.area='wld_map00';S.map=null;S.mode='paint';S.zoom=1;redraw();},200);shot('world');
