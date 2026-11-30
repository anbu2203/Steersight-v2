/* 03-control.js - Shared control state and wheel-angle to steering mapping */
/* ---------- shared control state ---------- */
let MODE='drive',FACE=null,FACEt=0,MFC=0;   /* active mode, latest face landmarks and their timestamp */
const C={steer:0,yaw:0,ok:false,angle:0,off:false,vms:0};
let neutral=0,useCam=false,cal=null;
const map=a=>{a-=neutral;const d=S.dead;if(Math.abs(a)<=d)return 0;a=Math.sign(a)*(Math.abs(a)-d);
 const s=clamp(a/(S.lock-d),-1,1);return Math.sign(s)*Math.abs(s)**1.3};
