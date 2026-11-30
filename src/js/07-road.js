/* 07-road.js - Ground, asphalt, shoulders, guardrail, hills */
/* ground, road, shoulders, guardrail, hills */
const grT=tex(cv(256,256,(x,w,h)=>{x.fillStyle='#4a7a3c';x.fillRect(0,0,w,h);spk(x,w,h,7000,.6,['#3b6a30','#5d8d46','#6b9a4d','#355f2b'])}),50,52.5);
const gr=new THREE.Mesh(new THREE.PlaneGeometry(400,420),new THREE.MeshLambertMaterial({map:grT}));gr.rotation.x=-1.5708;gr.position.set(0,-.04,-170);sc.add(gr);
const roadT=tex(cv(256,512,(x,w,h)=>{x.fillStyle='#3b3e43';x.fillRect(0,0,w,h);spk(x,w,h,9000,.5,['#2a2c30','#4b4f55','#55595f','#202225']);
 for(const c of[32,96,160,224]){const g=x.createLinearGradient(c-14,0,c+14,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(10,10,12,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(c-14,0,28,h)}
 x.fillStyle='rgba(20,20,22,.35)';x.fillRect(60,180,70,60);x.fillRect(150,380,50,90);x.strokeStyle='rgba(15,15,15,.5)';
 for(let i=0;i<7;i++){x.beginPath();let px=Math.random()*w,py=Math.random()*h;x.moveTo(px,py);for(let k=0;k<5;k++){px+=Math.random()*14-7;py+=Math.random()*18;x.lineTo(px,py)}x.stroke()}
 x.fillStyle='#e8e8e2';for(const lx of[64,128,192])for(const y0 of[20,276])x.fillRect(lx-2,y0,4,107);x.fillRect(6,0,5,h);x.fillRect(245,0,5,h)}),1,17.5);
const rd=new THREE.Mesh(new THREE.PlaneGeometry(12,420),new THREE.MeshLambertMaterial({map:roadT}));rd.rotation.x=-1.5708;rd.position.set(0,0,-170);sc.add(rd);
const metal=new THREE.MeshPhongMaterial({color:0xb8bec4,shininess:70,specular:0x777777});
for(const s of[-1,1]){const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.6,420),mat(0x77705f));sh.rotation.x=-1.5708;sh.position.set(s*6.8,.005,-170);sc.add(sh);
 const r=bx(.08,.26,420,metal);r.position.set(s*7.6,.62,-170);sc.add(r)}
for(let i=0;i<8;i++){const hl=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat(i%2?0x6f8f78:0x62806c));hl.scale.set(70+Math.random()*60,25+Math.random()*25,50);hl.position.set((i%2?1:-1)*(100+Math.random()*120),-4,-250-Math.random()*50);sc.add(hl)}
/* freeze matrices of static meshes so three.js skips recomputing them each frame */
sc.children.forEach(o=>{if(o.isMesh&&o!==sky){o.updateMatrix();o.matrixAutoUpdate=false}});
