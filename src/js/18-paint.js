/* 18-paint.js - Air paint: neon strokes drawn with a pinch (or the mouse) over the camera picture */
const PNT={strokes:[],cur:null,color:'#19e3ff',w:6,rb:false,last:0,m:null};
function pStroke(c,s){if(s.pts.length<2)return;c.lineCap='round';c.lineJoin='round';
 if(s.rb){for(let i=1;i<s.pts.length;i++){c.strokeStyle='hsl('+((i*5+s.h)%360)+',100%,60%)';c.lineWidth=s.w;c.beginPath();c.moveTo(s.pts[i-1][0],s.pts[i-1][1]);c.lineTo(s.pts[i][0],s.pts[i][1]);c.stroke()}return}
 for(const[wd,al,col]of[[s.w*2.8,.16,s.c],[s.w,.95,s.c],[s.w*.35,.8,'#ffffff']]){c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=wd;c.beginPath();s.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}c.globalAlpha=1}
/* feed one pen sample: down=true adds to the current stroke, down=false finishes it */
function pPoint(p,down){const s=PNT;
 if(down&&p){if(!s.cur)s.cur={pts:[],c:s.color,w:s.w,rb:s.rb,h:Math.random()*360|0};const L=s.cur.pts[s.cur.pts.length-1];if(!L||Math.hypot(L[0]-p[0],L[1]-p[1])>3)s.cur.pts.push(p)}
 else if(s.cur){if(s.cur.pts.length>1)s.strokes.push(s.cur);s.cur=null}}
function pntFrame(t){if(MODE!=='paint')return;requestAnimationFrame(pntFrame);if(t-PNT.last<30)return;PNT.last=t;MFC++;
 if(stCam('Start the camera for hand painting, or paint with the mouse')){sx.fillStyle='rgba(7,6,13,.5)';sx.fillRect(0,0,SW,SH)}
 let pen=null,down=false;
 if(useCam&&HAND[0]){const h=HAND[0];down=gesture(h).name==='pinch';pen=down?[(1-(h[4].x+h[8].x)/2)*SW,(h[4].y+h[8].y)/2*SH]:[(1-h[8].x)*SW,h[8].y*SH]}
 else if(PNT.m){pen=PNT.m.p;down=PNT.m.down}
 pPoint(pen,down&&!!pen);
 for(const s of PNT.strokes)pStroke(sx,s);if(PNT.cur)pStroke(sx,PNT.cur);
 if(pen){sx.strokeStyle=down?'#ffffff':PNT.color;sx.lineWidth=2;sx.beginPath();sx.arc(pen[0],pen[1],PNT.w+4,0,6.2832);sx.stroke()}}
const pPos=e=>{const r=sv.getBoundingClientRect(),k=Math.min(r.width/SW,r.height/SH);return[(e.clientX-r.left-(r.width-SW*k)/2)/k,(e.clientY-r.top-(r.height-SH*k)/2)/k]};
sv.addEventListener('pointerdown',e=>{if(MODE==='paint')PNT.m={p:pPos(e),down:true}});
sv.addEventListener('pointermove',e=>{if(MODE==='paint')PNT.m={p:pPos(e),down:PNT.m?PNT.m.down:false}});
addEventListener('pointerup',()=>{if(PNT.m)PNT.m.down=false});
sv.addEventListener('pointerleave',()=>{if(PNT.m&&!PNT.m.down)PNT.m=null});
document.querySelectorAll('.sw').forEach(b=>{b.onclick=()=>{PNT.color=b.dataset.c;PNT.rb=false;$('#pRb').checked=false}});
$('#pW').addEventListener('input',e=>{PNT.w=+e.target.value});
$('#pRb').onchange=e=>{PNT.rb=e.target.checked};
const pUndo=()=>{PNT.strokes.pop()},pClear=()=>{PNT.strokes=[];PNT.cur=null};
$('#pUndo').onclick=pUndo;$('#pClear').onclick=pClear;
addEventListener('keydown',e=>{if(MODE!=='paint')return;const k=e.key;if(k==='u'||k==='U')pUndo();else if(k==='c'||k==='C')pClear();else if(k==='p'||k==='P')capSnap()});
