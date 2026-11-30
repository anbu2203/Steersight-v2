/* 17-filters.js - Face filters: dog, cat, winter, cute hearts, crown, cyber visor */
const FLT={id:'dog',A:null,snow:null,hearts:[],last:0},FLTS=['dog','cat','winter','cute','crown','visor'],
 fP=(L,i)=>[(1-L[i].x)*SW,L[i].y*SH],fD=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),fMix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],
 fAt=(c,p,rot,fn)=>{c.save();c.translate(p[0],p[1]);c.rotate(rot);fn();c.restore()},
 fEll=(c,x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,6.2832);c.fill()},
 fPoly=(c,pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()},
 fHeart=(c,x,y,s,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x,y+s*.35);c.bezierCurveTo(x-s*.9,y-s*.2,x-s*.5,y-s*.85,x,y-s*.35);c.bezierCurveTo(x+s*.5,y-s*.85,x+s*.9,y-s*.2,x,y+s*.35);c.fill()},
 fStar=(c,x,y,s,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x,y,x+s,y);c.quadraticCurveTo(x,y,x,y+s);c.quadraticCurveTo(x,y,x-s,y);c.quadraticCurveTo(x,y,x,y-s);c.fill()},
 fBlush=(c,p,r)=>{const g=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r);g.addColorStop(0,'rgba(255,110,150,.55)');g.addColorStop(1,'rgba(255,110,150,0)');c.fillStyle=g;c.beginPath();c.arc(p[0],p[1],r,0,6.2832);c.fill()};
/* Face anchors in Studio-canvas pixels from the 468/478 face-mesh landmarks (mirrored like the picture). */
function fAnchors(L){
 if(!L||L.length<468)return null;
 const[a,b]=[fP(L,33),fP(L,263)].sort((p,q)=>p[0]-q[0]),top=fP(L,10),chin=fP(L,152),nose=fP(L,1),m1=fP(L,13),m2=fP(L,14),
  [mcL,mcR]=[fP(L,61),fP(L,291)].sort((p,q)=>p[0]-q[0]),H=fD(top,chin)||1,w=fD(fP(L,234),fP(L,454))||H*.7,io=fD(a,b)||w*.6,
  [iA,iB]=(L.length>473?[fP(L,468),fP(L,473)]:[a,b]).sort((p,q)=>p[0]-q[0]);
 return{a,b,top,chin,nose,H,w,io,iA,iB,mo:Math.max(0,Math.min(1,(fD(m1,m2)/H-.03)/.07)),roll:Math.atan2(b[1]-a[1],b[0]-a[0]),
  eye:fMix(a,b,.5),mouth:fMix(m1,m2,.5),cL:fMix(a,mcL,.62),cR:fMix(b,mcR,.62)}}
const fLerp=(p,c,k)=>typeof c==='number'?p+(c-p)*k:Array.isArray(c)?c.map((v,i)=>fLerp(p[i],v,k)):Object.fromEntries(Object.keys(c).map(key=>[key,fLerp(p[key],c[key],k)]));
FLT.fx={
 none:()=>{},
 dog:(c,A,t)=>{if(!A)return;const{w,roll,top,nose,mouth,io,H,mo}=A;
  for(const s of[-1,1])fAt(c,top,roll,()=>{c.save();c.translate(s*w*.46,w*.08);c.rotate(s*.28);fEll(c,0,w*.2,w*.17,w*.32,'#7a4a22');fEll(c,0,w*.22,w*.1,w*.22,'#a9703a');c.restore()});
  fAt(c,nose,roll,()=>{fEll(c,0,io*.12,io*.34,io*.24,'rgba(245,228,200,.9)');fEll(c,0,0,io*.2,io*.14,'#1b1515');fEll(c,-io*.06,-io*.04,io*.05,io*.03,'rgba(255,255,255,.8)')});
  if(mo>.2)fAt(c,mouth,roll,()=>{const L=H*.14*mo,wg=Math.sin(t*.012)*io*.04;c.fillStyle='#ff6b8a';c.beginPath();c.moveTo(-io*.14,0);c.quadraticCurveTo(-io*.16+wg,L,wg,L*1.05);c.quadraticCurveTo(io*.16+wg,L,io*.14,0);c.closePath();c.fill();
   c.strokeStyle='#d94a6a';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(wg*.6,L*.8);c.stroke()})},
 cat:(c,A)=>{if(!A)return;const{w,roll,top,nose,cL,cR,io}=A;
  for(const s of[-1,1])fAt(c,top,roll,()=>{const x=s*w*.34,y=w*.06;fPoly(c,[[x-w*.2,y],[x+w*.2,y],[x+s*w*.04,y-w*.5]],'#4a4a55');fPoly(c,[[x-w*.1,y-w*.02],[x+w*.1,y-w*.02],[x+s*w*.03,y-w*.32]],'#ff9bb8')});
  fAt(c,nose,roll,()=>{fPoly(c,[[-io*.1,-io*.04],[io*.1,-io*.04],[0,io*.1]],'#ff7fa3');c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2;
   for(const s of[-1,1])for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(s*io*.3,io*.1+k*io*.07);c.lineTo(s*io*1.1,io*.1+k*io*.22);c.stroke()}});
  fBlush(c,cL,io*.35);fBlush(c,cR,io*.35)},
 winter:(c,A,t,dt)=>{
  if(!FLT.snow)FLT.snow=Array.from({length:130},()=>({x:Math.random()*SW,y:Math.random()*SH,r:1+Math.random()*2.6,v:30+Math.random()*50,p:Math.random()*6.28}));
  const g=c.createRadialGradient(SW/2,SH/2,SH*.35,SW/2,SH/2,SH*.85);g.addColorStop(0,'rgba(200,230,255,0)');g.addColorStop(1,'rgba(200,230,255,.38)');c.fillStyle=g;c.fillRect(0,0,SW,SH);
  if(A){const{w,roll,top,nose,io}=A;fAt(c,nose,roll,()=>fEll(c,0,0,io*.16,io*.14,'rgba(255,70,80,.9)'));
   fAt(c,top,roll,()=>{c.fillStyle='#d94a4a';c.beginPath();c.arc(0,w*.08,w*.48,Math.PI,0);c.closePath();c.fill();c.fillStyle='#f4f4f8';c.fillRect(-w*.5,0,w,w*.14);
    c.fillStyle='rgba(255,255,255,.35)';for(let k=-3;k<=3;k++)c.fillRect(k*w*.13-2,-w*.38+Math.abs(k)*w*.04,4,w*.3);fEll(c,0,-w*.42,w*.12,w*.12,'#ffffff')})}
  c.fillStyle='rgba(255,255,255,.9)';for(const p of FLT.snow){p.y+=p.v*dt;p.x+=Math.sin(t*.002+p.p)*12*dt;if(p.y>SH+4){p.y=-4;p.x=Math.random()*SW}c.beginPath();c.arc(p.x,p.y,p.r,0,6.2832);c.fill()}},
 cute:(c,A,t,dt)=>{const hs=FLT.hearts;
  if(A&&Math.random()<dt*5)hs.push({x:A.top[0]+(Math.random()-.5)*A.w*.9,y:A.top[1]-A.w*.1,v:30+Math.random()*30,s:6+Math.random()*9,l:0,c:['#ff6b9d','#ff9bc2','#ffd1e3','#ff4d88'][Math.random()*4|0]});
  for(let i=hs.length-1;i>=0;i--){const h=hs[i];h.l+=dt;h.y-=h.v*dt;h.x+=Math.sin(h.l*4+i)*20*dt;if(h.l>2.2)hs.splice(i,1);else{c.globalAlpha=Math.max(0,1-h.l/2.2);fHeart(c,h.x,h.y,h.s,h.c);c.globalAlpha=1}}
  if(!A)return;const{cL,cR,io,eye,w,H}=A;fBlush(c,cL,io*.4);fBlush(c,cR,io*.4);
  for(let k=0;k<5;k++){const an=t*.001*(k+1)+k*1.3,rr=w*(.62+.08*Math.sin(t*.003+k));fStar(c,eye[0]+Math.cos(an)*rr,eye[1]-H*.1+Math.sin(an)*rr*.8,3+2*Math.abs(Math.sin(t*.004+k)),'rgba(255,255,255,.9)')}
  for(const p of[A.iA,A.iB])fStar(c,p[0]-io*.06,p[1]-io*.06,io*.09,'rgba(255,255,255,.95)')},
 crown:(c,A,t)=>{if(!A)return;const{w,roll,top}=A;
  fAt(c,top,roll,()=>{const y=w*.05,h=w*.34,x=w*.36;c.fillStyle='#f5c518';c.beginPath();c.moveTo(-x,y);c.lineTo(-x,y-h*.55);c.lineTo(-x*.5,y-h*.2);c.lineTo(0,y-h);c.lineTo(x*.5,y-h*.2);c.lineTo(x,y-h*.55);c.lineTo(x,y);c.closePath();c.fill();
   c.strokeStyle='#b8860b';c.lineWidth=2;c.stroke();for(const[jx,jy,col]of[[-x*.6,y-h*.1,'#e63946'],[0,y-h*.2,'#3a86ff'],[x*.6,y-h*.1,'#2ecc71']])fEll(c,jx,jy,w*.045,w*.045,col);
   for(let k=0;k<4;k++)fStar(c,(k-1.5)*w*.28,y-h-w*.08-Math.abs(Math.sin(t*.004+k))*w*.1,3+2*Math.abs(Math.sin(t*.005+k*2)),'rgba(255,248,200,.95)')})},
 visor:(c,A,t)=>{if(!A)return;const{eye,roll,io,w,H,top,chin,a,b}=A;
  fAt(c,eye,roll,()=>{const vw=io*1.95,vh=io*.5,g=c.createLinearGradient(-vw/2,0,vw/2,0);g.addColorStop(0,'rgba(25,227,255,.55)');g.addColorStop(1,'rgba(255,46,136,.55)');
   c.fillStyle=g;c.beginPath();c.moveTo(-vw/2+vh*.3,-vh/2);c.lineTo(vw/2,-vh/2);c.lineTo(vw/2-vh*.3,vh/2);c.lineTo(-vw/2,vh/2);c.closePath();c.fill();c.strokeStyle='#19e3ff';c.lineWidth=2;c.stroke();
   c.fillStyle='rgba(255,255,255,.55)';c.fillRect(Math.sin(t*.003)*vw*.45-2,-vh/2,4,vh)});
  const cx0=(a[0]+b[0])/2,cy0=(top[1]+chin[1])/2,hw=w*.62,hh=H*.62;c.strokeStyle='#fcee09';c.lineWidth=2.5;c.beginPath();
  for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const x=cx0+u*hw,y=cy0+v*hh;c.moveTo(x-u*16,y);c.lineTo(x,y);c.lineTo(x,y-v*16)}c.stroke();
  c.fillStyle='#fcee09';c.font='12px sans-serif';c.textAlign='left';c.fillText('face lock  '+Math.round(io)+' px',cx0-hw,cy0-hh-6)}};
function fltFrame(t){if(MODE!=='filters')return;requestAnimationFrame(fltFrame);if(t-FLT.last<30)return;const dt=Math.min(.1,(t-FLT.last)/1000);FLT.last=t;MFC++;
 if(!stCam('Start the camera to use face filters'))return;
 const cur=FACE&&t-FACEt<400?fAnchors(FACE):null;
 if(cur)FLT.A=FLT.A?fLerp(FLT.A,cur,1-Math.exp(-20*dt)):cur;else if(t-FACEt>400)FLT.A=null;
 FLT.fx[FLT.id](sx,FLT.A,t,dt);
 if(!FLT.A){sx.fillStyle='rgba(7,6,13,.7)';sx.fillRect(0,SH-34,SW,34);sx.fillStyle='#eceaf7';sx.font='13px sans-serif';sx.textAlign='center';sx.fillText('Look at the camera so your face can be tracked',SW/2,SH-13)}}
$('#fFx').onchange=e=>{FLT.id=e.target.value;FLT.hearts=[]};
addEventListener('keydown',e=>{if(MODE!=='filters')return;const k=e.key;
 if(k>='1'&&k<='6'){FLT.id=FLTS[k-1];$('#fFx').value=FLT.id;FLT.hearts=[]}else if(k==='0'){FLT.id='none';$('#fFx').value='none'}else if(k==='p'||k==='P')capSnap()});
