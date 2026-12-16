'use strict';
/* PRESS START · Laminitas — extras visuales: portada, índice, capítulos, logros, certificado y música.
   Usa las variables globales de game.js (S, CARDS, PAGES, GROUPS, modal, ov, toast, gotoPage...). */

/* ================= CAPÍTULOS (introducción de cada sección) ================= */
const INTROS=[]; // cada capítulo usa el subtítulo de su sección
let lastChap=-1,chapOn=false,chapT=0;
function showChapter(g,tries=0){const el=$('#chap');if(!el||g!==lastChap)return;if(!ov.hidden&&tries<40)return setTimeout(()=>showChapter(g,tries+1),500);
  el.innerHTML=`<small>Capítulo ${g+1} de ${GROUPS.length}</small><b>${GROUPS[g].icon||''} ${GROUPS[g].name}</b><p>${INTROS[g]||GROUPS[g].sub}</p>`;
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(chapT);chapT=setTimeout(()=>el.classList.remove('show'),4200)}
window.onRender=()=>{if(!chapOn)return;const first=single()?view:view*2,ps=single()?[first]:[first,first+1];
  const cand=GROUPS.map((x,i)=>ps.includes(x.first)?i:-1).filter(i=>i>=0&&i!==lastChap),g=cand.length?cand[cand.length-1]:-1;if(g>=0){lastChap=g;showChapter(g)}else if(g<0){const pg=PAGES[ps[0]];if(pg)lastChap=pg.g}};
(()=>{const st=$('#stage'),d=document.createElement('div');d.id='chap';st.append(d)})();

/* ================= PORTADA ================= */
const cover=document.createElement('div');cover.id='cover';cover.hidden=true;
cover.innerHTML=`<div class="cvwrap"><div class="cvbook"><div class="cvpages"><div class="cvin"><span>▶</span><p>Todo lo que hizo historia en los videojuegos</p></div></div>
  <div class="cvleaf"><div class="cvfront"><div class="cvborder"><div class="cvrays"></div><div class="cvstar">▶</div><h2>PRESS START</h2><div class="cvline"></div><h3>ÁLBUM DE LOS VIDEOJUEGOS</h3><small>EDICIÓN I</small><div class="cvprog"><i id="cvfill"></i></div><em id="cvtxt"></em></div></div><div class="cvback" aria-hidden="true"></div></div><button type="button" class="cvhit" aria-label="Abrir desde la portada"></button></div>
  <div class="cvbtns"><button class="btn" id="cvOpen">Abrir álbum ✦</button><button class="btn ghost" id="cvIndex">📖 Índice</button></div></div>`;
document.body.append(cover);
const coverButtons=cover.querySelectorAll('button');
function openCover(){
  $('#cvtxt').textContent=`${stuckCount()} / ${TOTAL} láminas`;
  $('#cvfill').style.width=stuckCount()/TOTAL*100+'%';
  cover.classList.remove('opening');
  coverButtons.forEach(button=>button.disabled=false);
  cover.hidden=false;
  chapOn=false;
}
function finishCover(){
  cover.hidden=true;
  cover.classList.remove('opening');
  chapOn=true;
}
function startCoverAnimation(element, frames, duration, easing='ease'){
  return element.animate(frames,{duration,easing,fill:'forwards'});
}
async function closeCover(){
  if(cover.hidden||cover.classList.contains('opening'))return;
  coverButtons.forEach(button=>button.disabled=true);
  cover.classList.add('opening');
  const book=$('.cvbook',cover),leaf=$('.cvleaf',cover);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow=matchMedia('(max-width: 620px)').matches;
  const motion=[];
  try{
    try{snd('page')}catch{}
    if(typeof cover.animate==='function'){
      // Opening is explicitly requested by the button. Reduce the travel time
      // when the system requests less motion.
      const duration=reduced?540:880;
      const easing=reduced?'ease-out':'cubic-bezier(.32,.04,.2,1)';
      const turn=startCoverAnimation(leaf,[
        {transform:'rotateY(0deg)'},
        {transform:`rotateY(${narrow?-165:-174}deg)`}
      ],duration,easing);
      motion.push(turn,startCoverAnimation(book,[
        {transform:'translateX(0) rotateY(-6deg) rotateX(3deg) scale(1)'},
        {transform:narrow?'translateX(31%) scale(.74)':'translateX(50%)'}
      ],duration,easing));
      await turn.finished;
      const reveal=startCoverAnimation(cover,[{opacity:1},{opacity:0}],reduced?280:360);
      motion.push(reveal);
      await reveal.finished;
    }else{
      cover.classList.add('cv-native-fallback');
      await sleep(reduced?540:880);
      cover.classList.add('cv-fade-fallback');
      await sleep(reduced?280:360);
    }
  }finally{
    finishCover();
    cover.classList.remove('cv-native-fallback','cv-fade-fallback');
    motion.forEach(animation=>animation.cancel());
    lastChap=-1;
    window.onRender();
  }
}
$('#cvOpen').onclick=closeCover;
$('.cvhit',cover).onclick=closeCover;
$('#cvIndex').onclick=()=>{finishCover();indexModal()};
/* El nombre del álbum (arriba a la izquierda) lleva a la portada Laminitas, para cambiar de álbum.
   Antes de salir se guarda lo pendiente en la nube. */
$('#brand').onclick=async()=>{
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),q=new URLSearchParams(location.search);
  const destino=local?'/laminitas/'+(q.has('local')?'?local':''):'https://ragamoofi.github.io/laminitas/';
  try{const acc=window.albumAccount;if(acc&&acc.flush)await Promise.race([acc.flush(),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  location.href=destino};

/* ================= ÍNDICE ================= */
function indexModal(){
  modal(`<h2>📖 Índice del álbum</h2><div class="idx">${GROUPS.map((g,i)=>{const cs=CARDS.filter(c=>c.g===i),n=cs.filter(c=>S.stuck[c.id]).length,pgs=PAGES.reduce((a,p,k)=>{if(p.g===i){a[0]=Math.min(a[0],k+1);a[1]=Math.max(a[1],k+1)}return a},[999,0]);
    return `<div class="irow ${n===cs.length?'done':''}" data-g="${i}"><span class="ii emoji">${g.icon||'★'}</span><span class="it"><b>${i+1}. ${g.name}</b><small>${g.sub} · pág. ${pgs[0]}–${pgs[1]}</small><span class="ib"><i style="width:${n/cs.length*100}%"></i></span></span><em>${n===cs.length?'✔':n+'/'+cs.length}</em></div>`}).join('')}</div>
  <div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`);
  ov.onclick=async e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();const r=e.target.closest('[data-g]');
    if(r){const g=+r.dataset.g;closeOverlay();chapOn=true;lastChap=-1;await gotoPage(GROUPS[g].first,false);window.onRender()}}}

/* ================= LOGROS Y ESTADÍSTICAS ================= */
const stuckList=()=>CARDS.filter(c=>S.stuck[c.id]);
const perfCount=()=>stuckList().filter(c=>S.stuck[c.id].q==='p').length;
const crookedCount=()=>stuckList().filter(c=>S.stuck[c.id].q==='c').length;
const perfPages=()=>PAGES.filter(p=>p.cards.every(c=>S.stuck[c.id]&&S.stuck[c.id].q==='p')).length;
const donePages=()=>PAGES.filter(p=>p.cards.every(c=>S.stuck[c.id])).length;
const secDone=g=>CARDS.filter(c=>c.g===g).every(c=>S.stuck[c.id]);
const rarStuck=r=>CARDS.filter(c=>c.rarity===r&&S.stuck[c.id]).length, rarTotal=r=>CARDS.filter(c=>c.rarity===r).length;
/* Insignias: cada una tiene categoría, valor actual y meta (para mostrar su progreso). Las de sección ('s'+i) abren la chapita de esa sección. */
const secCount=()=>GROUPS.filter((g,i)=>secDone(i)).length;
const CATS=[['alb','📖','Álbum'],['pun','🎯','Puntería'],['rar','💎','Rarezas'],['sob','🎁','Sobres'],['con','🔥','Constancia'],['sec','🗂️','Secciones']];
const mk=(id,cat,i,n,d,cur,goal)=>({id,cat,i,n,d,cur,goal,t:()=>cur()>=goal});
const BADGES=[
 mk('first','alb','📌','Primera lámina','Pega tu primera lámina',stuckCount,1),
 ...[10,25,50,75,100].map(p=>mk('p'+p,'alb',p===100?'👑':'📈',p+'% del álbum','Pega el '+p+'% de las láminas',stuckCount,Math.ceil(TOTAL*p/100))),
 mk('pg10','alb','📄','Diez páginas','Completa 10 páginas',donePages,10),
 mk('pg50','alb','📚','Cincuenta páginas','Completa 50 páginas',donePages,50),
 mk('sec5','alb','🧭','Explorador','Completa 5 secciones',secCount,5),
 mk('sec25','alb','🗺️','Gran viajero','Completa 25 secciones',secCount,25),
 mk('sec50','alb','🌎','Del pixel al 4K','Completa 50 secciones',secCount,50),
 mk('perf10','pun','🎯','Pulso firme','10 láminas pegadas perfectas',perfCount,10),
 mk('perf50','pun','🔬','Pulso de cirujano','50 láminas pegadas perfectas',perfCount,50),
 mk('perf200','pun','🏆','Maestro del pegado','200 láminas perfectas',perfCount,200),
 mk('pp1','pun','💎','Página impecable','Una página con todas las láminas perfectas',perfPages,1),
 mk('pp10','pun','✨','Diez impecables','10 páginas impecables',perfPages,10),
 mk('pp25','pun','🌟','Obra de arte','25 páginas impecables',perfPages,25),
 mk('rare25','rar','🥈','Plata pura','Pega 25 láminas raras',()=>rarStuck('rare'),25),
 mk('epic10','rar','🥇','Brillo dorado','Pega 10 láminas épicas',()=>rarStuck('epic'),10),
 mk('epicAll','rar','👑','Rey del oro','Pega todas las láminas épicas',()=>rarStuck('epic'),rarTotal('epic')),
 mk('holo5','rar','🌈','Cazador de holos','Pega 5 láminas legendarias',()=>rarStuck('legendary'),5),
 mk('holoAll','rar','🔮','Señor del holo','Pega todas las legendarias',()=>rarStuck('legendary'),rarTotal('legendary')),
 mk('open10','sob','🎁','Abre sobres','Abre 10 sobres',()=>S.opened||0,10),
 mk('open100','sob','📦','Sobre tras sobre','Abre 100 sobres',()=>S.opened||0,100),
 mk('open300','sob','🏭','Fábrica de sobres','Abre 300 sobres',()=>S.opened||0,300),
 mk('gold1','sob','✨','Primer dorado','Abre un sobre dorado',()=>S.goldOpened||0,1),
 mk('gold10','sob','🌠','Lluvia de oro','Abre 10 sobres dorados',()=>S.goldOpened||0,10),
 mk('god1','sob','🌌','Sobre divino','Abre un sobre divino',()=>S.godOpened||0,1),
 mk('st3','con','🔥','Constante','Racha de 3 días',()=>S.best||S.streak||0,3),
 mk('st7','con','📅','Una semana','Racha de 7 días',()=>S.best||S.streak||0,7),
 mk('st14','con','🗒️','Dos semanas','Racha de 14 días',()=>S.best||S.streak||0,14),
 mk('st30','con','🗓️','Un mes entero','Racha de 30 días',()=>S.best||S.streak||0,30),
 mk('md3','con','📜','Misionero','Completa las 3 misiones en 3 días',()=>S.misDone||0,3),
 mk('md10','con','🛡️','Cumplidor','Completa las 3 misiones en 10 días',()=>S.misDone||0,10),
 mk('md30','con','⚔️','Leyenda diaria','Completa las 3 misiones en 30 días',()=>S.misDone||0,30),
 mk('q5','con','🧠','Curioso','Acierta 5 preguntas del día',()=>S.quizOk||0,5),
 mk('q20','con','🎓','Sabio gamer','Acierta 20 preguntas del día',()=>S.quizOk||0,20),
 mk('q50','con','📖','Enciclopedia viviente','Acierta 50 preguntas del día',()=>S.quizOk||0,50),
 ...GROUPS.map((g,i)=>{const cs=CARDS.filter(c=>c.g===i);return mk('s'+i,'sec',g.icon||'★',g.name,'Completa la sección «'+g.name+'»',()=>cs.filter(c=>S.stuck[c.id]).length,cs.length)})
];
function checkBadges(){if(!S.badges)S.badges=[];const nw=BADGES.filter(b=>!S.badges.includes(b.id)&&b.t());
  if(nw.length){nw.forEach((b,i)=>{S.badges.push(b.id);setTimeout(()=>{toast(b.i+' Insignia: '+b.n);snd('reward')},i*900)});save()}}
let lgTab='est',lgCat='todas',lgEst='todos';
function statsModal(){checkBadges();paintLogros()}
function paintLogros(){
  const keep=ov.querySelector('.exp-cuerpo')?.scrollTop||0;
  const ganadas=BADGES.filter(b=>b.t()).length,days=S.started?Math.max(1,Math.round((Date.now()-new Date(S.started).getTime())/864e5)+1):1;
  const pct=Math.round(stuckCount()/TOTAL*100);
  const tile=(v,l,ic)=>'<div class="lg-t"><span class="lg-ic">'+ic+'</span><div><b>'+v+'</b><small>'+l+'</small></div></div>';
  const grupo=(t,ic,tiles)=>'<section class="lg-g"><h3><span>'+ic+'</span>'+t+'</h3><div class="lg-gt">'+tiles.join('')+'</div></section>';
  const bar=r=>{const n=rarStuck(r),t=rarTotal(r),p=Math.round(n/t*100);return '<div class="lg-row"><span class="lg-dot" style="background:linear-gradient(135deg,'+RAR[r].c.join(',')+')"></span><span class="lg-rn">'+RAR[r].n+'</span><span class="lg-bar"><i style="width:'+n/t*100+'%;background:linear-gradient(90deg,'+RAR[r].c.join(',')+')"></i></span><b>'+n+'<small>/'+t+'</small></b><em>'+p+'%</em></div>'};
  const relics=typeof ReliquiasVivas==='undefined'?null:ReliquiasVivas.collectionStats?.();
  const pins=typeof ChapitasAlbum==='undefined'?null:ChapitasAlbum.collectionStats?.();
  const fila=(att,dot,n,o,t,col)=>'<div class="lg-row" '+att+'><span class="lg-dot" style="background:'+dot+'"></span><span class="lg-rn">'+n+'</span><span class="lg-bar"><i style="width:'+o/t*100+'%;background:'+col+'"></i></span><b>'+o+'<small>/'+t+'</small></b><em>'+Math.round(o/t*100)+'%</em></div>';
  const extra=(pins?fila('data-chap-stat','#e0b04a','Chapitas',pins.owned,pins.total,'linear-gradient(90deg,#c38522,#f8dc86)'):'')+(relics?fila('data-rv-stat','#a77bf5','Reliquias',relics.owned,relics.total,'linear-gradient(90deg,#8854f0,#d3a9ff)'):'');
  let cuerpo;
  if(lgTab==='est'){
    cuerpo='<div class="lg-hero"><div class="lg-anillo" style="--p:'+pct+'"><b>'+pct+'<small>%</small></b></div><div class="lg-hd"><div class="lg-ht">'+stuckCount()+' <span>de '+TOTAL+' láminas</span></div>'
     +'<div class="lg-mini"><span><b>'+donePages()+'</b>/'+NPAGES+' páginas</span><span><b>'+secCount()+'</b>/'+GROUPS.length+' secciones</span><span><b>'+ganadas+'</b>/'+BADGES.length+' logros</span></div>'
     +(S.completed?'<button class="xchip on" id="certBtn">🏆 Mi diploma</button>':'')+'</div></div>'
     +'<section class="lg-g"><h3><span>💎</span>Colección</h3><div class="lg-rows">'+['common','rare','epic','legendary'].map(bar).join('')+extra+'</div></section>'
     +grupo('Pegado','📌',[tile(perfCount(),'perfectas','🎯'),tile(perfPages(),'páginas impecables','✨'),tile(crookedCount(),'chuecas','😬')])
     +grupo('Sobres y misiones','🎁',[tile(S.opened||0,'sobres abiertos','📦'),tile((S.goldOpened||0)+(S.godOpened||0),'dorados y divinos','🌟'),tile(S.misDone||0,'días de misiones','📜'),tile(S.quizOk||0,'preguntas acertadas','🧠')])
     +grupo('Constancia','🔥',[tile(S.streak||0,'racha actual','🔥'),tile(S.best||S.streak||0,'mejor racha','📅'),tile(days,'días jugando','⏳')])
     +'';
  }else{
    const pasa=b=>lgEst==='todos'||(lgEst==='logrados'?b.t():!b.t());
    const lista=BADGES.filter(b=>(lgCat==='todas'||b.cat===lgCat)&&pasa(b));
    const prox=lgCat==='todas'&&lgEst!=='logrados'?BADGES.filter(b=>!b.t()&&b.cat!=='sec'&&b.cur()>0).sort((x,y)=>y.cur()/y.goal-x.cur()/x.goal).slice(0,3):[];
    const medalla=b=>{const ok=b.t(),pc=Math.min(100,Math.round(b.cur()/b.goal*100));return '<span class="lg-m '+(ok?'ok':'')+'" style="--p:'+(ok?100:pc)+'"><i class="emoji">'+b.i+'</i></span>'};
    const carta=b=>{const ok=b.t();
      return '<div class="lg-bdg '+(ok?'ok':'')+'" title="'+b.n+' — '+b.d+'">'+medalla(b)+'<div class="lg-bt"><b>'+b.n+'</b><small>'+b.d+'</small>'+(ok?'<em>✔ Lograda</em>':'<em>'+Math.min(b.cur(),b.goal)+' / '+b.goal+'</em>')+'</div></div>'};
    const chico=b=>'<div class="lg-sc '+(b.t()?'ok':'')+'" title="'+b.n+' — '+Math.min(b.cur(),b.goal)+'/'+b.goal+'">'+medalla(b)+'<small>'+b.n+'</small></div>';
    const grilla=lgCat==='sec'?'<div class="lg-secs">'+lista.map(chico).join('')+'</div>':'<div class="lg-lista">'+lista.map(carta).join('')+'</div>';
    cuerpo='<div class="lg-sum"><b>'+ganadas+'</b><span>de '+BADGES.length+' logros</span><span class="lg-bar"><i style="width:'+ganadas/BADGES.length*100+'%"></i></span><em>'+Math.round(ganadas/BADGES.length*100)+'%</em></div>'
     +'<div class="lg-seg">'+[['todos','Todos'],['logrados','Logrados'],['pendientes','Pendientes']].map(c=>'<button class="'+(lgEst===c[0]?'on':'')+'" data-est="'+c[0]+'">'+c[1]+'</button>').join('')+'</div>'
     +'<div class="exp-grp">'+[['todas','✦','Todos']].concat(CATS).map(c=>{const n=BADGES.filter(b=>(c[0]==='todas'||b.cat===c[0])&&b.t()).length,t=BADGES.filter(b=>c[0]==='todas'||b.cat===c[0]).length;return '<button class="xchip '+(lgCat===c[0]?'on':'')+'" data-cat="'+c[0]+'">'+c[1]+' '+c[2]+' <b>'+n+'/'+t+'</b></button>'}).join('')+'</div>'
     +(prox.length?'<h3 class="lg-sh">Más cerca de lograr</h3><div class="lg-lista">'+prox.map(carta).join('')+'</div><h3 class="lg-sh">Todos los logros</h3>':'')
     +(lista.length?grilla:'<p class="lg-vacio">No hay logros en esta vista.</p>')+'<p class="lg-nota">Los logros no dan sobres. Completar una sección desbloquea su chapita.</p>';
  }
  ov.innerHTML='<div class="exp lg"><div class="exp-h"><div class="exp-tabs"><button class="'+(lgTab==='est'?'on':'')+'" data-tab="est">📊 Estadísticas</button><button class="'+(lgTab==='log'?'on':'')+'" data-tab="log">🏅 Logros <small>'+ganadas+'/'+BADGES.length+'</small></button></div><button class="exp-x" data-close aria-label="Cerrar">✕</button></div><div class="exp-cuerpo">'+cuerpo+'</div></div>';
  ov.hidden=false;ov.classList.remove('opening-pack');
  const cb=ov.querySelector('.exp-cuerpo');if(cb)cb.scrollTop=keep;
  ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    const t=e.target.closest('[data-tab]');if(t){lgTab=t.dataset.tab;lgCat='todas';lgEst='todos';paintLogros();ov.querySelector('.exp-cuerpo').scrollTop=0;return}
    const c=e.target.closest('[data-cat]');if(c){lgCat=c.dataset.cat;paintLogros();return}
    const q=e.target.closest('[data-est]');if(q){lgEst=q.dataset.est;paintLogros();return}
    if(e.target.id==='certBtn')certModal()}}
$('#statsBtn').onclick=statsModal;

/* ================= FINAL DEL ÁLBUM + CERTIFICADO ================= */
function fireworks(ms=7000){const cv=document.createElement('canvas');cv.id='fw';cv.width=innerWidth;cv.height=innerHeight;document.body.append(cv);const x=cv.getContext('2d'),P=[];
  const cols=['#ffd54a','#ff4d6d','#4dd2ff','#7dffb0','#c77dff','#ffffff'];
  const boom=(px,py)=>{const c=cols[Math.floor(Math.random()*cols.length)];for(let i=0;i<70;i++){const a=Math.random()*6.283,s=1+Math.random()*5;P.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,c})}};
  const t0=performance.now();let last=0;
  (function f(t){const el=t-t0;x.fillStyle='rgba(5,7,15,.22)';x.fillRect(0,0,cv.width,cv.height);
    if(el<ms-1500&&t-last>380){last=t;boom(cv.width*(.15+Math.random()*.7),cv.height*(.12+Math.random()*.4));snd('epic')}
    for(const p of P){p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.99;p.l-=.011;x.globalAlpha=Math.max(0,p.l);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,2.2,0,6.283);x.fill()}
    x.globalAlpha=1;for(let i=P.length-1;i>=0;i--)if(P[i].l<=0)P.splice(i,1);
    if(el<ms)requestAnimationFrame(f);else{cv.style.transition='opacity 1s';cv.style.opacity=0;setTimeout(()=>cv.remove(),1000)}})(t0)}
/* Tiempo de juego activo: suma solo mientras la pestaña está visible y hubo actividad en el último minuto */
let ultAct=Date.now(),ultTick=Date.now();
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{ultAct=Date.now()},{passive:true,capture:true}));
setInterval(()=>{const n=Date.now(),dt=n-ultTick;ultTick=n;
  if(!document.hidden&&n-ultAct<60000&&dt<20000&&!S.completed){S.playMs=(S.playMs||0)+dt;if(Math.floor(S.playMs/30000)!==Math.floor((S.playMs-dt)/30000))save()}},5000);
const fmtTiempo=ms=>{const m=Math.round(ms/6e4),h=Math.floor(m/60);return h?h+' h '+String(m%60).padStart(2,'0')+' min':Math.max(1,m)+' min'};
const fechaLarga=d=>d.toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'});
function codigoCert(name){let h=2166136261;for(const ch of [name,S.completed,perfCount(),S.opened,S.pid].join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return 'PS-'+(h>>>0).toString(16).toUpperCase().padStart(8,'0')}
/* Diploma de PRESS START: estilo arcade premium (pixel art + neón), 1600×1131 (A4 apaisado) */
async function drawCert(name){const W=1600,H=1131,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const PX="'Press Start 2P',monospace",PS="'Pixelify Sans','Press Start 2P',monospace";
  try{await Promise.all([document.fonts.load('40px "Press Start 2P"'),document.fonts.load('700 40px "Pixelify Sans"'),document.fonts.load('500 40px "Pixelify Sans"')])}catch(e){}
  const F=(w,px,fam)=>w+' '+px+'px '+fam;
  const sp=px=>{if('letterSpacing' in x)x.letterSpacing=px+'px'};
  const C={cian:'#2ef2ff',mag:'#ff3fd2',ama:'#fff36b',nar:'#ff9b3d',lila:'#b18cff',tinta:'#e9e4ff',suave:'#a99bd6'};
  const lin=(x0,y0,x1,y1,stops)=>{const g=x.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,c])=>g.addColorStop(o,c));return g};
  const oroPix=(y0,y1)=>lin(0,y0,0,y1,[[0,'#fff7b0'],[.45,'#ffd23f'],[.55,'#ffb22e'],[1,'#ff7a2e']]);
  let semilla=7;const azar=()=>(semilla=(semilla*16807)%2147483647)/2147483647;
  x.imageSmoothingEnabled=false;x.textBaseline='alphabetic';

  // ---- fondo: noche violeta, estrellas pixel, horizonte con cuadrícula neón ----
  x.fillStyle=lin(0,0,0,H,[[0,'#07051a'],[.55,'#170a3a'],[1,'#2a0c4a']]);x.fillRect(0,0,W,H);
  for(let i=0;i<170;i++){const sx=Math.floor(azar()*W/4)*4,sy=Math.floor(azar()*H*.8/4)*4,s=azar()<.12?6:3;x.fillStyle=`rgba(255,255,255,${.15+azar()*.45})`;x.fillRect(sx,sy,s,s)}
  const hz=880;
  x.save();x.beginPath();x.rect(70,hz,W-140,H-hz-70);x.clip();
  x.fillStyle=lin(0,hz,0,H,[[0,'rgba(255,63,210,.18)'],[1,'rgba(255,63,210,0)']]);x.fillRect(0,hz,W,H-hz);
  x.strokeStyle='rgba(255,63,210,.32)';x.lineWidth=2;
  for(let i=-14;i<=14;i++){x.beginPath();x.moveTo(W/2+i*40,hz);x.lineTo(W/2+i*260,H);x.stroke()}
  for(let k=0;k<9;k++){const y=hz+Math.pow(k/8,1.8)*(H-hz);x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke()}
  x.restore();
  x.fillStyle=lin(0,0,W,0,[[0,'rgba(46,242,255,0)'],[.5,'rgba(46,242,255,.7)'],[1,'rgba(46,242,255,0)']]);x.fillRect(70,hz-1,W-140,3);
  // líneas de TV
  x.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<H;y+=4)x.fillRect(0,y,W,1);

  // ---- marco pixelado (esquinas escalonadas) ----
  const marco=(m,g,grosor)=>{const s=grosor;x.fillStyle=g;
    x.fillRect(m+2*s,m,W-2*m-4*s,s);x.fillRect(m+2*s,H-m-s,W-2*m-4*s,s);x.fillRect(m,m+2*s,s,H-2*m-4*s);x.fillRect(W-m-s,m+2*s,s,H-2*m-4*s);
    [[m+s,m+s],[W-m-2*s,m+s],[m+s,H-m-2*s],[W-m-2*s,H-m-2*s]].forEach(([a,b])=>x.fillRect(a,b,s,s))};
  x.save();x.shadowColor=C.cian;x.shadowBlur=26;marco(30,lin(0,0,W,H,[[0,C.cian],[.5,C.lila],[1,C.mag]]),12);x.restore();
  marco(30,lin(0,0,W,H,[[0,C.cian],[.5,C.lila],[1,C.mag]]),12);
  marco(62,'rgba(255,243,107,.55)',4);
  // remaches pixel en las esquinas
  const estrellaPix=(cx,cy,u,col)=>{x.fillStyle=col;x.fillRect(cx-u/2,cy-u*1.5,u,u*3);x.fillRect(cx-u*1.5,cy-u/2,u*3,u);x.fillStyle='#fff';x.fillRect(cx-u/2,cy-u/2,u,u)};
  [[96,96],[W-96,96],[96,H-96],[W-96,H-96]].forEach(([a,b])=>estrellaPix(a,b,8,C.ama));

  x.textAlign='center';
  // ---- encabezado ----
  x.save();sp(6);x.fillStyle=C.suave;x.font=F('600',22,PS);x.fillText('LAMINITAS PRESENTA · EDICIÓN I',W/2,138);x.restore();
  // logo PRESS START con sombra de bloque
  x.save();sp(4);x.font=F('',88,PX);
  for(let d=10;d>0;d-=2){x.fillStyle=d>6?'#5b1170':C.mag;x.fillText('PRESS START',W/2+d,252+d)}
  x.shadowColor='rgba(255,210,63,.55)';x.shadowBlur=30;x.fillStyle=oroPix(170,252);x.fillText('PRESS START',W/2,252);x.restore();
  // triángulo "play" a cada lado
  const play=(cx,cy,dir)=>{x.fillStyle=C.cian;for(let i=0;i<5;i++)x.fillRect(dir>0?cx+i*6:cx-i*6-6,cy-24+i*6,6,48-i*12)};
  play(W/2-560,222,1);play(W/2+560,222,-1);
  // DIPLOMA DE HONOR
  x.save();sp(14);x.shadowColor=C.cian;x.shadowBlur=18;x.fillStyle='#eafcff';x.font=F('700',44,PS);x.fillText('DIPLOMA DE HONOR',W/2,336);x.restore();
  // divisor pixel
  const divisor=y=>{for(let i=0;i<16;i++){x.fillStyle=`rgba(46,242,255,${.15+i/16*.75})`;x.fillRect(W/2-40-(16-i)*14,y,9,4);x.fillRect(W/2+31+(16-i)*14-9+9-9,y,9,4)}estrellaPix(W/2,y+2,6,C.ama)};
  divisor(372);

  // ---- nombre ----
  x.save();sp(4);x.fillStyle=C.suave;x.font=F('',18,PX);x.fillText('SE OTORGA A',W/2,438);x.restore();
  let fs=76;x.font=F('',fs,PX);while(x.measureText(name).width>W-380&&fs>26){fs-=2;x.font=F('',fs,PX)}
  x.save();x.fillStyle='#3a0a52';x.fillText(name,W/2+5,540+5);x.shadowColor='rgba(255,243,107,.6)';x.shadowBlur=22;x.fillStyle=oroPix(540-fs,540);x.fillText(name,W/2,540);x.restore();
  for(let i=0;i<90;i++){x.fillStyle=i%2?'rgba(255,243,107,.75)':'rgba(255,63,210,.75)';x.fillRect(W/2-450+i*10,566,8,4)}
  x.fillStyle=C.tinta;x.font=F('500',31,PS);
  x.fillText('por completar las '+TOTAL+' láminas del álbum, desde las primeras',W/2,624);
  x.fillText('maquinitas hasta las consolas de hoy.',W/2,664);
  x.save();sp(3);x.fillStyle=C.ama;x.shadowColor=C.ama;x.shadowBlur=14;x.font=F('',20,PX);x.fillText('★ GAME CLEAR · 100% ★',W/2,712);x.restore();

  // ---- marcador estilo arcade ----
  const juego=S.playAtEnd||S.playMs||0;
  const dias=S.started?Math.max(1,Math.round((new Date(S.completed||Date.now())-new Date(S.started+'T00:00:00'))/864e5)+1):1;
  const datos=[[String(TOTAL),'LÁMINAS',C.cian],[String(perfCount()),'PERFECTAS',C.ama],[String(S.opened||0),'SOBRES',C.mag],juego>=6e4?[fmtTiempo(juego),'DE JUEGO',C.lila]:[String(dias),'DÍAS',C.lila]];
  const bw=290,bh=112,gap=28,x0=(W-(bw*4+gap*3))/2,by=748;
  datos.forEach(([v,l,col],i)=>{const bx=x0+i*(bw+gap),s=6;
    x.fillStyle='rgba(10,6,30,.82)';x.fillRect(bx+s,by,bw-2*s,bh);x.fillRect(bx,by+s,bw,bh-2*s);
    x.fillStyle=col;x.fillRect(bx+s,by,bw-2*s,4);x.fillRect(bx+s,by+bh-4,bw-2*s,4);x.fillRect(bx,by+s,4,bh-2*s);x.fillRect(bx+bw-4,by+s,4,bh-2*s);
    x.save();sp(3);x.fillStyle=col;x.font=F('700',20,PS);x.fillText(l,bx+bw/2,by+36);x.restore();
    let f2=34;x.font=F('',f2,PX);while(x.measureText(v).width>bw-30&&f2>16){f2-=2;x.font=F('',f2,PX)}
    x.save();x.shadowColor=col;x.shadowBlur=12;x.fillStyle='#fff';x.fillText(v,bx+bw/2,by+88);x.restore()});

  // ---- trofeo pixel (sello) ----
  const TROFEO=["..OOOOOOOOOOOO..","OOOYWYYYYYYYDOOO","O.OYWYYYYYYYDO.O","O.OYWYYYYYYYDO.O","OO.OYWYYYYYDO.OO",".OO.OYYYYYDO.OO.","...OOYYYYYDOO...","....OOYYYDOO....","......OYDO......","......OYDO......",".....OYYYDO.....","....OOOOOOOO....","....OYYYYYDO....","...OYYYYYYYDO...","...OOOOOOOOOO..."];
  const PAL={O:'#4a2400',Y:'#ffd23f',W:'#fffbe0',D:'#d98a12'};const u=8,tx=W/2-8*u,ty=876;
  {const rg=x.createRadialGradient(W/2,ty+60,10,W/2,ty+60,120);rg.addColorStop(0,'rgba(255,210,63,.45)');rg.addColorStop(1,'rgba(255,210,63,0)');x.fillStyle=rg;x.fillRect(W/2-130,ty-70,260,260)}
  TROFEO.forEach((fila,r)=>[...fila].forEach((ch,c)=>{if(PAL[ch]){x.fillStyle=PAL[ch];x.fillRect(tx+c*u,ty+r*u,u,u)}}));
  x.save();sp(2);x.fillStyle=C.ama;x.font=F('',14,PX);x.fillText('100%',W/2,ty+15*u+30);x.restore();

  // ---- fechas, firma y código ----
  const fin=new Date(S.completed||Date.now()),ini=S.started?new Date(S.started+'T00:00:00'):null;
  const col=(cx,arriba,abajo,extra)=>{x.fillStyle='#fff';x.font=F('600',28,PS);x.fillText(arriba,cx,944);
    for(let i=0;i<34;i++){x.fillStyle='rgba(46,242,255,.7)';x.fillRect(cx-170+i*10,962,7,3)}
    x.save();sp(3);x.fillStyle=C.suave;x.font=F('700',17,PS);x.fillText(abajo,cx,990);x.restore();
    if(extra){x.fillStyle='rgba(233,228,255,.7)';x.font=F('500',20,PS);x.fillText(extra,cx,1020)}};
  col(380,fechaLarga(fin),'COMPLETADO EL',ini&&!isNaN(ini)?'Aventura iniciada el '+fechaLarga(ini):'');
  col(W-380,codigoCert(name),'CÓDIGO DEL DIPLOMA','Laminitas · Ragamoofi');
  x.save();sp(4);x.fillStyle='rgba(169,155,214,.55)';x.font=F('600',15,PS);x.fillText('HECHO POR FANS · SIN FINES DE LUCRO',W/2,H-72);x.restore();
  return cv}
async function certModal(){const name=S.name||'';
  modal(`<h2>🏆 ¡Álbum completo!</h2><p style="text-align:center;font-size:13px">Escribe tu nombre para tu diploma:</p><input id="cname" class="lsearch" maxlength="32" placeholder="Tu nombre" value="${name.replace(/"/g,'')}">
  <div class="certwrap"><canvas id="certPrev"></canvas></div><div class="row"><button class="btn small" id="certDl">⬇ Descargar PNG</button><button class="btn small" id="certSh">📤 Compartir</button><button class="btn ghost small" data-close>Cerrar</button></div>`);
  const paint=async()=>{const cv=await drawCert(($('#cname').value||'Coleccionista').trim()),p=$('#certPrev');p.width=cv.width;p.height=cv.height;p.getContext('2d').drawImage(cv,0,0)};
  await paint();$('#cname').oninput=()=>{S.name=$('#cname').value;save();paint()};
  const blob=()=>new Promise(r=>$('#certPrev').toBlob(r,'image/png'));
  ov.onclick=async e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    if(e.target.id==='certDl'){const b=await blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='diploma-press-start.png';a.click()}
    if(e.target.id==='certSh'){const b=await blob(),f=new File([b],'diploma-press-start.png',{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Completé el álbum PRESS START'}).catch(()=>{});
      else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='diploma-press-start.png';a.click();toast('Tu navegador no comparte archivos: lo descargué')}}}}
let finishing=false;
async function checkFinish(){if(S.completed||finishing||stuckCount()<TOTAL)return;finishing=true;S.completed=Date.now();S.playAtEnd=S.playMs||0;save();
  if(!ov.hidden)await sleep(1200);
  const b=document.createElement('div');b.id='finale';b.innerHTML='<small>★ ★ ★</small><h2>¡ÁLBUM COMPLETO!</h2><p>Las '+TOTAL+' láminas de los videojuegos están en su lugar</p>';document.body.append(b);
  fireworks(7500);snd('legend');await sleep(7800);b.classList.add('out');await sleep(900);b.remove();finishing=false;certModal()}

/* ================= MÚSICA AMBIENTE (síntesis, sin archivos) ================= */
const MUS={ctx:null,out:null,timer:null,step:0,bar:0,t:0};
const CH=[[110,164.8,220,261.6,329.6],[98,146.8,196,246.9,293.7],[87.3,130.8,174.6,220,261.6],[82.4,123.5,164.8,207.7,246.9]];
const PENTA=[440,523.3,587.3,659.3,784,880];
function pluck(f,t,v=.16,dur=1.4){const c=MUS.ctx,o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
  o.type='triangle';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*2.003;lp.type='lowpass';lp.frequency.setValueAtTime(2600,t);lp.frequency.exponentialRampToValueAtTime(500,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  const g2=c.createGain();g2.gain.value=.35;o.connect(lp);o2.connect(g2).connect(lp);lp.connect(g).connect(MUS.out);o.start(t);o2.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05)}
function thump(t){const c=MUS.ctx,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+.18);g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(MUS.out);o.start(t);o.stop(t+.35)}
function musicTick(){const c=MUS.ctx,E=.21;while(MUS.t<c.currentTime+.6){const ch=CH[MUS.bar%4],s=MUS.step,t=MUS.t;
    const idx=[0,2,3,2,4,3][s];pluck(ch[idx],t,idx===0?.2:.12);
    if(s===0||s===3)thump(t);
    if((s===0||s===3)&&Math.random()<.45){const n=PENTA[Math.floor(Math.random()*PENTA.length)]*(MUS.bar%4===3?.94:1);pluck(n,t+E*.5,.1,1.8)}
    MUS.t+=E;MUS.step++;if(MUS.step>=6){MUS.step=0;MUS.bar++}}}
function musicOn(){try{if(!MUS.ctx){MUS.ctx=new(window.AudioContext||window.webkitAudioContext)();MUS.out=MUS.ctx.createGain();MUS.out.gain.value=.5;
      const d=MUS.ctx.createDelay(1),fb=MUS.ctx.createGain(),wet=MUS.ctx.createGain();d.delayTime.value=.32;fb.gain.value=.34;wet.gain.value=.38;
      MUS.out.connect(MUS.ctx.destination);MUS.out.connect(d);d.connect(fb).connect(d);d.connect(wet).connect(MUS.ctx.destination)}
    MUS.ctx.resume();MUS.t=MUS.ctx.currentTime+.1;MUS.step=0;clearInterval(MUS.timer);MUS.timer=setInterval(musicTick,120)}catch(e){}}
function musicOff(){clearInterval(MUS.timer);MUS.timer=null}
function musicUI(){$('#musicBtn').style.opacity=S.music?1:.4;$('#musicBtn').title=S.music?'Música: activada':'Música: apagada'}
$('#musicBtn').onclick=()=>{S.music=!S.music;save();S.music?musicOn():musicOff();musicUI();if(S.music)toast('🎵 Música ambiente de guitarra y bombo')};
document.addEventListener('visibilitychange',()=>{if(!MUS.ctx)return;if(document.hidden){musicOff();MUS.ctx.suspend()}else if(S.music)musicOn()});
if(S.music)addEventListener('pointerdown',()=>{if(S.music&&!MUS.timer)musicOn()},{once:true});

/* ================= ENGANCHE CON game.js ================= */
window.afterUI=()=>{if(!S.started)S.started=today();checkBadges();checkFinish()};
musicUI();
// Desde Laminitas (?entrar) se entra directo al álbum, sin la tapa
if(new URLSearchParams(location.search).has("entrar"))finishCover();else openCover();
window.afterUI();
