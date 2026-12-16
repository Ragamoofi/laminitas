/* Giro libre de la lámina: en cualquier vista grande (recién salida del sobre, ficha, etc.) se arrastra con el dedo o el mouse
   para girarla hacia donde uno quiera y ver también el dorso. Doble toque = volver a la posición inicial. */
(() => {
  const estado = new WeakMap();                  // card -> {rx, ry, vx, vy}
  const RAD = Math.PI / 180;
  let drag = null, raf = 0, ultimoArrastre = 0, ultimoReinicio = 0;
  const rotado = s => [s.rx, s.ry].some(a => Math.abs(((a + 180) % 360 + 360) % 360 - 180) > 4);
  // canto de la lámina: capas finas entre las dos caras para que tenga grosor al girar
  const engrosar = card => {
    if (card.classList.contains("grueso")) return;
    card.classList.add("grueso");
    for (let i = 0; i < 7; i++) {
      const l = document.createElement("i"); l.className = "gesp";
      l.style.transform = `translateZ(${(i - 3) * .33}px)`;
      l.style.background = i % 2 ? "#d9cfb4" : "#bfb393";
      card.insertBefore(l, card.firstChild);
    }
  };

  const st = card => { let s = estado.get(card); if (!s) estado.set(card, s = {rx: 0, ry: 0, vx: 0, vy: 0}); return s; };
  const objetivo = e => {
    const tilt = e.target.closest?.('.tilt');
    if (!tilt || !tilt.closest('#overlay')) return null;
    const cards = tilt.querySelectorAll('.card');
    if (cards.length !== 1) return null;           // puzzles de varias piezas: sin giro
    const card = cards[0];
    if (card.classList.contains('down')) return null;   // aún boca abajo en la apertura: lo maneja el volteo del sobre
    return {tilt, card};
  };
  const pintar = (card, s) => {
    card.style.transition = 'none';
    card.style.transform = `rotateX(${s.rx}deg) rotateY(${s.ry}deg)`;
    // el brillo holográfico sigue el ángulo
    card.style.setProperty('--mx', 50 + Math.sin(s.ry * RAD) * 46);
    card.style.setProperty('--my', 50 - Math.sin(s.rx * RAD) * 46);
    card.classList.add('hot');
  };
  const deslizar = (card, s) => {
    cancelAnimationFrame(raf);
    const f = () => {
      s.vx *= .94; s.vy *= .94;
      if (Math.abs(s.vx) < .04 && Math.abs(s.vy) < .04) { raf = 0; return; }
      s.ry += s.vx; s.rx += s.vy; pintar(card, s);
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };
  const reiniciar = (card, s) => {
    cancelAnimationFrame(raf);
    // por el camino más corto hasta la posición de frente (múltiplo de 360°)
    const ry0 = Math.round(s.ry / 360) * 360, rx0 = Math.round(s.rx / 360) * 360;
    card.style.transition = 'transform .6s cubic-bezier(.3,1.2,.4,1)';
    s.rx = rx0; s.ry = ry0; s.vx = s.vy = 0;
    card.style.transform = `rotateX(${rx0}deg) rotateY(${ry0}deg)`;
    setTimeout(() => { if (!drag) { s.rx = s.ry = 0; card.style.transition = 'none'; card.style.transform = ''; card.style.removeProperty('--mx'); card.style.removeProperty('--my'); card.classList.remove('hot'); card.style.transition = ''; } }, 640);
  };

  document.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const o = objetivo(e); if (!o) return;
    const s = st(o.card);
    engrosar(o.card);
    cancelAnimationFrame(raf);
    drag = {...o, s, x: e.clientX, y: e.clientY, mov: 0, t: performance.now(), id: e.pointerId};
    s.vx = s.vy = 0;
    o.tilt.classList.add('girando');
    try { o.tilt.setPointerCapture(e.pointerId); } catch {}
  }, true);

  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = drag.s;
    drag.x = e.clientX; drag.y = e.clientY; drag.mov += Math.abs(dx) + Math.abs(dy);
    const k = .55;                                 // grados por píxel
    s.ry += dx * k; s.rx -= dy * k;
    s.vx = dx * k; s.vy = -dy * k;
    pintar(drag.card, s);
    e.stopPropagation();
  }, true);

  const soltar = e => {
    if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
    const {card, tilt, s, mov} = drag; drag = null;
    tilt.classList.remove('girando');
    if (mov > 6) { ultimoArrastre = performance.now(); deslizar(card, s); }
  };
  document.addEventListener('pointerup', soltar, true);
  document.addEventListener('pointercancel', soltar, true);

  // un arrastre no cuenta como toque. Tocar la lámina girada la devuelve a su sitio; tocar fuera sale del modo lámina (comportamiento normal)
  document.addEventListener("click", e => {
    const t = performance.now();
    if (!e.target.closest?.(".tilt")) return;
    if (t - ultimoArrastre < 350 || t - ultimoReinicio < 700) { e.stopPropagation(); e.preventDefault(); return; }
    const o = objetivo(e);
    if (o && document.elementsFromPoint(e.clientX, e.clientY).some(x => x === o.card || o.card.contains(x)) && rotado(st(o.card))) {
      e.stopPropagation(); e.preventDefault();
      ultimoReinicio = t; reiniciar(o.card, st(o.card));
    }
  }, true);

  // cada vez que aparece una lámina grande, avisa cómo girarla
  const aviso = () => {
    const ov = document.getElementById('overlay'); if (!ov) return;
    new MutationObserver(() => {
      const t = ov.querySelector('.tilt.bigcard');
      if (t && !t.dataset.giroAviso && t.querySelectorAll('.card').length === 1) {
        t.dataset.giroAviso = '1';
        t.title = 'Arrastra para girar la lámina · doble toque para enderezarla';
      }
    }).observe(ov, {childList: true, subtree: true});
  };
  aviso();
})();
