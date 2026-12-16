/* Música de fondo 8 bits: una lista de temas chiptune libres (ver musica-8bits/CREDITOS.txt) que se van turnando. El botón 🎵 abre un panel con el volumen; volumen 0 = silencio. Reemplaza la música sintetizada. */
(()=>{
const btn=document.getElementById('musicBtn');if(!btn)return;
window.musicOn=()=>{};window.musicOff=()=>{};window.musicUI=()=>{};S.music=false;
const TEMAS=['aventura-1','c64-uptempo','seleccion','c64-shanty','aventura-2','c64-freddie'].map(n=>'musica-8bits/'+n+'.mp3');
let tema=Math.floor(Math.random()*TEMAS.length),vueltas=0;
const a=new Audio(TEMAS[tema]);a.loop=false;a.preload='none';
/* cada tema suena dos veces seguidas (son cortos y están hechos para repetirse) y luego pasa al siguiente */
a.addEventListener('ended',()=>{if(++vueltas>=2){vueltas=0;tema=(tema+1)%TEMAS.length;a.src=TEMAS[tema]}a.currentTime=0;a.play().catch(()=>{})});
/* la música parte bajita, al 3% (una sola vez también para partidas que venían con el 50% de antes) */
if(S.vol==null||!S.vol3){S.vol=.03;S.vol3=1;S.musica=true}if(S.musica==null)S.musica=true;
let previo=S.vol>0?S.vol:.03;if(!S.musica)S.vol=0;S.musica=S.vol>0;/* volumen 0 = silencio */

const css=document.createElement('style');css.textContent=`
#volPanel{position:fixed;z-index:9000;width:210px;padding:14px 16px 14px;border-radius:16px;background:linear-gradient(#1b2352f2,#0b1030f2);border:1px solid #ffd54a55;box-shadow:0 14px 40px #000b;backdrop-filter:blur(8px);color:#f3ecd2;font-family:var(--font,inherit);display:none}
#volPanel.on{display:block;animation:volIn .16s ease-out}
@keyframes volIn{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:none}}
#volPanel::before{content:'';position:absolute;top:-7px;right:var(--ar,22px);width:12px;height:12px;background:#1b2352;border-left:1px solid #ffd54a55;border-top:1px solid #ffd54a55;transform:rotate(45deg)}
#volPanel .vt{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#ffd54a}
#volPanel .vt b{font-size:13px;letter-spacing:.04em;color:#fff;min-width:38px;text-align:right}
#volPanel .vr{display:flex;align-items:center;gap:10px}
#volPanel .vm{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid #ffffff33;background:#ffffff14;font-size:18px;cursor:pointer;color:inherit;transition:background .15s,transform .1s}
#volPanel .vm:hover{background:#ffffff26}#volPanel .vm:active{transform:scale(.92)}
#volPanel input{-webkit-appearance:none;appearance:none;flex:1;height:22px;background:transparent;cursor:pointer;margin:0;--p:50%}
#volPanel input::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:linear-gradient(90deg,#ffd54a,#e0a41c) 0/var(--p) 100% no-repeat,#ffffff2b}
#volPanel input::-moz-range-track{height:6px;border-radius:6px;background:#ffffff2b}
#volPanel input::-moz-range-progress{height:6px;border-radius:6px;background:linear-gradient(90deg,#ffd54a,#e0a41c)}
#volPanel input::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:50%;background:#fff3c4;border:2px solid #e0a41c;box-shadow:0 2px 8px #000a;transition:transform .12s}
#volPanel input::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff3c4;border:2px solid #e0a41c;box-shadow:0 2px 8px #000a}
#volPanel input:active::-webkit-slider-thumb{transform:scale(1.2)}
`;
document.head.append(css);

const P=document.createElement('div');P.id='volPanel';
P.innerHTML='<div class="vt"><span>Música</span><b id="volPct"></b></div><div class="vr"><button class="vm" id="volMute" type="button" aria-label="Silenciar"></button><input id="volBar" type="range" min="0" max="100" step="1" aria-label="Volumen de la música"></div>';
document.body.append(P);
const bar=P.querySelector('#volBar'),pct=P.querySelector('#volPct'),mute=P.querySelector('#volMute');

function aplicar(){const v=Math.max(0,Math.min(1,S.vol)),on=S.musica&&v>0;
  a.volume=v;bar.value=Math.round(v*100);bar.style.setProperty('--p',Math.round(v*100)+'%');pct.textContent=on?Math.round(v*100)+'%':'Silencio';
  const ic=!on?'🔇':v<.34?'🔈':v<.67?'🔉':'🔊';mute.textContent=ic;btn.textContent=on?'🎵':'🔇';btn.style.opacity=on?1:.55;btn.title='Volumen de la música';
  if(on){if(a.paused)a.play().catch(()=>{})}else a.pause()}
function poner(v,guardar){S.vol=v;S.musica=v>0;if(v>0)previo=v;aplicar();if(guardar)save()}
bar.oninput=()=>poner(bar.value/100,false);bar.onchange=()=>save();
mute.onclick=()=>{if(S.musica&&S.vol>0)poner(0,true);else poner(previo||.5,true)};

function abrir(){const r=btn.getBoundingClientRect(),w=210;let left=Math.min(innerWidth-w-8,Math.max(8,r.right-w+8));
  P.style.left=left+'px';P.style.top=(r.bottom+10)+'px';P.style.setProperty('--ar',Math.max(10,left+w-(r.left+r.width/2)-6)+'px');P.classList.add('on')}
const cerrar=()=>P.classList.remove('on');
btn.onclick=e=>{e.stopImmediatePropagation();e.stopPropagation();P.classList.contains('on')?cerrar():abrir()};
document.addEventListener('pointerdown',e=>{if(P.classList.contains('on')&&!P.contains(e.target)&&e.target!==btn)cerrar()},true);
addEventListener('keydown',e=>{if(e.key==='Escape')cerrar()});
addEventListener('resize',cerrar);

/* los navegadores exigen un toque del usuario antes de reproducir audio */
const arrancar=()=>{if(S.musica&&S.vol>0&&a.paused)a.play().catch(()=>{})};
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,arrancar,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)a.pause();else arrancar()});
window.musicaAudio=a;aplicar();
})();
