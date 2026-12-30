step(function(){H.mouse(0,0,0);A.toast=null;S.st.opts.ff4only=true;go('maps');},60);
[['talk',6,5],['join',8,5],['give',10,5],['custom',12,5],['chest',5,14],['hidden',6,15],['door',11,12]].forEach(function(k){mode('look',function(){S.adding=k[0];});on(k[1],k[2]);step(function(){if(A.toast)log(k[0]+' '+JSON.stringify(A.toast));A.toast=null;},1);});keep('a');shot('ev');
mode('paint',function(){S.ptab='homes';S.scroll={};});clk(1100,190);shot('home0');on(6,2);shot('home');
mode('paint',function(){S.ptab='decor';S.clip=null;});clk(1120,170);on(8,4);shot('decor');
mode('paint',function(){S.tool='fill';S.brush=70;S.clip=null;});on(13,6);
mode('walls',function(){S.tool='pencil';});on(5,4);on(13,3);keep('ui1');shot('end');
