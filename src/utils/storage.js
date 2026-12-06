/* ==========================================================================
   HOTEL NORTE — CAPA DE PERSISTENCIA Y SINCRONIZACIÓN CLOUD FIRESTORE
   Archivo: src/utils/storage.js
   Persistencia principal en Cloud Firestore con caché local silencioso offline.
   ========================================================================== */

const STORAGE_PREFIX = 'hotel_norte_';
const STORAGE_DEMO_PREFIX = 'hotel_norte_demo_';
let _modoDemoAislado = false;

function esModoDemoAislado() {
  return _modoDemoAislado === true;
}

function establecerModoDemoAislado(activo) {
  _modoDemoAislado = Boolean(activo);
  return _modoDemoAislado;
}

function obtenerPrefijoStorageActivo() {
  return _modoDemoAislado ? STORAGE_DEMO_PREFIX : STORAGE_PREFIX;
}

let estadoConexionBD = {
  conectado: false,
  estado: 'connecting',
  ultimaSincronizacion: null,
  mensajeError: null
};

function clonarDatosSeguro(valor) {
  if (valor === undefined || valor === null) return valor;
  try {
    return JSON.parse(JSON.stringify(valor));
  } catch (e) {
    return valor;
  }
}

function cargarStorage(clave, defecto) {
  try {
    const raw = localStorage.getItem(obtenerPrefijoStorageActivo() + clave);
    if (raw === null) return clonarDatosSeguro(defecto);
    return JSON.parse(raw);
  } catch (e) {
    return clonarDatosSeguro(defecto);
  }
}

if (typeof window !== 'undefined') {
  if (typeof window._cambiosOperativosPendientes === 'undefined') window._cambiosOperativosPendientes = false;
  if (typeof window._suspendChangeTracker === 'undefined') window._suspendChangeTracker = false;
}

function actualizarVisibilidadBotonGuardarCambios() {
  if (typeof document === 'undefined') return;
  const btn = document.getElementById('btn-guardar-cambios-top');
  if (!btn) return;
  const haySesion = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga);
  const hayCambios = Boolean(typeof window !== 'undefined' && window._cambiosOperativosPendientes);
  const mostrar = haySesion && hayCambios;
  btn.classList.toggle('hidden', !mostrar);
  if (btn.style) btn.style.display = mostrar ? 'flex' : 'none';
  btn.disabled = !mostrar;
}

function marcarCambiosOperativosPendientes(hayCambios = true) {
  if (typeof window !== 'undefined') {
    window._cambiosOperativosPendientes = Boolean(hayCambios);
  }
  actualizarVisibilidadBotonGuardarCambios();
}

function guardarStorage(clave, valor, forzarBackup = false) {
  try {
    localStorage.setItem(obtenerPrefijoStorageActivo() + clave, JSON.stringify(valor));
  } catch (e) {
    console.warn('No se pudo actualizar caché temporal del navegador:', e);
  }

  // En Modo Demo Aislado NUNCA se envía ningún cambio a Cloud Firestore ni a los datos reales
  if (_modoDemoAislado) return;

  if (typeof window !== 'undefined' && window._pinValidadoEnEstaCarga && !window._suspendChangeTracker && clave !== 'sesion_activa') {
    marcarCambiosOperativosPendientes(true);
  }

  if (typeof window !== 'undefined' && window.HotelNorteFirestore && window.HotelNorteFirestore.estaListo()) {
    window.HotelNorteFirestore.sincronizarTablaConFirestore(clave, valor, forzarBackup);
  }
}

async function crearRespaldoManualEnDisco() {
  if (_modoDemoAislado) return false;
  if (typeof window !== 'undefined' && window.HotelNorteFirestore && typeof window.HotelNorteFirestore.crearRespaldoManualCloud === 'function') {
    return await window.HotelNorteFirestore.crearRespaldoManualCloud();
  }
  return false;
}

function actualizarIndicadorDisponibilidadBD(estado, detalle = '') {
  const estadoNorm = typeof estado === 'boolean' ? (estado ? 'online' : 'offline') : String(estado || 'connecting');
  estadoConexionBD.conectado = estadoNorm === 'online';
  estadoConexionBD.estado = estadoNorm;
  if (estadoNorm === 'online') {
    estadoConexionBD.ultimaSincronizacion = new Date();
    estadoConexionBD.mensajeError = null;
  } else if (detalle) {
    estadoConexionBD.mensajeError = detalle;
  }

  const badge = document.getElementById('indicador-estado-bd');
  if (!badge) return;

  const estilos = {
    online: {
      title: 'Cloud Firestore Conectado en Tiempo Real (Edición Estándar · Sincronización Multiterminal)',
      html: '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span class="text-[10px] text-emerald-400 font-bold uppercase tracking-wider font-mono">Cloud Firestore</span>'
    },
    offline: {
      title: 'Sin internet — Operaciones protegidas en caché offline; se sincronizarán automáticamente al reconectar.',
      html: '<span class="w-2 h-2 rounded-full bg-amber-400"></span><span class="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">Offline (Cola Sync)</span>'
    },
    connecting: {
      title: detalle || 'Conectando con Cloud Firestore...',
      html: '<span class="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span><span class="text-[10px] text-sky-400 font-bold uppercase tracking-wider font-mono">Conectando Cloud...</span>'
    },
    'auth-required': {
      title: 'Requiere autenticación Google autorizada.',
      html: '<span class="w-2 h-2 rounded-full bg-slate-400"></span><span class="text-[10px] text-slate-300 font-bold uppercase tracking-wider font-mono">Auth Google</span>'
    },
    unauthorized: {
      title: detalle || 'Cuenta Google no autorizada para acceder a Cloud Firestore.',
      html: '<span class="w-2 h-2 rounded-full bg-red-400"></span><span class="text-[10px] text-red-400 font-bold uppercase tracking-wider font-mono">Acceso Restringido</span>'
    },
    error: {
      title: detalle || 'Error temporal de sincronización con Firestore.',
      html: '<span class="w-2 h-2 rounded-full bg-red-400"></span><span class="text-[10px] text-red-400 font-bold uppercase tracking-wider font-mono">Error Cloud</span>'
    }
  };

  const cfg = estilos[estadoNorm] || estilos.connecting;
  badge.title = detalle && estadoNorm !== 'online' ? detalle : cfg.title;
  badge.innerHTML = cfg.html;
}

async function sincronizarBaseDeDatosConDisco() {
  if (typeof window !== 'undefined' && window.HotelNorteFirestore && window.HotelNorteFirestore.estaListo()) {
    return await window.HotelNorteFirestore.hidratarYSuscribirFirestore();
  }
  return false;
}
