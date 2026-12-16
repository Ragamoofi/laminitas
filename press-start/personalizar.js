/* Panel «Personalizar el álbum»: vista previa en vivo + miniaturas de cada opción.
   Usa las funciones globales del juego (modal, ov, aplicarTemaAlbum, aspectoAlbum, cardHTML, CARDS). */
(function () {
  const TEMAS = [['clasico', 'Clásico'], ['herbario', 'Herbario'], ['estampillas', 'Estampillas'], ['navegante', 'Navegante'], ['altiplano', 'Altiplano'], ['patagonia', 'Patagonia']];
  const SECCIONES = [
    {k: 'tema', titulo: 'Tema general', ayuda: 'Cambia todo de una vez. Después puedes ajustar cada parte.',
      opciones: TEMAS},
    {k: 'fondo', titulo: 'Fondo de pantalla', ayuda: 'Lo que se ve detrás del libro.',
      opciones: [['', 'Según el tema'], ['andes', 'Cordillera nocturna'], ['mapa', 'Mapa antiguo'], ['atacama', 'Atacama al crepúsculo']]},
    {k: 'papel', titulo: 'Hojas y libro', ayuda: 'El papel de las páginas y la tapa del libro.',
      opciones: [['', 'Según el tema'], ...TEMAS]},
    {k: 'cartas', titulo: 'Estilo de las láminas', ayuda: 'El marco y la tipografía de cada lámina.',
      opciones: [['', 'Según el tema'], ...TEMAS]},
    {k: 'dorso', titulo: 'Dorso de las láminas', ayuda: 'Cómo se ve la lámina por detrás, en sobres y al abrirlos.',
      opciones: [['clasico', 'Neón arcade'], ['herbario', 'Cartucho retro'], ['estampillas', 'Invasores']]}
  ];
  /* PRESS START: los temas, fondos y papeles eran del álbum de Chile; aquí solo se elige el dorso */
  SECCIONES.splice(0, SECCIONES.length,
    {k: 'cartas', titulo: 'Estilo de las láminas', ayuda: 'El marco de cada lámina. La rareza se sigue notando en el borde.',
      opciones: [['', 'Neón arcade'], ['gameboy', 'Game Boy'], ['cartucho', 'Cartucho'], ['synthwave', 'Synthwave'], ['crt', 'Pantalla CRT']]},
    SECCIONES.find(s => s.k === 'dorso'));
  const IMG = {
    papel: {clasico: 'imagenes/fondos/papel.webp', herbario: 'imagenes/temas/herbario-hoja.webp', estampillas: 'imagenes/temas/estampillas-hoja.webp', navegante: 'imagenes/temas/navegante-hoja.webp', altiplano: 'imagenes/temas/altiplano-hoja.webp', patagonia: 'imagenes/temas/patagonia-hoja.webp'},
    libro: {herbario: 'imagenes/temas/herbario-tela.webp', estampillas: 'imagenes/temas/estampillas-cuero.webp', navegante: 'imagenes/temas/navegante-libro.webp', altiplano: 'imagenes/temas/altiplano-libro.webp', patagonia: 'imagenes/temas/patagonia-libro.webp'},
    mesa: {herbario: 'imagenes/temas/herbario-mesa.webp', estampillas: 'imagenes/temas/estampillas-mesa.webp', navegante: 'imagenes/temas/navegante-mesa.webp', altiplano: 'imagenes/temas/altiplano-mesa.webp', patagonia: 'imagenes/temas/patagonia-mesa.webp',
      andes: 'imagenes/fondos/andes.webp', mapa: 'imagenes/fondos/mapa.webp', atacama: 'imagenes/fondos/atacama.webp'},
    dorso: {clasico: 'imagenes/dorsos-ps/neon.jpg', herbario: 'imagenes/dorsos-ps/cartucho.jpg', estampillas: 'imagenes/dorsos-ps/invasores.jpg'}
  };
  const MESA_CLASICA = 'radial-gradient(ellipse at 50% 0,#22305c,#0b0f1d 70%)';
  const LIBRO_CLASICO = 'linear-gradient(145deg,#6b3b1d,#3a1c0b)';

  // Valores efectivos (lo que realmente se ve) a partir de lo elegido
  const efectivos = () => {
    const a = aspectoAlbum, t = a.tema;
    return {tema: t, papel: a.papel || t, cartas: a.cartas || t, dorso: a.dorso || t, fondo: a.fondo || ''};
  };
  const mesaDe = (fondo, tema) => {
    const u = IMG.mesa[fondo || tema];
    return u ? `url(${u}) center/cover` : MESA_CLASICA;
  };
  const miniatura = (k, v) => {
    const e = efectivos(), a = aspectoAlbum;
    if (k === 'tema') return `<span class="pt-img" style="background:${mesaDe('', v)}"><i class="pt-sheet" style="background-image:url(${IMG.papel[v]})"></i></span>`;
    if (k === 'fondo') return `<span class="pt-img" style="background:${mesaDe(v, a.tema)}"></span>`;
    if (k === 'papel') {
      const real = v || a.tema;
      return `<span class="pt-img" style="background:${IMG.libro[real] ? `url(${IMG.libro[real]}) 0 0/60px` : LIBRO_CLASICO}"><i class="pt-sheet" style="background-image:url(${IMG.papel[real]})"></i></span>`;
    }
    if (k === 'cartas') return `<span class="pt-img mc mc-${v || a.tema}"><i></i></span>`;
    const real = IMG.dorso[v || e.cartas] ? (v || e.cartas) : 'clasico';
    return `<span class="pt-img" style="background:#0b0f1d"><i class="pt-dorso" style="background-image:url(${IMG.dorso[real]})"></i></span>`;
  };
  const tarjetas = () => SECCIONES.map(s => `
    <section class="pers-sec"><h3>${s.titulo}</h3><p class="pers-ayuda">${s.ayuda}</p>
      <div class="pers-tiles" data-k="${s.k}">${s.opciones.map(([v, n]) => `
        <button type="button" class="pt${(aspectoAlbum[s.k] || '') === v ? ' on' : ''}" data-k="${s.k}" data-v="${v}" aria-pressed="${(aspectoAlbum[s.k] || '') === v}">
          ${miniatura(s.k, v)}<b>${n}</b></button>`).join('')}</div></section>`).join('');

  const escena = () => {
    const e = efectivos();
    const carta = CARDS.find(c => c.rarity === 'epic' && !c.kind && c.pano == null && c.qd == null) || CARDS[5];
    const land = CARDS.find(c => c.kind === 'land');
    return `<div class="pv" style="background:${mesaDe(e.fondo, e.tema)}">
      <div class="pv-book" style="background:${IMG.libro[e.papel] ? `url(${IMG.libro[e.papel]}) 0 0/120px` : LIBRO_CLASICO}">
        <div class="pv-page" style="background-image:url(${IMG.papel[e.papel]})">
          <div class="pv-card">${cardHTML(carta)}</div>
        </div>
        <div class="pv-page" style="background-image:url(${IMG.papel[e.papel]})">
          <div class="pv-card pv-back"><div class="card"><div class="cface back"><span>★</span></div></div></div>
          ${land ? `<div class="pv-card pv-land pv-back"><div class="card land"><div class="cface back"><span>★</span></div></div></div>` : ''}
        </div>
      </div>
    </div>`;
  };

  function guardar() { try { localStorage.setItem('pressstart-aspecto', JSON.stringify(aspectoAlbum)); } catch {} }
  function pintar() {
    const sc = ov.querySelector('.pers-scroll'), y = sc ? sc.scrollTop : 0;
    ov.querySelector('.pv-wrap').innerHTML = escena();
    ov.querySelector('.pers-secs').innerHTML = tarjetas();
    if (sc) sc.scrollTop = y;
  }
  function elegir(k, v) {
    const a = aspectoAlbum;
    const nuevo = k === 'tema'
      ? {tema: v, papel: '', cartas: '', dorso: '', fondo: ''}   // el tema general reinicia los ajustes finos
      : {...a, [k]: v};
    aplicarTemaAlbum(nuevo.tema, nuevo.papel, nuevo.cartas, nuevo.dorso, nuevo.fondo);
    guardar(); pintar();
  }

  window.personalizarModal = function () {
    modal(`<div class="pers">
      <h2>🎨 Personalizar el álbum</h2>
      <div class="pv-wrap">${escena()}</div>
      <p class="pers-nota">Vista previa: lámina por delante y por detrás. Los cambios se aplican al instante.</p>
      <div class="pers-scroll"><div class="pers-secs">${tarjetas()}</div></div>
      <div class="row"><button class="btn ghost small" id="persReset" type="button">Volver a lo clásico</button><button class="btn" data-close>Listo</button></div>
    </div>`);
    ov.firstElementChild.classList.add('modal-pers');
    ov.onclick = e => {
      if (e.target === ov || e.target.closest('[data-close]')) return closeOverlay();
      const t = e.target.closest('.pt');
      if (t) return elegir(t.dataset.k, t.dataset.v);
      if (e.target.closest('#persReset')) elegir('tema', 'clasico');
    };
  };
})();
