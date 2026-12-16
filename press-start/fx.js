'use strict';
/* CHILE · Álbum Tributo — fx.js
   Sonidos sintetizados más realistas, página con físicas (resortes) y efectos de partículas.
   Se carga después de game.js y reemplaza snd() y showView(). */

/* ================= AUDIO ================= */
const AU={ctx:null,master:null,rev:null,noise:null};
function auInit(){
  if(AU.ctx)return AU.ctx;
  const C=new(window.AudioContext||window.webkitAudioContext)();AU.ctx=C;
  const comp=C.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;
  AU.master=C.createGain();AU.master.gain.value=.9;AU.master.connect(comp).connect(C.destination);
  /* reverberación suave (impulso de ruido que decae) */
  const len=Math.floor(C.sampleRate*1.7),imp=C.createBuffer(2,len,C.sampleRate);
  for(let ch=0;ch<2;ch++){const d=imp.getChannelData(ch);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,2.6)*(1-.4*t)}}
  const cv=C.createConvolver();cv.buffer=imp;AU.rev=C.createGain();AU.rev.gain.value=.5;AU.rev.connect(cv).connect(AU.master);
  /* ruido base, con un poco de graves para que suene a papel y no a "chuuu" */
  const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),nd=nb.getChannelData(0);let b0=0;
  for(let i=0;i<nd.length;i++){const w=Math.random()*2-1;b0=.96*b0+.04*w;nd[i]=w*.7+b0*3.2}
  AU.noise=nb;return C}
const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function nz(t,o){const C=AU.ctx,{d=.2,f=2000,f2,q=1,type='bandpass',g=.2,a=.004,rev=0}=o;
  const s=C.createBufferSource();s.buffer=AU.noise;s.loop=true;const fl=C.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);
  if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
  const gn=C.createGain();env(gn,t,a,d,g);s.connect(fl).connect(gn).connect(AU.master);
  if(rev){const r=C.createGain();r.gain.value=rev;gn.connect(r).connect(AU.rev)}
  s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)}
function tn(t,o){const C=AU.ctx,{f=440,f2,d=.3,type='sine',g=.2,a=.004,rev=0}=o;
  const os=C.createOscillator();os.type=type;os.frequency.setValueAtTime(f,t);if(f2)os.frequency.exponentialRampToValueAtTime(f2,t+d);
  const gn=C.createGain();env(gn,t,a,d,g);os.connect(gn).connect(AU.master);
  if(rev){const r=C.createGain();r.gain.value=rev;gn.connect(r).connect(AU.rev)}
  os.start(t);os.stop(t+a+d+.05)}
const bell=(t,f,g=.12,d=1.3,rev=.6)=>{tn(t,{f,g,d,rev,a:.003});tn(t,{f:f*2.76,g:g*.35,d:d*.55,rev,a:.003});tn(t,{f:f*5.4,g:g*.15,d:d*.3,rev,a:.003})};
const pluckV=(t,f,g=.14,d=1.2,rev=.5)=>{tn(t,{f,type:'triangle',g,d,rev,a:.004});tn(t,{f:f*2,g:g*.3,d:d*.5,rev,a:.004})};
const SFX={
  page:t=>{nz(t,{f:700,f2:3600,q:.8,d:.22,g:.13,a:.03});nz(t+.12,{type:'lowpass',f:220,d:.1,g:.05})},
  land:t=>{tn(t,{f:95,f2:48,d:.16,g:.2});nz(t,{type:'lowpass',f:900,d:.09,g:.1})},
  tear:t=>{nz(t,{f:600,q:.5,d:.55,g:.1,a:.02});for(let i=0;i<16;i++){nz(t+i*.032+Math.random()*.012,{f:1800+Math.random()*3200,q:1.4,d:.045,g:.07+Math.random()*.1,a:.002})}},
  cut:t=>{nz(t,{type:'highpass',f:4500,d:.03,g:.08,a:.001});tn(t,{f:3200,f2:2200,type:'triangle',d:.03,g:.015})},
  slide:t=>{nz(t,{f:3200,f2:700,q:.9,d:.26,g:.13,a:.02})},
  pick:t=>{nz(t,{type:'highpass',f:3000,d:.06,g:.06});tn(t,{f:520,f2:640,d:.06,g:.025})},
  flip:t=>{nz(t,{f:2400,f2:1200,q:1.1,d:.09,g:.15,a:.003});tn(t,{f:190,f2:120,d:.06,g:.06})},
  stick:t=>{tn(t,{f:150,f2:52,d:.16,g:.3});nz(t,{type:'lowpass',f:1600,d:.07,g:.22,a:.002});nz(t+.015,{f:520,q:1.5,d:.12,g:.07})},
  rare:t=>{bell(t,1318.5,.09);bell(t+.08,1568,.07)},
  reward:t=>{bell(t,987.8,.1,1);bell(t+.1,1318.5,.09,1.2)},
  bad:t=>{tn(t,{f:210,f2:130,type:'triangle',d:.28,g:.14});nz(t,{type:'lowpass',f:500,d:.09,g:.08})},
  epic:t=>{[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>pluckV(t+i*.075,f,.12,1.3));nz(t,{type:'highpass',f:6000,d:.5,g:.04,rev:.5,a:.1})},
  rumble:t=>{nz(t,{type:'lowpass',f:160,f2:420,d:.9,g:.35,a:.5});tn(t,{f:50,f2:70,d:.9,g:.18,a:.4})},
  poof:t=>{nz(t,{f:900,f2:300,q:.6,d:.3,g:.14,a:.01});tn(t,{f:120,f2:60,d:.2,g:.12})},
  tick:t=>tn(t,{f:900,f2:700,d:.035,g:.03}),
  legend:t=>{const C=AU.ctx;[220,329.6,440,554.4].forEach(f=>{const o=C.createOscillator(),o2=C.createOscillator(),fl=C.createBiquadFilter(),g=C.createGain();
      o.type='sawtooth';o2.type='sawtooth';o.frequency.value=f;o2.frequency.value=f*1.007;fl.type='lowpass';fl.frequency.setValueAtTime(500,t);fl.frequency.exponentialRampToValueAtTime(2400,t+.9);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.7);g.gain.exponentialRampToValueAtTime(.0001,t+2.4);
      o.connect(fl);o2.connect(fl);fl.connect(g);g.connect(AU.master);g.connect(AU.rev);o.start(t);o2.start(t);o.stop(t+2.5);o2.stop(t+2.5)});
    tn(t,{f:62,f2:40,d:1,g:.3});[1046.5,1318.5,1568,2093,2637].forEach((f,i)=>bell(t+.5+i*.11,f,.09,1.6));nz(t,{type:'highpass',f:2500,d:1.2,g:.06,a:.8,rev:.6})}
};
snd=function(name){if(!S.sound)return;try{const C=auInit();if(C.state==='suspended')C.resume();const f=SFX[name];if(f)f(C.currentTime+.005)}catch(e){}};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.btn,.ibtn,.chip'))snd('tick')},true);

/* voz continua del roce del papel al girar la página (según la velocidad) */
const FV={src:null,f:null,g:null};
function flipVoiceStart(){if(!S.sound)return;try{const C=auInit();if(C.state==='suspended')C.resume();const s=C.createBufferSource();s.buffer=AU.noise;s.loop=true;
    const f=C.createBiquadFilter();f.type='bandpass';f.Q.value=.7;f.frequency.value=1200;const g=C.createGain();g.gain.value=0;s.connect(f).connect(g).connect(AU.master);s.start();FV.src=s;FV.f=f;FV.g=g}catch(e){}}
function flipVoiceUpdate(speed){if(!FV.g)return;const C=AU.ctx,k=Math.min(1,speed/700);FV.g.gain.setTargetAtTime(Math.pow(k,1.2)*.2,C.currentTime,.03);FV.f.frequency.setTargetAtTime(900+k*2800,C.currentTime,.04)}
function flipVoiceStop(){if(!FV.g)return;const C=AU.ctx;FV.g.gain.setTargetAtTime(0,C.currentTime,.05);const s=FV.src;setTimeout(()=>{try{s.stop()}catch(e){}},300);FV.g=null}

/* ================= PÁGINA CON FÍSICAS ================= */
async function flipAuto(dir){
  busy=true;
  const next=view+dir;
  const outgoing=dir>0?pR:pL;
  const sheet=document.createElement('div');
  sheet.className='pleaf';
  sheet.setAttribute('aria-hidden','true');
  sheet.inert=true;
  sheet.style.cssText=`left:${pR.offsetLeft}px;top:${pR.offsetTop}px;width:${pR.offsetWidth}px;height:${pR.offsetHeight}px`;
  for(const [side,page] of [['right',Math.min(view,next)*2+1],['left',Math.max(view,next)*2]]){
    const face=document.createElement('div');
    face.className='page turn-face '+side;
    face.innerHTML=side===(dir>0?'right':'left')?outgoing.innerHTML:pageHTML(page);
    sheet.append(face);
  }
  book.append(sheet);
  try{
    outgoing.innerHTML=pageHTML(next*2+(dir>0?1:0));
    const frames=[0,-180].map(angle=>({transform:`rotateY(${angle}deg)`}));
    const turn=sheet.animate(dir>0?frames:frames.reverse(),{
      duration:matchMedia('(prefers-reduced-motion: reduce)').matches?120:760,
      easing:'cubic-bezier(.42,.06,.25,1)',fill:'both'
    });
    snd('page');
    await turn.finished.catch(()=>{});
  }finally{
    sheet.remove();
    busy=false;
    view=next;
    renderBook();
  }
}
showView=async function(v,anim=true){v=Math.max(0,Math.min(nViews()-1,v));if(busy||v===view)return;const dir=v>view?1:-1;
  if(anim&&Math.max(view,v)*(single()?1:2)<NPAGES)progress('flip');
  if(!anim||single()||Math.abs(v-view)!==1){snd('page');view=v;book.classList.remove('slide-n','slide-p');void book.offsetWidth;if(single())book.classList.add(dir>0?'slide-n':'slide-p');renderBook();return}
  await flipAuto(dir)};

/* ================= EFECTOS ================= */
function shred(x,y){const s=document.createElement('i');s.className='shred';const w=3+Math.random()*5;s.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${w*(.5+Math.random())}px`;document.body.append(s);
  const dx=(Math.random()-.5)*90,dy=70+Math.random()*120,rot=(Math.random()-.5)*720;
  s.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx*.6}px,${dy*.3-18}px) rotate(${rot*.4}deg)`,opacity:1,offset:.3},{transform:`translate(${dx}px,${dy}px) rotate(${rot}deg)`,opacity:0}],{duration:700+Math.random()*500,easing:'cubic-bezier(.3,.6,.5,1)'}).onfinish=()=>s.remove()}
let cutAcc=0;
function cutFx(x,y,dp){if(dp<=0)return;cutAcc+=dp;shred(x,y);if(Math.random()<.5)shred(x,y);if(cutAcc>.035){cutAcc=0;snd('cut')}}
function openFx(x,y,gold){snd('poof');const f=document.createElement('div');f.className='flare'+(gold?' gold':'');f.style.cssText=`left:${x}px;top:${y}px`;document.body.append(f);
  f.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:'translate(-50%,-50%) scale(1.6)',opacity:.9,offset:.35},{transform:'translate(-50%,-50%) scale(2.6)',opacity:0}],{duration:900,easing:'ease-out'}).onfinish=()=>f.remove();
  burst(x,y,gold?['#fff','#ffd54a','#ffb300']:['#fff','#ffe8a3','#7dd3ff'],gold?36:24);for(let i=0;i<14;i++)setTimeout(()=>shred(x+(Math.random()-.5)*200,y),i*25);if(gold)flash()}
function ring(x,y,col,big=1){const r=document.createElement('div');r.className='ring';r.style.cssText=`left:${x}px;top:${y}px;border-color:${col};box-shadow:0 0 18px ${col},inset 0 0 14px ${col}`;document.body.append(r);
  r.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:1},{transform:`translate(-50%,-50%) scale(${8*big})`,opacity:0}],{duration:800,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>r.remove()}
function revealFx(rar,cx,cy,cols,os,tilt){
  if(rar==='common'){snd('pick');return}
  os.classList.add('aura-on');
  if(rar!=='rare'){const rays=document.createElement('div');rays.className='rays';rays.style.setProperty('--c',cols[0]);rays.style.setProperty('--c2',cols[1]||cols[0]);os.prepend(rays)}
  snd(rar==='rare'?'rare':rar==='epic'?'epic':'legend');
  ring(cx,cy,cols[0]);if(rar!=='rare')setTimeout(()=>ring(cx,cy,cols[1]||cols[0],1.3),160);
  burst(cx,cy,cols,rar==='legendary'?80:rar==='epic'?46:22);
  if(rar==='legendary'){flash();setTimeout(()=>ring(cx,cy,cols[2]||cols[0],1.6),320);
    os.animate([{transform:'translate(0,0)'},{transform:'translate(-7px,4px)'},{transform:'translate(6px,-5px)'},{transform:'translate(-5px,-3px)'},{transform:'translate(4px,5px)'},{transform:'none'}],{duration:520,easing:'ease-out'})}
  tilt.animate([{transform:'scale(1)'},{transform:'scale(1.1)',offset:.35},{transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.6,.5,1)'})}
function stickFx(slot,q){if(!slot)return;const r=slot.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const rp=document.createElement('i');rp.className='ripple '+q;slot.append(rp);rp.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:.9},{transform:'translate(-50%,-50%) scale(1.5)',opacity:0}],{duration:650,easing:'ease-out'}).onfinish=()=>rp.remove();
  const card=slot.querySelector('.card');if(card){card.classList.add('shine');setTimeout(()=>card.classList.remove('shine'),900)}
  if(q==='c'){burst(cx,cy+r.height*.4,['#b9a98a','#8a7a5a','#d8c9a8'],10);for(let i=0;i<5;i++)shred(cx+(Math.random()-.5)*r.width,cy+r.height*.45)}
  else if(q==='g')burst(cx,cy,['#ffe8a3','#fff'],8)}
