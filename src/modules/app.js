/* ==========================================================================
   HOTEL NORTE — INICIALIZADOR PRINCIPAL DE LA APLICACIÓN (APP BOOTSTRAP)
   Archivo: src/modules/app.js
   ========================================================================== */

let _appInterfazInicializada = false;

function finalizarArranqueAplicacion() {
  if (typeof asegurarSesionActivaDelDiaActual === 'function') {
    asegurarSesionActivaDelDiaActual();
  }
  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBaseBar = Number(configCajas?.fondoFijoBar || 50.00);

  if (!sesionActiva || !sesionActiva.empleado) {
    const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = 'Sin operador activo';
    const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = 'Pendiente de PIN';
    const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = '—';
  } else if (typeof sesionActiva.fondoInicialHospedaje !== 'number') {
    sesionActiva.fondoInicialHospedaje = fBaseHosp;
    sesionActiva.recaudadoEfectivoHospedaje = sesionActiva.totalEfectivo || 0;
    sesionActiva.recaudadoTransferenciaHospedaje = sesionActiva.totalTransferencia || 0;
    sesionActiva.recaudadoDatafonoHospedaje = sesionActiva.totalDatafono || 0;
    sesionActiva.fondoInicialBar = fBaseBar;
    sesionActiva.recaudadoEfectivoBar = 0;
    sesionActiva.recaudadoTransferenciaBar = 0;
    sesionActiva.recaudadoDatafonoBar = 0;
  }

  if (sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga) {
    document.getElementById('pantalla-login').classList.add('hidden');
    document.getElementById('app-principal').classList.remove('hidden');
    const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = sesionActiva.empleado.nombre;
    const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = sesionActiva.turno;
    const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = formatHora(new Date(sesionActiva.horaInicio));
  } else {
    document.getElementById('app-principal').classList.add('hidden');
    if (typeof abrirModalLoginEmpleado === 'function') {
      abrirModalLoginEmpleado();
    }
  }

  if (typeof actualizarHeaderOperadorUI === 'function') {
    actualizarHeaderOperadorUI();
  }

  actualizarBadgeBookingHeader();
  renderListaEmpleados();
  if (typeof actualizarVisibilidadBotonAdmin === 'function') {
    actualizarVisibilidadBotonAdmin();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }

  const inputFecha = document.getElementById('input-fecha-selector');
  if (inputFecha && !inputFecha.value) {
    inputFecha.value = FECHA_HOY;
    fechaSeleccionada = FECHA_HOY;
  }
  actualizarInterfazSegunFecha();
  renderCuadrados();

  if (!_appInterfazInicializada) {
    _appInterfazInicializada = true;
    if (typeof iniciarEscuchaBookingEnTiempoReal === 'function') {
      iniciarEscuchaBookingEnTiempoReal();
    }
  }
}

function iniciarAplicacionHotelNorte() {
  if (typeof ComponentLoader !== 'undefined') {
    ComponentLoader.mountAll();
  }
  if (typeof UIModal !== 'undefined' && typeof UIModal.inicializarCierreModalesPorFondo === 'function') {
    UIModal.inicializarCierreModalesPorFondo();
  }

  if (typeof sincronizarHoraInternetEcuador === 'function') {
    sincronizarHoraInternetEcuador(true);
    setInterval(() => sincronizarHoraInternetEcuador(true), 300000);
    window.addEventListener('online', () => sincronizarHoraInternetEcuador(true));
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) sincronizarHoraInternetEcuador(true);
      });
    }
  }

  setInterval(tickReloj, 1000);
  tickReloj();

  if (typeof window !== 'undefined' && window.HotelNorteAuthGoogle && window.FirebaseModularSDK) {
    actualizarIndicadorDisponibilidadBD('connecting', 'Verificando autenticación Google y Cloud Firestore...');
    window.HotelNorteAuthGoogle.inicializarObservadorAuthGoogle(() => {
      finalizarArranqueAplicacion();
    });
    return;
  }

  finalizarArranqueAplicacion();
}

// Bloqueo global a MAYÚSCULAS en toda la plataforma (nombres, procedencia, observaciones, gastos, anticipos, etc.)
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
    const tipo = String(el.type || 'text').toLowerCase();
    if (el.tagName === 'INPUT' && tipo !== 'text' && tipo !== 'search') return;
    if (el.dataset && el.dataset.allowLowercase === 'true') return;
    const idOName = (String(el.id || '') + ' ' + String(el.name || '')).toLowerCase();
    if (idOName.includes('email') || idOName.includes('correo') || idOName.includes('url')) return;
    const val = el.value;
    if (typeof val === 'string' && val !== val.toUpperCase()) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = val.toUpperCase();
      if (typeof start === 'number' && typeof end === 'number' && typeof el.setSelectionRange === 'function') {
        try { el.setSelectionRange(start, end); } catch (_) {}
      }
    }
  }, true);
}

window.addEventListener('DOMContentLoaded', iniciarAplicacionHotelNorte);
