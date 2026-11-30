/* 11-state.js - Game state, keyboard, start/reset/game-over, button handlers */
let mode='idle',manual=false,px=0,sp=22,score=0,dist=0,nm=0,spawn=0,kS=0,sSm=0,ySm=0,psi=0,yr=0,gear=2,shiftT=0,rpmS=900,rpmT=900,tm=0,shake=0;const K={};
addEventListener('keydown',e=>{if(MODE!=='drive')return;K[e.code]=1;if(e.code==='Space'){e.preventDefault();manual=!manual;$('#pz').textContent=manual?'Resume':'Pause'}if(e.code==='KeyR')reset()});
addEventListener('keyup',e=>K[e.code]=0);
function reset(){mode='run';px=0;sp=22;score=dist=nm=0;spawn=0;psi=yr=0;gear=2;shiftT=0;tm=0;sSm=0;cars.forEach(c=>{c.g.visible=false});$('#ovl').classList.add('hide')}
function over(){mode='over';$('#mt').textContent='Crashed';$('#mp').textContent='Score '+Math.round(score)+'. Press R or choose Drive again.';$('#go').textContent='Drive again';$('#go').style.display='';$('#kb').style.display='';$('#go').disabled=false;$('#ovl').classList.remove('hide')}
function begin(){reset()}
$('#kb').onclick=()=>{audio();begin()};$('#pz').onclick=()=>{manual=!manual;$('#pz').textContent=manual?'Resume':'Pause'};
$('#go').onclick=async()=>{audio();if(mode==='over')return reset();const b=$('#go');b.disabled=true;
 try{await ensureCam(m=>{$('#mp').textContent=m});begin()}
 catch(e){pill('#pc',useCam?'Camera on':'Camera unavailable','warn');$('#mp').textContent='Camera or tracking models could not load. Check camera permission and internet access, or play with the keyboard.';b.disabled=false}};
$('#cal').onclick=()=>{if(!useCam)return toast('Start with the camera first.');cal={a:[],end:performance.now()+2000};toast('Hold both hands level for 2 seconds…')};
