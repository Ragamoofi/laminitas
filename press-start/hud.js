/* HUD: la pestaña activa siempre queda visible, rueda del mouse = scroll horizontal, bordes con degradado */
(()=>{
  const tabs=document.getElementById('tabs');if(!tabs)return;
  const edge=()=>{tabs.classList.toggle('el',tabs.scrollLeft>6);tabs.classList.toggle('er',tabs.scrollLeft<tabs.scrollWidth-tabs.clientWidth-6)};
  const center=()=>{const on=tabs.querySelector('.on');if(!on)return;
    const t=on.offsetLeft-(tabs.clientWidth-on.offsetWidth)/2;tabs.scrollTo({left:t,behavior:'smooth'})};
  new MutationObserver(ms=>{if(!ms.some(m=>m.target!==tabs))return;center();setTimeout(edge,350)}).observe(tabs,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  tabs.addEventListener('scroll',edge,{passive:true});
  tabs.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){tabs.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
  addEventListener('resize',edge);setTimeout(()=>{center();edge()},300);
})();

/* arrastrar la barra de secciones con el mouse apretado */
(()=>{
  const t=document.getElementById('tabs');if(!t)return;
  let d=null,moved=false;
  t.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;d={x:e.clientX,s:t.scrollLeft};moved=false});
  addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x;
    if(!moved&&Math.abs(dx)>5){moved=true;t.classList.add('drag')}
    if(moved)t.scrollLeft=d.s-dx});
  const end=()=>{d=null;setTimeout(()=>t.classList.remove('drag'),0)};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  t.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
})();
