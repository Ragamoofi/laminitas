/* Quiz diario: 5 preguntas de videojuegos (la misión «quiz» se cumple al acertar las 5), de menos a más difíciles, 10 s cada una, 1 sobre por acierto.
   Las preguntas están en preguntas.js SIN la respuesta en claro (solo una huella); no se repiten hasta agotar las de cada nivel. */
(()=>{
const T=10000;
const qDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
window.qDay=qDay;
const LIBERAR='2026-12-16-ps';/* cambiar este valor libera el quiz de hoy para todos */
if(S.quizReset!==LIBERAR){S.quiz=null;S.quizReset=LIBERAR;save()}
const NIV=['Fácil','Media','Difícil','Muy difícil','Extrema'];
const huella=async(q,a)=>{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(QZ_SAL+'|'+q+'|'+a));return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('').slice(0,20)};
/* elige 1 pregunta por nivel que el jugador no haya visto; si ya vio todas las de un nivel, reinicia ese nivel */
const semilla=t=>{let h=11;for(const ch of t)h=(h*31+ch.charCodeAt(0))|0;return h};
function elegir(day){let h=semilla(day+'|'+(S.pid||''));const r=rng(h);S.quizSeen=S.quizSeen||[];
  return QZ.map(niv=>{let libres=niv.filter(q=>!S.quizSeen.includes(q[0]));
    if(!libres.length){S.quizSeen=S.quizSeen.filter(t=>!niv.some(q=>q[0]===t));libres=niv}
    const q=libres[Math.floor(r()*libres.length)];S.quizSeen.push(q[0]);return q[0]})}
const buscar=t=>{for(const niv of QZ){const q=niv.find(x=>x[0]===t);if(q)return q}};
let timer=null;
const fin=q=>!q||q.fin||q.i==null;
function parar(){if(timer){clearInterval(timer);timer=null}}
function cerrar(){parar();const day=qDay(),q=S.quiz;
  if(q&&q.day===day&&!fin(q)&&q.open){q.open=false;q.i++;if(q.i>=5)q.fin=true;save()}closeOverlay()}
function pantalla(html){modal(html);ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))cerrar()}}
const falta=()=>{const d=new Date();d.setHours(24,0,0,0);return d-Date.now()};
const hms=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return [h,m,x].map(v=>String(v).padStart(2,'0')).join(':')};
function resumen(){const q=S.quiz,n=q.ok||0;
  pantalla(`<h2>🧠 Quiz del día</h2><p style="text-align:center;font-size:42px;margin:6px 0">${n===5?'🏆':n>=3?'🎉':n>=1?'🙂':'😅'}</p>
  <p style="text-align:center;font-size:18px;margin:0 0 6px"><b>${n} de 5</b> correctas</p>
  <p style="text-align:center;margin:0 0 14px">${n?'Ganaste <b>+'+n+' sobre'+(n>1?'s':'')+'</b> 🎁':'Hoy no hubo sobres. ¡Mañana hay otro quiz!'}</p>
  <p style="text-align:center;font-size:12px;opacity:.7;margin:0">Próximo quiz en</p><p id="qcd" style="text-align:center;font-size:26px;font-weight:700;margin:2px 0 14px;color:var(--gold2);font-variant-numeric:tabular-nums">${hms(falta())}</p>
  <div class="row"><button class="btn" data-close>Cerrar</button></div>`);
  parar();timer=setInterval(()=>{const e=document.getElementById('qcd');if(!e){parar();return}const f=falta();if(f<=0){parar();quizDia();return}e.textContent=hms(f)},500)}
function pregunta(){const day=qDay(),q=S.quiz;if(fin(q)){resumen();return}
  if(!q.qs)q.qs=elegir(day);
  const P0=buscar(q.qs[q.i]);if(!P0){q.i++;if(q.i>=5)q.fin=true;save();pregunta();return}
  const rr=rng(semilla(day+'|'+(S.pid||'')+'|'+P0[0])),ops=P0[1].slice();for(let i=ops.length-1;i>0;i--){const j=Math.floor(rr()*(i+1));[ops[i],ops[j]]=[ops[j],ops[i]]}
  const P={q:P0[0],ops,h:P0[2]};q.open=true;q.t0=Date.now();save();
  pantalla(`<h2>🧠 Pregunta ${q.i+1} de 5</h2>
  <p style="text-align:center;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#9fb0e8;margin:0">Dificultad: ${NIV[q.i]} ${'🔥'.repeat(q.i+1)}</p>
  <div style="height:8px;background:#ffffff22;border-radius:6px;margin:12px 0;overflow:hidden"><div id="qbar" style="height:100%;width:100%;background:#3bd16f"></div></div>
  <p id="qsec" style="text-align:center;margin:0;font-weight:700;color:var(--gold2)">10</p>
  <p style="text-align:center;font-size:17px;margin:8px 0 14px">${P.q}</p>
  <div class="qopts">${P.ops.map((o,i)=>`<button class="btn small qopt" data-o="${i}">${o}</button>`).join('')}</div>
  <div class="row"><button class="btn ghost" data-close>Rendirme</button></div>`);
  let hecho=false;
  const responder=async pk=>{if(hecho)return;hecho=true;parar();q.open=false;
    document.querySelectorAll('.qopt').forEach(b=>b.disabled=true);
    const hs=await Promise.all(P.ops.map(o=>huella(P.q,o))),bien=hs.indexOf(P.h),ok=pk>=0&&pk===bien;
    if(ok){q.ok=(q.ok||0)+1;S.packs++;S.quizOk=(S.quizOk||0)+1;snd('reward')}else snd('bad');
    document.querySelectorAll('.qopt').forEach((b,i)=>{if(i===bien)b.classList.add('ok');else if(i===pk)b.classList.add('bad')});
    const s=document.getElementById('qsec');if(s)s.textContent=pk<0?'⏱ ¡Se acabó el tiempo!':ok?'✅ ¡Correcto! +1 sobre':'❌ Incorrecta';
    q.i++;if(q.i>=5)q.fin=true;
    /* misión diaria: solo cuenta si acertó las 5 */
    if(q.fin&&q.ok===5&&typeof progress==='function')progress('quiz');
    save();ui();setTimeout(()=>{if(!ov.hidden&&document.getElementById('qsec'))pregunta()},1500)};
  ov.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>responder(+b.dataset.o));
  const t0=q.t0;timer=setInterval(()=>{const rest=T-(Date.now()-t0);const bar=document.getElementById('qbar'),s=document.getElementById('qsec');
    if(!bar){parar();return}
    bar.style.width=Math.max(0,rest/T*100)+'%';bar.style.background=rest<3000?'#ff6b6b':rest<6000?'#ffd54a':'#3bd16f';if(s&&!hecho)s.textContent=Math.max(0,Math.ceil(rest/1000));
    if(rest<=0)responder(-1)},100)}
function quizDia(){const day=qDay();parar();
  if(!S.quiz||S.quiz.day!==day||(S.quiz.i==null&&!S.quiz.fin)){
    if(S.quiz&&S.quiz.day===day){/* quiz antiguo de 1 pregunta ya contestado hoy */S.quiz.fin=true;S.quiz.ok=S.quiz.ok?1:0;save();resumen();return}
    pantalla(`<h2>🧠 Quiz del día</h2>
    <p style="text-align:center;margin:0 0 10px">5 preguntas de videojuegos, cada vez más difíciles.</p>
    <ul style="margin:0 0 14px;padding-left:22px;line-height:1.7"><li>⏱ Solo <b>10 segundos</b> por pregunta</li><li>🎁 Cada acierto te da <b>1 sobre</b></li><li>1 intento al día. Si cierras a mitad, la pregunta cuenta como fallada.</li></ul>
    <div class="row"><button class="btn" id="qgo">¡Empezar!</button><button class="btn ghost" data-close>Ahora no</button></div>`);
    document.getElementById('qgo').onclick=()=>{S.quiz={day,i:0,ok:0,open:false,fin:false,qs:elegir(day)};save();ui();pregunta()};return}
  if(fin(S.quiz)){resumen();return}
  /* quiz empezado y abierto de nuevo (p. ej. recargó la página): esa pregunta cuenta como fallada */
  if(S.quiz.open){S.quiz.open=false;S.quiz.i++;if(S.quiz.i>=5)S.quiz.fin=true;save()}
  pregunta()}
window.quizModal=quizDia;
$('#quizBtn').onclick=quizDia;
})();
