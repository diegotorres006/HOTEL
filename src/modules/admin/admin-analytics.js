/* ==========================================================================
   HOTEL NORTE — AUDITORÍA Y RESUMEN ANALÍTICO TIPO EXCEL DE EMPLEADOS
   Archivo: src/modules/admin/admin-analytics.js
   ========================================================================== */

function _obtenerHoyLocalAnalytics(ahoraRef = new Date()) {
  if (typeof obtenerFechaLocalISO === 'function') return obtenerFechaLocalISO(ahoraRef);
  if (typeof formatearFechaLocalISO === 'function') return formatearFechaLocalISO(ahoraRef);
  return new Date(ahoraRef).toISOString().slice(0, 10);
}

function _restarDiasISO(fechaISO, dias) {
  const base = new Date(fechaISO + 'T12:00:00');
  base.setDate(base.getDate() - Number(dias || 0));
  return _obtenerHoyLocalAnalytics(base);
}

function obtenerRangoFechasResumenAdmin(ahoraRef = new Date()) {
  const hoy = _obtenerHoyLocalAnalytics(ahoraRef);
  const inpDesde = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-desde') : null;
  const inpHasta = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-hasta') : null;
  const desde = (inpDesde && inpDesde.value) ? inpDesde.value.trim() : hoy;
  const hasta = (inpHasta && inpHasta.value) ? inpHasta.value.trim() : hoy;
  return { desde, hasta };
}

function _sincronizarVisibilidadRangoFechas(periodo) {
  const wrap = typeof document !== 'undefined' ? document.getElementById('resumen-rango-fechas-wrap') : null;
  if (!wrap) return;
  const esRango = periodo === 'rango';
  wrap.classList.toggle('is-collapsed', !esRango);

  if (esRango) {
    const hoy = _obtenerHoyLocalAnalytics();
    const inpDesde = document.getElementById('resumen-fecha-desde');
    const inpHasta = document.getElementById('resumen-fecha-hasta');
    if (inpDesde && !inpDesde.value) inpDesde.value = hoy;
    if (inpHasta && !inpHasta.value) inpHasta.value = hoy;
  }
}

function alCambiarPeriodoResumenAdmin() {
  const periodo = document.getElementById('select-resumen-periodo')?.value || 'hoy';
  _sincronizarVisibilidadRangoFechas(periodo);
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function fijarRangoDesdeHoyAdmin() {
  const hoy = _obtenerHoyLocalAnalytics();
  const inpDesde = document.getElementById('resumen-fecha-desde');
  const inpHasta = document.getElementById('resumen-fecha-hasta');
  if (inpDesde) inpDesde.value = hoy;
  if (inpHasta && !inpHasta.value) inpHasta.value = hoy;
  const selPer = document.getElementById('select-resumen-periodo');
  if (selPer) selPer.value = 'rango';
  _sincronizarVisibilidadRangoFechas('rango');
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function seleccionarEmpleadoResumenDesdeTabla(empId) {
  empleadoResumenSeleccionadoId = parseInt(empId, 10);
  const sel = document.getElementById('select-resumen-empleado');
  if (sel) sel.value = String(empleadoResumenSeleccionadoId);
  cargarDetalleResumenEmpleado(empleadoResumenSeleccionadoId);
}

function renderAdminResumenEmpleados() {
  const select = document.getElementById('select-resumen-empleado');
  if (!select) return;

  select.innerHTML = empleados.map(e => {
    return `<option value="${e.id}" ${e.id === empleadoResumenSeleccionadoId ? 'selected' : ''}>${e.nombre} (${e.cargo})</option>`;
  }).join('');

  if (!empleadoResumenSeleccionadoId && empleados.length > 0) {
    empleadoResumenSeleccionadoId = empleados[0].id;
  }

  select.value = empleadoResumenSeleccionadoId;

  const selPeriodo = document.getElementById('select-resumen-periodo');
  const periodoActual = selPeriodo ? (selPeriodo.value || 'hoy') : 'hoy';
  _sincronizarVisibilidadRangoFechas(periodoActual);

  cargarDetalleResumenEmpleado(empleadoResumenSeleccionadoId);
}

function verResumenEmpleadoDirecto(empId) {
  empleadoResumenSeleccionadoId = empId;
  cambiarTabAdmin('resumen');
}

function obtenerEtiquetaPeriodoResumen(periodo = 'hoy', rangoPersonalizado = null, ahoraRef = new Date()) {
  const hoy = _obtenerHoyLocalAnalytics(ahoraRef);
  if (periodo === 'hoy') return `Hoy (${hoy})`;
  if (periodo === 'rango') {
    const r = rangoPersonalizado || obtenerRangoFechasResumenAdmin(ahoraRef);
    const d = r.desde || hoy;
    const h = r.hasta || hoy;
    return d <= h ? `${d} al ${h}` : `${h} al ${d}`;
  }
  if (periodo === 'ultimo_mes') return `Último mes (${_restarDiasISO(hoy, 29)} al ${hoy})`;
  if (periodo === 'ultimo_anio') return `Último año (${_restarDiasISO(hoy, 364)} al ${hoy})`;
  if (periodo === 'semana') return 'Esta semana';
  if (periodo === 'mes') return `Este mes (${hoy.slice(0, 7)})`;
  return 'Todo el historial';
}

function perteneceAPeriodoAsistencia(fechaStr, periodo = 'todo', ahoraRef = new Date(), rangoPersonalizado = null) {
  if (!fechaStr) return false;
  if (periodo === 'todo') return true;

  const hoyLocal = _obtenerHoyLocalAnalytics(ahoraRef);
  if (periodo === 'hoy') return fechaStr === hoyLocal;

  if (periodo === 'rango') {
    const r = rangoPersonalizado || obtenerRangoFechasResumenAdmin(ahoraRef);
    const d1 = r?.desde ? String(r.desde).slice(0, 10) : hoyLocal;
    const d2 = r?.hasta ? String(r.hasta).slice(0, 10) : hoyLocal;
    const minF = d1 <= d2 ? d1 : d2;
    const maxF = d1 <= d2 ? d2 : d1;
    return fechaStr >= minF && fechaStr <= maxF;
  }

  if (periodo === 'ultimo_mes') {
    const desde30 = _restarDiasISO(hoyLocal, 29);
    return fechaStr >= desde30 && fechaStr <= hoyLocal;
  }

  if (periodo === 'ultimo_anio') {
    const desde365 = _restarDiasISO(hoyLocal, 364);
    return fechaStr >= desde365 && fechaStr <= hoyLocal;
  }

  if (periodo === 'mes') return fechaStr.slice(0, 7) === hoyLocal.slice(0, 7);

  if (periodo === 'semana') {
    const base = new Date(hoyLocal + 'T00:00:00');
    const diaSemana = base.getDay(); // 0=Dom..6=Sab
    const offsetLunes = diaSemana === 0 ? -6 : (1 - diaSemana);
    const lunes = new Date(base.getTime() + offsetLunes * 86400000);
    const domingo = new Date(lunes.getTime() + 6 * 86400000);
    const iniStr = _obtenerHoyLocalAnalytics(lunes);
    const finStr = _obtenerHoyLocalAnalytics(domingo);
    return fechaStr >= iniStr && fechaStr <= finStr;
  }

  return true;
}

function _coincideEmpleadoConTurno(emp, turno) {
  if (!emp || !turno) return false;
  if (typeof turno.empleado === 'string') {
    return turno.empleado.trim().toLowerCase() === String(emp.nombre || '').trim().toLowerCase();
  }
  if (turno.empleado && typeof turno.empleado === 'object') {
    if (turno.empleado.id != null && String(turno.empleado.id) === String(emp.id)) return true;
    if (turno.empleado.nombre && emp.nombre) {
      return turno.empleado.nombre.trim().toLowerCase() === emp.nombre.trim().toLowerCase();
    }
  }
  return false;
}

function _obtenerFechaTurnoISO(turno, ahoraRef = new Date()) {
  if (!turno) return _obtenerHoyLocalAnalytics(ahoraRef);
  if (turno.horaInicio) {
    const d = new Date(turno.horaInicio);
    if (!Number.isNaN(d.getTime())) return _obtenerHoyLocalAnalytics(d);
    if (String(turno.horaInicio).length >= 10) return String(turno.horaInicio).slice(0, 10);
  }
  if (turno.horaFin) {
    const d = new Date(turno.horaFin);
    if (!Number.isNaN(d.getTime())) return _obtenerHoyLocalAnalytics(d);
    if (String(turno.horaFin).length >= 10) return String(turno.horaFin).slice(0, 10);
  }
  if (turno.fechaApertura) return String(turno.fechaApertura).slice(0, 10);
  if (turno.fecha) return String(turno.fecha).slice(0, 10);
  return _obtenerHoyLocalAnalytics(ahoraRef);
}

/**
 * Calcula la recaudación real de un turno desglosada entre Hotel (Hospedaje) y Bar,
 * compensando cualquier retiro intermedio hecho por la Administradora para no perder
 * el registro real de lo recaudado por el colaborador.
 */
function calcularRecaudacionTurnoDesglosada(turno) {
  if (!turno) return { recaudadoHotel: 0, recaudadoBar: 0, totalRecaudado: 0 };

  let retirosHotelTurno = 0;
  let retirosBarTurno = 0;
  if (Array.isArray(turno.registros)) {
    turno.registros.forEach(r => {
      if (r && String(r.tipo || '').toUpperCase() === 'RETIRO CAJA') {
        retirosHotelTurno += Math.max(0, Number(r.retiroHotel || 0));
        retirosBarTurno += Math.max(0, Number(r.retiroBar || 0));
      }
    });
  }

  // Compatible con turnos cerrados (cajaHospedaje/cajaBar) y sesiones activas (recaudadoEfectivoHospedaje/Bar)
  const barEf = turno.cajaBar ? Number(turno.cajaBar.recaudadoEfectivo || 0) : Number(turno.recaudadoEfectivoBar || 0);
  const barTr = turno.cajaBar ? Number(turno.cajaBar.transferencias || 0) : Number(turno.recaudadoTransferenciaBar || 0);
  const barDf = turno.cajaBar ? Number(turno.cajaBar.datafono || 0) : Number(turno.recaudadoDatafonoBar || 0);
  const rawBar = barEf + barTr + barDf + retirosBarTurno;
  const recaudadoBar = Math.max(0, Math.round(rawBar * 100) / 100);

  const hospEf = turno.cajaHospedaje ? Number(turno.cajaHospedaje.recaudadoEfectivo || 0) : Number(turno.recaudadoEfectivoHospedaje || 0);
  const hospTr = turno.cajaHospedaje ? Number(turno.cajaHospedaje.transferencias || 0) : Number(turno.recaudadoTransferenciaHospedaje || 0);
  const hospDf = turno.cajaHospedaje ? Number(turno.cajaHospedaje.datafono || 0) : Number(turno.recaudadoDatafonoHospedaje || 0);
  const rawHotelCaja = hospEf + hospTr + hospDf + retirosHotelTurno;

  const totalPagadoTurno = Math.max(0, Number(turno.totalPagado || 0));
  const hotelDesdeTotal = totalPagadoTurno > 0
    ? Math.max(0, Math.round((totalPagadoTurno - recaudadoBar) * 100) / 100)
    : 0;

  const recaudadoHotel = Math.max(0, Math.round(Math.max(rawHotelCaja, hotelDesdeTotal) * 100) / 100);
  const totalRecaudado = Math.round((recaudadoHotel + recaudadoBar) * 100) / 100;

  return { recaudadoHotel, recaudadoBar, totalRecaudado };
}

function calcularAnticiposEmpleadoPeriodo(emp, periodo = 'todo', ahoraRef = new Date(), rangoPersonalizado = null) {
  if (!emp) return { lista: [], totalAnticipos: 0 };
  const mapaPorId = new Map();
  const baseAnt = Array.isArray(emp.anticipos) ? emp.anticipos : [];
  baseAnt.forEach(a => {
    if (!a || !perteneceAPeriodoAsistencia(a.fecha, periodo, ahoraRef, rangoPersonalizado)) return;
    mapaPorId.set(a.id || `${a.fecha}-${a.hora}-${a.monto}`, {
      ...a,
      monto: Number(a.monto || 0)
    });
  });

  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.gastosTurno)) {
    sesionActiva.gastosTurno.forEach(g => {
      if (!g || g.tipo !== 'anticipo' || g.empleadoId !== emp.id) return;
      if (!perteneceAPeriodoAsistencia(g.fecha, periodo, ahoraRef, rangoPersonalizado)) return;
      if (!mapaPorId.has(g.id)) {
        mapaPorId.set(g.id, {
          id: g.id,
          fecha: g.fecha,
          hora: g.hora,
          monto: Number(g.monto || 0),
          motivo: g.concepto || 'Anticipo de sueldo',
          caja: g.caja || 'hospedaje',
          autorizadoPor: g.operador || 'Sistema'
        });
      }
    });
  }

  const lista = Array.from(mapaPorId.values());
  const totalAnticipos = Number(lista.reduce((acc, a) => acc + (Number(a.monto) || 0), 0).toFixed(2));
  return { lista, totalAnticipos };
}

function calcularEstadisticasAsistenciaEmpleado(emp, periodo = 'todo', ahoraRef = new Date(), rangoPersonalizado = null) {
  if (!emp) return { filas: [], diasTrabajados: 0, totalMinutos: 0, totalHoras: 0, totalSueldo: 0, totalAnticipos: 0, sueldoNeto: 0, anticiposLista: [], tarifaHora: 0 };
  const tarifaEmp = Number(emp.tarifaHora || 0);
  const mapaAsis = (emp.asistenciaDiaria && typeof emp.asistenciaDiaria === 'object') ? emp.asistenciaDiaria : {};
  const fechasSet = new Set(Object.keys(mapaAsis));

  const turnosLegacy = Array.isArray(turnosHistoricos)
    ? turnosHistoricos.filter(t => _coincideEmpleadoConTurno(emp, t))
    : [];

  const registrosCombinados = [];

  Object.keys(mapaAsis).forEach(f => {
    const r = mapaAsis[f];
    if (!r || !r.horaIngreso) return;
    if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef, rangoPersonalizado)) return;
    const ms = r.horaSalida
      ? Math.max(0, new Date(r.horaSalida).getTime() - new Date(r.horaIngreso).getTime())
      : 0;
    const mins = r.horaSalida ? Math.round(ms / 60000) : 0;
    const hrs = r.horaSalida ? (ms / 3600000) : 0;
    const tarifaFila = Number(r.tarifaHora > 0 ? r.tarifaHora : tarifaEmp);
    const sueldoFila = r.horaSalida ? Math.round(hrs * tarifaFila * 100) / 100 : 0;
    registrosCombinados.push({
      fecha: f,
      horaIngreso: r.horaIngreso,
      horaSalida: r.horaSalida || null,
      minutosTrabajados: mins,
      horasTrabajadas: Number(hrs.toFixed(2)),
      tarifaHora: tarifaFila,
      sueldoCalculado: sueldoFila
    });
  });

  turnosLegacy.forEach(t => {
    const f = _obtenerFechaTurnoISO(t, ahoraRef);
    if (!f || fechasSet.has(f)) return;
    if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef, rangoPersonalizado)) return;
    if (t.horaInicio && t.horaFin) {
      const ms = Math.max(0, new Date(t.horaFin).getTime() - new Date(t.horaInicio).getTime());
      const hrs = ms / 3600000;
      const mins = Math.round(ms / 60000);
      registrosCombinados.push({
        fecha: f,
        horaIngreso: t.horaInicio,
        horaSalida: t.horaFin,
        minutosTrabajados: mins,
        horasTrabajadas: Number(hrs.toFixed(2)),
        tarifaHora: tarifaEmp,
        sueldoCalculado: Math.round(hrs * tarifaEmp * 100) / 100
      });
    }
  });

  registrosCombinados.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

  const totalMinutos = registrosCombinados.reduce((acc, f) => acc + Number(f.minutosTrabajados || 0), 0);
  const totalHorasExact = totalMinutos / 60;
  const totalHoras = Number(totalHorasExact.toFixed(2));
  const totalSueldo = Number(registrosCombinados.reduce((acc, f) => acc + Number(f.sueldoCalculado || 0), 0).toFixed(2));
  const antData = calcularAnticiposEmpleadoPeriodo(emp, periodo, ahoraRef, rangoPersonalizado);
  const totalAnticipos = antData.totalAnticipos;
  const sueldoNeto = Math.max(0, Math.round((totalSueldo - totalAnticipos) * 100) / 100);

  return {
    filas: registrosCombinados,
    diasTrabajados: registrosCombinados.length,
    totalMinutos,
    totalHoras,
    totalSueldo,
    totalAnticipos,
    sueldoNeto,
    anticiposLista: antData.lista,
    tarifaHora: tarifaEmp
  };
}

/**
 * Construye la planilla consolidada tipo Excel por fecha para un colaborador en el período dado:
 * combina horas trabajadas (asistencia PIN + cierres), recaudación desglosada (Hotel / Bar / Total),
 * sueldo diario y estado del reporte de salida.
 */
function construirPlanillaExcelEmpleado(emp, periodo = 'hoy', rangoPersonalizado = null, ahoraRef = new Date()) {
  const vacio = {
    filas: [],
    totales: {
      dias: 0,
      turnosCerrados: 0,
      totalMinutos: 0,
      totalHoras: 0,
      recaudadoHotel: 0,
      recaudadoBar: 0,
      totalRecaudado: 0,
      totalSueldo: 0,
      totalAnticipos: 0,
      sueldoNeto: 0,
      anticiposCount: 0,
      tarifaHora: Number(emp?.tarifaHora || 0),
      totalCheckins: 0,
      totalDiferenciasCaja: 0,
      reportoSalidaEnPeriodo: false,
      enTurnoActivo: false
    }
  };
  if (!emp) return vacio;

  const statsAsis = calcularEstadisticasAsistenciaEmpleado(emp, periodo, ahoraRef, rangoPersonalizado);
  const mapaFilas = new Map();

  const asegurarFila = (fecha) => {
    if (!mapaFilas.has(fecha)) {
      mapaFilas.set(fecha, {
        fecha,
        horaIngreso: null,
        horaSalida: null,
        minutosTrabajados: 0,
        horasTrabajadas: 0,
        tarifaHora: Number(emp.tarifaHora || 0),
        sueldoCalculado: 0,
        recaudadoHotel: 0,
        recaudadoBar: 0,
        totalRecaudado: 0,
        turnosCerrados: 0,
        checkins: 0,
        diferenciaCaja: 0,
        enTurnoActivo: false
      });
    }
    return mapaFilas.get(fecha);
  };

  // 1. Asistencia diaria (1er PIN -> Salida)
  statsAsis.filas.forEach(f => {
    const fila = asegurarFila(f.fecha);
    fila.horaIngreso = f.horaIngreso || fila.horaIngreso;
    fila.horaSalida = f.horaSalida || fila.horaSalida;
    fila.minutosTrabajados = Number(f.minutosTrabajados || 0);
    fila.horasTrabajadas = Number(f.horasTrabajadas || 0);
    fila.tarifaHora = Number(f.tarifaHora || emp.tarifaHora || 0);
    fila.sueldoCalculado = Number(f.sueldoCalculado || 0);
  });

  // 2. Turnos cerrados reportados (Reportar Salida) en turnosHistoricos
  const turnosEmp = Array.isArray(turnosHistoricos)
    ? turnosHistoricos.filter(t => _coincideEmpleadoConTurno(emp, t))
    : [];

  let totalTurnosCerrados = 0;
  let totalDiferenciasCaja = 0;
  let totalCheckinsTurnos = 0;

  turnosEmp.forEach(t => {
    const fechaTurno = _obtenerFechaTurnoISO(t, ahoraRef);
    if (!perteneceAPeriodoAsistencia(fechaTurno, periodo, ahoraRef, rangoPersonalizado)) return;

    const fila = asegurarFila(fechaTurno);
    const rec = calcularRecaudacionTurnoDesglosada(t);
    fila.recaudadoHotel = Math.round((fila.recaudadoHotel + rec.recaudadoHotel) * 100) / 100;
    fila.recaudadoBar = Math.round((fila.recaudadoBar + rec.recaudadoBar) * 100) / 100;
    fila.totalRecaudado = Math.round((fila.recaudadoHotel + fila.recaudadoBar) * 100) / 100;
    fila.turnosCerrados += 1;
    totalTurnosCerrados += 1;

    const dif = (Number(t.cajaHospedaje?.diferencia || 0) + Number(t.cajaBar?.diferencia || 0)) || Number(t.diferencia || 0);
    fila.diferenciaCaja = Math.round((fila.diferenciaCaja + dif) * 100) / 100;
    totalDiferenciasCaja = Math.round((totalDiferenciasCaja + dif) * 100) / 100;

    if (Array.isArray(t.registros)) {
      const ck = t.registros.filter(r => r.tipo === 'CHECK-IN').length;
      fila.checkins += ck;
      totalCheckinsTurnos += ck;
    }

    if (!fila.horaIngreso && t.horaInicio) fila.horaIngreso = t.horaInicio;
    if (!fila.horaSalida && t.horaFin) fila.horaSalida = t.horaFin;
  });

  // 3. Turno actualmente abierto del empleado (si aplica dentro del período)
  let enTurnoActivoGlobal = false;
  if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && _coincideEmpleadoConTurno(emp, sesionActiva)) {
    const fechaActiva = _obtenerFechaTurnoISO(sesionActiva, ahoraRef);
    if (perteneceAPeriodoAsistencia(fechaActiva, periodo, ahoraRef, rangoPersonalizado)) {
      enTurnoActivoGlobal = true;
      const fila = asegurarFila(fechaActiva);
      const recLive = calcularRecaudacionTurnoDesglosada(sesionActiva);
      fila.recaudadoHotel = Math.round((fila.recaudadoHotel + recLive.recaudadoHotel) * 100) / 100;
      fila.recaudadoBar = Math.round((fila.recaudadoBar + recLive.recaudadoBar) * 100) / 100;
      fila.totalRecaudado = Math.round((fila.recaudadoHotel + fila.recaudadoBar) * 100) / 100;
      fila.enTurnoActivo = true;
      if (!fila.horaIngreso && sesionActiva.horaInicio) fila.horaIngreso = sesionActiva.horaInicio;
      if (Array.isArray(sesionActiva.registros)) {
        const ckLive = sesionActiva.registros.filter(r => r.tipo === 'CHECK-IN').length;
        fila.checkins += ckLive;
        totalCheckinsTurnos += ckLive;
      }
    }
  }

  const filas = Array.from(mapaFilas.values()).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

  const recaudadoHotel = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoHotel || 0), 0) * 100) / 100;
  const recaudadoBar = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoBar || 0), 0) * 100) / 100;
  const totalRecaudado = Math.round((recaudadoHotel + recaudadoBar) * 100) / 100;
  const totalMinutos = filas.reduce((acc, f) => acc + Number(f.minutosTrabajados || 0), 0);
  const totalHoras = Number((totalMinutos / 60).toFixed(2));
  const totalSueldo = Math.round(filas.reduce((acc, f) => acc + Number(f.sueldoCalculado || 0), 0) * 100) / 100;

  return {
    filas,
    totales: {
      dias: filas.length,
      turnosCerrados: totalTurnosCerrados,
      totalMinutos,
      totalHoras,
      recaudadoHotel,
      recaudadoBar,
      totalRecaudado,
      totalSueldo,
      totalAnticipos: statsAsis.totalAnticipos,
      sueldoNeto: Math.max(0, Math.round((totalSueldo - statsAsis.totalAnticipos) * 100) / 100),
      anticiposCount: Array.isArray(statsAsis.anticiposLista) ? statsAsis.anticiposLista.length : 0,
      tarifaHora: statsAsis.tarifaHora,
      totalCheckins: totalCheckinsTurnos,
      totalDiferenciasCaja,
      reportoSalidaEnPeriodo: totalTurnosCerrados > 0,
      enTurnoActivo: enTurnoActivoGlobal
    }
  };
}

function contarHuespedesRegistradosPorEmpleado(emp) {
  if (!emp) return 0;
  let total = 0;
  const vistos = new Set();
  if (typeof registrosDiarios === 'object' && registrosDiarios) {
    Object.values(registrosDiarios).forEach(lista => {
      if (!Array.isArray(lista)) return;
      lista.forEach(h => {
        if (h && h.huesped && h.registradoPor === emp.nombre) {
          const clave = h.estanciaId || `${h.fechaIngreso || ''}-${h.id}-${h.huesped.nombre}`;
          if (!vistos.has(clave)) {
            vistos.add(clave);
            total++;
          }
        }
        if (h && Array.isArray(h.estanciasPasadas)) {
          h.estanciasPasadas.forEach(est => {
            if (est && est.registradoPor === emp.nombre) total++;
          });
        }
      });
    });
  }
  return total;
}

function cargarDetalleResumenEmpleado(empId) {
  empleadoResumenSeleccionadoId = parseInt(empId, 10);
  const emp = empleados.find(x => x.id === empleadoResumenSeleccionadoId);
  if (!emp) return;

  const periodo = document.getElementById('select-resumen-periodo')?.value || 'hoy';
  const rango = periodo === 'rango' ? obtenerRangoFechasResumenAdmin() : null;
  _sincronizarVisibilidadRangoFechas(periodo);

  const planilla = construirPlanillaExcelEmpleado(emp, periodo, rango);
  const tot = planilla.totales;
  const tiempoTextoTotal = typeof formatearDuracionHorasMinutos === 'function'
    ? formatearDuracionHorasMinutos(tot.totalMinutos)
    : `${Math.floor(tot.totalMinutos / 60)}h ${String(tot.totalMinutos % 60).padStart(2, '0')}m`;

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('re-emp-nombre', emp.nombre);
  setT('re-emp-cargo', `(${emp.cargo} · ${emp.turno})`);
  setT('re-periodo-badge', obtenerEtiquetaPeriodoResumen(periodo, rango));

  setT('re-total-turnos', String(tot.turnosCerrados));
  setT('re-total-recaudado', '$' + tot.totalRecaudado.toFixed(2));
  setT('re-total-recaudado-hotel', '$' + tot.recaudadoHotel.toFixed(2));
  setT('re-total-ventas-bar', '$' + tot.recaudadoBar.toFixed(2));
  setT('re-total-checkins', String(periodo === 'todo' ? Math.max(tot.totalCheckins, contarHuespedesRegistradosPorEmpleado(emp)) : tot.totalCheckins));

  setT('re-dias-asistencia', String(tot.dias));
  setT('re-horas-reales', `${tiempoTextoTotal} (${tot.totalHoras.toFixed(2)} h)`);
  setT('re-tarifa-hora-lbl', `$${tot.tarifaHora.toFixed(2)}/h`);
  setT('re-sueldo-calculado', `$${tot.totalSueldo.toFixed(2)}`);
  setT('re-total-anticipos', `-$${Number(tot.totalAnticipos || 0).toFixed(2)}`);
  setT('re-anticipos-count', `${tot.anticiposCount} anticipo(s)`);
  setT('re-sueldo-neto', `$${Number(tot.sueldoNeto || 0).toFixed(2)}`);

  const difEl = document.getElementById('re-diferencia-caja');
  if (difEl) {
    const dif = tot.totalDiferenciasCaja;
    difEl.innerText = (dif >= 0 ? '+$' : '-$') + Math.abs(dif).toFixed(2);
    difEl.className = 'font-mono font-bold ' + (Math.abs(dif) < 0.01 ? 'text-slate-200' : (dif > 0 ? 'text-emerald-400' : 'text-red-400'));
  }

  // 1. Planilla Tipo Excel (por día) del Empleado Seleccionado
  const tbodyExcel = document.getElementById('tbody-excel-resumen-empleado');
  const tfootExcel = document.getElementById('tfoot-excel-resumen-empleado');
  if (tbodyExcel) {
    if (planilla.filas.length === 0) {
      tbodyExcel.innerHTML = `
        <tr>
          <td colspan="8" class="text-center py-7 px-4 text-slate-400 text-xs border border-slate-800 bg-slate-950/60">
            Sin horas trabajadas ni reportes de salida registrados para <strong>${emp.nombre}</strong> en el período seleccionado.
          </td>
        </tr>`;
    } else {
      tbodyExcel.innerHTML = planilla.filas.map((f, idx) => {
        const ingTxt = f.horaIngreso ? formatHora(new Date(f.horaIngreso)) : '—';
        const salTxt = f.horaSalida ? formatHora(new Date(f.horaSalida)) : (f.enTurnoActivo ? 'En turno' : '—');
        const durTxt = f.horaSalida
          ? (typeof formatearDuracionHorasMinutos === 'function' ? formatearDuracionHorasMinutos(f.minutosTrabajados) : `${f.horasTrabajadas.toFixed(2)} h`)
          : '—';
        const horasCelda = f.horaSalida
          ? `${durTxt} <span class="text-slate-400 text-[10px]">(${f.horasTrabajadas.toFixed(2)}h)</span>`
          : '<span class="text-slate-500">0.00 h</span>';

        let estadoBadge = '<span class="px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-semibold">Sin salida</span>';
        if (f.turnosCerrados > 0 && f.enTurnoActivo) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/70 text-[10px] font-bold">Salida + En turno</span>';
        } else if (f.turnosCerrados > 0 || f.horaSalida) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/70 text-[10px] font-bold">Reportó salida</span>';
        } else if (f.enTurnoActivo) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-600/70 text-[10px] font-bold">En turno</span>';
        }

        const zebra = idx % 2 === 0 ? 'bg-slate-950/75' : 'bg-slate-900/65';
        return `
          <tr class="${zebra} hover:bg-purple-950/35 text-xs text-slate-200 transition">
            <td class="py-2 px-3 border border-slate-800 font-mono font-bold text-white whitespace-nowrap">${f.fecha}</td>
            <td class="py-2 px-3 border border-slate-800 font-mono text-slate-300 whitespace-nowrap">${ingTxt} – ${salTxt}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-semibold text-sky-300 whitespace-nowrap">${horasCelda}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">$${Number(f.recaudadoHotel || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-sky-300 whitespace-nowrap">$${Number(f.recaudadoBar || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-extrabold text-[#f3dfae] whitespace-nowrap">$${Number(f.totalRecaudado || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-semibold text-purple-200 whitespace-nowrap">${f.horaSalida ? '$' + Number(f.sueldoCalculado || 0).toFixed(2) : '—'}</td>
            <td class="py-2 px-3 border border-slate-800 text-center whitespace-nowrap">${estadoBadge}</td>
          </tr>
        `;
      }).join('');
    }
  }

  if (tfootExcel) {
    tfootExcel.innerHTML = `
      <tr class="bg-emerald-950/55 text-white font-bold text-xs">
        <td class="py-2.5 px-3 border border-emerald-800/70 uppercase tracking-wider text-[11px] text-emerald-200">TOTALES</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 font-mono text-[11px] text-slate-300">${tot.dias} día(s) · ${tot.turnosCerrados} salida(s)</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sky-200">${tiempoTextoTotal} (${tot.totalHoras.toFixed(2)}h)</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-emerald-300">$${tot.recaudadoHotel.toFixed(2)}</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sky-300">$${tot.recaudadoBar.toFixed(2)}</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sm text-[#f3dfae]">$${tot.totalRecaudado.toFixed(2)}</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-purple-200">$${tot.totalSueldo.toFixed(2)}</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-center text-[10px] font-mono text-emerald-300">Neto: $${tot.sueldoNeto.toFixed(2)}</td>
      </tr>
    `;
  }

  // 2. Tabla Consolidada de Todos los Empleados para el Período Seleccionado
  const tbodyGlobal = document.getElementById('tbody-nomina-resumen-global');
  if (tbodyGlobal) {
    tbodyGlobal.innerHTML = empleados.map(eItem => {
      const pEmp = construirPlanillaExcelEmpleado(eItem, periodo, rango);
      const tEmp = pEmp.totales;
      const tTxt = typeof formatearDuracionHorasMinutos === 'function'
        ? formatearDuracionHorasMinutos(tEmp.totalMinutos)
        : `${tEmp.totalHoras.toFixed(2)} h`;

      let estadoSalidaHtml = '<span class="text-[10px] text-slate-500">Sin movimiento</span>';
      if (tEmp.reportoSalidaEnPeriodo && tEmp.enTurnoActivo) {
        estadoSalidaHtml = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/70 text-[10px] font-bold">Reportó + En turno</span>';
      } else if (tEmp.reportoSalidaEnPeriodo) {
        estadoSalidaHtml = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/70 text-[10px] font-bold">Reportó salida</span>';
      } else if (tEmp.enTurnoActivo) {
        estadoSalidaHtml = '<span class="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/70 text-[10px] font-bold">En turno</span>';
      }

      return `
        <tr onclick="seleccionarEmpleadoResumenDesdeTabla(${eItem.id})" class="border-b border-slate-700/60 hover:bg-purple-950/35 text-xs text-slate-200 cursor-pointer transition ${eItem.id === emp.id ? 'bg-purple-950/40' : ''}">
          <td class="py-2.5 px-3">
            <strong class="text-white font-bold">${eItem.nombre}</strong>
            <span class="block text-[10px] text-slate-400">${eItem.cargo} · PIN ${eItem.pin}</span>
          </td>
          <td class="py-2.5 px-3 text-center font-mono text-white">${tEmp.dias}</td>
          <td class="py-2.5 px-3 text-right font-mono text-sky-300 font-semibold">${tTxt} <span class="text-slate-400 text-[10px]">(${tEmp.totalHoras.toFixed(2)}h)</span></td>
          <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-300">$${tEmp.recaudadoHotel.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-bold text-sky-300">$${tEmp.recaudadoBar.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-extrabold text-[#f3dfae]">$${tEmp.totalRecaudado.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">$${tEmp.sueldoNeto.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-center">${estadoSalidaHtml}</td>
        </tr>
      `;
    }).join('');
  }
}

function exportarResumenEmpleadoExcelCSV() {
  const emp = empleados.find(x => x.id === empleadoResumenSeleccionadoId) || empleados[0];
  if (!emp) return;

  const periodo = document.getElementById('select-resumen-periodo')?.value || 'hoy';
  const rango = periodo === 'rango' ? obtenerRangoFechasResumenAdmin() : null;
  const planilla = construirPlanillaExcelEmpleado(emp, periodo, rango);
  const tot = planilla.totales;

  const esc = (v) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return /[",;\n\r]/.test(s) ? `"${s}"` : s;
  };

  const encabezados = [
    'Empleado',
    'Fecha',
    'Ingreso',
    'Salida',
    'Horas Trabajadas',
    'Recaudado Hotel (USD)',
    'Recaudado Bar (USD)',
    'Total Recaudado (USD)',
    'Sueldo Dia (USD)',
    'Estado'
  ];

  const lineas = [encabezados.map(esc).join(',')];
  planilla.filas.forEach(f => {
    const ing = f.horaIngreso ? formatHora(new Date(f.horaIngreso)) : '';
    const sal = f.horaSalida ? formatHora(new Date(f.horaSalida)) : (f.enTurnoActivo ? 'En turno' : '');
    const est = f.turnosCerrados > 0 ? 'Reporto salida' : (f.enTurnoActivo ? 'En turno' : 'Sin salida');
    lineas.push([
      emp.nombre,
      f.fecha,
      ing,
      sal,
      Number(f.horasTrabajadas || 0).toFixed(2),
      Number(f.recaudadoHotel || 0).toFixed(2),
      Number(f.recaudadoBar || 0).toFixed(2),
      Number(f.totalRecaudado || 0).toFixed(2),
      Number(f.sueldoCalculado || 0).toFixed(2),
      est
    ].map(esc).join(','));
  });

  lineas.push([
    'TOTALES',
    obtenerEtiquetaPeriodoResumen(periodo, rango),
    '',
    '',
    tot.totalHoras.toFixed(2),
    tot.recaudadoHotel.toFixed(2),
    tot.recaudadoBar.toFixed(2),
    tot.totalRecaudado.toFixed(2),
    tot.totalSueldo.toFixed(2),
    `Neto: $${tot.sueldoNeto.toFixed(2)}`
  ].map(esc).join(','));

  const csvContenido = '\uFEFF' + lineas.join('\r\n');
  const slugEmp = String(emp.nombre || 'empleado').toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
  const nombreArchivo = `hotel_norte_resumen_${slugEmp}_${periodo}_${_obtenerHoyLocalAnalytics()}.csv`;

  if (typeof descargarArchivoLocal === 'function') {
    descargarArchivoLocal(nombreArchivo, csvContenido, 'text/csv;charset=utf-8;');
  } else if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof document !== 'undefined' && document.body) {
    const blob = new Blob([csvContenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return csvContenido;
}
