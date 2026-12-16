/* Mejoras generales: nombres largos que se ajustan al ancho de la lámina y tecla Esc para cerrar. */
(() => {
  // 1) Nombres largos: se achican un poco (hasta 62 %) en vez de cortarse con «…». La proporción no depende del tamaño de la lámina.
  let pendiente = 0;
  const ajustar = () => {
    pendiente = 0;
    document.querySelectorAll('.cname:not([data-fit])').forEach(n => {
      if (!n.clientWidth) return;                        // aún oculto: se revisa cuando aparezca
      n.dataset.fit = '1';
      const m = /^([0-9.]+)cqw$/.exec(n.style.fontSize), base = m ? parseFloat(m[1]) : 0;   // cardHTML ya fija un tamaño según el largo del nombre
      let f = 1;
      for (let i = 0; i < 4 && n.scrollWidth > n.clientWidth + 1 && f > .62; i++) {
        f = Math.max(.62, f * (n.clientWidth / n.scrollWidth) * .985);
        if (base) n.style.fontSize = (base * f).toFixed(2) + 'cqw'; else n.style.setProperty('--fit', f.toFixed(3));
      }
    });
  };
  const pedir = () => { if (!pendiente) pendiente = setTimeout(ajustar, 30); };
  new MutationObserver(pedir).observe(document.body, {childList: true, subtree: true});
  pedir();

  // 2) Esc: cierra fichas y ventanas; durante la apertura de un sobre equivale a «Saltar»
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || typeof ov === 'undefined' || ov.hidden) return;
    if (ov.classList.contains('opening-pack')) { document.getElementById('skipBtn')?.click(); return; }
    closeOverlay();
  });

  // 3) Accesibilidad: todo botón con ícono y sin texto ni etiqueta toma su título como etiqueta
  const etiquetar = () => document.querySelectorAll('button[title]:not([aria-label])').forEach(b => b.setAttribute('aria-label', b.title));
  etiquetar();
  new MutationObserver(() => { clearTimeout(etiquetar.t); etiquetar.t = setTimeout(etiquetar, 200); }).observe(document.body, {childList: true, subtree: true});
})();
