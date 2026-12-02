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

function _escAnaHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
    return `<option value="${e.id}" ${e.id === empleadoResumenSeleccionadoId ? 'selected' : ''}>${_escAnaHtml(e.nombre)}</option>`;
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
    const diaSemana = base.getDay();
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
 * compensando cualquier retiro intermedio hecho por la Administradora.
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

  // Agrupar turnos legacy por fecha tomando primer ingreso y ÚLTIMA salida del día
  const legacyPorFecha = new Map();
  turnosLegacy.forEach(t => {
    const f = _obtenerFechaTurnoISO(t, ahoraRef);
    if (!f || fechasSet.has(f)) return;
    if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef, rangoPersonalizado)) return;
    if (!t.horaInicio || !t.horaFin) return;
    const prev = legacyPorFecha.get(f);
    if (!prev) {
      legacyPorFecha.set(f, { horaIngreso: t.horaInicio, horaSalida: t.horaFin });
    } else {
      if (new Date(t.horaInicio).getTime() < new Date(prev.horaIngreso).getTime()) prev.horaIngreso = t.horaInicio;
      if (new Date(t.horaFin).getTime() > new Date(prev.horaSalida).getTime()) prev.horaSalida = t.horaFin;
    }
  });

  legacyPorFecha.forEach((v, f) => {
    const ms = Math.max(0, new Date(v.horaSalida).getTime() - new Date(v.horaIngreso).getTime());
    const hrs = ms / 3600000;
    const mins = Math.round(ms / 60000);
    registrosCombinados.push({
      fecha: f,
      horaIngreso: v.horaIngreso,
      horaSalida: v.horaSalida,
      minutosTrabajados: mins,
      horasTrabajadas: Number(hrs.toFixed(2)),
      tarifaHora: tarifaEmp,
      sueldoCalculado: Math.round(hrs * tarifaEmp * 100) / 100
    });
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
 * Recopila las actividades de aseo/limpieza registradas por el empleado en el período (o fecha exacta).
 */
function recopilarActividadesLimpiezaEmpleado(emp, periodo = 'hoy', rangoPersonalizado = null, fechaExacta = null, ahoraRef = new Date()) {
  if (!emp || !emp.actividadesDiarias || typeof emp.actividadesDiarias !== 'object') return [];
  const lista = [];
  Object.keys(emp.actividadesDiarias).forEach(f => {
    if (fechaExacta) {
      if (f !== fechaExacta) return;
    } else if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef, rangoPersonalizado)) {
      return;
    }
    const reg = emp.actividadesDiarias[f];
    if (!reg) return;
    const habs = Array.isArray(reg.habitaciones) ? [...reg.habitaciones] : [];
    const aseoHabs = Array.isArray(reg.aseoHabitaciones) ? [...reg.aseoHabitaciones] : [];
    const limpiezaHabs = Array.isArray(reg.limpiezaHabitaciones) ? [...reg.limpiezaHabitaciones] : [];
    const extras = Array.isArray(reg.extras) ? reg.extras.map(x => ({ ...x })) : [];
    if (habs.length === 0 && aseoHabs.length === 0 && limpiezaHabs.length === 0 && extras.length === 0) return;
    lista.push({
      fecha: f,
      habitaciones: habs,
      aseoHabitaciones: aseoHabs,
      limpiezaHabitaciones: limpiezaHabs,
      extras,
      actualizadoEn: reg.actualizadoEn || null,
      bloqueadoEnSalida: Boolean(reg.bloqueadoEnSalida)
    });
  });
  lista.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  return lista;
}

/**
 * Construye la planilla consolidada tipo Excel por fecha para un colaborador:
 * - Tiempo trabajado: del 1er ingreso de PIN del día al ÚLTIMO reporte de salida de ese día.
 * - Recaudación desglosada: Hotel, Bar y Total.
 * - Actividades de aseo/limpieza registradas.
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
      totalActividadesHabs: 0,
      totalActividadesExtras: 0,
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
        actividadesHabs: [],
        actividadesExtras: [],
        enTurnoActivo: false
      });
    }
    return mapaFilas.get(fecha);
  };

  const actualizarRangoHorasFila = (fila, iniIso, finIso) => {
    if (iniIso) {
      const tIni = new Date(iniIso).getTime();
      if (!Number.isNaN(tIni)) {
        if (!fila.horaIngreso || tIni < new Date(fila.horaIngreso).getTime()) {
          fila.horaIngreso = iniIso;
        }
      }
    }
    if (finIso) {
      const tFin = new Date(finIso).getTime();
      if (!Number.isNaN(tFin)) {
        if (!fila.horaSalida || tFin > new Date(fila.horaSalida).getTime()) {
          fila.horaSalida = finIso;
        }
      }
    }
  };

  // 1. Asistencia diaria (1er PIN -> Último Reportar Salida)
  statsAsis.filas.forEach(f => {
    const fila = asegurarFila(f.fecha);
    actualizarRangoHorasFila(fila, f.horaIngreso, f.horaSalida);
    fila.tarifaHora = Number(f.tarifaHora || emp.tarifaHora || 0);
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

    actualizarRangoHorasFila(fila, t.horaInicio, t.horaFin);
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
      actualizarRangoHorasFila(fila, sesionActiva.horaInicio, null);
      if (Array.isArray(sesionActiva.registros)) {
        const ckLive = sesionActiva.registros.filter(r => r.tipo === 'CHECK-IN').length;
        fila.checkins += ckLive;
        totalCheckinsTurnos += ckLive;
      }
    }
  }

  // 4. Actividades de aseo/limpieza registradas en el período
  const actsPeriodo = recopilarActividadesLimpiezaEmpleado(emp, periodo, rangoPersonalizado, null, ahoraRef);
  actsPeriodo.forEach(a => {
    const fila = asegurarFila(a.fecha);
    fila.actividadesHabs = a.habitaciones;
    fila.actividadesAseo = a.aseoHabitaciones || [];
    fila.actividadesLimpieza = a.limpiezaHabitaciones || [];
    fila.actividadesExtras = a.extras;
  });

  // 5. Recalcular minutos/horas/sueldo por día desde 1er ingreso hasta ÚLTIMA salida del día
  const filas = Array.from(mapaFilas.values()).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  filas.forEach(f => {
    if (f.horaIngreso && f.horaSalida) {
      const ms = Math.max(0, new Date(f.horaSalida).getTime() - new Date(f.horaIngreso).getTime());
      f.minutosTrabajados = Math.round(ms / 60000);
      f.horasTrabajadas = Number((ms / 3600000).toFixed(2));
      f.sueldoCalculado = Math.round((ms / 3600000) * Number(f.tarifaHora || emp.tarifaHora || 0) * 100) / 100;
    } else {
      f.minutosTrabajados = 0;
      f.horasTrabajadas = 0;
      f.sueldoCalculado = 0;
    }
  });

  const recaudadoHotel = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoHotel || 0), 0) * 100) / 100;
  const recaudadoBar = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoBar || 0), 0) * 100) / 100;
  const totalRecaudado = Math.round((recaudadoHotel + recaudadoBar) * 100) / 100;
  const totalMinutos = filas.reduce((acc, f) => acc + Number(f.minutosTrabajados || 0), 0);
  const totalHoras = Number((totalMinutos / 60).toFixed(2));
  const totalSueldo = Math.round(filas.reduce((acc, f) => acc + Number(f.sueldoCalculado || 0), 0) * 100) / 100;
  const totalActividadesHabs = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesHabs) ? f.actividadesHabs.length : 0), 0);
  const totalActividadesExtras = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesExtras) ? f.actividadesExtras.length : 0), 0);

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
      totalActividadesHabs,
      totalActividadesExtras,
      reportoSalidaEnPeriodo: totalTurnosCerrados > 0,
      enTurnoActivo: enTurnoActivoGlobal
    }
  };
}

/**
 * Construye el desglose detallado (habitaciones rentadas, ventas del bar, cobros/abonos, etc.)
 * que originaron la recaudación del empleado en una fecha específica o en todo el período.
 */
function recopilarDesgloseOperacionesEmpleado(emp, periodo = 'hoy', rangoPersonalizado = null, fechaExacta = null, ahoraRef = new Date()) {
  if (!emp) return [];
  const nombreNorm = String(emp.nombre || '').trim().toLowerCase();
  const tiposExcluidos = new Set([
    'INICIO_TURNO', 'PIN', 'INGRESO POR PIN', 'CAMBIO DE OPERADOR',
    'CAMBIO DE OPERADOR (PIN)', 'GUARDAR CAMBIOS', 'REPORTE DE SALIDA',
    'ACTIVIDADES', 'EXPORTACION_BD', 'EXPORTACION_CSV', 'EXPORTACION_CLIENTES'
  ]);

  const coincideFecha = (f) => {
    if (!f) return false;
    if (fechaExacta) return f === fechaExacta;
    return perteneceAPeriodoAsistencia(f, periodo, ahoraRef, rangoPersonalizado);
  };

  const items = [];
  const clavesVistas = new Set();

  const agregarRegistro = (r, fechaFallback) => {
    if (!r) return;
    const tipoNorm = String(r.tipo || '').trim().toUpperCase();
    if (tiposExcluidos.has(tipoNorm)) return;
    const desc = String(r.descripcion || '').trim();
    if (/valid[oó]\s+pin|cambio\s+de\s+operador|guard[oó]\s+cambios\s+operativos/i.test(desc)) return;

    const empReg = String(r.empleado || '').trim().toLowerCase();
    if (empReg && empReg !== nombreNorm) return;

    let fechaReg = fechaFallback;
    let horaTxt = '';
    let tsNum = 0;
    if (r.hora) {
      const d = new Date(r.hora);
      if (!Number.isNaN(d.getTime())) {
        fechaReg = _obtenerHoyLocalAnalytics(d);
        horaTxt = typeof formatHora === 'function' ? formatHora(d) : d.toTimeString().slice(0, 5);
        tsNum = d.getTime();
      } else {
        horaTxt = String(r.hora).slice(0, 5);
      }
    }
    if (!coincideFecha(fechaReg)) return;

    const clave = `${fechaReg}|${horaTxt}|${tipoNorm}|${desc.slice(0, 60)}`;
    if (clavesVistas.has(clave)) return;
    clavesVistas.add(clave);

    const mMonto = desc.match(/\$(\d+(?:\.\d{1,2})?)/);
    const montoNum = mMonto ? Number(mMonto[1]) : null;

    let categoria = 'otro';
    let badge = tipoNorm;
    let textoLimpio = desc;
    let signo = '';
    let colorBadge = 'bg-slate-800 text-slate-200 border-slate-600';

    if (tipoNorm === 'CHECK-IN' || tipoNorm === 'RESERVA') {
      categoria = 'hotel';
      badge = tipoNorm === 'RESERVA' ? 'RESERVA' : 'HOTEL';
      colorBadge = 'bg-emerald-950 text-emerald-300 border-emerald-700/70';
      const habNum = r.hab || (desc.match(/Hab\s*#?(\d+)/i)?.[1] || '');
      const mNom = desc.match(/Hab\s*#?\d+\s*-\s*([^\[\(·]+)/i);
      const nomHues = mNom ? mNom[1].trim() : '';
      const mMet = desc.match(/(Efectivo|Transferencia|Datafast)/i);
      const metTxt = mMet ? ` · ${mMet[1]}` : '';
      textoLimpio = `${tipoNorm === 'RESERVA' ? 'Reservó' : 'Rentó'} Hab #${habNum || '—'}${nomHues ? ' · ' + nomHues : ''}${metTxt}`;
      if (montoNum !== null) signo = '+';
    } else if (tipoNorm === 'PEDIDO_BAR') {
      categoria = 'bar';
      badge = 'PEDIDO BAR';
      colorBadge = 'bg-emerald-950 text-emerald-300 border-emerald-600/70';
      textoLimpio = desc;
    } else if (tipoNorm === 'VENTA_BAR') {
      categoria = 'bar';
      badge = 'BAR';
      colorBadge = 'bg-sky-950 text-sky-300 border-sky-700/70';
      const mBar = desc.match(/Venta Bar:\s*(.+?)\s*\(\$(\d+(?:\.\d{1,2})?)\)\s*·\s*([^·]+?)\s*·\s*(.+)$/i);
      if (mBar) {
        const esPend = /pendiente|cuenta/i.test(mBar[4]);
        textoLimpio = `Vendió ${mBar[1].trim()} · ${mBar[3].trim()} (${esPend ? 'A cuenta' : 'Cobrado'})`;
        signo = esPend ? '' : '+';
      } else {
        textoLimpio = desc;
      }
    } else if (tipoNorm === 'ABONO') {
      categoria = /Caja Bar/i.test(desc) && !/Caja Hotel/i.test(desc) ? 'bar' : 'hotel';
      badge = categoria === 'bar' ? 'COBRO BAR' : 'COBRO';
      colorBadge = categoria === 'bar'
        ? 'bg-sky-950 text-sky-300 border-sky-700/70'
        : 'bg-emerald-950 text-emerald-300 border-emerald-700/70';
      textoLimpio = desc;
      if (montoNum !== null) signo = '+';
    } else if (tipoNorm === 'LAVANDERÍA' || tipoNorm === 'LAVANDERIA' || tipoNorm === 'RENOVACIÓN' || tipoNorm === 'RENOVACION') {
      categoria = 'hotel';
      badge = tipoNorm === 'RENOVACIÓN' || tipoNorm === 'RENOVACION' ? 'RENOVACIÓN' : 'LAVANDERÍA';
      colorBadge = 'bg-cyan-950 text-cyan-300 border-cyan-700/70';
      textoLimpio = desc;
      if (montoNum !== null && !/pendiente|débito/i.test(desc)) signo = '+';
    } else if (tipoNorm === 'GASTO' || tipoNorm === 'ANTICIPO' || tipoNorm === 'REEMBOLSO') {
      categoria = 'otro';
      badge = tipoNorm;
      colorBadge = 'bg-rose-950 text-rose-300 border-rose-700/70';
      textoLimpio = desc;
      if (montoNum !== null) signo = '-';
    } else if (tipoNorm === 'RETIRO CAJA') {
      categoria = 'otro';
      badge = 'RETIRO';
      colorBadge = 'bg-purple-950 text-purple-300 border-purple-700/70';
      textoLimpio = desc;
    }

    items.push({
      fecha: fechaReg,
      hora: horaTxt || '—',
      ts: tsNum,
      tipo: tipoNorm,
      categoria,
      badge,
      colorBadge,
      texto: textoLimpio,
      monto: montoNum,
      signo
    });
  };

  // 1. Registros de turnos cerrados del empleado
  if (Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      if (!_coincideEmpleadoConTurno(emp, t)) return;
      const fTurno = _obtenerFechaTurnoISO(t, ahoraRef);
      if (Array.isArray(t.registros)) {
        t.registros.forEach(r => agregarRegistro(r, fTurno));
      }
    });
  }

  // 2. Registros de la sesión actualmente activa
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.registros)) {
    const fSes = _obtenerFechaTurnoISO(sesionActiva, ahoraRef);
    sesionActiva.registros.forEach(r => agregarRegistro(r, fSes));
  }

  // 3. Respaldo de ventas del Bar registradas por este empleado si no quedaron en registros
  if (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar)) {
    ventasBar.forEach(v => {
      if (!v || !coincideFecha(v.fecha)) return;
      const opNorm = String(v.registradoPor || '').trim().toLowerCase();
      if (opNorm !== nombreNorm) return;
      const yaExiste = items.some(it => it.tipo === 'VENTA_BAR' && it.fecha === v.fecha && it.texto.includes(v.productoNombre));
      if (yaExiste) return;
      const esPag = v.estadoPago === 'pagado';
      items.push({
        fecha: v.fecha,
        hora: v.hora || '—',
        ts: v.timestamp ? new Date(v.timestamp).getTime() : 0,
        tipo: 'VENTA_BAR',
        categoria: 'bar',
        badge: 'BAR',
        colorBadge: 'bg-sky-950 text-sky-300 border-sky-700/70',
        texto: `Vendió ${v.cantidad}x ${v.productoNombre} · ${v.destino || 'Bar'} (${esPag ? 'Pagado' : 'A cuenta'})`,
        monto: Number(v.total || 0),
        signo: esPag ? '+' : ''
      });
    });
  }

  // 4. Respaldo de habitaciones rentadas en registrosDiarios si no quedaron en registros
  if (typeof registrosDiarios === 'object' && registrosDiarios) {
    Object.keys(registrosDiarios).forEach(fDia => {
      if (!coincideFecha(fDia)) return;
      const lista = registrosDiarios[fDia];
      if (!Array.isArray(lista)) return;
      lista.forEach(h => {
        if (h && h.huesped && !h.esContinuacionEstancia && String(h.registradoPor || '').trim().toLowerCase() === nombreNorm) {
          const yaExiste = items.some(it => (it.tipo === 'CHECK-IN' || it.tipo === 'RESERVA') && it.fecha === fDia && it.texto.includes(`#${h.numero}`));
          if (!yaExiste) {
            items.push({
              fecha: fDia,
              hora: h.horaEntrada || h.horaRegistro || '—',
              ts: 0,
              tipo: h.estado === 'reservada' ? 'RESERVA' : 'CHECK-IN',
              categoria: 'hotel',
              badge: h.estado === 'reservada' ? 'RESERVA' : 'HOTEL',
              colorBadge: 'bg-emerald-950 text-emerald-300 border-emerald-700/70',
              texto: `${h.estado === 'reservada' ? 'Reservó' : 'Rentó'} Hab #${h.numero} · ${h.huesped.nombre || 'Huésped'} (${h.metodoPago || 'Efectivo'})`,
              monto: Number(h.pagado || 0),
              signo: Number(h.pagado || 0) > 0 ? '+' : ''
            });
          }
        }
      });
    });
  }

  items.sort((a, b) => {
    const cmpF = String(b.fecha).localeCompare(String(a.fecha));
    if (cmpF !== 0) return cmpF;
    return (b.ts || 0) - (a.ts || 0);
  });

  return items;
}

function _renderBloquesActividadesLimpiezaHtml(listaActs) {
  if (!Array.isArray(listaActs) || listaActs.length === 0) {
    return '<div class="text-slate-500 italic text-center py-2 text-[11px]">Sin actividades de aseo o limpieza registradas en este período.</div>';
  }
  return listaActs.map(a => {
    const aseoList = Array.isArray(a.aseoHabitaciones) ? a.aseoHabitaciones : [];
    const limpList = Array.isArray(a.limpiezaHabitaciones) ? a.limpiezaHabitaciones : [];
    const tieneDesglose = aseoList.length > 0 || limpList.length > 0;
    let chipsHabs = '';
    if (tieneDesglose) {
      const chipsAseo = aseoList.map(n => `<span class="px-2 py-0.5 rounded bg-sky-950/90 text-sky-200 border border-sky-700/70 font-mono text-[10.5px] font-bold">✓ Aseo · Hab #${_escAnaHtml(n)}</span>`).join('');
      const chipsLimp = limpList.map(n => `<span class="px-2 py-0.5 rounded bg-amber-950/90 text-amber-200 border border-amber-700/70 font-mono text-[10.5px] font-bold">✓ Limpieza · Hab #${_escAnaHtml(n)}</span>`).join('');
      chipsHabs = chipsAseo + chipsLimp;
    } else if (a.habitaciones.length > 0) {
      chipsHabs = a.habitaciones.map(n => `<span class="px-2 py-0.5 rounded bg-teal-950/90 text-teal-200 border border-teal-700/70 font-mono text-[10.5px] font-bold">✓ Hab #${_escAnaHtml(n)}</span>`).join('');
    } else {
      chipsHabs = '<span class="text-[11px] text-slate-500 italic">Sin habitaciones marcadas</span>';
    }

    const extrasHtml = a.extras.length > 0
      ? `<div class="space-y-1 pt-1.5 border-t border-slate-800/80">
          ${a.extras.map(ex => `
            <div class="flex items-center justify-between gap-2 text-[11px] text-slate-200">
              <span><span class="text-emerald-400 font-bold mr-1">✓</span>${_escAnaHtml(ex.texto)}</span>
              <span class="font-mono text-[10px] text-slate-400 shrink-0">${_escAnaHtml(ex.hora || '')}</span>
            </div>
          `).join('')}
        </div>`
      : '';

    const resumenHabsTxt = tieneDesglose
      ? `${aseoList.length} aseo · ${limpList.length} limpieza · ${a.extras.length} adicional(es)`
      : `${a.habitaciones.length} hab(s) · ${a.extras.length} adicional(es)`;

    return `
      <div class="bg-slate-950/75 border border-slate-800 rounded-lg p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[11px] font-bold text-white">${_escAnaHtml(a.fecha)}</span>
          <span class="text-[10px] text-teal-300 font-semibold">${resumenHabsTxt}</span>
        </div>
        <div class="flex flex-wrap gap-1.5">${chipsHabs}</div>
        ${extrasHtml}
      </div>
    `;
  }).join('');
}

function abrirDesgloseRecaudacionEmpleado(fechaExacta = null) {
  const emp = empleados.find(x => x.id === empleadoResumenSeleccionadoId) || empleados[0];
  if (!emp) return;

  const periodo = document.getElementById('select-resumen-periodo')?.value || 'hoy';
  const rango = periodo === 'rango' ? obtenerRangoFechasResumenAdmin() : null;
  const planilla = construirPlanillaExcelEmpleado(emp, periodo, rango);

  let totHotel = planilla.totales.recaudadoHotel;
  let totBar = planilla.totales.recaudadoBar;
  let totGen = planilla.totales.totalRecaudado;
  if (fechaExacta) {
    const filaDia = planilla.filas.find(f => f.fecha === fechaExacta);
    totHotel = filaDia ? Number(filaDia.recaudadoHotel || 0) : 0;
    totBar = filaDia ? Number(filaDia.recaudadoBar || 0) : 0;
    totGen = filaDia ? Number(filaDia.totalRecaudado || 0) : 0;
  }

  const ops = recopilarDesgloseOperacionesEmpleado(emp, periodo, rango, fechaExacta);
  const acts = recopilarActividadesLimpiezaEmpleado(emp, periodo, rango, fechaExacta);

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('desg-emp-subtitulo', `${emp.nombre} · ${fechaExacta ? fechaExacta : obtenerEtiquetaPeriodoResumen(periodo, rango)}`);
  setT('desg-total-hotel', '$' + totHotel.toFixed(2));
  setT('desg-total-bar', '$' + totBar.toFixed(2));
  setT('desg-total-general', '$' + totGen.toFixed(2));
  setT('desg-ops-count', `${ops.length} ${ops.length === 1 ? 'operación' : 'operaciones'}`);

  const totalActsCount = acts.reduce((acc, a) => acc + a.habitaciones.length + a.extras.length, 0);
  setT('desg-acts-count', `${totalActsCount} ${totalActsCount === 1 ? 'registro' : 'registros'}`);

  const contOps = document.getElementById('desg-lista-operaciones');
  if (contOps) {
    if (ops.length === 0) {
      contOps.innerHTML = '<div class="text-center text-slate-500 italic py-4 bg-slate-950/60 border border-slate-800 rounded-lg">No hay operaciones de cobro registradas para este empleado en el período consultado.</div>';
    } else {
      contOps.innerHTML = ops.map(op => {
        const cuadreDia = typeof obtenerUltimoCuadreAdminDelDia === 'function'
          ? obtenerUltimoCuadreAdminDelDia(op.fecha)
          : null;
        let revBadge = '';
        if (op.tipo !== 'RETIRO CAJA') {
          if (cuadreDia) {
            const cTs = cuadreDia.revisadoHastaIso ? new Date(cuadreDia.revisadoHastaIso).getTime() : 0;
            const yaRev = !op.ts || !cTs || op.ts <= cTs;
            revBadge = yaRev
              ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/70 shrink-0" title="Revisado en cuadre de caja de las ${_escAnaHtml(cuadreDia.hora || '')}">✓ Revisado</span>`
              : '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/70 shrink-0">Por revisar</span>';
          } else {
            revBadge = '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-700/60 shrink-0">Por revisar</span>';
          }
        }
        const montoHtml = op.monto !== null
          ? `<strong class="font-mono font-bold ${op.signo === '-' ? 'text-rose-400' : (op.signo === '+' ? 'text-emerald-400' : 'text-amber-300')} shrink-0">${op.signo}$${op.monto.toFixed(2)}</strong>`
          : '';
        return `
          <div class="flex items-center justify-between gap-2.5 bg-slate-950/75 border border-slate-800 rounded-lg px-3 py-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="font-mono text-[10px] text-slate-400 shrink-0">${_escAnaHtml(fechaExacta ? op.hora : `${op.fecha} ${op.hora}`)}</span>
              <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${op.colorBadge}">${_escAnaHtml(op.badge)}</span>
              <span class="text-slate-100 font-medium break-words">${_escAnaHtml(op.texto)}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${revBadge}
              ${montoHtml}
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const contActs = document.getElementById('desg-lista-actividades');
  if (contActs) {
    contActs.innerHTML = _renderBloquesActividadesLimpiezaHtml(acts);
  }

  document.getElementById('modal-desglose-empleado')?.classList.remove('hidden');
}

function cerrarDesgloseRecaudacionEmpleado() {
  document.getElementById('modal-desglose-empleado')?.classList.add('hidden');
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
  setT('re-periodo-badge', obtenerEtiquetaPeriodoResumen(periodo, rango));
  setT('re-total-turnos', String(tot.turnosCerrados));
  setT('re-dias-asistencia', String(tot.dias));
  setT('re-horas-reales', `${tiempoTextoTotal} (${tot.totalHoras.toFixed(2)} h)`);

  setT('re-total-recaudado', '$' + tot.totalRecaudado.toFixed(2));
  setT('re-total-recaudado-hotel', '$' + tot.recaudadoHotel.toFixed(2));
  setT('re-total-ventas-bar', '$' + tot.recaudadoBar.toFixed(2));

  // 1. Planilla Tipo Excel (solo del empleado seleccionado)
  const tbodyExcel = document.getElementById('tbody-excel-resumen-empleado');
  const tfootExcel = document.getElementById('tfoot-excel-resumen-empleado');
  if (tbodyExcel) {
    if (planilla.filas.length === 0) {
      tbodyExcel.innerHTML = `
        <tr>
          <td colspan="8" class="text-center py-6 px-4 text-slate-400 text-xs border border-slate-800 bg-slate-950/60">
            Sin registros para <strong>${_escAnaHtml(emp.nombre)}</strong> en el período seleccionado.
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

        const nHabs = Array.isArray(f.actividadesHabs) ? f.actividadesHabs.length : 0;
        const nExt = Array.isArray(f.actividadesExtras) ? f.actividadesExtras.length : 0;
        const actCelda = (nHabs + nExt) > 0
          ? `<button type="button" onclick="abrirDesgloseRecaudacionEmpleado('${_escAnaHtml(f.fecha)}')" class="px-2 py-0.5 rounded bg-teal-950/80 hover:bg-teal-900 text-teal-200 border border-teal-700/60 text-[10px] font-semibold cursor-pointer transition">${nHabs} hab · ${nExt} ext</button>`
          : '<span class="text-slate-600 text-[10px]">—</span>';

        let estadoBadge = '<span class="px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-semibold">Sin salida</span>';
        if (f.turnosCerrados > 0 && f.enTurnoActivo) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/70 text-[10px] font-bold">Salida + En turno</span>';
        } else if (f.turnosCerrados > 0 || f.horaSalida) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/70 text-[10px] font-bold">Reportó salida</span>';
        } else if (f.enTurnoActivo) {
          estadoBadge = '<span class="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-600/70 text-[10px] font-bold">En turno</span>';
        }
        const cuadreDiaFila = typeof obtenerUltimoCuadreAdminDelDia === 'function'
          ? obtenerUltimoCuadreAdminDelDia(f.fecha)
          : null;
        if (cuadreDiaFila) {
          estadoBadge += ` <span class="ml-1 px-2 py-0.5 rounded bg-teal-950 text-teal-200 border border-teal-600/70 text-[9.5px] font-bold" title="Cuadre de caja realizado por la Administradora">✓ Revisado (${_escAnaHtml(cuadreDiaFila.hora || '')})</span>`;
        }

        const zebra = idx % 2 === 0 ? 'bg-slate-950/75' : 'bg-slate-900/65';
        return `
          <tr class="${zebra} hover:bg-purple-950/35 text-xs text-slate-200 transition">
            <td class="py-2 px-3 border border-slate-800 font-mono font-bold text-white whitespace-nowrap">${_escAnaHtml(f.fecha)}</td>
            <td class="py-2 px-3 border border-slate-800 font-mono text-slate-300 whitespace-nowrap">${ingTxt} – ${salTxt}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-semibold text-sky-300 whitespace-nowrap">${horasCelda}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">$${Number(f.recaudadoHotel || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-sky-300 whitespace-nowrap">$${Number(f.recaudadoBar || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right whitespace-nowrap">
              <button type="button" onclick="abrirDesgloseRecaudacionEmpleado('${_escAnaHtml(f.fecha)}')" title="Clic para ver el detalle exacto de este día"
                class="font-mono font-extrabold text-[#f3dfae] hover:text-emerald-300 underline decoration-dotted underline-offset-2 cursor-pointer transition">
                $${Number(f.totalRecaudado || 0).toFixed(2)}
              </button>
            </td>
            <td class="py-2 px-3 border border-slate-800 text-center whitespace-nowrap">${actCelda}</td>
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
        <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sm text-[#f3dfae]">
          <button type="button" onclick="abrirDesgloseRecaudacionEmpleado()" class="underline decoration-dotted underline-offset-2 hover:text-emerald-300 cursor-pointer">$${tot.totalRecaudado.toFixed(2)}</button>
        </td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-center font-mono text-[11px] text-teal-200">${tot.totalActividadesHabs} hab · ${tot.totalActividadesExtras} ext</td>
        <td class="py-2.5 px-3 border border-emerald-800/70 text-center text-[10px] text-emerald-200">Ver detalle</td>
      </tr>
    `;
  }

  // 2. Actividades de Aseo y Limpieza del empleado seleccionado en el período
  const actsPeriodo = recopilarActividadesLimpiezaEmpleado(emp, periodo, rango);
  const totalActs = actsPeriodo.reduce((acc, a) => acc + a.habitaciones.length + a.extras.length, 0);
  setT('re-actividades-resumen-badge', `${totalActs} ${totalActs === 1 ? 'registro' : 'registros'}`);
  const panelActs = document.getElementById('panel-actividades-empleado-admin');
  if (panelActs) {
    panelActs.innerHTML = _renderBloquesActividadesLimpiezaHtml(actsPeriodo);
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
    'Habitaciones Aseo',
    'Otras Actividades',
    'Estado'
  ];

  const lineas = [encabezados.map(esc).join(',')];
  planilla.filas.forEach(f => {
    const ing = f.horaIngreso ? formatHora(new Date(f.horaIngreso)) : '';
    const sal = f.horaSalida ? formatHora(new Date(f.horaSalida)) : (f.enTurnoActivo ? 'En turno' : '');
    const est = f.turnosCerrados > 0 ? 'Reporto salida' : (f.enTurnoActivo ? 'En turno' : 'Sin salida');
    const aseoCsv = Array.isArray(f.actividadesAseo) ? f.actividadesAseo : [];
    const limpCsv = Array.isArray(f.actividadesLimpieza) ? f.actividadesLimpieza : [];
    const habsTxt = (aseoCsv.length > 0 || limpCsv.length > 0)
      ? [
          aseoCsv.length > 0 ? 'Aseo: ' + aseoCsv.map(n => '#' + n).join(' ') : '',
          limpCsv.length > 0 ? 'Limpieza: ' + limpCsv.map(n => '#' + n).join(' ') : ''
        ].filter(Boolean).join(' | ')
      : (f.actividadesHabs || []).map(n => '#' + n).join(' ');
    const extTxt = (f.actividadesExtras || []).map(x => x.texto).join(' | ');
    lineas.push([
      emp.nombre,
      f.fecha,
      ing,
      sal,
      Number(f.horasTrabajadas || 0).toFixed(2),
      Number(f.recaudadoHotel || 0).toFixed(2),
      Number(f.recaudadoBar || 0).toFixed(2),
      Number(f.totalRecaudado || 0).toFixed(2),
      habsTxt,
      extTxt,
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
    `${tot.totalActividadesHabs} hab(s)`,
    `${tot.totalActividadesExtras} actividad(es)`,
    ''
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
