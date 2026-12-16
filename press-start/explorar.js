/* Explorar el álbum: buscador con filtros de láminas, índice de secciones con mapa y barra para saltar de página.
   Se abre con 🔍 (buscar), con ☰ junto a las pestañas o tocando «Página X de Y» (secciones). */
(() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const norm = s => slug(String(s || '')).replace(/-/g, '');
  const ORDEN_RAR = ['common', 'rare', 'epic', 'legendary'];
  const RAR_CORTO = {common: 'Común', rare: 'Rara', epic: 'Épica', legendary: 'Legendaria'};
  const ESTADOS = [['tengo', 'Las que tengo'], ['stuck', 'Pegadas'], ['own', 'Por pegar'], ['dup', 'Repetidas'], ['miss', 'Me faltan'], ['all', 'Todas']];
  const ORDENES = [['num', 'Por número'], ['nom', 'Por nombre'], ['rar', 'Por rareza']];

  const F = {q: '', estado: 'tengo', rar: new Set(), sec: 'all', orden: 'num', vista: 'buscar', sq: '', sf: 'all'};
  let pagina = 60;

  const tengo = c => (S.owned[c.id] || 0) > 0 || !!S.stuck[c.id];
  const cumple = (c, estado) => {
    const st = !!S.stuck[c.id], n = S.owned[c.id] || 0;
    switch (estado) {
      case 'tengo': return st || n > 0;
      case 'stuck': return st;
      case 'own': return !st && n > 0;
      case 'dup': return n > 1;
      case 'miss': return !st && n === 0;
      default: return true;
    }
  };
  const seccionDe = c => GROUPS[c.g];
  const progresoSecciones = () => {
    const tot = GROUPS.map(() => 0), ok = GROUPS.map(() => 0);
    CARDS.forEach(c => { tot[c.g]++; if (S.stuck[c.id]) ok[c.g]++; });
    return {tot, ok};
  };
  const paginasDe = g => {
    let a = 1e9, b = -1;
    PAGES.forEach((p, k) => { if (p.g === g) { a = Math.min(a, k + 1); b = Math.max(b, k + 1); } });
    if (b < 0) { const f = GROUPS[g].first + 1; return [f, f]; }
    return [a, b];
  };
  const seccionActual = () => {
    const p = single() ? view : view * 2;
    return PAGES[Math.min(p, PAGES.length - 1)]?.g ?? 0;
  };

  /* ───────── resultados de la búsqueda ───────── */
  function filtrar() {
    const palabras = F.q.trim().split(/\s+/).map(norm).filter(Boolean);
    let rows = CARDS.filter(c => {
      if (!cumple(c, F.estado)) return false;
      if (F.rar.size && !F.rar.has(c.rarity)) return false;
      if (F.sec !== 'all' && c.g !== +F.sec) return false;
      if (palabras.length) {
        const texto = norm(c.name + ' ' + seccionDe(c).name + ' ' + (c.desc || '') + ' ' + (c.id + 1));
        if (!palabras.every(w => texto.includes(w))) return false;
      }
      return true;
    });
    if (F.orden === 'nom') rows.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    else if (F.orden === 'rar') rows.sort((a, b) => ORDEN_RAR.indexOf(b.rarity) - ORDEN_RAR.indexOf(a.rarity) || a.id - b.id);
    return rows;
  }

  function celda(c) {
    const st = !!S.stuck[c.id], n = S.owned[c.id] || 0, es = st ? 'stuck' : n > 0 ? 'own' : 'miss';
    const marca = st ? '<i class="xm ok" title="Pegada">✔</i>' : n > 0 ? '<i class="xm por" title="Por pegar">↓</i>' : '';
    const rep = n > 1 ? `<b class="xr">×${n}</b>` : '';
    const cuerpo = es === 'miss'
      ? `<div class="xg r-${c.rarity}"><b>${pad(c.id + 1)}</b><i class="emoji">${esc(c.emoji || '★')}</i><span>${esc(c.name)}</span></div>`
      : cardHTML(c);
    return `<button type="button" class="xi ${es}${c.kind === 'land' ? ' land' : ''}" data-id="${c.id}" aria-label="${esc(c.name)}, ${es === 'stuck' ? 'pegada' : es === 'own' ? 'por pegar' : 'te falta'}">${cuerpo}${marca}${rep}<span class="xn">${esc(c.name)}</span></button>`;
  }

  function pintarResultados(cuerpo) {
    const rows = filtrar(), total = CARDS.length;
    const grid = cuerpo.querySelector('.exp-grid'), info = cuerpo.querySelector('.exp-info'), mas = cuerpo.querySelector('.exp-mas');
    info.innerHTML = rows.length
      ? `<b>${rows.length}</b> ${rows.length === 1 ? 'lámina' : 'láminas'} <span>de ${total}</span>`
      : '';
    if (!rows.length) {
      grid.innerHTML = `<div class="exp-vacio"><i>🔎</i><b>No encontré láminas con esos filtros</b><span>Prueba con otra palabra o quita algún filtro.</span><button type="button" class="exp-limpiar" data-act="limpiar">Quitar filtros</button></div>`;
      mas.hidden = true; return;
    }
    grid.innerHTML = rows.slice(0, pagina).map(celda).join('');
    mas.hidden = rows.length <= pagina;
    mas.textContent = `Mostrar más (${rows.length - pagina})`;
    cuerpo._rows = rows;
  }

  /* ───────── vista Buscar ───────── */
  function vistaBuscar(cuerpo) {
    const cnt = {};
    ESTADOS.forEach(([k]) => cnt[k] = CARDS.filter(c => cumple(c, k)).length);
    cuerpo.innerHTML = `
      <div class="exp-find">
        <span class="exp-lupa" aria-hidden="true">🔍</span>
        <input class="exp-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Busca por nombre, sección o número…" value="${esc(F.q)}" aria-label="Buscar láminas">
        <button type="button" class="exp-cls" data-act="borrar" aria-label="Borrar búsqueda" ${F.q ? '' : 'hidden'}>✕</button>
      </div>
      <div class="exp-grp" role="group" aria-label="Estado">
        ${ESTADOS.map(([k, t]) => `<button type="button" class="xchip ${F.estado === k ? 'on' : ''}" data-est="${k}">${t} <b>${cnt[k]}</b></button>`).join('')}
      </div>
      <div class="exp-grp" role="group" aria-label="Rareza">
        ${ORDEN_RAR.map(r => `<button type="button" class="xchip rar r-${r} ${F.rar.has(r) ? 'on' : ''}" data-rar="${r}">${'★'.repeat(RAR[r].stars)} ${RAR_CORTO[r]}</button>`).join('')}
      </div>
      <div class="exp-sel">
        <label><span>Sección</span><select class="exp-s1" aria-label="Sección">
          <option value="all">Todas las secciones</option>
          ${GROUPS.map((g, i) => `<option value="${i}" ${String(F.sec) === String(i) ? 'selected' : ''}>${i + 1}. ${esc(g.name)}</option>`).join('')}
        </select></label>
        <label><span>Ordenar</span><select class="exp-s2" aria-label="Ordenar por">
          ${ORDENES.map(([k, t]) => `<option value="${k}" ${F.orden === k ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
      </div>
      <div class="exp-info" aria-live="polite"></div>
      <div class="exp-grid"></div>
      <button type="button" class="exp-mas" data-act="mas" hidden></button>
      <p class="exp-pie">Toca una lámina para ir a su página en el álbum.</p>`;
    pagina = 60;
    pintarResultados(cuerpo);
  }

  /* ───────── vista Secciones ───────── */
  function vistaSecciones(cuerpo) {
    const {tot, ok} = progresoSecciones(), aqui = seccionActual();
    const completas = ok.filter((n, i) => n === tot[i]).length;
    cuerpo.innerHTML = `
      <p class="exp-res"><b>${completas}</b> de ${GROUPS.length} secciones completas · estás en la <b>${aqui + 1}</b></p>
      <div class="exp-mapa" role="group" aria-label="Mapa de secciones">
        ${GROUPS.map((g, i) => {
          const est = ok[i] === tot[i] ? 'full' : ok[i] > 0 ? 'part' : 'zero';
          return `<button type="button" class="xs ${est} ${i === aqui ? 'here' : ''}" data-g="${i}" title="${i + 1}. ${esc(g.name)} · ${ok[i]}/${tot[i]}" aria-label="${i + 1}. ${esc(g.name)}, ${ok[i]} de ${tot[i]}"><i class="emoji">${esc(g.icon || '★')}</i><small>${i + 1}</small></button>`;
        }).join('')}
      </div>
      <div class="exp-find">
        <span class="exp-lupa" aria-hidden="true">🔍</span>
        <input class="exp-q exp-sq" type="search" autocomplete="off" spellcheck="false" placeholder="Filtrar secciones…" value="${esc(F.sq)}" aria-label="Filtrar secciones">
        <button type="button" class="exp-cls" data-act="borrar-s" aria-label="Borrar" ${F.sq ? '' : 'hidden'}>✕</button>
      </div>
      <div class="exp-grp" role="group" aria-label="Mostrar">
        ${[['all', 'Todas'], ['inc', 'Incompletas'], ['full', 'Completas']].map(([k, t]) => `<button type="button" class="xchip ${F.sf === k ? 'on' : ''}" data-sf="${k}">${t}</button>`).join('')}
      </div>
      <div class="exp-lista"></div>`;
    pintarLista(cuerpo);
  }
  function pintarLista(cuerpo) {
    const {tot, ok} = progresoSecciones(), aqui = seccionActual(), q = norm(F.sq);
    const html = GROUPS.map((g, i) => {
      const full = ok[i] === tot[i];
      if (F.sf === 'inc' && full) return '';
      if (F.sf === 'full' && !full) return '';
      if (q && !norm(g.name + ' ' + g.sub + ' ' + (i + 1)).includes(q)) return '';
      const [a, b] = paginasDe(i);
      return `<button type="button" class="irow-x ${full ? 'done' : ''} ${i === aqui ? 'here' : ''}" data-g="${i}">
        <span class="ii emoji">${esc(g.icon || '★')}</span>
        <span class="it"><b>${i + 1}. ${esc(g.name)}</b><small>${esc(g.sub || '')} · pág. ${a}${b > a ? '–' + b : ''}</small><span class="ib"><i style="width:${tot[i] ? ok[i] / tot[i] * 100 : 0}%"></i></span></span>
        <em>${full ? '✔' : ok[i] + '/' + tot[i]}</em></button>`;
    }).join('');
    cuerpo.querySelector('.exp-lista').innerHTML = html || '<div class="exp-vacio"><i>🔎</i><b>Ninguna sección coincide</b></div>';
  }

  /* ───────── panel ───────── */
  function abrir(vista) {
    F.vista = vista || F.vista;
    showOverlay(`<div class="exp" role="dialog" aria-modal="true" aria-label="Explorar el álbum">
      <header class="exp-h">
        <nav class="exp-tabs" role="tablist">
          <button type="button" role="tab" data-v="buscar" class="${F.vista === 'buscar' ? 'on' : ''}">🔍 Buscar láminas</button>
          <button type="button" role="tab" data-v="secc" class="${F.vista === 'secc' ? 'on' : ''}">📖 Secciones</button>
        </nav>
        <button type="button" class="exp-x" data-close aria-label="Cerrar">✕</button>
      </header>
      <div class="exp-cuerpo"></div></div>`);
    const panel = ov.querySelector('.exp'), cuerpo = panel.querySelector('.exp-cuerpo');
    const montar = () => {
      panel.querySelectorAll('.exp-tabs button').forEach(b => { b.classList.toggle('on', b.dataset.v === F.vista); b.setAttribute('aria-selected', b.dataset.v === F.vista); });
      (F.vista === 'buscar' ? vistaBuscar : vistaSecciones)(cuerpo);
      cuerpo.scrollTop = 0;
    };
    montar();
    if (F.vista === 'buscar' && !touchy()) setTimeout(() => cuerpo.querySelector('.exp-q')?.focus(), 60);

    const ir = async (fn) => { closeOverlay(); await fn(); };
    ov.onclick = async e => {
      if (e.target === ov || e.target.closest('[data-close]')) return closeOverlay();
      const t = e.target;
      const v = t.closest('[data-v]'); if (v) { F.vista = v.dataset.v; return montar(); }
      const est = t.closest('[data-est]'); if (est) { F.estado = est.dataset.est; pagina = 60; return vistaBuscar(cuerpo); }
      const rar = t.closest('[data-rar]'); if (rar) { const r = rar.dataset.rar; F.rar.has(r) ? F.rar.delete(r) : F.rar.add(r); rar.classList.toggle('on'); pagina = 60; return pintarResultados(cuerpo); }
      const act = t.closest('[data-act]')?.dataset.act;
      if (act === 'borrar') { F.q = ''; return vistaBuscar(cuerpo); }
      if (act === 'borrar-s') { F.sq = ''; return vistaSecciones(cuerpo); }
      if (act === 'mas') { pagina += 60; const y = cuerpo.scrollTop; pintarResultados(cuerpo); cuerpo.scrollTop = y; return; }
      if (act === 'limpiar') { F.q = ''; F.estado = 'all'; F.rar.clear(); F.sec = 'all'; return vistaBuscar(cuerpo); }
      const sf = t.closest('[data-sf]'); if (sf) { F.sf = sf.dataset.sf; cuerpo.querySelectorAll('[data-sf]').forEach(b => b.classList.toggle('on', b === sf)); return pintarLista(cuerpo); }
      const g = t.closest('[data-g]');
      if (g) {   // saltar a una sección (con su pantalla de capítulo, como el índice de la portada)
        const i = +g.dataset.g;
        return ir(async () => { chapOn = true; lastChap = -1; await gotoPage(GROUPS[i].first, false); window.onRender && window.onRender(); });
      }
      const xi = t.closest('.xi');
      if (xi) {
        const c = CARDS[+xi.dataset.id];
        return ir(async () => {
          await gotoPage(c.page, true);
          setTimeout(() => { const sl = $(`.slot[data-id="${c.id}"]`); if (sl) { sl.classList.add('found'); setTimeout(() => sl.classList.remove('found'), 2600); } }, 380);
        });
      }
    };
    ov.oninput = e => {
      if (e.target.matches('.exp-q:not(.exp-sq)')) { F.q = e.target.value; pagina = 60; cuerpo.querySelector('[data-act="borrar"]').hidden = !F.q; pintarResultados(cuerpo); }
      else if (e.target.matches('.exp-sq')) { F.sq = e.target.value; cuerpo.querySelector('[data-act="borrar-s"]').hidden = !F.sq; pintarLista(cuerpo); }
    };
    ov.onchange = e => {
      if (e.target.matches('.exp-s1')) { F.sec = e.target.value; pagina = 60; pintarResultados(cuerpo); }
      else if (e.target.matches('.exp-s2')) { F.orden = e.target.value; pagina = 60; pintarResultados(cuerpo); }
    };
  }
  window.abrirExplorar = abrir;

  /* ───────── puntos de entrada ───────── */
  const lupa = document.getElementById('listBtn');
  if (lupa) { lupa.textContent = '🔍'; lupa.title = 'Buscar y filtrar láminas'; lupa.setAttribute('aria-label', 'Buscar y filtrar láminas'); lupa.onclick = () => abrir('buscar'); }

  // botón ☰ junto a las pestañas
  const tabs = document.getElementById('tabs');
  if (tabs && !document.getElementById('tabsBar')) {
    const barra = document.createElement('div');
    barra.id = 'tabsBar';
    const b = document.createElement('button');
    b.id = 'secBtn'; b.type = 'button'; b.title = 'Índice de secciones'; b.setAttribute('aria-label', 'Índice de secciones');
    b.innerHTML = '<span aria-hidden="true">☰</span><small>Índice</small>';
    b.onclick = () => abrir('secc');
    tabs.parentNode.insertBefore(barra, tabs);
    barra.append(b, tabs);
  }

  // «Página X de Y» abre el índice y bajo él hay una barra para saltar de página
  const info = document.getElementById('pageInfo');
  if (info) {
    info.classList.add('pi-link'); info.setAttribute('role', 'button'); info.tabIndex = 0;
    info.title = 'Ir a otra sección';
    info.onclick = () => abrir('secc');
    info.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir('secc'); } };

    const scrub = document.createElement('div');
    scrub.id = 'scrub';
    scrub.innerHTML = '<output class="sc-tip" hidden></output><input type="range" min="0" step="1" value="0" aria-label="Ir a la página">';
    info.insertAdjacentElement('afterend', scrub);
    const rango = scrub.querySelector('input'), tip = scrub.querySelector('.sc-tip');
    const primera = () => single() ? view : view * 2;
    const sincronizar = () => {
      const max = Math.max(0, bookPageCount() - 1);
      rango.max = max;
      if (document.activeElement !== rango || !scrub.classList.contains('arr')) rango.value = Math.min(primera(), max);
      rango.style.setProperty('--p', (max ? rango.value / max * 100 : 0) + '%');
      const sec = seccionActual();
      rango.setAttribute('aria-valuetext', `Página ${+rango.value + 1} de ${max + 1} · ${GROUPS[sec]?.name || ''}`);
    };
    const etiqueta = () => {
      const p = +rango.value, g = PAGES[Math.min(p, PAGES.length - 1)]?.g ?? GROUPS.length - 1;
      tip.hidden = false;
      tip.innerHTML = `<b>${esc(GROUPS[g]?.name || '')}</b><span>Pág. ${p + 1}</span>`;
      const max = +rango.max || 1;
      tip.style.left = `calc(${p / max * 100}% + ${(0.5 - p / max) * 22}px)`;
      rango.style.setProperty('--p', p / max * 100 + '%');
    };
    rango.addEventListener('pointerdown', () => scrub.classList.add('arr'));
    rango.addEventListener('input', () => { scrub.classList.add('arr'); etiqueta(); });
    const soltar = () => {
      if (!scrub.classList.contains('arr')) return;
      scrub.classList.remove('arr');
      tip.hidden = true;
      const p = +rango.value;
      if (p !== primera()) gotoPage(p, false);
    };
    rango.addEventListener('change', soltar);
    rango.addEventListener('pointerup', () => setTimeout(soltar, 0));
    rango.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End' || e.key.startsWith('Page')) scrub.classList.add('arr'); });
    new MutationObserver(() => { sincronizar(); centrarPestana(); }).observe(info, {childList: true, characterData: true, subtree: true});
    sincronizar();
  }

  // la pestaña de la sección actual siempre queda a la vista
  function centrarPestana() {
    const t = document.querySelector('#tabs .tab.on');
    if (!t || !tabs) return;
    const x = tabs.scrollLeft + t.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - t.offsetWidth) / 2;
    tabs.scrollTo({left: Math.max(0, x), behavior: 'smooth'});
  }
  setTimeout(centrarPestana, 400);
})();
