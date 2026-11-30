/* 00-settings.js - Helpers, persisted settings, settings-panel bindings */
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let S={lock:60,dead:5,sens:1,eye:1,q:.75,fps:60,snd:1,res:320,pan:1,eyes:1,inv:0,lm:1};
try{Object.assign(S,JSON.parse(localStorage.getItem('ss')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('ss',JSON.stringify(S))}catch(e){}};
document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k,c=el.type==='checkbox';c?el.checked=!!S[k]:el.value=S[k];
 el.addEventListener('input',()=>{S[k]=c?+el.checked:+el.value;save();if(k==='q')rs=S.q;size();$('#ov').style.display=S.lm?'':'none'})});
document.querySelectorAll('input[type=range]').forEach(el=>{const o=el.parentNode.querySelector('output'),u=()=>{if(o)o.textContent=el.value};u();el.addEventListener('input',u)});
$('#ov').style.display=S.lm?'':'none';
