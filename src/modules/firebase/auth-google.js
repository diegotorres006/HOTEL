/* ==========================================================================
   HOTEL NORTE — AUTENTICACIÓN CON GOOGLE Y CONTROL DE ACCESO AUTORIZADO
   Archivo: src/modules/firebase/auth-google.js
   Protege Cloud Firestore permitiendo únicamente cuentas Google autorizadas.
   ========================================================================== */

let _usuariosGoogleAutorizadosCache = [];
let _authListenerRegistrado = false;
let _ultimoCallbackArranqueApp = null;
let _correoVisitanteDemo = '';

function obtenerEmpleadosDemoDefault() {
  const turnoSup = typeof TURNOS_HOTEL_NORTE !== 'undefined' ? TURNOS_HOTEL_NORTE.SUPERVISION : 'Supervisión';
  const turnoMan = typeof TURNOS_HOTEL_NORTE !== 'undefined' ? TURNOS_HOTEL_NORTE.MANANA : 'Mañana (08:00 – 13:00)';
  return [
    { id: 901, nombre: 'Administradora Demo', cargo: 'Administración', pin: '0000', turno: turnoSup, color: 'bg-purple-900', tarifaHora: 0, asistenciaDiaria: {}, actividadesDiarias: {}, anticipos: [] },
    { id: 902, nombre: 'Recepcionista Demo', cargo: 'Recepcionista', pin: '1234', turno: turnoMan, color: 'bg-slate-800', tarifaHora: 4, asistenciaDiaria: {}, actividadesDiarias: {}, anticipos: [] }
  ];
}

function actualizarBannerModoDemo(activo, correoVisitante = '') {
  const banner = document.getElementById('banner-modo-demo');
  if (!banner) return;
  banner.classList.toggle('hidden', !activo);
  if (!activo) return;
  const lblInfo = document.getElementById('banner-demo-info');
  if (lblInfo) {
    const sufijoCorreo = correoVisitante ? ` (${correoVisitante})` : '';
    lblInfo.innerText = `Vista de prueba aislada${sufijoCorreo} — tus cambios NO afectan los datos reales del hotel · PIN Demo: 0000 (Admin) / 1234 (Recepción)`;
  }
}

function desactivarModoDemoAislado() {
  _correoVisitanteDemo = '';
  if (typeof establecerModoDemoAislado === 'function') {
    establecerModoDemoAislado(false);
  }
  actualizarBannerModoDemo(false);
}

function activarModoDemoAislado(correoVisitante = '') {
  const bridge = typeof window !== 'undefined' ? window.HotelNorteFirestore : null;
  if (bridge && typeof bridge.desuscribirListenersFirestore === 'function') {
    bridge.desuscribirListenersFirestore();
  }
  _correoVisitanteDemo = String(correoVisitante || '').trim();
  if (typeof establecerModoDemoAislado === 'function') {
    establecerModoDemoAislado(true);
  }

  // Cargar estado 100% aislado desde el prefijo `hotel_norte_demo_` (NUNCA desde `hotel_norte_` ni Firestore)
  const habsDefaultDemo = typeof DISTRIBUCION_HOTEL_NORTE !== 'undefined' ? DISTRIBUCION_HOTEL_NORTE : [];
  const barDefaultDemo = (typeof PRODUCTOS_BAR_DEFAULT !== 'undefined' ? PRODUCTOS_BAR_DEFAULT : []).map(p => ({ ...p, stock: 10 }));
  const cajasDefaultDemo = typeof CONFIG_CAJAS_DEFAULT !== 'undefined' ? CONFIG_CAJAS_DEFAULT : { fondoFijoHospedaje: 30, fondoFijoBar: 3 };

  if (typeof habitacionesConfig !== 'undefined') habitacionesConfig = cargarStorage('habitaciones_config', habsDefaultDemo);
  if (typeof configCajas !== 'undefined') configCajas = cargarStorage('config_cajas', cajasDefaultDemo);
  if (typeof cuadresAdmin !== 'undefined') cuadresAdmin = cargarStorage('cuadres_admin', []);
  if (typeof empleados !== 'undefined') empleados = cargarStorage('empleados', obtenerEmpleadosDemoDefault());
  if (typeof productosBar !== 'undefined') productosBar = cargarStorage('productos_bar', barDefaultDemo);
  if (typeof registrosDiarios !== 'undefined') registrosDiarios = cargarStorage('registros_diarios', {});
  if (typeof baseHistoricaHuespedes !== 'undefined') baseHistoricaHuespedes = cargarStorage('huespedes_db', []);
  if (typeof turnosHistoricos !== 'undefined') turnosHistoricos = cargarStorage('turnos_historicos', []);
  if (typeof ventasBar !== 'undefined') ventasBar = cargarStorage('ventas_bar', []);
  if (typeof reservasBooking !== 'undefined') reservasBooking = cargarStorage('reservas_booking', []);
  if (typeof sesionActiva !== 'undefined') sesionActiva = cargarStorage('sesion_activa', null);

  if (typeof window !== 'undefined') window._pinValidadoEnEstaCarga = false;
  actualizarUIEstadoCloud('demo', 'Modo Demo Aislado (Sin acceso a datos reales)');
  mostrarOverlayGoogleAuth(false);
  actualizarBannerModoDemo(true, _correoVisitanteDemo);

  const cb = _ultimoCallbackArranqueApp || (typeof finalizarArranqueAplicacion === 'function' ? finalizarArranqueAplicacion : null);
  if (typeof cb === 'function') cb();
  return true;
}

function entrarModoDemoSinLogin() {
  return activarModoDemoAislado('');
}

function reiniciarDatosDemoAislado() {
  if (typeof esModoDemoAislado === 'function' && !esModoDemoAislado()) return false;
  try {
    const pref = typeof STORAGE_DEMO_PREFIX !== 'undefined' ? STORAGE_DEMO_PREFIX : 'hotel_norte_demo_';
    const claves = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(pref)) claves.push(k);
    }
    claves.forEach(k => localStorage.removeItem(k));
  } catch (e) {}
  return activarModoDemoAislado(_correoVisitanteDemo);
}

async function abrirAccesoHotelDesdeDemo() {
  const bridge = typeof window !== 'undefined' ? window.HotelNorteFirestore : null;
  const inst = bridge && typeof bridge.asegurarInstanciasFirebase === 'function' ? bridge.asegurarInstanciasFirebase() : null;
  desactivarModoDemoAislado();
  if (inst && inst.auth && inst.auth.currentUser) {
    await inst.sdk.signOut(inst.auth).catch(() => {});
  }
  mostrarOverlayGoogleAuth(true);
}

function esModoPruebasLecturaAbierta() {
  return typeof FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA !== 'undefined' && FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA === true;
}

function esNavegadorEmbebidoInApp() {
  if (typeof navigator === 'undefined') return false;
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|Twitter|Snapchat/i.test(navigator.userAgent || '');
}

function obtenerEmailEfectivoUsuarioGoogle(user) {
  if (!user) return '';
  const directo = normalizarEmailFirestore(user.email || '');
  if (directo) return directo;
  if (Array.isArray(user.providerData)) {
    const conEmail = user.providerData.find(p => p && p.email);
    if (conEmail && conEmail.email) return normalizarEmailFirestore(conEmail.email);
  }
  const uid = String(user.uid || '').trim();
  if (typeof FIREBASE_HOTEL_AUTHORIZED_UID !== 'undefined' && uid && uid === FIREBASE_HOTEL_AUTHORIZED_UID) {
    return normalizarEmailFirestore(typeof FIREBASE_HOTEL_AUTHORIZED_EMAIL !== 'undefined' ? FIREBASE_HOTEL_AUTHORIZED_EMAIL : 'hotelnortecuenca@gmail.com');
  }
  if (typeof FIREBASE_OWNER_ADMIN_UID !== 'undefined' && uid && uid === FIREBASE_OWNER_ADMIN_UID) {
    return normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL);
  }
  return '';
}

function actualizarMensajeAuthGoogle(texto, esError = false) {
  const el = document.getElementById('google-auth-estado');
  if (!el) return;
  el.textContent = texto || '';
  el.classList.toggle('hidden', !texto);
  el.className = esError
    ? 'text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-center font-medium'
    : 'text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-center font-medium';
}

function mostrarOverlayGoogleAuth(mostrar, errorTexto = '') {
  const modal = document.getElementById('pantalla-google-auth');
  const loginPin = document.getElementById('pantalla-login');
  const app = document.getElementById('app-principal');
  const btnSalir = document.getElementById('btn-cambiar-cuenta-google');
  const btnVolverPruebas = document.getElementById('btn-cerrar-google-auth-pruebas');
  const bridge = typeof window !== 'undefined' ? window.HotelNorteFirestore : null;
  const inst = bridge && typeof bridge.asegurarInstanciasFirebase === 'function' ? bridge.asegurarInstanciasFirebase() : null;
  const hayUsuarioGoogle = Boolean(inst && inst.auth && inst.auth.currentUser);
  const sesionCloudActiva = Boolean(hayUsuarioGoogle && bridge && bridge.estaListo && bridge.estaListo());

  if (modal) modal.classList.toggle('hidden', !mostrar);
  if (loginPin && mostrar && !esModoPruebasLecturaAbierta()) {
    loginPin.classList.add('hidden');
  }
  if (app) {
    const esMovilMonitor = Boolean(typeof window !== 'undefined' && window.HotelNorteMobile && window.HotelNorteMobile.esMovil());
    if (esMovilMonitor && sesionCloudActiva) {
      window._pinValidadoEnEstaCarga = true;
    }
    const pinOk = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && typeof window !== 'undefined' && window._pinValidadoEnEstaCarga);
    app.classList.toggle('hidden', mostrar || (!pinOk && !esMovilMonitor));
  }
  if (btnSalir) btnSalir.classList.toggle('hidden', !errorTexto && !hayUsuarioGoogle);
  if (btnVolverPruebas) {
    const puedeCerrar = esModoPruebasLecturaAbierta() || sesionCloudActiva;
    btnVolverPruebas.classList.toggle('hidden', !puedeCerrar);
    if (!esModoPruebasLecturaAbierta() && sesionCloudActiva) {
      btnVolverPruebas.innerText = 'Volver al sistema';
    }
  }

  if (errorTexto) actualizarMensajeAuthGoogle(errorTexto, true);
  else if (mostrar) {
    const emailActivo = hayUsuarioGoogle ? obtenerEmailEfectivoUsuarioGoogle(inst.auth.currentUser) : '';
    actualizarMensajeAuthGoogle(
      sesionCloudActiva
        ? `Sesión Google activa: ${emailActivo || 'Hotel Norte'}`
        : 'Inicie sesión con su cuenta Google autorizada de Hotel Norte para acceder al sistema.',
      false
    );
  }
}

function abrirPortalGoogleOpcional() {
  mostrarOverlayGoogleAuth(true);
}

function cerrarPortalGoogleOpcional() {
  const bridge = typeof window !== 'undefined' ? window.HotelNorteFirestore : null;
  const inst = bridge && typeof bridge.asegurarInstanciasFirebase === 'function' ? bridge.asegurarInstanciasFirebase() : null;
  const sesionCloudActiva = Boolean(inst && inst.auth && inst.auth.currentUser && bridge && bridge.estaListo && bridge.estaListo());
  if (!esModoPruebasLecturaAbierta() && !sesionCloudActiva) return;
  mostrarOverlayGoogleAuth(false);
  const pinOk = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && typeof window !== 'undefined' && window._pinValidadoEnEstaCarga);
  if (!pinOk) {
    const loginPin = document.getElementById('pantalla-login');
    if (loginPin) loginPin.classList.remove('hidden');
  }
}

function actualizarBadgeUsuarioGoogle(user) {
  const emailEf = obtenerEmailEfectivoUsuarioGoogle(user);
  const lbl = document.getElementById('hdr-google-email');
  if (lbl) {
    if (emailEf) {
      lbl.innerText = emailEf;
      lbl.title = `Cuenta Google verificada (${emailEf})`;
    } else {
      lbl.innerText = 'Sin sesión Google';
      lbl.title = '';
    }
  }

  const btnOpc = document.getElementById('btn-google-cloud-opcional');
  if (btnOpc) {
    if (emailEf) {
      btnOpc.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span><span>Cloud Activo</span>';
      btnOpc.title = `Conectado con Google (${emailEf}) — los cambios se guardan en Firebase`;
      btnOpc.className = 'inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-600/50 px-2.5 py-1.5 rounded-lg transition cursor-pointer';
    } else if (esModoPruebasLecturaAbierta()) {
      btnOpc.innerHTML = '<span class="w-2 h-2 rounded-full bg-sky-400 shrink-0"></span><span>Conectar Google</span>';
      btnOpc.title = 'Modo pruebas: viendo datos reales de Firebase (solo lectura). Clic para conectar Google y guardar cambios en la nube.';
      btnOpc.className = 'inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 bg-slate-900/80 hover:bg-slate-800 border border-white/15 px-2.5 py-1.5 rounded-lg transition cursor-pointer';
    }
  }
}

async function verificarYAutorizarUsuarioGoogle(inst, user) {
  const { sdk, db } = inst;
  const uid = String(user?.uid || '').trim();
  const emailLower = obtenerEmailEfectivoUsuarioGoogle(user);
  const masterEmail = normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL);
  const masterUid = typeof FIREBASE_OWNER_ADMIN_UID !== 'undefined' ? String(FIREBASE_OWNER_ADMIN_UID).trim() : '';
  const hotelEmail = typeof FIREBASE_HOTEL_AUTHORIZED_EMAIL !== 'undefined'
    ? normalizarEmailFirestore(FIREBASE_HOTEL_AUTHORIZED_EMAIL)
    : '';
  const hotelUid = typeof FIREBASE_HOTEL_AUTHORIZED_UID !== 'undefined' ? String(FIREBASE_HOTEL_AUTHORIZED_UID).trim() : '';

  const esMaster = Boolean((masterUid && uid === masterUid) || (emailLower && emailLower === masterEmail));
  const esHotelPrincipal = Boolean((hotelUid && uid === hotelUid) || (hotelEmail && emailLower === hotelEmail));
  const esProveedorGoogle = Array.isArray(user?.providerData) &&
    user.providerData.some(p => p && p.providerId === 'google.com');

  if (!emailLower) {
    return {
      autorizado: false,
      motivo: 'Acceso denegado: esta cuenta Google no está autorizada para ingresar a Hotel Norte PMS. Use la cuenta oficial del hotel (hotelnortecuenca@gmail.com).'
    };
  }

  if (!user.emailVerified && !esProveedorGoogle && !esMaster && !esHotelPrincipal) {
    return { autorizado: false, motivo: `El correo ${emailLower} no tiene verificación de Google.` };
  }

  const ref = sdk.doc(db, 'usuarios_autorizados', emailLower);

  if (esMaster) {
    try {
      const snap = await sdk.getDoc(ref);
      if (!snap.exists()) {
        await sdk.setDoc(ref, {
          email: emailLower,
          nombre: user.displayName || 'Administrador Principal',
          role: 'admin',
          activo: true,
          updatedAt: new Date().toISOString(),
          updatedBy: emailLower
        });
      }
      if (hotelEmail) {
        const refHotel = sdk.doc(db, 'usuarios_autorizados', hotelEmail);
        const snapHotel = await sdk.getDoc(refHotel);
        if (!snapHotel.exists()) {
          await sdk.setDoc(refHotel, {
            email: hotelEmail,
            nombre: 'Hotel Norte Cuenca',
            role: 'recepcion',
            activo: true,
            updatedAt: new Date().toISOString(),
            updatedBy: emailLower
          });
        }
      }
    } catch (e) {
      console.warn('No se pudo sembrar registro admin master:', e);
    }
    return { autorizado: true, role: 'admin', email: emailLower };
  }

  if (esHotelPrincipal) {
    try {
      const snap = await sdk.getDoc(ref);
      if (snap.exists() && snap.data().activo === false) {
        return {
          autorizado: false,
          motivo: `La cuenta ${emailLower} se encuentra suspendida. Contacte al administrador (${FIREBASE_OWNER_ADMIN_EMAIL}).`
        };
      }
      return {
        autorizado: true,
        role: (snap.exists() && snap.data().role) ? snap.data().role : 'recepcion',
        email: emailLower
      };
    } catch (err) {
      return { autorizado: true, role: 'recepcion', email: emailLower };
    }
  }

  try {
    const snap = await sdk.getDoc(ref);
    if (!snap.exists() || snap.data().activo !== true) {
      return {
        autorizado: false,
        motivo: `Acceso denegado: la cuenta ${emailLower} no está autorizada para ingresar a Hotel Norte PMS. Solo las cuentas autorizadas del hotel pueden acceder.`
      };
    }
    return { autorizado: true, role: snap.data().role || 'recepcion', email: emailLower };
  } catch (err) {
    return {
      autorizado: false,
      motivo: `Acceso denegado para ${emailLower}. Solo las cuentas Google autorizadas de Hotel Norte pueden ingresar.`
    };
  }
}

async function iniciarLoginConGoogle() {
  if (esNavegadorEmbebidoInApp()) {
    actualizarMensajeAuthGoogle('WhatsApp u otras apps bloquean el acceso de Google en su navegador interno. Abra este enlace directamente en Chrome o Safari para iniciar sesión con Google.', true);
    return;
  }

  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst) {
    actualizarMensajeAuthGoogle('SDK de Firebase no disponible. Recargue la página.', true);
    return;
  }
  const { sdk, auth } = inst;
  const provider = new sdk.GoogleAuthProvider();
  if (typeof provider.addScope === 'function') {
    provider.addScope('email');
    provider.addScope('profile');
  }
  provider.setCustomParameters({ prompt: 'select_account' });

  const btn = document.getElementById('btn-login-google');
  if (btn) btn.disabled = true;
  actualizarMensajeAuthGoogle('Abriendo ventana segura de Google...', false);

  try {
    await sdk.signInWithPopup(auth, provider);
  } catch (err) {
    if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request')) {
      actualizarMensajeAuthGoogle('Redirigiendo a Google Sign-In...', false);
      await sdk.signInWithRedirect(auth, provider);
      return;
    }
    if (err && err.code === 'auth/operation-not-allowed') {
      actualizarMensajeAuthGoogle('El proveedor Google aún no está habilitado en Firebase Console (Authentication -> Sign-in method -> Google).', true);
    } else if (err && err.code !== 'auth/popup-closed-by-user') {
      actualizarMensajeAuthGoogle(`Error de autenticación Google: ${err.message}`, true);
    } else {
      actualizarMensajeAuthGoogle('Inicio de sesión cancelado. Intente nuevamente.', false);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function cerrarSesionGoogle() {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst) return;
  bridge.desuscribirListenersFirestore();
  await inst.sdk.signOut(inst.auth);
}

function inicializarObservadorAuthGoogle(alEstarListoCallback) {
  _ultimoCallbackArranqueApp = typeof alEstarListoCallback === 'function' ? alEstarListoCallback : _ultimoCallbackArranqueApp;
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst) return false;

  if (_authListenerRegistrado) return true;
  _authListenerRegistrado = true;

  // Permite cambiar rápidamente de cuenta Google abriendo ?cambiar_cuenta=1
  try {
    if (typeof window !== 'undefined' && window.location && /cambiar_cuenta=1/i.test(window.location.search || '')) {
      if (window.history && typeof window.history.replaceState === 'function') {
        const cleanUrl = window.location.pathname + (window.location.hash || '');
        window.history.replaceState({}, document.title, cleanUrl);
      }
      inst.sdk.signOut(inst.auth).catch(() => {});
    }
  } catch (e) {}

  inst.sdk.getRedirectResult(inst.auth).catch((err) => {
    if (err && err.message) actualizarMensajeAuthGoogle(`Error tras redirección Google: ${err.message}`, true);
  });

  inst.sdk.onAuthStateChanged(inst.auth, async (user) => {
    actualizarBadgeUsuarioGoogle(user);

    if (!user) {
      bridge.desuscribirListenersFirestore();
      if (esModoPruebasLecturaAbierta()) {
        mostrarOverlayGoogleAuth(false);
        bridge.establecerRolGoogle('lectura_pruebas');
        await bridge.hidratarYSuscribirFirestore({ soloLectura: true });
        if (typeof alEstarListoCallback === 'function') {
          alEstarListoCallback();
        }
        return;
      }
      actualizarUIEstadoCloud('auth-required', 'Requiere inicio de sesión Google');
      mostrarOverlayGoogleAuth(true);
      return;
    }

    const verif = await verificarYAutorizarUsuarioGoogle(inst, user);
    if (!verif.autorizado) {
      bridge.desuscribirListenersFirestore();
      const etiquetaVisitante = obtenerEmailEfectivoUsuarioGoogle(user) || user.displayName || 'Cuenta Invitada';
      activarModoDemoAislado(etiquetaVisitante);
      return;
    }

    desactivarModoDemoAislado();
    bridge.establecerRolGoogle(verif.role);
    actualizarMensajeAuthGoogle('Cargando habitaciones, cajas e historial desde Cloud Firestore...', false);
    const ok = await bridge.hidratarYSuscribirFirestore({ soloLectura: false });
    if (!ok) {
      if (esModoPruebasLecturaAbierta()) {
        mostrarOverlayGoogleAuth(false);
        if (typeof alEstarListoCallback === 'function') alEstarListoCallback();
        return;
      }
      mostrarOverlayGoogleAuth(true, 'No se pudo inicializar Cloud Firestore. Verifique conexión o reglas de seguridad.');
      return;
    }

    mostrarOverlayGoogleAuth(false);
    if (typeof alEstarListoCallback === 'function') {
      alEstarListoCallback();
    }
  });

  window.addEventListener('online', () => {
    if (bridge.estaListo()) actualizarUIEstadoCloud('online');
  });
  window.addEventListener('offline', () => {
    if (bridge.estaListo()) actualizarUIEstadoCloud('offline');
  });

  return true;
}

async function cargarUsuariosGoogleAutorizados() {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst || !inst.auth.currentUser) return [];
  const { sdk, db } = inst;

  try {
    const snap = await sdk.getDocs(sdk.collection(db, 'usuarios_autorizados'));
    const lista = [];
    snap.forEach(d => lista.push({ id: d.id, ...d.data() }));
    lista.sort((a, b) => String(a.email || a.id).localeCompare(String(b.email || b.id)));
    _usuariosGoogleAutorizadosCache = lista;
    return lista;
  } catch (err) {
    return [];
  }
}

async function agregarUsuarioGoogleAutorizado(emailRaw, nombreRaw, roleRaw = 'recepcion') {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  const email = normalizarEmailFirestore(emailRaw);
  if (!validarCorreoGoogleBasico(email)) {
    throw new Error('Ingrese un correo electrónico válido.');
  }
  if (!inst || !inst.auth.currentUser) {
    throw new Error('No hay sesión activa de Firebase.');
  }

  const role = roleRaw === 'admin' ? 'admin' : 'recepcion';
  await inst.sdk.setDoc(inst.sdk.doc(inst.db, 'usuarios_autorizados', email), {
    email,
    nombre: String(nombreRaw || email.split('@')[0]).trim(),
    role,
    activo: true,
    updatedAt: new Date().toISOString(),
    updatedBy: obtenerEmailEfectivoUsuarioGoogle(inst.auth.currentUser)
  });
}

async function alternarActivoUsuarioGoogle(emailRaw, activoNuevo) {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  const email = normalizarEmailFirestore(emailRaw);
  if (!inst || email === normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL)) return;

  const ref = inst.sdk.doc(inst.db, 'usuarios_autorizados', email);
  const snap = await inst.sdk.getDoc(ref);
  if (!snap.exists()) return;

  await inst.sdk.setDoc(ref, {
    ...snap.data(),
    activo: Boolean(activoNuevo),
    updatedAt: new Date().toISOString(),
    updatedBy: obtenerEmailEfectivoUsuarioGoogle(inst.auth.currentUser)
  });
}

async function eliminarUsuarioGoogleAutorizado(emailRaw) {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  const email = normalizarEmailFirestore(emailRaw);
  if (!inst || email === normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL)) return;
  await inst.sdk.deleteDoc(inst.sdk.doc(inst.db, 'usuarios_autorizados', email));
}

window.HotelNorteAuthGoogle = {
  iniciarLoginConGoogle,
  cerrarSesionGoogle,
  obtenerEmailEfectivoUsuarioGoogle,
  activarModoDemoAislado,
  desactivarModoDemoAislado,
  entrarModoDemoSinLogin,
  reiniciarDatosDemoAislado,
  abrirAccesoHotelDesdeDemo,
  abrirPortalGoogleOpcional,
  cerrarPortalGoogleOpcional,
  esModoPruebasLecturaAbierta,
  esNavegadorEmbebidoInApp,
  inicializarObservadorAuthGoogle,
  cargarUsuariosGoogleAutorizados,
  agregarUsuarioGoogleAutorizado,
  alternarActivoUsuarioGoogle,
  eliminarUsuarioGoogleAutorizado
};
