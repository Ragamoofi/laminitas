/* Subastas: cada jugador pone hasta 3 repetidas por 10 horas y los demás ofrecen láminas.
   El vendedor acepta la oferta que quiera; si se acaba el tiempo gana la de más puntos.
   Las láminas ofrecidas quedan apartadas (S.holds) hasta que la subasta termina.
   Se conecta desde online.js, que entrega la red y la ventana de intercambios. */
window.albumSubastas=function(ctx){
const MAX=3,DURA=10*36e5,ESPERA=7*864e5;
const {NET,me}=ctx;
let all={},estado='cargando',view='lista',sel=null,pick=null,bid=new Map(),bidDe=null,confirmar='',ocupado=new Set(),aviso=false;
const ahora=()=>NET.now();
const idsDe=s=>s?String(s).split(',').filter(Boolean).map(Number):[];
const pts=l=>l.reduce((s,i)=>s+(CARDS[i]?COST[CARDS[i].rarity]:0),0);
const nuevoId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');
const ofertas=a=>Object.entries(a.bids||{}).map(([u,b])=>({u,a:b.a||'Alguien',t:+b.t||0,c:idsDe(b.c),csv:b.c})).filter(b=>b.c.length)
  .sort((x,y)=>pts(y.c)-pts(x.c)||x.t-y.t);
const abierta=a=>a.st==='o'&&ahora()<a.end&&CARDS[a.c];
const mias=()=>Object.entries(all).filter(([,a])=>a.f===me&&a.st==='o'&&CARDS[a.c]);
const resta=fin=>{const x=Math.ceil((fin-ahora())/1000);if(x<=0)return 'terminando…';const dos=n=>String(n).padStart(2,'0'),h=Math.floor(x/3600),m=Math.floor(x/60)%60;return (h?h+' h ':'')+(h||m?dos(m)+' m ':'')+dos(x%60)+' s'};
const reloj=a=>`<span class="au-reloj" data-fin="${+a.end}">⏳ ${resta(a.end)}</span>`;
const hechos=()=>S.tradeDone||(S.tradeDone={});
const redibujar=()=>ctx.redibujar();

/* ---------- láminas apartadas ---------- */
function reservas(m){for(const h of Object.values(S.holds||{}))for(const i of idsDe(h.c))m[i]=(m[i]||0)+1;return m}
function apartar(){
  const antes=S.holds||{},nuevo={};
  for(const [id,a] of Object.entries(all)){
    if(a.st!=='o')continue;
    if(a.f===me)nuevo[id]={c:String(a.c)};
    else if(a.bids?.[me]&&ahora()<a.end+ESPERA)nuevo[id]={c:a.bids[me].c,b:1};
  }
  for(const [id,h] of Object.entries(antes)){
    if(!h.b||nuevo[id])continue;
    const a=all[id];
    if(a?.st==='s'&&a.w!==me)toast('🔨 La subasta de '+(a.fa||'un jugador')+' terminó: ganó otra oferta. Tus láminas vuelven a estar libres.');
    else if(!a)toast('🔨 Una subasta en la que ofertaste fue retirada. Tus láminas vuelven a estar libres.');
  }
  if(JSON.stringify(antes)!==JSON.stringify(nuevo)){S.holds=nuevo;save();ctx.cambioInventario()}
}

/* ---------- cierre ---------- */
const mover=(salen,entran)=>{salen.forEach(i=>{if(spare(i))S.owned[i]--});entran.forEach(i=>S.owned[i]=(S.owned[i]||0)+1)};

/* El vendedor entrega primero (queda guardado) y después avisa al ganador. */
async function cerrar(id,u){
  const a=all[id],b=a&&ofertas(a).find(x=>x.u===u);
  if(!a||a.st!=='o'||!b||ocupado.has(id))return;
  if(!spare(a.c)){toast('Ya no tienes repetida esa lámina: se retiró la subasta.');return retirar(id)}
  ocupado.add(id);
  const venta={w:u,wa:b.a,wc:b.csv,c:a.c};
  mover([a.c],b.c);hechos()['A'+id]=venta;save();
  await publicarVenta(id,venta);
  ocupado.delete(id);redibujar();
}
async function publicarVenta(id,v){
  try{await account.flush();await NET.settle(id,{st:'s',w:v.w,wa:v.wa,wc:v.wc,sd:ahora()})}
  catch(e){
    /* no se pudo cerrar (la oferta cambió o no hay conexión): se devuelve todo */
    mover(idsDe(v.wc),[v.c]);delete hechos()['A'+id];save();ctx.cambioInventario();
    return toast('No pude cerrar la subasta: la oferta cambió o falló la conexión.');
  }
  if(S.holds)delete S.holds[id];save();ctx.cambioInventario();snd('reward');
  toast(`🔨 ¡Vendida! ${v.wa} se llevó ${CARDS[v.c]?.name||'tu lámina'} por ${idsDe(v.wc).length} lámina${idsDe(v.wc).length>1?'s':''}.`);
}
async function retirar(id){try{await NET.removeAuction(id);toast('Subasta retirada')}catch(e){toast('No pude retirar la subasta.')}redibujar()}

function procesar(){
  if(estado!=='lista'||account.paused||!ctx.conectado())return;
  let nuevas=0;
  for(const [id,a] of Object.entries(all)){
    const hecho=hechos()['A'+id];
    if(a.f===me){
      if(a.st==='o'){
        if(hecho){if(!ocupado.has(id)){ocupado.add(id);publicarVenta(id,hecho).finally(()=>ocupado.delete(id))}}
        else if(ahora()>=a.end){const mejor=ahora()<a.end+ESPERA&&ofertas(a)[0]; /* pasada una semana ya no se vende */
          if(mejor)cerrar(id,mejor.u);
          else if(!ocupado.has(id)){ocupado.add(id);toast(`🔨 Tu subasta de ${CARDS[a.c]?.name||'una lámina'} terminó sin ofertas.`);NET.removeAuction(id).catch(()=>{}).finally(()=>ocupado.delete(id))}}
        else for(const b of ofertas(a)){const k=id+b.u+b.t;S.auVistas=S.auVistas||{};if(!S.auVistas[k]){S.auVistas[k]=1;nuevas++;toast(`🔨 ${b.a} ofertó por tu ${CARDS[a.c]?.name}`)}}
      }else if(a.st==='s'&&ahora()-(a.sd||0)>30*864e5)NET.removeAuction(id).catch(()=>{});
    }else if(a.st==='s'&&a.w===me){
      if(!hecho){
        mover(idsDe(a.wc),[a.c]);hechos()['A'+id]=1;if(S.holds)delete S.holds[id];save();ctx.cambioInventario();snd('reward');
        toast(`🔨 ¡Ganaste la subasta! Recibiste ${CARDS[a.c]?.name||'una lámina'}.`);
      }
      if(!ocupado.has(id)){ocupado.add(id);account.flush().then(()=>NET.removeAuction(id)).catch(()=>{}).finally(()=>ocupado.delete(id))}
    }
  }
  if(nuevas)save();
  apartar();
}

/* ---------- pantallas ---------- */
const mini=(i,n)=>{const c=CARDS[i];return `<span class="au-mini ${c.rarity}" title="${esc(c.name)} · ${RAR[c.rarity].n}"><span class="th" style="${c.img?`background-image:url('${c.img}')`:''}">${c.img?'':c.emoji}</span>${n>1?`<b>×${n}</b>`:''}</span>`};
const minis=l=>{const m=new Map();l.forEach(i=>m.set(i,(m.get(i)||0)+1));return [...m].filter(([i])=>CARDS[i]).sort((a,b)=>COST[CARDS[b[0]].rarity]-COST[CARDS[a[0]].rarity]).map(([i,n])=>mini(i,n)).join('')};
const estrellas=c=>'★'.repeat(RAR[c.rarity].stars);
const portada=c=>`<span class="au-img" style="${c.img?`background-image:url('${c.img}');background-position:${c.focus||'center'}`:''}">${c.img?'':c.emoji}</span>`;
const info=c=>`<span class="au-stars">${estrellas(c)}</span><b>${esc(c.name)}</b><small>Nº ${String(c.id+1).padStart(3,'0')}</small>`;
const boton=(accion,texto,clase='',extra='')=>`<button type="button" class="${clase}" data-au="${accion}" ${extra}>${texto}</button>`;
/* acciones sin vuelta atrás: piden un segundo toque */
const seguro=(accion,clave,texto,clase,extra='')=>confirmar===clave?boton(accion,'¿Seguro? Toca otra vez','btn small au-seguro',extra):boton('pedir',texto,clase,`data-k="${clave}" ${extra}`);

function filaOferta(b,idSubasta,vendedor){
  return `<div class="au-oferta ${b.u===me?'yo':''}"><div class="au-quien"><b>${b.u===me?'Tu oferta':esc(b.a)}</b><small>${b.c.length} lámina${b.c.length>1?'s':''} · ${pts(b.c)} puntos</small></div><div class="au-minis">${minis(b.c)}</div>${vendedor?seguro('aceptar',idSubasta+':'+b.u,'Aceptar','btn small',`data-id="${idSubasta}" data-u="${b.u}"`):''}</div>`;
}
function lista(){
  const propias=mias().sort((a,b)=>a[1].end-b[1].end);
  const tienda=Object.entries(all).filter(([,a])=>a.f!==me&&abierta(a))
    .sort((a,b)=>(S.owned[a[1].c]?1:0)-(S.owned[b[1].c]?1:0)||a[1].end-b[1].end);
  return `<p class="au-regla">Pon hasta ${MAX} repetidas por 10 horas. Solo se ofrecen láminas que a quien vende le faltan. Tú eliges qué oferta aceptar; si se acaba el tiempo, gana la de más puntos (★ ${COST.common} · ★★ ${COST.rare} · ★★★ ${COST.epic} · ★★★★ ${COST.legendary}).</p>
  <h3 class="au-h">Mis subastas <small>${propias.length}/${MAX}</small></h3>
  ${propias.map(([id,a])=>{const c=CARDS[a.c],of=ofertas(a);return `<article class="au-propia ${c.rarity}">
    <div class="au-cab">${portada(c)}<div class="au-info">${info(c)}${reloj(a)}</div>${seguro('quitar','q:'+id,'Quitar','btn small ghost',`data-id="${id}"`)}</div>
    ${of.length?of.map((b,n)=>(n===0?'<small class="au-mejor">Va ganando</small>':'')+filaOferta(b,id,true)).join(''):'<p class="au-vacio">Todavía no hay ofertas.</p>'}</article>`}).join('')}
  ${propias.length<MAX?`<div class="row">${boton('nueva','＋ Poner una lámina en subasta','btn small')}</div>`:''}
  <h3 class="au-h">Tienda <small>${tienda.length}</small></h3>
  ${tienda.length?`<div class="au-tienda">${tienda.map(([id,a])=>{const c=CARDS[a.c],of=ofertas(a),yo=of.findIndex(b=>b.u===me);return `<button type="button" class="au-item ${c.rarity}" data-au="ver" data-id="${id}">
    ${S.owned[a.c]?'':'<em class="au-falta">Te falta</em>'}${portada(c)}${info(c)}<span class="au-vende">de ${esc(a.fa||'Alguien')}</span>${reloj(a)}
    <span class="au-puja">${of.length?`<strong>${of[0].u===me?'Tú':esc(of[0].a)}</strong> va con ${pts(of[0].c)} pts${of.length>1?` · ${of.length} ofertas`:''}`:'Sin ofertas'}</span>${yo>=0?`<em class="au-tuya ${yo===0?'':'baja'}">${yo===0?'Vas ganando':'Te superaron'}</em>`:''}</button>`}).join('')}</div>`:'<p class="au-vacio">Nadie tiene láminas en subasta por ahora.</p>'}`;
}
const ficha=(i,n,max,lleno)=>{const c=CARDS[i];return `<div class="cj-tile ${c.rarity} ${n?'picked':''} ${lleno?'full':''}"><button type="button" class="cj-add" data-au="mas" data-c="${i}"><span class="cj-img" style="${c.img?`background-image:url('${c.img}');background-position:${c.focus||'center'}`:''}">${c.img?'':c.emoji}</span><span class="cj-stars">${estrellas(c)}</span><span class="cj-t">${esc(c.name)}</span><small>${max} de sobra</small></button>${n?`<span class="cj-badge">${n}</span><button type="button" class="cj-less" data-au="menos" data-c="${i}" aria-label="Quitar una">−</button>`:''}</div>`};

function nueva(){
  const lib=ctx.libres(),cartas=ctx.ordenar(CARDS.filter(c=>lib[c.id]));
  if(pick!=null&&!lib[pick])pick=null;
  return `<h3 class="au-h">¿Qué lámina subastas?</h3>${ctx.barraOrden()}
  ${cartas.length?`<div class="cj-grid au-grid" data-trade-scroll="au-nueva">${cartas.map(c=>ficha(c.id,pick===c.id?1:0,lib[c.id],false).replace(/<button type="button" class="cj-less".*?<\/button>/,'')).join('')}</div>`:'<p class="au-vacio">No tienes repetidas libres para subastar.</p>'}
  <p class="tcount">${pick==null?'Toca una repetida.':`<b>${esc(CARDS[pick].name)}</b> estará en subasta 10 horas.`}</p>
  <div class="row">${boton('atras','← Subastas','btn ghost small')}${boton('subastar','🔨 Subastar',`btn small`,pick==null?'disabled':'')}</div>`;
}
/* solo se ofrece lo que al vendedor le falta, una copia de cada una (null: aún no se conoce su álbum) */
function ofrecibles(a){
  const pv=ctx.perfilDe(a.f);if(!pv?.fresh)return null;
  const lib=ctx.libres(),o={};idsDe(a.bids?.[me]?.c).forEach(i=>lib[i]=(lib[i]||0)+1);
  for(const i in lib)if(lib[i]>0&&!pv.own(+i))o[i]=1;
  return o;
}
function detalle(){
  const a=all[sel];
  if(!a||!abierta(a)){view='lista';return lista()}
  const c=CARDS[a.c],of=ofertas(a),mia=of.find(b=>b.u===me);
  if(bidDe!==sel){bidDe=sel;bid=new Map();mia?.c.forEach(i=>bid.set(i,1))}
  const lib=ofrecibles(a),vendedor=esc(a.fa||'Quien vende');
  if(lib)for(const i of [...bid.keys()])if(!lib[i])bid.delete(i);
  const elegidas=[...bid.keys()];
  const cartas=lib?ctx.ordenar(CARDS.filter(x=>lib[x.id])):[];
  const igual=mia&&[...elegidas].sort((x,y)=>x-y).join()===[...mia.c].sort((x,y)=>x-y).join();
  return `<article class="au-propia ${c.rarity}"><div class="au-cab">${portada(c)}<div class="au-info">${info(c)}<span class="au-vende">de ${esc(a.fa||'Alguien')}</span>${reloj(a)}</div></div>
    ${of.length?of.map(b=>filaOferta(b,sel,false)).join(''):'<p class="au-vacio">Sé el primero en ofertar.</p>'}</article>
  <h3 class="au-h">Tu oferta <small>${elegidas.length} lámina${elegidas.length===1?'':'s'} · ${pts(elegidas)} puntos</small></h3>${ctx.barraOrden()}
  <p class="au-regla">Solo aparecen tus repetidas que a ${vendedor} le faltan, una de cada una.</p>
  ${cartas.length?`<div class="cj-grid au-grid" data-trade-scroll="au-oferta">${cartas.map(x=>ficha(x.id,bid.has(x.id)?1:0,1,bid.has(x.id)).replace('1 de sobra</small>','le falta</small>')).join('')}</div>`:`<p class="au-vacio">${lib?`No tienes repetidas que a ${vendedor} le falten.`:`Todavía no se sabe qué le falta a ${vendedor}. Podrás ofertar cuando entre al álbum.`}</p>`}
  <div class="row">${boton('atras','← Subastas','btn ghost small')}${mia?boton('retirar-oferta','Retirar mi oferta','btn ghost small'):''}${boton('ofertar',mia?'Cambiar oferta':'Ofertar','btn small',!elegidas.length||igual?'disabled':'')}</div>`;
}
function html(){
  if(estado==='bloqueada')return '<p class="au-vacio">Las subastas todavía no están activadas en el servidor.</p>';
  if(estado==='cargando')return '<p class="au-vacio">Cargando subastas…</p>';
  return `<div class="au">${view==='nueva'?nueva():view==='ver'?detalle():lista()}</div>`;
}

/* ---------- toques ---------- */
const ir=v=>{view=v;confirmar='';pick=null;bidDe=null;redibujar();const m=ov.querySelector('.modal');if(m)m.scrollTop=0};
function click(t){
  const b=t.closest('[data-au]');if(!b||b.disabled)return false;
  const k=b.dataset.au,id=b.dataset.id;
  if(k==='pedir'){confirmar=b.dataset.k;redibujar();return true}
  if(k!=='aceptar'&&k!=='quitar')confirmar='';
  if(k==='nueva')ir('nueva');
  else if(k==='atras')ir('lista');
  else if(k==='ver'){sel=id;ir('ver')}
  else if(k==='mas'){const c=+b.dataset.c;
    if(view==='nueva')pick=pick===c?null:c;
    else{const lib=all[sel]&&ofrecibles(all[sel]);if(lib?.[c]&&!bid.has(c)){bid.set(c,1);snd('pick')}}
    redibujar()}
  else if(k==='menos'){const c=+b.dataset.c,n=bid.get(c)||0;if(n>1)bid.set(c,n-1);else bid.delete(c);redibujar()}
  else if(k==='subastar')subastar(b);
  else if(k==='ofertar')ofertar(b);
  else if(k==='retirar-oferta')retirarOferta();
  else if(k==='quitar'){confirmar='';retirar(id)}
  else if(k==='aceptar'){confirmar='';cerrar(id,b.dataset.u)}
  return true;
}
async function subastar(b){
  if(ctx.puedeOperar&&!ctx.puedeOperar())return toast('Tu cuenta todavía no puede iniciar subastas.');
  if(pick==null||!ctx.libres()[pick])return redibujar();
  if(!ctx.conectado())return toast('Sin conexión: inténtalo en un momento.');
  if(mias().length>=MAX)return toast(`Solo puedes tener ${MAX} subastas a la vez.`);
  b.disabled=true;
  const id=nuevoId(),t=ahora(),c=pick;
  S.holds={...S.holds,[id]:{c:String(c)}};save();
  try{await NET.createAuction(id,{f:me,fa:S.alias,c,t,end:t+DURA,st:'o'});toast(`🔨 ${CARDS[c].name} está en subasta.`);ctx.cambioInventario();ir('lista')}
  catch(e){delete S.holds[id];save();toast('No pude crear la subasta.');redibujar()}
}
async function ofertar(b){
  if(ctx.puedeOperar&&!ctx.puedeOperar())return toast('Tu cuenta todavía no puede ofertar.');
  if(all[sel]&&ctx.puedeCon&&!ctx.puedeCon(all[sel].f))return toast('Ese perfil no está autorizado para intercambiar.');
  const a=all[sel],lib=a&&ofrecibles(a),elegidas=[...bid.keys()].filter(i=>lib?.[i]);
  if(!a||!abierta(a)||!elegidas.length||elegidas.length!==bid.size)return redibujar();
  if(!ctx.conectado())return toast('Sin conexión: inténtalo en un momento.');
  b.disabled=true;
  const id=sel,antes=S.holds?.[id],csv=elegidas.join(',');
  S.holds={...S.holds,[id]:{c:csv,b:1}};save();
  try{await NET.bid(id,{a:S.alias,c:csv,t:ahora()});toast('🔨 Oferta enviada. Esas láminas quedan apartadas.');ctx.cambioInventario()}
  catch(e){if(antes)S.holds[id]=antes;else delete S.holds[id];save();toast('No pude enviar la oferta.')}
  redibujar();
}
async function retirarOferta(){
  const id=sel;
  try{await NET.bid(id,null);if(S.holds)delete S.holds[id];save();bid=new Map();toast('Retiraste tu oferta');ctx.cambioInventario()}
  catch(e){toast('No pude retirar la oferta.')}
  redibujar();
}

NET.onAuctions(d=>{all=d||{};estado='lista';procesar();redibujar()},e=>{estado='bloqueada';if(!aviso){aviso=true;console.warn('Subastas no disponibles',e)}redibujar()});
setInterval(()=>{procesar();redibujar()},30000);
/* cuenta regresiva: solo cambia el texto del reloj; al llegar a cero se cierra de inmediato */
setInterval(()=>{let termino=false;
  ov.querySelectorAll('.au-reloj[data-fin]').forEach(el=>{const fin=+el.dataset.fin;el.textContent='⏳ '+resta(fin);if(fin<=ahora()){el.removeAttribute('data-fin');termino=true}});
  if(termino){procesar();redibujar()}},1000);
return {html,click,reservas,procesar,
  pendientes:()=>mias().filter(([,a])=>ofertas(a).length).length,
  enTienda:()=>Object.values(all).filter(a=>a.f!==me&&abierta(a)).length,
  entrar(){view='lista';confirmar='';pick=null;bidDe=null}};
};
