/* 16-gestures.js - Hand gesture recognition shared by Studio, Paint and Explore */
const GA=4/3,                                              /* camera aspect: makes x and y distances comparable */
 gP=(h,i)=>[(1-h[i].x)*GA,h[i].y],                          /* mirrored landmark in height units */
 gD=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/* h = 21 normalised landmarks. Returns the gesture name plus pointer positions (0..1, mirrored screen space). */
function gesture(h){
 const w=gP(h,0),size=gD(w,gP(h,9))||1,
  ext=[[8,6],[12,10],[16,14],[20,18]].map(([t,p])=>gD(gP(h,t),w)>gD(gP(h,p),w)*1.08),   /* finger extended: tip farther from wrist than its middle joint */
  n=ext.filter(Boolean).length,tb=gP(h,4),ix=gP(h,8),pr=gD(tb,ix)/size,                /* pinch ratio: thumb-index gap relative to palm size */
  palm=[0,5,9,13,17].reduce((a,i)=>{const p=gP(h,i);return[a[0]+p[0]/5,a[1]+p[1]/5]},[0,0]);
 let name='none';
 if(pr<.38)name='pinch';else if(n===4)name='open';else if(n===0)name='fist';
 else if(ext[0]&&!ext[1]&&!ext[2]&&!ext[3])name='point';else if(ext[0]&&ext[1]&&!ext[2]&&!ext[3])name='peace';
 return{name,pr,n,palm,mid:[(tb[0]+ix[0])/2,(tb[1]+ix[1])/2],size,sx:1-h[8].x,sy:h[8].y,mx:1-(h[4].x+h[8].x)/2,my:(h[4].y+h[8].y)/2}}
