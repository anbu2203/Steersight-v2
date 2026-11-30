/* 14-background.js - Animated circuit-trace page background */
/* animated circuit background: static traces, moving pulses, 20 fps, pauses when the game struggles */
const bgc=$('#bg'),bgx=bgc.getContext('2d');let BW=0,BH=0,bgBase,TRS=[],bgT=0;
function bgInit(){BW=bgc.width=innerWidth>>1;BH=bgc.height=innerHeight>>1;TRS=[];
 bgBase=cv(BW,BH,x=>{x.fillStyle='#07060d';x.fillRect(0,0,BW,BH);const g=x.createRadialGradient(BW*.75,BH*.15,0,BW*.75,BH*.15,BW*.8);g.addColorStop(0,'rgba(90,24,120,.38)');g.addColorStop(1,'rgba(7,6,13,0)');x.fillStyle=g;x.fillRect(0,0,BW,BH);
  x.strokeStyle='rgba(130,110,190,.06)';for(let i=0;i<BW;i+=24){x.fillRect(0,0,0,0);x.beginPath();x.moveTo(i+.5,0);x.lineTo(i+.5,BH);x.stroke()}for(let j=0;j<BH;j+=24){x.beginPath();x.moveTo(0,j+.5);x.lineTo(BW,j+.5);x.stroke()}
  for(let n=0;n<44;n++){let px=(Math.random()*BW/12|0)*12,py=(Math.random()*BH/12|0)*12,dx=[1,0,-1,0][n&3],dy=[0,1,0,-1][n&3];const pts=[[px,py]],r=Math.random(),col=r<.5?'25,227,255':r<.85?'255,46,136':'252,238,9';
   for(let k=0,m=6+Math.random()*5;k<m;k++){const L=(2+Math.random()*7|0)*12;px+=dx*L;py+=dy*L;pts.push([px,py]);const sg=Math.random()<.5?1:-1,t=dx;dx=-dy*sg;dy=t*sg}
   let len=0;const cum=[0];for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(len)}
   x.strokeStyle='rgba('+col+',.17)';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.fillStyle='rgba('+col+',.4)';x.fillRect(pts[0][0]-2,pts[0][1]-2,4,4);const e=pts[pts.length-1];x.fillRect(e[0]-1.5,e[1]-1.5,3,3);
   TRS.push({pts,cum,len,col,s:Math.random()*len,v:28+Math.random()*60})}})}
function bgAt(q,s){let i=1;while(i<q.cum.length-1&&q.cum[i]<s)i++;const u=(s-q.cum[i-1])/(q.cum[i]-q.cum[i-1]||1),a=q.pts[i-1],b=q.pts[i];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
function bgDraw(t){requestAnimationFrame(bgDraw);if(!bgOn||document.hidden||t-bgT<50)return;const dt=Math.min(.1,(t-bgT)/1000);bgT=t;bgx.drawImage(bgBase,0,0);
 for(const q of TRS){q.s=(q.s+q.v*dt)%(q.len+70);for(let k=0;k<6;k++){const s=q.s-k*4;if(s<0||s>q.len)continue;const p=bgAt(q,s),z=k?2:3;bgx.fillStyle='rgba('+q.col+','+(.95-k*.15)+')';bgx.fillRect(p[0]-z/2,p[1]-z/2,z,z)}}}
bgInit();addEventListener('resize',bgInit);requestAnimationFrame(bgDraw);
