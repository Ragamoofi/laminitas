/* Si una imagen del álbum no llega (señal débil, cambio de red…), se vuelve a pedir sola.
   Los fondos CSS no avisan cuando fallan, así que cada ruta se comprueba aparte. */
(function(){
const ESPERAS=[1500,5000,15000];
const estado=new Map(); // ruta original -> {ok, nueva, intentos, ocupada}
const esLocal=u=>/(^|\/)imagenes\//.test(u)&&!/^data:/.test(u);
const limpia=u=>u.replace(/([?&])reintento=\d+/,'').replace(/[?&]$/,'');
const conMarca=(u,n)=>u+(u.includes('?')?'&':'?')+'reintento='+n;
const rutas=el=>[...(el.style?.backgroundImage||'').matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m=>m[1]).filter(esLocal);

function aplicar(orig,nueva){
  document.querySelectorAll('[style*="imagenes/"]').forEach(el=>{
    if(rutas(el).includes(orig))el.style.backgroundImage=el.style.backgroundImage.split('"'+orig+'"').join('"'+nueva+'"')});
  document.querySelectorAll('img[src*="imagenes/"]').forEach(img=>{
    if(limpia(img.getAttribute('src'))===orig){img.hidden=false;img.src=nueva}});
}
function probar(orig){
  const e=estado.get(orig);if(!e||e.ocupada||e.ok)return;
  e.ocupada=true;
  const url=e.intentos?conMarca(orig,e.intentos):orig,im=new Image();
  im.onload=()=>{e.ocupada=false;e.ok=true;if(url!==orig){e.nueva=url;aplicar(orig,url)}};
  im.onerror=()=>{e.ocupada=false;const espera=ESPERAS[e.intentos];e.intentos++;
    if(espera){e.ocupada=true;setTimeout(()=>{e.ocupada=false;probar(orig)},espera)}};
  im.src=url;
}
function vigilar(orig){
  let e=estado.get(orig);
  if(!e){estado.set(orig,e={ok:false,nueva:'',intentos:0,ocupada:false});probar(orig)}
  else if(e.nueva)aplicar(orig,e.nueva);
  else if(!e.ok&&e.intentos>ESPERAS.length)probar(orig); // agotada antes: otra oportunidad al volver a verla
}
function revisar(nodo){
  if(nodo.nodeType!==1)return;
  const lista=[...nodo.querySelectorAll('[style*="imagenes/"]')];
  if(nodo.matches('[style*="imagenes/"]'))lista.push(nodo);
  lista.forEach(el=>rutas(el).forEach(u=>{if(!/[?&]reintento=/.test(u))vigilar(u)}));
}
new MutationObserver(ms=>ms.forEach(m=>m.type==='attributes'?revisar(m.target):m.addedNodes.forEach(revisar)))
  .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});

// Imágenes <img>
document.addEventListener('error',ev=>{
  const img=ev.target;if(!(img instanceof HTMLImageElement))return;
  const src=img.getAttribute('src')||'';if(!esLocal(src)||/[?&]reintento=/.test(src))return;
  const orig=limpia(src);let e=estado.get(orig);
  if(!e)estado.set(orig,e={ok:false,nueva:'',intentos:0,ocupada:false});
  e.ok=false;probar(orig);
},true);

// Al volver la conexión o la pestaña, reintentar lo que quedó pendiente
const otraVez=()=>estado.forEach((e,orig)=>{if(!e.ok&&e.intentos){e.intentos=1;e.ocupada=false;probar(orig)}});
addEventListener('online',otraVez);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)otraVez()});
revisar(document.documentElement);
})();
