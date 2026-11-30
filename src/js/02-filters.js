/* 02-filters.js - Toast helper and the One-Euro smoothing filter */
const toast=t=>{$('#toast').textContent=t};
class OE{constructor(m,b){this.m=m;this.b=b;this.t=null;this.x=0;this.d=0}
 a(c,dt){const r=6.2832*c*dt;return r/(r+1)}
 f(x,t){if(this.t===null){this.t=t;this.x=x;return x}const dt=Math.max(t-this.t,1e-3);
  this.d+=this.a(1,dt)*((x-this.x)/dt-this.d);this.x+=this.a(this.m+this.b*Math.abs(this.d),dt)*(x-this.x);this.t=t;return this.x}}
