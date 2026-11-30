/* 10-cockpit.js - Cockpit interior, live instrument cluster, steering wheel, resize */
/* cockpit: dashboard, live instrument cluster, screen, wheel, hood */
const leT=tex(cv(128,128,(x,w,h)=>{x.fillStyle='#1d2127';x.fillRect(0,0,w,h);spk(x,w,h,2500,.5,['#0e1013','#2b313a','#151920'])}),6,3);
const lm=new THREE.MeshPhongMaterial({map:leT,shininess:18,specular:0x222222}),pl=new THREE.MeshPhongMaterial({color:0x14171b,shininess:60,specular:0x333333}),hoodM=new THREE.MeshPhongMaterial({color:0x252b33,shininess:110,specular:0x99aabb});
const cp=new THREE.Group();sc.add(cp);const cadd=(m,x,y,z,rx,rz)=>{m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;cp.add(m)};
cadd(bx(2.7,.34,.9,lm),0,.64,-.82);cadd(bx(1.1,.16,.4,lm),0,.86,-.66,.15);cadd(bx(2.9,.08,1.5,pl),0,1.63,-.4);cadd(bx(.7,.04,.4,pl),-.5,1.55,-.35);
for(const s of[-1,1])cadd(bx(.1,1.05,.1,pl),s*1.22,1.1,-.78,0,-s*.2);
cadd(bx(2.3,.08,1.9,hoodM),0,.72,-1.85);cadd(bx(.9,.02,.03,dark),-.45,.77,-.98,0,.12);cadd(bx(.9,.02,.03,dark),.45,.77,-.98,0,-.12);cadd(bx(.4,.05,.06,pl),0,1.42,-.7);
const scrT=new THREE.CanvasTexture(cv(128,80,(x,w,h)=>{x.fillStyle='#0d2a3d';x.fillRect(0,0,w,h);x.strokeStyle='#19e3ff';x.lineWidth=3;x.beginPath();x.moveTo(20,70);x.lineTo(60,40);x.lineTo(70,50);x.lineTo(110,10);x.stroke();x.fillStyle='#fcee09';x.fillRect(58,36,8,8)}));
cadd(bx(.42,.26,.04,new THREE.MeshBasicMaterial({map:scrT})),.62,.9,-.8,-.25);
const cc=cv(256,128,()=>{}),cx=cc.getContext('2d'),clT=new THREE.CanvasTexture(cc);
function cluster(k,rp,g,st){cx.fillStyle='#07090c';cx.fillRect(0,0,256,128);
 const dial=(x0,v,m)=>{cx.lineWidth=6;cx.strokeStyle='#2a2540';cx.beginPath();cx.arc(x0,70,44,2.4,6.9);cx.stroke();cx.strokeStyle=v/m>.85?'#ff2e88':'#fcee09';cx.beginPath();cx.arc(x0,70,44,2.4,2.4+4.5*Math.min(1,v/m));cx.stroke()};
 dial(64,k,240);dial(192,rp,7000);cx.fillStyle='#eceaf7';cx.textAlign='center';cx.font='bold 28px sans-serif';cx.fillText(Math.round(k),64,78);cx.font='11px sans-serif';cx.fillText('km/h',64,94);cx.fillText('rpm x1000',192,94);
 cx.font='bold 22px sans-serif';cx.fillText((rp/1000).toFixed(1),192,78);cx.fillStyle='#19e3ff';cx.font='bold 16px sans-serif';cx.fillText('D'+g,128,40);cx.fillStyle='#2a2540';cx.fillRect(98,115,60,2);cx.fillStyle='#19e3ff';cx.fillRect(125+st*30,111,6,9);clT.needsUpdate=true}
const cl=new THREE.Mesh(new THREE.PlaneGeometry(.5,.25),new THREE.MeshBasicMaterial({map:clT}));cl.position.set(0,.86,-.8);cl.rotation.x=-.45;cp.add(cl);
const wg=new THREE.Group(),wi=new THREE.Group(),wm=new THREE.MeshPhongMaterial({color:0x0c0e11,shininess:40});wg.position.set(0,.8,-.55);wg.rotation.x=-.5;
wi.add(new THREE.Mesh(new THREE.TorusGeometry(.19,.03,10,28),wm));const hub=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.04,14),wm);hub.rotation.x=1.5708;wi.add(hub);
for(const r of[0,2.1,4.2]){const s=bx(.19,.03,.03,wm);s.rotation.z=r;s.position.set(Math.cos(r)*.095,Math.sin(r)*.095,0);wi.add(s)}wg.add(wi);cp.add(wg);
function size(){const w=gl.clientWidth||960,hh=gl.clientHeight||540;R.setSize(Math.round(w*rs),Math.round(hh*rs),false);cam.aspect=w/hh;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
