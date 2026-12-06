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

function _sumarDiasISO(fechaISO, dias) {
  const base = new Date(fechaISO + 'T12:00:00');
  base.setDate(base.getDate() + Number(dias || 0));
  return _obtenerHoyLocalAnalytics(base);
}

function _enumerarFechasRangoISO(desdeISO, hastaISO) {
  let d1 = (desdeISO && /^\d{4}-\d{2}-\d{2}$/.test(desdeISO)) ? desdeISO : _obtenerHoyLocalAnalytics();
  let d2 = (hastaISO && /^\d{4}-\d{2}-\d{2}$/.test(hastaISO)) ? hastaISO : d1;
  if (d1 > d2) {
    const tmp = d1;
    d1 = d2;
    d2 = tmp;
  }
  const fechas = [];
  let cursor = d2;
  for (let i = 0; i < 366; i++) {
    fechas.push(cursor);
    if (cursor <= d1) break;
    cursor = _restarDiasISO(cursor, 1);
  }
  return fechas;
}

function _escAnaHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const TURNOS_RESUMEN_ORDEN = ['noche', 'manana', 'tarde'];
const TURNOS_RESUMEN_META = {
  noche:  { id: 'noche',  label: '6pm – 8am',  nombre: 'Noche (6pm–8am)',  colorActivo: 'bg-indigo-900/95 text-indigo-100 border-indigo-400 shadow-xs' },
  manana: { id: 'manana', label: '8am – 1pm',  nombre: 'Mañana (8am–1pm)', colorActivo: 'bg-sky-900/95 text-sky-100 border-sky-400 shadow-xs' },
  tarde:  { id: 'tarde',  label: '1pm – 6pm',  nombre: 'Tarde (1pm–6pm)',  colorActivo: 'bg-amber-900/95 text-amber-100 border-amber-400 shadow-xs' }
};
let turnosResumenAdminSeleccionados = ['noche', 'manana', 'tarde'];

function _parseHoraAMinutosAna(horaStr) {
  if (!horaStr) return null;
  const s = String(horaStr).trim();
  const mIso = s.match(/T(\d{2}):(\d{2})/);
  if (mIso) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      if (typeof obtenerPartesHoraEcuador === 'function') {
        const p = obtenerPartesHoraEcuador(d);
        return p.hours * 60 + p.minutes;
      }
      return d.getHours() * 60 + d.getMinutes();
    }
    return parseInt(mIso[1], 10) * 60 + parseInt(mIso[2], 10);
  }
  const mHm = s.match(/^(\d{1,2}):(\d{2})/);
  if (mHm) {
    let hh = parseInt(mHm[1], 10);
    const mm = parseInt(mHm[2], 10);
    if (/pm/i.test(s) && hh < 12) hh += 12;
    if (/am/i.test(s) && hh === 12) hh = 0;
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) return hh * 60 + mm;
  }
  return null;
}

function _construirTsEcuadorDesdeFechaHora(fechaISO, horaStr) {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return 0;
  const mins = _parseHoraAMinutosAna(horaStr);
  if (mins === null) return new Date(`${fechaISO}T12:00:00-05:00`).getTime();
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return new Date(`${fechaISO}T${hh}:${mm}:00-05:00`).getTime();
}

function _fmtFechaCortaTurno(iso) {
  if (!iso || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function obtenerFechaTurnoResumenAdmin(ahoraRef = new Date()) {
  const hoy = _obtenerHoyLocalAnalytics(ahoraRef);
  const inp = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-turno') : null;
  const val = (inp && inp.value && /^\d{4}-\d{2}-\d{2}$/.test(inp.value.trim())) ? inp.value.trim() : hoy;
  return val;
}

function obtenerTurnosResumenSeleccionados() {
  const validos = (Array.isArray(turnosResumenAdminSeleccionados) ? turnosResumenAdminSeleccionados : [])
    .filter(t => TURNOS_RESUMEN_ORDEN.includes(t));
  return validos.length > 0 ? TURNOS_RESUMEN_ORDEN.filter(t => validos.includes(t)) : [...TURNOS_RESUMEN_ORDEN];
}

function obtenerVentanaFechaTurnos(fechaBaseISO) {
  const fechaBase = (fechaBaseISO && /^\d{4}-\d{2}-\d{2}$/.test(fechaBaseISO)) ? fechaBaseISO : _obtenerHoyLocalAnalytics();
  const fechaPrev = _restarDiasISO(fechaBase, 1);
  const fechaNext = _sumarDiasISO(fechaBase, 1);
  return { fechaPrev, fechaBase, fechaNext };
}

/**
 * Clasifica un evento (fechaISO + horaStr) del empleado dentro de los 3 turnos
 * de la fecha operativa `fechaBaseISO` (regla Hotel Norte: el turno nocturno
 * que inicia en D 18:00 y amanece en D+1 08:00 pertenece al día D):
 *   - 'manana' (8am–1pm):  fechaBase 08:00 -> fechaBase 13:00
 *   - 'tarde'  (1pm–6pm):  fechaBase 13:00 -> fechaBase 18:00
 *   - 'noche'  (6pm–8am):  fechaBase 18:00 -> fechaNext 08:00
 */
function clasificarEventoEnTurnoOperativo(fechaEv, horaStr, fechaBaseISO, contextoEmp = null) {
  const { fechaBase, fechaNext } = obtenerVentanaFechaTurnos(fechaBaseISO);
  if (fechaEv !== fechaBase && fechaEv !== fechaNext) return null;

  const mins = _parseHoraAMinutosAna(horaStr);
  if (mins === null) {
    return fechaEv === fechaBase ? 'manana' : null;
  }

  if (fechaEv === fechaBase) {
    // Madrugada de fechaBase (< 07:45) pertenece al turno nocturno de fechaBase - 1
    if (mins < 7 * 60 + 45) return null;
    if (mins < 8 * 60) {
      return (contextoEmp && contextoEmp.trabajoNochePrev) ? null : 'manana';
    }
    if (mins <= 8 * 60 + 15 && contextoEmp && contextoEmp.trabajoNochePrev && !contextoEmp.trabajoMananaPlena) {
      return null;
    }
    if (mins < 13 * 60) return 'manana';
    if (mins <= 13 * 60 + 15 && contextoEmp && contextoEmp.trabajoMananaPlena && !contextoEmp.trabajoTardePlena) {
      return 'manana';
    }
    if (mins < 17 * 60 + 45) return 'tarde';
    if (mins < 18 * 60) {
      return (contextoEmp && !contextoEmp.trabajoTardePlena) ? 'noche' : 'tarde';
    }
    if (mins <= 18 * 60 + 15 && contextoEmp && contextoEmp.trabajoTardePlena && !contextoEmp.trabajoNoche) {
      return 'tarde';
    }
    return 'noche';
  }

  // fechaEv === fechaNext: solo la madrugada del día siguiente pertenece al turno nocturno de fechaBase
  if (mins < 8 * 60) return 'noche';
  if (mins <= 8 * 60 + 15 && contextoEmp && contextoEmp.trabajoNoche && !contextoEmp.trabajoMananaNext) {
    return 'noche';
  }
  return null;
}

function _analizarContextoTurnosEmpleado(opsDosDias, actsDosDias, fechaBaseISO) {
  const { fechaBase, fechaNext } = obtenerVentanaFechaTurnos(fechaBaseISO);
  const ctx = {
    trabajoNochePrev: false,
    trabajoMananaPlena: false,
    trabajoTardePlena: false,
    trabajoNoche: false,
    trabajoMananaNext: false
  };
  const inspeccionar = (f, hStr) => {
    const m = _parseHoraAMinutosAna(hStr);
    if (m === null) return;
    if (f === fechaBase) {
      if (m < 8 * 60) ctx.trabajoNochePrev = true;
      if (m > 8 * 60 + 15 && m < 13 * 60) ctx.trabajoMananaPlena = true;
      if (m > 13 * 60 + 15 && m < 17 * 60 + 45) ctx.trabajoTardePlena = true;
      if (m >= 18 * 60) ctx.trabajoNoche = true;
    } else if (f === fechaNext) {
      if (m < 8 * 60) ctx.trabajoNoche = true;
      if (m > 8 * 60 + 15 && m < 13 * 60) ctx.trabajoMananaNext = true;
    }
  };
  (opsDosDias || []).forEach(op => inspeccionar(op.fecha, op.hora));
  (actsDosDias || []).forEach(a => {
    (a.extras || []).forEach(ex => inspeccionar(a.fecha, ex.hora));
    if (a.actualizadoEn) inspeccionar(a.fecha, a.actualizadoEn);
  });
  return ctx;
}

function obtenerRangoFechasResumenAdmin(ahoraRef = new Date()) {
  const hoy = _obtenerHoyLocalAnalytics(ahoraRef);
  const inpDesde = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-desde') : null;
  const inpHasta = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-hasta') : null;
  if (inpDesde && !inpDesde.value) inpDesde.value = hoy;
  if (inpHasta && !inpHasta.value) inpHasta.value = hoy;
  let desde = (inpDesde && inpDesde.value) ? inpDesde.value.trim() : hoy;
  let hasta = (inpHasta && inpHasta.value) ? inpHasta.value.trim() : hoy;
  if (desde > hasta) {
    const tmp = desde;
    desde = hasta;
    hasta = tmp;
  }
  return { desde, hasta };
}

function alCambiarRangoFechasResumenAdmin() {
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function _sincronizarVisibilidadRangoFechas(periodo) {
  const hoy = _obtenerHoyLocalAnalytics();
  const wrapRango = typeof document !== 'undefined' ? document.getElementById('resumen-rango-fechas-wrap') : null;
  if (wrapRango) {
    const esRango = periodo === 'rango';
    wrapRango.classList.toggle('is-collapsed', !esRango);
    if (esRango) {
      const inpDesde = document.getElementById('resumen-fecha-desde');
      const inpHasta = document.getElementById('resumen-fecha-hasta');
      if (inpDesde && !inpDesde.value) inpDesde.value = hoy;
      if (inpHasta && !inpHasta.value) inpHasta.value = hoy;
    }
  }

  const wrapTurno = typeof document !== 'undefined' ? document.getElementById('resumen-fecha-turno-wrap') : null;
  if (wrapTurno) {
    const esTurno = periodo === 'turno';
    wrapTurno.classList.toggle('is-collapsed', !esTurno);
    if (esTurno) {
      const inpFecha = document.getElementById('resumen-fecha-turno');
      if (inpFecha && !inpFecha.value) inpFecha.value = hoy;
    }
  }
}

function alCambiarPeriodoResumenAdmin() {
  const periodo = document.getElementById('select-resumen-periodo')?.value || 'turno';
  _sincronizarVisibilidadRangoFechas(periodo);
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function alCambiarFechaTurnoResumenAdmin() {
  const selPer = document.getElementById('select-resumen-periodo');
  if (selPer && selPer.value !== 'turno') selPer.value = 'turno';
  _sincronizarVisibilidadRangoFechas('turno');
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function fijarFechaTurnoResumenAdmin(offsetDias = 0) {
  const hoy = _obtenerHoyLocalAnalytics();
  const target = offsetDias < 0 ? _restarDiasISO(hoy, Math.abs(offsetDias)) : hoy;
  const inp = document.getElementById('resumen-fecha-turno');
  if (inp) inp.value = target;
  alCambiarFechaTurnoResumenAdmin();
}

function toggleTurnoResumenAdmin(turnoId) {
  if (!TURNOS_RESUMEN_ORDEN.includes(turnoId)) return;
  const actuales = obtenerTurnosResumenSeleccionados();
  if (actuales.includes(turnoId)) {
    if (actuales.length > 1) {
      turnosResumenAdminSeleccionados = actuales.filter(t => t !== turnoId);
    }
  } else {
    turnosResumenAdminSeleccionados = TURNOS_RESUMEN_ORDEN.filter(t => actuales.includes(t) || t === turnoId);
  }
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function seleccionarTodosTurnosResumenAdmin() {
  turnosResumenAdminSeleccionados = [...TURNOS_RESUMEN_ORDEN];
  const empId = document.getElementById('select-resumen-empleado')?.value || empleadoResumenSeleccionadoId;
  cargarDetalleResumenEmpleado(empId);
}

function actualizarBotonesTurnosResumenAdmin(fechaBaseISO, conteosPorTurno = null) {
  const { fechaPrev, fechaBase } = obtenerVentanaFechaTurnos(fechaBaseISO);
  const seleccionados = obtenerTurnosResumenSeleccionados();

  const lblNoche = document.getElementById('lbl-res-turno-noche-fechas');
  if (lblNoche) {
    lblNoche.innerText = `(${_fmtFechaCortaTurno(fechaPrev)}→${_fmtFechaCortaTurno(fechaBase)})`;
  }

  TURNOS_RESUMEN_ORDEN.forEach(tId => {
    const btn = document.getElementById('btn-res-turno-' + tId);
    const cntEl = document.getElementById('cnt-res-turno-' + tId);
    const activo = seleccionados.includes(tId);
    if (btn) {
      btn.className = activo
        ? `px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${TURNOS_RESUMEN_META[tId].colorActivo}`
        : 'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900/75 text-slate-400 border border-slate-700 hover:bg-slate-800 hover:text-white transition cursor-pointer flex items-center gap-1.5';
    }
    if (cntEl && conteosPorTurno) {
      cntEl.innerText = String(conteosPorTurno[tId] || 0);
    }
  });

  const btnTodos = document.getElementById('btn-res-turno-todos');
  if (btnTodos) {
    const todosActivos = seleccionados.length === TURNOS_RESUMEN_ORDEN.length;
    btnTodos.className = todosActivos
      ? 'px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold bg-purple-900 text-purple-100 border border-purple-400 transition cursor-pointer'
      : 'px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 transition cursor-pointer';
  }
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
  if (selPeriodo) {
    const periodoActual = selPeriodo.value || 'turno';
    _sincronizarVisibilidadRangoFechas(periodoActual);
  } else {
    obtenerRangoFechasResumenAdmin();
  }

  cargarDetalleResumenEmpleado(empleadoResumenSeleccionadoId);
}

function verResumenEmpleadoDirecto(empId) {
  empleadoResumenSeleccionadoId = empId;
  cambiarTabAdmin('resumen');
}

function obtenerEtiquetaPeriodoResumen(periodo = 'hoy', rangoPersonalizado = null, ahoraRef = new Date()) {
  const hoy = _obtenerHoyLocalAnalytics(ahoraRef);
  if (periodo === 'turno') {
    const fechaBase = obtenerFechaTurnoResumenAdmin(ahoraRef);
    const turnosSel = obtenerTurnosResumenSeleccionados();
    const turnosTxt = turnosSel.length === 3
      ? 'Todos los turnos'
      : turnosSel.map(t => TURNOS_RESUMEN_META[t]?.label || t).join(' + ');
    return `${fechaBase} · ${turnosTxt}`;
  }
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
  if (periodo === 'turno') {
    const fechaBase = (rangoPersonalizado && rangoPersonalizado.fechaBase)
      ? rangoPersonalizado.fechaBase
      : obtenerFechaTurnoResumenAdmin(ahoraRef);
    const turnosSel = (rangoPersonalizado && Array.isArray(rangoPersonalizado.turnos))
      ? rangoPersonalizado.turnos
      : obtenerTurnosResumenSeleccionados();
    return construirPlanillaPorFechaYTurnosEmpleado(emp, fechaBase, turnosSel, ahoraRef);
  }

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

  // 4.5 Reconciliación con operaciones reales atribuidas al empleado (registrosDiarios, ventasBar y registros)
  // Garantiza que la recaudación NUNCA aparezca en $0.00 cuando la Administradora u otro operador está logueado.
  const opsRealesPeriodo = recopilarDesgloseOperacionesEmpleado(emp, periodo, rangoPersonalizado, null, ahoraRef);
  const recOpsPorFecha = new Map();
  opsRealesPeriodo.forEach(op => {
    if (!op || !op.fecha) return;
    if (!recOpsPorFecha.has(op.fecha)) {
      recOpsPorFecha.set(op.fecha, { hotel: 0, bar: 0, checkins: 0, minTs: 0, maxTs: 0 });
    }
    const acc = recOpsPorFecha.get(op.fecha);
    if (op.signo === '+' && Number(op.monto || 0) > 0) {
      if (op.categoria === 'bar') acc.bar = Math.round((acc.bar + Number(op.monto)) * 100) / 100;
      else if (op.categoria === 'hotel') acc.hotel = Math.round((acc.hotel + Number(op.monto)) * 100) / 100;
    }
    if (op.tipo === 'CHECK-IN') acc.checkins += 1;
    if (op.ts > 0) {
      if (!acc.minTs || op.ts < acc.minTs) acc.minTs = op.ts;
      if (!acc.maxTs || op.ts > acc.maxTs) acc.maxTs = op.ts;
    }
  });
  recOpsPorFecha.forEach((acc, fKey) => {
    const fila = asegurarFila(fKey);
    if (Number(fila.recaudadoHotel || 0) <= 0 && acc.hotel > 0) {
      fila.recaudadoHotel = acc.hotel;
    }
    if (Number(fila.recaudadoBar || 0) <= 0 && acc.bar > 0) {
      fila.recaudadoBar = acc.bar;
    }
    fila.totalRecaudado = Math.round((Number(fila.recaudadoHotel || 0) + Number(fila.recaudadoBar || 0)) * 100) / 100;
    fila.checkins = Math.max(Number(fila.checkins || 0), acc.checkins);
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
      const tsBar = v.timestamp ? new Date(v.timestamp).getTime() : _construirTsEcuadorDesdeFechaHora(v.fecha, v.hora);
      items.push({
        fecha: v.fecha,
        hora: v.hora || '—',
        ts: Number.isFinite(tsBar) ? tsBar : 0,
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

  // 4. Respaldo de habitaciones rentadas (activas y finalizadas) en registrosDiarios si no quedaron en registros
  const calcBarPagHab = (obj) => {
    if (!obj || !Array.isArray(obj.cargosBar)) return 0;
    return obj.cargosBar.reduce((s, c) => {
      if (!c || c.estadoPago !== 'pagado') return s;
      const val = Number(c.montoPagado !== undefined ? c.montoPagado : c.total) || 0;
      return Math.round((s + Math.max(0, val)) * 100) / 100;
    }, 0);
  };
  if (typeof registrosDiarios === 'object' && registrosDiarios) {
    Object.keys(registrosDiarios).forEach(fDia => {
      if (!coincideFecha(fDia)) return;
      const lista = registrosDiarios[fDia];
      if (!Array.isArray(lista)) return;
      lista.forEach(h => {
        if (!h) return;
        if (Array.isArray(h.estanciasPasadas)) {
          h.estanciasPasadas.forEach(est => {
            if (!est || String(est.registradoPor || '').trim().toLowerCase() !== nombreNorm) return;
            const nomE = est.huesped || 'Huésped';
            const horaE = est.horaEntrada || est.horaRegistro || est.horaSalida || '—';
            const yaExisteE = items.some(it => (it.tipo === 'CHECK-IN' || it.tipo === 'RESERVA') && it.fecha === fDia && it.texto.includes(`#${h.numero}`) && it.texto.includes(nomE));
            if (yaExisteE) return;
            const pagHospE = Math.max(0, Math.round((Number(est.pagado || 0) - calcBarPagHab(est)) * 100) / 100);
            items.push({
              fecha: fDia,
              hora: horaE,
              ts: _construirTsEcuadorDesdeFechaHora(fDia, horaE),
              tipo: 'CHECK-IN',
              categoria: 'hotel',
              badge: est.esMomento ? 'MOMENTO' : 'HOTEL',
              colorBadge: 'bg-emerald-950 text-emerald-300 border-emerald-700/70',
              texto: `Rentó Hab #${h.numero} · ${nomE} (${est.metodoPago || 'Efectivo'})`,
              monto: pagHospE,
              signo: pagHospE > 0 ? '+' : ''
            });
          });
        }
        if (h.huesped && !h.esContinuacionEstancia && String(h.registradoPor || '').trim().toLowerCase() === nombreNorm) {
          const nomH = h.huesped.nombre || 'Huésped';
          const yaExiste = items.some(it => (it.tipo === 'CHECK-IN' || it.tipo === 'RESERVA') && it.fecha === fDia && it.texto.includes(`#${h.numero}`) && (!nomH || it.texto.includes(nomH)));
          if (!yaExiste) {
            const horaH = h.horaEntrada || h.horaRegistro || '—';
            const pagHospH = Math.max(0, Math.round((Number(h.pagado || 0) - calcBarPagHab(h)) * 100) / 100);
            items.push({
              fecha: fDia,
              hora: horaH,
              ts: _construirTsEcuadorDesdeFechaHora(fDia, horaH),
              tipo: h.estado === 'reservada' ? 'RESERVA' : 'CHECK-IN',
              categoria: 'hotel',
              badge: h.estado === 'reservada' ? 'RESERVA' : 'HOTEL',
              colorBadge: 'bg-emerald-950 text-emerald-300 border-emerald-700/70',
              texto: `${h.estado === 'reservada' ? 'Reservó' : 'Rentó'} Hab #${h.numero} · ${nomH} (${h.metodoPago || 'Efectivo'})`,
              monto: pagHospH,
              signo: pagHospH > 0 ? '+' : ''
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

/**
 * Recopila y clasifica operaciones y actividades de aseo/limpieza de un empleado
 * en los 3 turnos oficiales de una fecha operativa `fechaBaseISO`:
 *   - 'noche'  (6pm – 8am): fechaPrev 18:00 -> fechaBase 08:00
 *   - 'manana' (8am – 1pm): fechaBase 08:00 -> fechaBase 13:00
 *   - 'tarde'  (1pm – 6pm): fechaBase 13:00 -> fechaBase 18:00
 */
function recopilarOperacionesYActividadesPorTurnos(emp, fechaBaseISO, turnosSeleccionados = null, ahoraRef = new Date()) {
  const { fechaPrev, fechaBase, fechaNext } = obtenerVentanaFechaTurnos(fechaBaseISO || _obtenerHoyLocalAnalytics(ahoraRef));
  const ordenCronologico = ['manana', 'tarde', 'noche'];
  const turnosActivos = Array.isArray(turnosSeleccionados) && turnosSeleccionados.length > 0
    ? ordenCronologico.filter(t => turnosSeleccionados.includes(t))
    : [...ordenCronologico];

  const rango2Dias = { desde: fechaBase, hasta: fechaNext };
  const opsDosDias = recopilarDesgloseOperacionesEmpleado(emp, 'rango', rango2Dias, null, ahoraRef);
  const actsDosDias = recopilarActividadesLimpiezaEmpleado(emp, 'rango', rango2Dias, null, ahoraRef);
  const ctx = _analizarContextoTurnosEmpleado(opsDosDias, actsDosDias, fechaBase);

  const opsPorTurno = { noche: [], manana: [], tarde: [] };
  opsDosDias.forEach(op => {
    const tId = clasificarEventoEnTurnoOperativo(op.fecha, op.hora, fechaBase, ctx);
    if (tId && opsPorTurno[tId]) {
      opsPorTurno[tId].push({ ...op, turnoId: tId, turnoLabel: TURNOS_RESUMEN_META[tId].label });
    }
  });

  const actsPorTurno = { noche: [], manana: [], tarde: [] };
  actsDosDias.forEach(a => {
    const extrasPorTurno = { noche: [], manana: [], tarde: [] };
    (a.extras || []).forEach(ex => {
      const tEx = clasificarEventoEnTurnoOperativo(a.fecha, ex.hora || a.actualizadoEn, fechaBase, ctx);
      if (tEx && extrasPorTurno[tEx]) extrasPorTurno[tEx].push(ex);
    });

    const turnoHabs = clasificarEventoEnTurnoOperativo(
      a.fecha,
      a.actualizadoEn || (a.extras && a.extras[0] ? a.extras[0].hora : null),
      fechaBase,
      ctx
    );

    TURNOS_RESUMEN_ORDEN.forEach(tId => {
      const incluyeHabs = turnoHabs === tId && (a.habitaciones.length > 0 || a.aseoHabitaciones.length > 0 || a.limpiezaHabitaciones.length > 0);
      const exs = extrasPorTurno[tId];
      if (!incluyeHabs && exs.length === 0) return;
      actsPorTurno[tId].push({
        fecha: a.fecha,
        turnoId: tId,
        turnoLabel: TURNOS_RESUMEN_META[tId].label,
        habitaciones: incluyeHabs ? [...a.habitaciones] : [],
        aseoHabitaciones: incluyeHabs ? [...a.aseoHabitaciones] : [],
        limpiezaHabitaciones: incluyeHabs ? [...a.limpiezaHabitaciones] : [],
        extras: exs,
        actualizadoEn: a.actualizadoEn || null,
        bloqueadoEnSalida: a.bloqueadoEnSalida
      });
    });
  });

  const conteosPorTurno = {
    noche: opsPorTurno.noche.length,
    manana: opsPorTurno.manana.length,
    tarde: opsPorTurno.tarde.length
  };

  const opsFiltradas = [];
  const actsFiltradas = [];
  turnosActivos.forEach(tId => {
    opsPorTurno[tId].forEach(o => opsFiltradas.push(o));
    actsPorTurno[tId].forEach(a => actsFiltradas.push(a));
  });
  opsFiltradas.sort((a, b) => {
    const cmpF = String(b.fecha).localeCompare(String(a.fecha));
    if (cmpF !== 0) return cmpF;
    return (b.ts || 0) - (a.ts || 0);
  });

  return {
    fechaPrev,
    fechaBase,
    fechaNext,
    turnosActivos,
    opsPorTurno,
    actsPorTurno,
    conteosPorTurno,
    opsFiltradas,
    actsFiltradas
  };
}

function construirPlanillaPorFechaYTurnosEmpleado(emp, fechaBaseISO, turnosSeleccionados = null, ahoraRef = new Date()) {
  const dataTurnos = recopilarOperacionesYActividadesPorTurnos(emp, fechaBaseISO, turnosSeleccionados, ahoraRef);
  const { fechaPrev, fechaBase, fechaNext, turnosActivos, opsPorTurno, actsPorTurno, conteosPorTurno } = dataTurnos;
  const mapaAsis = (emp && emp.asistenciaDiaria && typeof emp.asistenciaDiaria === 'object') ? emp.asistenciaDiaria : {};
  const asisBase = mapaAsis[fechaBase] || null;
  const asisNext = mapaAsis[fechaNext] || null;
  const tarifaEmp = Number(emp?.tarifaHora || 0);

  const turnosHistEmp = Array.isArray(turnosHistoricos)
    ? turnosHistoricos.filter(t => _coincideEmpleadoConTurno(emp, t))
    : [];

  const filas = [];
  let totalTurnosCerrados = 0;
  let enTurnoActivoGlobal = false;

  turnosActivos.forEach(tId => {
    const opsT = opsPorTurno[tId] || [];
    const actsT = actsPorTurno[tId] || [];

    let recHotel = 0;
    let recBar = 0;
    let checkins = 0;
    opsT.forEach(op => {
      if (op.signo === '+' && Number(op.monto || 0) > 0) {
        if (op.categoria === 'bar') recBar = Math.round((recBar + Number(op.monto)) * 100) / 100;
        else if (op.categoria === 'hotel') recHotel = Math.round((recHotel + Number(op.monto)) * 100) / 100;
      }
      if (op.tipo === 'CHECK-IN') checkins += 1;
    });

    const habsSet = new Set();
    const aseoSet = new Set();
    const limpSet = new Set();
    const extrasLista = [];
    actsT.forEach(a => {
      (a.habitaciones || []).forEach(n => habsSet.add(n));
      (a.aseoHabitaciones || []).forEach(n => aseoSet.add(n));
      (a.limpiezaHabitaciones || []).forEach(n => limpSet.add(n));
      (a.extras || []).forEach(ex => extrasLista.push(ex));
    });

    let horaIngreso = null;
    let horaSalida = null;
    let enTurnoActivo = false;

    // 1) Emparejar desde turnosHistoricos reales cuyo inicio cae en (fechaBase, tId)
    turnosHistEmp.forEach(t => {
      const fTurno = _obtenerFechaTurnoISO(t, ahoraRef);
      const tTurno = clasificarEventoEnTurnoOperativo(fTurno, t.horaInicio, fechaBase, null);
      if (tTurno !== tId) return;
      if (t.horaInicio) {
        if (!horaIngreso || new Date(t.horaInicio).getTime() < new Date(horaIngreso).getTime()) {
          horaIngreso = t.horaInicio;
        }
      }
      if (t.horaFin) {
        if (!horaSalida || new Date(t.horaFin).getTime() > new Date(horaSalida).getTime()) {
          horaSalida = t.horaFin;
        }
      }
    });

    // 2) Turno actualmente abierto (sesionActiva) cuyo inicio cae en (fechaBase, tId)
    if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && _coincideEmpleadoConTurno(emp, sesionActiva)) {
      const fSes = _obtenerFechaTurnoISO(sesionActiva, ahoraRef);
      const tSes = clasificarEventoEnTurnoOperativo(fSes, sesionActiva.horaInicio, fechaBase, null);
      if (tSes === tId) {
        enTurnoActivo = true;
        enTurnoActivoGlobal = true;
        if (sesionActiva.horaInicio && (!horaIngreso || new Date(sesionActiva.horaInicio).getTime() < new Date(horaIngreso).getTime())) {
          horaIngreso = sesionActiva.horaInicio;
        }
      }
    }

    // 3) Fallback a asistenciaDiaria (regla: noche de D inicia D 18:00 y sale D+1 <= 09:30)
    if (!horaIngreso) {
      if (tId === 'noche') {
        if (asisBase && asisBase.horaIngreso) {
          const mIngBase = _parseHoraAMinutosAna(asisBase.horaIngreso);
          if (mIngBase !== null && mIngBase >= 17 * 60 + 45) {
            horaIngreso = asisBase.horaIngreso;
            if (!horaSalida) {
              if (asisBase.horaSalida) {
                const mSalSame = _parseHoraAMinutosAna(asisBase.horaSalida);
                if (mSalSame !== null && mSalSame >= 18 * 60) horaSalida = asisBase.horaSalida;
              }
              if (!horaSalida && asisNext && asisNext.horaSalida) {
                const mSalNext = _parseHoraAMinutosAna(asisNext.horaSalida);
                if (mSalNext !== null && mSalNext <= 9 * 60 + 30) horaSalida = asisNext.horaSalida;
              }
            }
          }
        }
        if (!horaIngreso && asisNext && asisNext.horaIngreso) {
          const mIngNext = _parseHoraAMinutosAna(asisNext.horaIngreso);
          if (mIngNext !== null && mIngNext < 7 * 60 + 30) {
            horaIngreso = asisNext.horaIngreso;
            if (!horaSalida && asisNext.horaSalida) {
              const mSalNext = _parseHoraAMinutosAna(asisNext.horaSalida);
              if (mSalNext !== null && mSalNext <= 9 * 60 + 30) horaSalida = asisNext.horaSalida;
            }
          }
        }
      } else if (tId === 'manana') {
        if (asisBase && asisBase.horaIngreso) {
          const mIng = _parseHoraAMinutosAna(asisBase.horaIngreso);
          if (mIng !== null && mIng >= 7 * 60 + 30 && mIng < 13 * 60) {
            horaIngreso = asisBase.horaIngreso;
            if (!horaSalida && asisBase.horaSalida) {
              const mSal = _parseHoraAMinutosAna(asisBase.horaSalida);
              if (mSal !== null && mSal >= 8 * 60 && mSal <= 14 * 60) horaSalida = asisBase.horaSalida;
            }
          }
        }
      } else if (tId === 'tarde') {
        if (asisBase && asisBase.horaIngreso) {
          const mIng = _parseHoraAMinutosAna(asisBase.horaIngreso);
          if (mIng !== null && mIng >= 12 * 60 + 45 && mIng < 18 * 60) {
            horaIngreso = asisBase.horaIngreso;
            if (!horaSalida && asisBase.horaSalida) {
              const mSal = _parseHoraAMinutosAna(asisBase.horaSalida);
              if (mSal !== null && mSal >= 13 * 60 && mSal <= 19 * 60) horaSalida = asisBase.horaSalida;
            }
          }
        }
      }
    }

    const tieneDatos = opsT.length > 0 || actsT.length > 0 || Boolean(horaIngreso) || enTurnoActivo;
    if (!tieneDatos) return;

    let minutosTrabajados = 0;
    let horasTrabajadas = 0;
    let sueldoCalculado = 0;
    if (horaIngreso && horaSalida) {
      const ms = Math.max(0, new Date(horaSalida).getTime() - new Date(horaIngreso).getTime());
      minutosTrabajados = Math.round(ms / 60000);
      horasTrabajadas = Number((ms / 3600000).toFixed(2));
      sueldoCalculado = Math.round((ms / 3600000) * tarifaEmp * 100) / 100;
      totalTurnosCerrados += 1;
    }

    const rangoFechaTxt = tId === 'noche'
      ? `${_fmtFechaCortaTurno(fechaBase)}→${_fmtFechaCortaTurno(fechaNext)}`
      : _fmtFechaCortaTurno(fechaBase);

    filas.push({
      fecha: fechaBase,
      turnoId: tId,
      turnoLabel: TURNOS_RESUMEN_META[tId].label,
      etiquetaFecha: `${rangoFechaTxt} · ${TURNOS_RESUMEN_META[tId].label}`,
      horaIngreso,
      horaSalida,
      minutosTrabajados,
      horasTrabajadas,
      tarifaHora: tarifaEmp,
      sueldoCalculado,
      recaudadoHotel: recHotel,
      recaudadoBar: recBar,
      totalRecaudado: Math.round((recHotel + recBar) * 100) / 100,
      turnosCerrados: horaSalida ? 1 : 0,
      checkins,
      diferenciaCaja: 0,
      actividadesHabs: Array.from(habsSet),
      actividadesAseo: Array.from(aseoSet),
      actividadesLimpieza: Array.from(limpSet),
      actividadesExtras: extrasLista,
      enTurnoActivo
    });
  });

  // Si existe una única jornada real que cubre la mañana, no mostrarla duplicada
  // en noche/tarde por registros heredados o por actividades clasificadas en una
  // franja vecina. Ejemplo: ingreso 07:31 y salida 13:38 = turno 8am–1pm.
  // Se conservan los cobros, check-ins y actividades, pero se presentan dentro
  // de la única fila de asistencia que sí tiene entrada y salida.
  const asisCandidatas = [asisBase]
    .filter(r => r && r.horaIngreso)
    .map(r => ({
      ingreso: new Date(r.horaIngreso).getTime(),
      salida: r.horaSalida ? new Date(r.horaSalida).getTime() : 0
    }))
    .filter(r => Number.isFinite(r.ingreso));
  const filaManana = filas.find(f => f.turnoId === 'manana');
  const ingresoManana = filaManana?.horaIngreso ? new Date(filaManana.horaIngreso).getTime() : 0;
  const salidaManana = filaManana?.horaSalida ? new Date(filaManana.horaSalida).getTime() : 0;
  const esJornadaMatutinaUnica = Boolean(
    filaManana && ingresoManana && salidaManana &&
    asisCandidatas.length > 0 &&
    asisCandidatas.every(r => Math.abs(r.ingreso - ingresoManana) <= 30 * 60 * 1000) &&
    _parseHoraAMinutosAna(filaManana.horaIngreso) >= 7 * 60 &&
    _parseHoraAMinutosAna(filaManana.horaIngreso) <= 9 * 60 &&
    _parseHoraAMinutosAna(filaManana.horaSalida) >= 12 * 60 &&
    _parseHoraAMinutosAna(filaManana.horaSalida) <= 14 * 60 + 30
  );
  if (esJornadaMatutinaUnica) {
    filas.forEach(f => {
      if (f === filaManana) return;
      filaManana.recaudadoHotel = Math.round((filaManana.recaudadoHotel + Number(f.recaudadoHotel || 0)) * 100) / 100;
      filaManana.recaudadoBar = Math.round((filaManana.recaudadoBar + Number(f.recaudadoBar || 0)) * 100) / 100;
      filaManana.totalRecaudado = Math.round((filaManana.recaudadoHotel + filaManana.recaudadoBar) * 100) / 100;
      filaManana.checkins += Number(f.checkins || 0);
      filaManana.actividadesHabs = Array.from(new Set([...(filaManana.actividadesHabs || []), ...(f.actividadesHabs || [])]));
      filaManana.actividadesAseo = Array.from(new Set([...(filaManana.actividadesAseo || []), ...(f.actividadesAseo || [])]));
      filaManana.actividadesLimpieza = Array.from(new Set([...(filaManana.actividadesLimpieza || []), ...(f.actividadesLimpieza || [])]));
      filaManana.actividadesExtras = [...(filaManana.actividadesExtras || []), ...(f.actividadesExtras || [])];
    });
    filas.splice(0, filas.length, filaManana);
    totalTurnosCerrados = filaManana.horaSalida ? 1 : 0;
  }

  const recaudadoHotel = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoHotel || 0), 0) * 100) / 100;
  const recaudadoBar = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoBar || 0), 0) * 100) / 100;
  const totalRecaudado = Math.round((recaudadoHotel + recaudadoBar) * 100) / 100;
  const totalMinutos = filas.reduce((acc, f) => acc + Number(f.minutosTrabajados || 0), 0);
  const totalHoras = Number((totalMinutos / 60).toFixed(2));
  const totalSueldo = Math.round(filas.reduce((acc, f) => acc + Number(f.sueldoCalculado || 0), 0) * 100) / 100;
  const totalActividadesHabs = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesHabs) ? f.actividadesHabs.length : 0), 0);
  const totalActividadesExtras = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesExtras) ? f.actividadesExtras.length : 0), 0);

  return {
    esPorTurnos: true,
    fechaBase,
    fechaPrev,
    fechaNext,
    turnosActivos,
    conteosPorTurno,
    opsFiltradas: dataTurnos.opsFiltradas,
    actsFiltradas: dataTurnos.actsFiltradas,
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
      totalAnticipos: 0,
      sueldoNeto: totalSueldo,
      anticiposCount: 0,
      tarifaHora: tarifaEmp,
      totalCheckins: filas.reduce((acc, f) => acc + Number(f.checkins || 0), 0),
      totalDiferenciasCaja: 0,
      totalActividadesHabs,
      totalActividadesExtras,
      reportoSalidaEnPeriodo: totalTurnosCerrados > 0,
      enTurnoActivo: enTurnoActivoGlobal
    }
  };
}

function construirPlanillaPorRangoTurnosEmpleado(emp, desdeISO, hastaISO, ahoraRef = new Date()) {
  const fechas = _enumerarFechasRangoISO(desdeISO, hastaISO);
  const filas = [];
  const opsFiltradas = [];
  const actsFiltradas = [];
  const fechasConTurno = new Set();

  let totalTurnosCerrados = 0;
  let enTurnoActivoGlobal = false;

  fechas.forEach(fechaD => {
    const planD = construirPlanillaPorFechaYTurnosEmpleado(emp, fechaD, ['manana', 'tarde', 'noche'], ahoraRef);
    (planD.filas || []).forEach(f => {
      filas.push(f);
      fechasConTurno.add(f.fecha || fechaD);
      totalTurnosCerrados += Number(f.turnosCerrados || 0);
      if (f.enTurnoActivo) enTurnoActivoGlobal = true;
    });
    (planD.opsFiltradas || []).forEach(op => opsFiltradas.push(op));
    (planD.actsFiltradas || []).forEach(a => actsFiltradas.push(a));
  });

  const recaudadoHotel = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoHotel || 0), 0) * 100) / 100;
  const recaudadoBar = Math.round(filas.reduce((acc, f) => acc + Number(f.recaudadoBar || 0), 0) * 100) / 100;
  const totalRecaudado = Math.round((recaudadoHotel + recaudadoBar) * 100) / 100;
  const totalMinutos = filas.reduce((acc, f) => acc + Number(f.minutosTrabajados || 0), 0);
  const totalHoras = Number((totalMinutos / 60).toFixed(2));
  const tarifaEmp = Number(emp?.tarifaHora || 0);
  const totalSueldo = Math.round(filas.reduce((acc, f) => acc + Number(f.sueldoCalculado || 0), 0) * 100) / 100;
  const totalActividadesHabs = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesHabs) ? f.actividadesHabs.length : 0), 0);
  const totalActividadesExtras = filas.reduce((acc, f) => acc + (Array.isArray(f.actividadesExtras) ? f.actividadesExtras.length : 0), 0);

  return {
    esPorTurnos: true,
    esRangoTurnos: true,
    desde: fechas[fechas.length - 1] || desdeISO,
    hasta: fechas[0] || hastaISO,
    filas,
    opsFiltradas,
    actsFiltradas,
    totales: {
      dias: filas.length,
      diasUnicos: fechasConTurno.size,
      turnosCerrados: totalTurnosCerrados,
      totalMinutos,
      totalHoras,
      recaudadoHotel,
      recaudadoBar,
      totalRecaudado,
      totalSueldo,
      totalAnticipos: 0,
      sueldoNeto: totalSueldo,
      anticiposCount: 0,
      tarifaHora: tarifaEmp,
      totalCheckins: filas.reduce((acc, f) => acc + Number(f.checkins || 0), 0),
      totalDiferenciasCaja: 0,
      totalActividadesHabs,
      totalActividadesExtras,
      reportoSalidaEnPeriodo: totalTurnosCerrados > 0,
      enTurnoActivo: enTurnoActivoGlobal
    }
  };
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

function abrirDesgloseRecaudacionEmpleado(fechaExacta = null, turnoIdExacto = null) {
  const emp = empleados.find(x => x.id === empleadoResumenSeleccionadoId) || empleados[0];
  if (!emp) return;

  const selPeriodoEl = typeof document !== 'undefined' ? document.getElementById('select-resumen-periodo') : null;
  const periodo = selPeriodoEl ? (selPeriodoEl.value || 'turno') : 'rango_turnos';
  const rango = (periodo === 'rango' || periodo === 'rango_turnos') ? obtenerRangoFechasResumenAdmin() : null;

  let totHotel = 0;
  let totBar = 0;
  let totGen = 0;
  let ops = [];
  let acts = [];
  let subtitulo = '';

  if (turnoIdExacto && fechaExacta && /^\d{4}-\d{2}-\d{2}$/.test(fechaExacta)) {
    const turnosFiltrar = [turnoIdExacto];
    const planillaT = construirPlanillaPorFechaYTurnosEmpleado(emp, fechaExacta, turnosFiltrar);
    const dataT = recopilarOperacionesYActividadesPorTurnos(emp, fechaExacta, turnosFiltrar);
    ops = dataT.opsFiltradas;
    acts = dataT.actsFiltradas;
    totHotel = planillaT.totales.recaudadoHotel;
    totBar = planillaT.totales.recaudadoBar;
    totGen = planillaT.totales.totalRecaudado;
    const lblTurnos = turnosFiltrar.map(t => TURNOS_RESUMEN_META[t]?.label || t).join(' + ');
    subtitulo = `${emp.nombre} · ${fechaExacta} · ${lblTurnos}`;
  } else if (periodo === 'rango_turnos') {
    const planillaR = construirPlanillaPorRangoTurnosEmpleado(emp, rango.desde, rango.hasta);
    totHotel = planillaR.totales.recaudadoHotel;
    totBar = planillaR.totales.recaudadoBar;
    totGen = planillaR.totales.totalRecaudado;
    ops = planillaR.opsFiltradas;
    acts = planillaR.actsFiltradas;
    const rangoLbl = rango.desde === rango.hasta ? rango.desde : `${rango.desde} → ${rango.hasta}`;
    subtitulo = `${emp.nombre} · ${rangoLbl}`;
  } else if (periodo === 'turno') {
    const fechaBase = (fechaExacta && /^\d{4}-\d{2}-\d{2}$/.test(fechaExacta)) ? fechaExacta : obtenerFechaTurnoResumenAdmin();
    const turnosFiltrar = obtenerTurnosResumenSeleccionados();
    const planillaT = construirPlanillaPorFechaYTurnosEmpleado(emp, fechaBase, turnosFiltrar);
    const dataT = recopilarOperacionesYActividadesPorTurnos(emp, fechaBase, turnosFiltrar);
    ops = dataT.opsFiltradas;
    acts = dataT.actsFiltradas;
    totHotel = planillaT.totales.recaudadoHotel;
    totBar = planillaT.totales.recaudadoBar;
    totGen = planillaT.totales.totalRecaudado;
    const lblTurnos = turnosFiltrar.map(t => TURNOS_RESUMEN_META[t]?.label || t).join(' + ');
    subtitulo = `${emp.nombre} · ${fechaBase} · ${lblTurnos}`;
  } else {
    const planilla = construirPlanillaExcelEmpleado(emp, periodo, rango);
    totHotel = planilla.totales.recaudadoHotel;
    totBar = planilla.totales.recaudadoBar;
    totGen = planilla.totales.totalRecaudado;
    if (fechaExacta) {
      const filaDia = planilla.filas.find(f => f.fecha === fechaExacta);
      totHotel = filaDia ? Number(filaDia.recaudadoHotel || 0) : 0;
      totBar = filaDia ? Number(filaDia.recaudadoBar || 0) : 0;
      totGen = filaDia ? Number(filaDia.totalRecaudado || 0) : 0;
    }
    ops = recopilarDesgloseOperacionesEmpleado(emp, periodo, rango, fechaExacta);
    acts = recopilarActividadesLimpiezaEmpleado(emp, periodo, rango, fechaExacta);
    subtitulo = `${emp.nombre} · ${fechaExacta ? fechaExacta : obtenerEtiquetaPeriodoResumen(periodo, rango)}`;
  }

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('desg-emp-subtitulo', subtitulo);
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
              <span class="font-mono text-[10px] text-slate-400 shrink-0">${_escAnaHtml((fechaExacta && !turnoIdExacto && periodo !== 'turno') ? op.hora : `${op.fecha} ${op.hora}`)}</span>
              ${op.turnoLabel ? `<span class="text-[8.5px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-950/90 text-indigo-200 border border-indigo-700/70 shrink-0">${_escAnaHtml(op.turnoLabel)}</span>` : ''}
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

  const selPeriodoEl = typeof document !== 'undefined' ? document.getElementById('select-resumen-periodo') : null;
  const periodo = selPeriodoEl ? (selPeriodoEl.value || 'turno') : 'rango_turnos';
  const rango = (periodo === 'rango' || periodo === 'rango_turnos') ? obtenerRangoFechasResumenAdmin() : null;
  if (selPeriodoEl) _sincronizarVisibilidadRangoFechas(periodo);

  const planilla = periodo === 'rango_turnos'
    ? construirPlanillaPorRangoTurnosEmpleado(emp, rango.desde, rango.hasta)
    : construirPlanillaExcelEmpleado(emp, periodo, rango);
  if (periodo === 'turno' && planilla && planilla.conteosPorTurno) {
    actualizarBotonesTurnosResumenAdmin(planilla.fechaBase, planilla.conteosPorTurno);
  }
  const tot = planilla.totales;
  const tiempoTextoTotal = typeof formatearDuracionHorasMinutos === 'function'
    ? formatearDuracionHorasMinutos(tot.totalMinutos)
    : `${Math.floor(tot.totalMinutos / 60)}h ${String(tot.totalMinutos % 60).padStart(2, '0')}m`;

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const esAdminEmp = typeof esUsuarioAdministradora === 'function'
    ? esUsuarioAdministradora(emp)
    : /admin/i.test(String(emp.cargo || ''));

  if (typeof document !== 'undefined') {
    const cardHoras = document.getElementById('card-resumen-horas-trabajadas');
    const gridKpis = document.getElementById('grid-resumen-kpis');
    const cardActs = document.getElementById('card-resumen-actividades-limpieza');
    if (cardHoras) cardHoras.classList.toggle('hidden', esAdminEmp);
    if (gridKpis) {
      gridKpis.className = esAdminEmp
        ? 'grid grid-cols-1 gap-3'
        : 'grid grid-cols-1 sm:grid-cols-2 gap-3';
    }
    if (cardActs) cardActs.classList.toggle('hidden', esAdminEmp);
    document.querySelectorAll('#tabla-excel-resumen-empleado .re-col-emp-only').forEach(th => {
      th.classList.toggle('hidden', esAdminEmp);
    });
  }

  const badgePeriodoTxt = periodo === 'rango_turnos'
    ? (rango.desde === rango.hasta ? rango.desde : `${rango.desde} → ${rango.hasta}`)
    : obtenerEtiquetaPeriodoResumen(periodo, rango);
  setT('re-periodo-badge', badgePeriodoTxt);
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
          <td colspan="${esAdminEmp ? 4 : 8}" class="text-center py-6 px-4 text-slate-400 text-xs border border-slate-800 bg-slate-950/60">
            Sin registros para <strong>${_escAnaHtml(emp.nombre)}</strong> en ${periodo === 'turno' ? _escAnaHtml(obtenerEtiquetaPeriodoResumen('turno')) : 'el período seleccionado'}.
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
        const clickDesgloseArgs = f.turnoId
          ? `'${_escAnaHtml(f.fecha)}', '${_escAnaHtml(f.turnoId)}'`
          : `'${_escAnaHtml(f.fecha)}'`;
        const actCelda = (nHabs + nExt) > 0
          ? `<button type="button" onclick="abrirDesgloseRecaudacionEmpleado(${clickDesgloseArgs})" class="px-2 py-0.5 rounded bg-teal-950/80 hover:bg-teal-900 text-teal-200 border border-teal-700/60 text-[10px] font-semibold cursor-pointer transition">${nHabs} hab · ${nExt} ext</button>`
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

        const fechaCeldaHtml = f.etiquetaFecha
          ? `${_escAnaHtml(f.etiquetaFecha)}`
          : _escAnaHtml(f.fecha);
        const zebra = idx % 2 === 0 ? 'bg-slate-950/75' : 'bg-slate-900/65';
        if (esAdminEmp) {
          return `
            <tr class="${zebra} hover:bg-purple-950/35 text-xs text-slate-200 transition">
              <td class="py-2 px-3 border border-slate-800 font-mono font-bold text-white whitespace-nowrap">${_escAnaHtml(f.fecha)}</td>
              <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">$${Number(f.recaudadoHotel || 0).toFixed(2)}</td>
              <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-sky-300 whitespace-nowrap">$${Number(f.recaudadoBar || 0).toFixed(2)}</td>
              <td class="py-2 px-3 border border-slate-800 text-right whitespace-nowrap">
                <button type="button" onclick="abrirDesgloseRecaudacionEmpleado(${clickDesgloseArgs})" title="Clic para ver el detalle exacto"
                  class="font-mono font-extrabold text-[#f3dfae] hover:text-emerald-300 underline decoration-dotted underline-offset-2 cursor-pointer transition">
                  $${Number(f.totalRecaudado || 0).toFixed(2)}
                </button>
              </td>
            </tr>
          `;
        }
        return `
          <tr class="${zebra} hover:bg-purple-950/35 text-xs text-slate-200 transition">
            <td class="py-2 px-3 border border-slate-800 font-mono font-bold text-white whitespace-nowrap">${fechaCeldaHtml}</td>
            <td class="py-2 px-3 border border-slate-800 font-mono text-slate-300 whitespace-nowrap">${ingTxt} – ${salTxt}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-semibold text-sky-300 whitespace-nowrap">${horasCelda}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">$${Number(f.recaudadoHotel || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right font-mono font-bold text-sky-300 whitespace-nowrap">$${Number(f.recaudadoBar || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border border-slate-800 text-right whitespace-nowrap">
              <button type="button" onclick="abrirDesgloseRecaudacionEmpleado(${clickDesgloseArgs})" title="Clic para ver el detalle exacto"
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
    if (esAdminEmp) {
      tfootExcel.innerHTML = `
        <tr class="bg-emerald-950/55 text-white font-bold text-xs">
          <td class="py-2.5 px-3 border border-emerald-800/70 uppercase tracking-wider text-[11px] text-emerald-200">TOTALES</td>
          <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-emerald-300">$${tot.recaudadoHotel.toFixed(2)}</td>
          <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sky-300">$${tot.recaudadoBar.toFixed(2)}</td>
          <td class="py-2.5 px-3 border border-emerald-800/70 text-right font-mono text-sm text-[#f3dfae]">
            <button type="button" onclick="abrirDesgloseRecaudacionEmpleado()" class="underline decoration-dotted underline-offset-2 hover:text-emerald-300 cursor-pointer">$${tot.totalRecaudado.toFixed(2)}</button>
          </td>
        </tr>
      `;
    } else {
      tfootExcel.innerHTML = `
        <tr class="bg-emerald-950/55 text-white font-bold text-xs">
          <td class="py-2.5 px-3 border border-emerald-800/70 uppercase tracking-wider text-[11px] text-emerald-200">TOTALES</td>
          <td class="py-2.5 px-3 border border-emerald-800/70 font-mono text-[11px] text-slate-300">${tot.dias} ${periodo === 'turno' ? 'turno(s)' : 'día(s)'} · ${tot.turnosCerrados} salida(s)</td>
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
  }

  // 2. Actividades de Aseo y Limpieza del empleado seleccionado en el período / turno(s)
  const actsPeriodo = periodo === 'rango_turnos'
    ? (planilla.actsFiltradas || [])
    : (periodo === 'turno'
      ? recopilarOperacionesYActividadesPorTurnos(emp, planilla.fechaBase, planilla.turnosActivos).actsFiltradas
      : recopilarActividadesLimpiezaEmpleado(emp, periodo, rango));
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

  const periodo = document.getElementById('select-resumen-periodo')?.value || 'turno';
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
      f.etiquetaFecha || f.fecha,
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
