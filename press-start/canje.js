/* Canje de una lámina que falta: el jugador elige qué repetidas entrega.
   Nunca se gasta nada sin confirmar y siempre queda al menos una copia de cada lámina. */
function exchangeModal(id){
  if(busy)return;
  const meta=CARDS[id],cost=window.manoCostoCanje?.(meta)||COST[meta.rarity],esJuego=cost!==COST[meta.rarity];
  const choices=new Map();let query='',filter='all',committed=false,lazy=null;
  const total=()=>[...choices.values()].reduce((s,n)=>s+n,0);
  const num=c=>String(c.id+1).padStart(3,'0');
  const stars=c=>'★'.repeat(RAR[c.rarity].stars);
  const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const thumb=c=>`<span class="cj-img" data-img="${c.img?esc(c.img):''}" style="background-position:${c.focus||'center'}">${c.img?'':c.emoji}</span>`;
  /* las miniaturas se cargan recién cuando se ven */
  function loadThumbs(root){
    lazy?.disconnect();
    lazy=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const s=e.target;s.style.backgroundImage=`url("${s.dataset.img}")`;lazy.unobserve(s)}),{rootMargin:'200px'});
    ov.querySelectorAll(root+' .cj-img[data-img]:not([data-img=""])').forEach(s=>lazy.observe(s));
  }
  const close=()=>{lazy?.disconnect();closeOverlay()};
  function open(html,click){
    modal(`<section class="cj" aria-labelledby="cj-title">${html}</section>`);
    const panel=ov.querySelector('.modal');panel.classList.add('cj-modal');
    panel.querySelector('#cj-title').focus({preventScroll:true});
    ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return close();const b=e.target.closest('button');if(b&&!b.disabled)click?.(b)};
    panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}};
  }
  const hero=()=>`<header class="cj-hero ${meta.rarity}">
    <div class="cj-prize" aria-hidden="true"><b>${meta.emoji}</b><small>Nº ${num(meta)}</small></div>
    <div><h2 id="cj-title" tabindex="-1">Canjear lámina</h2>
      <p class="cj-name">${esc(meta.name)}</p>
      <p class="cj-rar"><span>${stars(meta)}</span> ${RAR[meta.rarity].n}</p>
      <p class="cj-cost">Cuesta <b>${cost}</b> repetidas</p>${esJuego?'<p class="cj-juego">🃏 También es carta de MANO A MANO: por eso cuesta más canjearla.</p>':''}</div></header>`;

  function choose(message=''){
    const inv=recycleInventory(),have=recycleTotal(inv);
    if(have<cost){
      return open(`${hero()}<div class="cj-bar"><i style="width:${Math.round(have/cost*100)}%"></i></div>
        <p class="cj-help">Tienes <b>${have}</b> repetidas disponibles. Te faltan <b>${cost-have}</b> para esta lámina.</p>${window.albumCandado?.aviso()||''}
        <div class="row"><button type="button" class="btn ghost" data-close>Cerrar</button></div>`);
    }
    const cards=Object.keys(inv).map(i=>CARDS[i]).sort((a,b)=>ORD.indexOf(a.rarity)-ORD.indexOf(b.rarity)||a.id-b.id);
    const rarities=ORD.split(' ').filter(r=>cards.some(c=>c.rarity===r));
    if(filter!=='all'&&!rarities.includes(filter))filter='all';
    open(`${hero()}
      <p class="cj-help">Toca las repetidas que quieres entregar. Siempre te queda una de cada lámina.</p>${window.albumCandado?.aviso()||''}
      ${message?`<p class="cj-warn" role="status">${esc(message)}</p>`:''}
      <div class="cj-tools">
        <input class="lsearch" id="cj-search" type="search" autocomplete="off" placeholder="Buscar por nombre o número" aria-label="Buscar repetidas" value="${esc(query)}">
        <div class="cj-chips" role="group" aria-label="Filtrar por rareza"><button type="button" data-filter="all">Todas</button>${rarities.map(r=>`<button type="button" data-filter="${r}" class="${r}" title="${RAR[r].n}">${'★'.repeat(RAR[r].stars)}</button>`).join('')}</div>
        <div class="cj-quick"><button type="button" id="cj-auto">✨ Completar por mí</button><button type="button" id="cj-clear">Limpiar</button></div>
      </div>
      <div class="cj-grid" id="cj-grid">${cards.map(c=>`<div class="cj-tile ${c.rarity}" data-id="${c.id}">
        <button type="button" class="cj-add" data-add="${c.id}" aria-label="Añadir ${esc(c.name)}, número ${num(c)}">${thumb(c)}<span class="cj-stars">${stars(c)}</span><span class="cj-t">${esc(c.name)}</span><small>Nº ${num(c)} · ${inv[c.id]} de sobra</small></button>
        <span class="cj-badge" data-qty hidden></span>
        <button type="button" class="cj-less" data-less="${c.id}" aria-label="Quitar ${esc(c.name)}" hidden>−</button></div>`).join('')}</div>
      <p class="cj-empty" hidden>No hay repetidas que coincidan.</p>
      <footer class="cj-foot">
        <div class="cj-bar"><i id="cj-fill"></i></div>
        <strong id="cj-count" aria-live="polite"></strong>
        <div class="row"><button type="button" class="btn ghost small" data-close>Cancelar</button><button type="button" class="btn small" id="cj-review">Revisar canje</button></div>
      </footer>`,b=>{
        if(b.dataset.add!=null){const c=+b.dataset.add,n=choices.get(c)||0;if(total()<cost&&n<inv[c]){choices.set(c,n+1);snd('pick')}return sync()}
        if(b.dataset.less!=null){const c=+b.dataset.less,n=choices.get(c)||0;if(n>1)choices.set(c,n-1);else choices.delete(c);return sync()}
        if(b.dataset.filter){filter=b.dataset.filter;show();return}
        if(b.id==='cj-clear'){choices.clear();return sync()}
        if(b.id==='cj-auto'){autofill(inv);return sync()}
        if(b.id==='cj-review'&&recheck())review();
      });
    const tiles=[...ov.querySelectorAll('.cj-tile')],search=ov.querySelector('#cj-search');
    const sync=()=>{const n=total();
      ov.querySelector('#cj-count').textContent=n===cost?`¡Listo! ${n} de ${cost} elegidas`:`${n} de ${cost} elegidas`;
      ov.querySelector('#cj-fill').style.width=Math.round(n/cost*100)+'%';
      ov.querySelector('#cj-review').disabled=n!==cost;
      ov.querySelector('#cj-clear').disabled=!n;ov.querySelector('#cj-auto').disabled=n>=cost;
      for(const t of tiles){const c=+t.dataset.id,q=choices.get(c)||0;
        t.classList.toggle('picked',q>0);t.classList.toggle('full',q>=inv[c]||n>=cost);
        const badge=t.querySelector('[data-qty]');badge.textContent=q;badge.hidden=!q;t.querySelector('[data-less]').hidden=!q}};
    function show(){
      const q=norm(query);let visible=0;
      for(const t of tiles){const c=CARDS[+t.dataset.id];t.hidden=!((filter==='all'||c.rarity===filter)&&norm(c.name+' '+num(c)).includes(q));if(!t.hidden)visible++}
      ov.querySelector('.cj-empty').hidden=visible>0;
      ov.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('on',b.dataset.filter===filter);b.setAttribute('aria-pressed',b.dataset.filter===filter)});
      ov.querySelector('#cj-grid').scrollTop=0;
    }
    search.oninput=()=>{query=search.value;show()};
    show();sync();loadThumbs('.cj-grid');
  }

  /* completa lo que falta partiendo por las más comunes y las que más sobran */
  function autofill(inv){
    const order=Object.keys(inv).map(Number).sort((a,b)=>ORD.indexOf(CARDS[a].rarity)-ORD.indexOf(CARDS[b].rarity)||inv[b]-inv[a]||a-b);
    let left=cost-total();
    for(const c of order){if(left<=0)break;const n=choices.get(c)||0,add=Math.min(left,inv[c]-n);if(add>0){choices.set(c,n+add);left-=add}}
    snd('pick');
  }

  /* por si el inventario cambió mientras elegía (p. ej. se aceptó un intercambio) */
  function recheck(){
    if(S.owned[id])return close(),toast('Esa lámina ya la tienes.'),false;
    const inv=recycleInventory();let changed=false;
    for(const [c,n] of choices){const keep=Math.min(n,inv[c]||0);if(keep===n)continue;changed=true;if(keep)choices.set(c,keep);else choices.delete(c)}
    if(changed){choose('Cambió tu inventario. Revisa las copias que siguen disponibles.');return false}
    return total()===cost;
  }

  function review(){
    const list=[...choices].map(([c,n])=>[CARDS[c],n]).sort((a,b)=>ORD.indexOf(b[0].rarity)-ORD.indexOf(a[0].rarity)||a[0].id-b[0].id);
    const high=list.reduce((s,[c,n])=>s+(c.rarity==='epic'||c.rarity==='legendary'?n:0),0);
    open(`${hero()}
      <p class="cj-help">Vas a entregar estas <b>${cost}</b> repetidas. El canje no se puede deshacer.</p>
      ${high?`<p class="cj-warn">Ojo: ${high===1?'va 1 lámina':'van '+high+' láminas'} de 3 o 4 estrellas.</p>`:''}
      <div class="cj-grid cj-review">${list.map(([c,n])=>`<div class="cj-tile picked ${c.rarity}"><div class="cj-add">${thumb(c)}<span class="cj-stars">${stars(c)}</span><span class="cj-t">${esc(c.name)}</span><small>Nº ${num(c)}</small></div><span class="cj-badge">×${n}</span></div>`).join('')}</div>
      <div class="row"><button type="button" class="btn ghost small" id="cj-back">Volver a elegir</button><button type="button" class="btn small" id="cj-ok">Sí, canjear</button></div>`,b=>{
        if(b.id==='cj-back')return choose();
        if(b.id!=='cj-ok'||committed||!recheck())return;
        committed=true;
        for(const [c,n] of choices)S.owned[c]-=n;
        S.owned[id]=(S.owned[id]||0)+1;save();close();snd('reward');toast(`✨ ¡Canjeaste ${meta.name}!`);select(id);
      });
    loadThumbs('.cj-review');
  }
  choose();
}
