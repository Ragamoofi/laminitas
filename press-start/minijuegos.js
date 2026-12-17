/* Sala Arcade: minijuegos propios (Snake, Buscaminas, Ladrillos, Memorice, Invasores y Bloques que caen).
   Cada juego da 1 sobre al día cuando se cumple su meta. Todo el código está escrito para el álbum. */
(()=>{
const btn=document.getElementById('arcadeBtn');if(!btn)return;
const hoy=()=>window.qDay?qDay():new Date().toISOString().slice(0,10);
function estado(){if(!S.arcade||S.arcade.day!==hoy())S.arcade={day:hoy(),won:{},best:S.arcade?.best||{}};S.arcade.best=S.arcade.best||{};return S.arcade}
function premio(id,nombre){const a=estado();if(a.won[id])return false;a.won[id]=1;S.packs++;
 /* bono: si ganas todos los juegos el mismo día, además te llevas 1 sobre dorado */
 const todos=JUEGOS.every(j=>a.won[j.id]);if(todos&&!a.dorado){a.dorado=1;S.gold++}
 save();ui();snd('reward');toast('🕹️ ¡Meta cumplida en '+nombre+'! +1 sobre');
 if(todos&&a.dorado===1){a.dorado=2;save();setTimeout(()=>{snd('reward');toast('🏆 ¡Ganaste los '+JUEGOS.length+' juegos de hoy! +1 sobre dorado')},1600)}return true}
function record(id,v,menor=false){const a=estado(),b=a.best[id];if(b==null||(menor?v<b:v>b)){a.best[id]=v;save();return true}return false}

/* pitidos de 8 bits (respetan el botón de sonido) */
let AC2=null;
function bip(f=440,d=.08,tipo='square',v=.05){if(!S.sound)return;try{AC2=AC2||new(window.AudioContext||window.webkitAudioContext)();const t=AC2.currentTime,o=AC2.createOscillator(),g=AC2.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC2.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}

const JUEGOS=[
 {id:'snake',nombre:'Snake',icono:'🐍',meta:'Come 40 cartuchos',desc:'La serpiente crece con cada cartucho. No choques contigo ni con los bordes.',jugar:snake},
 {id:'minas',nombre:'Buscaminas',icono:'💣',meta:'Despeja el tablero de 12×12 con 28 minas',desc:'Los números dicen cuántas minas tocan esa casilla. Marca las minas con bandera.',jugar:minas},
 {id:'ladrillos',nombre:'Ladrillos',icono:'🧱',meta:'Termina el nivel: rompe toda la pared',desc:'Rebota la pelota y rompe toda la pared. Los ladrillos plateados aguantan 2 golpes y la pelota se acelera. Tienes 3 vidas.',jugar:ladrillos},
 {id:'memo',nombre:'Memorice',icono:'🃏',meta:'Encuentra los 12 pares en 28 intentos o menos',desc:'Da vuelta dos láminas por turno y encuentra las parejas.',jugar:memo},
 {id:'invasores',nombre:'Invasores',icono:'👾',meta:'Limpia 3 oleadas con 3 vidas',desc:'Las naves bajan en formación y disparan. Tu nave dispara sola: muévete, esquiva y escóndete tras los escudos. Cada oleada llega más rápida y más abajo.',jugar:invasores},
 {id:'bloques',nombre:'Bloques que caen',icono:'🟪',meta:'Completa 30 filas',desc:'Gira y acomoda las piezas para completar filas. Cada 5 filas sube el nivel y caen más rápido.',jugar:bloques},
];

function sala(){const a=estado();
 showOverlay(`<div class="modal arc-sala"><h2>🕹️ Sala Arcade</h2>
  <p class="arc-sub">Cumple la meta de cada juego y gana <b>1 sobre al día</b> por juego. Puedes jugar todas las veces que quieras.</p>
  <div class="arc-bono${a.dorado?' listo':''}"><span>🏆</span><div><b>Bono del día: ${JUEGOS.filter(j=>a.won[j.id]).length}/${JUEGOS.length}</b><small>${a.dorado?'¡Ganaste el sobre dorado de hoy!':'Gana los '+JUEGOS.length+' juegos hoy y llévate además 1 sobre dorado.'}</small></div></div>
  <div class="arc-lista">${JUEGOS.map(j=>`<button class="arc-juego${a.won[j.id]?' ganado':''}" data-j="${j.id}"><span class="arc-ic">${j.icono}</span><b>${j.nombre}</b><small>${j.meta}</small><em>${a.won[j.id]?'✅ Sobre de hoy ganado':'🎁 1 sobre disponible'}</em>${a.best[j.id]!=null?`<i>Récord: ${a.best[j.id]}</i>`:''}</button>`).join('')}</div>
  <div class="row"><button class="btn ghost" data-close>Cerrar</button></div></div>`);
 ov.onclick=e=>{const b=e.target.closest('[data-j]');if(b){JUEGOS.find(j=>j.id===b.dataset.j).jugar();return}if(e.target===ov||e.target.closest('[data-close]'))closeOverlay()};
}
function pantalla(j,cuerpo){const a=estado();
 showOverlay(`<div class="modal arc-pant"><div class="arc-top"><button class="btn small ghost" data-sala>‹ Sala</button><h2>${j.icono} ${j.nombre}</h2><span class="arc-meta">${a.won[j.id]?'✅ Ganado hoy':'Meta: '+j.meta}</span></div>
  <p class="arc-sub">${j.desc}</p>${cuerpo}<div class="arc-msg" id="arcMsg"></div></div>`);
 ov.onclick=e=>{if(e.target.closest('[data-sala]')){sala();return}if(e.target===ov)closeOverlay()};
 const raiz=ov.querySelector('.arc-pant');setTimeout(()=>encajar(raiz),0);return raiz;
}
/* El área de juego toma el mayor tamaño que cabe en la pantalla (PC o celular) sin tener que hacer scroll.
   Los canvas conservan su resolución interna y solo se escalan; las grillas (Buscaminas, Memorice) se ensanchan. */
function encajar(raiz){const area=raiz&&raiz.querySelector('.arc-cv,.arc-minas,.arc-memo');if(!area)return;
 const prop=area.tagName==='CANVAS'?area.width/area.height:area.classList.contains('arc-minas')?1:1.1;
 const f=()=>{if(!area.isConnected)return removeEventListener('resize',f);
  area.style.width='';const ra=raiz.getBoundingClientRect(),aa=area.getBoundingClientRect();
  /* medidas sin la animación de entrada del cuadro (que lo escala) */const resto=Math.max(raiz.offsetHeight,raiz.scrollHeight)-area.offsetHeight,cs=getComputedStyle(raiz),ancho=raiz.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  const alto=innerHeight*.9-resto-24;const w=Math.max(220,Math.min(ancho,alto*prop));area.style.width=Math.floor(w)+'px'};
 f();addEventListener('resize',f)}
const msg=t=>{const m=document.getElementById('arcMsg');if(m)m.innerHTML=t};
/* teclado mientras el juego está abierto */
function teclas(raiz,fn){const h=e=>{if(!raiz.isConnected)return removeEventListener('keydown',h,true);if(fn(e)){e.preventDefault();e.stopPropagation()}};addEventListener('keydown',h,true)}
const NEON={c:'#2ef2ff',m:'#ff3fd2',y:'#fff36b',g:'#4dff9a',v:'#8a5cff',bg:'#07081f'};

/* ===== controles táctiles para el celular ===== */
const TACTIL=matchMedia('(hover:none)').matches;
const vibra=(ms=8)=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
/* joystick de 4 direcciones: reacciona apenas apoyas o arrastras el dedo, sin esperar a soltarlo */
function joystick(el,fn){const k=el.querySelector('i');let id=null,ult='';
 const mover=e=>{const r=el.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),max=(r.width-k.offsetWidth)/2,s=d>max?max/d:1;
  k.style.transform=`translate(${dx*s}px,${dy*s}px)`;if(d<12)return;
  const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'1,0':'-1,0'):(dy>0?'0,1':'0,-1');if(dir!==ult){ult=dir;vibra();fn(...dir.split(',').map(Number))}};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}ult='';el.classList.add('on');mover(e)});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id)mover(e)});
 const fin=e=>{if(e.pointerId!==id)return;id=null;el.classList.remove('on');k.style.transform=''};
 el.addEventListener('pointerup',fin);el.addEventListener('pointercancel',fin)}
/* deslizar sobre el juego: cada trazo de ~18 px cuenta como un giro, sin levantar el dedo */
function deslizar(el,fn,umbral=18){let p=null;
 el.addEventListener('touchstart',e=>{const t=e.touches[0];p={x:t.clientX,y:t.clientY}},{passive:true});
 el.addEventListener('touchmove',e=>{if(!p)return;e.preventDefault();const t=e.touches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;if(Math.max(Math.abs(dx),Math.abs(dy))<umbral)return;
  Math.abs(dx)>Math.abs(dy)?fn(Math.sign(dx),0):fn(0,Math.sign(dy));p={x:t.clientX,y:t.clientY}},{passive:false});
 el.addEventListener('touchend',()=>p=null)}
/* barra táctil: arrastra el dedo en cualquier parte de la barra y la nave o la paleta se mueve igual, sin tapar el juego.
   Un toque corto (sin arrastrar) sirve para lanzar o empezar. */
function barra(el,ancho,fn,toque){let id=null,x0=0,tot=0;
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}x0=e.clientX;tot=0;el.classList.add('on')});
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const r=el.getBoundingClientRect(),d=e.clientX-x0;tot+=Math.abs(d);x0=e.clientX;if(d)fn(d*ancho/r.width*1.5)});
 const fin=e=>{if(e.pointerId!==id)return;id=null;el.classList.remove('on');if(tot<8&&toque&&e.type==='pointerup'){vibra();toque()}};
 el.addEventListener('pointerup',fin);el.addEventListener('pointercancel',fin)}

/* ================= SNAKE ================= */
function snake(){const j=JUEGOS[0],N=18,C=18;
 const raiz=pantalla(j,`<div class="arc-hud"><span>Cartuchos: <b id="sn">0</b>/40</span><span>Récord: <b>${estado().best.snake??0}</b></span></div>
  <canvas id="cv" width="${N*C}" height="${N*C}" class="arc-cv"></canvas>
  <div class="arc-pad"><div class="arc-joy" id="joy"><span class="u">▲</span><span class="d">▼</span><span class="l">◀</span><span class="r">▶</span><i></i></div></div>
  <div class="row"><button class="btn small" id="go">▶ Jugar</button></div>`);
 const cv=raiz.querySelector('#cv'),x=cv.getContext('2d');
 let cuerpo,dir,cola=[],comida,puntos,vivo=false,tm=null;
 const libre=()=>{let p;do p={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)};while(cuerpo.some(s=>s.x===p.x&&s.y===p.y));return p};
 function dibujar(){x.fillStyle=NEON.bg;x.fillRect(0,0,cv.width,cv.height);x.strokeStyle='#ffffff0d';for(let i=0;i<=N;i++){x.beginPath();x.moveTo(i*C,0);x.lineTo(i*C,N*C);x.moveTo(0,i*C);x.lineTo(N*C,i*C);x.stroke()}
  if(comida){x.fillStyle=NEON.m;x.shadowColor=NEON.m;x.shadowBlur=10;x.fillRect(comida.x*C+3,comida.y*C+2,C-6,C-4);x.fillStyle='#fff';x.fillRect(comida.x*C+6,comida.y*C+5,C-12,4);x.shadowBlur=0}
  (cuerpo||[]).forEach((s,i)=>{x.fillStyle=i?NEON.g:NEON.y;x.shadowColor=NEON.g;x.shadowBlur=i?4:10;x.fillRect(s.x*C+1,s.y*C+1,C-2,C-2)});x.shadowBlur=0}
 function paso(){if(!raiz.isConnected){clearInterval(tm);return}
  if(cola.length)dir=cola.shift();const h={x:cuerpo[0].x+dir.x,y:cuerpo[0].y+dir.y};
  if(h.x<0||h.y<0||h.x>=N||h.y>=N||cuerpo.some(s=>s.x===h.x&&s.y===h.y)){vivo=false;clearInterval(tm);bip(120,.4,'sawtooth',.07);
   const r=record('snake',puntos);msg(`💥 ¡Chocaste! Comiste <b>${puntos}</b> cartuchos.${r&&puntos?' ¡Nuevo récord!':''}`);raiz.querySelector('#go').textContent='↻ Otra vez';return}
  cuerpo.unshift(h);
  if(h.x===comida.x&&h.y===comida.y){puntos++;raiz.querySelector('#sn').textContent=puntos;bip(660+puntos*20,.07);comida=libre();
   if(puntos===40&&premio('snake','Snake'))msg('🎁 ¡Meta cumplida! Ganaste 1 sobre. Sigue para el récord.');
   clearInterval(tm);tm=setInterval(paso,Math.max(55,130-puntos*2))}
  else cuerpo.pop();dibujar()}
 function empezar(){raiz.querySelector('#go').textContent='↻ Reiniciar';cuerpo=[{x:8,y:9},{x:7,y:9},{x:6,y:9}];dir={x:1,y:0};cola=[];puntos=0;comida=libre();vivo=true;raiz.querySelector('#sn').textContent=0;msg('');clearInterval(tm);tm=setInterval(paso,130);dibujar()}
 /* los giros rápidos se guardan en fila (hasta 2) para que no se pierda ninguno entre un paso y otro */
 const girar=(dx,dy)=>{if(!vivo)return;const ref=cola.length?cola[cola.length-1]:dir;if((dx===ref.x&&dy===ref.y)||(dx===-ref.x&&dy===-ref.y))return;if(cola.length<2)cola.push({x:dx,y:dy})};
 raiz.querySelector('#go').onclick=empezar;
 joystick(raiz.querySelector('#joy'),(dx,dy)=>{if(!vivo)empezar();girar(dx,dy)});
 teclas(raiz,e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];if(m){girar(...m);return true}if(e.key===' '&&!vivo){empezar();return true}});
 deslizar(cv,girar);
 cuerpo=[];dibujar();msg(TACTIL?'Mueve el joystick o desliza el dedo sobre el juego. Tocar el joystick también empieza.':'Usa las flechas del teclado (o W A S D).');
}

/* ================= BUSCAMINAS ================= */
function minas(){const j=JUEGOS[1],N=12,M=28;
 const raiz=pantalla(j,`<div class="arc-hud"><span>💣 <b id="mq">${M}</b></span><span>⏱ <b id="mt">0</b> s</span><span>Récord: <b>${estado().best.minas!=null?estado().best.minas+' s':'—'}</b></span></div>
  <div class="arc-minas" id="tab"></div>
  <div class="row"><button class="btn small ghost" id="flag">🚩 Modo bandera: NO</button><button class="btn small" id="go">↻ Nuevo</button></div>`);
 const tab=raiz.querySelector('#tab');let celdas,inicio,fin,banderaModo=false,tm=null,abiertas;
 function nuevo(){celdas=Array.from({length:N*N},()=>({m:0,n:0,a:0,f:0}));inicio=0;fin=false;abiertas=0;clearInterval(tm);raiz.querySelector('#mt').textContent=0;msg('Toca una casilla para empezar. La primera nunca es mina.');pintar()}
 const vec=i=>{const r=Math.floor(i/N),c=i%N,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<N&&cc<N)o.push(rr*N+cc)}return o};
 function sembrar(seguro){const prohib=new Set([seguro,...vec(seguro)]);let k=0;while(k<M){const i=Math.floor(Math.random()*N*N);if(prohib.has(i)||celdas[i].m)continue;celdas[i].m=1;k++}celdas.forEach((c,i)=>c.n=vec(i).filter(v=>celdas[v].m).length);msg('');
  inicio=Date.now();tm=setInterval(()=>{if(!raiz.isConnected)return clearInterval(tm);raiz.querySelector('#mt').textContent=Math.floor((Date.now()-inicio)/1000)},500)}
 function abrir(i){const c=celdas[i];if(c.a||c.f)return;c.a=1;abiertas++;if(!c.m&&!c.n)vec(i).forEach(abrir)}
 function tocar(i,bandera){if(fin)return;const c=celdas[i];
  if(bandera||banderaModo){if(!c.a){c.f^=1;bip(c.f?880:440,.05)}pintar();return}
  if(c.f||c.a)return;if(!inicio)sembrar(i);
  if(c.m){fin=true;clearInterval(tm);celdas.forEach(x=>{if(x.m)x.a=1});c.boom=1;bip(90,.6,'sawtooth',.08);msg('💥 ¡Boom! Pisaste una mina. Prueba otra vez.');pintar();return}
  abrir(i);bip(520,.03);
  if(abiertas===N*N-M){fin=true;clearInterval(tm);const s=Math.floor((Date.now()-inicio)/1000);const r=record('minas',s,true);const g=premio('minas','Buscaminas');
   msg(`🏆 ¡Despejaste el tablero en <b>${s} s</b>!${g?' Ganaste 1 sobre.':''}${r?' ¡Nuevo récord!':''}`)}pintar()}
 const COL=['','#2ef2ff','#4dff9a','#ff3fd2','#8a5cff','#fff36b','#ff8c42','#ffffff','#aaaaaa'];
 function pintar(){raiz.querySelector('#mq').textContent=M-celdas.filter(c=>c.f).length;
  tab.innerHTML=celdas.map((c,i)=>`<button data-i="${i}" class="${c.a?'ab':''}${c.boom?' boom':''}"${c.a&&c.n&&!c.m?` style="color:${COL[c.n]}"`:''}>${c.a?(c.m?'💣':c.n||''):c.f?'🚩':''}</button>`).join('')}
 tab.onclick=e=>{const b=e.target.closest('[data-i]');if(b)tocar(+b.dataset.i,false)};
 tab.oncontextmenu=e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();tocar(+b.dataset.i,true)}};
 let largo=null;tab.addEventListener('touchstart',e=>{const b=e.target.closest('[data-i]');if(!b)return;largo=setTimeout(()=>{largo='hecho';tocar(+b.dataset.i,true)},450)},{passive:true});
 tab.addEventListener('touchend',e=>{if(largo==='hecho'){e.preventDefault()}else clearTimeout(largo);largo=null});
 raiz.querySelector('#flag').onclick=e=>{banderaModo=!banderaModo;e.target.textContent='🚩 Modo bandera: '+(banderaModo?'SÍ':'NO');e.target.classList.toggle('on',banderaModo)};
 raiz.querySelector('#go').onclick=nuevo;nuevo();
}

/* ================= LADRILLOS ================= */
function ladrillos(){const j=JUEGOS[2],W=320,H=420,FIL=8,COLS=8,BW=W/COLS,BH=16;
 const raiz=pantalla(j,`<div class="arc-hud"><span>Ladrillos: <b id="lq">0</b>/64</span><span>Vidas: <b id="lv">3</b></span><span>Récord: <b>${estado().best.ladrillos??0}</b></span></div>
  <canvas id="cv" width="${W}" height="${H}" class="arc-cv"></canvas>
  <div class="arc-pad"><div class="arc-barra" id="barra"><span>◀ desliza aquí · toca para lanzar ▶</span></div></div>
  <div class="row"><button class="btn small" id="go">▶ Jugar</button></div>`);
 const cv=raiz.querySelector('#cv'),x=cv.getContext('2d'),COL=['#d8dcf0','#d8dcf0',NEON.m,NEON.v,NEON.c,NEON.g,NEON.y,'#ff8c42'];
 let muro,pal,bola,vidas,rotos,corriendo=false,pegada=true,raf=0,ultimo=0,teclaIzq=false,teclaDer=false;
 function nuevo(){muro=[];for(let f=0;f<FIL;f++)for(let c=0;c<COLS;c++)muro.push({x:c*BW+2,y:40+f*(BH+4),v:f<2?2:1,col:COL[f]});pal={x:W/2-23,w:46};vidas=3;rotos=0;saque();
  raiz.querySelector('#lq').textContent=0;raiz.querySelector('#lv').textContent=3;msg(TACTIL?'Desliza el dedo en la barra de abajo para mover la paleta, sin tapar la pelota. Toca la barra para lanzar.':'Mueve la paleta con el mouse o las flechas. Clic o espacio para lanzar.');}
 function saque(){pegada=true;bola={x:pal.x+pal.w/2,y:H-36,vx:0,vy:0,r:5}}
 function lanzar(){raiz.querySelector('#go').textContent='↻ Reiniciar';if(!corriendo){corriendo=true;ultimo=performance.now();clearInterval(raf);raf=setInterval(()=>bucle(performance.now()),16)}if(pegada){pegada=false;const ang=(Math.random()*.6-.3);const v=5+rotos*.05;bola.vx=v*Math.sin(ang);bola.vy=-v*Math.cos(ang)}}
 function bucle(t){if(!raiz.isConnected||!corriendo){corriendo=false;clearInterval(raf);clearInterval(raf);return}const dt=Math.min(2,(t-ultimo)/16.7);ultimo=t;
  if(teclaIzq)pal.x-=7*dt;if(teclaDer)pal.x+=7*dt;pal.x=Math.max(0,Math.min(W-pal.w,pal.x));
  if(pegada){bola.x=pal.x+pal.w/2;bola.y=H-36}else{
   bola.x+=bola.vx*dt;bola.y+=bola.vy*dt;
   if(bola.x<bola.r||bola.x>W-bola.r){bola.vx*=-1;bola.x=Math.max(bola.r,Math.min(W-bola.r,bola.x));bip(300,.03)}
   if(bola.y<bola.r){bola.vy=Math.abs(bola.vy);bip(300,.03)}
   if(bola.vy>0&&bola.y+bola.r>=H-28&&bola.y+bola.r<=H-18&&bola.x>=pal.x-4&&bola.x<=pal.x+pal.w+4){const rel=(bola.x-(pal.x+pal.w/2))/(pal.w/2),v=Math.hypot(bola.vx,bola.vy);bola.vx=v*Math.sin(rel*1.05);bola.vy=-v*Math.cos(rel*1.05);bip(440,.04)}
   for(const b of muro){if(!b.v)continue;if(bola.x+bola.r>b.x&&bola.x-bola.r<b.x+BW-4&&bola.y+bola.r>b.y&&bola.y-bola.r<b.y+BH){b.v--;if(!b.v)rotos++;
     const sobreX=Math.min(bola.x+bola.r-b.x,b.x+BW-4-(bola.x-bola.r)),sobreY=Math.min(bola.y+bola.r-b.y,b.y+BH-(bola.y-bola.r));if(sobreX<sobreY)bola.vx*=-1;else bola.vy*=-1;if(b.v>0){b.col='#8e93b8';bip(250,.05);break}
     const k=1.012;bola.vx*=k;bola.vy*=k;bip(700+rotos*8,.05);raiz.querySelector('#lq').textContent=rotos;
     break}}
   if(rotos===muro.length){corriendo=false;clearInterval(raf);record('ladrillos',rotos);const g=premio('ladrillos','Ladrillos');msg('🏆 ¡Nivel terminado! Rompiste toda la pared.'+(g?' Ganaste 1 sobre.':''));dibujar();raiz.querySelector('#go').textContent='↻ Otra vez';return}
   if(bola.y>H+10){vidas--;raiz.querySelector('#lv').textContent=vidas;bip(150,.3,'sawtooth',.06);
    if(vidas<=0){corriendo=false;clearInterval(raf);const r=record('ladrillos',rotos);msg(`Se acabaron las vidas. Rompiste <b>${rotos}</b> ladrillos.${r&&rotos?' ¡Nuevo récord!':''}`);dibujar();raiz.querySelector('#go').textContent='↻ Otra vez';return}saque()}}
  dibujar()}
 function dibujar(){x.fillStyle=NEON.bg;x.fillRect(0,0,W,H);
  for(const b of muro)if(b.v){x.fillStyle=b.col;x.shadowColor=b.col;x.shadowBlur=6;x.fillRect(b.x,b.y,BW-4,BH);x.fillStyle='#ffffff55';x.fillRect(b.x,b.y,BW-4,3)}
  x.shadowBlur=12;x.shadowColor=NEON.c;x.fillStyle=NEON.c;x.fillRect(pal.x,H-28,pal.w,8);x.shadowColor='#fff';x.fillStyle='#fff';x.fillRect(bola.x-bola.r,bola.y-bola.r,bola.r*2,bola.r*2);x.shadowBlur=0}
 const mover=cx=>{const r=cv.getBoundingClientRect();pal.x=(cx-r.left)*(W/r.width)-pal.w/2;if(!corriendo)dibujar()};
 cv.addEventListener('mousemove',e=>mover(e.clientX));cv.addEventListener('touchmove',e=>{mover(e.touches[0].clientX);e.preventDefault()},{passive:false});
 cv.addEventListener('click',()=>{if(vidas>0&&rotos<muro.length)lanzar()});cv.addEventListener('touchstart',e=>{mover(e.touches[0].clientX)},{passive:true});
 barra(raiz.querySelector('#barra'),W,d=>{pal.x=Math.max(0,Math.min(W-pal.w,pal.x+d));if(pegada)bola.x=pal.x+pal.w/2;if(!corriendo)dibujar()},()=>{if(vidas>0&&rotos<muro.length)lanzar()});
 teclas(raiz,e=>{if(e.key==='ArrowLeft'||e.key==='a'){teclaIzq=e.type==='keydown';return true}if(e.key==='ArrowRight'||e.key==='d'){teclaDer=e.type==='keydown';return true}if(e.key===' '){if(vidas>0)lanzar();return true}});
 const suelta=e=>{if(!raiz.isConnected)return removeEventListener('keyup',suelta,true);if(e.key==='ArrowLeft'||e.key==='a')teclaIzq=false;if(e.key==='ArrowRight'||e.key==='d')teclaDer=false};addEventListener('keyup',suelta,true);
 raiz.querySelector('#go').onclick=()=>{clearInterval(raf);corriendo=false;clearInterval(raf);nuevo();dibujar();lanzar();raiz.querySelector('#go').textContent='↻ Reiniciar'};
 nuevo();dibujar();
}

/* ================= MEMORICE ================= */
function memo(){const j=JUEGOS[3],LIM=28,PARES=12;
 const raiz=pantalla(j,`<div class="arc-hud"><span>Intentos: <b id="mi">0</b>/${LIM}</span><span>Pares: <b id="mp">0</b>/12</span><span>Récord: <b>${estado().best.memo??'—'}</b></span></div>
  <div class="arc-memo" id="tab"></div><div class="row"><button class="btn small" id="go">↻ Nuevo</button></div>`);
 const tab=raiz.querySelector('#tab');let cartas,vistas,intentos,pares,bloqueo;
 function nuevo(){const pool=CARDS.filter(c=>c.img&&!/^https?:/.test(c.img)&&!c.fit&&(c.pano??c.qd??0)===0);const el=[];while(el.length<PARES){const c=pool[Math.floor(Math.random()*pool.length)];if(!el.includes(c))el.push(c)}
  cartas=[...el,...el].map((c,i)=>({c,k:Math.random(),ok:0})).sort((a,b)=>a.k-b.k);vistas=[];intentos=0;pares=0;bloqueo=false;
  raiz.querySelector('#mi').textContent=0;raiz.querySelector('#mp').textContent=0;msg('');
  tab.innerHTML=cartas.map((x,i)=>`<button data-i="${i}"><span class="dorso">▶</span><img src="${x.c.img}" alt=""></button>`).join('')}
 tab.onclick=e=>{const b=e.target.closest('[data-i]');if(!b||bloqueo)return;const i=+b.dataset.i,x=cartas[i];if(x.ok||vistas.includes(i))return;
  b.classList.add('vuelta');vistas.push(i);bip(600,.04);
  if(vistas.length<2)return;intentos++;raiz.querySelector('#mi').textContent=intentos;const [a,c]=vistas;
  if(cartas[a].c===cartas[c].c){cartas[a].ok=cartas[c].ok=1;pares++;raiz.querySelector('#mp').textContent=pares;vistas=[];bip(900,.12,'triangle',.07);
   tab.querySelectorAll(`[data-i="${a}"],[data-i="${c}"]`).forEach(n=>n.classList.add('par'));
   if(pares===PARES){const ok=intentos<=LIM,r=record('memo',intentos,true);const g=ok&&premio('memo','Memorice');
    msg(ok?`🏆 ¡Lo lograste en <b>${intentos}</b> intentos!${g?' Ganaste 1 sobre.':''}${r?' ¡Nuevo récord!':''}`:`Terminaste en <b>${intentos}</b> intentos. La meta es ${LIM} o menos: ¡otra vez!`)}}
  else{bloqueo=true;setTimeout(()=>{tab.querySelectorAll(`[data-i="${a}"],[data-i="${c}"]`).forEach(n=>n.classList.remove('vuelta'));vistas=[];bloqueo=false},800)}};
 raiz.querySelector('#go').onclick=nuevo;nuevo();
}

/* ================= INVASORES =================
   Naves que bajan en formación y disparan. La nave propia dispara sola (una bala a la vez);
   tú esquivas y apuntas. 3 vidas para limpiar 3 oleadas, cada una más rápida y más baja. */
function invasores(){const j=JUEGOS.find(g=>g.id==='invasores'),W=320,H=420,COLS=8,FILAS=5,META=3,P=3;
 const raiz=pantalla(j,`<div class="arc-hud"><span>Oleada <b id="io">1</b>/${META}</span><span>Vidas <b id="iv">❤❤❤</b></span><span>Puntos <b id="ip">0</b></span></div>
  <canvas id="cv" width="${W}" height="${H}" class="arc-cv"></canvas>
  <div class="arc-pad"><div class="arc-barra" id="barra"><span>◀ desliza aquí para mover la nave ▶</span></div></div>
  <div class="row"><button class="btn small" id="go">▶ Jugar</button></div>`);
 const cv=raiz.querySelector('#cv'),x=cv.getContext('2d');
 /* sprites propios de 8×6 (dos cuadros de animación cada uno) */
 const SPR=[
  [['...XX...','..XXXX..','.XX..XX.','XXXXXXXX','..X..X..','.X.XX.X.'],['...XX...','..XXXX..','.XX..XX.','XXXXXXXX','.X.XX.X.','X......X']],
  [['X......X','.XXXXXX.','XX.XX.XX','XXXXXXXX','.X....X.','X......X'],['X......X','.XXXXXX.','XX.XX.XX','XXXXXXXX','..X..X..','.X....X.']],
  [['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','.XX..XX.','XX....XX'],['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','..XXXX..','.X....X.']]];
 const TIPO=[0,1,1,2,2],COLF=[NEON.m,NEON.v,NEON.v,NEON.c,NEON.c],PTS=[30,20,20,10,10];
 const ESTRELLAS=Array.from({length:40},()=>[Math.random()*W,Math.random()*H,Math.random()<.2?2:1]);
 let al,dir,cuadro,acum,nave,bala,balasE,escudos,vidas,oleada,puntos,inv,corriendo=false,tm=null,ultimo=0,izq=false,der=false,destino=null,aviso=0,fin=false;
 function formacion(){al=[];for(let f=0;f<FILAS;f++)for(let c=0;c<COLS;c++)al.push({x:14+c*34,y:52+f*26+(oleada-1)*14,f,v:1});dir=1;cuadro=0;acum=0;balasE=[];bala=null}
 function escudosNuevos(){escudos=[];const forma=['.XXXXXX.','XXXXXXXX','XXXXXXXX','XX....XX'];[46,146,246].forEach(bx=>forma.forEach((fila,r)=>[...fila].forEach((ch,c)=>{if(ch==='X')escudos.push({x:bx+c*4,y:H-92+r*4,v:1})})))}
 function nuevo(){vidas=3;oleada=1;puntos=0;fin=false;nave={x:W/2,inv:0};formacion();escudosNuevos();hud();aviso=90}
 const hud=()=>{raiz.querySelector('#io').textContent=Math.min(oleada,META);raiz.querySelector('#iv').textContent='❤'.repeat(Math.max(0,vidas))||'—';raiz.querySelector('#ip').textContent=puntos};
 const vivos=()=>al.filter(a=>a.v);
 const choca=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 function pegaEscudo(r){for(const e of escudos)if(e.v&&choca(r,{x:e.x,y:e.y,w:4,h:4})){e.v=0;return true}return false}
 function terminar(gano){corriendo=false;fin=true;clearInterval(tm);const r=record('invasores',puntos);
  if(gano){const g=premio('invasores','Invasores');msg(`🏆 ¡Limpiaste las ${META} oleadas con <b>${puntos}</b> puntos!${g?' Ganaste 1 sobre.':''}${r?' ¡Nuevo récord!':''}`)}
  else msg(`💥 Fin del juego en la oleada ${oleada}, con <b>${puntos}</b> puntos.${r&&puntos?' ¡Nuevo récord!':''} La meta es limpiar ${META} oleadas.`);
  raiz.querySelector('#go').textContent='↻ Otra vez';dibujar()}
 function bucle(t){if(!raiz.isConnected||!corriendo){clearInterval(tm);corriendo=false;return}const dt=Math.min(2,(t-ultimo)/16.7);ultimo=t;
  if(aviso>0){aviso-=dt;dibujar();return}
  /* nave */
  if(izq)nave.x-=4.2*dt;if(der)nave.x+=4.2*dt;if(destino!=null){const d=destino-nave.x;nave.x+=Math.sign(d)*Math.min(Math.abs(d),5*dt)}
  nave.x=Math.max(14,Math.min(W-14,nave.x));if(nave.inv>0)nave.inv-=dt;
  /* disparo automático: una bala a la vez */
  if(!bala){bala={x:nave.x-1,y:H-44,w:2,h:8};bip(1200,.02,'square',.02)}
  else{bala.y-=8*dt;if(bala.y<0||pegaEscudo(bala))bala=null}
  if(bala)for(const a of al){if(a.v&&choca(bala,{x:a.x,y:a.y,w:24,h:18})){a.v=0;bala=null;puntos+=PTS[a.f]*oleada;hud();bip(180,.09,'sawtooth',.05);break}}
  /* formación: avanza a saltos, más rápido mientras menos quedan */
  const vs=vivos();
  if(!vs.length){oleada++;if(oleada>META)return terminar(true);hud();formacion();aviso=90;bip(880,.2,'triangle',.06);return}
  const paso=Math.max(40,(560*vs.length/(COLS*FILAS)+40)*(1-.16*(oleada-1)));acum+=16.7*dt;
  if(acum>=paso){acum=0;cuadro^=1;bip(cuadro?90:70,.05,'square',.03);
   const borde=vs.some(a=>dir>0?a.x+24+6>W-4:a.x-6<4);
   if(borde){dir*=-1;vs.forEach(a=>a.y+=12)}else vs.forEach(a=>a.x+=6*dir);
   vs.forEach(a=>{for(const e of escudos)if(e.v&&choca({x:a.x,y:a.y,w:24,h:18},{x:e.x,y:e.y,w:4,h:4}))e.v=0});
   if(vs.some(a=>a.y+18>=H-46))return terminar(false)}
  /* disparos enemigos desde el más bajo de cada columna */
  if(balasE.length<2+oleada&&Math.random()<(.018+.01*oleada)*dt){const cols={};vs.forEach(a=>{const k=Math.round(a.x);if(!cols[k]||cols[k].y<a.y)cols[k]=a});const fr=Object.values(cols);
   const cerca=fr.filter(a=>Math.abs(a.x+12-nave.x)<40);const q=(cerca.length&&Math.random()<.5?cerca:fr)[Math.floor(Math.random()*(cerca.length&&Math.random()<.5?cerca.length:fr.length))]||fr[0];
   if(q)balasE.push({x:q.x+11,y:q.y+18,w:3,h:8,z:0})}
  const vel=2.6+.5*oleada;
  balasE=balasE.filter(b=>{b.y+=vel*dt;b.z+=dt;if(b.y>H)return false;if(pegaEscudo(b))return false;
   if(bala&&choca(b,bala)){bala=null;return false}
   if(nave.inv<=0&&choca(b,{x:nave.x-12,y:H-34,w:24,h:14})){vidas--;hud();nave.inv=70;bip(110,.5,'sawtooth',.08);if(vidas<=0){terminar(false);return false}return false}return true});
  dibujar()}
 function sprite(m,px,py,col){x.fillStyle=col;for(let r=0;r<m.length;r++)for(let c=0;c<8;c++)if(m[r][c]==='X')x.fillRect(px+c*P,py+r*P,P,P)}
 function dibujar(){x.shadowBlur=0;x.fillStyle=NEON.bg;x.fillRect(0,0,W,H);x.fillStyle='#ffffff55';ESTRELLAS.forEach(([sx,sy,s])=>x.fillRect(sx,sy,s,s));
  x.strokeStyle='#4dff9a55';x.beginPath();x.moveTo(0,H-14);x.lineTo(W,H-14);x.stroke();
  x.shadowBlur=8;al.forEach(a=>{if(!a.v)return;x.shadowColor=COLF[a.f];sprite(SPR[TIPO[a.f]][cuadro],a.x,a.y,COLF[a.f])});
  x.shadowBlur=0;x.fillStyle=NEON.g;escudos.forEach(e=>{if(e.v)x.fillRect(e.x,e.y,4,4)});
  if(!nave.inv||Math.floor(nave.inv/6)%2===0){x.shadowColor=NEON.c;x.shadowBlur=10;x.fillStyle=NEON.c;const nx=nave.x,ny=H-34;x.fillRect(nx-12,ny+7,24,7);x.fillRect(nx-8,ny+3,16,4);x.fillRect(nx-2,ny-2,4,6)}
  x.shadowBlur=6;if(bala){x.shadowColor='#fff';x.fillStyle='#fff';x.fillRect(bala.x,bala.y,bala.w,bala.h)}
  x.shadowColor=NEON.y;x.fillStyle=NEON.y;balasE.forEach(b=>{const o=Math.floor(b.z/4)%2?1:-1;x.fillRect(b.x,b.y,2,3);x.fillRect(b.x+o,b.y+3,2,3);x.fillRect(b.x,b.y+6,2,2)});x.shadowBlur=0;
  if(aviso>0&&!fin){x.fillStyle='#07081fcc';x.fillRect(0,H/2-26,W,44);x.font='16px "Press Start 2P",monospace';x.textAlign='center';x.fillStyle=NEON.y;x.shadowColor=NEON.m;x.shadowBlur=10;x.fillText('OLEADA '+oleada,W/2,H/2+4);x.shadowBlur=0;x.textAlign='start'}}
 function empezar(){clearInterval(tm);nuevo();corriendo=true;ultimo=performance.now();tm=setInterval(()=>bucle(performance.now()),16);msg('');raiz.querySelector('#go').textContent='↻ Reiniciar'}
 const mover=cx=>{const r=cv.getBoundingClientRect();destino=(cx-r.left)*(W/r.width)};
 cv.addEventListener('mousemove',e=>mover(e.clientX));cv.addEventListener('mouseleave',()=>destino=null);
 cv.addEventListener('touchstart',e=>mover(e.touches[0].clientX),{passive:true});cv.addEventListener('touchmove',e=>{mover(e.touches[0].clientX);e.preventDefault()},{passive:false});
 cv.addEventListener('click',()=>{if(!corriendo)empezar()});
 barra(raiz.querySelector('#barra'),W,d=>{izq=der=false;destino=Math.max(14,Math.min(W-14,(destino??nave.x)+d))},()=>{if(!corriendo)empezar()});
 teclas(raiz,e=>{if(['ArrowLeft','a','ArrowRight','d'].includes(e.key)){destino=null;if(e.key==='ArrowLeft'||e.key==='a')izq=true;else der=true;return true}if(e.key===' '){if(!corriendo)empezar();return true}});
 const suelta=e=>{if(!raiz.isConnected)return removeEventListener('keyup',suelta,true);if(e.key==='ArrowLeft'||e.key==='a')izq=false;if(e.key==='ArrowRight'||e.key==='d')der=false};addEventListener('keyup',suelta,true);
 raiz.querySelector('#go').onclick=empezar;
 nuevo();aviso=0;dibujar();msg(TACTIL?'Desliza el dedo en la barra de abajo para mover la nave sin tapar la pantalla. Dispara sola: tú esquiva y apunta.':'Mueve la nave con el mouse o las flechas. Dispara sola: tú esquiva y apunta.');
}

/* ================= BLOQUES QUE CAEN =================
   Piezas de 4 bloques que caen en un pozo de 10×20. Completa filas para borrarlas.
   Cada 5 filas sube el nivel y las piezas caen más rápido. Meta: 30 filas. */
function bloques(){const j=JUEGOS.find(g=>g.id==='bloques'),C=18,AN=10,AL=20,META=30,W=AN*C+96,H=AL*C;
 const raiz=pantalla(j,`<div class="arc-hud"><span>Filas <b id="bf">0</b>/${META}</span><span>Nivel <b id="bn">1</b></span><span>Récord <b>${estado().best.bloques??0}</b></span></div>
  <canvas id="cv" width="${W}" height="${H}" class="arc-cv"></canvas>
  <div class="arc-pad arc-pad2"><div><button data-k="izq">◀</button><button data-k="baja">▼</button><button data-k="der">▶</button></div><div><button data-k="cae" class="chico">⤓</button><button data-k="rot" class="grande">⟳</button></div></div>
  <div class="row"><button class="btn small" id="go">▶ Jugar</button></div>`);
 const cv=raiz.querySelector('#cv'),x=cv.getContext('2d');
 const PIEZAS=[
  {m:[[1,1,1,1]],c:NEON.c},{m:[[1,1],[1,1]],c:NEON.y},{m:[[0,1,0],[1,1,1]],c:NEON.v},
  {m:[[0,1,1],[1,1,0]],c:NEON.g},{m:[[1,1,0],[0,1,1]],c:'#ff4d6d'},{m:[[1,0,0],[1,1,1]],c:'#4d7dff'},{m:[[0,0,1],[1,1,1]],c:'#ff8c42'}];
 let pozo,pieza,sig,filas,nivel,corriendo=false,tm=null,bolsa=[],borrando=null;
 const saca=()=>{if(!bolsa.length){bolsa=PIEZAS.map((_,i)=>i);for(let i=bolsa.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[bolsa[i],bolsa[k]]=[bolsa[k],bolsa[i]]}}const p=PIEZAS[bolsa.pop()];return{m:p.m.map(r=>r.slice()),c:p.c}};
 const cabe=(m,px,py)=>m.every((r,y)=>r.every((v,xx)=>!v||(px+xx>=0&&px+xx<AN&&py+y<AL&&(py+y<0||!pozo[py+y][px+xx]))));
 function entra(){pieza=sig||saca();sig=saca();pieza.x=Math.floor((AN-pieza.m[0].length)/2);pieza.y=-1;if(!cabe(pieza.m,pieza.x,pieza.y+1)){pieza.y++;fin();return false}return true}
 const vel=()=>Math.max(70,620-(nivel-1)*65);
 function reloj(){clearInterval(tm);tm=setInterval(caer,vel())}
 function nuevo(){pozo=Array.from({length:AL},()=>Array(AN).fill(0));filas=0;nivel=1;sig=null;bolsa=[];borrando=null;raiz.querySelector('#bf').textContent=0;raiz.querySelector('#bn').textContent=1;entra()}
 function fijar(){pieza.m.forEach((r,y)=>r.forEach((v,xx)=>{if(v&&pieza.y+y>=0)pozo[pieza.y+y][pieza.x+xx]=pieza.c}));
  if(pieza.m.some((r,y)=>r.some(v=>v)&&pieza.y+y<0)){pieza=null;return fin()}
  const llenas=[];pozo.forEach((r,y)=>{if(r.every(v=>v))llenas.push(y)});
  if(llenas.length){borrando=llenas;pieza=null;bip(500+llenas.length*150,.15,'triangle',.07);dibujar();clearInterval(tm);
   setTimeout(()=>{if(!raiz.isConnected)return;pozo=pozo.filter((_,y)=>!llenas.includes(y));while(pozo.length<AL)pozo.unshift(Array(AN).fill(0));borrando=null;
    const antes=filas;filas+=llenas.length;const nv=1+Math.floor(filas/5);raiz.querySelector('#bf').textContent=filas;if(nv!==nivel){nivel=nv;raiz.querySelector('#bn').textContent=nivel;bip(1000,.2,'square',.05)}
    if(antes<META&&filas>=META&&premio('bloques','Bloques que caen'))msg('🎁 ¡Meta cumplida! Ganaste 1 sobre. Sigue para el récord.');
    if(entra()){reloj();dibujar()}},260)}
  else{bip(160,.04);entra();dibujar()}}
 function caer(){if(!raiz.isConnected||!corriendo){clearInterval(tm);return}if(!pieza)return;if(cabe(pieza.m,pieza.x,pieza.y+1))pieza.y++;else fijar();dibujar()}
 function fin(){corriendo=false;clearInterval(tm);const r=record('bloques',filas);msg(filas>=META?`🏆 Llegaste a <b>${filas}</b> filas.${r?' ¡Nuevo récord!':''}`:`🧱 El pozo se llenó con <b>${filas}</b> filas.${r&&filas?' ¡Nuevo récord!':''} La meta es ${META}.`);raiz.querySelector('#go').textContent='↻ Otra vez';dibujar()}
 function accion(k){if(!corriendo||!pieza)return;
  if(k==='izq'&&cabe(pieza.m,pieza.x-1,pieza.y))pieza.x--;
  else if(k==='der'&&cabe(pieza.m,pieza.x+1,pieza.y))pieza.x++;
  else if(k==='baja'){if(cabe(pieza.m,pieza.x,pieza.y+1))pieza.y++;else fijar()}
  else if(k==='cae'){while(cabe(pieza.m,pieza.x,pieza.y+1))pieza.y++;fijar();return}
  else if(k==='rot'){const m=pieza.m[0].map((_,i)=>pieza.m.map(r=>r[i]).reverse());for(const d of [0,-1,1,-2,2])if(cabe(m,pieza.x+d,pieza.y)){pieza.m=m;pieza.x+=d;bip(700,.03);break}}
  dibujar()}
 function bloque(px,py,col,a=1){x.globalAlpha=a;x.fillStyle=col;x.shadowColor=col;x.shadowBlur=a<1?0:6;x.fillRect(px+1,py+1,C-2,C-2);x.shadowBlur=0;x.fillStyle='#ffffff55';x.fillRect(px+1,py+1,C-2,3);x.fillStyle='#00000040';x.fillRect(px+1,py+C-4,C-2,3);x.globalAlpha=1}
 function dibujar(){x.fillStyle=NEON.bg;x.fillRect(0,0,W,H);x.strokeStyle='#ffffff0c';for(let i=0;i<=AN;i++){x.beginPath();x.moveTo(i*C,0);x.lineTo(i*C,H);x.stroke()}for(let i=0;i<=AL;i++){x.beginPath();x.moveTo(0,i*C);x.lineTo(AN*C,i*C);x.stroke()}
  x.fillStyle='#2ef2ff';x.fillRect(AN*C,0,2,H);
  (pozo||[]).forEach((r,y)=>r.forEach((v,xx)=>{if(v)bloque(xx*C,y*C,borrando&&borrando.includes(y)?'#ffffff':v)}));
  if(pieza&&corriendo){let gy=pieza.y;while(cabe(pieza.m,pieza.x,gy+1))gy++;pieza.m.forEach((r,y)=>r.forEach((v,xx)=>{if(v&&gy+y>=0)bloque((pieza.x+xx)*C,(gy+y)*C,pieza.c,.18)}));
   pieza.m.forEach((r,y)=>r.forEach((v,xx)=>{if(v&&pieza.y+y>=0)bloque((pieza.x+xx)*C,(pieza.y+y)*C,pieza.c)}))}
  const ox=AN*C+12;x.font='8px "Press Start 2P",monospace';x.fillStyle='#cfe3ff';x.fillText('SIGUE',ox,22);
  if(sig){const s=14;sig.m.forEach((r,y)=>r.forEach((v,xx)=>{if(v){x.fillStyle=sig.c;x.shadowColor=sig.c;x.shadowBlur=6;x.fillRect(ox+xx*s,34+y*s,s-2,s-2);x.shadowBlur=0}}))}
  x.fillStyle='#cfe3ff';x.fillText('FILAS',ox,110);x.fillStyle=NEON.y;x.font='14px "Press Start 2P",monospace';x.fillText(String(filas??0),ox,132);
  x.font='8px "Press Start 2P",monospace';x.fillStyle='#cfe3ff';x.fillText('META',ox,162);x.fillStyle=NEON.m;x.font='14px "Press Start 2P",monospace';x.fillText(String(META),ox,184)}
 function empezar(){clearInterval(tm);nuevo();corriendo=true;reloj();msg('');raiz.querySelector('#go').textContent='↻ Reiniciar';dibujar()}
 raiz.querySelector('#go').onclick=empezar;
 raiz.querySelectorAll('[data-k]').forEach(b=>{let rep=null;const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(!corriendo){empezar();return}vibra();accion(k);if(k==='izq'||k==='der'||k==='baja'){clearInterval(rep);rep=setTimeout(function r(){accion(k);rep=setTimeout(r,60)},220)}});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(rep)))});
 teclas(raiz,e=>{const k={ArrowLeft:'izq',a:'izq',ArrowRight:'der',d:'der',ArrowDown:'baja',s:'baja',ArrowUp:'rot',w:'rot',' ':'cae'}[e.key];if(!k)return;if(!corriendo&&e.key===' '){empezar();return true}accion(k);return true});
 /* en el celular: tocar gira, deslizar mueve, deslizar hacia abajo la deja caer */
 let t0=null,mx=0;cv.addEventListener('touchstart',e=>{t0=e.touches[0];mx=0},{passive:true});
 cv.addEventListener('touchmove',e=>{if(!t0)return;e.preventDefault();const dx=e.touches[0].clientX-t0.clientX,paso=Math.trunc(dx/22);while(mx<paso){accion('der');mx++}while(mx>paso){accion('izq');mx--}},{passive:false});
 cv.addEventListener('touchend',e=>{if(!t0)return;const t=e.changedTouches[0],dx=t.clientX-t0.clientX,dy=t.clientY-t0.clientY;if(dy>60&&Math.abs(dy)>Math.abs(dx))accion('cae');else if(Math.abs(dx)<10&&Math.abs(dy)<10){if(!corriendo)empezar();else accion('rot')}t0=null});
 cv.addEventListener('click',()=>{if(!corriendo&&!('ontouchstart' in window))empezar()});
 nuevo();corriendo=false;pieza=null;dibujar();msg(TACTIL?'Botones de abajo: ◀ ▼ ▶ para mover, ⟳ para girar y ⤓ para dejarla caer. También puedes tocar el pozo para girar y deslizar para mover.':'Flechas para mover, ▲ para girar, espacio para dejarla caer.');
}

/* etiqueta «NUEVO» sobre el botón hasta que la persona entra a la Sala Arcade por primera vez */
const visto=()=>{try{return localStorage.getItem('pressstart-arcade-visto')==='1'}catch(e){return false}};
if(!visto()){const st=document.createElement('style');st.textContent='#arcadeBtn{position:relative;overflow:visible}.arc-nuevo{position:absolute;top:-8px;right:-8px;z-index:3;padding:2px 4px;border-radius:5px;background:#ff2d95;color:#fff;font:400 7px/1.2 \'Press Start 2P\',monospace;letter-spacing:.02em;box-shadow:0 0 0 1.5px #fff,0 0 10px #ff2d95,0 2px 6px #000a;pointer-events:none;animation:arcLatido 1.4s ease-in-out infinite}@keyframes arcLatido{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}';document.head.append(st);
 const n=document.createElement('span');n.className='arc-nuevo';n.textContent='NUEVO';btn.append(n)}
btn.onclick=()=>{try{localStorage.setItem('pressstart-arcade-visto','1')}catch(e){}btn.querySelector('.arc-nuevo')?.remove();sala()};
window.salaArcade=sala;
})();
