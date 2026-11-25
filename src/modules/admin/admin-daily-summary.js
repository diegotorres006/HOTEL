/* ==========================================================================
   HOTEL NORTE — RESUMEN DIARIO E HISTORIAL GERENCIAL (ADMINISTRADORA)
   Archivo: src/modules/admin/admin-daily-summary.js
   Muestra por día: recaudado total, Hotel vs Bar, Caja Física Única ($250 base),
   habitaciones rentadas, huéspedes alojados, ventas Bar, gastos, retiros e historial.
   ========================================================================== */

function _escAdmDia(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function renderAdminResumenDiario(fechaOverride = null) {
  if (typeof calcularResumenDiarioHotel !== 'function') return null;
  const fecha = String(fechaOverride || (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY) || FECHA_HOY).slice(0, 10);
  const res = calcularResumenDiarioHotel(fecha);
  const esHoy = fecha === FECHA_HOY;
  const fechaLegible = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fecha) : fecha;
  const fechaCorta = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fecha) : fecha;

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const fmtSigned = (n) => (n < 0 ? '-$' + Math.abs(n).toFixed(2) : '+$' + n.toFixed(2));

  setT('adm-subtitulo-fecha', `Registro Diario · ${fechaLegible} · Caja Física Única (Base $${res.fondoTotal.toFixed(2)})`);
  setT('admdia-badge-fecha', esHoy ? `HOY · ${fechaCorta}` : fechaCorta);

  // KPI 1: Recaudado del Día
  setT('admdia-recaudado-total', '$' + res.recaudadoTotalDia.toFixed(2));
  setT('admdia-recaudado-hotel', '$' + res.hospedajeCobradoTotal.toFixed(2));
  setT('admdia-recaudado-bar', '$' + res.barCobradoTotal.toFixed(2));
  setT('admdia-desglose-medios', `Efectivo: $${res.recaudadoEfectivoBrutoDia.toFixed(2)} · Digital: $${res.recaudadoDigitalTotalDia.toFixed(2)}`);

  // KPI 2: Caja Física Única ($250 base)
  setT('admdia-caja-base', '$' + res.fondoTotal.toFixed(0));
  setT('admdia-caja-fisica', '$' + res.cajaFisicaTotal.toFixed(2));
  setT('admdia-caja-hotel', fmtSigned(res.netoEfectivoHotelDia));
  setT('admdia-caja-bar', fmtSigned(res.netoEfectivoBarDia));
  setT('admdia-retiros-info', `Retirado: $${res.retirosTotalDia.toFixed(2)} · Disp. retiro: $${res.disponibleRetiroTotal.toFixed(2)}`);
  const btnRetRap = document.getElementById('admdia-btn-retirar-rapido');
  if (btnRetRap) btnRetRap.classList.toggle('hidden', !esHoy);

  // KPI 3: Habitaciones y Huéspedes
  setT('admdia-habs-rentadas', String(res.habitacionesRentadasUnicas));
  setT('admdia-total-huespedes', String(res.totalHuespedes));
  setT('admdia-desglose-huespedes', `${res.totalAdultos}A + ${res.totalNinos}N`);
  setT('admdia-estancias-extra', `${res.totalEstanciasDia} estancia(s) · ${res.habitacionesReservadasDia} reserva(s)`);

  // KPI 4: Por Cobrar y Egresos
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
      tbodyHabs.innerHTML = res.habitacionesListado.map(item => {
        const badgeEst = item.estado === 'reservada'
          ? '<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-purple-950 text-purple-200 border border-purple-600/70">Reserva</span>'
          : (item.estado === 'momento_salida' || item.estado === 'finalizada'
              ? `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-teal-950 text-teal-200 border border-teal-600/70">${item.esMomento ? 'Momento · Sal' : 'Finalizada'} (${_escAdmDia(item.horaSalida)})</span>`
              : (item.esMomento
                  ? `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-teal-900 text-teal-100 border border-teal-500/70">Momento (${_escAdmDia(item.horaSalida)})</span>`
                  : `<span class="px-2 py-0.5 rounded text-[9.5px] font-bold uppercase bg-blue-900 text-blue-100 border border-blue-500/70">Ocupada (${item.noches}n)</span>`));
        const grpTag = item.esRegistroGrupal
          ? ' <span class="ml-1 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-indigo-950 text-indigo-200 border border-indigo-500/70">Grupo</span>'
          : '';
        const contTag = item.esContinuacion
          ? ' <span class="text-[9.5px] text-slate-400">(Cont. estancia)</span>'
          : '';
        const idxArg = item.idxEstanciaPasada !== undefined ? item.idxEstanciaPasada : 'null';
        return `
          <tr onclick="abrirHabitacionDesdeResumenAdmin(${item.habId}, ${idxArg})" class="border-b border-slate-800/80 hover:bg-slate-800/70 transition cursor-pointer">
            <td class="py-2.5 px-3 font-mono font-bold text-white whitespace-nowrap">#${_escAdmDia(item.numero)} <span class="text-[10px] text-slate-400 font-normal">${_escAdmDia(item.pisoCorto)}</span></td>
            <td class="py-2.5 px-3">
              <div class="font-bold text-white">${_escAdmDia(item.huesped)}${grpTag}</div>
              <div class="text-[10px] text-slate-400 font-mono">${_escAdmDia(item.tipo)} · ID: ${_escAdmDia(item.cedula)}${contTag}</div>
            </td>
            <td class="py-2.5 px-3 text-center font-mono font-bold text-sky-300">${item.personas} <span class="text-[10px] text-slate-400 font-normal">(${item.adultos}A${item.ninos > 0 ? '+' + item.ninos + 'N' : ''})</span></td>
            <td class="py-2.5 px-3 text-center">${badgeEst}</td>
            <td class="py-2.5 px-3 text-right font-mono text-slate-200">$${Number(item.totalEstadia || 0).toFixed(2)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">$${Number(item.pagadoHospedaje || 0).toFixed(2)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-bold ${item.debito > 0.05 ? 'text-amber-400' : 'text-slate-500'}">${item.debito > 0.05 ? '$' + Number(item.debito).toFixed(2) : '—'}</td>
            <td class="py-2.5 px-3 text-slate-300 text-[11px]">${_escAdmDia(item.registradoPor)}</td>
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
    movsCaja.push({
      tipo: 'RETIRO ADMIN',
      color: 'text-emerald-300 bg-emerald-950 border-emerald-700',
      titulo: `Retiro de caja (${det.join(' · ') || 'Total'})${r.nota ? ' — ' + r.nota : ''}`,
      sub: `${r.hora || '—'} · ${r.operador || 'Administradora'}`,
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
