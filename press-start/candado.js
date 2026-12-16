/* Candado: láminas protegidas que nunca salen del álbum.
   S.locked guarda las claves protegidas. albumGuarda (mano-a-mano.js) las cuenta como «no sobra ninguna»,
   y de ahí leen el canje por sobres, el canje por lámina, los intercambios y las subastas. */
window.albumCandado=(()=>{
  const cerradas=()=>S.locked&&typeof S.locked==='object'?S.locked:(S.locked={});
  const tiene=id=>!!cerradas()[CARDS[id].key];
  const total=()=>CARDS.reduce((n,c)=>n+(S.owned[c.id]>0&&tiene(c.id)?1:0),0);
  const esMano=c=>!!(window.MANO_CARTAS||{})[c.key]?.length;
  /* lo que ya está comprometido en una propuesta o subasta se termina primero: si no, el otro jugador quedaría esperando */
  const ocupada=id=>!!(window.albumTradeReservations?.()||{})[id];
  function poner(id,si){
    if(si&&ocupada(id))return false;
    if(si)cerradas()[CARDS[id].key]=1;else delete cerradas()[CARDS[id].key];
    return true;
  }
  const guardar=()=>{save();ui()};
  const AVISO='Esa lámina está en una propuesta o subasta. Termínala o retírala y después la proteges.';
  function cambiar(id){
    const si=!tiene(id);
    if(!poner(id,si)){toast('⏳ '+AVISO);return false}
    guardar();snd('pick');return true;
  }

  /* ---------- botón en la ficha de una lámina ---------- */
  const texto=id=>tiene(id)?'🔒 Protegida · tocar para quitar':'🔓 Proteger esta lámina';
  const boton=id=>S.owned[id]>0?`<div class="row"><button type="button" class="btn small ghost cd-ficha ${tiene(id)?'on':''}" data-candado="${id}" aria-pressed="${tiene(id)}">${texto(id)}</button></div>`:'';
  /* aviso para las pantallas de canje e intercambio */
  const aviso=()=>{const n=total();return `<p class="cd-aviso">${n?`🔒 ${n===1?'1 lámina protegida no aparece':n+' láminas protegidas no aparecen'} aquí.`:'🔓 ¿Hay láminas que no quieres entregar nunca?'} <button type="button" data-candado-abrir>${n?'Ver':'Protegerlas'}</button></p>`};
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-candado]');
    if(b){e.preventDefault();e.stopPropagation();const id=+b.dataset.candado;
      if(cambiar(id)){b.textContent=texto(id);b.classList.toggle('on',tiene(id));b.setAttribute('aria-pressed',tiene(id));
        toast(tiene(id)?'🔒 Protegida: no se canjea, intercambia ni subasta.':'🔓 Ya no está protegida.')}
      return}
    if(e.target.closest?.('[data-candado-abrir]')||e.target.closest?.('#candado')){e.preventDefault();e.stopPropagation();abrir()}
  },true);

  /* ---------- pantalla para elegir varias ---------- */
  let filtro='dup',busca='';
  const FILTROS=[['dup','Repetidas',c=>S.owned[c.id]>1],['mano','🃏 MANO A MANO',esMano],['on','🔒 Protegidas',c=>tiene(c.id)],['all','Todas las mías',()=>true]];
  const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const num=c=>String(c.id+1).padStart(3,'0');
  function abrir(){
    modal(`<section class="cj cd" aria-labelledby="cd-title"><h2 id="cd-title" tabindex="-1">🔒 Láminas protegidas</h2>
      <p class="cj-help">Toca una lámina para protegerla. Ninguna de sus copias se podrá canjear, intercambiar ni subastar hasta que le quites el candado.</p>
      <div class="cj-tools"><input class="lsearch" id="cd-busca" type="search" autocomplete="off" placeholder="Buscar por nombre o número" aria-label="Buscar láminas" value="${esc(busca)}">
        <div class="cj-chips" role="group" aria-label="Mostrar">${FILTROS.map(([k,t])=>`<button type="button" data-cd-filtro="${k}">${t}</button>`).join('')}</div>
        <div class="cj-quick"><button type="button" data-cd-todas="1">🔒 Proteger las que se ven</button><button type="button" data-cd-todas="0">Quitar a las que se ven</button></div></div>
      <div class="cj-grid" id="cd-grid"></div><p class="cj-empty" id="cd-vacio" hidden></p>
      <footer class="cj-foot"><strong id="cd-total" aria-live="polite"></strong><div class="row"><button type="button" class="btn small" data-close>Listo</button></div></footer></section>`);
    const panel=ov.querySelector('.modal'),grid=ov.querySelector('#cd-grid'),vacio=ov.querySelector('#cd-vacio');
    panel.classList.add('cj-modal');panel.querySelector('#cd-title').focus({preventScroll:true});
    /* las fotos se cargan recién cuando se ven */
    const ver=new IntersectionObserver(es=>es.forEach(x=>{if(!x.isIntersecting)return;x.target.style.backgroundImage=`url("${x.target.dataset.img}")`;ver.unobserve(x.target)}),{root:grid,rootMargin:'200px'});
    let lista=[];
    const contar=()=>{const n=total();ov.querySelector('#cd-total').textContent=n?`${n} lámina${n>1?'s':''} protegida${n>1?'s':''}`:'Todavía no proteges ninguna'};
    const marcar=t=>{const id=+t.dataset.cd,si=tiene(id);t.classList.toggle('on',si);t.setAttribute('aria-pressed',si);t.querySelector('.cd-sello').textContent=si?'🔒':'🔓'};
    function pintar(){
      const f=FILTROS.find(x=>x[0]===filtro)[2],q=norm(busca);
      lista=CARDS.filter(c=>S.owned[c.id]>0&&f(c)&&norm(c.name+' '+num(c)).includes(q)).sort((a,b)=>ORD.indexOf(b.rarity)-ORD.indexOf(a.rarity)||a.id-b.id);
      ver.disconnect();
      grid.innerHTML=lista.map(c=>`<button type="button" class="cj-tile cd-tile ${c.rarity}" data-cd="${c.id}"><span class="cj-add"><span class="cj-img" ${c.img?`data-img="${esc(c.img)}"`:''} style="background-position:${c.focus||'center'}">${c.img?'':c.emoji}</span><span class="cj-stars">${'★'.repeat(RAR[c.rarity].stars)}</span><span class="cj-t">${esc(c.name)}</span><small>Nº ${num(c)} · tienes ${S.owned[c.id]}</small></span><span class="cd-sello" aria-hidden="true"></span></button>`).join('');
      grid.querySelectorAll('.cd-tile').forEach(marcar);grid.querySelectorAll('[data-img]').forEach(x=>ver.observe(x));grid.scrollTop=0;
      vacio.hidden=lista.length>0;vacio.textContent=q?'Ninguna lámina coincide con la búsqueda.':filtro==='on'?'No tienes láminas protegidas.':filtro==='dup'?'Todavía no tienes repetidas.':'No tienes láminas de este grupo.';
      ov.querySelectorAll('[data-cd-filtro]').forEach(b=>{const on=b.dataset.cdFiltro===filtro;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
      ov.querySelectorAll('[data-cd-todas]').forEach(b=>{b.disabled=!lista.length});
      contar();
    }
    ov.querySelector('#cd-busca').oninput=e=>{busca=e.target.value;pintar()};
    ov.onclick=e=>{
      if(e.target===ov||e.target.closest('[data-close]')){ver.disconnect();return closeOverlay()}
      const b=e.target.closest('button');if(!b||b.disabled)return;
      if(b.dataset.cd){if(cambiar(+b.dataset.cd)){marcar(b);contar()}return}
      if(b.dataset.cdFiltro){filtro=b.dataset.cdFiltro;return pintar()}
      if(b.dataset.cdTodas){const si=b.dataset.cdTodas==='1',van=lista.filter(c=>tiene(c.id)!==si);
        if(!van.length)return toast(si?'Todas las que se ven ya están protegidas.':'Ninguna de las que se ven está protegida.');
        if(!si&&!confirm(`¿Quitar el candado a ${van.length} lámina${van.length>1?'s':''}?`))return;
        const no=van.filter(c=>!poner(c.id,si)).length;guardar();snd('pick');pintar();
        toast(no?`${van.length-no} protegidas. ${no} no, porque está${no>1?'n':''} en una propuesta o subasta.`:si?`🔒 ${van.length} protegida${van.length>1?'s':''}`:`🔓 ${van.length} sin candado`)}
    };
    pintar();
  }
  return {tiene,total,boton,aviso,abrir};
})();
