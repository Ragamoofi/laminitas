/* Chapitas decorativas: las recompensas ganadas no dependen de las rarezas ni de los sobres. */
const ChapitasAlbum=(()=>{
 if(typeof CHAPITA_SELECTION==='undefined')return;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const groupCards=GROUPS.map((g,i)=>CARDS.filter(c=>c.g===i));
 const groups=new Map(GROUPS.map((g,i)=>[g.key,{...g,i,items:groupCards[i]}]));
 const claimedBefore=(g)=>!!S.groups?.[g.i]||Array.isArray(S.badges)&&S.badges.includes('s'+g.i);
 const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const pageSize=4;
 const keys=[...new Set(CHAPITA_BUCKETS.flatMap(([,k])=>k))].filter(k=>groups.has(k));
 const count=Math.ceil(keys.length/pageSize);
 const total=count+(count%2);
 let justPasted='',dragging=null;
 const entry=$('#chapitasJump');if(!entry)return;
 entry.addEventListener('click',()=>window.albumAppendix?.jump('chapitas'));
 // Keep the meter at the midpoint even as the pack counter and other buttons grow.
 const top=$('#top'), brand=$('.brand',top), actions=$('.actions',top);
 const desktop=matchMedia('(min-width:901px)');
 function centerCounter(){
   if(!desktop.matches){top.classList.remove('counter-separate');return}
   const dim=getComputedStyle(top);
   const margins=Math.max(parseFloat(dim.paddingLeft)||0,parseFloat(dim.paddingRight)||0);
   const gap=parseFloat(dim.columnGap)||0;
   const side=Math.max(brand.getBoundingClientRect().width,actions.getBoundingClientRect().width);
   const available=Math.floor(top.clientWidth-2*(side+margins+gap+4));
   top.classList.toggle('counter-separate',available<76);
   const width=Math.max(76,Math.min(340,available))+'px';
   if(top.style.getPropertyValue('--center-counter-width')!==width)top.style.setProperty('--center-counter-width',width);
 }
 if(typeof ResizeObserver==='function'){
   const counterObserver=new ResizeObserver(centerCounter);
   [top,brand,actions].forEach(el=>counterObserver.observe(el));
 }
 addEventListener('resize',centerCounter);centerCounter();

 const oldAfterUI=window.afterUI;
 function mine(){
   if(!isObj(S.chapitas))S.chapitas={};
   if(!isObj(S.chapitas.recibidas))S.chapitas.recibidas={};
   if(!isObj(S.chapitas.pegadas))S.chapitas.pegadas={};
   return S.chapitas;
 }
 function award(){
   const c=mine();let changed=false;
   for(const g of groups.values()){
    if(!c.recibidas[g.key]&&g.items.length&&(claimedBefore(g)||g.items.every(x=>!!S.stuck[x.id]))){
      c.recibidas[g.key]=1;changed=true;
    }
   }
   if(changed)save();
   return c;
 }
 // Foco revisado en la imagen real: una chapita corta distinto de una lámina.
 const faceFocus={};
 const photo=g=>{
   const candidate=CARDS[CHAPITA_SELECTION[g.key]];
   const first=c=>puzzleHead(c);
   const available=c=>c&&(c.img||c.remote||c.fallback)&&!c.archivePending;
   const rep=candidate?.g===g.i&&available(first(candidate))?first(candidate):g.items.map(first).find(available);
   return rep;
 };
 // Official 2026 competition emblems, not individual club crests.
 const leagueArt={
   'clubes-de-primera-a-2026':{name:'Liga de Primera 2026',img:'imagenes/chapitas/liga-primera-2026.webp'},
   'clubes-del-ascenso-2026':{name:'Liga de Ascenso Caixun 2026',img:'imagenes/chapitas/liga-ascenso-2026.webp'},
 };
 const representative=g=>leagueArt[g.key]||photo(g);
 const artwork=g=>{
   const a=representative(g),raw=a?.img||a?.remote||a?.fallback;
   if(!raw)return '';
   const url=new URL(raw,location.href);
   if(!/^https?:$/.test(url.protocol))return '';
   const focus=faceFocus[a?.id]||a?.focus;
   const focal=/^\d{1,3}% \d{1,3}%$/.test(focus||'')?' style="object-position:'+focus+'"':'';
   return `<img src="${esc(url.href)}" alt="${esc(a.name.replace(/ 1\/[24]$/,''))}" decoding="async" loading="lazy" referrerpolicy="no-referrer" draggable="false"${focal}>`;
 };
 function slot(key,rec){
   const g=groups.get(key);if(!g)return '';
   const ready=!!rec.recibidas[key],pasted=!!rec.pegadas[key];
   const n=g.items.filter(c=>S.stuck[c.id]).length;
   const name=representative(g)?.name?.replace(/ 1\/[24]$/,'')||g.name;
   return `<article class="chap-slot${typeof CHAPITA_CLEAR_PREVIEWS!=='undefined'&&CHAPITA_CLEAR_PREVIEWS.has(key)?' chap-preview':''}${pasted?' chap-done':ready?' chap-ready':''}${justPasted===key?' chap-pop':''}" data-chap-slot="${esc(key)}">
      <div class="chap-disc${pasted?' chap-gold':''}" title="${esc(name)}">${artwork(g)}</div>
      <b>${esc(g.name)}</b><span class="chap-status">${pasted?'Pegada':ready?'Lista para pegar':n+' / '+g.items.length+' láminas'}</span>
      ${ready&&!pasted?`<button type="button" class="chap-mini" data-chap-paste="${esc(key)}">Pegar</button>`:''}
      </article>`;
 }
 function sheet(index,num){
   const rec=award(),done=Object.keys(rec.pegadas).filter(k=>groups.has(k)&&rec.recibidas[k]).length;
   const foot='<footer class="pfoot"><span>Pág. '+num+'</span><span>'+done+'/'+groups.size+' chapitas pegadas</span></footer>';
   if(index>=count)return '<div class="page-inner appendix-page chap-page chap-colophon"><header class="phead"><span>PRESS START</span><small>Contraportada</small></header><div class="chap-colophon-art"><span aria-hidden="true">▶</span><h2>GAME OVER</h2><p>¿Continuar? Cada chapita guarda el recuerdo de una sección que completaste.</p></div>'+foot+'</div>';
   const shown=keys.slice(index*pageSize,(index+1)*pageSize);
   const rowLabel=CHAPITA_BUCKETS.filter(([,members])=>shown.some(k=>members.includes(k))).map(([name])=>name).join(' · ');
   const queue=shown.filter(k=>rec.recibidas[k]&&!rec.pegadas[k]);
   const ribbon=queue.length?'<div class="chap-tray chap-leaf-tray"><b>Por pegar</b><div class="chap-tray-scroller">'+queue.map(k=>{const g=groups.get(k);return '<button type="button" class="chap-coin" draggable="true" data-chap-paste="'+esc(k)+'" data-chap-drag="'+esc(k)+'" title="Arrastra o pega · '+esc(g.name)+'"><span class="chap-disc chap-gold">'+artwork(g)+'</span><span>'+esc(g.name)+'</span></button>'}).join('')+'</div></div>':'';
   return '<div class="page-inner appendix-page chap-page"><header class="phead"><span>Chapitas</span><small>'+esc(rowLabel)+'</small></header><div class="chap-grid">'+shown.map(k=>slot(k,rec)).join('')+'</div>'+ribbon+foot+'</div>';
 }
 function chrome(active=false){
   const c=mine(),n=keys.filter(k=>c.recibidas[k]&&!c.pegadas[k]).length;
   entry.classList.toggle('has-pending',n>0);entry.title=n?'Vitrina de chapitas · '+n+' por pegar':'Vitrina de chapitas';
   entry.setAttribute('aria-pressed',String(active));entry.removeAttribute('aria-expanded');entry.removeAttribute('aria-controls');
 }
 function paste(key){
   if(busy||!groups.has(key))return;
   const rec=award();if(!rec.recibidas[key]||rec.pegadas[key])return;
   rec.pegadas[key]=1;justPasted=key;save();renderBook();justPasted='';
   snd('stick');toast('Chapita pegada: '+groups.get(key).name);
 }
 book.addEventListener('click',e=>{
   if(busy)return;
   const b=e.target.closest('.chap-page [data-chap-paste]');if(b)paste(b.dataset.chapPaste);
 });
 book.addEventListener('dragstart',e=>{
   const d=e.target.closest('.chap-page [data-chap-drag]');if(!d||!e.dataTransfer||busy)return;
   dragging=d.dataset.chapDrag;e.dataTransfer.setData('text/plain',dragging);e.dataTransfer.effectAllowed='move';
 });
 book.addEventListener('dragover',e=>{
   const target=e.target.closest('.chap-page [data-chap-slot]');if(target&&dragging&&target.dataset.chapSlot===dragging){e.preventDefault();e.dataTransfer.dropEffect='move'}
 });
 book.addEventListener('drop',e=>{
   const target=e.target.closest('.chap-page [data-chap-slot]');if(target&&dragging&&target.dataset.chapSlot===dragging){e.preventDefault();paste(dragging)}dragging=null;
 });
 book.addEventListener('dragend',()=>{dragging=null});
 window.afterUI=function(){oldAfterUI?.apply(this,arguments);award();chrome(window.albumAppendix?.active()==='chapitas')};
 award();chrome();
 return Object.freeze({count:total,page:sheet,chrome,
   collectionStats:()=>({owned:Object.keys(award().pegadas).filter(k=>groups.has(k)&&S.chapitas.recibidas[k]).length,total:keys.length})
 });
})();
