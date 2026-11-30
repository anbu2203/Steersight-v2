/* 12-audio.js - Web Audio engine and road noise */
/* engine and road sound */
let AU=null;
function audio(){if(AU||!S.snd)return;try{const A=new(window.AudioContext||window.webkitAudioContext)(),o=A.createOscillator(),o2=A.createOscillator(),f=A.createBiquadFilter(),g=A.createGain(),n=A.createBufferSource(),ng=A.createGain(),nf=A.createBiquadFilter(),b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;o.type='sawtooth';o2.type='square';f.type='lowpass';nf.type='bandpass';nf.frequency.value=900;n.buffer=b;n.loop=true;
 o.connect(f);o2.connect(f);f.connect(g);g.connect(A.destination);n.connect(nf);nf.connect(ng);ng.connect(A.destination);g.gain.value=0;ng.gain.value=0;o.start();o2.start();n.start();AU={A,o,o2,g,ng,f}}catch(e){}}
function audioUpd(rpm,thr,v){if(!AU)return;const t=AU.A.currentTime,on=S.snd&&mode==='run'&&!manual,hz=rpm/30;
 AU.o.frequency.setTargetAtTime(hz,t,.05);AU.o2.frequency.setTargetAtTime(hz/2,t,.05);AU.f.frequency.setTargetAtTime(380+rpm*.22,t,.08);
 AU.g.gain.setTargetAtTime(on?.03+.05*thr:0,t,.08);AU.ng.gain.setTargetAtTime(on?Math.min(.05,v*.0011):0,t,.1)}
