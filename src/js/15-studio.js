/* 15-studio.js - Studio mode: finger-frame and pinch-draw camera effects */
let HAND=[];   /* latest hand landmarks, written by the vision loop (04-vision.js) */
const STU={on:false,mode:'frame',shape:'rect',fx:'thermal',amt:70,box:null,poly:[],pinch:false,done:false,seen:0,media:null,rec:null,stars:null,mx:null},
 SW=480,SH=360,sv=$('#stu'),sx=sv.getContext('2d',{willReadFrequently:true}),
 stC=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},
 stBase=stC(SW,SH),stBx=stBase.getContext('2d'),stTc=stC(8,8),stTx=stTc.getContext('2d'),
 stPt=(h,i)=>[(1-h[i].x)*SW,h[i].y*SH],stDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),
 stBBox=p=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return[x0,y0,x1-x0,y1-y0]},
 stLUT=(()=>{const s=[[0,0,0,30],[.25,60,0,140],[.5,220,30,120],[.75,255,170,20],[1,255,255,230]],L=new Uint8Array(768);
  for(let i=0;i<256;i++){const u=i/255;let k=0;while(k<3&&u>s[k+1][0])k++;const a=s[k],b=s[k+1],f=(u-a[0])/(b[0]-a[0]);for(let c=0;c<3;c++)L[i*3+c]=a[c+1]+(b[c+1]-a[c+1])*f}return L})(),
 stFX=['thermal','neon','pixel','glitch','invert','matrix','stars','zoom','media'];
sv.width=SW;sv.height=SH;
/* per-pixel effects: they edit the ImageData of the region's bounding box in place */
function stThermal(im){const d=im.data;for(let i=0;i<d.length;i+=4){const l=((d[i]*77+d[i+1]*150+d[i+2]*29)>>8)*3;d[i]=stLUT[l];d[i+1]=stLUT[l+1];d[i+2]=stLUT[l+2]}}
function stInvert(im){const d=im.data;for(let i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2]}}
function stTint(im){const d=im.data;for(let i=0;i<d.length;i+=4){const l=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;d[i]=0;d[i+1]=l*.8;d[i+2]=l*.25}}
function stEdges(im,w,h,a){const d=im.data,g=new Uint8Array(w*h),k=1+a/25;for(let i=0,j=0;i<d.length;i+=4,j++)g[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const j=y*w+x,gx=g[j-w+1]+2*g[j+1]+g[j+w+1]-g[j-w-1]-2*g[j-1]-g[j+w-1],gy=g[j+w-1]+2*g[j+w]+g[j+w+1]-g[j-w-1]-2*g[j-w]-g[j-w+1],m=Math.min(1,(Math.abs(gx)+Math.abs(gy))*k/255),i=j*4;d[i]=8+25*m;d[i+1]=10+227*m;d[i+2]=24+231*m}}
function stGlitch(im,w,h,a){const d=im.data,o=new Uint8ClampedArray(d),s=Math.round(2+a/8);
 for(let y=0;y<h;y++){const r=y*w*4,dim=y%3===0?.72:1;for(let x=0;x<w;x++){const i=r+x*4;d[i]=o[r+Math.min(w-1,x+s)*4]*dim;d[i+1]=o[i+1]*dim;d[i+2]=o[r+Math.max(0,x-s)*4+2]*dim}}
 if(Math.random()<.6)for(let n=0;n<3;n++){const y0=Math.random()*h|0,hh=2+Math.random()*(4+a/8)|0,off=(Math.random()-.5)*a*.8|0;
  for(let y=y0;y<Math.min(h,y0+hh);y++){const r=y*w*4;for(let x=0;x<w;x++){const i=r+x*4,j=r+Math.min(w-1,Math.max(0,x-off))*4;d[i]=o[j];d[i+1]=o[j+1];d[i+2]=o[j+2]}}}}
/* draw-based effects: they paint straight onto the clipped canvas */
function stPixel(x,y,w,h,a){const b=Math.round(4+a/6),pw=Math.max(1,w/b|0),ph=Math.max(1,h/b|0);stTc.width=pw;stTc.height=ph;stTx.drawImage(stBase,x,y,w,h,0,0,pw,ph);sx.imageSmoothingEnabled=false;sx.drawImage(stTc,0,0,pw,ph,x,y,w,h);sx.imageSmoothingEnabled=true}
function stZoom(x,y,w,h,a){const z=1.3+a/60,cx0=x+w/2,cy0=y+h/2;sx.drawImage(stBase,cx0-w/(2*z),cy0-h/(2*z),w/z,h/z,x,y,w,h)}
function stStars(x,y,w,h,dt){sx.fillStyle='#05060d';sx.fillRect(x,y,w,h);if(!STU.stars)STU.stars=Array.from({length:140},()=>({a:Math.random()*6.2832,z:Math.random()}));
 const cx0=x+w/2,cy0=y+h/2,R=Math.hypot(w,h)/2,v=(.25+STU.amt/80)*dt;
 for(const s of STU.stars){s.z-=v;if(s.z<.04){s.z=1;s.a=Math.random()*6.2832}const r=R*(.04/s.z),z=1-s.z;sx.fillStyle=s.a%2<1?'#d8f6ff':'#fcee09';sx.fillRect(cx0+Math.cos(s.a)*r,cy0+Math.sin(s.a)*r,1+z*2.4,1+z*2.4)}}
function stRain(x,y,w,h){const c=Math.ceil(w/10),G='01ABCDEFXYZ#$%&';if(!STU.mx||STU.mx.length!==c)STU.mx=Array.from({length:c},()=>Math.random()*h);sx.font='10px monospace';sx.textAlign='left';
 for(let i=0;i<c;i++){STU.mx[i]+=3+Math.random()*3;if(STU.mx[i]>h+80&&Math.random()<.1)STU.mx[i]=0;
  for(let k=0;k<8;k++){sx.fillStyle='rgba(130,255,170,'+(1-k/8)+')';sx.fillText(G[Math.random()*G.length|0],x+i*10,y+STU.mx[i]-k*10)}}}
function stMedia(x,y,w,h){const m=STU.media;if(!m){sx.fillStyle='#14102a';sx.fillRect(x,y,w,h);sx.fillStyle='#fcee09';sx.font='14px sans-serif';sx.textAlign='center';sx.fillText('Upload an image or video',x+w/2,y+h/2);return}
 const mw=m.videoWidth||m.naturalWidth||1,mh=m.videoHeight||m.naturalHeight||1,k=Math.max(w/mw,h/mh);sx.drawImage(m,x+(w-mw*k)/2,y+(h-mh*k)/2,mw*k,mh*k)}
/* region shape as a canvas path */
function stPath(c,b){c.beginPath();if(STU.mode==='draw'){STU.poly.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();return}
 const[x,y,w,h]=b;if(STU.shape==='ell')c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,6.2832);else if(STU.shape==='dia'){c.moveTo(x+w/2,y);c.lineTo(x+w,y+h/2);c.lineTo(x+w/2,y+h);c.lineTo(x,y+h/2);c.closePath()}else c.rect(x,y,w,h)}
function stApply(b,dt){let[x,y,w,h]=b.map(Math.round);x=Math.max(0,x);y=Math.max(0,y);w=Math.min(SW-x,w);h=Math.min(SH-y,h);if(w<8||h<8)return;
 const f=STU.fx,a=STU.amt;sx.save();stPath(sx,b);sx.clip();
 if(f==='pixel')stPixel(x,y,w,h,a);else if(f==='zoom')stZoom(x,y,w,h,a);else if(f==='stars')stStars(x,y,w,h,dt);else if(f==='media')stMedia(x,y,w,h);
 else{const im=sx.getImageData(x,y,w,h);({thermal:stThermal,neon:stEdges,glitch:stGlitch,invert:stInvert,matrix:stTint})[f](im,w,h,a);stTc.width=w;stTc.height=h;stTx.putImageData(im,0,0);sx.drawImage(stTc,x,y);if(f==='matrix')stRain(x,y,w,h)}
 sx.restore()}
function stDecor(b){
 if(STU.mode==='draw'&&STU.poly.length>1){sx.save();sx.strokeStyle='#fcee09';sx.lineWidth=3;sx.shadowColor='#fcee09';sx.shadowBlur=10;sx.beginPath();STU.poly.forEach((p,i)=>i?sx.lineTo(p[0],p[1]):sx.moveTo(p[0],p[1]));if(STU.done)sx.closePath();sx.stroke();sx.restore()}
 else if(STU.mode==='frame'&&b){sx.save();sx.strokeStyle='#19e3ff';sx.lineWidth=2;sx.shadowColor='#19e3ff';sx.shadowBlur=8;stPath(sx,b);sx.stroke();sx.restore();
  const[x,y,w,h]=b;sx.strokeStyle='#fcee09';sx.lineWidth=3;sx.beginPath();for(const[px1,py1,dx,dy]of[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){sx.moveTo(px1+dx*16,py1);sx.lineTo(px1,py1);sx.lineTo(px1,py1+dy*16)}sx.stroke()}
 if(b&&!STU.pinch){sx.fillStyle='#fcee09';sx.font='12px sans-serif';sx.textAlign='left';sx.fillText(STU.fx+'  '+Math.round(b[2])+'x'+Math.round(b[3]),b[0]+4,Math.max(12,b[1]-6))}
 for(const h of HAND)for(const[i,c]of[[4,'#fcee09'],[8,'#19e3ff']]){const p=stPt(h,i);sx.fillStyle=c;sx.beginPath();sx.arc(p[0],p[1],4,0,6.2832);sx.fill()}
 if(!b&&!STU.poly.length){sx.fillStyle='rgba(7,6,13,.7)';sx.fillRect(0,SH-34,SW,34);sx.fillStyle='#eceaf7';sx.font='13px sans-serif';sx.textAlign='center';
  sx.fillText(STU.mode==='frame'?'Make an L with thumb and index on both hands, then pull your hands apart':'Pinch thumb and index to draw a shape, release to fill it',SW/2,SH-13)}}
/* draws the mirrored camera picture; returns false (and draws a message) when the camera is not running */
function stCam(msg){if(useCam&&vid.readyState>=2){stBx.save();stBx.translate(SW,0);stBx.scale(-1,1);stBx.drawImage(vid,0,0,SW,SH);stBx.restore();sx.drawImage(stBase,0,0);return true}
 sx.fillStyle='#05060d';sx.fillRect(0,0,SW,SH);sx.fillStyle='#948dad';sx.font='16px sans-serif';sx.textAlign='center';sx.fillText(msg||'',SW/2,SH/2);return false}
let stLast=0;
function stFrame(t){if(!STU.on)return;requestAnimationFrame(stFrame);if(t-stLast<30)return;const dt=Math.min(.1,(t-stLast)/1000);stLast=t;MFC++;
 if(!stCam('Start the camera to use Studio'))return;
 const hs=HAND;
 if(STU.mode==='frame'){
  if(hs.length>=2){const p=[];for(const h of hs.slice(0,2))p.push(stPt(h,4),stPt(h,8));const bb=stBBox(p);
   if(bb[2]>30&&bb[3]>30){STU.box=STU.box?STU.box.map((v,i)=>v+(bb[i]-v)*Math.min(1,16*dt)):bb;STU.seen=t}}
  if(STU.box&&t-STU.seen>500)STU.box=null}
 else if(hs[0]){const h=hs[0],a=stPt(h,4),b=stPt(h,8),r=stDist(a,b)/(stDist(stPt(h,0),stPt(h,9))||1);
  if(!STU.pinch&&r<.32){STU.pinch=true;STU.poly=[];STU.done=false}else if(STU.pinch&&r>.45){STU.pinch=false;STU.done=STU.poly.length>8}
  if(STU.pinch){const L=STU.poly[STU.poly.length-1];if(!L||stDist(L,b)>5)STU.poly.push(b)}}
 const box=STU.mode==='frame'?STU.box:(STU.done&&STU.poly.length>2?stBBox(STU.poly):null);
 if(box)stApply(box,dt);stDecor(box)}
/* controls and capture (shared by Studio, Filters, Paint and Explore) */
const stSave=(b,ext)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='steersight-'+Date.now()+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const stClear=()=>{STU.box=null;STU.poly=[];STU.done=false;STU.pinch=false};
$('#sMode').onchange=e=>{STU.mode=e.target.value;stClear()};
$('#sShape').onchange=e=>{STU.shape=e.target.value};
$('#sFx').onchange=e=>{STU.fx=e.target.value;STU.mx=null};
$('#sAmt').addEventListener('input',e=>{STU.amt=+e.target.value});
$('#sClear').onclick=stClear;
$('#sMedia').onclick=()=>$('#sFile').click();
$('#sFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);let m;
 if(f.type.startsWith('video')){m=document.createElement('video');m.src=u;m.loop=true;m.muted=true;m.playsInline=true;m.play()}else{m=new Image();m.src=u}
 STU.media=m;STU.fx='media';$('#sFx').value='media'};
function capSnap(){if(MODE==='explore'){EX.snap=true;return}sv.toBlob(b=>stSave(b,'png'))}
function capRec(){if(STU.rec){STU.rec.stop();return}
 try{const ch=[],mr=new MediaRecorder((MODE==='explore'?gl:sv).captureStream(30),{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm'});
  mr.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};mr.onstop=()=>{stSave(new Blob(ch,{type:'video/webm'}),'webm');STU.rec=null;document.querySelectorAll('.rec').forEach(b=>{b.textContent='Record'})};
  mr.start();STU.rec=mr;document.querySelectorAll('.rec').forEach(b=>{b.textContent='Stop'})}catch(e){toast('Recording is not supported in this browser.')}}
document.querySelectorAll('.snap').forEach(b=>{b.onclick=capSnap});document.querySelectorAll('.rec').forEach(b=>{b.onclick=capRec});
let stBusy=false;
async function ensureCam(say){if(useCam)return;if(stBusy)throw Error('busy');stBusy=true;
 try{say('Starting camera…');await startCam();say('Loading tracking models…');await loadModels();useCam=true;requestAnimationFrame(track)}finally{stBusy=false}}
$('#camGo').onclick=async()=>{try{await ensureCam(toast);$('#camGo').style.display='none';toast('')}catch(e){toast('Camera or tracking models could not load. Check permission and internet access.')}};
addEventListener('keydown',e=>{if(!STU.on)return;const k=e.key;
 if(k>='1'&&k<='9'){STU.fx=stFX[k-1];$('#sFx').value=STU.fx;STU.mx=null}else if(k==='c'||k==='C')stClear();else if(k==='p'||k==='P')capSnap()});
