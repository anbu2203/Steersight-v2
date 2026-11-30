/* 04-vision.js - Camera, MediaPipe models, hand/face tracking loop */
/* ---------- vision ---------- */
const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',M='https://storage.googleapis.com/mediapipe-models/';
const vid=$('#cam'),ov=$('#ov'),oc=ov.getContext('2d');let hands,face;
const pill=(id,txt,c)=>{const e=$(id);e.textContent=txt;e.className='pill '+(c||'')};
async function startCam(){const st=await navigator.mediaDevices.getUserMedia({video:{width:S.res,height:S.res*.75,frameRate:30},audio:false});
 vid.srcObject=st;await vid.play();ov.width=vid.videoWidth;ov.height=vid.videoHeight;pill('#pc','Camera on','ok')}
async function loadModels(){const T=await import(V+'/vision_bundle.mjs');const fs=await T.FilesetResolver.forVisionTasks(V+'/wasm');
 const mk=async(K,url,o)=>{for(const d of['GPU','CPU']){try{return await K.createFromOptions(fs,{baseOptions:{modelAssetPath:url,delegate:d},runningMode:'VIDEO',...o})}catch(e){}}throw Error('model')};
 hands=await mk(T.HandLandmarker,M+'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',{numHands:2});pill('#ph','Hands ready','ok');
 face=await mk(T.FaceLandmarker,M+'face_landmarker/face_landmarker/float16/1/face_landmarker.task',{numFaces:1,outputFacialTransformationMatrixes:true});pill('#pf','Eyes ready','ok')}
const fA=new OE(1,.05),fY=new OE(.8,.02);let last=0,n=0,seen=0,FE=3,avg=20,offT=0,att=0,tot=0,yawD=0;
function track(){requestAnimationFrame(track);const t0=performance.now();if(t0-last<40||vid.readyState<2)return;
 const dtv=(t0-last)/1000;last=t0;const t=t0/1000,W=ov.width,H=ov.height;n++;
 const hs=MODE==='filters'?[]:hands.detectForVideo(vid,t0).landmarks;HAND=hs;oc.clearRect(0,0,W,H);let ang=null;
 const raw=h=>{let x=0,y=0;for(const i of[0,5,9,17]){x+=h[i].x;y+=h[i].y}return[x/4,y/4]};
 if(hs.length>=2){const p=hs.map(raw).map(q=>[(1-q[0])*W,q[1]*H]).sort((a,b)=>a[0]-b[0]);ang=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])*57.2958}
 else if(hs.length===1){const h=hs[0];ang=Math.atan2(-(h[9].x-h[0].x)*W,-(h[9].y-h[0].y)*H)*57.2958}
 if(S.lm){oc.fillStyle='#19e3ff';for(const h of hs)for(const p of h)oc.fillRect(p.x*W-1.5,p.y*H-1.5,3,3);
  if(hs.length>=2){oc.strokeStyle='#fcee09';oc.lineWidth=3;oc.beginPath();const a=raw(hs[0]),b=raw(hs[1]);oc.moveTo(a[0]*W,a[1]*H);oc.lineTo(b[0]*W,b[1]*H);oc.stroke()}}
 if(ang!==null){seen=t;C.angle=ang;C.steer=clamp(map(fA.f(ang,t))*S.sens,-1,1);C.ok=true;if(cal)cal.a.push(ang)}
 else if(t-seen>1){C.ok=false;C.steer=0;fA.t=null}
 if(cal&&t0>cal.end){if(cal.a.length){neutral=cal.a.reduce((a,b)=>a+b)/cal.a.length;fA.t=null;toast('Calibrated. Level hands now read zero.')}else toast('No hands seen. Try again.');cal=null}
 if(MODE==='filters'||(MODE==='drive'&&(S.pan||S.eyes)&&n%FE===0)){const r=face.detectForVideo(vid,t0),m=r.facialTransformationMatrixes[0],l=r.faceLandmarks[0];FACE=l||null;if(l)FACEt=t0;
  if(m){const d=m.data;yawD=fY.f(Math.atan2(-d[2],Math.hypot(d[0],d[1]))*57.2958,t);C.yaw=clamp(yawD/35*S.eye,-1,1)}
  let gz=0;if(l&&l.length>473){const g=(i,a,b)=>(l[i].x-l[a].x)/(l[b].x-l[a].x)-.5;gz=(g(468,33,133)+g(473,362,263))/2}
  const away=!l||Math.abs(yawD)>28/S.eye||Math.abs(gz)>.2/S.eye;offT=away?offT+dtv*FE:0;C.off=S.eyes&&offT>1.5}
 const ms=performance.now()-t0;avg+=(ms-avg)*.1;C.vms=avg;if(avg>40&&FE<8)FE++;
 tot+=dtv;if(!C.off)att+=dtv}
