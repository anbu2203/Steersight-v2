/* 19-explore.js - Explore: an AR diorama you walk around, zoom, pick up and put down things in with hand gestures */
const EXFOV=55,
 EX={yaw:.7,pitch:.75,dist:26,tx:0,tz:0,ar:false,time:.55,objs:[],trees:[],clouds:[],hold:null,hover:null,down:false,pan:null,zoom:null,orbit:null,
  hx:0,hz:0,score:0,total:5,msg:'',g:'none',cur:null,ptr:null,m:null,snap:false,built:false,last:0,hud:0,sc:null,cam:null,burst:null},
 exClamp=v=>clamp(v,-17,17),
 /* terrain height: flat pad in the middle, rolling hills outside */
 exH=(x,z)=>{const k=clamp((Math.hypot(x,z)-2.6)/4,0,1);return k*k*(3-2*k)*(.9+.55*Math.sin(x*.3)*Math.cos(z*.34)+.25*Math.sin(x*.7+z*.5))},
 exAsp=()=>(gl.clientWidth||960)/(gl.clientHeight||540),
 exNorm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},
 exCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* ----- camera maths (plain numbers, so it can be tested without WebGL) ----- */
function exCamPos(){const c=Math.cos(EX.pitch);return[EX.tx+Math.sin(EX.yaw)*c*EX.dist,Math.sin(EX.pitch)*EX.dist,EX.tz+Math.cos(EX.yaw)*c*EX.dist]}
function exBasis(){const P=exCamPos(),f=exNorm([EX.tx-P[0],-P[1],EX.tz-P[2]]),r=exNorm([-f[2],0,f[0]]);return{P,f,r,u:exCross(r,f)}}
function exRay(nx,ny){const{P,f,r,u}=exBasis(),k=Math.tan(EXFOV*Math.PI/360),x=(nx*2-1)*k*exAsp(),y=(1-ny*2)*k;
 return{o:P,d:exNorm([f[0]+r[0]*x+u[0]*y,f[1]+r[1]*x+u[1]*y,f[2]+r[2]*x+u[2]*y])}}
function exPlane(ray,y){if(Math.abs(ray.d[1])<1e-4)return null;const t=(y-ray.o[1])/ray.d[1];return t>0?[ray.o[0]+ray.d[0]*t,y,ray.o[2]+ray.d[2]*t]:null}
function exPick(ray){let best=null,bt=1e9;
 for(const o of EX.objs){if(o===EX.hold)continue;const c=[o.x-ray.o[0],o.y-ray.o[1],o.z-ray.o[2]],tc=c[0]*ray.d[0]+c[1]*ray.d[1]+c[2]*ray.d[2];if(tc<0)continue;
  if(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]-tc*tc<=Math.pow(o.r*1.5+.15,2)&&tc<bt){bt=tc;best=o}}return best}
function exProject(p){const{P,f,r,u}=exBasis(),v=[p[0]-P[0],p[1]-P[1],p[2]-P[2]],k=Math.tan(EXFOV*Math.PI/360),z=v[0]*f[0]+v[1]*f[1]+v[2]*f[2];
 return[((v[0]*r[0]+v[1]*r[1]+v[2]*r[2])/(z*k*exAsp())+1)/2,(1-(v[0]*u[0]+v[1]*u[1]+v[2]*u[2])/(z*k))/2]}
function exFwd(){const P=exCamPos(),x=EX.tx-P[0],z=EX.tz-P[2],l=Math.hypot(x,z)||1;return[x/l,z/l]}
/* ----- game logic ----- */
function exScore(){const n=EX.objs.filter(o=>o.type==='crystal'&&o.state==='rest'&&Math.hypot(o.x,o.z)<2.3).length;
 if(n===EX.total&&EX.score!==n){EX.msg='All crystals collected!';exBurst()}else if(n<EX.total)EX.msg='';EX.score=n}
function exLand(o){o.x=exClamp(o.x);o.z=exClamp(o.z);o.y=exH(o.x,o.z)+o.r;exScore()}
function exRelease(){const e=EX;if(e.hold){e.hold.state='fall';e.hold.vy=0;e.hold=null}e.down=false;e.pan=null}
function exStep(dt,t){for(const o of EX.objs){
 if(o.state==='held'){const k=Math.min(1,14*dt);o.x+=(EX.hx-o.x)*k;o.z+=(EX.hz-o.z)*k;o.y+=(3+Math.sin(t*4)*.06-o.y)*k}
 else if(o.state==='fall'){o.vy-=18*dt;o.y+=o.vy*dt;const g=exH(o.x,o.z)+o.r;if(o.y<=g){o.y=g;if(Math.abs(o.vy)>2.5)o.vy=-o.vy*.3;else{o.vy=0;o.state='rest';exLand(o)}}}}}
/* I = input snapshot {has,g,pinch,fist,peace,palm,two,nx,ny} from hands or mouse (null = nothing visible) */
function exInput(I,dt){const e=EX;
 if(!I){e.g='none';e.zoom=null;e.orbit=null;e.cur=null;exRelease();e.hover=null;return}
 e.g=I.g;e.cur={x:I.nx,y:I.ny,down:I.pinch};
 if(I.two!=null){if(!e.zoom)e.zoom={d0:I.two,k0:e.dist};else e.dist=clamp(e.zoom.k0*e.zoom.d0/Math.max(I.two,.05),5,45)}else e.zoom=null;
 if(I.fist&&I.palm){if(e.orbit){e.yaw-=(I.palm[0]-e.orbit[0])*3;e.pitch=clamp(e.pitch+(I.palm[1]-e.orbit[1])*2.5,.2,1.35)}e.orbit=I.palm.slice()}else e.orbit=null;
 if(I.peace){const f=exFwd();e.tx=exClamp(e.tx+f[0]*6*dt);e.tz=exClamp(e.tz+f[1]*6*dt)}
 if(I.two!=null){e.hover=null;return}
 const ray=exRay(I.nx,I.ny);
 if(I.pinch){
  if(!e.down){e.down=true;const o=exPick(ray);
   if(o){e.hold=o;o.state='held';o.vy=0;const h=exPlane(ray,3);e.hx=h?exClamp(h[0]):o.x;e.hz=h?exClamp(h[2]):o.z}
   else{const g=exPlane(ray,0);e.pan=g?{x:g[0],z:g[2]}:null}}
  else if(e.hold){const h=exPlane(ray,3);if(h){e.hx=exClamp(h[0]);e.hz=exClamp(h[2])}}
  else if(e.pan){const g=exPlane(ray,0);if(g){e.tx=exClamp(e.tx+(e.pan.x-g[0])*.8);e.tz=exClamp(e.tz+(e.pan.z-g[2])*.8)}}
  e.hover=null}
 else{exRelease();e.hover=exPick(ray)}}
function exFromHands(hs,dt){if(!hs.length)return null;
 const G=hs.map(gesture),pi=G.findIndex(g=>g.name==='pinch'),p=G[pi>=0?pi:Math.max(0,G.findIndex(g=>g.name!=='fist'))],fi=G.findIndex(g=>g.name==='fist'),
  both=G.length>=2&&G[0].name==='pinch'&&G[1].name==='pinch',k=1-Math.exp(-18*dt),tx=pi>=0?p.mx:p.sx,ty=pi>=0?p.my:p.sy;
 EX.ptr=EX.ptr?[EX.ptr[0]+(tx-EX.ptr[0])*k,EX.ptr[1]+(ty-EX.ptr[1])*k]:[tx,ty];
 return{has:true,g:both?'two-hand pinch':fi>=0?'fist':G.some(g=>g.name==='peace')?'peace':p.name,pinch:pi>=0,fist:fi>=0,peace:G.some(g=>g.name==='peace'),
  palm:fi>=0?G[fi].palm:null,two:both?gD(G[0].mid,G[1].mid):null,nx:EX.ptr[0],ny:EX.ptr[1]}}
function exFromMouse(){const m=EX.m;if(!m)return null;
 return{has:true,g:m.down?(m.b===2?'fist':'pinch'):'point',pinch:m.down&&m.b!==2,fist:m.down&&m.b===2,peace:false,palm:[m.x*GA,m.y],two:null,nx:m.x,ny:m.y}}
function exResetView(){EX.yaw=.7;EX.pitch=.75;EX.dist=26;EX.tx=0;EX.tz=0}
function exResetObjs(){exRelease();for(const o of EX.objs){o.state='rest';o.vy=0;o.x=o.home[0];o.z=o.home[1];o.y=exH(o.x,o.z)+o.r}EX.score=0;EX.msg='';exScore()}
/* ----- scene ----- */
function exBurst(){if(!EX.sc)return;const N=80,p=new Float32Array(N*3),v=[];
 for(let i=0;i<N;i++){p[i*3]=0;p[i*3+1]=1;p[i*3+2]=0;v.push([(Math.random()-.5)*7,4+Math.random()*6,(Math.random()-.5)*7])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.PointsMaterial({color:0xfcee09,size:.35,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),pts=new THREE.Points(g,m);pts.frustumCulled=false;
 if(EX.burst)EX.sc.remove(EX.burst.pts);EX.sc.add(pts);EX.burst={pts,v,p,age:0}}
function exApplyAR(){const ar=$('#arv');EX.env.visible=!EX.ar;EX.sc.background=EX.ar?null:EX.skyc;EX.sc.fog.color.copy(EX.skyc);EX.sc.fog.near=EX.ar?1000:45;EX.sc.fog.far=EX.ar?1100:150;
 if(EX.ar){R.setClearColor(0x000000,0);if(vid.srcObject&&ar.srcObject!==vid.srcObject){ar.srcObject=vid.srcObject;ar.play()}}
 ar.style.display=MODE==='explore'&&EX.ar?'block':'none'}
function exTime(v){EX.time=v;const d=Math.sin(v*Math.PI),sk=new THREE.Color();
 if(d<.3)sk.set(0x0b1230).lerp(new THREE.Color(0xf2a76a),d/.3);else sk.set(0xf2a76a).lerp(new THREE.Color(0x9ed0f0),(d-.3)/.7);
 EX.skyc=sk;EX.hemi.intensity=.3+.7*d;EX.sun.intensity=.1+.8*d;EX.sun.position.set(Math.cos(v*Math.PI)*30,8+d*26,12);EX.fm.opacity=.95*(1-d);exApplyAR()}
function exBuild(){if(EX.built)return;EX.built=true;
 const S2=EX.sc=new THREE.Scene();EX.cam=new THREE.PerspectiveCamera(EXFOV,exAsp(),.1,300);EX.D=new THREE.Object3D();
 S2.fog=new THREE.Fog(0x9ed0f0,45,150);EX.hemi=new THREE.HemisphereLight(0xdff0ff,0x5a7a45,.9);EX.sun=new THREE.DirectionalLight(0xfff0d6,.8);S2.add(EX.hemi,EX.sun);
 /* terrain: shaded by height, on a solid earth block like a diorama */
 const G=new THREE.PlaneGeometry(36,36,48,48);G.rotateX(-1.5708);const P=G.attributes.position,col=new Float32Array(P.count*3),cA=new THREE.Color(0x8fd06a),cB=new THREE.Color(0x4a8744),cc=new THREE.Color();
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),h=exH(x,z);P.setY(i,h);cc.copy(cA).lerp(cB,Math.min(1,h/1.7));cc.offsetHSL(0,0,Math.sin(x*3.1)*Math.cos(z*2.7)*.02);col[i*3]=cc.r;col[i*3+1]=cc.g;col[i*3+2]=cc.b}
 G.setAttribute('color',new THREE.BufferAttribute(col,3));G.computeVertexNormals();S2.add(new THREE.Mesh(G,new THREE.MeshLambertMaterial({vertexColors:true})));
 const base=new THREE.Mesh(new THREE.BoxGeometry(36,3,36),new THREE.MeshLambertMaterial({color:0x7a5535}));base.position.y=-1.62;S2.add(base);
 /* collection pad */
 EX.pad=new THREE.Mesh(new THREE.RingGeometry(1.7,2.3,48),new THREE.MeshBasicMaterial({color:0xfcee09,transparent:true,opacity:.8,side:THREE.DoubleSide}));EX.pad.rotation.x=-1.5708;EX.pad.position.y=.05;
 const padIn=new THREE.Mesh(new THREE.CircleGeometry(1.7,48),new THREE.MeshBasicMaterial({color:0x19e3ff,transparent:true,opacity:.18,side:THREE.DoubleSide}));padIn.rotation.x=-1.5708;padIn.position.y=.04;S2.add(EX.pad,padIn);
 /* water and clouds (hidden in AR) */
 EX.wt=new THREE.CanvasTexture(cv(128,128,(x,w,h)=>{x.fillStyle='#2a8fc7';x.fillRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=2;for(let i=0;i<14;i++){const y0=Math.random()*h,x0=Math.random()*w;x.beginPath();x.moveTo(x0,y0);x.quadraticCurveTo(x0+14,y0-6,x0+28,y0);x.stroke()}}));
 EX.wt.wrapS=EX.wt.wrapT=THREE.RepeatWrapping;EX.wt.repeat.set(18,18);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshPhongMaterial({map:EX.wt,transparent:true,opacity:.85,shininess:80,specular:0x99ccee}));water.rotation.x=-1.5708;water.position.y=-.9;
 EX.env=new THREE.Group();EX.env.add(water);
 for(let i=0;i<10;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cT,fog:false,transparent:true,depthWrite:false,opacity:.75}));s.scale.set(34,12,1);s.position.set(-90+Math.random()*180,28+Math.random()*14,-70-Math.random()*40);EX.env.add(s);EX.clouds.push(s)}
 S2.add(EX.env);
 /* trees (instanced, swaying) */
 const TN=26,lam=c=>new THREE.MeshLambertMaterial({color:c});
 EX.tm=[new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.24,1.5,6),lam(0x6b4a2f),TN),new THREE.InstancedMesh(new THREE.ConeGeometry(1.1,2.4,7),lam(0x2f7a3a),TN),new THREE.InstancedMesh(new THREE.ConeGeometry(.8,1.8,7),lam(0x3f9a48),TN)];
 for(const m of EX.tm){m.frustumCulled=false;S2.add(m)}
 while(EX.trees.length<TN){const x=(Math.random()*2-1)*16,z=(Math.random()*2-1)*16;if(Math.hypot(x,z)>7)EX.trees.push({x,z,s:.8+Math.random()*.7,p:Math.random()*6.28})}
 /* fireflies: glow at night */
 const FN=40,fp=new Float32Array(FN*3);EX.ff=[];for(let i=0;i<FN;i++)EX.ff.push({x:(Math.random()*2-1)*15,y:.6+Math.random()*3,z:(Math.random()*2-1)*15,p:Math.random()*6.28,s:.4+Math.random()*.8});
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));EX.fm=new THREE.PointsMaterial({color:0xffee88,size:.4,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
 EX.fp=new THREE.Points(fg,EX.fm);EX.fp.frustumCulled=false;S2.add(EX.fp);
 /* things to pick up */
 const hues=[0x19e3ff,0xff2e88,0xfcee09,0x6dff8a,0xff9a3c],gT=new THREE.CanvasTexture(radial(64,[[0,'rgba(255,255,255,.9)'],[.4,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']])),
  glow=(c,s)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gT,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));sp.scale.set(s,s,1);return sp},defs=[];
 hues.forEach(h=>defs.push(['crystal',h]));[0,1,2].forEach(()=>defs.push(['crate',0]));[0xe63946,0x3a86ff,0xffbe0b].forEach(c=>defs.push(['ball',c]));[0,1].forEach(()=>defs.push(['mush',0]));defs.push(['lantern',0]);
 EX.total=hues.length;
 for(const[type,c]of defs){const g=new THREE.Group();let r=.5;
  if(type==='crystal'){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.5,0),new THREE.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:.55,shininess:100,flatShading:true}));m.scale.y=1.5;g.add(m,glow(c,2.6));r=.75}
  else if(type==='crate'){g.add(new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),lam(0xb07a3c)));r=.45}
  else if(type==='ball'){g.add(new THREE.Mesh(new THREE.SphereGeometry(.5,18,12),new THREE.MeshPhongMaterial({color:c,shininess:90})));r=.5}
  else if(type==='mush'){const st=new THREE.Mesh(new THREE.CylinderGeometry(.13,.17,.5,10),lam(0xf3e9d2));st.position.y=-.25;g.add(st,new THREE.Mesh(new THREE.SphereGeometry(.5,14,8,0,6.2832,0,1.5708),lam(0xd9382f)))}
  else{g.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.7,.5),new THREE.MeshPhongMaterial({color:0xffc857,emissive:0xffa000,emissiveIntensity:.8})),glow(0xffb040,2.4));r=.35}
  const o={g,type,r,x:6,z:0,y:0,vy:0,state:'rest',ph:Math.random()*6.28,home:[6,0]};
  for(let n=0;n<80;n++){const a=Math.random()*6.2832,d=4+Math.random()*10,x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(EX.trees.every(q=>Math.hypot(q.x-x,q.z-z)>1.4)&&EX.objs.every(q=>Math.hypot(q.x-x,q.z-z)>1.6)){o.x=x;o.z=z;break}}
  o.y=exH(o.x,o.z)+o.r;o.home=[o.x,o.z];S2.add(g);EX.objs.push(o)}
 exTime(EX.time)}
function exAnim(t,dt){const D=EX.D;
 EX.wt.offset.x=(t*.00004)%1;EX.wt.offset.y=(t*.00006)%1;
 EX.trees.forEach((q,i)=>{const h=exH(q.x,q.z),sw=Math.sin(t*.0012+q.p)*.03;D.scale.set(q.s,q.s,q.s);D.rotation.set(0,0,sw);
  D.position.set(q.x,h+.75*q.s,q.z);D.updateMatrix();EX.tm[0].setMatrixAt(i,D.matrix);D.position.set(q.x,h+2.4*q.s,q.z);D.updateMatrix();EX.tm[1].setMatrixAt(i,D.matrix);D.position.set(q.x,h+3.4*q.s,q.z);D.updateMatrix();EX.tm[2].setMatrixAt(i,D.matrix)});
 for(const m of EX.tm)m.instanceMatrix.needsUpdate=true;
 const fa=EX.fp.geometry.attributes.position.array;EX.ff.forEach((f,i)=>{fa[i*3]=f.x+Math.sin(t*.0008*f.s+f.p)*.9;fa[i*3+1]=f.y+Math.sin(t*.001*f.s+f.p*2)*.4;fa[i*3+2]=f.z+Math.cos(t*.0007*f.s+f.p)*.9});EX.fp.geometry.attributes.position.needsUpdate=true;
 EX.pad.material.opacity=.55+.25*Math.sin(t*.004)+EX.score*.04;
 for(const o of EX.objs){const sc2=o===EX.hold?1.2:o===EX.hover?1.12:1,bob=o.type==='crystal'&&o.state==='rest'?Math.sin(t*.002+o.ph)*.1:0;
  o.g.position.set(o.x,o.y+bob,o.z);o.g.scale.set(sc2,sc2,sc2);if(o.type==='crystal')o.g.rotation.y=t*.001+o.ph}
 const b=EX.burst;if(b){b.age+=dt;for(let i=0;i<b.v.length;i++){b.v[i][1]-=9*dt;b.p[i*3]+=b.v[i][0]*dt;b.p[i*3+1]+=b.v[i][1]*dt;b.p[i*3+2]+=b.v[i][2]*dt}
  b.pts.geometry.attributes.position.needsUpdate=true;b.pts.material.opacity=Math.max(0,1-b.age/2.2);if(b.age>2.2){EX.sc.remove(b.pts);EX.burst=null}}}
function exHud(){const e=EX;$('#exhud').textContent='Gesture: '+e.g+'   Crystals on the pad: '+e.score+' of '+e.total+(e.msg?'\n'+e.msg:'')+(EX.ar&&!useCam?'\nStart the camera to see the AR background':'');
 const c=$('#excur');if(e.cur){c.style.display='block';c.style.left=e.cur.x*100+'%';c.style.top=e.cur.y*100+'%';c.classList.toggle('down',!!e.cur.down)}else c.style.display='none'}
function exFrame(t){if(MODE!=='explore')return;requestAnimationFrame(exFrame);if(t-EX.last<1000/S.fps-2)return;const dt=Math.min(.05,(t-EX.last)/1000);EX.last=t;MFC++;
 exInput(useCam&&HAND.length?exFromHands(HAND,dt):exFromMouse(),dt);exStep(dt,t);exAnim(t,dt);
 const P=exCamPos();EX.cam.position.set(P[0],P[1],P[2]);EX.cam.lookAt(EX.tx,0,EX.tz);const as=exAsp();if(Math.abs(EX.cam.aspect-as)>.01){EX.cam.aspect=as;EX.cam.updateProjectionMatrix()}
 R.render(EX.sc,EX.cam);if(EX.snap){EX.snap=false;gl.toBlob(b=>stSave(b,'png'))}
 if(t-EX.hud>120){EX.hud=t;exHud()}}
function exStart(){exBuild();size();exApplyAR();EX.last=0;requestAnimationFrame(exFrame)}
/* mouse fallback: left drag grabs, right drag rotates, wheel zooms */
const exMouse=e=>{const r=gl.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
gl.addEventListener('pointerdown',e=>{if(MODE!=='explore')return;const[x,y]=exMouse(e);EX.m={x,y,down:true,b:e.button}});
gl.addEventListener('pointermove',e=>{if(MODE!=='explore')return;const[x,y]=exMouse(e);EX.m=EX.m?{...EX.m,x,y}:{x,y,down:false,b:0}});
addEventListener('pointerup',()=>{if(EX.m)EX.m.down=false});
gl.addEventListener('pointerleave',()=>{if(!EX.m||!EX.m.down)EX.m=null});
gl.addEventListener('contextmenu',e=>{if(MODE==='explore')e.preventDefault()});
gl.addEventListener('wheel',e=>{if(MODE!=='explore')return;e.preventDefault();EX.dist=clamp(EX.dist*Math.exp(e.deltaY*.001),5,45)},{passive:false});
addEventListener('keydown',e=>{if(MODE!=='explore')return;const k=e.key;
 if(k.startsWith('Arrow'))e.preventDefault();
 if(k==='ArrowLeft')EX.yaw+=.08;else if(k==='ArrowRight')EX.yaw-=.08;else if(k==='ArrowUp')EX.pitch=clamp(EX.pitch+.05,.2,1.35);else if(k==='ArrowDown')EX.pitch=clamp(EX.pitch-.05,.2,1.35);
 else if(k==='+'||k==='=')EX.dist=clamp(EX.dist*.92,5,45);else if(k==='-')EX.dist=clamp(EX.dist*1.08,5,45);else if(k==='r'||k==='R')exResetView();else if(k==='p'||k==='P')capSnap()});
$('#eAr').onchange=e=>{EX.ar=e.target.checked;if(EX.built)exApplyAR()};
$('#eT').addEventListener('input',e=>{const v=+e.target.value/100;if(EX.built)exTime(v);else EX.time=v});
$('#eRv').onclick=exResetView;$('#eRo').onclick=exResetObjs;
