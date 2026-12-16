'use strict';

window.albumAccount = (() => {
  const button = document.querySelector('#cuentaBtn');
  const linkButton = document.querySelector('#vincularAlbum');
  const dialog = document.querySelector('#cuentaDialog');
  const form = document.querySelector('#cuentaForm');
  const googleButton = document.querySelector('#cuentaGoogle');
  const title = document.querySelector('#cuentaTitulo');
  const detail = document.querySelector('#cuentaDetalle');
  const status = document.querySelector('#cuentaEstado');
  const actions = document.querySelector('#cuentaAcciones');
  const slot = new URLSearchParams(location.search);
  const guestKey = 'pressstart-v1';
  const accountKey = 'pressstart-cuenta';
  const enabled = window.FB_CONFIG && !slot.has('local') && !slot.get('slot');
  const registrationEnabled = window.ALBUM_ACCOUNTS_ENABLED === true;
  form.querySelector('fieldset').disabled = !registrationEnabled;
  let servicesPromise, active, record, pending, write, timer, failed, blocked, observed = 0;
  let mode, retrySave, locked = false, waiting = false;
  const read = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
  const put = (storage, key, value) => { try { storage.setItem(key, value); } catch {} };
  const clear = (storage, key) => { try { storage.removeItem(key); } catch {} };
  const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };
  const draftKey = () => accountKey + ':pendiente:' + active.uid;
  const migrationKey = uid => accountKey + ':vincular:' + uid;
  const validSave = value => {
    const data = parse(value);
    return data && !Array.isArray(data) && [1, 2].includes(data.v) && typeof data.owned === 'object';
  };

  function services() {
    if (!servicesPromise) {
      const root = 'https://www.gstatic.com/firebasejs/10.14.1/';
      servicesPromise = Promise.all([
        import(root + 'firebase-app.js'), import(root + 'firebase-auth.js'), import(root + 'firebase-database.js')
      ]).then(async ([appApi, A, D]) => {
        const app = appApi.initializeApp(window.FB_CONFIG);
        const auth = A.getAuth(app);
        await auth.authStateReady();
        return {A, D, auth, db: D.getDatabase(app)};
      }).catch(error => {
        servicesPromise = null;
        throw error;
      });
    }
    return servicesPromise;
  }

  const timeout = (work, ms = 10000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });

  function label(state, text) {
    button.dataset.sync = state;
    button.title = text;
    button.setAttribute('aria-label', text);
    showSaveStatus();
  }

  function showSaveStatus() {
    if (mode !== 'account') return;
    status.textContent = !pending
      ? (record ? 'Partida guardada en la nube.' : 'Guardado automático activo.')
      : !navigator.onLine ? 'Cambios pendientes. Se guardarán al volver la conexión.'
      : failed ? 'Quedan cambios por guardar. Puedes reintentar.'
      : 'Guardando en la nube…';
    if (retrySave) retrySave.hidden = !pending || !failed || !navigator.onLine;
  }

  function reference({D, db}, uid) {
    return D.ref(db, 'ps/albumSaves/' + uid); // separado de Chile
  }

  function save(data) {
    if (!active) return;
    if (data === (pending ?? record?.data)) return;
    pending = data;
    put(sessionStorage, draftKey(), JSON.stringify({revision: record?.revision || 0, data}));
    if (blocked) return;
    label('pending', 'Mi cuenta · Guardando partida');
    if (!timer && !write) timer = setTimeout(() => {
      timer = undefined;
      flush().catch(() => {});
    }, 250);
  }

  async function flush() {
    if (!active) return;
    if (blocked) throw new Error('conflict');
    if (timer) { clearTimeout(timer); timer = undefined; }
    if (write) return write;
    if (!pending) return;
    failed = false;
    label('pending', 'Mi cuenta · Guardando partida');
    const run = async () => {
      const net = await services();
      const ref = reference(net, active.uid);
      while (pending && !blocked) {
        const data = pending;
        const revision = record?.revision || 0;
        const next = {revision: revision + 1, data};
        // Prime the SDK cache before comparing an existing revision.
        const current = (await net.D.get(ref)).val();
        if ((current?.revision || 0) !== revision) {
          conflict();
          throw new Error('conflict');
        }
        const result = await net.D.runTransaction(ref, previous => {
          if ((previous?.revision || 0) !== revision) return;
          return next;
        }, {applyLocally: false});
        if (!result.committed) {
          conflict();
          throw new Error('conflict');
        }
        record = next;
        if (pending === data) {
          pending = undefined;
          clear(sessionStorage, draftKey());
        } else {
          put(sessionStorage, draftKey(), JSON.stringify({revision: next.revision, data: pending}));
        }
      }
      if (blocked) throw new Error('conflict');
      failed = false;
      label('saved', 'Mi cuenta · Partida guardada en la nube');
    };
    write = run().catch(error => {
      if (!blocked) {
        failed = true;
        label('error', 'Mi cuenta · Guardado pendiente');
      }
      throw error;
    }).finally(() => {
      write = undefined;
      if (observed > (record?.revision || 0)) conflict();
    });
    return write;
  }

  function conflict() {
    if (blocked) return;
    blocked = true;
    label('error', 'Mi cuenta · Partida actualizada en otro dispositivo');
    show('conflict');
  }

  function action(text, handler) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'btn ghost';
    control.textContent = text;
    control.onclick = () => task(handler);
    actions.append(control);
    return control;
  }

  function show(view) {
    mode = view;
    status.textContent = '';
    actions.replaceChildren();
    retrySave = undefined;
    form.hidden = !['login', 'register', 'recover'].includes(view);
    locked = ['loading', 'unavailable', 'conflict'].includes(view);
    // Mientras se busca la partida no se abre ninguna ventana: lo cuenta la pantalla de carga.
    if (view === 'loading') {
      if (dialog.open) dialog.close();
      window.albumCarga?.avance(.3, 'Buscando tu partida en la nube…');
      return;
    }
    title.textContent = {
      login: 'Entrar al álbum', register: 'Crear cuenta', recover: 'Recuperar contraseña',
      account: 'Mi cuenta', tradegoogle:'Entrar con Google', unavailable: 'Partida en la nube',
      conflict: 'Partida actualizada'
    }[view];
    if (view === 'unavailable') {
      detail.textContent = 'No se pudo cargar tu partida. Reintenta cuando tengas conexión o cierra sesión para entrar como invitado.';
      action('Reintentar', () => location.reload());
      action('Cerrar sesión', signOut);
    }
    if (view === 'conflict') {
      detail.textContent = 'Otro navegador guardó cambios. Carga la versión de la nube para seguir jugando.';
      if (pending) {
        detail.textContent += ' Puedes descargar los cambios de esta pestaña antes de cargarla.';
        action('Descargar respaldo local', downloadDraft);
      }
      action('Cargar partida de la nube', () => {
        if (pending && !confirm('¿Cargar la partida de la nube y descartar los cambios pendientes de esta pestaña?')) return;
        clear(sessionStorage, draftKey());
        pending = undefined;
        location.reload();
      });
    }
    if (view === 'tradegoogle') {
      detail.textContent = 'Los perfiles nuevos de Intercambio y Subastas necesitan una cuenta de Google. Tu partida de este navegador se puede conservar.';
      if (registrationEnabled) {
        action('Continuar con Google', () => tradeSignIn(true));
        if (!active) action('Ya tengo un álbum asociado a Google', () => tradeSignIn(false));
      } else status.textContent = 'El acceso con Google no está disponible por ahora.';
    }
    if (view === 'account') {
      detail.textContent = active.email;
      retrySave = action('Reintentar guardado', async () => {
        try { await timeout(flush()); }
        finally { showSaveStatus(); }
      });
      showSaveStatus();
      action('Cerrar sesión', signOut);
    }
    if (!form.hidden) {
      if (!registrationEnabled) status.textContent = 'El acceso con cuenta se habilitará cuando se active el guardado en la nube.';
      const password = form.elements.password;
      const recovering = view === 'recover';
      const registering = view === 'register';
      googleButton.hidden = recovering;
      googleButton.textContent = registering ? 'Vincular con Google' : 'Continuar con Google';
      // Prepare the anonymous user before the click that opens Google's popup.
      if (registering && registrationEnabled) services().then(anonymous).catch(() => {});
      document.querySelector('#cuentaClave').hidden = recovering;
      password.disabled = recovering;
      password.minLength = registering ? 6 : 0;
      password.autocomplete = registering ? 'new-password' : 'current-password';
      password.value = '';
      document.querySelector('#cuentaEnviar').textContent = recovering ? 'Enviar correo' : registering ? 'Crear cuenta' : 'Entrar';
      detail.textContent = recovering ? 'Te enviaremos un enlace para cambiar tu contraseña.' : registering ?
        'Vincula la partida de este navegador y ábrela desde otros equipos.' :
        'Abre tu álbum con Google o con tu correo y contraseña.';
      if (view !== 'login') action('Volver a entrar', () => show('login'));
      else {
        action('Crear cuenta con esta partida', () => show('register'));
        action('Olvidé mi contraseña', () => show('recover'));
      }
    }
    if (!locked) action('Cerrar', () => dialog.close());
    if (!dialog.open) dialog.showModal();
  }

  function downloadDraft() {
    const a = document.createElement('a');
    const bytes = new TextEncoder().encode(pending);
    const encoded = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
    const url = URL.createObjectURL(new Blob(['CHILE2:' + encoded], {type: 'text/plain'}));
    a.href = url;
    a.download = 'pressstart-respaldo.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function start() {
    if (!enabled) return null;
    if (!registrationEnabled) {
      button.hidden = false;
      return null;
    }
    const hadAccount = !!read(localStorage, accountKey);
    if (hadAccount) show('loading');
    let net;
    try {
      net = await timeout(services(), hadAccount ? 10000 : 3500);
      const user = net.auth.currentUser;
      if (!user || user.isAnonymous) {
        clear(localStorage, accountKey);
        if (dialog.open && locked) dialog.close();
        locked = false;
        watchAuth(net, null);
        return null;
      }
      active = user;
      put(localStorage, accountKey, user.uid);
      show('loading');
      const ref = reference(net, user.uid);
      record = (await timeout(net.D.get(ref))).val();
      if (record && (!validSave(record.data) || !Number.isSafeInteger(record.revision))) throw new Error('save');
      const migration = parse(read(localStorage, migrationKey(user.uid)));
      const draft = parse(read(sessionStorage, draftKey()));
      if (record && draft && draft.revision !== record.revision && draft.data !== record.data) {
        pending = draft.data;
        conflict();
        return false;
      }
      if (draft && validSave(draft.data) && draft.data !== record?.data) {
        pending = draft.data;
        await timeout(flush());
      } else if (migration && validSave(migration.data) && !record) {
        save(migration.data);
        await timeout(flush());
      }
      if (migration && record?.data === migration.data && read(localStorage, guestKey) === migration.original) {
        clear(localStorage, guestKey);
      }
      clear(localStorage, migrationKey(user.uid));
      dialog.close();
      locked = false;
      label('saved', 'Mi cuenta · Partida en la nube');
      net.D.onValue(ref, snapshot => {
        observed = Math.max(observed, snapshot.val()?.revision || 0);
        if (!write && observed > (record?.revision || 0)) conflict();
      }, () => label('error', 'Mi cuenta · Guardado pendiente'));
      watchAuth(net, user.uid);
      return record?.data ?? null;
    } catch {
      if (hadAccount || active) {
        if (!blocked) show('unavailable');
        return false;
      }
      services().then(late => watchAuth(late, null)).catch(() => {});
      return null;
    } finally {
      button.hidden = false;
    }
  }

  function watchAuth(net, uid) {
    net.A.onAuthStateChanged(net.auth, user => {
      if (!waiting && (user && !user.isAnonymous ? user.uid : null) !== uid) location.reload();
    });
  }

  async function signOut() {
    const {A, auth} = await timeout(services());
    if (active && pending && !locked) await timeout(flush());
    await A.signOut(auth);
    clear(localStorage, accountKey);
    location.reload();
  }

  function message(code) {
    const errors = {
      'auth/invalid-credential': 'Revisa tu correo y contraseña.',
      'auth/wrong-password': 'Revisa tu correo y contraseña.',
      'auth/user-not-found': 'Revisa tu correo y contraseña.',
      'auth/email-already-in-use': 'Este correo ya tiene una cuenta. Entra con ella o recupera tu contraseña.',
      'auth/credential-already-in-use': 'Esa cuenta de Google ya está vinculada a otro álbum. Puedes abrirlo desde Entrar al álbum.',
      'auth/account-exists-with-different-credential': 'Ese correo ya tiene una cuenta. Entra con el método que usaste al crearla.',
      'auth/popup-closed-by-user': 'Cerraste la ventana de Google. Puedes volver a intentar.',
      'auth/popup-blocked': 'Permite ventanas emergentes para el álbum y vuelve a intentar.',
      'auth/unauthorized-domain': 'Este sitio aún no está autorizado para iniciar sesión con Google.',
      'auth/weak-password': 'Usa una contraseña de al menos 6 caracteres.',
      'auth/operation-not-allowed': 'Ese método de acceso todavía no está habilitado.',
      'auth/too-many-requests': 'Hubo demasiados intentos. Prueba más tarde.'
    };
    return errors[code] || 'No se pudo completar. Revisa tu conexión y vuelve a intentar.';
  }

  async function task(work) {
    if (waiting) return;
    waiting = true;
    status.textContent = '';
    dialog.setAttribute('aria-busy', 'true');
    dialog.querySelectorAll('button').forEach(control => { control.disabled = true; });
    try { await work(); }
    catch (error) {
      if (!blocked && mode === 'account' && pending) showSaveStatus();
      else if (!blocked) status.textContent = message(error.code);
    }
    finally {
      waiting = false;
      dialog.removeAttribute('aria-busy');
      dialog.querySelectorAll('button').forEach(control => { control.disabled = false; });
    }
  }

  async function linkGuest(net, link) {
    const guest = await anonymous(net);
    if (!guest.isAnonymous) return guest;
    const key = migrationKey(guest.uid);
    const original = read(localStorage, guestKey);
    const local = parse(original);
    if (local) {
      const legacy = parse(read(localStorage, 'pressstart-regalos'));
      local.gifts = {...legacy, ...local.gifts};
      localStorage.setItem(key, JSON.stringify({original, data: JSON.stringify(local)}));
    }
    try {
      const {user} = await link(guest);
      return user;
    } catch (error) {
      clear(localStorage, key);
      throw error;
    }
  }

  function openAccount(user) {
    put(localStorage, accountKey, user.uid);
    location.reload();
  }

  let tradeDestination = 'list';
  function tradeGoogle(view) {
    tradeDestination = view === 'au' ? 'au' : 'list';
    show('tradegoogle');
  }
  async function tradeSignIn(linking) {
    const net = await timeout(services());
    const {A,auth} = net;
    const provider = new A.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    let user;
    if (!linking) user=(await A.signInWithPopup(auth,provider)).user;
    else if (auth.currentUser && !auth.currentUser.isAnonymous) {
      if (pending) await timeout(flush());
      if (auth.currentUser.providerData.some(p=>p.providerId==='google.com')) {
        user=(await A.reauthenticateWithPopup(auth.currentUser,provider)).user;
      } else user=(await A.linkWithPopup(auth.currentUser,provider)).user;
    } else user=await linkGuest(net,guest=>A.linkWithPopup(guest,provider));
    await user.getIdToken(true);
    put(sessionStorage,'pressstart-volver-intercambio',tradeDestination);
    openAccount(user);
  }

  googleButton.onclick = () => {
    if (!registrationEnabled || !['login', 'register'].includes(mode)) return;
    const linking = mode === 'register';
    task(async () => {
      const net = await timeout(services());
      const {A, auth} = net;
      const provider = new A.GoogleAuthProvider();
      provider.setCustomParameters({prompt: 'select_account'});
      const user = linking
        ? await linkGuest(net, guest => A.linkWithPopup(guest, provider))
        : (await A.signInWithPopup(auth, provider)).user;
      openAccount(user);
    });
  };

  form.onsubmit = event => {
    event.preventDefault();
    if (!registrationEnabled) return;
    const view = mode;
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    task(async () => {
      const {A, auth} = await timeout(services());
      if (view === 'recover') {
        await A.sendPasswordResetEmail(auth, email).catch(error => {
          if (error.code !== 'auth/user-not-found') throw error;
        });
        status.textContent = 'Si el correo tiene cuenta, recibirás el enlace para recuperar tu contraseña.';
        return;
      }
      const user = view === 'register'
        ? await linkGuest({A, auth}, guest => A.linkWithCredential(guest, A.EmailAuthProvider.credential(email, password)))
        : (await A.signInWithEmailAndPassword(auth, email, password)).user;
      openAccount(user);
    });
  };

  let anonymousWork;
  async function anonymous({A, auth}) {
    if (auth.currentUser) return auth.currentUser;
    if (!anonymousWork) anonymousWork = A.signInAnonymously(auth).then(result => result.user)
      .finally(() => { anonymousWork = null; });
    return anonymousWork;
  }

  button.onclick = () => show(active ? 'account' : 'login');
  linkButton.onclick = () => show('register');
  dialog.addEventListener('cancel', event => { if (locked || waiting) event.preventDefault(); });
  addEventListener('offline', showSaveStatus);
  addEventListener('online', () => {
    showSaveStatus();
    if (pending && !blocked) flush().catch(() => {});
  });
  addEventListener('beforeunload', event => {
    if (pending && !waiting && !blocked) event.preventDefault();
  });
  return {
    start, services, anonymous, save, flush, tradeGoogle,
    offerLink(alias) { linkButton.hidden = !enabled || !!active || !alias; },
    get active() { return !!active; },
    get paused() { return blocked; }
  };
})();

/* El teléfono puede reabrir una pestaña con la página antigua guardada y mezclar estilos viejos
   con código nuevo. Si ya hay otra versión publicada, se recarga una sola vez antes de partir. */
async function albumAlDia() {
  try {
    const corte = new AbortController();
    setTimeout(() => corte.abort(), 3000);
    const respuesta = await fetch(location.pathname, {cache: 'no-store', signal: corte.signal});
    if (!respuesta.ok) return true;
    const publicados = [...(await respuesta.text()).matchAll(/(?:href|src)="([^"]+[?]v=[^"]+)"/g)].map(m => m[1]);
    const selector = 'link[href*="?v="], script[src*="?v="]';
    const aqui = new Set([...document.querySelectorAll(selector), ...document.querySelector('#albumScripts').content.querySelectorAll(selector)]
      .map(el => el.getAttribute('href') || el.getAttribute('src')));
    const nuevos = publicados.filter(ruta => !aqui.has(ruta)).join(' ');
    if (!nuevos || sessionStorage.getItem('pressstart-recarga') === nuevos) return true;
    sessionStorage.setItem('pressstart-recarga', nuevos);
    location.reload();
    return false;
  } catch {
    return true;
  }
}

(async () => {
  if (!await albumAlDia()) return;
  const data = await window.albumAccount.start();
  if (data === false) return;
  window.albumCloudSave = data;
  const entradas = document.querySelector('#albumScripts').content.querySelectorAll('script');
  let cargados = 0;
  window.albumCarga?.avance(.45, 'Pegando las láminas…');
  const uno = () => {
    cargados++;
    window.albumCarga?.avance(.45 + .55 * cargados / entradas.length);
    if (cargados === entradas.length) window.albumCarga?.listo();
  };
  for (const entry of entradas) {
    const script = document.createElement('script');
    script.src = entry.getAttribute('src');
    script.async = false;
    script.onload = script.onerror = uno;
    document.body.append(script);
  }
})();
