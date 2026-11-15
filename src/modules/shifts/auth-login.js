/* ==========================================================================
   HOTEL NORTE — AUTENTICACIÓN DE PERSONAL Y GESTIÓN DE PIN
   Archivo: src/modules/shifts/auth-login.js
   ========================================================================== */

function renderListaEmpleados() {
  // Acceso directo exclusivo por PIN de 4 dígitos (se conserva la función por compatibilidad)
  actualizarHeaderOperadorUI();
}

function actualizarHeaderOperadorUI() {
  const elPinNombre = document.getElementById('pin-operador-nombre');
  const elBtnPin = document.getElementById('btn-pin-operador');
  const nombre = (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.nombre)
    ? sesionActiva.empleado.nombre
    : 'Ingresar PIN';
  if (elPinNombre) elPinNombre.innerText = nombre;
  if (elBtnPin) {
    elBtnPin.title = (sesionActiva && sesionActiva.empleado)
      ? `Operador activo: ${nombre}. Clic para cambiar de empleado con PIN de 4 dígitos.`
      : 'Ingresar PIN personal de 4 dígitos';
  }
}

function seleccionarEmpleadoLogin(id) {
  empleadoLoginSeleccionado = Array.isArray(empleados) ? empleados.find(e => e.id === id) || null : null;
  pinLimpiar();
}

function pinLimpiar() {
  pinActual = '';
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.classList.add('hidden');
  actualizarPinDots();
}

function volverSeleccion() {
  empleadoLoginSeleccionado = null;
  pinLimpiar();
}

function pinPresionar(digito) {
  if (pinActual.length >= 4) return;
  pinActual += String(digito);
  actualizarPinDots();
  if (pinActual.length === 4) {
    setTimeout(verificarPin, 120);
  }
}

function pinBorrar() {
  pinActual = pinActual.slice(0, -1);
  actualizarPinDots();
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.classList.add('hidden');
}

function actualizarPinDots() {
  for (let i = 0; i < 4; i++) {
    const dot = document.getElementById('dot-' + i);
    if (dot) {
      if (i < pinActual.length) dot.classList.add('filled');
      else dot.classList.remove('filled');
    }
  }
}

function verificarPin() {
  if (pinActual.length !== 4) return;
  const lista = Array.isArray(empleados) ? empleados : [];
  const empleadoEncontrado = lista.find(e => String(e.pin) === String(pinActual));
  if (empleadoEncontrado) {
    iniciarSesion(empleadoEncontrado);
  } else {
    const errEl = document.getElementById('login-error');
    if (errEl) errEl.classList.remove('hidden');
    pinActual = '';
    actualizarPinDots();
  }
}

window.addEventListener('keydown', (e) => {
  const loginEl = document.getElementById('pantalla-login');
  if (loginEl && !loginEl.classList.contains('hidden')) {
    if (e.key >= '0' && e.key <= '9') pinPresionar(e.key);
    else if (e.key === 'Backspace') pinBorrar();
    else if (e.key === 'Escape') {
      if (sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga) {
        cerrarModalLoginEmpleado();
      } else {
        pinLimpiar();
      }
    }
  }
});

function abrirModalLoginEmpleado() {
  pinLimpiar();
  const sesionValida = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado);
  const puedeCancelar = sesionValida && Boolean(window._pinValidadoEnEstaCarga);
  const btnCerrar = document.getElementById('btn-cerrar-login-modal');
  if (btnCerrar) btnCerrar.classList.toggle('hidden', !puedeCancelar);

  const bannerActual = document.getElementById('login-operador-actual-banner');
  const lblActual = document.getElementById('login-nombre-actual');
  if (bannerActual) {
    bannerActual.classList.toggle('hidden', !sesionValida);
    if (sesionValida && lblActual) lblActual.innerText = sesionActiva.empleado.nombre || '';
  }
  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.remove('hidden');
}

function cerrarModalLoginEmpleado() {
  if (!sesionActiva || !sesionActiva.empleado || !window._pinValidadoEnEstaCarga) return false;
  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.add('hidden');
  return true;
}

function iniciarSesion(empleado, fechaHoraOverride = null) {
  if (!empleado) return;
  const ahora = fechaHoraOverride instanceof Date ? fechaHoraOverride : new Date();
  const fFijoHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fFijoBar = Number(configCajas?.fondoFijoBar || 50.00);
  const empReal = (Array.isArray(empleados)
    ? empleados.find(e => e.id === empleado.id || (empleado.pin && e.pin === empleado.pin))
    : null) || empleado;

  window._pinValidadoEnEstaCarga = true;

  let registroDia = null;
  if (typeof registrarIngresoPinDia === 'function') {
    registroDia = registrarIngresoPinDia(empReal, ahora);
  }

  const yaHayCajaAbierta = Boolean(sesionActiva && sesionActiva.empleado);
  if (yaHayCajaAbierta) {
    sesionActiva.empleado = empReal;
    sesionActiva.turno = empReal.turno;
    sesionActiva.ultimoCambioPinAt = ahora.toISOString();
    if (!Array.isArray(sesionActiva.operadoresParticipantes)) {
      sesionActiva.operadoresParticipantes = [];
    }
    if (!sesionActiva.operadoresParticipantes.includes(empReal.nombre)) {
      sesionActiva.operadoresParticipantes.push(empReal.nombre);
    }
  } else {
    sesionActiva = {
      idTurno: 'TUR-' + Date.now().toString().slice(-6),
      empleado: empReal,
      turno: empReal.turno,
      horaInicio: (registroDia && registroDia.horaIngreso) ? registroDia.horaIngreso : ahora.toISOString(),
      ultimoCambioPinAt: ahora.toISOString(),
      operadoresParticipantes: [empReal.nombre],
      registros: [],

      // Caja Hospedaje Independiente (Fondo Fijo $200.00)
      fondoInicialHospedaje: fFijoHosp,
      recaudadoEfectivoHospedaje: 0,
      recaudadoTransferenciaHospedaje: 0,
      recaudadoDatafonoHospedaje: 0,

      // Caja Bar Independiente (Fondo Fijo $50.00)
      fondoInicialBar: fFijoBar,
      recaudadoEfectivoBar: 0,
      recaudadoTransferenciaBar: 0,
      recaudadoDatafonoBar: 0,

      // Compatibilidad global
      totalPagado: 0,
      totalEfectivo: 0,
      totalTransferencia: 0,
      totalDatafono: 0,
      totalDebito: 0
    };
  }

  guardarStorage('sesion_activa', sesionActiva);
  const horaIngresoStr = registroDia && registroDia.horaIngreso ? formatHora(new Date(registroDia.horaIngreso)) : formatHora(ahora);
  registrarAccion(
    yaHayCajaAbierta ? 'CAMBIO DE OPERADOR (PIN)' : 'INGRESO POR PIN',
    empReal.nombre + ' validó PIN (Ingreso del día: ' + horaIngresoStr + ') · Fondo Hospedaje: $' + Number(sesionActiva.fondoInicialHospedaje || fFijoHosp).toFixed(2) + ' · Fondo Bar: $' + Number(sesionActiva.fondoInicialBar || fFijoBar).toFixed(2)
  );

  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.add('hidden');
  const elApp = document.getElementById('app-principal');
  if (elApp) elApp.classList.remove('hidden');

  const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = empReal.nombre;
  const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = empReal.turno;
  const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = horaIngresoStr;
  actualizarHeaderOperadorUI();

  if (typeof actualizarInterfazSegunFecha === 'function') actualizarInterfazSegunFecha();
  if (typeof actualizarVisibilidadBotonAdmin === 'function') {
    actualizarVisibilidadBotonAdmin();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof tickReloj === 'function') tickReloj();
}
