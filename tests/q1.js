/* the program round the game */
play('mild');load(1);step(function(){H.mouse(0,0,0);A.toast=null;QM.told=true;appPad('menu');},10);shot('a');step(function(){appPad('down');appPad('right');},6);step(function(){appPad('down');appPad('right');appPad('right');},6);shot('b');step(function(){appPad('b');},6);
for(var i=1;i<6;i++)(function(i){step(function(){OPT.stats=i<3;OPT.filter=i;OPT.shape=i%3;saveOpt();A.toast=null;},6);shot('f'+i);})(i);
