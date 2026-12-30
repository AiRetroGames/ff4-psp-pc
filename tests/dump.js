/* every file of the game unpacked, for tests/inside.cpp. Goes to tmp/, never to the repository */
var O='',E=null,ks,i=0,tot=0,part=[],bad=0;openGame();step(function(){FF4W.openEboot(S.g).then(function(r){E=r;});ks=Object.keys(S.g.table).filter(function(p){return S.g.table[p].isFile;});log('files '+ks.length);},1);until(function(){return E;},20);
step(function(){H.write('d-elf.bin',E.elf);},1);
Q.push([function(){var n=0;while(i<ks.length&&n<30){var p=ks[i++],fi=S.g.table[p];n++;if(!/\.lzs$/i.test(p))continue;try{var d=HOST.unpack(HOST.discRead(S.g.pac1.lba*2048+fi.off,fi.real));H.write('d-'+i+'.bin',d);tot+=d.length;}catch(e){bad++;}}if(i<ks.length)return true;log('unpacked '+tot+' bytes, not unpacked '+bad);},1]);
