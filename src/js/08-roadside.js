/* 08-roadside.js - Instanced posts and trees, overhead sign, scenery recycling */
/* instanced posts and trees, overhead sign */
const D=new THREE.Object3D(),inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;sc.add(o);return o};
const put=(o,i,x,y,z,s)=>{D.position.set(x,y,z);D.scale.set(s,s,s);D.updateMatrix();o.setMatrixAt(i,D.matrix)};
const PN=30,pz=[],pst=inst(new THREE.BoxGeometry(.12,.7,.12),mat(0x9aa0a6),PN*2);for(let i=0;i<PN;i++)pz.push(-i*14);
const TN=64,TR=[],trunk=inst(new THREE.CylinderGeometry(.2,.28,2,6),mat(0x5a4330),TN),fol1=inst(new THREE.ConeGeometry(1.7,4.4,7),mat(0x2f6b34),TN/2),fol2=inst(new THREE.ConeGeometry(1.4,3.6,7),mat(0x437f3f),TN/2);
for(let i=0;i<TN;i++)TR.push({x:(i%2?1:-1)*(11+Math.random()*34),z:10-Math.random()*420,s:.8+Math.random()*.9});
const gantry=new THREE.Group();for(const s of[-1,1]){const p=box(.5,7,.5,0x8a9096);p.position.set(s*7.9,3.5,0);gantry.add(p)}
const beam=box(16.5,.7,.6,0x8a9096);beam.position.y=7;gantry.add(beam);
const sg=new THREE.Mesh(new THREE.PlaneGeometry(7,2.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv(256,84,(x,w,h)=>{x.fillStyle='#0f6a3a';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=4;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.textAlign='center';x.fillText('Next exit  3 km',w/2,52)}))}));sg.position.set(0,5.6,.35);gantry.add(sg);gantry.position.z=-200;sc.add(gantry);
function scenery(dt,s){const d=s*dt;
 for(let i=0;i<PN;i++){pz[i]+=d;if(pz[i]>10)pz[i]-=PN*14;put(pst,i*2,-7.6,.35,pz[i],1);put(pst,i*2+1,7.6,.35,pz[i],1)}pst.instanceMatrix.needsUpdate=true;
 TR.forEach((q,i)=>{q.z+=d;if(q.z>15){q.z-=420;q.x=Math.sign(q.x)*(11+Math.random()*34);q.s=.8+Math.random()*.9}put(trunk,i,q.x,q.s,q.z,q.s);put(i%2?fol2:fol1,i>>1,q.x,q.s*3.9,q.z,q.s)});
 trunk.instanceMatrix.needsUpdate=fol1.instanceMatrix.needsUpdate=fol2.instanceMatrix.needsUpdate=true;
 gantry.position.z+=d;if(gantry.position.z>30)gantry.position.z-=480;
 for(const c of clouds){c.position.x+=dt*1.5;if(c.position.x>340)c.position.x=-340}}
scenery(0,0);
