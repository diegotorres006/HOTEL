/* ==========================================================================
   HOTEL NORTE — AUTENTICACIÓN DE PERSONAL Y GESTIÓN DE PIN
   Archivo: src/modules/shifts/auth-login.js
   ========================================================================== */

function escLoginHtml(txt) {
  return String(txt || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function obtenerInicialesUsuarioLogin(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'US';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function obtenerUsuariosLoginDisponibles() {
  const lista = Array.isArray(empleados) ? [...empleados] : [];
  const tieneAdmin = lista.some(e => (typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora(e) : String(e?.cargo || '').toLowerCase().includes('admin')));
  if (!tieneAdmin && Array.isArray(EMPLEADOS_DEFAULT)) {
    const adminDef = EMPLEADOS_DEFAULT.find(d => d.cargo === 'Administración');
    if (adminDef) lista.push({ ...adminDef });
  }
  return lista;
}

function renderListaEmpleados() {
  const cont = document.getElementById('lista-empleados-login');
  const usuarios = obtenerUsuariosLoginDisponibles();
  if (cont) {
    cont.innerHTML = usuarios.map((emp, idxEmp) => {
      const esAdmin = typeof esUsuarioAdministradora === 'function'
        ? esUsuarioAdministradora(emp)
        : String(emp.cargo || '').toLowerCase().includes('admin');
      const iniciales = obtenerInicialesUsuarioLogin(emp.nombre);
      const idSeg = String(emp.id ?? '').replace(/'/g, "\\'");
      const activoAhora = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && String(sesionActiva.empleado.id) === String(emp.id));
      const badgeCargoCls = esAdmin
        ? 'bg-purple-500/25 text-purple-200 border-purple-400/50'
        : 'bg-sky-500/20 text-sky-200 border-sky-400/40';
      const avatarCls = esAdmin
        ? 'bg-purple-600/35 border-purple-400/50 text-purple-100'
        : 'bg-sky-600/30 border-sky-400/40 text-white';
      return `
        <button type="button" data-login-emp-id="${escLoginHtml(emp.id)}" onclick="seleccionarEmpleadoLogin('${idSeg}')"
          style="background: rgba(11, 19, 39, 0.80); backdrop-filter: blur(12px); --hn-delay: ${idxEmp * 60}ms;"
          class="text-left group rounded-2xl border ${activoAhora ? 'border-emerald-400/70 ring-1 ring-emerald-400/40' : 'border-white/20 hover:border-sky-400/80'} p-5 shadow-2xl transition flex flex-col justify-between gap-4 cursor-pointer">
          <div class="flex items-start justify-between gap-3">
            <div class="w-11 h-11 rounded-xl border ${avatarCls} flex items-center justify-center font-bold text-sm tracking-wider shrink-0">
              ${escLoginHtml(iniciales)}
            </div>
            <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${badgeCargoCls}">
              ${escLoginHtml(emp.cargo || 'Recepcionista')}
            </span>
          </div>
          <div>
            <div class="font-bold text-white text-base leading-snug group-hover:text-sky-200 transition">${escLoginHtml(emp.nombre)}</div>
            <div class="mt-2 flex items-center justify-between text-[11px] text-slate-300">
              <span>${activoAhora ? 'En sesión actual' : 'Clic para ingresar PIN'}</span>
              <span class="text-sky-300 font-semibold group-hover:translate-x-0.5 transition">Ingresar →</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }
  actualizarHeaderOperadorUI();
}

function actualizarHeaderOperadorUI() {
  const tieneOp = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.nombre);
  const nombre = tieneOp ? sesionActiva.empleado.nombre : 'Sin ingresar';
  const rawCargo = tieneOp ? String(sesionActiva.empleado.cargo || '').trim() : '';
  const cargoNorm = rawCargo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cargoLabel = cargoNorm === 'administracion' ? 'Administradora' : rawCargo;

  const elOpReg = document.getElementById('hdr-operador-registrado');
  if (elOpReg) elOpReg.innerText = cargoLabel ? `${nombre} (${cargoLabel})` : nombre;

  const elPinNombre = document.getElementById('pin-operador-nombre');
  if (elPinNombre) elPinNombre.innerText = nombre;
}

function seleccionarEmpleadoLogin(id) {
  const lista = obtenerUsuariosLoginDisponibles();
  empleadoLoginSeleccionado = lista.find(e => String(e.id) === String(id)) || null;
  if (!empleadoLoginSeleccionado) return;

  const esAdmin = typeof esUsuarioAdministradora === 'function'
    ? esUsuarioAdministradora(empleadoLoginSeleccionado)
    : String(empleadoLoginSeleccionado.cargo || '').toLowerCase().includes('admin');

  const elInic = document.getElementById('login-emp-iniciales');
  const elNom = document.getElementById('login-emp-nombre');
  const elCar = document.getElementById('login-emp-cargo');
  if (elInic) {
    elInic.innerText = obtenerInicialesUsuarioLogin(empleadoLoginSeleccionado.nombre);
    elInic.className = esAdmin
      ? 'w-14 h-14 rounded-2xl bg-purple-600/35 border border-purple-400/50 flex items-center justify-center font-bold text-lg text-purple-100 tracking-wider'
      : 'w-14 h-14 rounded-2xl bg-sky-600/30 border border-sky-400/40 flex items-center justify-center font-bold text-lg text-white tracking-wider';
  }
  if (elNom) elNom.innerText = empleadoLoginSeleccionado.nombre || 'Usuario';
  if (elCar) elCar.innerText = empleadoLoginSeleccionado.cargo || 'Recepcionista';

  const vistaGrid = document.getElementById('vista-seleccion-usuario-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (vistaGrid) vistaGrid.classList.add('hidden');
  if (seccionPin) seccionPin.classList.remove('hidden');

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
  const vistaGrid = document.getElementById('vista-seleccion-usuario-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (vistaGrid) vistaGrid.classList.remove('hidden');
  if (seccionPin) seccionPin.classList.add('hidden');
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
  const lista = obtenerUsuariosLoginDisponibles();
  let empleadoEncontrado = null;
  if (empleadoLoginSeleccionado) {
    if (String(empleadoLoginSeleccionado.pin) === String(pinActual)) {
      empleadoEncontrado = empleadoLoginSeleccionado;
    }
  } else {
    empleadoEncontrado = lista.find(e => String(e.pin) === String(pinActual)) || null;
  }

  if (empleadoEncontrado) {
    iniciarSesion(empleadoEncontrado);
  } else {
    const errEl = document.getElementById('login-error');
    if (errEl) {
      errEl.innerText = empleadoLoginSeleccionado
        ? `Contraseña PIN incorrecta para ${empleadoLoginSeleccionado.nombre}. Verifique e intente nuevamente.`
        : 'Clave PIN no reconocida. Verifique sus 4 dígitos e intente nuevamente.';
      errEl.classList.remove('hidden');
    }
    pinActual = '';
    actualizarPinDots();
  }
}

window.addEventListener('keydown', (e) => {
  const loginEl = document.getElementById('pantalla-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (loginEl && !loginEl.classList.contains('hidden')) {
    const pinVisible = seccionPin && !seccionPin.classList.contains('hidden');
    if (pinVisible) {
      if (e.key >= '0' && e.key <= '9') pinPresionar(e.key);
      else if (e.key === 'Backspace') pinBorrar();
      else if (e.key === 'Escape') volverSeleccion();
    } else if (e.key === 'Escape') {
      if (sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga) {
        cerrarModalLoginEmpleado();
      }
    }
  }
});

function abrirModalLoginEmpleado() {
  renderListaEmpleados();
  volverSeleccion();
  const sesionValida = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga);
  const btnCerrar = document.getElementById('btn-cerrar-login-modal');
  if (btnCerrar) btnCerrar.classList.toggle('hidden', !sesionValida);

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

  empleadoLoginSeleccionado = null;
  pinActual = '';
  window._pinValidadoEnEstaCarga = true;

  let registroDia = null;
  if (typeof registrarIngresoPinDia === 'function') {
    registroDia = registrarIngresoPinDia(empReal, ahora);
  }

  const fechaHoyLogin = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahora) : FECHA_HOY;
  if (typeof asegurarSesionActivaDelDiaActual === 'function') {
    asegurarSesionActivaDelDiaActual(fechaHoyLogin);
  }

  const yaHayCajaAbierta = Boolean(sesionActiva && sesionActiva.empleado);
  if (yaHayCajaAbierta) {
    sesionActiva.empleado = empReal;
    sesionActiva.turno = empReal.turno;
    sesionActiva.fechaOperativa = fechaHoyLogin;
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
      fechaOperativa: fechaHoyLogin,
      empleado: empReal,
      turno: empReal.turno,
      horaInicio: (registroDia && registroDia.horaIngreso) ? registroDia.horaIngreso : ahora.toISOString(),
      ultimoCambioPinAt: ahora.toISOString(),
      operadoresParticipantes: [empReal.nombre],
      registros: [],

      // Caja Física Única ($250.00 fijo) dividida contablemente en Hospedaje ($200) y Bar ($50)
      fondoInicialHospedaje: fFijoHosp,
      recaudadoEfectivoHospedaje: 0,
      recaudadoTransferenciaHospedaje: 0,
      recaudadoDatafonoHospedaje: 0,

      fondoInicialBar: fFijoBar,
      recaudadoEfectivoBar: 0,
      recaudadoTransferenciaBar: 0,
      recaudadoDatafonoBar: 0,

      // Gastos Operativos, Anticipos, Reembolsos y Retiros del Día
      gastosTurno: [],
      reembolsosTurno: [],
      retirosAdmin: [],
      totalGastosHospedaje: 0,
      totalGastosBar: 0,
      totalAnticipos: 0,
      totalReembolsos: 0,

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
  const fondoUnicoTxt = (Number(sesionActiva.fondoInicialHospedaje || fFijoHosp) + Number(sesionActiva.fondoInicialBar || fFijoBar)).toFixed(2);
  registrarAccion(
    yaHayCajaAbierta ? 'CAMBIO DE OPERADOR (PIN)' : 'INGRESO POR PIN',
    empReal.nombre + ' validó PIN (Ingreso del día: ' + horaIngresoStr + ') · Caja Única Base: $' + fondoUnicoTxt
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
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'bar' && typeof renderVistaBar === 'function') {
    renderVistaBar();
  }
  if (typeof tickReloj === 'function') tickReloj();
}
