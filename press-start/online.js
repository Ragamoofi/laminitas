/* Intercambios en vivo: ver a los demás jugadores, proponer cambios y aceptarlos al instante.
   Usa Firebase (ver CONFIGURAR_ONLINE.md). Con ?local en la dirección usa un servidor falso entre pestañas, solo para probar. */
(function(){
/* En este computador, las partidas de prueba (?slot= o ?todas=) nunca salen al servidor real. */
const PRUEBA=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&/[?&](slot|todas)=/.test(location.search);
const cfg=window.FB_CONFIG,LOCAL=PRUEBA||/[?&]local\b/.test(location.search);
if(!cfg&&!LOCAL)return;
const MODE=LOCAL?'mock':'firebase';
let NET=null,me=null,players={},trades={},connected=false,SUB=null,ACC=null,requestBusy=false,requestFailed=false;
const ids=s=>s?String(s).split(',').filter(Boolean).map(Number):[];
const csv=a=>a.join(',');
const aliasKey=a=>a.toLowerCase().replace(/\s+/g,'').replace(/[^a-z0-9ñáéíóúü_-]/g,'');
const DAY3=7*864e5; // una propuesta espera hasta 7 días (el otro puede estar desconectado)
const hace=t=>{const m=Math.round((Date.now()-(+t||0))/6e4);if(!t||m<0)return 'hace tiempo';if(m<2)return 'hace un momento';if(m<60)return 'hace '+m+' min';const h=Math.round(m/60);if(h<24)return 'hace '+h+' h';const d=Math.round(h/24);return 'hace '+d+(d===1?' día':' días')};

/* ---------- adaptador Firebase ---------- */
async function firebaseNet(){
  const net=await account.services();
  const {D,db}=net;
  const user=await account.anonymous(net),{uid}=user;
  const token=await user.getIdTokenResult().catch(()=>null),claims=token?.claims??{};
  const google=claims.email_verified===true&&(token?.signInProvider==='google.com'||!!claims.firebase?.identities?.['google.com']);
  const identity={guest:user.isAnonymous,email:typeof claims.email==='string'?claims.email:'',google};
  /* PRESS START guarda todo bajo «ps/» para no mezclarse con el álbum de Chile (misma base de datos) */
  const R=p=>D.ref(db,p&&p.startsWith('.info')?p:'ps'+(p?'/'+p:''));
  /* La cuenta y el alias son los mismos que en Chile: los alias viven en «aliases/» (raíz), compartidos por los dos álbumes. */
  const RAIZ=p=>D.ref(db,p);
  const tl={};let onT=()=>{},cur={};
  const listenTrade=id=>{if(tl[id])return;tl[id]=D.onValue(R('trades/'+id),s=>{const v=s.val();if(v){cur[id]={id,...v,give:ids(v.give),get:ids(v.get)}}else{delete cur[id];dropMine(id)}onT({...cur})},()=>{})};
  const dropMine=id=>D.remove(R('userTrades/'+uid+'/'+id)).catch(()=>{});
  let offset=0;D.onValue(R('.info/serverTimeOffset'),s=>offset=+s.val()||0);
  return {uid,
    moderation:cb=>window.albumTradeAccess({D,db},uid,identity,cb),
    now:()=>Date.now()+offset,
    onAuctions(cb,err){D.onValue(R('auctions'),s=>cb(s.val()||{}),err)},
    createAuction:(id,a)=>D.set(R('auctions/'+id),a),
    bid:(id,b)=>D.set(R('auctions/'+id+'/bids/'+uid),b),
    settle:(id,v)=>D.update(R('auctions/'+id),v),
    removeAuction:id=>D.remove(R('auctions/'+id)),
    onConn(cb){D.onValue(R('.info/connected'),s=>cb(!!s.val()))},
    onPlayers(cb){D.onValue(R('players'),s=>cb(s.val()||{}))},
    onTrades(cb){onT=cb;D.onChildAdded(R('userTrades/'+uid),s=>listenTrade(s.key));D.onChildRemoved(R('userTrades/'+uid),s=>{if(tl[s.key]){tl[s.key]();delete tl[s.key]}delete cur[s.key];onT({...cur})})},
    async publish(p){await D.update(R('players/'+uid),p);D.onDisconnect(R('players/'+uid+'/o')).set(0)},
    async setAlias(old,nu,p){const u={},k=aliasKey(nu);u['aliases/'+k]=uid;if(old&&aliasKey(old)!==k)u['aliases/'+aliasKey(old)]=null;Object.keys(p).forEach(c=>u['ps/players/'+uid+'/'+c]=p[c]);
      /* si ya juega Chile, el alias nuevo también queda en Chile (un solo alias para los dos álbumes) */
      try{const ch=(await D.get(RAIZ('players/'+uid))).val();if(ch&&typeof ch.a==='string')u['players/'+uid+'/a']=nu}catch(e){}
      try{await D.update(RAIZ(''),u)}catch(e){throw 'taken'}},
    /* alias que la persona ya tiene en Chile (solo si de verdad es suyo) */
    async chileAlias(){try{const a=(await D.get(RAIZ('players/'+uid+'/a'))).val();if(typeof a!=='string'||aliasKey(a).length<2)return null;
      const k=aliasKey(a),due=(await D.get(RAIZ('aliases/'+k))).val();if(due===uid)return a;
      /* alias antiguo de Chile que nunca quedó registrado: se registra a su nombre (si nadie más lo tiene) */
      if(due==null){await D.update(RAIZ(''),{['aliases/'+k]:uid});return a}
      /* el registro quedó en otra cuenta suya más antigua (pasa si se creó una cuenta nueva en Chile con el mismo alias):
         Chile ya le da este alias a esta cuenta, así que PRESS START lo respeta */
      return a}catch(e){return null}},
    async send(id,t){const u={};u['trades/'+id]={f:t.f,fa:t.fa,to:t.to,ta:t.ta,give:csv(t.give),get:csv(t.get),st:'p',t:t.t};u['userTrades/'+t.f+'/'+id]=true;u['userTrades/'+t.to+'/'+id]=true;await D.update(R(''),u)},
    async status(id,st){await D.set(R('trades/'+id+'/st'),st)},
    async remove(id){const t=cur[id];const u={};u['trades/'+id]=null;u['userTrades/'+uid+'/'+id]=null;if(t)u['userTrades/'+(t.f===uid?t.to:t.f)+'/'+id]=null;await D.update(R(''),u).catch(()=>{})},
    dropMine};
}

/* ---------- adaptador falso (pestañas del mismo navegador) ---------- */
async function mockNet(){
  const uid='U'+S.pid,K='pressstart-mock-db',bc=new BroadcastChannel('pressstart-mock');
  const rd=()=>{try{return JSON.parse(localStorage.getItem(K))||{players:{},aliases:{},trades:{},ut:{}}}catch(e){return {players:{},aliases:{},trades:{},ut:{}}}};
  const wr=d=>{localStorage.setItem(K,JSON.stringify(d));bc.postMessage(1);fire()};
  let cbP=()=>{},cbT=()=>{},cbA=()=>{};
  const conv=v=>({...v,give:ids(v.give),get:ids(v.get)});
  const fire=()=>{const d=rd();cbP(d.players);cbA(d.auctions||{});const o={};Object.keys(d.ut[uid]||{}).forEach(i=>{if(d.trades[i])o[i]={id:i,...conv(d.trades[i])}});cbT(o)};
  bc.onmessage=()=>fire();
  const au=(fn)=>{const d=rd();d.auctions=d.auctions||{};fn(d.auctions);wr(d)};
  return {uid,
    now:()=>Date.now(),
    onAuctions(cb){cbA=cb;fire()},
    async createAuction(id,a){au(x=>x[id]=a)},
    async bid(id,b){au(x=>{const a=x[id];if(!a||a.st!=='o'||Date.now()>=a.end)throw 'cerrada';a.bids=a.bids||{};if(b)a.bids[uid]=b;else delete a.bids[uid]})},
    async settle(id,v){au(x=>{const a=x[id];if(!a||a.st!=='o'||a.bids?.[v.w]?.c!==v.wc)throw 'cambió';Object.assign(a,v)})},
    async removeAuction(id){au(x=>delete x[id])},
    onConn(cb){cb(true)},onPlayers(cb){cbP=cb;fire()},onTrades(cb){cbT=cb;fire()},
    async publish(p){const d=rd();d.players[uid]={...(d.players[uid]||{}),...p};wr(d)},
    async setAlias(old,nu,p){const d=rd(),k=aliasKey(nu);if(d.aliases[k]&&d.aliases[k]!==uid)throw 'taken';if(old)delete d.aliases[aliasKey(old)];d.aliases[k]=uid;d.players[uid]={...(d.players[uid]||{}),...p};wr(d)},
    async send(id,t){const d=rd();d.trades[id]={f:t.f,fa:t.fa,to:t.to,ta:t.ta,give:csv(t.give),get:csv(t.get),st:'p',t:t.t};(d.ut[t.f]=d.ut[t.f]||{})[id]=1;(d.ut[t.to]=d.ut[t.to]||{})[id]=1;wr(d)},
    async status(id,st){const d=rd();if(d.trades[id])d.trades[id].st=st;wr(d)},
    async remove(id){const d=rd();delete d.trades[id];Object.values(d.ut).forEach(u=>delete u[id]);wr(d)},
    async dropMine(id){const d=rd();if(d.ut[uid])delete d.ut[uid][id];wr(d)}};
}

/* ---------- perfil público ---------- */
const reservado=()=>{const m={};Object.values(trades).forEach(t=>{if(t.f===me&&t.st==='p')t.give.forEach(i=>m[i]=(m[i]||0)+1)});return SUB?SUB.reservas(m):m};
const libres=()=>{const r=reservado(),o={};CARDS.forEach(c=>{const n=spare(c.id)-(r[c.id]||0);if(n>0)o[c.id]=n});return o};
const perfil=()=>({a:S.alias,q:S.pid,v:CARDS.length,n:CARDS.filter(c=>S.owned[c.id]>0).length,s:stuckCount(),w:bits(c=>S.owned[c.id]>0),p:Object.entries(libres()).map(([i,n])=>i+':'+n).join(','),o:1,t:Date.now()});
let pubT=null,pubBusy=false,pubAgain=false,syncError=false;
function publicar(immediate=false){
  if(!NET||!connected||!S.alias||!S.aliasOK||account.paused)return;
  if(pubBusy){pubAgain=true;return}
  if(pubT!==null){if(!immediate)return;clearTimeout(pubT)}
  pubT=setTimeout(async()=>{
    pubT=null;pubBusy=true;
    try{await account.flush();await NET.publish(perfil());if(syncError){syncError=false;renderTrade()}}
    catch(e){if(!syncError){syncError=true;console.warn('No se pudo publicar la colección para intercambios.',e);renderTrade()}}
    finally{pubBusy=false;if(pubAgain){pubAgain=false;publicar()}}
  },immediate?0:300);
}
const datos=p=>{
  let own=()=>false, fresh=false, sp={};
  const on=!!p.o&&Math.abs(Date.now()-(+p.t||0))<150000;
  if(p.v===CARDS.length&&typeof p.w==='string'){
    try{
      const decoded=atob(p.w);
      if(decoded.length===Math.ceil(CARDS.length/8)){
        own=i=>!!(decoded.charCodeAt(i>>3)&(1<<(i&7)));
        fresh=CARDS.reduce((n,c)=>n+(own(c.id)?1:0),0)===p.n;
      }
    }catch(e){}
  }
  if(fresh)for(const pair of String(p.p||'').split(',')){
    const m=/^(\d{1,4}):(\d{1,8})$/.exec(pair);
    if(m&&+m[1]<CARDS.length&&+m[2]>0&&own(+m[1]))sp[+m[1]]=+m[2];
  }
  return {a:p.a,n:p.n||0,s:p.s||0,own,sp,on,fresh,seen:+p.t||0};
};
const canTrade=()=>!ACC||ACC.allowed();
const peerAllowed=u=>!ACC||ACC.peerAllowed(u);
function refreshAccess(){
  const btn=$('#trade'),n=ACC?.admin?Object.values(ACC.inbox).filter(r=>r.status==='pending').length:0;
  if(ACC?.admin){
    let manage=$('#tradeAccessAdmin');
    if(!manage){
      const anchor=$('#cuentaBtn')||$('#trade');
      if(anchor){manage=document.createElement('button');manage.type='button';manage.id='tradeAccessAdmin';manage.className='btn small';
        manage.addEventListener('click',()=>openTradeAdmin());anchor.insertAdjacentElement('afterend',manage)}
    }
    if(manage){manage.hidden=false;manage.textContent=n?'Solicitudes ('+n+')':'Solicitudes';manage.title='Solicitudes de intercambio y subastas'}
  } else if($('#tradeAccessAdmin'))$('#tradeAccessAdmin').hidden=true;
  if(btn){
    const label=n?'Intercambio · '+n+' '+(n===1?'solicitud':'solicitudes'):'Intercambio';
    btn.title=label;btn.setAttribute('aria-label',label);
    let badge=btn.querySelector('.tradeAccessBadge');
    if(n&&!badge){badge=document.createElement('b');badge.className='tradeAccessBadge';btn.append(badge)}
    if(badge){badge.textContent=n;badge.hidden=!n}
  }
  if(ov.querySelector('.trade.live')){
    if(V.view!=='requests'&&ACC?.ready&&!ACC.error&&!ACC.needGoogle()&&!S.aliasOK)return aliasModalOnline(()=>tradeModalOnline(V.view,V.u));
    renderTrade();
  }
  if(ACC?.ready&&!canTrade()&&ov.querySelector('.trade.live'))void requestTrading();
}
async function requestTrading(force=false){
  if(!ACC?.ready||ACC.error||!ACC.enabled||ACC.needGoogle()||ACC.request||canTrade()||requestBusy||!S.aliasOK||(!force&&requestFailed))return;
  requestBusy=true;requestFailed=false;
  try{await NET.publish(perfil());await ACC.ask(S.alias)}
  catch(e){requestFailed=true}
  finally{requestBusy=false;renderTrade()}
}
const nombre=u=>(players[u]&&players[u].a)||'Alguien';
const coin=u=>{const P=players[u]&&datos(players[u]);if(!P?.fresh)return {doy:[],recibo:[]};const lib=libres();return {doy:CARDS.filter(c=>lib[c.id]&&!P.own(c.id)),recibo:CARDS.filter(c=>P.sp[c.id]&&!S.owned[c.id])}};

/* ---------- botón de subastas a la vista ---------- */
function pintarBoton(){
  const b=$('#subBtn');if(!b||!SUB)return;
  const n=SUB.pendientes(),t=SUB.enTienda();
  const html='🔨 Subastas'+(n?`<b class="ofertas" title="Tienes ofertas">${n}</b>`:t?`<b title="Láminas en la tienda">${t}</b>`:'');
  if(b.innerHTML!==html)b.innerHTML=html;
  b.hidden=false;
}

/* ---------- alias ---------- */
let chileProbado=0;
function aliasModalOnline(next){
  /* antes de pedir un alias nuevo, se vuelve a buscar el de Chile (la cuenta es la misma): la búsqueda del arranque pudo fallar */
  if(!S.aliasOK&&NET&&NET.chileAlias&&chileProbado<3){chileProbado++;
    return NET.chileAlias().then(a=>{if(a&&!S.aliasOK){S.alias=a;S.aliasOK=1;save();publicar(true);toast('👤 Usas tu alias de Chile: '+a);return next()}aliasModalOnline(next)})}
  modal(`<h2>👤 Tu alias</h2><p style="font-size:13px;text-align:center">Es tu nombre en el álbum: los demás te ven y te piden cambios con él. Tiene que ser único.</p>
  <input id="alIn" class="lsearch" maxlength="16" placeholder="Ej: Pancho" value="${esc(S.alias||'')}"><p id="alMsg" style="text-align:center;font-size:12px;min-height:16px"></p>
  <div class="row"><button class="btn" id="alOk">Guardar</button><button class="btn ghost" data-close>Cancelar</button></div>`);
  ov.onclick=async e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    if(e.target.id!=='alOk')return;const a=aliasOK($('#alIn').value);if(a.length<2||aliasKey(a).length<2)return $('#alMsg').textContent='Mínimo 2 letras o números.';
    $('#alMsg').textContent='Guardando…';
    try{const old=S.alias;S.alias=a;await NET.setAlias(old,a,{...perfil(),a});S.aliasOK=1;save();toast('👤 Ahora eres '+a);publicar();next?next():closeOverlay()}
    catch(x){S.alias=S.aliasOK?S.alias:'';$('#alMsg').textContent=x==='taken'?'Ese alias ya lo usa otra persona. Prueba con otro.':'No pude guardarlo. Revisa tu conexión.'}}}

/* ---------- ventana de intercambios ---------- */
const V={view:'list',u:null,g:new Set(),r:new Set(),ord:'album'};
const ORDENES=[['album','Álbum'],['mas','Más raras'],['menos','Más comunes']];
const ordenar=l=>V.ord==='album'?l:[...l].sort((a,b)=>(RAR[b.rarity].stars-RAR[a.rarity].stars)*(V.ord==='mas'?1:-1)||a.id-b.id);
const barraOrden=()=>`<div class="tsort" role="group" aria-label="Ordenar láminas"><span>Ordenar:</span>${ORDENES.map(([k,n])=>`<button type="button" data-ord="${k}" class="${V.ord===k?'on':''}" aria-pressed="${V.ord===k}">${n}</button>`).join('')}</div>`;
const dot=on=>`<i class="dot ${on?'on':''}"></i>`;
function openTradeAdmin(){
  if(!ACC?.admin)return;
  V.view='requests';V.u=null;
  modal('<div class="trade live"><h2>Solicitudes de intercambio</h2><div id="tlive"></div></div>');
  ov.onclick=ovClick;ov.onchange=ovChange;renderTrade();
}
function tradeModalOnline(view,u){
  if((!ACC||ACC.ready&&!ACC.error&&!ACC.needGoogle())&&(!S.alias||!S.aliasOK))return aliasModalOnline(()=>tradeModalOnline(view,u));
  V.view=view||'list';V.u=u||null;if(V.view==='list'){V.g.clear();V.r.clear()}
  modal(`<div class="trade live"><h2>🔄 Intercambios</h2><div id="tlive"></div></div>`);
  ov.onclick=ovClick;ov.onchange=ovChange;renderTrade();void requestTrading(true)}
// A heartbeat can publish the same visible lists many times. Do not replace
// their DOM in that case; on a genuine change keep each list's viewport.
const tradePaints=new WeakMap();
function paintTrade(box,key,html){
  const prev=tradePaints.get(box);
  if(prev?.key===key&&prev.html===html)return;
  const stay=prev?.key===key;
  const positions=new Map();
  let modalTop=0,overlayTop=0,focus=null;
  const shell=box.closest('.modal');
  if(stay){
    box.querySelectorAll('[data-trade-scroll]').forEach(el=>positions.set(el.dataset.tradeScroll,el.scrollTop));
    modalTop=shell?.scrollTop||0;
    overlayTop=ov.scrollTop;
    const active=document.activeElement;
    if(box.contains(active)&&active.matches('input[data-g],input[data-r]')){
      const side=active.hasAttribute('data-g')?'g':'r';
      focus=[side,active.dataset[side]];
    }
  }
  box.innerHTML=html;
  tradePaints.set(box,{key,html});
  if(stay){
    if(focus&&/^\d+$/.test(focus[1]))box.querySelector(`input[data-${focus[0]}="${focus[1]}"]`)?.focus({preventScroll:true});
    box.querySelectorAll('[data-trade-scroll]').forEach(el=>{
      if(positions.has(el.dataset.tradeScroll))el.scrollTop=positions.get(el.dataset.tradeScroll);
    });
    if(shell)shell.scrollTop=modalTop;
    ov.scrollTop=overlayTop;
  }
}
const adminTab=()=>ACC?.admin?'<button type="button" data-tab="requests" aria-label="Solicitudes de intercambio" class="'+(V.view==='requests'?'on':'')+'">Solicitudes</button>':'';
const accessClose='<div class="row"><button type="button" class="btn ghost" data-close>Cerrar</button></div>';
function accessAdmin(){
  const pending=Object.entries(ACC.inbox).filter(([u,r])=>u!==me&&r.status==='pending').sort((a,b)=>a[1].requestedAt-b[1].requestedAt);
  const approved=Object.entries({...ACC.legacy,...ACC.approved}).filter(([u,ok])=>u!==me&&ok&&players[u]?.a);
  const denied=Object.entries(ACC.inbox).filter(([u,r])=>u!==me&&r.status==='denied');
  const action=(u,a,yes,no,email)=>`<li><div><b>${esc(a)}</b>${email?`<small>${esc(email)}</small>`:''}</div><div>${yes?`<button type="button" class="btn small" data-approval="yes" data-member="${esc(u)}">Autorizar</button>`:''}${no?` <button type="button" class="btn small ghost" data-approval="no" data-member="${esc(u)}">${no}</button>`:''}</div></li>`;
  const rows=list=>list.join('')||'<li>No hay solicitudes pendientes.</li>';
  return `<section class="tradeaccess">
    <h3>Solicitudes de intercambio</h3>
    <p>${ACC.enabled?'La aprobación está activa para Cambios y Subastas.':'Al activar por primera vez se mantendrá el acceso de los perfiles actuales. Los nuevos usarán Google y te enviarán una solicitud.'}</p>
    <ul data-trade-scroll="access">${rows(pending.map(([u,r])=>action(u,players[u]?.a||r.alias,true,'Rechazar',r.email)))}</ul>
    ${approved.length?`<details data-panel="approved"><summary>Autorizados (${approved.length})</summary><ul data-trade-scroll="approved">${approved.map(([u])=>action(u,players[u].a,false,'Quitar acceso')).join('')}</ul></details>`:''}
    ${denied.length?`<details data-panel="denied"><summary>Rechazados (${denied.length})</summary><ul data-trade-scroll="denied">${denied.map(([u,r])=>action(u,players[u]?.a||r.alias,true,false,r.email)).join('')}</ul></details>`:''}
    <div class="row"><button type="button" class="btn ${ACC.enabled?'ghost':''}" data-approval="${ACC.enabled?'off':'on'}">${ACC.enabled?'Pausar aprobación':'Activar aprobación'}</button></div>
    <p class="tcount">No borra cuentas, láminas ni avance. Los tratos que ya existen pueden terminarse.</p>
  </section>`;
}
const pestanas=()=>{const au=String(V.view).startsWith('au'),n=SUB?SUB.pendientes():0;return `<div class="au-tabs" role="tablist"><button type="button" data-tab="list" class="${au?'':'on'}">🔄 Cambios</button><button type="button" data-tab="au" class="${au?'on':''}">🔨 Subastas${n?`<b>${n}</b>`:''}</button>${adminTab()}</div>`};
function renderTrade(){const box=$('#tlive');if(!box||!ov.querySelector('.trade.live'))return;
  const key=JSON.stringify([V.view,V.u]);
  const paint=html=>paintTrade(box,key,html);
  const keepOpen=[...box.querySelectorAll('details[open][data-panel]')].map(x=>x.dataset.panel);
  const shown=k=>keepOpen.includes(k)?' open':'';
  if(V.view==='requests'&&ACC?.admin){paint(pestanas()+accessAdmin()+accessClose);for(const k of keepOpen){const d=box.querySelector(`details[data-panel="${k}"]`);if(d)d.open=true}return}
  if(ACC?.needGoogle()){
    const move=V.view==='au'?'Subastas':'Intercambio';
    paint(`<section class="tradeaccess"><h3>Acceso a ${move}</h3><p>Crea tu cuenta o inicia sesión con Google.</p><div class="row"><button type="button" class="btn" data-approval="google">Continuar con Google</button></div></section>`+accessClose);return;
  }
  if(!canTrade()){
    const status=!ACC?.ready?'Comprobando acceso…':ACC.error?'No se pudo comprobar tu acceso':ACC.request?.status==='denied'?'Solicitud no aprobada':'Pendiente de confirmación';
    const reason=ACC?.error?'Reintenta cuando se recupere la conexión.':ACC?.request?.status==='denied'?'Puedes seguir jugando y guardando tu álbum.':requestFailed?'No pude enviar tu solicitud. Intenta de nuevo.':'Puedes seguir jugando y guardando tu álbum mientras se confirma tu acceso.';
    paint(`<section class="tradeaccess" aria-live="polite"><h3>${status}</h3><p>${reason}</p>${requestFailed?'<button type="button" class="btn" data-approval="retry">Reintentar</button>':''}</section>`+accessClose);return;
  }
  const mine=libres(),myCards=ordenar(CARDS.filter(c=>mine[c.id]));
  const mineNote=`<details class="tdet" data-panel="mine"${shown('mine')}><summary>Mis repetidas disponibles (${myCards.length} tipos)</summary><div class="dupgrid mini" data-trade-scroll="mine">${myCards.map(x=>chip(x,mine[x.id])).join('')||'<i>No tienes repetidas libres por ahora.</i>'}</div>${window.albumCandado?.aviso()||''}</details>`;
  const head=`<p style="text-align:center;font-size:12px;margin:0 0 8px">${dot(connected)} Eres <b>${esc(S.alias)}</b> · <a href="#" id="chA">cambiar alias</a></p>${syncError?'<p class="tcount bad" role="status">No se pudo actualizar tu colección en vivo. Tu colección local está intacta.</p>':''}`;
  if(V.view==='au'){paint(head+pestanas()+(SUB?SUB.html():'<p class="au-vacio">Conectando…</p>')+`<div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`);return}
  if(V.view==='list'){
    const rows=Object.keys(players).filter(u=>u!==me&&players[u].a&&peerAllowed(u)).map(u=>({u,P:datos(players[u]),c:coin(u)})).sort((a,b)=>(b.P.on-a.P.on)||((b.c.doy.length&&b.c.recibo.length?1:0)-(a.c.doy.length&&a.c.recibo.length?1:0))||b.P.n-a.P.n);
    paint(head+pestanas()+barraOrden()+mineNote+(rows.length?`<div class="plist" data-trade-scroll="players">${rows.map(({u,P,c})=>`<div class="prow" data-u="${u}">${dot(P.on)}<b>${esc(P.a)}</b><small>${P.fresh?P.n+' láminas':'Sin inventario actualizado'}${P.on?'':' · visto '+hace(P.seen)}</small><span class="mt">${c.recibo.length?`<em>${c.recibo.length} te sirven</em>`:''}${c.doy.length?`<em class="g">${c.doy.length} le sirven</em>`:''}</span></div>`).join('')}</div>`:'<p style="text-align:center;opacity:.75">Aún no hay otros jugadores. Cuando tus amigos entren con su alias, aparecerán aquí.</p>')+
      `<div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`);return}
  const P=players[V.u]&&peerAllowed(V.u)&&datos(players[V.u]);if(!P){V.view='list';return renderTrade()}
  const c=coin(V.u);
  // Drop selections that vanished when inventory refreshed.
  V.g=new Set([...V.g].filter(id=>c.doy.some(k=>k.id===id)));
  V.r=new Set([...V.r].filter(id=>c.recibo.some(k=>k.id===id)));
  const pend=Object.values(trades).find(t=>t.f===me&&t.to===V.u&&t.st==='p');
  const pick=(l,k)=>l.length?ordenar(l).map(x=>chip(x,0).replace('<label class="dupi ','<label class="dupi pick ').replace('</label>',`<input type="checkbox" data-${k}="${x.id}" ${V[k].has(x.id)?'checked':''}></label>`)).join(''):'<i>nada por ahora</i>';
  const own=P.fresh?ordenar(CARDS.filter(x=>P.own(x.id))):[];
  paint(head+`<div class="prow head">${dot(P.on)}<b>${esc(P.a)}</b><small>${P.fresh?P.n+' láminas únicas · '+P.s+' pegadas':'Sin inventario actualizado'}${P.on?'':' · visto '+hace(P.seen)}</small></div>`+
    (P.fresh&&!P.on&&!pend?`<p class="tcount" role="status">📴 ${esc(P.a)} está desconectado. Ves sus repetidas de la última vez que entró (${hace(P.seen)}). Si le propones un cambio, lo verá y podrá aceptarlo o rechazarlo cuando abra el álbum (vence en 7 días).</p>`:'')+
    (pend?`<p class="tcount">⏳ Esperando que <b>${esc(P.a)}</b> responda…${P.on?'':' Está desconectado: lo verá cuando entre.'}</p><div class="row"><button class="btn ghost" id="canc" data-t="${pend.id}">Cancelar propuesta</button></div>`:
    !P.fresh?`<p class="tcount" role="status">${esc(P.a)} todavía no tiene su inventario publicado (o es de una versión antigua del álbum). Cuando entre al álbum podrás ver sus repetidas.</p>`:
    `${barraOrden()}<div class="tcols"><div><b>Tú le das</b><div class="dupgrid" data-trade-scroll="give">${pick(c.doy,'g')}</div></div><div><b>Te da ${esc(P.a)}</b><div class="dupgrid" data-trade-scroll="get">${pick(c.recibo,'r')}</div></div></div>
    <p class="tcount" id="tcnt"></p><div class="row"><button class="btn" id="prop" disabled>Proponer cambio</button></div>`)+
    (P.fresh?`<details class="tdet" data-panel="peer"${shown('peer')}><summary>Ver las láminas de ${esc(P.a)} (${own.length})</summary><div class="dupgrid mini" data-trade-scroll="peer">${own.map(x=>`<div class="mi ${S.owned[x.id]?'':'falta'}" title="${esc(x.name)}"><span class="th" style="${x.img?`background-image:url('${x.img}')`:''}">${x.img?'':x.emoji}</span><small>${esc(x.name)}</small></div>`).join('')||'<i>Todavía ninguna</i>'}</div><p style="font-size:11px;opacity:.7">Las que tú no tienes aparecen resaltadas.</p></details>`:'')+
    `<div class="row"><button class="btn ghost" id="back">← Jugadores</button><button class="btn ghost" data-close>Cerrar</button></div>`);
  updCount()}
function updCount(){const c=$('#tcnt');if(!c)return;const g=V.g.size,r=V.r.size;c.textContent=regla(g,r);c.classList.toggle('bad',!tratoOK(g,r)&&(g||r)>0);const b=$('#prop');if(b)b.disabled=!tratoOK(g,r)}
function ovChange(e){const t=e.target;if(t.dataset.g!=null){t.checked?V.g.add(+t.dataset.g):V.g.delete(+t.dataset.g);updCount()}if(t.dataset.r!=null){t.checked?V.r.add(+t.dataset.r):V.r.delete(+t.dataset.r);updCount()}}
async function ovClick(e){const t=e.target;
  if(t===ov||t.closest('[data-close]'))return closeOverlay();
  const cmd=t.closest('[data-approval]');
  if(cmd){
    const action=cmd.dataset.approval,u=cmd.dataset.member;
    if(action==='retry')return requestTrading(true);
    if(action==='google')return account.tradeGoogle(V.view);
    if(!ACC?.admin)return;
    if(action==='on'&&!confirm(ACC.migrated?'Las cuentas nuevas necesitarán tu aprobación. ¿Reactivar?':'Los perfiles actuales mantienen su acceso. Los nuevos usarán Google y necesitarán tu aprobación. ¿Activar?'))return;
    if(action==='off'&&!confirm('Mientras esté en pausa, cualquier cuenta con alias podrá volver a intercambiar. ¿Pausar?'))return;
    if(action==='no'&&(ACC.approved[u]||ACC.legacy[u])&&!confirm('¿Quitar acceso a '+nombre(u)+'? Su álbum se mantiene.'))return;
    cmd.disabled=true;
    try{if(action==='on'||action==='off')await ACC.enable(action==='on');else await ACC.decide(u,action==='yes')}
    catch(e){toast('No pude guardar la decisión. Revisa la conexión.')}
    finally{cmd.disabled=false;renderTrade()}
    return;
  }
  if(!canTrade())return;
  const tab=t.closest('[data-tab]');if(tab){V.view=tab.dataset.tab;if(V.view==='au')SUB?.entrar();return renderTrade()}
  if(V.view==='au'&&SUB?.click(t))return;
  if(t.id==='chA'){e.preventDefault();return aliasModalOnline(()=>tradeModalOnline(V.view,V.u))}
  const row=t.closest('.prow[data-u]');if(row){V.view='p';V.u=row.dataset.u;V.g.clear();V.r.clear();return renderTrade()}
  if(t.dataset.ord){V.ord=t.dataset.ord;renderTrade();ov.querySelectorAll('[data-trade-scroll]').forEach(el=>el.scrollTop=0);return}
  if(t.id==='back'){V.view='list';return renderTrade()}
  if(t.id==='canc'){await NET.status(t.dataset.t,'c').catch(()=>{});await NET.remove(t.dataset.t);toast('Propuesta cancelada');return renderTrade()}
  if(t.id==='prop'){const g=[...V.g],r=[...V.r];if(!tratoOK(g.length,r.length))return;
    const live=coin(V.u);
    if(!connected||syncError||g.some(id=>!live.doy.some(c=>c.id===id))||r.some(id=>!live.recibo.some(c=>c.id===id))){
      renderTrade();return toast('El inventario cambió o no está actualizado. Revisa la propuesta.');
    }
    if(Object.values(trades).filter(x=>x.f===me&&x.st==='p').length>=5)return toast('Ya tienes 5 propuestas esperando.');
    const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');
    t.disabled=true;try{await NET.send(id,{f:me,fa:S.alias,to:V.u,ta:nombre(V.u),give:g,get:r,t:Date.now()});V.g.clear();V.r.clear();toast('📨 Propuesta enviada a '+nombre(V.u)+((players[V.u]&&!datos(players[V.u]).on)?' (la verá cuando se conecte)':''));publicar()}catch(x){toast('No pude enviar la propuesta.')}}}

/* ---------- avisos en vivo ---------- */
function alertBox(){let a=$('#tAlert');if(!a){a=document.createElement('div');a.id='tAlert';document.body.append(a);a.onclick=alertClick}return a}
const thumbs=l=>l.map(i=>CARDS[i]).filter(Boolean).map(c=>`<span class="al-c" title="${esc(c.name)}"><span class="th" style="${c.img?`background-image:url('${c.img}')`:''}">${c.img?'':c.emoji}</span><span class="al-n"><span>${esc(c.name)}</span><small style="color:${RAR[c.rarity].c[RAR[c.rarity].c.length-1]}">${RAR[c.rarity].n}</small></span></span>`).join('');
function renderAlerts(){const a=alertBox(),inc=Object.values(trades).filter(t=>t.to===me&&t.st==='p'&&Date.now()-t.t<DAY3).sort((x,y)=>x.t-y.t);
  const available=libres();
  a.innerHTML=inc.map(t=>{const miss=t.get.filter(i=>!available[i]);return `<div class="al" data-t="${t.id}"><b>🔄 ${esc(t.fa||nombre(t.f))} quiere cambiar</b><div class="al-r"><small>Tú das</small>${thumbs(t.get)}</div><div class="al-r"><small>Recibes</small>${thumbs(t.give)}</div><small class="tcount">${regla(t.get.length,t.give.length)}</small>
    ${miss.length?`<small class="tcount bad">No está disponible como repetida: ${miss.map(i=>esc(CARDS[i]?.name||'Nº '+(i+1))).join(', ')}</small><div class="row"><button class="btn small ghost" data-act="no">Rechazar</button></div>`:`<div class="row"><button class="btn small" data-act="ok">Aceptar</button><button class="btn small ghost" data-act="no">Rechazar</button></div>`}</div>`}).join('');
  const bt=$('#trade');if(bt)bt.textContent='🔄 Intercambios'+(inc.length?` (${inc.length})`:'')}
async function alertClick(e){if(account.paused)return;const b=e.target.closest('[data-act]');if(!b)return;const el=b.closest('.al'),id=el.dataset.t,t=trades[id];if(!t)return;
  b.disabled=true;
  const acknowledged=!!S.tradeDone?.[id];
  if(acknowledged){
    try{await account.flush();await NET.status(id,'a');ui()}
    catch(x){toast('El intercambio sigue pendiente de confirmación.');b.disabled=false}
    return
  }
  if(b.dataset.act==='no'){try{await NET.status(id,'r');toast('Rechazaste el cambio')}catch(x){toast('No pude responder.');b.disabled=false}return}
  const available=libres();
  if(!tratoOK(t.get.length,t.give.length)||t.get.some(i=>!available[i])){
    renderAlerts();return toast('Una de esas repetidas ya no está disponible.');
  }
  S.tradeDone=S.tradeDone||{};
  /* Guarda la entrega antes de confirmar el intercambio al otro jugador. */
  const ant={};[...t.get,...t.give].forEach(i=>ant[i]=S.owned[i]);
  t.get.forEach(i=>S.owned[i]--);t.give.forEach(i=>S.owned[i]=(S.owned[i]||0)+1);S.tradeDone[id]=1;save();
  try{await account.flush()}
  catch(x){ui();toast('Revisa la conexión antes de completar el intercambio.');b.disabled=false;return}
  try{await NET.status(id,'a');ui();snd('reward');toast('✔ ¡Cambio hecho con '+(t.fa||'tu amigo')+'!');publicar()}
  catch(x){
    if(account.active){ui();toast('El intercambio está pendiente de confirmación.');return}
    Object.keys(ant).forEach(i=>{if(ant[i]==null)delete S.owned[i];else S.owned[i]=ant[i]});delete S.tradeDone[id];save();ui();toast('No pude cerrar el cambio. Inténtalo de nuevo.');b.disabled=false}}

/* ---------- reacción a cambios ---------- */
let avisado=false;
function procesar(){
  if(account.paused)return;
  if(!avisado){const n=Object.values(trades).filter(t=>t.to===me&&t.st==='p'&&Date.now()-t.t<DAY3).length;if(n){avisado=true;toast('🔄 Tienes '+n+' propuesta'+(n>1?'s':'')+' de cambio esperándote')}}
  S.tradeDone=S.tradeDone||{};let cambio=false;
  for(const t of Object.values(trades)){
    const mia=t.f===me,para=t.to===me;
    if(mia&&t.st==='p'&&Date.now()-t.t>DAY3){NET.status(t.id,'c').then(()=>NET.remove(t.id));continue}
    if(mia&&t.st==='a'&&!S.tradeDone[t.id]){
      S.tradeDone[t.id]=1;/* ya prometidas al enviar la propuesta: se entregan aunque después las protejas o las uses en un mazo */t.give.forEach(i=>{if((S.owned[i]||0)>1)S.owned[i]--});t.get.forEach(i=>S.owned[i]=(S.owned[i]||0)+1);save();cambio=true;
      toast(`✔ ¡${nombre(t.to)} aceptó! Recibiste ${t.get.length} lámina${t.get.length>1?'s':''}`);snd('reward')}
    if(mia&&t.st==='a')account.flush().then(()=>NET.remove(t.id)).catch(()=>{});
    else if(mia&&t.st==='r'){toast(`${nombre(t.to)} rechazó el cambio`);NET.remove(t.id)}
    else if(para&&t.st==='p'&&S.tradeDone[t.id])account.flush().then(()=>NET.status(t.id,'a')).catch(()=>{});
    else if(para&&(t.st==='c'||t.st==='r'))NET.dropMine(t.id);
  }
  if(cambio){ui();publicar()}
  renderAlerts();if(ov.querySelector('.trade.live'))renderTrade()}

/* ---------- arranque ---------- */
async function arrancar(){
  try{NET=MODE==='firebase'?await firebaseNet():await mockNet()}catch(e){console.warn('Intercambios en vivo no disponibles',e);return}
  me=NET.uid;
  /* quien ya tiene alias en Chile entra a PRESS START con ese mismo alias, sin elegir otro */
  if(!S.aliasOK&&NET.chileAlias){const a=await NET.chileAlias();if(a&&!S.aliasOK){S.alias=a;S.aliasOK=1;save()}}
  if(NET.moderation)ACC=NET.moderation(refreshAccess);
  NET.onConn(c=>{connected=c;if(c){if(!S.aliasOK&&NET.chileAlias)NET.chileAlias().then(a=>{if(a&&!S.aliasOK){S.alias=a;S.aliasOK=1;save();publicar(true)}});procesar();SUB?.procesar();publicar(true)}if(ov.querySelector('.trade.live'))renderTrade()});
  NET.onPlayers(p=>{players=p||{};if(ov.querySelector('.trade.live'))renderTrade()});
  NET.onTrades(t=>{trades=t;procesar()});
  /* reemplaza la versión por códigos */
  window.tradeModal=tradeModalOnline;window.aliasModal=aliasModalOnline;
  window.albumTradeReservations=reservado;
  if(window.albumSubastas&&NET.onAuctions)SUB=window.albumSubastas({NET,me,libres,ordenar,barraOrden,conectado:()=>connected,perfilDe:u=>players[u]&&datos(players[u]),
    redibujar:()=>{pintarBoton();if(ov.querySelector('.trade.live'))renderTrade()},cambioInventario:()=>{ui();publicar()},puedeOperar:canTrade,puedeCon:peerAllowed});
  pintarBoton();
  $('#subBtn')?.addEventListener('click',()=>{SUB.entrar();tradeModalOnline('au')});
  const _ui=ui;ui=function(){_ui.apply(this,arguments);publicar()};
  // Publish freshness and inventory together, never a timestamp over stale cards.
  setInterval(()=>publicar(true),35000);
  addEventListener('online',()=>publicar(true));
  publicar();renderAlerts();
  try{
    const after=sessionStorage.getItem('pressstart-volver-intercambio');
    if(after){sessionStorage.removeItem('pressstart-volver-intercambio');tradeModalOnline(after==='au'?'au':'list')}
  }catch(e){}
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#trade');if(b&&NET){e.stopImmediatePropagation();tradeModalOnline('list')}},true);
if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>setTimeout(arrancar,300));else setTimeout(arrancar,300);
})();
