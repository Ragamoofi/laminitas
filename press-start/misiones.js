/* Panel de misiones diarias: tres misiones (fácil · media · difícil) que cambian cada día a medianoche */
(function(){
const NIV=['Fácil','Media','Difícil'];
let reloj=null;
const faltan=()=>{const n=new Date(),f=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n,h=Math.floor(f/36e5),m=Math.floor(f%36e5/6e4);return h+' h '+String(m).padStart(2,'0')+' min'};
function pintar(){
  checkDay();
  const hechas=MISSIONS.filter(m=>m.v>=m.goal).length,cobradas=MISSIONS.filter(m=>S.m.claimed[m.k]).length,todo=cobradas===MISSIONS.length;
  const proxDorado=3-((S.bonusN||0)%3);
  const filas=MISSIONS.map(m=>{const ok=m.v>=m.goal,cl=S.m.claimed[m.k],pc=Math.round(m.v/m.goal*100);
    return `<div class="mis t${m.tier} ${ok?'lista':''} ${cl?'cobrada':''}">
      <div class="mis-i">${cl?'✔':m.i}</div>
      <div class="mis-c"><div class="mis-n"><span class="mis-niv">${NIV[m.tier]}</span></div>
        <div class="mis-t">${m.t}</div>
        <div class="mis-b"><i style="width:${pc}%"></i></div></div>
      <div class="mis-d"><span class="mis-v">${m.v}/${m.goal}</span>
        <button class="mis-btn" data-claim="${m.k}" ${!ok||cl?'disabled':''}>${cl?'Cobrada':'+1 🎁'}</button></div></div>`}).join('');
  const racha=S.streak||0;
  const dias=[...Array(7)].map((_,i)=>`<span class="rd ${i<racha%7||(racha&&racha%7===0)?'on':''} ${i===6?'oro':''}">${i===6?'🌟':'●'}</span>`).join('');
  ov.innerHTML=`<div class="modal mis-m"><div class="mis-h"><h2>📜 Misiones del día</h2><button class="exp-x" data-close aria-label="Cerrar">✕</button></div>
   <div class="mis-res"><div><b>${cobradas}</b><span>cobradas</span></div><div><b>${hechas}</b><span>listas</span></div><div><b id="misReloj">${faltan()}</b><span>para renovarse</span></div></div>
   <div class="mis-lista">${filas}</div>
   <div class="mis-pie ${todo?'ok':''}">${todo?'🌟 ¡Completaste todo hoy! Vuelve mañana por nuevas misiones.':`Cobra las 3 para sumar un día completo. Faltan <b>${proxDorado}</b> día${proxDorado>1?'s':''} completo${proxDorado>1?'s':''} para un <b>sobre dorado</b>.`}</div>
   <div class="mis-racha"><div class="mis-rt">Racha de regalo diario · <b>${racha}</b> día${racha===1?'':'s'}</div><div class="rdias">${dias}</div><div class="mis-rs">Cada 7 días de racha: sobre dorado 🌟 · Días completos: <b>${S.misDone||0}</b></div></div>
   <p class="mis-nota">También ganas sobres: 1 cada hora (hasta 5 guardados), 1 por cada 2 páginas completas y 1 por cada ${RECYCLE} repetidas canjeadas.</p></div>`;
  ov.hidden=false;
  ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return cerrar();
    const b=e.target.closest('[data-claim]');if(!b||b.disabled)return;
    S.m.claimed[b.dataset.claim]=1;S.packs++;snd('reward');
    if(MISSIONS.every(m=>S.m.claimed[m.k])&&!S.m.bonus){S.m.bonus=true;S.misDone=(S.misDone||0)+1;S.bonusN=(S.bonusN||0)+1;
      if(S.bonusN%3===1){S.gold++;toast('🌟 ¡Día completo! Sobre dorado')}else toast('🌟 ¡Día completo! Cada 3 días ganas un sobre dorado')}
    save();ui();pintar()};
  clearInterval(reloj);reloj=setInterval(()=>{const r=document.getElementById('misReloj');if(!r||ov.hidden){clearInterval(reloj);return}r.textContent=faltan()},30000)}
function cerrar(){clearInterval(reloj);closeOverlay()}
window.misionesPanel=pintar;
})();
