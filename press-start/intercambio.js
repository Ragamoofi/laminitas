/* Repetidas, alias e intercambios entre jugadores. Todo funciona con códigos que se pegan en el chat. */
const spare=id=>Math.max(0,(S.owned[id]||0)-(window.albumGuarda?.(id)||1)); /* deja la pegada y las que usan tus mazos de MANO A MANO */
const aliasOK=a=>(a||'').trim().replace(/\s+/g,' ').slice(0,16);
const myName=()=>S.alias||'Sin alias';
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const enc=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s)};
const dec=t=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t),c=>c.charCodeAt(0))));
const bits=f=>{const a=new Uint8Array(Math.ceil(CARDS.length/8));CARDS.forEach(c=>{if(f(c))a[c.id>>3]|=1<<(c.id&7)});let s='';a.forEach(x=>s+=String.fromCharCode(x));return btoa(s)};
const unbits=t=>{const a=Uint8Array.from(atob(t),c=>c.charCodeAt(0));return id=>!!(a[id>>3]&(1<<(id&7)))};
const myList=()=>'CHILELISTA:'+enc({v:1,a:S.alias||'',p:S.pid,m:bits(c=>!S.owned[c.id]),s:CARDS.filter(c=>spare(c.id)).map(c=>[c.id,spare(c.id)])});
const chip=(c,n,extra='')=>`<label class="dupi ${extra}"><span class="th" style="${c.img?`background-image:url('${c.img}')`:''}">${c.img?'':c.emoji}</span><span class="nm">${esc(c.name)}<small>${RAR[c.rarity].n}</small></span>${n?`<b>×${n}</b>`:''}</label>`;
function copiar(txt,msgEl){(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msgEl.textContent='✔ Copiado',()=>{const t=document.createElement('textarea');t.value=txt;document.body.append(t);t.select();document.execCommand('copy');t.remove();msgEl.textContent='✔ Copiado'})}

function aliasModal(next){
  modal(`<h2>👤 Tu alias</h2><p style="font-size:13px;text-align:center">Es el nombre con el que tus amigos te verán al intercambiar láminas.</p>
  <input id="alIn" class="lsearch" maxlength="16" placeholder="Ej: Pancho" value="${esc(S.alias||'')}"><p id="alMsg" style="text-align:center;font-size:12px;min-height:16px"></p>
  <div class="row"><button class="btn" id="alOk">Guardar</button><button class="btn ghost" data-close>Cancelar</button></div>`);
  ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    if(e.target.id==='alOk'){const a=aliasOK($('#alIn').value);if(a.length<2)return $('#alMsg').textContent='Mínimo 2 letras.';
      S.alias=a;save();toast('👤 Ahora eres '+a);next?next():closeOverlay()}}}

const MAXT=3;
const tratoOK=(g,r)=>g>=1&&r>=1&&g<=MAXT&&r<=MAXT;
const regla=(g,r)=>!g&&!r?'Elige de 1 a 3 láminas de cada lado.':g>MAXT||r>MAXT?'Máximo 3 láminas por lado.':!g||!r?'Tiene que haber al menos 1 lámina de cada lado.':`✔ Das ${g} y recibes ${r}${g!==r?' (cambio disparejo: vale si ambos están de acuerdo)':''}`;
function tradeModal(view){
  // A failed connection must never fall back to offline exchange on the live game.
  if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)){toast('Intercambio necesita conectarse al álbum. Intenta de nuevo en unos segundos.');return}
  if(!S.alias)return aliasModal(()=>tradeModal(view));
  const dups=CARDS.filter(c=>spare(c.id)),tot=dups.reduce((a,c)=>a+spare(c.id),0);
  modal(`<div class="trade"><h2>🔄 Repetidas e intercambios</h2>
  <p style="text-align:center;font-size:12px;margin:0 0 8px">Eres <b>${esc(S.alias)}</b> · <a href="#" id="chA">cambiar alias</a></p>
  <div class="ttabs"><button class="btn small ${view!=='x'?'':'ghost'}" id="tbD">Mis repetidas (${tot})</button><button class="btn small ${view==='x'?'':'ghost'}" id="tbX">Intercambiar</button></div>
  <div id="tbody"></div></div>`);
  const body=$('#tbody');
  if(view!=='x'){
    body.innerHTML=(dups.length?`<div class="dupgrid">${dups.map(c=>chip(c,spare(c.id))).join('')}</div>`:'<p style="text-align:center;opacity:.7">Todavía no tienes repetidas. Cuando te salga una lámina que ya tienes, aparecerá aquí.</p>')+
      `<p style="font-size:12px;opacity:.75;text-align:center">Las repetidas sirven para canjear por sobres o para intercambiar con tus amigos.</p><div class="row"><button class="btn" id="goX">🔄 Intercambiar con un amigo</button><button class="btn ghost" data-close>Cerrar</button></div>`}
  else{
    body.innerHTML=`<p style="font-size:13px;margin:0 0 8px">1. Copia tu lista y pásasela a tu amigo (WhatsApp, Discord, lo que sea). Él te pasa la suya.<br>2. Pega aquí lo que te mande: el juego te dice qué pueden cambiarse.<br><b>Reglas:</b> de 1 a 3 láminas por lado, en cualquier combinación, si los dos están de acuerdo.</p>
    <div class="row"><button class="btn small" id="cpL">📋 Copiar mi lista</button><span id="cpM" style="font-size:12px"></span></div>
    <textarea id="inCode" class="bkbox" style="height:64px" spellcheck="false" placeholder="Pega aquí la lista, oferta o respuesta de tu amigo (CHILE…)"></textarea>
    <div class="row"><button class="btn small" id="rd">Leer</button><button class="btn ghost small" data-close>Cerrar</button></div>
    <div id="res"></div>`}
  ov.onclick=e=>{const id=e.target.id;
    if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    if(id==='chA'){e.preventDefault();return aliasModal(()=>tradeModal(view))}
    if(id==='tbD'||id==='tbX')return tradeModal(id==='tbX'?'x':'d');
    if(id==='goX')return tradeModal('x');
    if(id==='cpL')return copiar(myList(),$('#cpM'));
    if(id==='rd')return leer($('#inCode').value.trim());
  }}

function leer(t){
  const res=$('#res'),err=m=>res.innerHTML=`<p style="color:#ff9b9b;text-align:center">❌ ${m}</p>`;
  try{
    if(t.startsWith('CHILELISTA:'))return verLista(dec(t.slice(11)),res);
    if(t.startsWith('CHILETRATO:'))return verOferta(dec(t.slice(11)),res);
    if(t.startsWith('CHILEOK:'))return aplicarRespuesta(dec(t.slice(8)),res);
    err('Ese código no es de intercambio.');
  }catch(e){err(typeof e==='string'?e:'No pude leer ese código.')}}

function verLista(L,res){
  if(L.p===S.pid)throw 'Esa es tu propia lista.';
  const falta=unbits(L.m),sp=Object.fromEntries(L.s);
  const doy=CARDS.filter(c=>spare(c.id)&&falta(c.id)),recibo=CARDS.filter(c=>sp[c.id]&&!S.owned[c.id]);
  res.innerHTML=`<h3 style="margin:10px 0 4px;text-align:center">Con <b>${esc(L.a||'tu amigo')}</b></h3>
  ${(!doy.length&&!recibo.length)?'<p style="text-align:center;opacity:.8">No hay nada que cambiar por ahora: no tienen repetidas que al otro le falten.</p>':`
  <div class="tcols"><div><b>Tú le das</b><div class="dupgrid">${doy.length?doy.map(c=>chip(c,0).replace('<label class="dupi ','<label class="dupi pick ').replace('</label>',`<input type="checkbox" data-g="${c.id}"></label>`)).join(''):'<i>nada</i>'}</div></div>
  <div><b>Él/ella te da</b><div class="dupgrid">${recibo.length?recibo.map(c=>chip(c,0).replace('<label class="dupi ','<label class="dupi pick ').replace('</label>',`<input type="checkbox" data-r="${c.id}"></label>`)).join(''):'<i>nada</i>'}</div></div></div>
  <p class="tcount" id="tcnt"></p>
  <div class="row"><button class="btn" id="mkO" disabled>Crear oferta</button></div>`}<div id="oRes"></div>`;
  const sel=()=>[[...res.querySelectorAll('[data-g]:checked')].map(x=>+x.dataset.g),[...res.querySelectorAll('[data-r]:checked')].map(x=>+x.dataset.r)];
  const mk=$('#mkO');if(mk){const upd=()=>{const[g,r]=sel(),c=$('#tcnt');c.textContent=regla(g.length,r.length);c.classList.toggle('bad',!tratoOK(g.length,r.length)&&(g.length||r.length)>0);mk.disabled=!tratoOK(g.length,r.length)};res.onchange=upd;upd()}
  if(mk)mk.onclick=()=>{
    const[give,get]=sel();if(!tratoOK(give.length,get.length))return;
    const o={v:1,id:Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join(''),f:S.pid,fa:S.alias,to:L.p,give,get,t:Date.now()};
    S.out=S.out||{};S.out[o.id]={to:L.p,give,get,t:o.t};save();
    const code='CHILETRATO:'+enc(o);
    $('#oRes').innerHTML=`<p style="font-size:13px;text-align:center">Dale este código a <b>${esc(L.a||'tu amigo')}</b>. Cuando te devuelva su respuesta, pégala arriba y apreta <b>Leer</b>.</p><textarea class="bkbox" id="oCode" readonly style="height:64px">${code}</textarea><div class="row"><button class="btn small" id="oCp">📋 Copiar</button><span id="oM" style="font-size:12px"></span></div>`;
    $('#oCp').onclick=()=>copiar(code,$('#oM'))}}

function listaIds(a){return a.map(id=>CARDS[id]).filter(Boolean)}
function verOferta(o,res){
  if(o.to!==S.pid)throw 'Esta oferta es para otra persona.';
  if(Date.now()-o.t>3*864e5)throw 'La oferta venció (más de 3 días).';
  S.in=S.in||{};if(S.in[o.id])throw 'Ya respondiste esta oferta.';
  if(!tratoOK(o.give.length,o.get.length))throw 'Esa oferta no cumple las reglas (de 1 a 3 láminas por lado).';
  const pido=listaIds(o.get),ofrece=listaIds(o.give);
  const falta=pido.filter(c=>!spare(c.id));
  res.innerHTML=`<h3 style="text-align:center;margin:10px 0 4px"><b>${esc(o.fa||'Alguien')}</b> te propone un cambio</h3><p class="tcount">${regla(pido.length,ofrece.length)}</p>
  <div class="tcols"><div><b>Tú das</b><div class="dupgrid">${pido.length?pido.map(c=>chip(c,0)).join(''):'<i>nada</i>'}</div></div><div><b>Recibes</b><div class="dupgrid">${ofrece.length?ofrece.map(c=>chip(c,0)).join(''):'<i>nada</i>'}</div></div></div>
  ${falta.length?`<p style="color:#ff9b9b;text-align:center">❌ Ya no tienes repetida: ${falta.map(c=>esc(c.name)).join(', ')}.</p>`:`<div class="row"><button class="btn" id="acc">✔ Aceptar cambio</button></div>`}<div id="aRes"></div>`;
  const b=$('#acc');if(b)b.onclick=()=>{
    if(pido.some(c=>!spare(c.id)))return;
    pido.forEach(c=>S.owned[c.id]--);ofrece.forEach(c=>{S.owned[c.id]=(S.owned[c.id]||0)+1});S.in[o.id]=1;save();ui();snd('reward');
    const code='CHILEOK:'+enc({v:1,id:o.id,f:S.pid,to:o.f});
    $('#aRes').innerHTML=`<p style="text-align:center">✔ ¡Listo! Ya recibiste <b>${ofrece.length}</b> lámina${ofrece.length!==1?'s':''} (están en tu bandeja si te faltaban). Devuélvele este código a <b>${esc(o.fa||'tu amigo')}</b> para que él también reciba las suyas.</p><textarea class="bkbox" readonly style="height:64px">${code}</textarea><div class="row"><button class="btn small" id="aCp">📋 Copiar</button><span id="aM" style="font-size:12px"></span></div>`;
    b.remove();$('#aCp').onclick=()=>copiar(code,$('#aM'))}}

function aplicarRespuesta(r,res){
  if(r.to!==S.pid)throw 'Esta respuesta es para otra persona.';
  const o=(S.out||{})[r.id];if(!o)throw 'No encuentro la oferta de esta respuesta (¿es de otra partida?).';
  if(o.done)throw 'Ya aplicaste esta respuesta.';if(o.to!==r.f)throw 'La respuesta no coincide con la oferta.';if(!tratoOK(o.give.length,o.get.length))throw 'Oferta inválida.';
  const dar=listaIds(o.give),recibir=listaIds(o.get);
  dar.forEach(c=>{if(spare(c.id))S.owned[c.id]--});recibir.forEach(c=>{S.owned[c.id]=(S.owned[c.id]||0)+1});
  o.done=1;save();ui();snd('reward');
  res.innerHTML=`<p style="text-align:center">✔ ¡Intercambio completo! Diste ${dar.length} y recibiste <b>${recibir.length}</b> lámina${recibir.length!==1?'s':''}: ${recibir.map(c=>esc(c.name)).join(', ')||'ninguna'}.</p>`}

document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#trade'))tradeModal('d')});
