/* 05-renderer.js - Renderer, camera, procedural-texture helpers */
/* ---------- 3D game ---------- */
let rs=S.q;const gl=$('#gl'),R=new THREE.WebGLRenderer({canvas:gl,antialias:false,alpha:true,powerPreference:'high-performance'});
const HZ=0xd6e4ee,sc=new THREE.Scene();sc.background=new THREE.Color(HZ);sc.fog=new THREE.Fog(HZ,70,340);
const cam=new THREE.PerspectiveCamera(70,16/9,.1,430);cam.rotation.order='YXZ';cam.position.set(0,1.15,0);
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,rx,ry)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());return t};
const spk=(x,w,h,n,a,cols)=>{for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length];x.globalAlpha=Math.random()*a;x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}x.globalAlpha=1};
const mat=c=>new THREE.MeshLambertMaterial({color:c}),box=(w,h,d,c)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)),bx=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
const radial=(s,st)=>cv(s,s,x=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);st.forEach(p=>g.addColorStop(p[0],p[1]));x.fillStyle=g;x.fillRect(0,0,s,s)});
