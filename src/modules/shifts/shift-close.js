/* ==========================================================================
   HOTEL NORTE — PROTOCOLO DE CIERRE DE TURNO Y ROTACIÓN DE HORARIO
   Archivo: src/modules/shifts/shift-close.js
   ========================================================================== */

function mostrarToastGuardadoAutomatico(nombreEmp, horaStr) {
  if (typeof document === 'undefined' || !document.body) return;
  let toast = document.getElementById('toast-guardado-auto');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-guardado-auto';
    toast.className = 'fixed bottom-5 right-5 z-[130] bg-emerald-900/95 text-emerald-100 border border-emerald-500/70 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 transition-opacity duration-300';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>Cambios guardados automáticamente (${horaStr}) · ${nombreEmp}</span>`;
  toast.classList.remove('hidden', 'opacity-0');
  if (window._toastGuardadoTimer) clearTimeout(window._toastGuardadoTimer);
  window._toastGuardadoTimer = setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.classList.add('hidden'), 260);
  }, 2400);
}

function guardarCambiosOperador() {
  if (!sesionActiva || !sesionActiva.empleado) {
    if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();
    return false;
  }
  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  const nombreEmp = sesionActiva.empleado.nombre || 'Operador';
  registrarAccion('GUARDAR CAMBIOS', `${nombreEmp} guardó cambios operativos bajo su PIN (${formatHora(ahora)}).`);

  if (typeof guardarStorage === 'function') {
    if (typeof window !== 'undefined') window._suspendChangeTracker = true;
    try {
      if (typeof registrosDiarios !== 'undefined') guardarStorage('registros_diarios', registrosDiarios, true);
      if (typeof empleados !== 'undefined') guardarStorage('empleados', empleados, true);
      if (typeof ventasBar !== 'undefined') guardarStorage('ventas_bar', ventasBar, true);
      if (typeof baseHistoricaHuespedes !== 'undefined') guardarStorage('huespedes_db', baseHistoricaHuespedes, true);
      if (typeof reservasBooking !== 'undefined') guardarStorage('reservas_booking', reservasBooking, true);
      if (typeof configCajas !== 'undefined') guardarStorage('config_cajas', configCajas, true);
      if (typeof habitacionesConfig !== 'undefined') guardarStorage('habitaciones_config', habitacionesConfig, true);
      if (typeof productosBar !== 'undefined') guardarStorage('productos_bar', productosBar, true);
      if (typeof turnosHistoricos !== 'undefined') guardarStorage('turnos_historicos', turnosHistoricos, true);
      guardarStorage('sesion_activa', sesionActiva, true);
    } finally {
      if (typeof window !== 'undefined') window._suspendChangeTracker = false;
    }
  }
  if (typeof marcarCambiosOperativosPendientes === 'function') {
    marcarCambiosOperativosPendientes(false);
  }

  const horaStr = formatHora(ahora);
  mostrarToastGuardadoAutomatico(nombreEmp, horaStr);

  // Bloquear sesión tras guardar cambios y regresar a la selección inicial de empleados
  if (typeof window !== 'undefined') window._pinValidadoEnEstaCarga = false;
  if (typeof UIModal !== 'undefined' && typeof UIModal.cerrarModalesOperativos === 'function') {
    UIModal.cerrarModalesOperativos();
  }
  if (typeof cambiarModoVista === 'function') {
    cambiarModoVista('rack');
  }
  const appEl = document.getElementById('app-principal');
  if (appEl) appEl.classList.add('hidden');
  if (typeof actualizarVisibilidadBotonAdmin === 'function') actualizarVisibilidadBotonAdmin();
  if (typeof actualizarHeaderOperadorUI === 'function') actualizarHeaderOperadorUI();
  if (typeof volverSeleccion === 'function') volverSeleccion();
  if (typeof renderListaEmpleados === 'function') renderListaEmpleados();
  if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();
  return true;
}

function obtenerHoraIngresoEmpleadoActual(emp, fallbackIso) {
  const hoyLocal = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY;
  const empReal = (Array.isArray(empleados) && emp)
    ? (empleados.find(e => e.id === emp.id || (emp.pin && e.pin === emp.pin)) || emp)
    : emp;
  const regHoy = empReal?.asistenciaDiaria?.[hoyLocal];
  if (regHoy && regHoy.horaIngreso) return new Date(regHoy.horaIngreso);
  const ayerLocal = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(new Date(Date.now() - 86400000)) : null;
  const regAyer = ayerLocal ? empReal?.asistenciaDiaria?.[ayerLocal] : null;
  if (regAyer && regAyer.horaIngreso && !regAyer.horaSalida) return new Date(regAyer.horaIngreso);
  return fallbackIso ? new Date(fallbackIso) : new Date();
}

function iniciarCierreTurno() {
  if (!sesionActiva || !sesionActiva.empleado) {
    abrirModalLoginEmpleado();
    return;
  }
  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  const inicio = obtenerHoraIngresoEmpleadoActual(sesionActiva.empleado, sesionActiva.horaInicio);
  const diffMs = Math.max(0, ahora - inicio);
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('cierre-empleado', sesionActiva.empleado.nombre);
  setT('cierre-turno', sesionActiva.turno);
  setT('cierre-inicio', formatHoraCompleta(inicio));
  setT('cierre-fin', formatHoraCompleta(ahora));
  setT('cierre-duracion', diffHrs + ' h ' + diffMins + ' min');

  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje ?? 30.00);
  const recHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const espHosp = fBaseHosp + recHosp;

  const fBaseBar = Number(configCajas?.fondoFijoBar ?? 3.00);
  const recBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
  const espBar = fBaseBar + recBar;

  setT('cierre-hosp-base', '$' + fBaseHosp.toFixed(2));
  setT('cierre-hosp-recaudado', (recHosp < 0 ? '-$' : '+$') + Math.abs(recHosp).toFixed(2));
  setT('cierre-hosp-esperado', '$' + espHosp.toFixed(2));

  setT('cierre-bar-base', '$' + fBaseBar.toFixed(2));
  setT('cierre-bar-recaudado', (recBar < 0 ? '-$' : '+$') + Math.abs(recBar).toFixed(2));
  setT('cierre-bar-esperado', '$' + espBar.toFixed(2));

  const gHospCie = Number(sesionActiva.totalGastosHospedaje || 0);
  const gBarCie = Number(sesionActiva.totalGastosBar || 0);
  const antCie = Number(sesionActiva.totalAnticipos || 0);
  const reemCie = Number(sesionActiva.totalReembolsos || 0);
  setT('cierre-gastos-hosp', '-$' + gHospCie.toFixed(2));
  setT('cierre-gastos-bar', '-$' + gBarCie.toFixed(2));
  setT('cierre-anticipos', '-$' + antCie.toFixed(2));
  setT('cierre-reembolsos', '-$' + reemCie.toFixed(2));
  const wrapEgCie = document.getElementById('cierre-egresos-resumen-wrap');
  if (wrapEgCie) wrapEgCie.classList.toggle('hidden', (gHospCie + gBarCie + antCie + reemCie) <= 0);


  const inpHosp = document.getElementById('cierre-fisico-hospedaje');
  const inpBar = document.getElementById('cierre-fisico-bar');
  if (inpHosp) inpHosp.value = espHosp.toFixed(2);
  if (inpBar) inpBar.value = espBar.toFixed(2);

  recalcularCuadraturaCierre();

  const listaMovs = document.getElementById('cierre-detalle-movimientos');
  if (listaMovs) {
    if (sesionActiva.registros.length === 0) {
      listaMovs.innerHTML = '<div class="text-slate-400 italic">Sin movimientos registrados en esta sesión.</div>';
    } else {
      listaMovs.innerHTML = sesionActiva.registros.map(r => `
        <div class="flex items-center justify-between py-1 border-b border-slate-100">
          <span class="font-semibold text-slate-800">${r.tipo} ${r.hab ? '#' + r.hab : ''}</span>
          <span class="text-slate-600 truncate max-w-[220px]">${r.descripcion}</span>
          <span class="font-mono text-[10px] text-slate-500">${formatHora(new Date(r.hora))}</span>
        </div>
      `).join('');
    }
  }

  document.getElementById('modal-cierre-sesion').classList.remove('hidden');
}

function cerrarSesionDesdeArqueo() {
  if (!sesionActiva || !sesionActiva.empleado) {
    cerrarModalArqueo();
    if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();
    return;
  }
  const resEmp = typeof calcularResumenCajaEmpleadoTurno === 'function'
    ? calcularResumenCajaEmpleadoTurno(sesionActiva.empleado.nombre, typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : null)
    : null;
  const fBaseHosp = resEmp ? resEmp.baseHotel : Number(configCajas?.fondoFijoHospedaje ?? 30.00);
  const recHosp = resEmp ? Math.round((resEmp.habEfectivo - resEmp.totalGastosYAnticipos) * 100) / 100 : Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const espHosp = Math.max(0, Math.round((fBaseHosp + recHosp) * 100) / 100);

  const fBaseBar = resEmp ? resEmp.baseBar : Number(configCajas?.fondoFijoBar ?? 3.00);
  const recBar = resEmp ? resEmp.barEfectivo : Number(sesionActiva.recaudadoEfectivoBar || 0);
  const espBar = Math.max(0, Math.round((fBaseBar + recBar) * 100) / 100);

  sesionActiva.recaudadoEfectivoHospedaje = recHosp;
  sesionActiva.recaudadoEfectivoBar = recBar;
  if (resEmp) {
    sesionActiva.recaudadoTransferenciaHospedaje = resEmp.habTransferencia;
    sesionActiva.recaudadoTransferenciaBar = resEmp.barTransferencia;
  }

  const inpHosp = document.getElementById('cierre-fisico-hospedaje');
  const inpBar = document.getElementById('cierre-fisico-bar');
  if (inpHosp) inpHosp.value = espHosp.toFixed(2);
  if (inpBar) inpBar.value = espBar.toFixed(2);

  cerrarModalArqueo();
  confirmarCierreSesion();
}

function confirmarCierreSesion(fechaHoraOverride = null) {
  if (!sesionActiva || !sesionActiva.empleado) return;
  const ahora = fechaHoraOverride instanceof Date ? fechaHoraOverride : (typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date());

  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje ?? 30.00);
  const recHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const espHosp = fBaseHosp + recHosp;

  const fBaseBar = Number(configCajas?.fondoFijoBar ?? 3.00);
  const recBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
  const espBar = fBaseBar + recBar;

  const inpHosp = document.getElementById('cierre-fisico-hospedaje');
  const inpBar = document.getElementById('cierre-fisico-bar');
  const rawHosp = inpHosp && inpHosp.value !== undefined && inpHosp.value !== null ? String(inpHosp.value).trim() : '';
  const rawBar = inpBar && inpBar.value !== undefined && inpBar.value !== null ? String(inpBar.value).trim() : '';
  const fisHosp = rawHosp !== '' ? Math.max(0, parseFloat(rawHosp) || 0) : espHosp;
  const fisBar = rawBar !== '' ? Math.max(0, parseFloat(rawBar) || 0) : espBar;

  const difHosp = Math.round((fisHosp - espHosp) * 100) / 100;
  const difBar = Math.round((fisBar - espBar) * 100) / 100;

  const retiroHosp = Math.max(0, Math.round((fisHosp - fBaseHosp) * 100) / 100);
  const quedanHosp = Math.min(fisHosp, fBaseHosp);

  const retiroBar = Math.max(0, Math.round((fisBar - fBaseBar) * 100) / 100);
  const quedanBar = Math.min(fisBar, fBaseBar);

  const totalRetiroAdmin = Math.round((retiroHosp + retiroBar) * 100) / 100;
  const totalFondosQuedan = Math.round((quedanHosp + quedanBar) * 100) / 100;

  registrarAccion('REPORTE DE SALIDA', `${sesionActiva.empleado.nombre} registró salida. Retiro Administradora: $${totalRetiroAdmin.toFixed(2)} (Hosp: $${retiroHosp.toFixed(2)}, Bar: $${retiroBar.toFixed(2)}). Fondos en hotel: $${totalFondosQuedan.toFixed(2)}.`);

  const regAsistencia = (typeof registrarSalidaEmpleadoDia === 'function')
    ? registrarSalidaEmpleadoDia(sesionActiva.empleado, ahora)
    : null;
  const horaInicioReal = (regAsistencia && regAsistencia.horaIngreso)
    ? regAsistencia.horaIngreso
    : sesionActiva.horaInicio;
  const duracionTexto = (typeof formatearDuracionHorasMinutos === 'function' && regAsistencia)
    ? formatearDuracionHorasMinutos(regAsistencia.minutosTrabajados)
    : (() => {
      const dMs = Math.max(0, ahora.getTime() - new Date(horaInicioReal).getTime());
      const mins = Math.round(dMs / 60000);
      return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
    })();

  const turnoFinalizado = {
    id: sesionActiva.idTurno,
    empleado: sesionActiva.empleado.nombre,
    cargo: sesionActiva.empleado.cargo,
    turno: sesionActiva.turno,
    horaInicio: horaInicioReal,
    horaFin: ahora.toISOString(),

    // Liquidación Caja Hospedaje
    cajaHospedaje: {
      fondoBase: fBaseHosp,
      recaudadoEfectivo: recHosp,
      totalEsperadoGaveta: espHosp,
      conteoFisico: fisHosp,
      diferencia: difHosp,
      retiroAdministradora: retiroHosp,
      fondoRemanenteGaveta: quedanHosp,
      transferencias: Number(sesionActiva.recaudadoTransferenciaHospedaje || 0),
      datafono: Number(sesionActiva.recaudadoDatafonoHospedaje || 0)
    },

    // Liquidación Caja Bar
    cajaBar: {
      fondoBase: fBaseBar,
      recaudadoEfectivo: recBar,
      totalEsperadoGaveta: espBar,
      conteoFisico: fisBar,
      diferencia: difBar,
      retiroAdministradora: retiroBar,
      fondoRemanenteGaveta: quedanBar,
      transferencias: Number(sesionActiva.recaudadoTransferenciaBar || 0),
      datafono: Number(sesionActiva.recaudadoDatafonoBar || 0)
    },

    // Protocolo de Rotación
    retiroTotalAdministradora: Math.max(0, Number(totalRetiroAdmin || 0)),
    fondosFijosRemanentesHotel: Math.max(0, Number(totalFondosQuedan || 0)),

    // Totales globales compatibles
    totalPagado: Math.max(0, Number(sesionActiva.totalPagado || 0)),
    totalEfectivo: Math.max(0, Number((fisHosp + fisBar) || 0)),
    totalTransferencia: Math.max(0, Number(sesionActiva.totalTransferencia || 0)),
    totalDatafono: Math.max(0, Number(sesionActiva.totalDatafono || 0)),
    totalDebito: Math.max(0, Number(sesionActiva.totalDebito || 0)),
    registros: Array.isArray(sesionActiva.registros) ? [...sesionActiva.registros] : []
  };

  turnosHistoricos.unshift(turnoFinalizado);
  guardarStorage('turnos_historicos', turnosHistoricos, true);

  sesionActiva = null;
  guardarStorage('sesion_activa', null);
  if (typeof window !== 'undefined') window._pinValidadoEnEstaCarga = false;

  if (typeof UIModal !== 'undefined' && typeof UIModal.cerrarModalesOperativos === 'function') {
    UIModal.cerrarModalesOperativos();
  }
  const modalCierre = document.getElementById('modal-cierre-sesion');
  if (modalCierre) modalCierre.classList.add('hidden');
  const appEl = document.getElementById('app-principal');
  if (appEl) appEl.classList.add('hidden');
  const elEmpCierre = document.getElementById('hdr-empleado'); if (elEmpCierre) elEmpCierre.innerText = 'Sin operador activo';
  const elTurnoCierre = document.getElementById('hdr-turno'); if (elTurnoCierre) elTurnoCierre.innerText = 'Pendiente de PIN';
  const elInicioCierre = document.getElementById('hdr-hora-inicio'); if (elInicioCierre) elInicioCierre.innerText = '—';
  volverSeleccion();
  renderListaEmpleados();
  if (typeof actualizarHeaderOperadorUI === 'function') actualizarHeaderOperadorUI();
  if (typeof actualizarVisibilidadBotonAdmin === 'function') {
    actualizarVisibilidadBotonAdmin();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();

  UIModal.aviso({
    titulo: 'Salida Registrada con Éxito',
    subtitulo: 'Hotel Norte · Registro de Asistencia y Cuadre de Cajas',
    mensaje: `Se registró la hora de salida de "${turnoFinalizado.empleado}". Tiempo total trabajado hoy: ${duracionTexto}. La administradora retira $${totalRetiroAdmin.toFixed(2)} y quedan $${totalFondosQuedan.toFixed(2)} en cajas.`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Colaborador', valor: turnoFinalizado.empleado },
      { etiqueta: 'Hora de Ingreso (1er PIN)', valor: formatHoraCompleta(new Date(horaInicioReal)) },
      { etiqueta: 'Hora de Salida', valor: formatHoraCompleta(ahora) },
      { etiqueta: 'Tiempo Real Trabajado', valor: duracionTexto },
      { etiqueta: 'Ganancia Retirada por Administradora', valor: '$' + totalRetiroAdmin.toFixed(2) },
      { etiqueta: 'Fondos Fijos en Hotel', valor: `$${totalFondosQuedan.toFixed(2)} ($${quedanHosp.toFixed(2)} Hosp · $${quedanBar.toFixed(2)} Bar)` }
    ]
  });
}
