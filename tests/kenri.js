const T = (process.env.FF4_GAME || '.') + '/',{chromium}=require(T+'_workdata/short1220/pw/node_modules/playwright'),fs=require('fs');
(async()=>{const s=fs.readFileSync(__dirname+'/../tooldata/s2.js','utf8'),u=/KENRI_PNG = '([^']+)'/.exec(s)[1];const b=await chromium.launch({channel:'chrome',args:['--disable-accelerated-2d-canvas']}),p=await b.newPage();
const r=await p.evaluate(async u=>{const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
 const L=[];for(let i=1;i<=4000;i++)L.push(Math.pow(i/4000,1.6),Math.exp(i/1000-2),Math.log(i/777));
 return [c.width,c.height,Array.from(d),L];},u);fs.writeFileSync(__dirname+'/../out/cmp/kenri.json',JSON.stringify(r));await b.close();
const L=[];for(let i=1;i<=4000;i++)L.push(Math.pow(i/4000,1.6),Math.exp(i/1000-2),Math.log(i/777));console.log(r[0],r[1],'node vs chrome math differences',L.filter((v,i)=>v!==r[3][i]).length);})();
