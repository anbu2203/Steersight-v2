/* 13-loop.js - Main loop: frame cap, vehicle simulation, traffic, camera, HUD */
const ovl=$('#ovl'),warnE=$('#warn'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches,RT=[500,300,200,140,105,80];
let lt=0,fc=0,ft=0,hud=0,low=0,bgOn=!RM;
function frame(t){requestAnimationFrame(frame);if(MODE!=='drive'){lt=t;return}if(t-lt<1000/S.fps-2)return;const dt=Math.min(.05,(t-lt)/1000);lt=t;fc++;
 if(t-ft>1000){const f=fc;fc=0;ft=t;pill('#pfps',f+' FPS',f<S.fps*.9?'warn':'');
  if(f<S.fps*.9&&rs>.4){rs=Math.max(.4,rs-.08);size()}else if(f>=S.fps*.97&&rs<S.q){rs=Math.min(S.q,rs+.04);size()}
  low=f<S.fps*.75?low+1:0;bgOn=low<3&&!RM}
 const kt=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);kS+=(kt-kS)*Math.min(1,8*dt);
 const kb=kt!==0||Math.abs(kS)>.03,lost=useCam&&!C.ok&&!kb,run=mode==='run'&&!manual&&!lost;
 sSm+=((kb?kS:C.steer)-sSm)*Math.min(1,16*dt);ySm+=(C.yaw-ySm)*Math.min(1,10*dt);const steer=sSm;let thr=0,acc=0,fwd=0;
 if(run){tm+=dt;const tgt=22+Math.min(26,tm*.2),brk=K.KeyS||K.ArrowDown?1:0;thr=K.KeyW||K.ArrowUp?1:clamp((tgt-sp)*.6,0,1);
  if(shiftT>0)shiftT-=dt;acc=(shiftT>0?0:thr*7*(1-sp/62))-.0009*sp*sp-.12-brk*9;sp=Math.max(8,sp+acc*dt);
  const rp=sp*RT[gear];if(rp>5600&&gear<5){gear++;shiftT=.25}else if(rp<2000&&gear>0){gear--;shiftT=.15}rpmT=Math.max(900,sp*RT[gear]);
  yr+=((steer*18/Math.max(sp,5)-2.5*psi)-yr)*Math.min(1,9*dt);psi+=yr*dt;px+=sp*Math.sin(psi)*dt;fwd=sp*Math.cos(psi);
  if(Math.abs(px)>5.4){px=Math.sign(px)*5.4;psi*=.5;yr=0;sp=Math.max(8,sp-14*dt);shake=.6}
  dist+=fwd*dt;score+=fwd*dt*.5;spawn-=dt;
  if(spawn<=0){spawn=(.5+Math.random()*.5)*Math.max(.35,1.4-(sp-25)/40);const lane=[-4.5,-1.5,1.5,4.5][Math.random()*4|0],c=cars.find(q=>!q.g.visible);
   if(c&&cars.filter(q=>q.g.visible&&q.g.position.z<-110&&Math.abs(q.x-lane)>1).length<2&&!cars.some(q=>q.g.visible&&q.x===lane&&q.g.position.z<-100)){c.x=lane;c.v=c.t===2?9+Math.random()*4:14+Math.random()*10;c.hit=false;c.paint.color.setHSL(Math.random(),.55,.42);c.g.position.set(lane,0,-150-c.hl);c.g.visible=true}}
  for(const c of cars){if(!c.g.visible)continue;const z=c.g.position.z+=(fwd-c.v)*dt,dx=Math.abs(c.x-px);
   if(z+c.hl>-2.2&&z-c.hl<1.4&&dx<c.hw+.95)over();else if(z-c.hl>1.4&&!c.hit){c.hit=true;if(dx<c.hw+2.4){nm++;score+=50}}if(z-c.hl>14)c.g.visible=false}
  roadT.offset.y=(roadT.offset.y+fwd*dt/24)%1;grT.offset.y=(grT.offset.y+fwd*dt/8)%1}
 rpmS+=(rpmT-rpmS)*Math.min(1,10*dt);shake=Math.max(0,shake-dt*2);scenery(dt,run?fwd:0);audioUpd(rpmS,thr,sp);
 cam.position.set(px,1.15+Math.sin(t/85)*.0035*sp/40+Math.sin(t*.09)*.012*shake,0);cp.position.x=px;cp.rotation.y=-psi;sky.position.x=px;
 cam.rotation.y=-psi+(S.pan?-ySm*(S.inv?-1:1)*.6:0);cam.rotation.z=-yr*sp*.0035-steer*.01;wi.rotation.z=-steer*1.6;
 const fv=70+(sp-25)*.1;if(Math.abs(cam.fov-fv)>.2){cam.fov=fv;cam.updateProjectionMatrix()}
 R.render(sc,cam);warnE.style.display=C.off&&mode==='run'?'block':'none';
 if(lost&&mode==='run'&&ovl.classList.contains('hide')){$('#mt').textContent='Show both hands';$('#mp').textContent='The game is paused until both hands are visible.';$('#go').style.display='none';$('#kb').style.display='none';ovl.classList.remove('hide')}
 else if(!lost&&mode==='run'&&!ovl.classList.contains('hide')){$('#go').style.display='';$('#kb').style.display='';ovl.classList.add('hide')}
 if(t-hud>120){hud=t;cluster(sp*3.6,rpmS,gear+1,steer);$('#tsp').textContent=Math.round(sp*3.6);$('#tsc').textContent=Math.round(score);$('#tdi').textContent=gear+1;$('#tnm').textContent=nm;$('#tat').textContent=(tot?Math.round(att/tot*100):100)+'%';
  $('#vs').textContent=steer.toFixed(2);$('#bs').style.left=50+steer*50+'%';$('#vy').textContent=C.yaw.toFixed(2);$('#by').style.left=50+C.yaw*50+'%';
  $('#va').textContent=Math.round(C.angle-neutral)+'°';$('#vm').textContent=Math.round(C.vms)+' ms';$('#whg').setAttribute('transform','rotate('+steer*90+')')}}
