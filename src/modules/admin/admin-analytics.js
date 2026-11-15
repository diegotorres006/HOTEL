/* ==========================================================================
   HOTEL NORTE — AUDITORÍA Y RESUMEN ANALÍTICO DE EMPLEADOS
   Archivo: src/modules/admin/admin-analytics.js
   ========================================================================== */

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
  cargarDetalleResumenEmpleado(empleadoResumenSeleccionadoId);
}

function verResumenEmpleadoDirecto(empId) {
  empleadoResumenSeleccionadoId = empId;
  cambiarTabAdmin('resumen');
}

function perteneceAPeriodoAsistencia(fechaStr, periodo = 'todo', ahoraRef = new Date()) {
  if (!fechaStr || periodo === 'todo') return true;
  const hoyLocal = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahoraRef) : new Date(ahoraRef).toISOString().slice(0, 10);
  if (periodo === 'hoy') return fechaStr === hoyLocal;
  if (periodo === 'mes') return fechaStr.slice(0, 7) === hoyLocal.slice(0, 7);
  if (periodo === 'semana') {
    const base = new Date(hoyLocal + 'T00:00:00');
    const diaSemana = base.getDay(); // 0=Dom..6=Sab
    const offsetLunes = diaSemana === 0 ? -6 : (1 - diaSemana);
    const lunes = new Date(base.getTime() + offsetLunes * 86400000);
    const domingo = new Date(lunes.getTime() + 6 * 86400000);
    const iniStr = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(lunes) : lunes.toISOString().slice(0, 10);
    const finStr = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(domingo) : domingo.toISOString().slice(0, 10);
    return fechaStr >= iniStr && fechaStr <= finStr;
  }
  return true;
}

function calcularAnticiposEmpleadoPeriodo(emp, periodo = 'todo', ahoraRef = new Date()) {
  if (!emp) return { lista: [], totalAnticipos: 0 };
  const mapaPorId = new Map();
  const baseAnt = Array.isArray(emp.anticipos) ? emp.anticipos : [];
  baseAnt.forEach(a => {
    if (!a || !perteneceAPeriodoAsistencia(a.fecha, periodo, ahoraRef)) return;
    mapaPorId.set(a.id || `${a.fecha}-${a.hora}-${a.monto}`, {
      ...a,
      monto: Number(a.monto || 0)
    });
  });

  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.gastosTurno)) {
    sesionActiva.gastosTurno.forEach(g => {
      if (!g || g.tipo !== 'anticipo' || g.empleadoId !== emp.id) return;
      if (!perteneceAPeriodoAsistencia(g.fecha, periodo, ahoraRef)) return;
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

function calcularEstadisticasAsistenciaEmpleado(emp, periodo = 'todo', ahoraRef = new Date()) {
  if (!emp) return { filas: [], diasTrabajados: 0, totalMinutos: 0, totalHoras: 0, totalSueldo: 0, totalAnticipos: 0, sueldoNeto: 0, anticiposLista: [], tarifaHora: 0 };
  const tarifaEmp = Number(emp.tarifaHora || 0);
  const mapaAsis = (emp.asistenciaDiaria && typeof emp.asistenciaDiaria === 'object') ? emp.asistenciaDiaria : {};
  const fechasSet = new Set(Object.keys(mapaAsis));

  const turnosLegacy = Array.isArray(turnosHistoricos)
    ? turnosHistoricos.filter(t => (t.empleado === emp.nombre) || (t.empleado && t.empleado.id === emp.id))
    : [];

  const registrosCombinados = [];

  Object.keys(mapaAsis).forEach(f => {
    const r = mapaAsis[f];
    if (!r || !r.horaIngreso) return;
    if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef)) return;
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
    const f = t.horaInicio
      ? (typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(new Date(t.horaInicio)) : t.horaInicio.slice(0, 10))
      : null;
    if (!f || fechasSet.has(f)) return;
    if (!perteneceAPeriodoAsistencia(f, periodo, ahoraRef)) return;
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
  const antData = calcularAnticiposEmpleadoPeriodo(emp, periodo, ahoraRef);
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

  const periodo = document.getElementById('select-resumen-periodo')?.value || 'todo';
  const turnosEmp = turnosHistoricos.filter(t => (t.empleado === emp.nombre) || (t.empleado && t.empleado.id === emp.id));
  const ventasEmp = ventasBar.filter(v => v.registradoPor && v.registradoPor.toLowerCase().includes(emp.nombre.toLowerCase().split(' ')[0]));
  
  let totalRecaudadoTurnos = 0;
  let totalDiferenciasCaja = 0;
  let totalCheckinsHistoricos = 0;

  turnosEmp.forEach(t => {
    totalRecaudadoTurnos += Number(t.totalPagado || 0);
    const dif = (t.cajaHospedaje?.diferencia || 0) + (t.cajaBar?.diferencia || 0) || Number(t.diferencia || 0);
    totalDiferenciasCaja += dif;
    if (Array.isArray(t.registros)) {
      totalCheckinsHistoricos += t.registros.filter(r => r.tipo === 'CHECK-IN').length;
    }
  });

  const huespedesActuales = contarHuespedesRegistradosPorEmpleado(emp);
  const totalCheckinsContados = Math.max(totalCheckinsHistoricos, huespedesActuales);

  let totalVentasBarMonto = 0;
  ventasEmp.forEach(v => {
    totalVentasBarMonto += Number(v.total || 0);
  });

  const statsAsis = calcularEstadisticasAsistenciaEmpleado(emp, periodo);
  const tiempoTextoTotal = typeof formatearDuracionHorasMinutos === 'function'
    ? formatearDuracionHorasMinutos(statsAsis.totalMinutos)
    : `${Math.floor(statsAsis.totalMinutos / 60)}h ${String(statsAsis.totalMinutos % 60).padStart(2, '0')}m`;

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('re-emp-nombre', emp.nombre);
  setT('re-emp-cargo', emp.cargo + ' · ' + emp.turno);
  setT('re-total-turnos', turnosEmp.length);
  setT('re-total-recaudado', '$' + totalRecaudadoTurnos.toFixed(2));
  setT('re-total-checkins', totalCheckinsContados);
  setT('re-total-ventas-bar', '$' + totalVentasBarMonto.toFixed(2));

  setT('re-dias-asistencia', String(statsAsis.diasTrabajados));
  setT('re-horas-reales', `${tiempoTextoTotal} (${statsAsis.totalHoras.toFixed(2)} h)`);
  setT('re-tarifa-hora-lbl', `$${statsAsis.tarifaHora.toFixed(2)}/h`);
  setT('re-sueldo-calculado', `$${statsAsis.totalSueldo.toFixed(2)}`);
  setT('re-total-anticipos', `-$${Number(statsAsis.totalAnticipos || 0).toFixed(2)}`);
  const antLen = Array.isArray(statsAsis.anticiposLista) ? statsAsis.anticiposLista.length : 0;
  setT('re-anticipos-count', `${antLen} anticipo(s) registrado(s)`);
  setT('re-sueldo-neto', `$${Number(statsAsis.sueldoNeto || 0).toFixed(2)}`);

  const difEl = document.getElementById('re-diferencia-caja');
  if (difEl) {
    difEl.innerText = (totalDiferenciasCaja >= 0 ? '+$' : '-$') + Math.abs(totalDiferenciasCaja).toFixed(2);
    difEl.className = 'font-mono font-bold text-sm ' + (Math.abs(totalDiferenciasCaja) < 0.01 ? 'text-slate-200' : (totalDiferenciasCaja > 0 ? 'text-emerald-400' : 'text-red-400'));
  }

  // Tabla de Asistencia Real (1er PIN -> Salida) y Sueldo Diario
  const tbodyAsis = document.getElementById('tbody-asistencia-empleado');
  if (tbodyAsis) {
    if (statsAsis.filas.length === 0) {
      tbodyAsis.innerHTML = '<tr><td colspan="7" class="text-center py-5 text-slate-400 text-xs">Sin registros de asistencia (PIN de ingreso / salida) para este período.</td></tr>';
    } else {
      tbodyAsis.innerHTML = statsAsis.filas.map(f => {
        const ingTxt = f.horaIngreso ? formatHora(new Date(f.horaIngreso)) : '—';
        const salTxt = f.horaSalida ? formatHora(new Date(f.horaSalida)) : '<span class="text-amber-300 font-semibold">En turno (Pendiente)</span>';
        const durTxt = f.horaSalida
          ? (typeof formatearDuracionHorasMinutos === 'function' ? formatearDuracionHorasMinutos(f.minutosTrabajados) : `${f.horasTrabajadas.toFixed(2)} h`)
          : '—';
        return `
          <tr class="border-b border-slate-700/60 hover:bg-slate-800/40 text-xs text-slate-200">
            <td class="py-2 px-3 font-mono font-bold text-white">${f.fecha}</td>
            <td class="py-2 px-3 font-mono text-emerald-300 font-semibold">${ingTxt}</td>
            <td class="py-2 px-3 font-mono text-sky-300 font-semibold">${salTxt}</td>
            <td class="py-2 px-3 font-mono text-slate-200">${durTxt}</td>
            <td class="py-2 px-3 text-right font-mono font-bold text-sky-300">${f.horaSalida ? f.horasTrabajadas.toFixed(2) + ' h' : '—'}</td>
            <td class="py-2 px-3 text-right font-mono text-slate-300">$${Number(f.tarifaHora || 0).toFixed(2)}</td>
            <td class="py-2 px-3 text-right font-mono font-bold text-emerald-400">${f.horaSalida ? '$' + Number(f.sueldoCalculado || 0).toFixed(2) : '—'}</td>
          </tr>
        `;
      }).join('');
    }
  }

  // Tabla Consolidada Global de Nómina
  const tbodyGlobal = document.getElementById('tbody-nomina-resumen-global');
  if (tbodyGlobal) {
    tbodyGlobal.innerHTML = empleados.map(eItem => {
      const st = calcularEstadisticasAsistenciaEmpleado(eItem, periodo);
      const tTxt = typeof formatearDuracionHorasMinutos === 'function' ? formatearDuracionHorasMinutos(st.totalMinutos) : `${st.totalHoras.toFixed(2)} h`;
      const regCnt = contarHuespedesRegistradosPorEmpleado(eItem);
      return `
        <tr class="border-b border-slate-700/60 hover:bg-slate-800/40 text-xs text-slate-200 ${eItem.id === emp.id ? 'bg-purple-950/30' : ''}">
          <td class="py-2 px-3">
            <strong class="text-white font-bold">${eItem.nombre}</strong>
            <span class="block text-[10px] text-slate-400">${eItem.cargo} · PIN ${eItem.pin}</span>
          </td>
          <td class="py-2 px-3 text-center font-mono text-white">${st.diasTrabajados}</td>
          <td class="py-2 px-3 text-right font-mono text-sky-300 font-semibold">${tTxt} <span class="text-slate-400 text-[10px]">(${st.totalHoras.toFixed(2)}h)</span></td>
          <td class="py-2 px-3 text-right font-mono text-slate-300">$${st.tarifaHora.toFixed(2)}/h</td>
          <td class="py-2 px-3 text-right font-mono text-slate-200">$${st.totalSueldo.toFixed(2)}</td>
          <td class="py-2 px-3 text-right font-mono font-semibold text-rose-400">${st.totalAnticipos > 0 ? '-$' + st.totalAnticipos.toFixed(2) : '$0.00'}</td>
          <td class="py-2 px-3 text-right font-mono font-bold text-emerald-400">$${Number(st.sueldoNeto ?? st.totalSueldo).toFixed(2)}</td>
          <td class="py-2 px-3 text-right font-mono text-purple-300 font-bold">${regCnt}</td>
        </tr>
      `;
    }).join('');
  }

  const tbody = document.getElementById('tbody-resumen-turnos-empleado');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (turnosEmp.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-slate-400 text-xs">Este empleado aún no tiene turnos cerrados en el historial.</td></tr>';
    return;
  }

  turnosEmp.forEach(t => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-700/60 hover:bg-slate-800/40 text-xs text-slate-200';

    const difNum = (t.cajaHospedaje?.diferencia || 0) + (t.cajaBar?.diferencia || 0) || Number(t.diferencia || 0);
    const difTxt = Math.abs(difNum) < 0.01 
      ? '<span class="text-emerald-400 font-mono font-bold">Cuadrado ($0.00)</span>' 
      : (difNum > 0 ? `<span class="text-blue-300 font-mono font-bold">Sobrante +$${difNum.toFixed(2)}</span>` : `<span class="text-red-400 font-mono font-bold">Faltante -$${Math.abs(difNum).toFixed(2)}</span>`);

    const horaIniStr = t.horaInicio ? formatHora(new Date(t.horaInicio)) : '—';
    const horaFinStr = t.horaFin ? formatHora(new Date(t.horaFin)) : 'Cierre';
    const fechaTurnoStr = t.horaInicio ? t.horaInicio.slice(0, 10) : (t.fechaApertura || t.fecha || '—');

    tr.innerHTML = `
      <td class="py-2.5 px-3 font-mono font-bold text-white">${fechaTurnoStr}</td>
      <td class="py-2.5 px-3 text-slate-300">${t.turno}</td>
      <td class="py-2.5 px-3 font-mono text-slate-400">${horaIniStr} – ${horaFinStr}</td>
      <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">$${Number(t.totalPagado || 0).toFixed(2)}</td>
      <td class="py-2.5 px-3 text-right font-mono text-slate-300">$${Number(t.totalEfectivo || t.conteoEfectivoFinal || 0).toFixed(2)}</td>
      <td class="py-2.5 px-3 text-center">${difTxt}</td>
    `;
    tbody.appendChild(tr);
  });
}
