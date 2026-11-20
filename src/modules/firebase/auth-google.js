/* ==========================================================================
   HOTEL NORTE — AUTENTICACIÓN CON GOOGLE Y CONTROL DE ACCESO AUTORIZADO
   Archivo: src/modules/firebase/auth-google.js
   Protege Cloud Firestore permitiendo únicamente cuentas Google autorizadas.
   ========================================================================== */

let _usuariosGoogleAutorizadosCache = [];
let _authListenerRegistrado = false;

function esModoPruebasLecturaAbierta() {
  return typeof FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA !== 'undefined' && FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA === true;
}

function esNavegadorEmbebidoInApp() {
  if (typeof navigator === 'undefined') return false;
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|Twitter|Snapchat/i.test(navigator.userAgent || '');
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
  const app = document.getElementById('app-principal');
  const btnSalir = document.getElementById('btn-cambiar-cuenta-google');
  const btnVolverPruebas = document.getElementById('btn-cerrar-google-auth-pruebas');

  if (modal) modal.classList.toggle('hidden', !mostrar);
  if (app) {
    const pinOk = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && typeof window !== 'undefined' && window._pinValidadoEnEstaCarga);
    app.classList.toggle('hidden', mostrar || !pinOk);
  }
  if (btnSalir) btnSalir.classList.toggle('hidden', !errorTexto);
  if (btnVolverPruebas) btnVolverPruebas.classList.toggle('hidden', !esModoPruebasLecturaAbierta());

  if (errorTexto) actualizarMensajeAuthGoogle(errorTexto, true);
  else if (mostrar) actualizarMensajeAuthGoogle('Inicie sesión con su cuenta Google autorizada para guardar cambios en la nube.', false);
}

function abrirPortalGoogleOpcional() {
  mostrarOverlayGoogleAuth(true);
}

function cerrarPortalGoogleOpcional() {
  if (!esModoPruebasLecturaAbierta()) return;
  mostrarOverlayGoogleAuth(false);
}

function actualizarBadgeUsuarioGoogle(user) {
  const lbl = document.getElementById('hdr-google-email');
  if (lbl) {
    if (user && user.email) {
      lbl.innerText = user.email;
      lbl.title = `Cuenta Google verificada (${user.email})`;
    } else {
      lbl.innerText = 'Sin sesión Google';
      lbl.title = '';
    }
  }

  const btnOpc = document.getElementById('btn-google-cloud-opcional');
  if (btnOpc) {
    if (user && user.email) {
      btnOpc.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span><span>Cloud Activo</span>';
      btnOpc.title = `Conectado con Google (${user.email}) — los cambios se guardan en Firebase`;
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
  const emailLower = normalizarEmailFirestore(user.email);
  const esMaster = emailLower === normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL);

  if (!user.emailVerified && !esMaster) {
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
    } catch (e) {
      console.warn('No se pudo sembrar registro admin master:', e);
    }
    return { autorizado: true, role: 'admin', email: emailLower };
  }

  try {
    const snap = await sdk.getDoc(ref);
    if (!snap.exists() || snap.data().activo !== true) {
      return {
        autorizado: false,
        motivo: `La cuenta ${emailLower} no está autorizada. Solicite al administrador (${FIREBASE_OWNER_ADMIN_EMAIL}) agregarla en Administración -> Personal y Horarios.`
      };
    }
    return { autorizado: true, role: snap.data().role || 'recepcion', email: emailLower };
  } catch (err) {
    return {
      autorizado: false,
      motivo: `Sin permisos en Cloud Firestore para ${emailLower}. Verifique que su correo esté habilitado en Administración.`
    };
  }
}

async function iniciarLoginConGoogle() {
  if (esNavegadorEmbebidoInApp()) {
    actualizarMensajeAuthGoogle('WhatsApp u otras apps bloquean el acceso de Google en su navegador interno. Abra este enlace en Safari o Chrome para conectar su cuenta Google (o cierre esta ventana para continuar en modo pruebas).', true);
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
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst) return false;

  if (_authListenerRegistrado) return true;
  _authListenerRegistrado = true;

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
      if (esModoPruebasLecturaAbierta()) {
        mostrarOverlayGoogleAuth(false);
        bridge.establecerRolGoogle('lectura_pruebas');
        await bridge.hidratarYSuscribirFirestore({ soloLectura: true });
        if (typeof alEstarListoCallback === 'function') {
          alEstarListoCallback();
        }
        return;
      }
      actualizarUIEstadoCloud('unauthorized', verif.motivo);
      mostrarOverlayGoogleAuth(true, verif.motivo);
      return;
    }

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
    updatedBy: normalizarEmailFirestore(inst.auth.currentUser.email)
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
    updatedBy: normalizarEmailFirestore(inst.auth.currentUser.email)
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
