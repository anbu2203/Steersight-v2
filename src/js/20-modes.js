/* 20-modes.js - Mode switching: Drive, Studio, Filters, Paint, Explore */
const MODES=['drive','studio','filters','paint','explore'];
function setMode(m){if(!MODES.includes(m))return;if(STU.rec)STU.rec.stop();
 MODE=m;STU.on=m==='studio';document.body.dataset.mode=m;
 document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
 document.querySelectorAll('[data-for]').forEach(e=>{e.style.display=e.dataset.for.split(' ').includes(m)?'':'none'});
 const d=m==='drive',x=m==='explore';
 $('#gl').style.display=d||x?'':'none';sv.style.display=d||x?'none':'block';ovl.style.display=d?'':'none';warnE.style.display='none';
 $('#exhud').style.display=x?'block':'none';$('#excur').style.display='none';$('#arv').style.display='none';$('#camGo').style.display=useCam?'none':'';
 manual=!d;$('#pz').textContent=d?'Pause':'Resume';audioUpd(900,0,0);
 if(m==='studio'){stLast=0;requestAnimationFrame(stFrame)}else if(m==='filters'){FLT.last=0;requestAnimationFrame(fltFrame)}
 else if(m==='paint'){PNT.last=0;requestAnimationFrame(pntFrame)}else if(x)exStart();else size()}
document.querySelectorAll('.seg button').forEach(b=>{b.onclick=()=>setMode(b.dataset.m)});
/* frame-rate pill for the 2D modes and Explore (Drive counts its own frames) */
const mfcTimer=setInterval(()=>{if(MODE!=='drive')pill('#pfps',MFC+' FPS',MFC<20?'warn':'');MFC=0},1000);if(mfcTimer&&mfcTimer.unref)mfcTimer.unref();
