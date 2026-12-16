'use strict';
/* PRESS START · Laminitas — juego de colección (HTML/CSS/JS puro) */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0');
const KEY='pressstart-v1'+(new URLSearchParams(location.search).get('slot')||''), INTERVAL=60*60*1000, RECYCLE=15, DAILY=1, MAXFREE=5, PER_PAGE=6, PACK=6;

/* ================= DATOS ================= */
const ALL_SECTIONS=[...SECTIONS,...(typeof EXPANSION_SECTIONS==="undefined"?[]:EXPANSION_SECTIONS),...(typeof ATLAS_SECTIONS==="undefined"?[]:ATLAS_SECTIONS),...(typeof HISTORY_SECTIONS==="undefined"?[]:HISTORY_SECTIONS),...(typeof HUMOR_DULCES_SECTIONS==="undefined"?[]:HUMOR_DULCES_SECTIONS)];
const GROUPS=ALL_SECTIONS.map(s=>({name:s.n,sub:s.sub,icon:s.icon,hue:s.hue,special:!!s.special}));
const RAR={common:{n:'Común',stars:1,c:['#c9a27a']},rare:{n:'Rara · Plata',stars:2,c:['#dfe8f5','#9fb4d0']},
  epic:{n:'Épica · Dorada',stars:3,c:['#ffd54a','#fff1a8','#e0a41c']},legendary:{n:'Legendaria · Holo',stars:4,c:['#ff2d95','#ffe03a','#2dff9a','#2db8ff','#a02dff']}};
const CARDS=[],PAGES=[];
/* Plantillas de página (como un álbum real): [col,fila,anchoCols,altoFilas,tipo]
   tipo: jl/jr = lámina doble (se pegan juntas y forman un panorama) · big = lámina grande · land = horizontal */
const LAYOUTS={
 pano1:{cls:'',slots:[[1,1,1,1,'jl'],[2,1,1,1,'jr'],[3,1],[1,2]]},
 pano1fill:{cls:'',slots:[[1,1,1,1,'jl'],[2,1,1,1,'jr'],[3,1],[1,2],[2,2],[3,2]]},
 g4c:{cls:'culture-balanced',slots:[[2,1,2],[4,1,2],[2,2,2],[4,2,2]]},
 g5c:{cls:'culture-balanced',slots:[[1,1,2],[3,1,2],[5,1,2],[2,2,2],[4,2,2]]},
 paleo6:{cls:'quadp paleo-mix',slots:[[1,1,1,1,'q0'],[2,1,1,1,'q1'],[1,2,1,1,'q2'],[2,2,1,1,'q3'],[1,3,1,1,'land'],[2,3,1,1,'land']]},
 g6:{cls:'',slots:[[1,1],[2,1],[3,1],[1,2],[2,2],[3,2]]},
 culturePanBottom:{cls:'',slots:[[1,1],[2,1],[3,1],[1,2,1,1,'jl'],[2,2,1,1,'jr'],[3,2]]},
 culturePanRight:{cls:'',slots:[[1,1],[2,1,1,1,'jl'],[3,1,1,1,'jr'],[1,2],[2,2,1,1,'jl'],[3,2,1,1,'jr']]},
 pano2:{cls:'',slots:[[1,1,1,1,'jl'],[2,1,1,1,'jr'],[3,1],[1,2],[2,2,1,1,'jl'],[3,2,1,1,'jr']]},
 mundoDeporte:{cls:'',slots:[[1,1,1,2,'big'],[2,1,1,1,'jl'],[3,1,1,1,'jr'],[2,2],[3,2]]},
 mundoDupla:{cls:'mundo-dupla',slots:[[1,1,1,1,'big'],[1,2,1,1,'land'],[2,2,1,1,'land'],[2,1,1,1,'big']]},
 big2:{cls:'',slots:[[1,1,2,2,'big'],[3,1],[3,2]]},
 big2r:{cls:'',slots:[[1,1],[1,2],[2,1,2,2,'big']]},
 quad:{cls:'quadp',slots:[[1,1,1,1,'q0'],[2,1,1,1,'q1'],[1,2,1,1,'q2'],[2,2,1,1,'q3'],[3,1],[3,2]]},
 quadr:{cls:'quadp',slots:[[1,1],[1,2],[2,1,1,1,'q0'],[3,1,1,1,'q1'],[2,2,1,1,'q2'],[3,2,1,1,'q3']]},
 land6:{cls:'land6',slots:[[1,1,1,1,'land'],[2,1,1,1,'land'],[1,2,1,1,'land'],[2,2,1,1,'land'],[1,3,1,1,'land'],[2,3,1,1,'land']]},
};
const SEQ=['g6','pano2','big2','quad','land6','g6','pano2','big2r','quadr','land6'];
/* Biografías: bios1/2/3.js → {sección: {nombre: texto}} */
const BIOS=(typeof BIOS_1!=='undefined'?[...BIOS_1,...BIOS_2,...BIOS_3]:[]).map(t=>Object.fromEntries(t.trim().split('\n').map(l=>{l=l.replace(/\r$/,'');const i=l.indexOf('|');return [l.slice(0,i),l.slice(i+1)]})));
ALL_SECTIONS.forEach((sec,g)=>{const rows=sec.expansion?sec.items.map(x=>[x.name,x.emoji,x.blurb,x.img]):sec.items.trim().split(/\r?\n/).map(l=>l.split('|')),n=rows.length;const first=PAGES.length;
  rows.forEach((r,i)=>{let rarity='common';
    if(sec.special)rarity=i<n/2?'epic':'legendary';
    else if(i===n-1)rarity='legendary';else if(i===n-2||(n>=24&&i===n-9))rarity='epic';else if(i%4===3)rarity='rare';
    const extra=sec.expansion?sec.items[i]:null;
    const updated=['Pelar el cable','Hacerse el leso','Cuerda'].includes(r[0]);
    const myth=sec.n==='Mitos y Leyendas'&&typeof MYTH_ART!=='undefined'?MYTH_ART[r[0]]:null;
    const img=(myth?.img||r[3]||'').trim();
    CARDS.push({id:CARDS.length,g,name:r[0],emoji:r[1],desc:r[2],img:img&&updated?img+'?v=20261203gestos3':img,
      ...(['portrait','context','producto','logo'].includes(extra?.fit)?{fit:extra.fit}:(extra?.fit==='contain'||r[4]==='contain')?{fit:'contain'}:{}),bio:extra?.bio||(BIOS[g]||{})[r[0]]||r[2],rarity:extra?.rarity||rarity,
      ...(r[5]&&r[6]?{credit:r[5],source:r[6]}:{}),
      ...(myth?{mythArt:true,source:myth.source,credit:myth.credit,caption:myth.caption,focus:myth.focus,fit:myth.fit}:{}),
      ...(extra?{source:extra.source,caption:extra.caption||'',remote:extra.remote||'',crest:!!extra.crest,...(extra.focus&&/^\d{1,3}% \d{1,3}%$/.test(extra.focus)?{focus:extra.focus}:{}),...(sec.atlas?{atlas:true,credit:extra.credit||"",fallback:extra.fallback||""}:{}),pageTitle:extra.pageTitle||''}:{})})});
  const cs=CARDS.filter(c=>c.g===g);let i=0,k=g*3,plannedPage=0;
  while(i<cs.length){const rem=cs.length-i;const planned=sec.pagePlan?.[plannedPage++];let lay=sec.expansion?'g6':sec.special?(PAGES.length%2?'big2r':'big2'):SEQ[k++%SEQ.length];
    if(rem<LAYOUTS[lay].slots.length)lay=rem===3?'big2':'g6';
    let take=Math.min(LAYOUTS[lay].slots.length,rem);if(!sec.special&&[1,2].includes(rem-take)){lay='g6';take=rem<=6?rem:rem-3}if(planned){lay=planned.layout;take=planned.count;if(!LAYOUTS[lay]||take<1||take>rem||take>LAYOUTS[lay].slots.length)throw new Error('Página del atlas inválida: '+sec.n)}const chunk=cs.slice(i,i+take);
    chunk.forEach((c,j)=>{const f=LAYOUTS[lay].slots[j][4]||'';c.page=PAGES.length;c.slot=j;c.layout=lay;c.kind=f==='big'?'big':f==='land'?'land':'';
      if(f==='jl'||f==='jr')c.pano=f==='jl'?0:1;if(f.length==2&&f[0]==='q'){c.qd=+f[1];if(c.rarity==='common')c.rarity='rare'}if(c.kind==='big'&&c.rarity==='common')c.rarity='rare'});
    PAGES.push({g,cards:chunk,layout:lay,pageTitle:planned?.title||chunk[0]?.pageTitle||''});i+=take}
  GROUPS[g].first=first});
/* las laminas partidas (1/2, 2/2 y 1/4..4/4) comparten nombre, foto y texto con su primera mitad */
CARDS.forEach(c=>{if(c.pano!=null||c.qd!=null)c.base=c.name});
CARDS.forEach(c=>{const i=c.pano!=null?c.pano:c.qd;if(i==null)return;const h=CARDS[c.id-i],n=c.pano!=null?2:4;c.name=h.base+' '+(i+1)+'/'+n;if(c!==h){c.emoji=h.emoji;c.desc=h.desc;c.bio=h.bio;c.img=h.img;if(h.source&&!h.atlas){c.source=h.source;c.credit=h.credit}if(h.mythArt){c.mythArt=true;c.source=h.source;c.credit=h.credit;c.caption=h.caption;c.focus=h.focus;c.fit=h.fit}}else{c.bio=h.bio}});

/* Cambios de imagen verificados. Un puzle mantiene un solo original para todas sus piezas. */
if(typeof IMAGE_AUDIT!=='undefined'){
  for(const c of CARDS){
    const head=CARDS[c.id-(c.pano??c.qd??0)], fix=IMAGE_AUDIT[head.id+1];
    if(!fix||fix.name!==head.name)continue;
    const {name,...art}=fix;
    Object.assign(c,{fallback:'',fit:'',focus:''},art);
  }
}

/* The exact catalog image stays the same; source links are attribution, never the delivery path. */
if(typeof ALBUM_LOCAL_ART!=='undefined'){
  for(const c of CARDS){
    const art=ALBUM_LOCAL_ART[c.id+1];
    if(!art||art.name!==c.name||art.original!==(c.img||c.remote))continue;
    Object.assign(c,{img:art.path,remote:'',fallback:'',credit:art.credit,source:art.source});
  }
}

// Each puzzle shares its first piece's rarity, while pieces remain separate collectibles.
for(const c of CARDS){
  const part=c.pano??c.qd;
  if(part>0)c.rarity=CARDS[c.id-part].rarity;
}
/* PRESS START: láminas puzle. Las páginas de 5 láminas suman una pieza 2/2 (se llena el hueco) y
   una de cada dos páginas de 3 láminas se vuelve un puzle de 4 piezas. Las piezas nuevas van al final del catálogo. */
{const RK={legendary:4,epic:3,rare:2,common:1};
 const pick=cs=>cs.filter(c=>c.img&&!c.fit&&!c.archivePending).sort((a,b)=>(RK[b.rarity]-RK[a.rarity])||(a.id-b.id))[0]||cs.filter(c=>c.img)[0];
 const piezas=(a,n)=>{const old=a.name,ids=[a.id];const out=[];
   for(let k=1;k<n;k++){ids.push(CARDS.length);const b={...a,id:CARDS.length,name:old+' '+(k+1)+'/'+n,saveName:old+' pieza '+(k+1),puzzleAnchor:a.id};
     if(n===2)b.pano=1;else b.qd=k;CARDS.push(b);out.push(b)}
   Object.assign(a,{name:old+' 1/'+n,base:old,saveName:a.saveName||old,puzzleAnchor:a.id,puzzleIds:ids},n===2?{pano:0}:{qd:0});
   out.forEach(b=>b.puzzleIds=ids);if(n===4&&a.rarity==='common'){a.rarity='rare'}out.forEach(b=>b.rarity=a.rarity);return out};
 let tres=0;
 PAGES.forEach(p=>{const cs=p.cards;
   if(p.layout==='g6'&&cs.length===5){const a=pick(cs);if(!a)return;const [b]=piezas(a,2),rest=cs.filter(c=>c!==a);
     p.layout='culturePanBottom';p.cards=[rest[0],rest[1],rest[2],a,b,rest[3]]}
   else if(p.layout==='big2'&&cs.length===3&&(tres++%2===0)){const a=pick(cs);if(!a)return;const bs=piezas(a,4),rest=cs.filter(c=>c!==a);
     p.layout='quad';p.cards=[a,...bs,...rest]}
   else return;
   p.cards.forEach((c,slot)=>{const f=LAYOUTS[p.layout].slots[slot][4]||'';Object.assign(c,{slot,layout:p.layout,page:PAGES.indexOf(p),kind:f==='big'?'big':f==='land'?'land':''})})});
}
const puzzleAnchorId=c=>c.puzzleAnchor??(c.id-(c.pano??c.qd??0));
const puzzleHead=c=>CARDS[puzzleAnchorId(c)];
const puzzleParts=(c,count)=>c.puzzleIds||Array.from({length:count},(_,i)=>puzzleAnchorId(c)+i);
const PAGE_CLOSING_NOTES={};
const TOTAL=CARDS.length, NPAGES=PAGES.length;
const pageCards=p=>PAGES[p].cards, pageOf=id=>CARDS[id].page;
/* ================= ESTADO ================= */
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const ayer=()=>{const d=new Date();d.setDate(d.getDate()-1);return ymd(d)};
/* Misiones diarias: cada día toca una fácil, una media y una difícil (distintas según la fecha).
   tier 0 = fácil · 1 = media · 2 = difícil. «src» es el evento que la hace avanzar (por defecto, su propia clave). */
const MISSION_POOL={
 flip:{i:'📖',t:'Pasa 8 páginas del álbum',goal:8,tier:0},
 view:{i:'🔍',t:'Mira 5 láminas en grande',goal:5,tier:0},
 visit:{i:'🧭',t:'Visita 3 secciones distintas',goal:3,tier:0},
 stick:{i:'📌',t:'Pega 5 láminas en el álbum',goal:5,tier:1},
 open:{i:'🎁',t:'Abre 3 sobres',goal:3,tier:1},
 quiz:{i:'🧠',t:'Acierta las 5 preguntas del quiz del día',goal:1,tier:2},
 perfect:{i:'🎯',t:'Pega 3 láminas perfectas',goal:3,tier:2},
 rare:{i:'💎',t:'Pega 2 láminas raras o mejores',goal:2,tier:2},
 page:{i:'✨',t:'Completa 1 página del álbum',goal:1,tier:2},
 stick10:{i:'🧩',t:'Pega 10 láminas en el álbum',goal:10,tier:2,src:'stick'},
 open6:{i:'📦',t:'Abre 6 sobres',goal:6,tier:2,src:'open'}
};
let MISSIONS=[];
/* Identificadores estables: cada lámina se guarda por su clave "seccion/nombre", no por su posición.
   Así puedes agregar, mover o reordenar láminas en cards.js sin romper partidas guardadas. */
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
GROUPS.forEach(g=>g.key=g.saveKey||slug(g.name));
/* la clave de guardado usa el nombre ORIGINAL (c.base en laminas partidas): cambiar el nombre visible nunca debe borrar cartas guardadas */
CARDS.forEach(c=>c.key=GROUPS[c.g].key+'/'+slug(c.saveName||(c.atlas?c.name:c.base||c.name)));
/* Rarezas elegidas a mano (revisión del 16-12-2026). Va después de armar los puzles para no cambiar qué lámina es la cabeza de cada uno. */
const PS_RAREZAS={"consolas/atari-2600":"legendary","consolas/game-boy":"legendary","consolas/nintendo-gamecube":"epic","consolas/xbox-360":"legendary","los-mas-vendidos/red-dead-redemption-2":"legendary","companias/microsoft-xbox":"epic","companias/rockstar-games":"legendary","creadores/hideo-kojima":"legendary","creadores/gabe-newell":"legendary","clasicos-de-todas-las-epocas/metroid":"epic","clasicos-de-todas-las-epocas/castlevania":"epic","clasicos-de-todas-las-epocas/contra":"epic","clasicos-de-todas-las-epocas/quake":"epic","clasicos-de-todas-las-epocas/world-of-warcraft":"legendary","clasicos-de-todas-las-epocas/shadow-of-the-colossus":"epic","clasicos-de-todas-las-epocas/god-of-war":"legendary","clasicos-de-todas-las-epocas/portal":"epic","clasicos-de-todas-las-epocas/league-of-legends":"legendary","clasicos-de-todas-las-epocas/fortnite":"legendary","clasicos-de-todas-las-epocas/celeste":"epic","clasicos-de-todas-las-epocas/hades":"epic","mandos-y-perifericos/guitarra-de-guitar-hero":"legendary","clasicos-de-16-bits/ecco-the-dolphin":"epic","clasicos-de-32-y-64-bits/crash-bandicoot":"legendary","clasicos-de-32-y-64-bits/grim-fandango":"rare","clasicos-de-32-y-64-bits/crazy-taxi":"epic","juegos-de-los-2000/grand-theft-auto-iv":"legendary","juegos-de-los-2000/grand-theft-auto-iv-pieza-2":"legendary","juegos-de-los-2010/super-meat-boy":"rare","juegos-de-los-2010/diablo-iii":"epic","juegos-de-los-2010/the-walking-dead":"epic","juegos-de-los-2020/valheim":"epic","juegos-de-los-2020/balatro":"epic","juegos-de-los-2020/kingdom-come-deliverance-ii":"legendary","juegos-de-los-2020/split-fiction":"epic","juegos-de-los-2020/hollow-knight-silksong":"legendary","juegos-de-los-2020/hollow-knight-silksong-pieza-2":"legendary","juegos-de-los-2020/hollow-knight-silksong-pieza-3":"legendary","juegos-de-los-2020/hollow-knight-silksong-pieza-4":"legendary","los-mas-vendidos/the-elder-scrolls-v-skyrim":"legendary","los-mas-vendidos/the-witcher-3-wild-hunt":"legendary","los-mas-vendidos/pokemon-rojo-y-azul":"legendary","los-mas-vendidos/the-legend-of-zelda-breath-of-the-wild":"legendary","personajes/sonic":"legendary","personajes/link":"legendary","personajes/master-chief":"legendary","clasicos-de-todas-las-epocas/street-fighter-ii":"legendary","clasicos-de-todas-las-epocas/doom":"legendary","clasicos-de-todas-las-epocas/super-mario-64":"legendary","clasicos-de-todas-las-epocas/final-fantasy-vii":"legendary","clasicos-de-todas-las-epocas/half-life":"legendary","clasicos-de-todas-las-epocas/dark-souls":"legendary","clasicos-de-todas-las-epocas/the-last-of-us":"legendary","streamers-y-youtubers/ibai-llanos":"epic","streamers-y-youtubers/rubius":"legendary","streamers-y-youtubers/xqc":"legendary","streamers-y-youtubers/jacksepticeye":"epic","streamers-y-youtubers/willyrex":"epic"};
CARDS.forEach(c=>{const r=PS_RAREZAS[c.key];if(r)c.rarity=r});
const BYKEY=Object.fromEntries(CARDS.map(c=>[c.key,c]));
/* guardados hechos con la version que usaba el nombre visible (ej. 'quillay-1-2') tambien se reconocen */
const BYVIS=Object.fromEntries(CARDS.map(c=>[GROUPS[c.g].key+'/'+slug(c.name),c]));
const newPid=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(const b of crypto.getRandomValues(new Uint8Array(6)))s+=a[b%a.length];return s};
const MAX_PEELS=2;
const fresh=()=>({v:2,pid:newPid(),gifts:{},owned:{},stuck:{},peels:{},packs:5,gold:0,godpacks:0,tick:Date.now(),lastDaily:'',streak:0,opened:0,pages:{},groups:{},sound:true,backup:0,
  m:{day:'',stick:0,open:0,flip:0,claimed:{},bonus:false}});
/* d guardado (v1: ids numéricos · v2: claves) → estado en memoria (ids numéricos) */
function inflate(d){if(!d||typeof d!=='object'||Array.isArray(d))return null;const v2=d.v===2,o={},s={},pg={},gr={};
  const cid=k=>v2?(BYKEY[k]||BYVIS[k]||{}).id:(CARDS[+k]||{}).id;
  const lo={},ls={};for(const k in d.owned||{}){const i=cid(k);if(i!=null&&d.owned[k]>0)o[i]=Math.max(o[i]||0,d.owned[k]);else if(i==null&&v2)lo[k]=d.owned[k]}
  for(const k in d.stuck||{}){const i=cid(k);if(i!=null)s[i]=d.stuck[k];else if(v2)ls[k]=d.stuck[k]}
  for(const k in d.pages||{}){const p=v2?PAGES.findIndex(x=>x.cards[0].key===k):+k;if(p>=0&&PAGES[p])pg[p]=1}
  for(const k in d.groups||{}){const g=v2?GROUPS.findIndex(x=>x.key===k):+k;if(g>=0&&GROUPS[g])gr[g]=1}
  const peels={};for(const [key,used] of Object.entries(d.peels||{})){
    if(!key.includes('/')||!Number.isInteger(used)||used<1)continue;
    const resolved=cid(key),canonical=resolved==null?key:CARDS[resolved].key;
    peels[canonical]=Math.max(peels[canonical]||0,Math.min(used,MAX_PEELS))}
  const tradeDone=d.tradeDone||(d.done&&typeof d.done==='object'?d.done:{});
  const f=fresh();return {...f,...d,v:2,tradeDone,done:d.done===1?1:0,godpacks:Number.isSafeInteger(d.godpacks)&&d.godpacks>0?d.godpacks:0,owned:o,stuck:s,peels,lost:{o:lo,s:ls},pages:pg,groups:gr,m:{...f.m,...(d.m||{})}}}
function deflate(){const o={},s={},pg={},gr={};
  for(const i in S.owned)o[CARDS[i].key]=S.owned[i];for(const i in S.stuck)s[CARDS[i].key]=S.stuck[i];
  for(const p in S.pages)pg[PAGES[p].cards[0].key]=1;for(const g in S.groups)gr[GROUPS[g].key]=1;
  const L=S.lost||{};return {...S,v:2,owned:{...(L.o||{}),...o},stuck:{...(L.s||{}),...s},pages:pg,groups:gr}}
const account=window.albumAccount;
let S=(()=>{try{return inflate(JSON.parse(account.active?window.albumCloudSave:localStorage.getItem(KEY)))}catch(e){return null}})()||fresh();
/* Resumen de avance para la portada Laminitas: se escribe siempre en este equipo, también si la partida está en la nube.
   Las partidas de prueba (?slot=) no lo tocan. */
function progresoLaminitas(){try{if(new URLSearchParams(location.search).get('slot'))return;const r=JSON.parse(localStorage.getItem('laminitas-progreso')||'{}');
  r['ps']={p:stuckCount(),t:TOTAL,u:Date.now()};localStorage.setItem('laminitas-progreso',JSON.stringify(r))}catch(e){}}
const save=()=>{
  const data=JSON.stringify(deflate());
  progresoLaminitas();
  if(account.active)return account.save(data);
  try{localStorage.setItem(KEY,data)}catch(e){}
};
if(!S.gifts)S.gifts={};
if(!window.albumCloudSave)save();
/* exportar / importar partida */
const exportCode=()=>{
  const bytes=new TextEncoder().encode(JSON.stringify(deflate()));
  return 'CHILE2:'+btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
};
function importCode(txt){try{txt=txt.trim();const prefix=txt.slice(0,7);if(!['CHILE1:','CHILE2:'].includes(prefix))return null;
  const binary=atob(txt.slice(7));const d=JSON.parse(prefix==='CHILE1:'?binary:new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0))));if(d.v!==2||!d.owned||!d.stuck)throw 0;return inflate(d)}catch(e){return null}}
const stuckCount=()=>Object.keys(S.stuck).length;
setTimeout(progresoLaminitas,1500);
const pending=()=>CARDS.filter(c=>S.owned[c.id]>0&&!S.stuck[c.id]);
const dupCount=()=>CARDS.reduce((a,c)=>a+Math.max(0,(S.owned[c.id]||0)-1),0);
const semilla=str=>{let h=2166136261;for(const ch of str){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function elegirMisiones(dia){
  let x=semilla(dia)||1;const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296};
  return [0,1,2].map(t=>{const ks=Object.keys(MISSION_POOL).filter(k=>MISSION_POOL[k].tier===t);return ks[Math.floor(rnd()*ks.length)]})}
function checkDay(){const d=today();
  if(S.m.day===d&&!S.m.ids){ // partida de antes del cambio: ese día conserva sus tres misiones de siempre
    const o=S.m;S.m={day:d,ids:['stick','open','flip'],c:{stick:o.stick||0,open:o.open||0,flip:o.flip||0},claimed:o.claimed||{},bonus:!!o.bonus,seen:[]}}
  else if(S.m.day!==d)S.m={day:d,ids:elegirMisiones(d),c:{},claimed:{},bonus:false,seen:[]};
  if(!S.m.c)S.m.c={};if(!S.m.seen)S.m.seen=[];
  MISSIONS=S.m.ids.map(k=>({k,...MISSION_POOL[k],v:S.m.c[k]||0}))}
function progress(k,n=1){checkDay();let lista=false;
  for(const [key,d] of Object.entries(MISSION_POOL)){if((d.src||key)!==k)continue;
    const antes=S.m.c[key]||0;if(antes>=d.goal)continue;
    S.m.c[key]=Math.min(d.goal,antes+n);if(S.m.c[key]>=d.goal&&S.m.ids.includes(key))lista=true}
  if(lista)toast('📜 ¡Misión lista! Reclámala en Misiones.');save();ui()}
function noteVisit(g){if(g==null)return;checkDay();if(!S.m.seen.includes(g)){S.m.seen.push(g);progress('visit')}}
function accrue(){if(account.paused)return;const now=Date.now();
  if(S.packs>=MAXFREE){S.tick=now;return}
  const n=Math.floor((now-S.tick)/INTERVAL);
  if(n>0){const add=Math.min(n,MAXFREE-S.packs);S.packs+=add;S.tick=S.packs>=MAXFREE?now:S.tick+n*INTERVAL;toast(`🎁 ¡Llegó${add>1?'ron '+add+' sobres':' un sobre'}!`);save();ui()}}

/* ================= AUDIO ================= */
let AC;
function snd(t){if(!S.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const T=AC.currentTime;
  const tone=(f,d,ty='sine',v=.12,at=0,fe)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,T+at);if(fe)o.frequency.exponentialRampToValueAtTime(fe,T+at+d);g.gain.setValueAtTime(v,T+at);g.gain.exponentialRampToValueAtTime(.001,T+at+d);o.connect(g).connect(AC.destination);o.start(T+at);o.stop(T+at+d+.02)};
  const noise=(d,v=.2,f=2000,at=0)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=AC.createBufferSource();s.buffer=b;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;const g=AC.createGain();g.gain.value=v;s.connect(fl).connect(g).connect(AC.destination);s.start(T+at)};
  ({page:()=>noise(.35,.25,1200),tear:()=>{noise(.5,.4,3500);tone(200,.3,'sawtooth',.05,0,60)},flip:()=>{noise(.15,.2,2500)},
    stick:()=>{tone(180,.15,'triangle',.25,0,60);noise(.08,.3,800)},pick:()=>tone(660,.08,'triangle',.08),
    rare:()=>[523,659,784].forEach((f,i)=>tone(f,.4,'triangle',.12,i*.09)),
    epic:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.6,'triangle',.14,i*.1)),
    legend:()=>{[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,.9,'sine',.15,i*.11));tone(130,1.4,'sawtooth',.05,0,260)},
    reward:()=>[784,988,1175].forEach((f,i)=>tone(f,.3,'square',.06,i*.08)),bad:()=>tone(140,.2,'square',.07)})[t]?.();}catch(e){}}

/* ================= UTILIDADES UI ================= */
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;$('#toasts').append(t);setTimeout(()=>t.remove(),3300)}
// Visual treatment only: do not change rarity or collection identity.
const usesFullArt=c=>c.rarity==='legendary'||c.fullArt===true;
// These tall originals need a crop near the face instead of the torso.
/* Acercamiento (background-size) para láminas cuyo sujeto queda descentrado en la foto */
const PHOTO_ZOOM={};
const PHOTO_FOCUS={'la-radio-chilena/el-chacotero-sentimental':'88% 50%','organizacion-social-durante-la-dictadura/exilio-chileno':'50% 8%','fiestas-y-tradiciones/rodeo':'50% 22%','barrio-y-juegos/trompo':'44% 50%','musica-y-folclore/cumbia-chilena':'50% 48%','mitos-y-leyendas/nahuelito':'62% 50%','mitos-y-leyendas/millalobo':'45% 15%','mitos-y-leyendas/huallepen':'42% 25%','mitos-y-leyendas/cherufe':'44% 8%','mitos-y-leyendas/cuchivilu':'50% 42%','mitos-y-leyendas/la-calchona':'50% 30%','mitos-y-leyendas/chonchon':'50% 45%','mitos-y-leyendas/la-viuda':'50% 28%','fiestas-y-tradiciones/cueca':'50% 50%','dulces-y-bebidas/te-con-pan-la-once':'48% 50%','dulces-y-bebidas/frutillas-con-crema':'55% 60%','dulces-y-bebidas/semola-con-leche':'52% 52%','dulces-y-bebidas/helado-de-lucuma':'50% 38%','dulces-y-bebidas/cabello-de-angel':'56% 54%','dulces-y-bebidas/berlin':'52% 50%','dulces-y-bebidas/mote-con-huesillo':'96% 50%','cocina-chilena/pan-amasado':'50% 45%','mar-y-bichos/salmon':'50% 50%','mar-y-bichos/merluza-austral':'56% 50%','personajes-virales-de-chile/el-chuna':'48% 30%','personajes-virales-de-chile/loco-rene':'50% 38%','mamiferos-de-chile/lobo-marino':'86% 52%','historia-de-chile/lautaro':'50% 7%','historia-de-chile/caupolican':'50% 0%','historia-de-chile/galvarino':'50% 4%'};
function cardHTML(c,cls='',xs=''){const nf=c.name.length>20?5.2:c.name.length>15?6.4:c.name.length>11?7.6:9.4;const k=(c.kind==='land'?' land':'')+(c.pano===0?' pano pl':c.pano===1?' pano pr':'')+(c.qd!=null?' quad q'+c.qd:'');
  const head=puzzleHead(c),joined=head!==c||c.pano===0||c.qd===0;
  const fullArt=joined||usesFullArt(c);
  const artPath=head.img||(joined&&head.atlas?head.remote:'');
  const artURI=artPath?(head.mythArt&&artPath.startsWith('https://')?new URL(artPath).href.replace(/['"()]/g,ch=>'%'+ch.charCodeAt(0).toString(16)):head.atlas?encodeURI(artPath).replace(/['"()]/g,ch=>'%'+ch.charCodeAt(0).toString(16)):encodeURI(artPath)):'';
  const iu=artURI?`background-image:url(${artURI})`:'';
  const focal=!joined?(PHOTO_FOCUS[head.key]||(head.id===634?'42% 30%':head.focus||'')):'';
  const contain=!joined&&head.fit==='contain';
  const context=!joined&&head.fit==='context';
  const portrait=!joined&&(head.fit==='portrait'||[309,319,513].includes(head.id+1)), portraitSrc=(portrait||context)&&(head.img||head.remote);
  const portraitImage=portraitSrc?new URL(portraitSrc,location.href).href.replace(/[\x22'()<>]/g,x=>'%'+x.charCodeAt(0).toString(16)):'';
  const portraitAttr=portraitImage.replace(/&/g,'&amp;');
  const portraitPosition=/^\d{1,3}% \d{1,3}%$/.test(head.focus||'')?head.focus:'50% 0%';
  const framed=portraitImage&&context?`<div class="cart hasimg art-reference art-context"><img class="context-back" aria-hidden="true" draggable="false" loading="lazy" src="${portraitAttr}" alt=""><img class="context-front" draggable="false" loading="lazy" src="${portraitAttr}" alt=""></div>`:portraitImage?`<div class="cart hasimg art-reference art-portrait"><img draggable="false" decoding="async" loading="lazy" referrerpolicy="no-referrer" src="${portraitAttr}" style="object-position:${portraitPosition}" alt=""></div>`:'';
  const mythJoin=joined&&head.mythArt?(head.fit==='contain'?';background-size:contain;background-repeat:no-repeat;background-position:center;background-color:#22202a':head.focus?`;background-position:${head.focus}`:''):'';
  const art=head.archivePending?'<div class="cart archive-pending"><span>Sin imagen de archivo</span></div>':joined?`<div class="cart${artPath?' hasimg':''}"><div class="wide ${c.pano!=null?'wp':'wq'} w${c.pano!=null?c.pano:c.qd}" style="${iu}${mythJoin}${head.puzzleAnchor!=null?';background-position:center center':''}${PHOTO_FOCUS[head.key]?';background-position:'+PHOTO_FOCUS[head.key]:''}">${artPath?'':`<span class="emoji">${head.emoji}</span>`}</div></div>`
    :framed|| (head.img&&(head.fit==='producto'||head.fit==='logo')?`<div class="cart hasimg ${head.fit}" style="${iu},${head.fit==='logo'?`radial-gradient(circle at 50% 40%,#fffdf6,hsl(${GROUPS[head.g]?.hue??220} 30% 84%))`:`radial-gradient(circle at 50% 38%,hsl(${GROUPS[head.g]?.hue??220} 55% 36%),hsl(${GROUPS[head.g]?.hue??220} 60% 9%) 78%)`}"></div>`:head.img?`<div class="cart hasimg" style="${iu}${focal?`;background-position:${focal}`:''}${PHOTO_ZOOM[head.key]?';background-size:'+PHOTO_ZOOM[head.key]:''}${contain?';background-size:contain;background-repeat:no-repeat;background-position:center':''}"></div>`:head.remote?`<div class="cart art-reference"><span class="emoji">${head.emoji}</span><img draggable="false" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${new URL(head.remote).href.replace(/"/g,'%22')}" alt=""${contain?' style="object-fit:contain"':focal?` style="object-position:${focal}"`:''}${head.fallback?` data-atlas-fallback="${new URL(head.fallback).href.replace(/"/g,'%22')}"`: ''}></div>`:head.source?`<div class="cart art-archive"><span class="emoji">${head.emoji}</span><small>${isDirectVideo(head.source)?'VIDEO':'REGISTRO'}</small></div>`:`<div class="cart"><span class="emoji">${c.emoji}</span></div>`);
  const tag=c.pano!=null?`<span class="ptag">${c.pano+1}/2</span>`:c.qd!=null?`<span class="ptag">${c.qd+1}/4</span>`:'';return `<div class="card r-${c.rarity} ${cls}${k}${fullArt?' full-art':''}${c.crest?' club-card':''}" style="--h:${GROUPS[c.g].hue};${xs}"><div class="cface front"><div class="cframe"><div class="ctop"><span>Nº ${String(c.id+1).padStart(3,'0')}</span><span class="cstars">${tag}${'★'.repeat(RAR[c.rarity].stars)}</span></div>${art}<div class="cname" style="font-size:${nf}cqw">${c.name}</div><div class="cgroup">${GROUPS[c.g].name}</div><div class="cdesc">${c.desc}</div></div><div class="foil"></div><div class="glare"></div></div><div class="cface back"><span>▶</span></div></div>`}
// A second verified photo of the same subject is available for some previews.
document.addEventListener('error',e=>{
  const img=e.target, fallback=img?.dataset?.atlasFallback;
  if(fallback){delete img.dataset.atlasFallback;img.src=fallback}
  else if(img instanceof HTMLImageElement && img.matches('.art-reference img')) img.hidden=true;
},true);
// Only label links to individual videos, never articles or channel pages.
const isDirectVideo=source=>{
  if(!source)return false;
  const u=new URL(source),host=u.hostname.toLowerCase().replace(/^www\./,'');
  const ytId=/^[A-Za-z0-9_-]{11}$/;
  if(!/^https?:$/.test(u.protocol))return false;
  if(host==='youtu.be')return ytId.test(u.pathname.slice(1));
  if(host==='youtube.com'||host==='m.youtube.com'){
    return u.pathname==='/watch'?ytId.test(u.searchParams.get('v')||''):/^\/(?:shorts|live|embed)\/[A-Za-z0-9_-]{11}\/?$/.test(u.pathname);
  }
  return false;
};
function ficha(c, juntoALamina=true, tituloVisible=true) {
  const bio = (c.bio || '').trim();
  const descripcion = (c.desc || '').trim();
  const muestraDescripcion = juntoALamina && c.kind !== 'land' && !c.crest &&
    c.pano == null && c.qd == null && !usesFullArt(c);
  let texto = bio;
  if (muestraDescripcion && descripcion && bio.startsWith(descripcion) &&
      (bio.length === descripcion.length || /[.!?…]$/.test(descripcion) && /^\s/.test(bio.slice(descripcion.length)))) {
    texto = bio.slice(descripcion.length).trim();
  }
  const enlace = c.crest&&c.img?`<a class="ficha-fuente" href="${encodeURI(c.img)}" target="_blank" rel="noopener noreferrer">Ver escudo ↗</a>`:c.source?`<a class="ficha-fuente" href="${new URL(c.source).href.replace(/"/g,'%22')}" target="_blank" rel="noopener noreferrer">${isDirectVideo(c.source)?'Ver video':'Ver fuente o registro'} ↗</a>`:'';
  const referencia = [c.caption, c.credit && 'Imagen: ' + c.credit].filter(Boolean)
    .map(linea => `<p>${linea}</p>`).join('') + enlace +
    (c.research&&c.research.startsWith('https://')?`<a class="ficha-fuente" href="${new URL(c.research).href.replace(/"/g,'%22')}" target="_blank" rel="noopener noreferrer">Ver estudio o ficha del hallazgo ↗</a>`:'');
  const fuentesAdicionales = [[c.companionSource,'Ver segundo retrato'],[c.archiveSource,'Ver archivo original']].map(([url,label])=>url?.startsWith('https://')?`<a class="ficha-fuente" href="${new URL(url).href.replace(/"/g,'%22')}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`:'').join('');
  return `<div class="ficha">${tituloVisible ? `<strong>${c.name}</strong>` : ''}${texto ? `<p>${texto}</p>` : ''}
    ${(referencia||fuentesAdicionales) ? `<details><summary>Fuente y créditos</summary>${referencia}${fuentesAdicionales}</details>` : ''}</div>`;
}
function burst(x,y,colors,n=34){for(let i=0;i<n;i++){const s=document.createElement('i');s.className='spark';s.style.cssText=`left:${x}px;top:${y}px;background:${colors[i%colors.length]};color:${colors[i%colors.length]}`;document.body.append(s);const a=Math.random()*6.283,d=70+Math.random()*190;s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d+70}px)) scale(0)`,opacity:0}],{duration:800+Math.random()*700,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>s.remove()}}
function flash(){const f=document.createElement('div');f.className='flash';document.body.append(f);setTimeout(()=>f.remove(),700)}
// The reflection uses the coordinates of the whole puzzle while hovering any of its pieces.
function puzzleSurface(card){
  const slot=card.parentElement;
  if(!slot?.hasAttribute('data-puzzle'))return null;
  return slot;
}
const foilParts=slot=>slot.parentElement.querySelectorAll(`.slot[data-puzzle="${slot.dataset.puzzle}"] > .card`);
/* caja estable del contenedor que se inclina (no cambia cuando se inclina): evita que la lámina vibre al borde del cursor */
const cajaEstable=t=>{const b=t.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,cx=b.left+b.width/2,cy=b.top+b.height/2;return{l:cx-w/2,t:cy-h/2,w,h}};
document.addEventListener('pointermove',e=>{
  const c=e.target.closest?.('.card,.puzzle-art');if(!c)return;
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  const slot=puzzleSurface(c),part=slot?CARDS[+slot.dataset.id]:null;
  const index=part?(part.pano??part.qd):0;
  const fx=part?(index%2+x)/2:x,fy=part?.qd!=null?(Math.floor(index/2)+y)/2:y;
  for(const surface of slot?foilParts(slot):[c]){
    surface.style.setProperty('--mx',Math.max(0,Math.min(100,fx*100)));
    surface.style.setProperty('--my',Math.max(0,Math.min(100,fy*100)));
    surface.classList.add('hot');
  }
  const t=c.closest('.tilt');if(t){const sr=cajaEstable(t),tx=Math.max(0,Math.min(1,(e.clientX-sr.l)/sr.w)),ty=Math.max(0,Math.min(1,(e.clientY-sr.t)/sr.h));t.style.setProperty('--ry',((tx-.5)*24)+'deg');t.style.setProperty('--rx',(-(ty-.5)*24)+'deg')}
});
document.addEventListener('pointerout',e=>{
  const c=e.target.closest?.('.card,.puzzle-art');if(!c||c.contains(e.relatedTarget))return;
  const slot=puzzleSurface(c),next=e.relatedTarget?.closest?.('.slot[data-puzzle]');
  if(slot&&next?.parentElement===slot.parentElement&&next.dataset.puzzle===slot.dataset.puzzle)return;
  const t=c.closest('.tilt');
  if(t){const sr=cajaEstable(t);if(e.clientX>sr.l&&e.clientX<sr.l+sr.w&&e.clientY>sr.t&&e.clientY<sr.t+sr.h)return}   /* sigue dentro de la caja: no soltar (era lo que hacía palpitar) */
  for(const surface of slot?foilParts(slot):[c])surface.classList.remove('hot');
  if(t){t.style.setProperty('--ry','0deg');t.style.setProperty('--rx','0deg')}
});
const ov=$('#overlay');
function showOverlay(html, openingPack=false){ov.classList.toggle('opening-pack',openingPack);ov.innerHTML=html;ov.hidden=false}
function closeOverlay(){ov.hidden=true;ov.classList.remove('opening-pack');ov.innerHTML='';ui()}
function modal(html){showOverlay(`<div class="modal">${html}</div>`);ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))closeOverlay()}}

/* ================= ÁLBUM ================= */
const mq=matchMedia('(max-width:820px)');
let view=0,busy=false,sel=null;
const single=()=>mq.matches, bookPageCount=()=>NPAGES+(window.albumAppendix?.count||0), nViews=()=>single()?bookPageCount():Math.ceil(bookPageCount()/2);
const book=$('#book'),pL=$('#pageL'),pR=$('#pageR');
function slotHTML(c,pop=''){const st=S.stuck[c.id],has=!!st,sp=LAYOUTS[PAGES[c.page].layout].slots[c.slot],[col,row,cs=1,rs=1,flag='']=sp;
  const xs=has&&typeof st==='object'?`transform:translate(${st.dx*100}%,${st.dy*100}%) rotate(${st.r}deg);`:'';
  const part=c.pano??c.qd,puzzle=part!=null&&(c.puzzleAnchor!=null||c.rarity!=='common')?` data-puzzle="${puzzleAnchorId(c)}"`:'';
  return `<div class="slot ${flag} ${pop} ${has?'filled q-'+(st.q||'a'):''} ${!has&&sel===c.id?'target':''}" data-id="${c.id}"${puzzle} style="grid-column:${col}/span ${cs};grid-row:${row}/span ${rs}">${has?cardHTML(c,'',xs)+(S.owned[c.id]>1?`<b class="dupb">+${S.owned[c.id]-1}</b>`:''):`<div class="ghost"><span>${String(c.id+1).padStart(3,'0')}</span><i class="emoji">${c.emoji}</i><em>${c.name}</em></div>`}</div>`}
function pageHTML(p){if(p<0||p>=bookPageCount())return '';if(p>=NPAGES)return window.albumAppendix.page(p-NPAGES,p+1);const cs=pageCards(p),g=GROUPS[PAGES[p].g],n=cs.filter(c=>S.stuck[c.id]).length;
  const nt=typeof PS_NOTAS!=='undefined'&&PS_NOTAS[g.name],note=PAGE_CLOSING_NOTES[p]||(nt&&{section:g.name,title:nt[0],text:nt[1],roomy:true});
  const closing=note?.section===g.name&&['g6','pano1'].includes(PAGES[p].layout)&&cs.length===4&&cs.every((c,i)=>c.slot===i)?`<aside class="page-closing-note${note.roomy?' page-closing-note-roomy':''}"><strong>${note.title}</strong><p>${note.text}</p></aside>`:'';

  return `<div class="page-inner ${g.special?'special':''}"><div class="phead"><span>${g.name}</span><small>${PAGES[p].pageTitle||g.sub}</small></div><div class="slots ${LAYOUTS[PAGES[p].layout].cls}">${cs.map(c=>slotHTML(c)).join('')}${closing}</div><div class="pfoot"><span>Pág. ${p+1}</span><span class="${n===cs.length?'done':''}">${n===cs.length?'✔ Completa':n+' / '+cs.length}</span></div></div>`}
function renderBook(){book.classList.toggle('single',single());
  if(single()){pL.innerHTML=pageHTML(view);pR.innerHTML=''}else{pL.innerHTML=pageHTML(view*2);pR.innerHTML=pageHTML(view*2+1)}
  $('#prev').disabled=view<=0;$('#next').disabled=view>=nViews()-1;
  const first=single()?view:view*2,total=bookPageCount(),chapter=window.albumAppendix?.label(first-NPAGES)||'';
  $('#pageInfo').textContent=(single()?`Página ${view+1} de ${total}`:`Páginas ${first+1}–${Math.min(total,first+2)} de ${total}`)+(chapter?' · '+chapter:'');
  renderTabs();window.onRender&&window.onRender()}
function renderTabs(){const gv=PAGES[single()?view:view*2]?.g;noteVisit(gv);
  $('#tabs').innerHTML=GROUPS.map((g,i)=>{const cs=CARDS.filter(c=>c.g===i),n=cs.filter(c=>S.stuck[c.id]).length;
    return `<button class="tab ${i===gv?'on':''} ${n===cs.length?'done':''} ${g.special?'special':''}" data-g="${i}"><span class="emoji">${g.icon}</span>${g.name} <i>${n}/${cs.length}</i></button>`}).join('')}
async function showView(v,anim=true){v=Math.max(0,Math.min(nViews()-1,v));if(busy||v===view)return;
  const dir=v>view?1:-1;
  if(anim&&Math.max(view,v)*(single()?1:2)<NPAGES)progress('flip');snd('page');
  if(!anim||single()){view=v;book.classList.remove('slide-n','slide-p');void book.offsetWidth;if(single())book.classList.add(dir>0?'slide-n':'slide-p');renderBook();return}
  busy=true;const leaf=document.createElement('div');leaf.className='leaf '+(dir>0?'next':'prev');
  if(dir>0){leaf.innerHTML=`<div class="lf front page right">${pR.innerHTML}</div><div class="lf back page left">${pageHTML(v*2)}</div>`;pR.innerHTML=pageHTML(v*2+1)}
  else{leaf.innerHTML=`<div class="lf front page left">${pL.innerHTML}</div><div class="lf back page right">${pageHTML(v*2+1)}</div>`;pL.innerHTML=pageHTML(v*2)}
  book.append(leaf);void leaf.offsetWidth;leaf.classList.add('go');view=v;
  await sleep(960);
  if(dir>0)pL.innerHTML=pageHTML(v*2);else pR.innerHTML=pageHTML(v*2+1);
  leaf.remove();busy=false;renderBook()}
function gotoPage(p,anim=true){const v=single()?p:p>>1;return showView(v,anim&&Math.abs(v-view)<=1)}
$('#prev').onclick=()=>showView(view-1);$('#next').onclick=()=>showView(view+1);
addEventListener('keydown',e=>{if(!ov.hidden||drag.on||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;if(e.key==='ArrowLeft')showView(view-1);if(e.key==='ArrowRight')showView(view+1)});
$('#tabs').onclick=e=>{const t=e.target.closest('.tab');if(t){const fp=GROUPS[+t.dataset.g].first;showView(single()?fp:fp>>1)}};
mq.onchange=()=>{view=single()?view*2:view>>1;renderBook()};

/* --- pegar láminas --- */
/* Modo manual: arrastra la lámina desde la bandeja, gírala (rueda / Q·E / botones) y suéltala centrada.
   Si queda torcida, queda chueca en la página (y puedes despegarla para intentar de nuevo). */
const touchy=()=>matchMedia('(pointer:coarse)').matches,OFFY=64;
const drag={pid:null,rawX:0,rawY:0,ox:0,oy:-OFFY,pre:null,on:false,id:0,fly:null,rot:0,px:0,py:0,w:0,h:0,just:false};
const hud=document.createElement('div');hud.id='hud';hud.hidden=true;
hud.innerHTML=`<div id="hudT"></div><div class="hud-b"><button data-rot="-6" aria-label="Girar a la izquierda">⟲</button><b id="hudA">0°</b><button data-rot="6" aria-label="Girar a la derecha">⟳</button></div><small>${touchy()?'✌️ Gira la lámina con 2 dedos a la vez · suelta sobre su espacio':'Rueda del mouse o Q · E giran · Mayús = giro fino · Esc cancela'}</small>`;
document.body.append(hud);
let rotTimer=0;const stopRot=()=>{clearInterval(rotTimer);rotTimer=0};
hud.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-rot]');if(b&&drag.on){e.preventDefault();e.stopPropagation();const d=+b.dataset.rot;rotate(d);stopRot();rotTimer=setInterval(()=>drag.on?rotate(d):stopRot(),70)}});
addEventListener('pointerup',stopRot,true);addEventListener('pointercancel',stopRot,true);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const targetSlot=()=>$(`.slot[data-id="${drag.id}"]`);
function popup(el,text,color){const r=el.getBoundingClientRect(),p=document.createElement('div');p.className='popup';p.textContent=text;p.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height*.3}px;color:${color}`;document.body.append(p);
  p.animate([{transform:'translate(-50%,0) scale(.6)',opacity:0},{transform:'translate(-50%,-14px) scale(1.1)',opacity:1,offset:.25},{transform:'translate(-50%,-60px) scale(1)',opacity:0}],{duration:1300,easing:'ease-out'}).onfinish=()=>p.remove()}
book.addEventListener('click',e=>{const s=e.target.closest('.slot');if(!s||busy)return;const id=+s.dataset.id;
  if(S.stuck[id])return viewCard(id);
  if(sel===id)return stick(id);
  if(sel!=null){s.classList.add('wrong');snd('bad');setTimeout(()=>s.classList.remove('wrong'),400);toast('Esa lámina no va en este espacio')}
  else if(S.owned[id])select(id);else exchangeModal(id)});
function select(id){sel=sel===id?null:id;snd('pick');renderTray();if(sel!=null){const p=pageOf(sel),inView=single()?view===p:view===p>>1;if(!inView)gotoPage(p).then(refreshTarget);else refreshTarget()}else refreshTarget();}
function refreshTarget(){$$('.slot').forEach(s=>s.classList.toggle('target',+s.dataset.id===sel&&!S.stuck[sel]))}
/* pegado automático (toque en el espacio / "Pegar todo"): queda casi derecha pero sin bonus */
async function stick(id){if(S.stuck[id]||!S.owned[id]||drag.on)return;
  const p=pageOf(id);if(single()?view!==p:view!==p>>1){await gotoPage(p)}
  const slot=$(`.slot[data-id="${id}"]`),src=$(`.titem[data-id="${id}"]`);
  if(slot){const r2=slot.getBoundingClientRect(),r1=src?src.getBoundingClientRect():{left:r2.left,top:r2.top+200,width:r2.width,height:r2.height};
    const f=document.createElement('div');f.className='flyer';f.style.cssText=`left:${r1.left}px;top:${r1.top}px;width:${r1.width}px`;f.innerHTML=cardHTML(CARDS[id]);document.body.append(f);
    const dx=r2.left-r1.left,dy=r2.top-r1.top,sc=r2.width/r1.width;
    await f.animate([{transform:'translate(0,0) scale(1) rotate(0)'},{transform:`translate(${dx*.5}px,${dy*.5-60}px) scale(${(1+sc)/2+.25}) rotate(-6deg)`,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(${sc}) rotate(0)`}],{duration:520,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'}).finished;f.remove()}
  finalize(id,{dx:(Math.random()-.5)*.04,dy:(Math.random()-.5)*.04,r:(Math.random()-.5)*3,q:'a'})}
function finalize(id,fin){const p=pageOf(id);S.stuck[id]=fin;if(sel===id)sel=null;snd('stick');save();
  let el=$(`.slot[data-id="${id}"]`);if(el){el.outerHTML=slotHTML(CARDS[id],'pop');el=$(`.slot[data-id="${id}"]`);const r=el.getBoundingClientRect();stickFx(el,fin.q);
    if(fin.q==='p'){S.perfect=(S.perfect||0)+1;burst(r.left+r.width/2,r.top+r.height/2,['#ffe8a3','#fff','#7dffa0'],16);popup(el,'¡Perfecto!','#7dffa0');snd('rare')}
    else if(fin.q==='g')popup(el,'Bien pegada','#ffe8a3');
    else if(fin.q==='c'){popup(el,'¡Quedó chueca! 😬','#ff8a8a');snd('bad')}
    else burst(r.left+r.width/2,r.top+r.height/2,['#ffe8a3','#fff'],8)}
  updatePageFoot(p);if(!S.peels[CARDS[id].key]){progress('stick');if(fin.q==='p')progress('perfect');if(CARDS[id].rarity!=='common')progress('rare')}checkRewards(id,p);ui()}
function updatePageFoot(p){const base=single()?view:view*2;const idx=p-base;if(idx<0||idx>1)return renderTabs();
  const el=$$('.page .page-inner')[idx];if(el){const n=pageCards(p).filter(c=>S.stuck[c.id]).length;const f=$('.pfoot span:last-child',el);const L=pageCards(p).length;f.className=n===L?'done':'';f.textContent=n===L?'✔ Completa':n+' / '+L}renderTabs()}
function checkRewards(id,p){
  if(pageCards(p).every(c=>S.stuck[c.id])&&!S.pages[p]){S.pages[p]=1;progress('page');const pr=Object.keys(S.pages).length%2===0;if(pr)S.packs++;snd('reward');toast(`✨ ¡Página ${p+1} completa!${pr?' +1 sobre':' (cada 2 páginas, +1 sobre)'}`);
    if(pageCards(p).every(c=>S.stuck[c.id].q==='p')){S.packs++;setTimeout(()=>toast('💎 ¡Página impecable! Todas perfectas: +1 sobre extra'),600)}
    const g=PAGES[p].g;if(!S.groups[g]&&CARDS.filter(c=>c.g===g).every(c=>S.stuck[c.id])){S.groups[g]=1;S.gold++;toast(`🏆 ¡Colección "${GROUPS[g].name}" completa! +1 sobre dorado`)}}
  if(stuckCount()===TOTAL&&!S.done){S.done=1;save();setTimeout(()=>modal(`<h2>🏆 ¡Álbum completo!</h2><p>Reuniste las ${TOTAL} láminas de los videojuegos. ¡GG!</p><div class="row"><button class="btn" data-close>Cerrar</button></div>`),900);for(let i=0;i<6;i++)setTimeout(()=>burst(innerWidth*Math.random(),innerHeight*.4,RAR.legendary.c,40),i*250)}
  save()}

/* --- arrastrar y pegar a mano --- */
// El navegador no debe iniciar su propio arrastre al tomar la foto de una lámina.
$('#trayList').addEventListener('dragstart',e=>{if(e.target.closest('.titem'))e.preventDefault()});
$('#trayList').addEventListener('pointerdown',e=>{const t=e.target.closest('.titem');if(!t||busy||drag.on||e.button>0)return;drag.pre={id:+t.dataset.id,x:e.clientX,y:e.clientY,t,touch:e.pointerType==='touch',pid:e.pointerId}});
/* Giro con dos dedos: el primer dedo lleva la lámina y el segundo la hace girar como una perilla */
const tw={pid:null,x:0,y:0,a0:0,r0:0};
const twAng=()=>Math.atan2(tw.y-drag.rawY,tw.x-drag.rawX);
const anclaX=()=>tw.pid==null?drag.rawX:(drag.rawX+tw.x)/2, anclaY=()=>tw.pid==null?drag.rawY:(drag.rawY+tw.y)/2;
function twist(){if(tw.pid==null)return;drag.rot=tw.r0+(twAng()-tw.a0)*180/Math.PI;drag.px=anclaX()+drag.ox;drag.py=anclaY()+drag.oy;moveDrag({clientX:drag.px,clientY:drag.py})}
addEventListener('pointerdown',e=>{if(!drag.on||e.pointerType!=='touch'||e.pointerId===drag.pid||tw.pid!=null||e.target.closest('#hud'))return;
  tw.pid=e.pointerId;tw.x=e.clientX;tw.y=e.clientY;tw.a0=twAng();tw.r0=drag.rot;drag.ox=drag.px-anclaX();drag.oy=drag.py-anclaY();e.preventDefault()},true);
addEventListener('pointermove',e=>{const pr=drag.pre;
  if(drag.on&&tw.pid===e.pointerId){tw.x=e.clientX;tw.y=e.clientY;twist();return}
  if(pr&&!drag.on){if(e.pointerId!==pr.pid)return;const dx=e.clientX-pr.x,dy=e.clientY-pr.y;if(pr.touch?(dy<-10&&Math.abs(dy)>Math.abs(dx)*.8):Math.hypot(dx,dy)>7)startDrag(e)}
  else if(drag.on&&e.pointerId===drag.pid){moveDrag(e);twist()}});
/* Si se levanta (o el navegador cancela) el dedo que lleva la lámina pero sigue el otro, el segundo toma el relevo sin soltarla */
function relevo(e){
  if(!drag.on||e.pointerType!=='touch')return false;
  if(tw.pid===e.pointerId){tw.pid=null;drag.ox=drag.px-drag.rawX;drag.oy=drag.py-drag.rawY;return true}
  if(e.pointerId===drag.pid&&tw.pid!=null){
    drag.pid=tw.pid;drag.rawX=tw.x;drag.rawY=tw.y;tw.pid=null;
    drag.ox=drag.px-drag.rawX;drag.oy=drag.py-drag.rawY;return true}
  return false}
addEventListener('pointerup',e=>{
  if(relevo(e))return;
  if(drag.on&&e.pointerId!==drag.pid)return;
  if(drag.on){endDrag(e,false)}else if(drag.pre&&e.pointerId===drag.pre.pid){const id=drag.pre.id;drag.pre=null;select(id)}drag.pre=null});
addEventListener('pointercancel',e=>{
  if(relevo(e))return;
  if(drag.on&&e.pointerId!==drag.pid)return;
  if(drag.on)endDrag(e,true);drag.pre=null});
/* mientras se lleva una lámina el navegador no debe desplazar, hacer zoom ni cancelar los toques */
const frenoTactil=e=>{if(drag.on&&e.cancelable)e.preventDefault()};
addEventListener('touchstart',frenoTactil,{passive:false,capture:true});
addEventListener('touchmove',frenoTactil,{passive:false,capture:true});
addEventListener('wheel',e=>{if(!drag.on)return;e.preventDefault();rotate((e.deltaY>0?1:-1)*(e.shiftKey?1:4))},{passive:false});
addEventListener('keydown',e=>{if(!drag.on)return;const k=e.key.toLowerCase(),d=e.shiftKey?1:4;
  if(k==='q'||k==='a')rotate(-d);else if(k==='e'||k==='d')rotate(d);else if(k==='escape')endDrag({clientX:drag.px,clientY:drag.py},true)});
function startDrag(e){const id=drag.pre.id,t=drag.pre.t;drag.pre=null;
  const p=pageOf(id);if(single()?view!==p:view!==p>>1)gotoPage(p,false);
  const slot=$(`.slot[data-id="${id}"]`);if(!slot)return;
  const tac=touchy()||(navigator.maxTouchPoints>0&&innerWidth<=820&&e.pointerType==='touch');hud.classList.toggle('tactil',tac);hud.querySelector('small').textContent=tac?'✌️ Gira la lámina con 2 dedos a la vez · suelta sobre su espacio':'Rueda del mouse o Q · E giran · Mayús = giro fino · Esc cancela';drag.on=true;drag.pid=e.pointerId??null;tw.pid=null;drag.ox=0;drag.oy=-OFFY;document.documentElement.classList.add('arrastrando');drag.id=id;drag.just=true;sel=null;const r=slot.getBoundingClientRect();drag.w=r.width;drag.h=r.height;
  const f=document.createElement('div');f.className='flyer dragging';f.style.cssText=`width:${r.width}px;height:${r.height}px`;f.innerHTML=cardHTML(CARDS[id]);document.body.append(f);drag.fly=f;
  drag.rot=(Math.random()<.5?-1:1)*(8+Math.random()*12);drag.tray=t;t.classList.add('ghosted');slot.classList.add('target');hud.hidden=false;snd('pick');
  if(!S.tut){S.tut=1;save();toast(touchy()?'Gira la lámina con dos dedos (o con ⟲ ⟳) y suéltala bien centrada 👌':'Gira la lámina con la rueda del mouse (o Q / E) y suéltala bien centrada 👌')}
  moveDrag(e)}
function moveDrag(e){if(e.pointerType==='touch'){drag.rawX=e.clientX;drag.rawY=e.clientY;drag.px=anclaX()+drag.ox;drag.py=anclaY()+drag.oy}else{drag.px=e.clientX;drag.py=e.clientY}drag.fly.style.transform=`translate(${e.clientX-drag.w/2}px,${e.clientY-drag.h/2}px) rotate(${drag.rot}deg) scale(1.08)`;feedback()}
function rotate(d){drag.rot+=d;moveDrag({clientX:drag.px,clientY:drag.py})}
function align(){const s=targetSlot();if(!s)return null;const r=s.getBoundingClientRect();return{dx:(drag.px-(r.left+r.width/2))/r.width,dy:(drag.py-(r.top+r.height/2))/r.height,r:((drag.rot%360)+540)%360-180,rect:r}}
function quality(a){const x=Math.abs(a.dx),y=Math.abs(a.dy),r=Math.abs(a.r);return x<.05&&y<.05&&r<3.5?'p':x<.11&&y<.11&&r<9?'g':'c'}
function feedback(){const a=align();if(!a)return;const near=Math.hypot(a.dx,a.dy)<.7,q=near?quality(a):'',s=targetSlot();
  s.classList.remove('ap','ag','ac');if(q)s.classList.add('a'+q);
  $('#hudT').textContent=!near?'Lleva la lámina hasta su espacio ✋':q==='p'?'¡Perfecto! Suelta para pegar ✔':q==='g'?'Casi… ajusta un poco más':'Chueca: céntrala y gírala';
  $('#hudA').textContent=Math.round(a.r)+'°';hud.dataset.q=q}
async function endDrag(e,cancel){const id=drag.id,f=drag.fly,t=drag.tray;if(e.pointerType==='touch'){if(tw.pid==null){drag.rawX=e.clientX;drag.rawY=e.clientY;drag.px=e.clientX+drag.ox;drag.py=e.clientY+drag.oy}}else{drag.px=e.clientX;drag.py=e.clientY}const a=align();drag.on=false;drag.pid=null;tw.pid=null;stopRot();document.documentElement.classList.remove('arrastrando');hud.hidden=true;
  const s=targetSlot();s?.classList.remove('target','ap','ag','ac');setTimeout(()=>drag.just=false,80);
  const under=cancel?null:document.elementFromPoint(drag.px,drag.py)?.closest?.('.slot');
  const cur=f.style.transform;
  if(!cancel&&a&&Math.hypot(a.dx,a.dy)<.65&&(!under||+under.dataset.id===id)){
    const q=quality(a),fin={dx:clamp(a.dx,-.4,.4),dy:clamp(a.dy,-.4,.4),r:clamp(a.r,-35,35),q};if(q==='p'){fin.dx=0;fin.dy=0;fin.r=0}
    const tx=a.rect.left+a.rect.width/2+fin.dx*a.rect.width-drag.w/2,ty=a.rect.top+a.rect.height/2+fin.dy*a.rect.height-drag.h/2;
    snd('slide');await f.animate([{transform:cur,filter:'drop-shadow(0 22px 18px #000b)'},{transform:`translate(${tx}px,${ty-20}px) rotate(${fin.r}deg) scale(1.16)`,filter:'drop-shadow(0 26px 20px #0009)',offset:.5},{transform:`translate(${tx}px,${ty}px) rotate(${fin.r}deg) scale(.985)`,filter:'drop-shadow(0 1px 1px #0006)'}],{duration:340,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'}).finished;
    f.remove();finalize(id,fin)}
  else{if(under&&+under.dataset.id!==id){under.classList.add('wrong');setTimeout(()=>under.classList.remove('wrong'),400);toast('Esa lámina no va en este espacio');snd('bad')}
    const r=t?.isConnected?t.getBoundingClientRect():null;
    if(r)await f.animate([{transform:cur},{transform:`translate(${r.left+r.width/2-drag.w/2}px,${r.top+r.height/2-drag.h/2}px) rotate(0deg) scale(${r.width/drag.w})`}],{duration:280,easing:'ease-in',fill:'forwards'}).finished;
    f.remove();t?.classList.remove('ghosted')}}

/* ver una lámina grande */
function peelsLeft(id){return Math.max(0,MAX_PEELS-(S.peels[CARDS[id].key]||0))}
function canPeel(id){return !!S.stuck[id]&&S.owned[id]>0&&peelsLeft(id)>0}
function peelCard(id){
  if(!canPeel(id))return;
  const key=CARDS[id].key;
  S.peels[key]=(S.peels[key]||0)+1;
  delete S.stuck[id];
  sel=null;
  save();closeOverlay();renderBook();ui();snd('page');
  toast('La lámina volvió a la bandeja. Puedes volver a pegarla.')}
function completePuzzle(c){
  const part=c.pano??c.qd;if(part==null)return null;
  const type=c.pano!=null?'pano':'qd',count=type==='pano'?2:4;
  const head=puzzleHead(c),ids=puzzleParts(c,count);
  if(!head||ids.length!==count||!ids.map(id=>CARDS[id]).every((piece,i)=>
    piece?.[type]===i&&piece.page===c.page&&S.stuck[piece.id]))return null;
  const url=s=>{if(!s)return '';const u=new URL(s,location.href);return /^https?:$/.test(u.protocol)?u.href.replace(/&/g,'&amp;').replace(/"/g,'%22'):''};
  const img=url(head.img||head.remote);return img?{img,fallback:url(head.fallback),head,count,part}:null;
}
function showCompletePuzzle(id,puzzle){
  const {img,fallback,head,count,part}=puzzle;
  const title=head.base.replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  showOverlay(`<section class="ostage puzzle-zoom" aria-labelledby="puzzle-title"><header><small>Puzle completo · ${count}/${count} piezas</small><h2 id="puzzle-title">${title}</h2></header><figure class="puzzle-art r-${head.rarity}"><img src="${img}"${fallback?` data-atlas-fallback="${fallback}"`:''} alt="${title}: imagen completa" draggable="false" referrerpolicy="no-referrer"><div class="foil" aria-hidden="true"></div><div class="glare" aria-hidden="true"></div></figure>${ficha(head,false,false)}<div class="row"><button class="btn small" id="puzzlePiece">Ver pieza ${part+1}/${count}</button><button class="btn small ghost" data-puzzle-close>Cerrar</button></div></section>`);
  const photo=ov.querySelector('.puzzle-zoom img');
  let retryPending=!!fallback;
  photo.addEventListener('error',()=>{
    if(retryPending){retryPending=false;return} // The shared image handler tries the alternate source first.
    if(photo.isConnected)viewCard(id,true,false);
  });
  ov.onclick=e=>{
    if(e.target.closest('#puzzlePiece')){viewCard(id,true);ov.querySelector('#puzzleFull')?.focus({preventScroll:true});return}
    if(e.target===ov||e.target.closest('[data-puzzle-close]'))closeOverlay();
  };
}
function viewCard(id,pieceOnly=false,allowPuzzle=true){progress('view');const c=CARDS[id],st=S.stuck[id],left=peelsLeft(id);
  const puzzle=allowPuzzle?completePuzzle(c):null;
  if(puzzle&&!pieceOnly)return showCompletePuzzle(id,puzzle);
  const peelUI=!st||!S.owned[id]?'':left
    ?`<div class="row"><button class="btn small" id="peel">Despegar y volver a pegar (${left}/${MAX_PEELS})</button></div>`
    :'<div class="cardmeta"><small>Ya usaste los dos despegues de esta lámina.</small></div>';
  const puzzleUI=puzzle?'<div class="row"><button class="btn small ghost" id="puzzleFull">Ver puzle completo</button></div>':'';
  showOverlay(`<div class="ostage"><div class="tilt bigcard">${cardHTML(c)}</div>${ficha(c)}${window.manoFicha?window.manoFicha(c,S.owned[c.id]||0):''}<p class="datos-lamina">${RAR[c.rarity].n} · Tienes ${S.owned[id]||0}${st&&st.q==='p'?' · ✔ Pegada perfecta':''}</p>${window.albumCandado?.boton(id)||''}${puzzleUI}${peelUI}</div>`);
  ov.onclick=e=>{if(e.target.closest('.ficha details'))return;if(e.target.closest('#puzzleFull')){viewCard(id);ov.querySelector('#puzzlePiece')?.focus({preventScroll:true});return}if(e.target.closest('#peel'))return peelCard(id);closeOverlay()}}

/* ================= BANDEJA ================= */
function renderTray(){const list=pending();$('#trayInfo').textContent=list.length?`Láminas por pegar (${list.length}) — ${touchy()?'tócalas o arrástralas hacia arriba a su espacio':'arrástralas a su espacio y gíralas con la rueda'}`:'Láminas por pegar';
  $('#trayList').innerHTML=list.map(c=>`<div class="titem ${c.kind==='land'?'land':''} ${sel===c.id?'sel':''}" data-id="${c.id}">${S.owned[c.id]>1?`<b class="cnt">×${S.owned[c.id]}</b>`:''}${cardHTML(c)}</div>`).join('');
  $('#stickAll').disabled=!list.length;const d=recycleTotal(recycleInventory());$('#recycle').disabled=d<RECYCLE;$('#recycle').textContent=`♻ Canjear repetidas (${d}/${RECYCLE})`}
$('#stickAll').onclick=async()=>{if(busy)return;for(const c of pending()){await stick(c.id);await sleep(150)}};
const ORD='common rare epic legendary',COST={common:12,rare:24,epic:50,legendary:90};
// The pack exchange is manual: no copies are deducted until the player confirms.
function recycleInventory(){
  const reservations=window.albumTradeReservations?.()||{};
  return Object.fromEntries(Object.entries(S.owned).flatMap(([id,qty])=>{
    const spare=Math.max(0,qty-(window.albumGuarda?.(id)||1)-(reservations[id]||0));
    return CARDS[id]&&spare>0?[[id,spare]]:[];
  }));
}
const recycleTotal=inv=>Object.values(inv).reduce((s,n)=>s+n,0);
function recycleModal(){
  if(busy)return;
  if(recycleTotal(recycleInventory())<RECYCLE){renderTray();return toast(`Necesitas ${RECYCLE} repetidas disponibles para canjear.`)}
  const choices=new Map();let query='',scroll=0,committed=false;
  const total=()=>[...choices.values()].reduce((s,n)=>s+n,0);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const label=c=>`${c.name} · Nº ${String(c.id+1).padStart(3,'0')}`;
  function open(html,click){
    modal(`<section class="recycle-ui" aria-labelledby="recycle-title">${html}</section>`);
    const panel=ov.querySelector('.modal');panel.classList.add('recycle-modal');
    panel.querySelector('#recycle-title').focus({preventScroll:true});
    const cancel=()=>{closeOverlay();$('#recycle').focus({preventScroll:true})};
    ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return cancel();const b=e.target.closest('button');if(b&&!b.disabled)click(b)};
    panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();cancel()}};
  }
  function recheck(){
    const inv=recycleInventory();let changed=false;
    for(const [id,n] of choices){const keep=Math.min(n,inv[id]||0);if(keep===n)continue;changed=true;if(keep)choices.set(id,keep);else choices.delete(id)}
    if(changed){choose('Cambió tu inventario. Revisa las copias que siguen disponibles.');return false}
    return total()===RECYCLE;
  }
  function choose(message=''){
    const inv=recycleInventory(), cards=Object.keys(inv).map(id=>CARDS[id]).sort((a,b)=>ORD.indexOf(a.rarity)-ORD.indexOf(b.rarity)||a.id-b.id);
    open(`<h2 id="recycle-title" tabindex="-1">Canjear repetidas</h2><p>Elige ${RECYCLE} copias para ganar <b>1 sobre normal</b>. Siempre te queda al menos una de cada lámina.</p>${window.albumCandado?.aviso()||''}${message?`<p class="recycle-note" role="status">${esc(message)}</p>`:''}<label for="recycle-search">Buscar por nombre o número</label><input id="recycle-search" class="lsearch" type="search" autocomplete="off" value="${esc(query)}"><div class="recycle-list" id="recycle-list" aria-label="Repetidas disponibles">${cards.map(c=>`<div class="recycle-row" data-id="${c.id}"><div><b>${esc(c.name)}</b><small><span aria-label="${RAR[c.rarity].stars} estrellas">${'★'.repeat(RAR[c.rarity].stars)}</span> · Nº ${String(c.id+1).padStart(3,'0')} · ${inv[c.id]} disponibles</small></div><div class="recycle-qty"><button type="button" data-change="-1" data-id="${c.id}" aria-label="Quitar una copia de ${esc(label(c))}">−</button><span data-qty>0</span><button type="button" data-change="1" data-id="${c.id}" aria-label="Añadir una copia de ${esc(label(c))}">+</button></div></div>`).join('')}</div><p id="recycle-empty" hidden>No hay repetidas que coincidan.</p><div class="recycle-bottom"><strong id="recycle-count" aria-live="polite"></strong><div class="row"><button type="button" class="btn ghost small" data-close>Cancelar</button><button type="button" class="btn small" id="recycle-review">Revisar canje</button></div></div>`,b=>{
      if(b.id==='recycle-review'){scroll=list.scrollTop;if(recheck())review();return}
      if(!b.dataset.change)return;
      const id=Number(b.dataset.id),step=Number(b.dataset.change),n=choices.get(id)||0;
      if(step===1&&(total()>=RECYCLE||n>=Math.min(inv[id]||0,recycleInventory()[id]||0)))return;
      const next=n+step;if(next>0)choices.set(id,next);else choices.delete(id);sync();
    });
    const list=$('#recycle-list'),search=$('#recycle-search');
    const rows=[...list.querySelectorAll('.recycle-row')];
    const sync=()=>{const n=total();$('#recycle-count').textContent=`${n}/${RECYCLE} elegidas`;$('#recycle-review').disabled=n!==RECYCLE;
      for(const row of rows){const id=+row.dataset.id,q=choices.get(id)||0;row.querySelector('[data-qty]').textContent=q;row.classList.toggle('picked',q>0);row.querySelector('[data-change="-1"]').disabled=q===0;row.querySelector('[data-change="1"]').disabled=q>=inv[id]||n>=RECYCLE;}};
    const filter=()=>{const q=normalize(query);let visible=0;for(const row of rows){const c=CARDS[+row.dataset.id];row.hidden=!normalize(label(c)).includes(q);if(!row.hidden)visible++}$('#recycle-empty').hidden=visible>0};
    search.oninput=()=>{query=search.value;filter();list.scrollTop=0};filter();sync();list.scrollTop=scroll;
  }
  function review(){
    const summary=[...choices].map(([id,n])=>`<li><b>×${n}</b> ${esc(label(CARDS[id]))}</li>`).join('');
    open(`<h2 id="recycle-title" tabindex="-1">¿Confirmas el canje?</h2><p>Entregarás estas <b>${RECYCLE} copias</b> por <b>1 sobre normal</b>. El canje no se puede deshacer.</p><ul class="recycle-summary">${summary}</ul><div class="row"><button type="button" class="btn ghost small" id="recycle-back">No, volver</button><button type="button" class="btn small" id="recycle-confirm">Sí, canjear</button></div>`,b=>{
      if(b.id==='recycle-back')return choose();
      if(b.id!=='recycle-confirm'||committed||!recheck())return;
      committed=true;
      for(const [id,n] of choices)S.owned[id]-=n;
      S.packs++;save();closeOverlay();snd('reward');toast(`♻ ${RECYCLE} repetidas canjeadas por 1 sobre`);
    });
  }
  choose();
}
$('#recycle').onclick=recycleModal;

/* ================= SOBRES ================= */
/* Holográficas un poco más difíciles que en Chile (aquí son 89, allá 140): ~1 cada 12 sobres normales */
const DROP_ODDS={regular:{common:69.4,rare:24.5,epic:5,legendary:1.1},
  normal:{common:0,rare:80,epic:17,legendary:3},
  goldRegular:{common:55,rare:28,epic:13,legendary:4},
  gold:{common:0,rare:0,epic:72,legendary:28}};
const DROP_POOL=Object.fromEntries(Object.keys(DROP_ODDS.regular).map(t=>[t,CARDS.filter(c=>c.rarity===t)]));
function chancePerPack(tier,kind,individual=true){
  const size=individual?DROP_POOL[tier].length:1;
  const base=DROP_ODDS[kind==='gold'?'goldRegular':'regular'][tier]/(100*size), last=DROP_ODDS[kind][tier]/(100*size);
  return 1-(1-base)**(PACK-1)*(1-last);
}
function draw(kind){
  const pick=w=>{let r=Math.random()*100;for(const k in w)if((r-=w[k])<0)return k};
  return Array.from({length:PACK},(_,i)=>{
    const pool=DROP_POOL[pick(i===PACK-1?(kind==='gold'?DROP_ODDS.gold:DROP_ODDS.normal):(kind==='gold'?DROP_ODDS.goldRegular:DROP_ODDS.regular))];
    return pool[Math.floor(Math.random()*pool.length)];
  });
}
// Rare bonus roll. Sample without replacement inside a Godpack.
const GODPACK_ODDS={normal:1/2000,gold:1/500};
function drawOpening(kind){
  const legendary=DROP_POOL.legendary;
  if(legendary.length<PACK||(kind!=='godpack'&&Math.random()>=GODPACK_ODDS[kind==='gold'?'gold':'normal']))
    return {cards:draw(kind),godpack:false};
  const pool=legendary.slice();
  const cards=Array.from({length:PACK},(_,i)=>{
    const j=i+Math.floor(Math.random()*(pool.length-i));
    [pool[i],pool[j]]=[pool[j],pool[i]];
    return pool[i];
  });
  return {cards,godpack:true};
}
const packArt=(gold,godpack)=>`<div class="pk-bg"></div><div class="pk-head"><span>LAMINITAS</span></div><div class="pk-frame"></div><div class="pk-title"><b>PRESS START</b><span${godpack?' class="godpack-seal"':''}>${godpack?'GODPACK':gold?'DORADO':'EDICIÓN I'}</span></div><div class="pk-foot"><i>★</i><small>6 LÁMINAS</small><i>★</i></div><div class="pk-crimp t"></div><div class="pk-crimp b"></div>`;
const packFront=(gold,godpack,ids)=>{const a=packArt(gold,godpack);return `<div class="pk bot">${a}</div><div class="pk top"${ids?' id="ptop"':''}>${a}</div><div class="tearline"></div><div class="tearcut"${ids?' id="tcut"':''}></div><div class="pk-leak"${ids?' id="leak"':''}></div><div class="scissors"${ids?' id="sci"':''}>✂️</div>`};
const ZZ=Array.from({length:21},(_,i)=>[i%2?51.6:48.4,i*5]);
const ZL=`polygon(0 0,${ZZ.map(([x,y])=>`${x}% ${y}%`).join(',')},0 100%)`,ZR=`polygon(100% 0,${ZZ.map(([x,y])=>`${x}% ${y}%`).join(',')},100% 100%)`;
const packBackIn=c=>`<div class="bk-in"><i class="bk-bg"></i><div class="bk-card">${cardHTML(c)}</div></div><div class="bk-half l" style="clip-path:${ZL}"><div class="bk-art"></div></div><div class="bk-half r" style="clip-path:${ZR}"><div class="bk-art"></div></div><div class="bk-logo"><b>PRESS START</b><span>LAMINITAS</span></div><div class="bk-seam"></div><div class="bk-tearline"></div><div class="bk-leak"></div><div class="bk-info">6 LÁMINAS · EDICIÓN I<br>Ábrelo por el centro</div><div class="pk-crimp t"></div><div class="pk-crimp b"></div>`;
/* el sobre se arma con dos paneles por cara (mitad de arriba y de abajo) levemente inclinados: grueso al centro, sin grosor en los extremos sellados */
/* Sin aceleración de gráficos el navegador dibuja mal el sobre 3D (se pierden mitades): ahí va plano y no se gira. */
const SIN3D=(()=>{try{if(/[?&]sin3d\b/.test(location.search))return true;const g=document.createElement('canvas').getContext('webgl');if(!g)return true;
  const i=g.getExtension('WEBGL_debug_renderer_info'),n=String(i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));
  g.getExtension('WEBGL_lose_context')?.loseContext();return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n)}catch{return false}})();
if(SIN3D)document.documentElement.classList.add('sin3d');
const pack3d=(gold,godpack,c)=>`<div class="pk3d" id="p3d"><div class="pkf"><div class="pnl u">${packFront(gold,godpack,true)}</div><div class="pnl d">${packFront(gold,godpack,false)}</div></div><div class="pkb" id="pkb"><div class="pnl u">${packBackIn(c)}</div><div class="pnl d">${packBackIn(c)}</div></div>${Array.from({length:9},(_,i)=>{const z=i-4,p=(Math.abs(z)*11.1).toFixed(1);return `<i class="pks" style="transform:translateZ(${(z*.85).toFixed(2)}px);top:${p}%;bottom:${p}%"></i>`}).join('')}</div>`;
const clickOnce=el=>new Promise(r=>{const h=e=>{if(e.target.closest('.ficha details'))return;el.removeEventListener('click',h);r()};el.addEventListener('click',h)});
/* Apertura manual en 3 pasos: 1) cortar el sobre siguiendo la línea · 2) sacar cada lámina tirando hacia arriba · 3) darle vuelta arrastrando */
async function openPack(kind='normal'){
  accrue();
  if(kind==='godpack'){if(S.godpacks<1||DROP_POOL.legendary.length<PACK)return}else if(kind==='gold'){if(S.gold<1)return}else if(S.packs<1)return toast('No tienes sobres. Vuelve en un rato o completa misiones 📜');
  if(!ov.hidden)return;
  const {cards,godpack}=drawOpening(kind);if(kind==='godpack')S.godpacks--;else if(kind==='gold')S.gold--;else{S.packs--;if(S.packs===MAXFREE-1)S.tick=Date.now()}
  const isNew=cards.map((c,i)=>{const n=!S.owned[c.id]&&!cards.slice(0,i).includes(c);S.owned[c.id]=(S.owned[c.id]||0)+1;return n});
  const relicApi=typeof ReliquiasVivas==='undefined'?null:ReliquiasVivas;
  const relicBonus=kind==='godpack'?null:relicApi?.packBonus(kind);
  if(kind==='gold')S.goldOpened=(S.goldOpened||0)+1;else if(kind==='godpack')S.godOpened=(S.godOpened||0)+1;
  S.opened++;save();ui();progress('open');
  let skipped=false,skipRes;const skipP=new Promise(r=>skipRes=r);
  const gold=kind==='gold'?'gold':'';
  const wrap=godpack?'godpack':gold;
  const bestR=['legendary','epic','rare','common'].find(k=>cards.some(c=>c.rarity===k))||'common';
  const glowC=godpack?'#d9a8ff':(RAR[bestR].c[0]||'#fff');
  showOverlay(`<button class="btn small ghost skip" id="skipBtn">Saltar ›</button><div class="ostage" id="os" style="--glow:${glowC}"><div class="spot"></div><div class="pkrays"></div><div class="packwrap entra float ${wrap}" id="pack"><div class="pk-shadow"></div>${pack3d(gold,godpack,cards[0])}</div><div class="hint" id="hint">${SIN3D?'Corta el sobre siguiendo la línea punteada, de izquierda a derecha':'Corta el sobre siguiendo la línea punteada, de izquierda a derecha · o arrástralo para girarlo y abrirlo por detrás'}</div><button class="btn small ghost" id="openBtn" style="margin-top:12px">Abrir sin cortar</button></div>`,true);
  ov.onclick=null;$('#skipBtn').onclick=()=>{skipped=true;skipRes()};
  let os=$('#os');
  let fromBack=false;
  /* ---- paso 1: cortar el sobre por delante, o girarlo y abrirlo por detrás ---- */
  await Promise.race([new Promise(res=>{const pack=$('#pack'),p3d=$('#p3d'),top=$('#ptop'),cut=$('#tcut'),sci=$('#sci'),lk=$('#leak'),hint=$('#hint'),pkb=$('#pkb');
    let p=0,mode=null,done=false,rx=0,ry=0,vx=0,vy=0,raf=0,lx=0,ly0=0,mov=0,px0=0,pp=0;
    const HINT_F=SIN3D?'Corta el sobre siguiendo la línea punteada, de izquierda a derecha':'Corta el sobre siguiendo la línea punteada, de izquierda a derecha · o arrástralo para girarlo y abrirlo por detrás';
    const HINT_B='Ábrelo por detrás: sigue la línea punteada del centro, de arriba hacia abajo ↓';
    const norm=a=>((a+180)%360+360)%360-180;
    const facing=()=>{const fy=norm(ry),fx=norm(rx);return Math.abs(fx)<30?(Math.abs(fy)<30?'f':Math.abs(fy)>150?'b':''):''};
    const paint=()=>{p3d.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`};
    const setHint=()=>{if(done)return;const f=facing();hint.textContent=f==='b'?HINT_B:f==='f'?HINT_F:'Sigue girando el sobre…'};
    const snapTo=fy=>{clearTimeout(raf);p3d.style.transition='transform .35s cubic-bezier(.3,1.2,.4,1)';ry=Math.round((ry-fy)/360)*360+fy;rx=Math.round(rx/360)*360;paint();setTimeout(()=>{p3d.style.transition=''},380);setTimeout(setHint,380)};
    const set=v=>{p=v;top.style.transformOrigin='96% 15%';top.style.transform=`rotate(${-p*24}deg)`;cut.style.width=(p*92)+'%';sci.style.left=(4+p*92)+'%';lk.style.width=(p*92)+'%';lk.style.opacity=p>.02?1:0;lk.style.height=(2+p*3)+'px'};
    const finish=async()=>{if(done)return;done=true;snd('tear');$('#openBtn')?.remove();pack.classList.remove('float');sci.remove();
      top.animate([{transform:top.style.transform,opacity:1,offset:0},{transform:'translate(18%,-70%) rotate(-38deg)',opacity:1,offset:.35},{transform:'translate(70%,-190%) rotate(64deg)',opacity:0}],{duration:760,easing:'cubic-bezier(.3,.1,.6,1)',fill:'forwards'});
      const r=pack.getBoundingClientRect();openFx(r.left+r.width/2,r.top+r.height*.15,gold);lk.remove();const bm=document.createElement('i');bm.className='pk-beam';pack.appendChild(bm);hint.textContent='¡Listo!';await sleep(800);res()};
    const move=e=>{if(mode!=='cut'||done)return;const r=pack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,ly=r.top+r.height*.15,ok=Math.abs(e.clientY-ly)<Math.max(30,r.height*.09);
      sci.classList.toggle('bad',!ok);hint.textContent=ok?'¡Bien! Sigue cortando →':'¡Sigue la línea punteada!';
      const nx=(x-.04)/.92;if(ok&&nx>p&&nx-p<.4){const old=p;set(Math.min(1,nx));cutFx(e.clientX,e.clientY,p-old)}if(p>=.97)finish()};
    /* apertura por detrás: las dos mitades se abren, se ve la primera lámina un instante y el montón se da vuelta */
    let pb=0;const lkB=[...pkb.querySelectorAll('.bk-leak')];
    const setB=v=>{pb=v;lkB.forEach(l=>{l.style.height=(v*89.2)+'%';l.style.opacity=v>.02?1:0})};
    const moveB=e=>{if(mode!=='tearb'||done)return;const r=pack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top-r.height*.054)/(r.height*.892),ok=Math.abs(x-.5)<.13;
      hint.textContent=ok?'¡Bien! Sigue bajando ↓':'¡Sigue la línea del centro!';
      if(ok&&ny>pb&&ny-pb<.4){const old=pb;setB(Math.min(1,ny));cutFx(e.clientX,e.clientY,pb-old)}if(pb>=.97)finishBack()};
    const halvesL=[...pkb.querySelectorAll('.bk-half.l')],halvesR=[...pkb.querySelectorAll('.bk-half.r')];
    const peel=v=>{pp=v;halvesL.forEach(h=>h.style.transform=`rotateY(${-v*84}deg)`);halvesR.forEach(h=>h.style.transform=`rotateY(${v*84}deg)`);pkb.classList.toggle('abre',v>.02)};
    const finishBack=async()=>{if(done)return;done=true;snd('tear');$('#openBtn')?.remove();pack.classList.remove('float');
      pkb.classList.add('anima');lkB.forEach(l=>l.style.opacity=0);peel(1);hint.textContent='¡Mira la primera lámina!';
      const r=pack.getBoundingClientRect();openFx(r.left+r.width/2,r.top+r.height*.5,gold);
      await sleep(1250);p3d.classList.add('vacio');await sleep(300);
      pkb.querySelectorAll('.bk-card .card').forEach(c=>c.classList.add('down'));hint.textContent='…';fromBack=true;await sleep(1000);res()};
    const glide=()=>{const f=()=>{vx*=.86;vy*=.86;if(Math.abs(vx)<.05&&Math.abs(vy)<.05){if(Math.abs(norm(rx))<50){const fy=norm(ry);if(Math.abs(fy)<55)return snapTo(0);if(Math.abs(fy)>125)return snapTo(180)}return setHint()}ry+=vx;rx+=vy;paint();raf=setTimeout(f,16)};raf=setTimeout(f,16)};
    pack.onpointerdown=e=>{if(done)return;clearTimeout(raf);pack.setPointerCapture(e.pointerId);const r=pack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,f=facing();
      lx=e.clientX;ly0=e.clientY;mov=0;vx=vy=0;
      if(f==='f'&&Math.abs(e.clientY-(r.top+r.height*.15))<Math.max(30,r.height*.09)){mode='cut';pack.classList.remove('float');snapTo(0);move(e)}
      else if(f==='b'&&Math.abs(x-.5)<.13&&(e.clientY-r.top)/r.height<.3){mode='tearb';pack.classList.remove('float');pkb.classList.remove('anima');moveB(e)}
      else mode=SIN3D?null:'rot'};
    pack.onpointermove=e=>{if(!mode||done)return;
      if(mode==='cut')return move(e);
      if(mode==='tearb')return moveB(e);
      const dx=e.clientX-lx,dy=e.clientY-ly0;lx=e.clientX;ly0=e.clientY;mov+=Math.abs(dx)+Math.abs(dy);ry+=dx*.6;rx-=dy*.6;vx=dx*.6;vy=-dy*.6;paint()};
    pack.onpointerup=pack.onpointercancel=()=>{const m=mode;mode=null;sci.classList.remove('bad');if(done)return;
      if(m==='cut'){hint.textContent='Sigue cortando por la línea punteada →';return}
      if(m==='tearb'){hint.textContent=HINT_B;return}
      if(m==='rot'&&mov>4)glide()};
    $('#openBtn').onclick=()=>{mode='cut';snapTo(0);set(1);finish()}}),skipP]);
  /* ---- pasos 2 y 3, lámina por lámina ---- */
  for(let i=0;i<cards.length&&!skipped;i++){const c=cards[i],rc=RAR[c.rarity],left=cards.length-i,hot=c.rarity==='epic'||c.rarity==='legendary';
    os.className='ostage';
    os.innerHTML=`<div class="packwrap jar${fromBack?' nopack':''}${godpack?' godpack':gold?' gold':''}" id="jar">${left>2?'<div class="jc c3"><div class="cface back"><span>▶</span></div></div>':''}${left>1?'<div class="jc c2"><div class="cface back"><span>▶</span></div></div>':''}<div class="jc jtop" id="jtop"><div class="cface back"><span>▶</span></div></div>${fromBack?'':`<div class="pk bot ${gold}">${packArt(gold,godpack)}</div>`}</div><div class="hint" id="hint">${i+1} / ${cards.length} · Saca la lámina tirando hacia arriba ↑</div>`;
    const jar=$('#jar');if(!fromBack)jar.animate([{transform:'translateY(70px)',opacity:0},{transform:'none',opacity:1}],{duration:350,easing:'cubic-bezier(.3,1.4,.5,1)'});
    await Promise.race([new Promise(res=>{const jt=$('#jtop');let y0=null,x0=0,dy=0,moved=0;const H=jar.offsetHeight;
      const out=async()=>{snd('slide');await jt.animate([{transform:jt.style.transform||'none',opacity:1},{transform:`translate(0,${-H*1.05}px) scale(1.14) rotate(-2deg)`,opacity:0}],{duration:260,easing:'ease-in',fill:'forwards'}).finished;res()};
      jt.onpointerdown=e=>{y0=e.clientY;x0=e.clientX;moved=0;jt.setPointerCapture(e.pointerId);jt.style.animation='none';jt.style.translate='0 0';snd('pick')};
      jt.onpointermove=e=>{if(y0==null)return;dy=Math.min(0,e.clientY-y0);moved=Math.max(moved,Math.abs(e.clientY-y0));const dx=(e.clientX-x0)*.06;jt.style.transform=`translate(${dx}px,${dy}px) scale(${1+Math.min(.1,-dy/H*.14)}) rotate(${dx*.04}deg)`;
        $('#hint').textContent=-dy>H*.4?'¡Suelta para sacarla!':'Sigue tirando hacia arriba ↑'};
      jt.onpointerup=jt.onpointercancel=()=>{if(y0==null)return;y0=null;if(-dy>H*.4||moved<6)out();else{jt.animate([{transform:jt.style.transform},{transform:'none'}],{duration:220});jt.style.transform='none'}}}),skipP]);
    if(skipped)break;
    /* paso 3: voltear arrastrando */
    os.innerHTML=`<div class="aura" style="background:radial-gradient(${rc.c.join(',')})"></div><div class="tilt bigcard">${cardHTML(c,'down')}</div><div class="hint" id="hint">${i+1} / ${cards.length} · Arrastra la lámina hacia un lado para darle vuelta ↔ (o tócala)</div>`;
    const tilt=$('.tilt',os),card=$('.card',os);
    await tilt.animate([{transform:'translateY(50px) scale(.7)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.3,1.4,.5,1)'}).finished;
    await Promise.race([new Promise(res=>{let x0=null,q=0,moved=0,done=false;
      const setQ=v=>{q=v;card.style.transition='none';card.style.transform=`rotateY(${180*(1-q)}deg)`;if(q>.2&&c.rarity!=='common'&&!os.classList.contains('aura-on')){os.classList.add('aura-on');snd('flip')}};
      const reveal=async()=>{done=true;if(hot&&moved<6){os.classList.add('charge','aura-on');snd('rumble');await sleep(c.rarity==='legendary'?900:600);if(skipped)return;os.classList.remove('charge')}
        card.style.transition='transform .45s cubic-bezier(.3,1.3,.5,1)';card.style.transform='rotateY(0deg)';snd('flip');await sleep(470);if(skipped)return;card.classList.remove('down');card.style.transition='';card.style.transform='';
        const r=card.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
        revealFx(c.rarity,cx,cy,rc.c,os,tilt);
        const b=document.createElement('div');b.className='badge-new'+(isNew[i]?'':' badge-dup');b.textContent=isNew[i]?'¡NUEVA!':'Repetida';tilt.append(b);tilt.style.position='relative';os.insertAdjacentHTML('beforeend',ficha(c));
        $('#hint').textContent=`${c.name} · ${rc.n} · Toca para continuar`;res()};
      tilt.onpointerdown=e=>{if(done)return;x0=e.clientX;moved=0;tilt.setPointerCapture(e.pointerId)};
      tilt.onpointermove=e=>{if(x0==null||done)return;const d=e.clientX-x0;moved=Math.max(moved,Math.abs(d));setQ(Math.min(1,Math.abs(d)/(tilt.offsetWidth*.6)))};
      tilt.onpointerup=tilt.onpointercancel=()=>{if(x0==null||done)return;x0=null;if(moved<6||q>.45)reveal();else{card.style.transition='transform .3s';card.style.transform='rotateY(180deg)';q=0}}}),skipP]);
    if(skipped)break;
    await Promise.race([clickOnce(os),skipP]);if(skipped)break;
    tilt.classList.add('out');await sleep(300)}
  /* ---- resumen ---- */
  /* cada lámina del resumen se puede abrir en grande, sin salir del sobre */
  const verDelSobre=c=>{progress('view');
    const z=document.createElement('div');z.className='sumzoom';
    z.innerHTML=`<div class="ostage"><div class="tilt bigcard">${cardHTML(c)}</div>${ficha(c)}${window.manoFicha?window.manoFicha(c,S.owned[c.id]||0):''}<p class="datos-lamina">${RAR[c.rarity].n} · Tienes ${S.owned[c.id]||0}</p>${window.albumCandado?.boton(c.id)||''}<div class="row"><button class="btn small ghost" type="button" data-volver>‹ Volver al sobre</button></div></div>`;
    const cerrar=()=>{removeEventListener('keydown',tecla,true);z.remove()};
    const tecla=e=>{if(!z.isConnected)return removeEventListener('keydown',tecla,true);if(e.key==='Escape'){e.stopPropagation();cerrar()}};
    addEventListener('keydown',tecla,true);
    z.onclick=e=>{if(!e.target.closest('.ficha details'))cerrar()};
    ov.append(z);z.querySelector('[data-volver]').focus({preventScroll:true})};
  const showSummary=()=>{
  if(!os.isConnected){showOverlay('<div class="ostage" id="os"></div>',true);os=$('#os')}
  os.className='ostage';$('#skipBtn')?.remove();
  ov.onclick=null;
  os.innerHTML=`${godpack?'<h2 style="text-align:center">🌈 ¡Godpack!</h2>':''}<div class="sumgrid">${cards.map((c,i)=>`<div class="sc" data-i="${i}" tabindex="0" role="button" aria-label="Ver ${esc(c.name)}" style="animation-delay:${i*.08}s">${isNew[i]?'<div class="badge-new" style="top:-8px;right:-6px;font-size:10px;padding:2px 8px">NUEVA</div>':''}${cardHTML(c)}</div>`).join('')}</div>
<p class="sumtip">${touchy()?'Toca':'Haz clic en'} una lámina para verla en detalle</p>
${relicBonus?relicApi.banner(relicBonus):''}
   <div class="row"><button class="btn ghost" id="again" ${S.packs<1?'disabled':''}>Abrir otro (${S.packs})</button><button class="btn" id="toAlbum">Ir al álbum ✦</button></div>`;
  os.querySelectorAll('.sumgrid .sc').forEach(el=>{const ver=()=>verDelSobre(cards[el.dataset.i]);el.onclick=ver;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ver()}}});
  $('#toAlbum').onclick=()=>{closeOverlay();const np=pending();if(np.length)toast(`Tienes ${np.length} lámina${np.length>1?'s':''} por pegar abajo 👇 Arrástralas a su espacio`)};
  $('#again').onclick=()=>{closeOverlay();openPack('normal')};
  if(relicBonus)$('#relicBonus').onclick=()=>relicApi.showPrize(relicBonus,showSummary);
  };showSummary();
}
$('#packBtn').onclick=()=>openPack('normal');
$('#goldBtn').onclick=()=>openPack('gold');
$('#godpackBtn').onclick=()=>openPack('godpack');

/* ================= MISIONES / DIARIO / MENÚ ================= */
function missionsModal(){checkDay();window.misionesPanel&&window.misionesPanel()}
$('#missionsBtn').onclick=missionsModal;
function dailyGift(){if(account.paused||S.lastDaily===today())return;const y=ayer();
  S.streak=S.lastDaily===y?S.streak+1:1;S.best=Math.max(S.best||0,S.streak);if(stuckCount()>=20&&Date.now()-(S.backup||0)>14*864e5)setTimeout(()=>toast('💾 Tip: respalda tu partida desde ⓘ → Respaldar'),2500);S.lastDaily=today();const bonus=S.streak%7===0;S.packs+=DAILY;if(bonus)S.gold++;save();ui();
  if(ov.classList.contains('opening-pack')){toast(bonus?'🎁 Regalo diario: +1 sobre y +1 sobre dorado':'🎁 Regalo diario: +1 sobre');snd('reward');return}
  modal(`<h2>🎁 Regalo diario</h2><p style="text-align:center;font-size:48px;margin:6px 0">⚡</p><p style="text-align:center">¡Bienvenido de vuelta, viajero!<br><b>+${DAILY} sobre${DAILY>1?"s":""}</b>${bonus?' y <b>+1 sobre dorado</b> por tu racha de 7 días':''}.<br>Racha actual: <b>${S.streak}</b> día${S.streak>1?'s':''} (cada 7 días, ¡sobre dorado!)</p><div class="row"><button class="btn" data-close>Reclamar</button></div>`);snd('reward')}
$('#soundBtn').onclick=()=>{S.sound=!S.sound;save();ui();snd('pick')};
function backupModal(){const code=exportCode();
  modal(`<h2>💾 Respaldo de tu partida</h2><p style="font-size:13px">Copia este código o descarga el archivo. Puedes cargar este respaldo desde otro navegador.</p>
  <textarea id="bkTxt" class="bkbox" spellcheck="false">${code}</textarea>
  <div class="row"><button class="btn small" id="bkCopy">📋 Copiar</button><button class="btn small" id="bkDown">⬇ Descargar archivo</button><button class="btn small ghost" id="bkFile">📂 Cargar archivo</button><button class="btn small" id="bkLoad">✔ Cargar código pegado</button></div>
  <input type="file" id="bkInput" accept=".txt,.json,text/plain" hidden><p id="bkMsg" style="text-align:center;font-size:12px;min-height:16px"></p>
  <div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`);
  const box=$('#bkTxt'),msg=t=>$('#bkMsg').textContent=t;S.backup=Date.now();save();
  const load=async txt=>{const n=importCode(txt);if(!n)return msg('❌ Ese código no es válido.');
    if(!confirm('Esto reemplaza tu progreso actual por el del respaldo ('+Object.keys(n.stuck).length+' láminas pegadas). ¿Continuar?'))return;
    S=n;save();
    try{await account.flush();location.reload()}catch(e){ui();msg('Guardado pendiente. Revisa tu conexión.')}};
  ov.onclick=e=>{const id=e.target.id;if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    if(id==='bkCopy'){box.select();(navigator.clipboard?navigator.clipboard.writeText(box.value):Promise.reject()).then(()=>msg('✔ Copiado'),()=>{document.execCommand('copy');msg('✔ Copiado')})}
    else if(id==='bkDown'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([box.value],{type:'text/plain'}));a.download='pressstart-respaldo.txt';a.click();msg('✔ Archivo descargado')}
    else if(id==='bkFile')$('#bkInput').click();else if(id==='bkLoad')load(box.value)};
  $('#bkInput').onchange=e=>{const f=e.target.files[0];if(f)f.text().then(load)}}
$('#menuBtn').onclick=()=>{modal(`<h2>Opciones del álbum</h2><div class="row" style="margin:0 0 12px"><button class="btn" id="pers" type="button">🎨 Personalizar el álbum</button></div><p>Un álbum de <b>${TOTAL} láminas</b> sobre la historia de los videojuegos: consolas, clásicos, sagas, personajes, creadores, arcades y cultura gamer. Hecho por fans, sin fines de lucro ni de venta. Los juegos, personajes y marcas pertenecen a sus dueños; las imágenes llevan sus créditos.</p><p><b>Cómo se juega:</b> abre sobres cortándolos con la tijera. Luego <b>arrastra</b> cada lámina desde la bandeja hasta su espacio, <b>gírala</b> ${touchy()?'con dos dedos (o con los botones ⟲ ⟳)':'con la rueda del mouse (o Q / E)'} y suéltala bien centrada: si queda torcida, ¡queda chueca! Pega todas perfectas y ganas premios. Las <b>Raras</b> son plateadas, las <b>Épicas</b> doradas y las <b>Legendarias</b> holográficas: ¡${touchy()?'toca y arrastra sobre ellas':'mueve el mouse sobre ellas'}!</p><p style="opacity:.7;font-size:12px">${account.active?'Tu progreso se guarda en tu cuenta.':'Tu progreso se guarda en este navegador.'}</p><div class="row"><button class="btn small" id="bk">💾 Respaldar / cargar partida</button><button class="btn small" id="alias">👤 Mi alias</button><button class="btn ghost small" id="reset">Reiniciar</button><button class="btn" data-close>Cerrar</button></div><p style="margin:14px 0 0;text-align:center;opacity:.6;font-size:12px;letter-spacing:.06em">by Ragamoofi</p>`);
  ov.onclick=async e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();if(e.target.id==='pers')return personalizarModal();if(e.target.id==='bk')return backupModal();if(e.target.id==='alias')return aliasModal();if(e.target.id==='reset'&&confirm('¿Borrar todo tu progreso? No se puede deshacer.')){
    if(account.active){S=fresh();save();try{await account.flush()}catch(e){ui();return toast('Guardado pendiente. Revisa tu conexión.')}}
    else localStorage.removeItem(KEY);
    location.reload()
  }}};

/* ================= PREGUNTA DEL DÍA ================= */
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function quizOf(day){let h=7;for(const ch of day)h=(h*31+ch.charCodeAt(0))|0;const r=rng(h);
  const c=CARDS[Math.floor(r()*TOTAL)],pool=CARDS.filter(x=>x.g===c.g&&x.id!==c.id),opts=[c];
  while(opts.length<4&&pool.length)opts.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
  for(let i=opts.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}return{c,opts}}
function quizModal(){const day=today(),{c,opts}=quizOf(day),q=S.quiz&&S.quiz.day===day?S.quiz:null;
  const body=pick=>`<h2>🧠 Pregunta del día</h2><p style="text-align:center;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#9fb0e8;margin:0">${GROUPS[c.g].name}</p>
  <p style="text-align:center;font-size:17px;font-style:italic;margin:10px 0 14px">«${c.desc}»</p>
  <div class="qopts">${opts.map(o=>`<button class="btn small qopt ${pick!=null?(o.id===c.id?'ok':o.id===pick?'bad':''):''}" data-q="${o.id}" ${pick!=null?'disabled':''}>${o.emoji} ${o.name}</button>`).join('')}</div>
  ${pick!=null?`<p style="text-align:center">${pick===c.id?'✅ ¡Correcto! +1 sobre':'❌ Era <b>'+c.name+'</b>. Mañana hay otra.'}</p>${ficha(c,false)}`:'<p style="text-align:center;font-size:12px;opacity:.7">Acierta y ganas 1 sobre. Una pregunta por día.</p>'}
  <div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`;
  modal(body(q?q.pick:null));
  ov.onclick=e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();const b=e.target.closest('[data-q]');if(!b||b.disabled||(S.quiz&&S.quiz.day===day))return;
    const pk=+b.dataset.q,ok=pk===c.id;S.quiz={day,ok,pick:pk};if(ok){S.packs++;S.quizOk=(S.quizOk||0)+1;snd('reward')}else snd('bad');save();progress('quiz');quizModal()}}
$('#quizBtn').onclick=quizModal;

/* ================= LISTA DE FALTANTES ================= */
let LF={q:'',f:'miss'};
function stateOf(c){return S.stuck[c.id]?'stuck':S.owned[c.id]>0?'own':'miss'}
function listModal(){const cnt={miss:0,own:0,stuck:0,dup:0};CARDS.forEach(c=>{cnt[stateOf(c)]++;if((S.owned[c.id]||0)>1)cnt.dup++});
  modal(`<h2>📋 Mi álbum</h2><input id="lq" class="lsearch" placeholder="Buscar lámina o sección…" value="${LF.q}">
  <div class="lchips">${[['miss','Me faltan',cnt.miss],['own','Por pegar',cnt.own],['dup','Repetidas',cnt.dup],['stuck','Pegadas',cnt.stuck],['all','Todas',TOTAL]].map(([k,t,n])=>`<button class="chip ${LF.f===k?'on':''}" data-f="${k}">${t} <b>${n}</b></button>`).join('')}</div>
  <div id="lrows" class="lrows"></div><div class="row"><button class="btn ghost" data-close>Cerrar</button></div>`);
  const paint=()=>{const q=slug(LF.q).replace(/-/g,'');const rows=CARDS.filter(c=>{const s=stateOf(c);
      if(LF.f==='miss'&&s!=='miss')return false;if(LF.f==='own'&&s!=='own')return false;if(LF.f==='stuck'&&s!=='stuck')return false;if(LF.f==='dup'&&!((S.owned[c.id]||0)>1))return false;
      return !q||(slug(c.name)+slug(GROUPS[c.g].name)).replace(/-/g,'').includes(q)});
    $('#lrows').innerHTML=rows.length?rows.slice(0,200).map(c=>{const s=stateOf(c);return `<div class="lrow ${s}" data-go="${c.id}"><span class="ln">${pad(c.id+1)}</span><i class="emoji">${c.emoji}</i><span class="lt"><b>${c.name}</b><small>${GROUPS[c.g].name} · pág. ${c.page+1} · ${RAR[c.rarity].n}</small></span><em>${s==='stuck'?'✔':s==='own'?'por pegar':'falta'}${(S.owned[c.id]||0)>1?' ×'+S.owned[c.id]:''}</em></div>`}).join('')+(rows.length>200?'<p style="text-align:center;font-size:12px">…usa el buscador para ver más</p>':''):'<p style="text-align:center;opacity:.7">Nada por aquí 🎉</p>'};
  paint();$('#lq').oninput=e=>{LF.q=e.target.value;paint()};
  ov.onclick=async e=>{if(e.target===ov||e.target.closest('[data-close]'))return closeOverlay();
    const f=e.target.closest('[data-f]');if(f){LF.f=f.dataset.f;$$('.chip').forEach(x=>x.classList.toggle('on',x===f));return paint()}
    const r=e.target.closest('[data-go]');if(r){const c=CARDS[+r.dataset.go];closeOverlay();await gotoPage(c.page,true);await sleep(350);const sl=$(`.slot[data-id="${c.id}"]`);if(sl){sl.classList.add('found');setTimeout(()=>sl.classList.remove('found'),2600)}}}}
$('#listBtn').onclick=listModal;

/* ================= UI GLOBAL ================= */
function ui(){accrue();checkDay();
  $('#ptext').textContent=`${stuckCount()} / ${TOTAL}`;$('#pfill').style.width=stuckCount()/TOTAL*100+'%';
  $('#packCount').textContent=S.packs;$('#packBtn').classList.toggle('ready',S.packs>0);
  $('#goldBtn').hidden=S.gold<1;$('#goldCount').textContent=S.gold;
  $('#godpackBtn').hidden=S.godpacks<1;$('#godpackCount').textContent=S.godpacks;
  $('#soundBtn').textContent=S.sound?'🔊':'🔇';
  account.offerLink(S.alias);
  $('#qdot').hidden=!!(S.quiz&&S.quiz.day===(window.qDay?qDay():today()));checkDay();$('#mdot').hidden=!MISSIONS.some(m=>m.v>=m.goal&&!S.m.claimed[m.k]);
  tickTimer();if(!drag.on)renderTray();if(!busy)renderTabs();window.afterUI&&window.afterUI()}
function tickTimer(){const t=$('#packTimer');if(!t)return;if(S.packs>=MAXFREE){t.textContent='lleno';return}
  const left=Math.max(0,INTERVAL-(Date.now()-S.tick)),m=Math.floor(left/6e4),s=Math.floor(left%6e4/1e3);t.textContent=`${m}:${pad(s)}`}
setInterval(()=>{accrue();tickTimer()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ui()});

/* Solo en local (localhost): ?sobres=10 · ?dorados=3 · ?godpacks=1 para probar aperturas */
if(/^(localhost|127.0.0.1|[::1])$/.test(location.hostname)){const q=new URLSearchParams(location.search),n=k=>Math.max(0,Math.min(99,parseInt(q.get(k))||0));
  if(n('sobres')||n('dorados')||n('godpacks')){S.packs=Math.max(S.packs,n('sobres'));S.gold=Math.max(S.gold||0,n('dorados'));S.godpacks=Math.max(S.godpacks||0,n('godpacks'));save()}}
/* Solo en local: ?todas=1 deja el álbum completo y perfecto, para revisar todas las láminas (usa ?slot=todas&todas=1 para no tocar tu partida) */
if(/^(localhost|127.0.0.1|[::1])$/.test(location.hostname)&&new URLSearchParams(location.search).get('todas')){CARDS.forEach(c=>{S.stuck[c.id]={dx:0,dy:0,r:0,q:'p'};S.owned[c.id]=S.owned[c.id]||1});PAGES.forEach((p,i)=>S.pages[i]=1);GROUPS.forEach((g,i)=>S.groups[i]=1);save()}
renderBook();ui();setTimeout(dailyGift,500);

