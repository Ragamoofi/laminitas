/* Ajustes para teléfono: deslizar el dedo sobre el libro cambia de página. */
(() => {
  const libro = document.getElementById('book');
  if (!libro) return;
  let ini = null, ultimo = 0;
  libro.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !single() || drag.on) { ini = null; return; }
    ini = {x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId};
  });
  const fin = e => {
    if (!ini || e.pointerId !== ini.id) return;
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y, dt = performance.now() - ini.t;
    ini = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6 && dt < 700 && !drag.on) {
      ultimo = performance.now();
      showView(view + (dx < 0 ? 1 : -1));
    }
  };
  libro.addEventListener('pointerup', fin);
  libro.addEventListener('pointercancel', () => { ini = null; });
  // un deslizamiento no cuenta como toque sobre un casillero
  libro.addEventListener('click', e => { if (performance.now() - ultimo < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
})();
