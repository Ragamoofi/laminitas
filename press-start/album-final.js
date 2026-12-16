/* Annexes use pageHTML, the same page nodes, spine and physical turn as PAGES. */
(()=>{
 const chapters=[
   {key:'reliquias',name:'Reliquias Vivas',model:typeof ReliquiasVivas==='undefined'?null:ReliquiasVivas},
   {key:'chapitas',name:'Chapitas',model:typeof ChapitasAlbum==='undefined'?null:ChapitasAlbum}
 ].filter(x=>x.model?.count);
 let count=0;
 for(const c of chapters){c.start=count;count+=c.model.count}
 const find=i=>chapters.find(c=>i>=c.start&&i<c.start+c.model.count);
 const active=()=>find((single()?view:view*2)-NPAGES)?.key||'album';
 function page(i,num){const c=find(i);return c?c.model.page(i-c.start,num):''}
 function jump(key,sub=0){
   const c=chapters.find(x=>x.key===key);if(!c||busy||drag.on)return;
   if(!ov.hidden)closeOverlay();
   return gotoPage(NPAGES+c.start+Math.max(0,Math.min(c.model.count-1,sub)));
 }
 function chrome(){
   const chapter=active();for(const c of chapters)c.model.chrome?.(c.key===chapter);
   $('#tabs [data-rv-open]')?.classList.toggle('active',chapter==='reliquias');
 }
 window.albumAppendix=Object.freeze({count,page,jump,active,label:i=>find(i)?.name||''});
 const oldRender=window.onRender;
 window.onRender=function(){oldRender?.apply(this,arguments);chrome()};
 const previousRenderTabs=renderTabs;
 renderTabs=function(){previousRenderTabs.apply(this,arguments);chrome()};
 renderBook();
})();
