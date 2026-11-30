/* 09-traffic.js - Traffic vehicle models and pool */
/* traffic: sedans, SUVs, trucks with lights, wheels and shadows */
const shT=new THREE.CanvasTexture(radial(64,[[0,'rgba(0,0,0,.55)'],[1,'rgba(0,0,0,0)']])),shM=new THREE.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false});
const glass=new THREE.MeshPhongMaterial({color:0x16222e,shininess:120,specular:0x8899aa}),dark=mat(0x16181b),tlm=new THREE.MeshBasicMaterial({color:0xff2a18}),wheelG=new THREE.CylinderGeometry(.34,.34,.24,10);wheelG.rotateZ(1.5708);
const cars=[0,0,0,0,0,0,0,1,1,1,1,2,2,0].map(t=>{const g=new THREE.Group(),paint=new THREE.MeshPhongMaterial({color:0xcccccc,shininess:80,specular:0x555555}),L=[4.2,4.5,8.6][t],Wd=[1.8,1.95,2.5][t],hl=L/2,hw=Wd/2;
 const add=(m,x,y,z)=>{m.position.set(x,y,z);g.add(m)};
 if(t===2){add(box(2.5,2.9,6.2,0xdde1e5),0,1.9,1.2);add(bx(2.4,2.1,2.2,paint),0,1.35,-3.2)}
 else{add(bx(Wd,t?.75:.58,L,paint),0,t?.7:.55,0);add(bx(Wd*.82,t?.7:.5,L*.5,glass),0,t?1.4:1.05,t?.3:.1)}
 add(bx(Wd+.02,.22,.16,dark),0,.32,hl);
 for(const s of[-1,1]){add(bx(.38,.14,.05,tlm),s*(hw-.35),t===2?.9:.78,hl+.01);add(new THREE.Mesh(wheelG,dark),s*(hw-.12),.34,hl-1.1)}
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(Wd+1.4,L+1.2),shM);sh.rotation.x=-1.5708;sh.position.y=.03;g.add(sh);g.visible=false;sc.add(g);return{g,paint,hl,hw,t,v:0,x:0,hit:false}});
