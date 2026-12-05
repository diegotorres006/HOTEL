/* ==========================================================================
   HOTEL NORTE — RESUMEN GERENCIAL (DÍA / SEMANA / MES / AÑO)
   Archivo: src/modules/admin/admin-daily-summary.js
   - Resumen del Día: detalle completo (habitaciones rentadas, huéspedes, bar, caja $250, historial).
   - Resumen de la Semana / Mes / Año: resumen ejecutivo consolidado (recaudado, vendido,
     habitaciones rentadas, huéspedes, gastos, retiros y desglose compacto por día/semana/mes)
     SIN listar huéspedes individuales.
   ========================================================================== */

let periodoResumenAdminActivo = 'dia'; // 'dia' | 'semana' | 'mes' | 'anio'

const _MESES_ADMIN_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const _DIAS_SEM_ADMIN_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function _escAdmDia(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _r2Adm(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function _horaLlegadaAdmDia(item) {
  const valor = item?.horaEntrada || item?.horaRegistro || '';
  if (!valor) return 0;
  const texto = String(valor).trim();
  const iso = Date.parse(texto);
  if (!Number.isNaN(iso) && /[-T]/.test(texto)) return iso;
  const m = texto.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (!m) return 0;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (m[3] && m[3].toLowerCase() === 'pm' && h < 12) h += 12;
  if (m[3] && m[3].toLowerCase() === 'am' && h === 12) h = 0;
  return h * 60 + min;
}

function _parseISOAdm(isoStr) {
  const s = String(isoStr || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '2026-01-01')).slice(0, 10);
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

function _toISOAdm(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function seleccionarFechaAdminDiario(fechaIso) {
  if (!fechaIso) return;
  if (typeof seleccionarFechaDirecta === 'function') {
    seleccionarFechaDirecta(fechaIso);
  } else {
    fechaSeleccionada = fechaIso;
    renderAdminResumenDiario(fechaIso);
  }
}

function seleccionarPeriodoResumenAdmin(periodo) {
  const validos = ['dia', 'semana', 'mes', 'anio'];
  periodoResumenAdminActivo = validos.includes(periodo) ? periodo : 'dia';
  renderAdminResumenDiario();
  const cont = document.getElementById(periodoResumenAdminActivo === 'dia' ? 'admdia-bloque-detalle-dia' : 'admdia-bloque-agregado');
  if (cont && typeof window !== 'undefined' && window.HotelNorteMotion) {
    window.HotelNorteMotion.animarEntradaVista(cont);
  }
}

function navegarADiaDesdeResumenAdmin(fechaIso) {
  periodoResumenAdminActivo = 'dia';
  seleccionarFechaAdminDiario(fechaIso);
}

function navegarAMesDesdeAnioAdmin(anio, mesIdx) {
  const mStr = String(mesIdx + 1).padStart(2, '0');
  const hoyISO = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '';
  const targetISO = hoyISO.startsWith(`${anio}-${mStr}-`) ? hoyISO : `${anio}-${mStr}-01`;
  periodoResumenAdminActivo = 'mes';
  seleccionarFechaAdminDiario(targetISO);
}

function abrirHabitacionDesdeResumenAdmin(habId, idxEstanciaPasada = null) {
  const habs = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(fechaSeleccionada) : [];
  const hab = habs.find(x => Number(x.id) === Number(habId));
  if (!hab) return;
  habitacionSeleccionada = hab;
  if (idxEstanciaPasada !== null && idxEstanciaPasada !== undefined && typeof verDetalleEstanciaPasada === 'function') {
    verDetalleEstanciaPasada(hab.id, idxEstanciaPasada);
    return;
  }
  if (typeof abrirModalDetalle === 'function') {
    const ctx = fechaSeleccionada < FECHA_HOY ? 'pasado' : (hab.estado === 'reservada' ? 'reserva' : 'hoy');
    abrirModalDetalle(hab, ctx);
  }
}

/**
 * Calcula las fechas [desde, hasta] y etiquetas legibles para Día / Semana / Mes / Año.
 */
function obtenerRangoFechasPeriodoResumen(periodo = 'dia', fechaRef = null) {
  const baseStr = String(fechaRef || (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY) || FECHA_HOY).slice(0, 10);
  const dBase = _parseISOAdm(baseStr);
  const anio = dBase.getFullYear();
  const mes = dBase.getMonth();

  if (periodo === 'semana') {
    const dow = dBase.getDay(); // 0=Dom..6=Sab -> Lunes es inicio
    const diffLun = dow === 0 ? -6 : (1 - dow);
    const dIni = new Date(anio, mes, dBase.getDate() + diffLun, 12, 0, 0);
    const dFin = new Date(dIni.getFullYear(), dIni.getMonth(), dIni.getDate() + 6, 12, 0, 0);
    const desde = _toISOAdm(dIni);
    const hasta = _toISOAdm(dFin);
    const fmtC = (iso) => (typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(iso) : iso);
    return {
      periodo: 'semana',
      desde,
      hasta,
      anio,
      mes,
      tituloCorto: 'de la Semana',
      etiqueta: `${fmtC(desde)} – ${fmtC(hasta)}`,
      etiquetaLarga: `Semana del ${fmtC(desde)} al ${fmtC(hasta)} (${dFin.getFullYear()})`
    };
  }

  if (periodo === 'mes') {
    const dIni = new Date(anio, mes, 1, 12, 0, 0);
    const dFin = new Date(anio, mes + 1, 0, 12, 0, 0);
    const nomMes = _MESES_ADMIN_ES[mes] || String(mes + 1);
    return {
      periodo: 'mes',
      desde: _toISOAdm(dIni),
      hasta: _toISOAdm(dFin),
      anio,
      mes,
      diasEnMes: dFin.getDate(),
      tituloCorto: 'del Mes',
      etiqueta: `${nomMes} ${anio}`,
      etiquetaLarga: `${nomMes} ${anio}`
    };
  }

  if (periodo === 'anio') {
    return {
      periodo: 'anio',
      desde: `${anio}-01-01`,
      hasta: `${anio}-12-31`,
      anio,
      mes,
      tituloCorto: 'del Año',
      etiqueta: `Año ${anio}`,
      etiquetaLarga: `Consolidado Anual ${anio}`
    };
  }

  const fCorta = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(baseStr) : baseStr;
  const fLeg = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(baseStr) : baseStr;
  return {
    periodo: 'dia',
    desde: baseStr,
    hasta: baseStr,
    anio,
    mes,
    tituloCorto: 'del Día',
    etiqueta: baseStr === FECHA_HOY ? `HOY · ${fCorta}` : fCorta,
    etiquetaLarga: fLeg
  };
}

function _crearAcumuladorPeriodo() {
  return {
    hospedajeEfectivo: 0,
    hospedajeDigital: 0,
    hospedajeCobradoTotal: 0,
    barVendidoTotal: 0,
    barCobradoEfectivo: 0,
    barCobradoDigital: 0,
    barCobradoTotal: 0,
    barPendiente: 0,
    barUnidadesVendidas: 0,
    recaudadoTotal: 0,
    recaudadoEfectivoBruto: 0,
    recaudadoDigitalTotal: 0,
    porCobrarTotal: 0,
    gastosHotelTotal: 0,
    anticiposTotal: 0,
    prestamosCajaTotal: 0,
    egresosOperativosTotal: 0,
    retirosTotal: 0,
    habitacionesRentadasTotal: 0,
    totalEstancias: 0,
    habitacionesReservadas: 0,
    totalAdultos: 0,
    totalNinos: 0,
    totalHuespedes: 0,
    diasConActividad: 0
  };
}

function _sumarResumenDiarioAAcumulador(acc, r) {
  if (!r) return;
  acc.hospedajeEfectivo = _r2Adm(acc.hospedajeEfectivo + r.hospedajeEfectivo);
  acc.hospedajeDigital = _r2Adm(acc.hospedajeDigital + r.hospedajeDigital);
  acc.hospedajeCobradoTotal = _r2Adm(acc.hospedajeCobradoTotal + r.hospedajeCobradoTotal);
  acc.barVendidoTotal = _r2Adm(acc.barVendidoTotal + r.barVendidoTotal);
  acc.barCobradoEfectivo = _r2Adm(acc.barCobradoEfectivo + r.barCobradoEfectivo);
  acc.barCobradoDigital = _r2Adm(acc.barCobradoDigital + r.barCobradoDigital);
  acc.barCobradoTotal = _r2Adm(acc.barCobradoTotal + r.barCobradoTotal);
  acc.barPendiente = _r2Adm(acc.barPendiente + r.barPendiente);
  acc.barUnidadesVendidas += Number(r.barUnidadesVendidas || 0);
  acc.recaudadoTotal = _r2Adm(acc.recaudadoTotal + r.recaudadoTotalDia);
  acc.recaudadoEfectivoBruto = _r2Adm(acc.recaudadoEfectivoBruto + r.recaudadoEfectivoBrutoDia);
  acc.recaudadoDigitalTotal = _r2Adm(acc.recaudadoDigitalTotal + r.recaudadoDigitalTotalDia);
  acc.porCobrarTotal = _r2Adm(acc.porCobrarTotal + r.porCobrarDia);
  acc.gastosHotelTotal = _r2Adm(acc.gastosHotelTotal + r.gastosHotelDia);
  acc.anticiposTotal = _r2Adm(acc.anticiposTotal + r.anticiposDia);
  acc.prestamosCajaTotal = _r2Adm(acc.prestamosCajaTotal + r.prestamosCajaDia);
  acc.egresosOperativosTotal = _r2Adm(acc.egresosOperativosTotal + r.egresosOperativosCajaDia);
  acc.retirosTotal = _r2Adm(acc.retirosTotal + r.retirosTotalDia);
  acc.habitacionesRentadasTotal += Number(r.habitacionesRentadasUnicas || 0);
  acc.totalEstancias += Number(r.totalEstanciasDia || 0);
  acc.habitacionesReservadas += Number(r.habitacionesReservadasDia || 0);
  acc.totalAdultos += Number(r.totalAdultos || 0);
  acc.totalNinos += Number(r.totalNinos || 0);
  acc.totalHuespedes += Number(r.totalHuespedes || 0);

  const huboAct =
    r.habitacionesRentadasUnicas > 0 ||
    r.recaudadoTotalDia > 0 ||
    r.barVendidoTotal > 0 ||
    r.egresosOperativosCajaDia > 0 ||
    r.retirosTotalDia > 0;
  if (huboAct) acc.diasConActividad++;
}

/**
 * Calcula el resumen ejecutivo consolidado para Semana, Mes o Año
 * sin listar habitaciones ni huéspedes individuales.
 */
function calcularResumenPeriodoHotel(periodo = 'semana', fechaRef = null) {
  const rango = obtenerRangoFechasPeriodoResumen(periodo, fechaRef);
  const totales = _crearAcumuladorPeriodo();
  const todasFechas = typeof obtenerFechasConActividadHotel === 'function' ? obtenerFechasConActividadHotel() : [];
  const fechasEnRango = todasFechas.filter(f => f >= rango.desde && f <= rango.hasta).sort();

  const cachePorFecha = new Map();
  fechasEnRango.forEach(f => {
    const rDia = calcularResumenDiarioHotel(f);
    cachePorFecha.set(f, rDia);
    _sumarResumenDiarioAAcumulador(totales, rDia);
  });

  const desglose = [];

  if (rango.periodo === 'semana') {
    const dIni = _parseISOAdm(rango.desde);
    for (let i = 0; i < 7; i++) {
      const cur = new Date(dIni.getFullYear(), dIni.getMonth(), dIni.getDate() + i, 12, 0, 0);
      const iso = _toISOAdm(cur);
      const rDia = cachePorFecha.get(iso) || calcularResumenDiarioHotel(iso);
      const diaNom = _DIAS_SEM_ADMIN_ES[cur.getDay()];
      const fCorta = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(iso) : iso;
      desglose.push({
        etiqueta: `${diaNom} ${fCorta}`,
        subEtiqueta: iso === FECHA_HOY ? 'Hoy' : iso,
        accionTipo: 'dia',
        accionValor: iso,
        habitacionesRentadas: rDia.habitacionesRentadasUnicas,
        huespedes: rDia.totalHuespedes,
        recaudadoHotel: rDia.hospedajeCobradoTotal,
        vendidoBar: rDia.barVendidoTotal,
        cobradoBar: rDia.barCobradoTotal,
        egresos: rDia.egresosOperativosCajaDia,
        retiros: rDia.retirosTotalDia,
        recaudadoTotal: rDia.recaudadoTotalDia
      });
    }
  } else if (rango.periodo === 'mes') {
    const diasMes = rango.diasEnMes || 31;
    const mStr = String(rango.mes + 1).padStart(2, '0');
    for (let sem = 0; sem < 5; sem++) {
      const d1 = sem * 7 + 1;
      if (d1 > diasMes) break;
      const d2 = Math.min(diasMes, d1 + 6);
      const iso1 = `${rango.anio}-${mStr}-${String(d1).padStart(2, '0')}`;
      const iso2 = `${rango.anio}-${mStr}-${String(d2).padStart(2, '0')}`;
      const accSem = _crearAcumuladorPeriodo();
      fechasEnRango.forEach(f => {
        if (f >= iso1 && f <= iso2) _sumarResumenDiarioAAcumulador(accSem, cachePorFecha.get(f));
      });
      desglose.push({
        etiqueta: `Semana ${sem + 1} (${String(d1).padStart(2, '0')} – ${String(d2).padStart(2, '0')} ${_MESES_ADMIN_ES[rango.mes].slice(0, 3)})`,
        subEtiqueta: `${accSem.diasConActividad} día(s) activo(s)`,
        accionTipo: 'semana',
        accionValor: iso1,
        habitacionesRentadas: accSem.habitacionesRentadasTotal,
        huespedes: accSem.totalHuespedes,
        recaudadoHotel: accSem.hospedajeCobradoTotal,
        vendidoBar: accSem.barVendidoTotal,
        cobradoBar: accSem.barCobradoTotal,
        egresos: accSem.egresosOperativosTotal,
        retiros: accSem.retirosTotal,
        recaudadoTotal: accSem.recaudadoTotal
      });
    }
  } else if (rango.periodo === 'anio') {
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const pref = `${rango.anio}-${String(mIdx + 1).padStart(2, '0')}-`;
      const accMes = _crearAcumuladorPeriodo();
      fechasEnRango.forEach(f => {
        if (f.startsWith(pref)) _sumarResumenDiarioAAcumulador(accMes, cachePorFecha.get(f));
      });
      desglose.push({
        etiqueta: `${_MESES_ADMIN_ES[mIdx]} ${rango.anio}`,
        subEtiqueta: accMes.diasConActividad > 0 ? `${accMes.diasConActividad} día(s) activo(s)` : 'Sin movimientos',
        accionTipo: 'mes',
        accionValor: mIdx,
        anio: rango.anio,
        habitacionesRentadas: accMes.habitacionesRentadasTotal,
        huespedes: accMes.totalHuespedes,
        recaudadoHotel: accMes.hospedajeCobradoTotal,
        vendidoBar: accMes.barVendidoTotal,
        cobradoBar: accMes.barCobradoTotal,
        egresos: accMes.egresosOperativosTotal,
        retiros: accMes.retirosTotal,
        recaudadoTotal: accMes.recaudadoTotal
      });
    }
  }

  const utilidadNetaOperativa = _r2Adm(totales.recaudadoTotal - totales.egresosOperativosTotal);
  const promedioDiarioRecaudado = totales.diasConActividad > 0
    ? _r2Adm(totales.recaudadoTotal / totales.diasConActividad)
    : 0;

  return {
    ...rango,
    totales,
    utilidadNetaOperativa,
    promedioDiarioRecaudado,
    desglose
  };
}

function _actualizarBotonesPeriodoResumenAdmin() {
  const periodos = ['dia', 'semana', 'mes', 'anio'];
  periodos.forEach(p => {
    const btn = document.getElementById('btn-resumen-periodo-' + p);
    if (!btn) return;
    btn.className = p === periodoResumenAdminActivo
      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-800 text-white border border-blue-500 transition cursor-pointer shadow-xs'
      : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition cursor-pointer';
  });
}

function renderAdminResumenDiario(fechaOverride = null) {
  if (typeof calcularResumenDiarioHotel !== 'function') return null;
  const fecha = String(fechaOverride || (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY) || FECHA_HOY).slice(0, 10);
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const fmtSigned = (n) => (n < 0 ? '-$' + Math.abs(n).toFixed(2) : '+$' + n.toFixed(2));

  _actualizarBotonesPeriodoResumenAdmin();

  const bloqueDetalleDia = document.getElementById('admdia-bloque-detalle-dia');
  const bloqueAgregado = document.getElementById('admdia-bloque-agregado');
  const btnRetRap = document.getElementById('admdia-btn-retirar-rapido');

  // =========================================================================
  // MODO CONSOLIDADO: SEMANA / MES / AÑO (SIN LISTAR HUÉSPEDES INDIVIDUALES)
  // =========================================================================
  if (periodoResumenAdminActivo !== 'dia') {
    const rep = calcularResumenPeriodoHotel(periodoResumenAdminActivo, fecha);
    const t = rep.totales;

    if (bloqueDetalleDia) bloqueDetalleDia.classList.add('hidden');
    if (bloqueAgregado) bloqueAgregado.classList.remove('hidden');
    if (btnRetRap) btnRetRap.classList.add('hidden');

    setT('adm-subtitulo-fecha', `Resumen ${rep.tituloCorto} · ${rep.etiquetaLarga}`);
    setT('admdia-rango-activo-label', rep.etiquetaLarga);

    // KPI 1: Total Recaudado del Período
    setT('admdia-kpi1-titulo', `Recaudado ${rep.tituloCorto}`);
    setT('admdia-badge-fecha', rep.etiqueta);
    setT('admdia-recaudado-total', '$' + t.recaudadoTotal.toFixed(2));
    setT('admdia-recaudado-hotel', '$' + t.hospedajeCobradoTotal.toFixed(2));
    setT('admdia-recaudado-bar', '$' + t.barCobradoTotal.toFixed(2));
    setT('admdia-desglose-medios', `Efectivo: $${t.recaudadoEfectivoBruto.toFixed(2)} · Digital: $${t.recaudadoDigitalTotal.toFixed(2)}`);

    // KPI 2: Vendido en Bar y Retiros del Período
    const kpi2Tit = document.getElementById('admdia-kpi2-titulo');
    if (kpi2Tit) kpi2Tit.innerText = `Vendido en Bar ${rep.tituloCorto}`;
    setT('admdia-kpi2-lbl1', 'Cobrado:');
    setT('admdia-kpi2-lbl2', 'Cantidad:');
    setT('admdia-caja-fisica', '$' + t.barVendidoTotal.toFixed(2));
    setT('admdia-caja-hotel', '$' + t.barCobradoTotal.toFixed(2));
    setT('admdia-caja-bar', `${t.barUnidadesVendidas} uds`);
    setT('admdia-retiros-info', `Retiros Admin: $${t.retirosTotal.toFixed(2)} · Pend. Bar: $${t.barPendiente.toFixed(2)}`);
    const elCuadreEstPer = document.getElementById('admdia-cuadre-estado');
    if (elCuadreEstPer) elCuadreEstPer.classList.add('hidden');

    // KPI 3: Habitaciones Rentadas y Huéspedes del Período
    setT('admdia-kpi3-titulo', `Ocupación ${rep.tituloCorto}`);
    setT('admdia-habs-rentadas', String(t.habitacionesRentadasTotal));
    setT('admdia-total-huespedes', String(t.totalHuespedes));
    setT('admdia-desglose-huespedes', `${t.totalAdultos}A + ${t.totalNinos}N`);
    setT('admdia-estancias-extra', `${t.totalEstancias} estancia(s) · ${t.diasConActividad} día(s) activo(s)`);

    // KPI 4: Por Cobrar y Egresos del Período
    setT('admdia-kpi4-titulo', `Por Cobrar & Egresos ${rep.tituloCorto}`);
    setT('admdia-por-cobrar', '$' + t.porCobrarTotal.toFixed(2));
    setT('admdia-egresos-total', '-$' + t.egresosOperativosTotal.toFixed(2));
    setT('admdia-bar-vendido', '$' + t.barVendidoTotal.toFixed(2));
    setT('admdia-egresos-detalle', `Gastos: $${t.gastosHotelTotal.toFixed(2)} · Ant.: $${t.anticiposTotal.toFixed(2)} · Prést.: $${t.prestamosCajaTotal.toFixed(2)}`);

    // Balance Ejecutivo del Período
    setT('admper-titulo-balance', `Balance Ejecutivo ${rep.tituloCorto} — ${rep.etiquetaLarga}`);
    setT('admper-subtitulo-balance', 'Resumen consolidado de lo recaudado, vendido, habitaciones rentadas y huéspedes (sin listar huéspedes uno a uno).');
    setT('admper-dias-actividad-badge', `${t.diasConActividad} día(s) con actividad`);
    setT('admper-stat-hotel', '$' + t.hospedajeCobradoTotal.toFixed(2));
    setT('admper-stat-bar-vendido', '$' + t.barVendidoTotal.toFixed(2));
    setT('admper-stat-bar-unid', `${t.barUnidadesVendidas} producto(s)`);
    setT('admper-stat-egresos', '-$' + t.egresosOperativosTotal.toFixed(2));
    setT('admper-stat-retiros', '$' + t.retirosTotal.toFixed(2));
    setT('admper-stat-neto', (rep.utilidadNetaOperativa < 0 ? '-$' : '$') + Math.abs(rep.utilidadNetaOperativa).toFixed(2));
    setT('admper-stat-promedio', '$' + rep.promedioDiarioRecaudado.toFixed(2));

    // Tabla de desglose compacto (días de la semana / semanas del mes / meses del año)
    const titTabla = rep.periodo === 'semana'
      ? 'Resumen por Día de la Semana'
      : (rep.periodo === 'mes' ? 'Resumen por Semanas del Mes' : `Resumen Mensual del Año ${rep.anio}`);
    const colEtq = rep.periodo === 'semana' ? 'DÍA' : (rep.periodo === 'mes' ? 'SEMANA DEL MES' : 'MES');
    setT('admper-tabla-titulo', titTabla);
    setT('admper-tabla-subtitulo', rep.periodo === 'anio'
      ? 'Totales consolidados por mes (clic en un mes para abrir su Resumen del Mes).'
      : (rep.periodo === 'mes'
          ? 'Totales agrupados por semana del mes (clic en una semana para ver su resumen).'
          : 'Totales diarios de la semana (clic en un día para abrir su Resumen del Día).'));
    setT('admper-col-etiqueta', colEtq);
    setT('admper-tabla-badge', `${rep.desglose.length} período(s)`);

    const tbodyPer = document.getElementById('tbody-admper-desglose');
    const tfootPer = document.getElementById('tfoot-admper-desglose');
    if (tbodyPer) {
      tbodyPer.innerHTML = rep.desglose.map(row => {
        const onclickAttr = row.accionTipo === 'dia'
          ? `navegarADiaDesdeResumenAdmin('${row.accionValor}')`
          : (row.accionTipo === 'mes'
              ? `navegarAMesDesdeAnioAdmin(${row.anio}, ${row.accionValor})`
              : `periodoResumenAdminActivo='semana'; seleccionarFechaAdminDiario('${row.accionValor}')`);
        const sinMov = row.recaudadoTotal <= 0 && row.habitacionesRentadas === 0 && row.vendidoBar <= 0;
        return `
          <tr onclick="${onclickAttr}" class="border-b border-slate-800/80 hover:bg-slate-800/70 transition cursor-pointer ${sinMov ? 'opacity-60' : ''}">
            <td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap">
              <span>${_escAdmDia(row.etiqueta)}</span>
              <span class="text-[10px] text-slate-400 font-mono ml-1.5">${_escAdmDia(row.subEtiqueta)}</span>
            </td>
            <td class="py-2.5 px-3 text-center font-mono font-bold text-white">${row.habitacionesRentadas}</td>
            <td class="py-2.5 px-3 text-center font-mono font-bold text-sky-300">${row.huespedes}</td>
            <td class="py-2.5 px-3 text-right font-mono font-semibold text-emerald-400">$${row.recaudadoHotel.toFixed(2)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-semibold text-sky-400">$${row.vendidoBar.toFixed(2)}</td>
            <td class="py-2.5 px-3 text-right font-mono text-rose-400">${row.egresos > 0 ? '-$' + row.egresos.toFixed(2) : '$0.00'}</td>
            <td class="py-2.5 px-3 text-right font-mono text-amber-300">$${row.retiros.toFixed(2)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-extrabold text-[#f3dfae]">$${row.recaudadoTotal.toFixed(2)}</td>
          </tr>
        `;
      }).join('');
    }
    if (tfootPer) {
      tfootPer.innerHTML = `
        <tr class="bg-slate-950 font-bold text-xs border-t-2 border-[#d4b06a]/50">
          <td class="py-2.5 px-3 uppercase tracking-wider text-[#f3dfae]">TOTAL ${_escAdmDia(rep.etiqueta)}</td>
          <td class="py-2.5 px-3 text-center font-mono text-white">${t.habitacionesRentadasTotal}</td>
          <td class="py-2.5 px-3 text-center font-mono text-sky-300">${t.totalHuespedes}</td>
          <td class="py-2.5 px-3 text-right font-mono text-emerald-400">$${t.hospedajeCobradoTotal.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono text-sky-400">$${t.barVendidoTotal.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono text-rose-400">${t.egresosOperativosTotal > 0 ? '-$' + t.egresosOperativosTotal.toFixed(2) : '$0.00'}</td>
          <td class="py-2.5 px-3 text-right font-mono text-amber-300">$${t.retirosTotal.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-extrabold text-[#f3dfae]">$${t.recaudadoTotal.toFixed(2)}</td>
        </tr>
      `;
    }

    return rep;
  }

  // =========================================================================
  // MODO DETALLADO: RESUMEN DEL DÍA
  // =========================================================================
  if (bloqueDetalleDia) bloqueDetalleDia.classList.remove('hidden');
  if (bloqueAgregado) bloqueAgregado.classList.add('hidden');

  const res = calcularResumenDiarioHotel(fecha);
  const esHoy = fecha === FECHA_HOY;
  const fechaLegible = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fecha) : fecha;
  const fechaCorta = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fecha) : fecha;

  setT('adm-subtitulo-fecha', `Resumen del Día · ${fechaLegible} · Caja Física Única (Base $${res.fondoTotal.toFixed(2)})`);
  setT('admdia-rango-activo-label', fechaLegible);
  setT('admdia-badge-fecha', esHoy ? `HOY · ${fechaCorta}` : fechaCorta);

  // KPI 1: Recaudado del Día
  setT('admdia-kpi1-titulo', 'Recaudado del Día');
  setT('admdia-recaudado-total', '$' + res.recaudadoTotalDia.toFixed(2));
  setT('admdia-recaudado-hotel', '$' + res.hospedajeCobradoTotal.toFixed(2));
  setT('admdia-recaudado-bar', '$' + res.barCobradoTotal.toFixed(2));
  setT('admdia-desglose-medios', `Efectivo: $${res.recaudadoEfectivoBrutoDia.toFixed(2)} · Transferencias: $${res.recaudadoDigitalTotalDia.toFixed(2)}`);
  setT('admdia-total-fila', '$' + res.recaudadoTotalDia.toFixed(2));
  setT('admdia-total-fila-pagado', '$' + res.recaudadoTotalDia.toFixed(2));
  setT('admdia-total-fila-por-cobrar', '$' + res.porCobrarDia.toFixed(2));

  // KPI 2: Caja Física Única ($250 base)
  const kpi2TitDia = document.getElementById('admdia-kpi2-titulo');
  if (kpi2TitDia) kpi2TitDia.innerHTML = `Caja Física Única (<span id="admdia-caja-base">$${res.fondoTotal.toFixed(0)}</span>)`;
  setT('admdia-kpi2-lbl1', 'Hotel:');
  setT('admdia-kpi2-lbl2', 'Bar:');
  setT('admdia-caja-fisica', '$' + res.cajaFisicaTotal.toFixed(2));
  setT('admdia-caja-hotel', fmtSigned(res.netoEfectivoHotelDia));
  setT('admdia-caja-bar', fmtSigned(res.netoEfectivoBarDia));
  setT('admdia-retiros-info', `Retirado: $${res.retirosTotalDia.toFixed(2)} · Disp. retiro: $${res.disponibleRetiroTotal.toFixed(2)}`);
  const elCuadreEstDia = document.getElementById('admdia-cuadre-estado');
  if (elCuadreEstDia) {
    elCuadreEstDia.classList.remove('hidden');
    if (res.ultimoCuadreAdmin) {
      const infoRev = typeof obtenerActividadesPendientesRevisionAdmin === 'function'
        ? obtenerActividadesPendientesRevisionAdmin(fecha)
        : { pendientes: [] };
      const baseDej = res.ultimoCuadreAdmin.baseDejadaTotal !== null && res.ultimoCuadreAdmin.baseDejadaTotal !== undefined
        ? ` · Dejó $${Number(res.ultimoCuadreAdmin.baseDejadaTotal).toFixed(2)}`
        : '';
      if (infoRev.pendientes.length > 0) {
        elCuadreEstDia.className = 'text-[10px] font-semibold text-amber-300';
        elCuadreEstDia.innerText = `✓ Cuadre ${res.ultimoCuadreAdmin.hora || '—'}${baseDej} · ${infoRev.pendientes.length} mov. por revisar`;
      } else {
        elCuadreEstDia.className = 'text-[10px] font-semibold text-emerald-300';
        elCuadreEstDia.innerText = `✓ Revisado · Último cuadre ${res.ultimoCuadreAdmin.hora || '—'}${baseDej}`;
      }
    } else {
      elCuadreEstDia.className = 'text-[10px] font-semibold text-amber-300/90';
      elCuadreEstDia.innerText = 'Pendiente de cuadre y revisión';
    }
  }
  if (btnRetRap) btnRetRap.classList.toggle('hidden', !esHoy);

  // KPI 3: Habitaciones y Huéspedes
  setT('admdia-kpi3-titulo', 'Habitaciones & Huéspedes');
  setT('admdia-habs-rentadas', String(res.habitacionesRentadasUnicas));
  setT('admdia-total-huespedes', String(res.totalHuespedes));
  setT('admdia-desglose-huespedes', `${res.totalAdultos}A + ${res.totalNinos}N`);
  setT('admdia-estancias-extra', `${res.totalEstanciasDia} estancia(s) · ${res.habitacionesReservadasDia} reserva(s)`);

  // KPI 4: Por Cobrar y Egresos
  setT('admdia-kpi4-titulo', 'Por Cobrar & Egresos');
  setT('admdia-por-cobrar', '$' + res.porCobrarDia.toFixed(2));
  setT('admdia-egresos-total', '-$' + res.egresosOperativosCajaDia.toFixed(2));
  setT('admdia-bar-vendido', '$' + res.barVendidoTotal.toFixed(2));
  setT('admdia-egresos-detalle', `Gastos: $${res.gastosHotelDia.toFixed(2)} · Ant.: $${res.anticiposDia.toFixed(2)} · Prést.: $${res.prestamosCajaDia.toFixed(2)}`);

  // Tabla 1: Habitaciones Rentadas y Huéspedes del Día
  const tbodyHabs = document.getElementById('tbody-admdia-habitaciones');
  setT('admdia-habs-count-badge', `${res.habitacionesListado.length} registro(s)`);
  if (tbodyHabs) {
    if (res.habitacionesListado.length === 0) {
      tbodyHabs.innerHTML = '<tr><td colspan="8" class="py-6 px-4 text-center text-slate-400 italic">No hubo habitaciones ocupadas ni registradas en esta fecha.</td></tr>';
    } else {
      // Incluir también habitaciones ingresadas ayer desde las 18:00 (6pm) si aún no aparecen hoy
      const listaResumenHabs = [...res.habitacionesListado];
      const fechaPrevAdm = typeof sumarDiasISO === 'function' ? sumarDiasISO(fecha, -1) : '';
      if (fechaPrevAdm && typeof obtenerHabitacionesDia === 'function') {
        const habsPrev = obtenerHabitacionesDia(fechaPrevAdm);
        const idsYa = new Set(listaResumenHabs.map(x => `${x.habId}|${x.huesped}|${x.horaEntrada || ''}`));
        habsPrev.forEach(hp => {
          if (hp && hp.estado === 'ocupada' && hp.huesped) {
            const hStr = String(hp.horaEntrada || hp.horaRegistro || '');
            const m = hStr.match(/(\d{1,2}):(\d{2})/);
            if (m && parseInt(m[1], 10) >= 18) {
              const keyP = `${hp.id}|${hp.huesped.nombre}|${hStr}`;
              if (!idsYa.has(keyP)) {
                idsYa.add(keyP);
                listaResumenHabs.push({
                  habId: hp.id,
                  numero: hp.numero,
                  huesped: hp.huesped.nombre || 'Huésped',
                  adultos: Number(hp.adultos || hp.numHuespedes || 1),
                  ninos: Number(hp.ninos || 0),
                  personas: Number(hp.numHuespedes || hp.adultos || 1),
                  estado: 'ocupada',
                  noches: Number(hp.noches || 1),
                  fechaIngreso: hp.fechaIngreso || fechaPrevAdm,
                  horaEntrada: hStr,
                  horaSalida: hp.horaSalida || null,
                  totalEstadia: Number(hp.totalEstadia ?? hp.tarifa ?? 0),
                  pagadoHospedaje: Number(hp.pagado || 0),
                  debito: Number(hp.debito || 0),
                  registradoPor: hp.registradoPor || '—',
                  esContinuacion: true
                });
              }
            }
          }
        });
      }
      setT('admdia-habs-count-badge', `${listaResumenHabs.length} registro(s)`);

      // Última llegada primero (más reciente -> más antigua usando fecha + hora real)
      const _tsLlegadaResumen = (item) => {
        let f = String(item.fechaIngreso || fecha || '');
        const hRaw = String(item.horaEntrada || item.horaRegistro || '00:00');
        const m = hRaw.match(/(\d{1,2}):(\d{2})/);
        const hh = m ? String(m[1]).padStart(2, '0') : '00';
        const mm = m ? m[2] : '00';
        if (f === FECHA_HOY && fechaPrevAdm && parseInt(hh, 10) >= 18) {
          const ahoraD = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
          if (ahoraD.getHours() < parseInt(hh, 10)) f = fechaPrevAdm;
        }
        item._fechaLlegadaReal = f;
        const ts = new Date(`${f}T${hh}:${mm}:00`).getTime();
        return Number.isFinite(ts) ? ts : 0;
      };
      const habitacionesPorLlegada = listaResumenHabs.sort((a, b) => {
        const diferencia = _tsLlegadaResumen(b) - _tsLlegadaResumen(a);
        return diferencia !== 0 ? diferencia : String(b.numero || '').localeCompare(String(a.numero || ''), undefined, { numeric: true });
      });
      tbodyHabs.innerHTML = habitacionesPorLlegada.map(item => {
        const badgeEst = item.estado === 'reservada'
          ? '<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-purple-950 text-purple-200 border border-purple-600/70">Reserva</span>'
          : (item.estado === 'momento_salida' || item.estado === 'finalizada'
              ? `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-teal-950 text-teal-200 border border-teal-600/70">${item.esMomento ? 'Momento · Sal' : 'Finalizada'} (${_escAdmDia(item.horaSalida)})</span>`
              : (item.esMomento
                  ? `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-teal-900 text-teal-100 border border-teal-500/70">Momento (${_escAdmDia(item.horaSalida)})</span>`
                  : `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-blue-900 text-blue-100 border border-blue-500/70">Ocupada (${item.noches}n)</span>`));
        const fLlegada = item._fechaLlegadaReal || item.fechaIngreso || fecha || '';
        const hLlegada = item.horaEntrada || item.horaRegistro || '—';
        const llegadaTxt = fLlegada ? `${fLlegada} · ${hLlegada}` : hLlegada;
        const salioHoy = Boolean(item.horaSalida && item.horaSalida !== '—' && (item.estado === 'finalizada' || item.estado === 'momento_salida' || item.fechaSalidaReal === fecha));
        const salidaTxt = salioHoy ? `${fecha} · ${item.horaSalida}` : '—';
        const idxArg = item.idxEstanciaPasada !== undefined ? item.idxEstanciaPasada : 'null';
        return `
          <tr onclick="abrirHabitacionDesdeResumenAdmin(${item.habId}, ${idxArg})" class="border-b border-slate-800/80 hover:bg-slate-800/70 transition cursor-pointer text-sm">
            <td class="py-3 px-3 font-mono font-bold text-base text-white whitespace-nowrap">${_escAdmDia(item.numero)}</td>
            <td class="py-3 px-3 text-center font-mono text-xs text-sky-300 whitespace-nowrap">${_escAdmDia(llegadaTxt)}</td>
            <td class="py-3 px-3 text-base">
              <div class="font-bold text-white">${_escAdmDia(item.huesped)}</div>
            </td>
            <td class="py-3 px-3 text-center font-mono font-bold text-base text-sky-300">${item.personas} <span class="text-xs text-slate-400 font-normal">(${item.adultos}A${item.ninos > 0 ? '+' + item.ninos + 'N' : ''})</span></td>
            <td class="py-3 px-3 text-center text-sm">${badgeEst}</td>
            <td class="py-3 px-3 text-right font-mono text-base text-slate-200">$${Number(item.totalEstadia || 0).toFixed(2)}</td>
            <td class="py-3 px-3 text-center font-mono text-xs ${salioHoy ? 'text-teal-300 font-bold' : 'text-slate-500'} whitespace-nowrap">${_escAdmDia(salidaTxt)}</td>
            <td class="py-3 px-3 text-right font-mono font-bold text-base text-emerald-400">${Number(item.pagadoHospedaje || 0) > 0.005 ? '$' + Number(item.pagadoHospedaje).toFixed(2) : '/'}</td>
            <td class="py-3 px-3 text-right font-mono font-bold text-base ${item.debito > 0.05 ? 'text-amber-400' : 'text-slate-500'}">${item.debito > 0.05 ? '$' + Number(item.debito).toFixed(2) : '/'}</td>
            <td class="py-3 px-3 text-slate-300 text-sm">${_escAdmDia(item.registradoPor)}</td>
          </tr>
        `;
      }).join('');
    }
  }

  // Tabla 2: Ventas del Bar del Día
  const tbodyBar = document.getElementById('tbody-admdia-bar');
  setT('admdia-bar-count-badge', `${res.ventasBarDia.length} venta(s) · $${res.barVendidoTotal.toFixed(2)}`);
  if (tbodyBar) {
    if (res.ventasBarDia.length === 0) {
      tbodyBar.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400 italic">No hubo ventas del bar registradas en esta fecha.</td></tr>';
    } else {
      tbodyBar.innerHTML = res.ventasBarDia.map(v => {
        const esPag = v.estadoPago === 'pagado';
        const badgeP = esPag
          ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700">Pagado (${_escAdmDia(v.metodoPago || 'Efectivo')})</span>`
          : '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-950 text-amber-300 border border-amber-600">A Cuenta</span>';
        return `
          <tr class="border-b border-slate-800/80 hover:bg-slate-800/60 transition">
            <td class="py-2 px-3 font-mono text-slate-400">${_escAdmDia(v.hora || '—')}</td>
            <td class="py-2 px-3 font-semibold text-white">${_escAdmDia(v.productoNombre || 'Producto')}</td>
            <td class="py-2 px-3 text-center font-mono font-bold text-sky-300">${Number(v.cantidad || 1)}</td>
            <td class="py-2 px-3 text-right font-mono font-bold text-emerald-400">$${Number(v.total || 0).toFixed(2)}</td>
            <td class="py-2 px-3">
              <div class="text-[11px] text-slate-300">${_escAdmDia(v.destino || 'Barra')}</div>
              <div class="mt-0.5">${badgeP}</div>
            </td>
            <td class="py-2 px-3 text-[11px] text-slate-300">${_escAdmDia(v.registradoPor || '—')}</td>
          </tr>
        `;
      }).join('');
    }
  }

  // Bloque 3: Gastos, Anticipos y Retiros de Administradora del Día
  const listaEg = document.getElementById('lista-admdia-egresos-retiros');
  const movsCaja = [];
  res.gastosListado.forEach(g => {
    movsCaja.push({
      tipo: g.tipo === 'anticipo' ? 'ANTICIPO' : 'GASTO HOTEL',
      color: g.tipo === 'anticipo' ? 'text-purple-300 bg-purple-950 border-purple-700' : 'text-rose-300 bg-rose-950 border-rose-700',
      titulo: g.concepto || 'Gasto operativo',
      sub: `${g.hora || '—'} · ${g.operador || 'Sistema'}`,
      monto: Number(g.monto || 0)
    });
  });
  res.retirosListado.forEach(r => {
    const det = [];
    if (Number(r.montoHotel || 0) > 0) det.push(`Hotel $${Number(r.montoHotel).toFixed(2)}`);
    if (Number(r.montoBar || 0) > 0) det.push(`Bar $${Number(r.montoBar).toFixed(2)}`);
    const baseTxt = r.baseDejadaTotal !== null && r.baseDejadaTotal !== undefined
      ? ` · Base dejada $${Number(r.baseDejadaTotal).toFixed(2)}`
      : '';
    movsCaja.push({
      tipo: 'CUADRE / RETIRO',
      color: 'text-emerald-300 bg-emerald-950 border-emerald-700',
      titulo: `Cuadre de caja (${det.join(' · ') || 'Sin retiro $0.00'})${baseTxt}${r.nota ? ' — ' + r.nota : ''}`,
      sub: `${r.hora || '—'} · ${r.operador || 'Administradora'} · ✓ Revisado hasta ${r.hora || 'esta hora'}`,
      monto: Number(r.total || 0)
    });
  });
  setT('admdia-egresos-count-badge', `${movsCaja.length} movimiento(s)`);
  if (listaEg) {
    if (movsCaja.length === 0) {
      listaEg.innerHTML = '<div class="py-6 text-center text-slate-400 italic">No hubo gastos, anticipos ni retiros en esta fecha.</div>';
    } else {
      listaEg.innerHTML = movsCaja.map(m => `
        <div class="bg-slate-900/75 border border-slate-700/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border ${m.color}">${m.tipo}</span>
            <div class="text-white font-semibold truncate mt-0.5">${_escAdmDia(m.titulo)}</div>
            <div class="text-[10px] text-slate-400 font-mono">${_escAdmDia(m.sub)}</div>
          </div>
          <strong class="font-mono font-bold text-rose-400 shrink-0">-$${m.monto.toFixed(2)}</strong>
        </div>
      `).join('');
    }
  }

  // Tabla 4: Historial Diario de Fechas con Actividad
  const tbodyHist = document.getElementById('tbody-admdia-historial');
  const fechasHist = typeof obtenerFechasConActividadHotel === 'function' ? obtenerFechasConActividadHotel() : [fecha];
  setT('admdia-historial-dias-badge', `${fechasHist.length} día(s)`);
  if (tbodyHist) {
    tbodyHist.innerHTML = fechasHist.map(fIso => {
      const rDia = calcularResumenDiarioHotel(fIso);
      const activo = fIso === fecha;
      const fTxt = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fIso) : fIso;
      return `
        <tr onclick="seleccionarFechaAdminDiario('${fIso}')" class="border-b border-slate-800/80 transition cursor-pointer ${activo ? 'bg-purple-950/60 ring-1 ring-inset ring-purple-500/70' : 'hover:bg-slate-800/70'}">
          <td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap">
            <span class="font-mono text-[#f3dfae]">${fIso}</span>
            <span class="text-[10.5px] text-slate-400 ml-1.5">${_escAdmDia(fTxt)}</span>
            ${fIso === FECHA_HOY ? '<span class="ml-1.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-900 text-emerald-200 border border-emerald-600 uppercase">Hoy</span>' : ''}
          </td>
          <td class="py-2.5 px-3 text-center font-mono font-bold text-white">${rDia.habitacionesRentadasUnicas}</td>
          <td class="py-2.5 px-3 text-center font-mono font-bold text-sky-300">${rDia.totalHuespedes}</td>
          <td class="py-2.5 px-3 text-right font-mono font-semibold text-emerald-400">$${rDia.hospedajeCobradoTotal.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-semibold text-sky-400">$${rDia.barCobradoTotal.toFixed(2)}</td>
          <td class="py-2.5 px-3 text-right font-mono text-rose-400">${rDia.egresosOperativosCajaDia > 0 ? '-$' + rDia.egresosOperativosCajaDia.toFixed(2) : '$0.00'}</td>
          <td class="py-2.5 px-3 text-right font-mono text-amber-300">${rDia.retirosTotalDia > 0 ? '-$' + rDia.retirosTotalDia.toFixed(2) : '$0.00'}</td>
          <td class="py-2.5 px-3 text-right font-mono font-extrabold text-[#f3dfae]">$${rDia.recaudadoTotalDia.toFixed(2)}</td>
        </tr>
      `;
    }).join('');
  }

  return res;
}
