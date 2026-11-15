/* ==========================================================================
   HOTEL NORTE — COMPONENTE DE PLANILLA DIARIA DE REGISTRO OFICIAL
   Archivo: src/components/RoomTableView.js
   Visualización Contable Optimizada para Pantallas 2K/32" sin Scroll Horizontal
   ========================================================================== */

function renderTablaHojaRegistro() {
  const tbody = document.getElementById('tbody-hoja-registro');
  if (!tbody) return;
  tbody.innerHTML = '';

  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const esHoy = fechaSeleccionada === FECHA_HOY;
  const post12 = esPost12PM();

  habs.forEach(hab => {
    if (filtroPisoActivo !== 'todos' && hab.pisoId !== filtroPisoActivo) return;
    if (filtroTipoActivo !== 'todos' && hab.categoriaFiltro !== filtroTipoActivo) return;

    const descCamas = hab.descripcionCamas || `${hab.camas} ${hab.camas === 1 ? 'cama' : 'camas'} (${hab.capacidad} pers)`;
    const banoTablaBadge = hab.conBano === false
      ? '<span class="ml-1 text-[9.5px] font-bold text-amber-700 bg-amber-100 border border-amber-300 px-1 rounded">Sin baño</span>'
      : '<span class="ml-1 text-[9.5px] font-medium text-emerald-700">Con baño</span>';
    const descripcionHtml = `<div class="font-semibold text-slate-800">${hab.tipo} ${banoTablaBadge}</div><div class="text-[10.5px] text-slate-500 font-mono tracking-tight">${descCamas}</div>`;

    // 1. RENDERIZAR ESTANCIAS PREVIAS COMPLETADAS HOY EN ESTA HABITACIÓN
    if (Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0) {
      hab.estanciasPasadas.forEach((est, idx) => {
        if (filtroActivo === 'libres') return;
        if (filtroActivo === 'reservadas') return;
        if (filtroActivo === 'pendientes') return;
        if (filtroActivo === 'debito' && !(Number(est.debito || 0) > 0.05)) return;

        const trPast = document.createElement('tr');
        trPast.className = 'cursor-pointer hover:bg-slate-100 transition border-b border-slate-200 bg-slate-50/80';
        if (Number(est.debito || 0) > 0.05) trPast.classList.add('row-debito');

        const pagadoVal = Number(est.pagado || 0);
        const debitoVal = Number(est.debito || 0);

        trPast.innerHTML = [
          '<td class="text-center font-bold font-mono text-slate-900 bg-purple-50/70 border-r border-purple-200 whitespace-nowrap">#' + hab.numero + '<br><span class="text-[9px] font-bold text-purple-700 bg-purple-100 border border-purple-300 px-1 py-0.2 rounded">' + (idx + 1) + 'ª Estancia</span></td>',
          '<td class="text-left">' + descripcionHtml + '</td>',
          '<td class="text-center font-mono text-slate-800 font-semibold">' + (est.horaEntrada || '—') + '</td>',
          '<td class="text-center font-mono text-slate-700">' + (est.controlesEntrada ?? '—') + '</td>',
          '<td class="text-center font-mono text-slate-700">' + (est.toallasEntrada ?? '—') + '</td>',
          '<td class="text-center font-mono font-semibold text-slate-800">' + (est.numHuespedes || 1) + '</td>',
          '<td><strong class="text-slate-900 font-bold">' + est.huesped + '</strong> <span class="text-[10px] text-slate-500 font-semibold">(Salida: ' + (est.horaSalida || '—') + ')</span></td>',
          '<td class="font-mono text-slate-700">' + (est.cedula || '—') + '</td>',
          '<td class="text-slate-700">' + (est.procedencia || '—') + '</td>',
          '<td class="font-mono text-slate-700">' + (est.telefono || '—') + '</td>',
          '<td class="text-center font-mono text-slate-700">' + (est.horaPago || '—') + '</td>',
          '<td class="text-right font-mono font-semibold text-emerald-600">$' + pagadoVal.toFixed(2) + '</td>',
          '<td class="text-right font-mono font-semibold ' + ((debitoVal > 0) ? 'text-amber-600 font-bold' : 'text-slate-400') + '">' + (debitoVal > 0 ? ('$' + debitoVal.toFixed(2)) : '—') + '</td>',
          '<td class="text-center font-mono font-semibold text-red-600">' + (est.horaSalida || '—') + '</td>',
          '<td class="text-center font-mono text-slate-700">' + (est.controlesSalida ?? '—') + '</td>',
          '<td class="text-center font-mono text-slate-700">' + (est.toallasSalida ?? '—') + '</td>',
          '<td class="text-center text-[11px] text-slate-700 font-medium">' + (est.registradoPor || '—') + '</td>',
          '<td class="text-slate-700 text-xs font-medium">' + (est.observaciones ? est.observaciones : 'Estancia de paso finalizada hoy') + '</td>'
        ].join('');

        trPast.onclick = () => verDetalleEstanciaPasada(hab.id, idx);
        tbody.appendChild(trPast);
      });
    }

    // 2. RENDERIZAR ESTANCIA ACTIVA O ESTADO ACTUAL
    const pendiente12 = esHoy && hab.estado === 'ocupada' && hab.venceHoy && post12;
    if (filtroActivo === 'libres' && hab.estado !== 'libre' && hab.estado !== 'sucia') return;
    if (filtroActivo === 'ocupadas' && hab.estado !== 'ocupada') return;
    if (filtroActivo === 'reservadas' && hab.estado !== 'reservada') return;
    if (filtroActivo === 'debito' && !(Number(hab.debito || 0) > 0.05)) return;
    if (filtroActivo === 'pendientes' && !pendiente12) return;

    const tr = document.createElement('tr');
    tr.className = 'cursor-pointer hover:bg-slate-100 transition border-b border-slate-200';
    const tieneHuesped = !!hab.huesped;
    const esOcupada = hab.estado === 'ocupada';
    const esReserva = hab.estado === 'reservada';
    const tieneDebito = Number(hab.debito || 0) > 0.05;

    if (esOcupada) tr.classList.add('row-ocupada');
    else if (esReserva) tr.classList.add('row-reservada');
    if (tieneDebito) tr.classList.add('row-debito');

    const horaEntrada = hab.horaEntrada || hab.horaRegistro || '—';
    const contEntrada = tieneHuesped ? (hab.controles ?? '—') : '—';
    const toallasHoy = typeof obtenerToallasDia === 'function' ? obtenerToallasDia(hab, fechaSeleccionada) : Number(hab.toallas ?? 0);
    const esEditableToa = tieneHuesped && esOcupada && fechaSeleccionada >= FECHA_HOY;
    const toaEntrada = esEditableToa
      ? `<input type="number" min="0" max="20" value="${toallasHoy}" onclick="event.stopPropagation()" onchange="actualizarToallasDia(${hab.id}, '${fechaSeleccionada}', this.value)" class="towel-stepper-input" title="Toallas entregadas hoy (${formatearFechaCortaDMY(fechaSeleccionada)})">`
      : (tieneHuesped ? toallasHoy : '—');
    const adVal = Number(hab.adultos ?? hab.numHuespedes ?? hab.capacidad ?? 1);
    const niVal = Number(hab.ninos ?? 0);
    const numHues = tieneHuesped
      ? `${adVal + niVal}<br><span class="text-[9px] text-slate-400 font-normal">${adVal}A${niVal > 0 ? '+' + niVal + 'N' : ''}</span>`
      : '—';
    const fSalRaw = hab.fechaSalida || (typeof sumarDiasISO === 'function' ? sumarDiasISO(hab.fechaIngreso || fechaSeleccionada, hab.noches || 1) : '');
    const fSalTxt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fSalRaw) : fSalRaw;
    const detPersTabla = hab.detallePersonas || `${adVal} ${adVal === 1 ? 'adulto' : 'adultos'}${niVal > 0 ? ' y ' + niVal + (niVal === 1 ? ' niño' : ' niños') : ''}`;
    const nombre = hab.huesped
      ? `<div>${hab.huesped.nombre}</div><div class="text-[10px] font-semibold text-blue-700">${detPersTabla}</div><div class="text-[9.5px] font-normal font-mono text-sky-300">Hasta: ${fSalTxt} (${hab.noches || 1}n)</div>`
      : (esReserva ? (hab.origenBooking ? 'Reserva Booking' : 'Reserva Interna') : 'Disponible');
    const cedula = hab.huesped ? hab.huesped.cedula : '—';
    const procedencia = hab.huesped ? (hab.huesped.procedencia || '—') : '—';
    const telefono = hab.huesped ? (hab.huesped.telefono || '—') : '—';
    const horaPago = hab.horaPago || hab.horaRegistro || '—';
    const pagadoVal = tieneHuesped ? Number(hab.pagado || 0) : null;
    const debitoVal = tieneHuesped ? Number(hab.debito || 0) : null;
    const pagado = pagadoVal !== null ? ('$' + pagadoVal.toFixed(2)) : '—';
    const debito = debitoVal !== null ? ('$' + debitoVal.toFixed(2)) : '—';
    const horaSalida = hab.horaSalida || '—';
    const contSalida = hab.controlesSalida ?? '—';
    const toaSalida = hab.toallasSalida ?? '—';
    const turno = hab.registradoPor
      ? (hab.modificadoPor && hab.modificadoPor !== hab.registradoPor
          ? `${hab.registradoPor}<br><span class="text-[9.5px] text-amber-700 font-semibold">Mod: ${hab.modificadoPor}</span>`
          : hab.registradoPor)
      : '—';

    const cantEstPrev = (hab.estanciasPasadas || []).length;
    const partesObs = [];
    if (esOcupada || (esReserva && hab.noAseo)) {
      partesObs.push(hab.noAseo ? 'NO ASEO (No limpiar)' : 'Sí Aseo');
    }
    if (hab.huesped && hab.huesped.obs && hab.huesped.obs.trim()) partesObs.push(hab.huesped.obs.trim());
    if (hab.vieneConCarro && hab.placa) partesObs.push(`Vehículo: ${hab.placa}`);
    if (esOcupada && hab.noLlegoADormir) {
      const revMapObs = {
        pendiente_revisar: 'Pendiente revisar',
        revisada_sin_cosas: 'Revisada · Sin cosas',
        revisada_con_cosas: 'Revisada · Con cosas'
      };
      partesObs.push(`NO LLEGÓ A DORMIR (${revMapObs[hab.estadoRevisionAusencia] || 'Pendiente revisar'})`);
    }
    if (Number(hab.totalReembolsado || 0) > 0) {
      partesObs.push(`Reembolsos: -$${Number(hab.totalReembolsado).toFixed(2)}`);
    }
    const prestListObs = Array.isArray(hab.cargosPrestamo) && hab.cargosPrestamo.length > 0 ? hab.cargosPrestamo : [];
    if (prestListObs.length > 0) { partesObs.push(`Préstamos/Pedidos: $${prestListObs.reduce((a, p) => a + Number(p.monto || 0), 0).toFixed(2)}`); }
    if (Array.isArray(hab.cargosLavanderia) && hab.cargosLavanderia.length > 0) {
      const sumLav = hab.cargosLavanderia.reduce((a, l) => a + Number(l.total || 0), 0);
      partesObs.push(`Lavandería: ${sumLav.toFixed(2)}`);
    }
    const obsHuesped = partesObs.length > 0
      ? partesObs.join(' · ')
      : (esReserva
          ? (hab.origenBooking ? 'Reserva programada vía Booking.com' : 'Reserva interna programada')
          : (cantEstPrev > 0 ? `Habitación libre tras ${cantEstPrev} estancia(s) hoy (Última salida: ${hab.estanciasPasadas[cantEstPrev - 1].horaSalida})` : '—'));

    const badgeAseoHab = (esOcupada && hab.noAseo)
      ? '<br><span class="text-[9px] font-extrabold text-rose-700 bg-rose-100 border border-rose-300 px-1 py-0.2 rounded uppercase">NO ASEO</span>'
      : '';
    const badgeHab = (cantEstPrev > 0
      ? (hab.estado === 'ocupada'
          ? '<br><span class="text-[9px] font-bold text-blue-700 bg-blue-100 border border-blue-300 px-1 py-0.2 rounded">' + (cantEstPrev + 1) + 'ª Estancia (Activa)</span>'
          : '<br><span class="text-[9px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-1 py-0.2 rounded">Disponible</span>')
      : '<br><span class="text-[9px] font-medium text-slate-500">' + hab.pisoCorto + ' · ' + hab.capacidad + 'p</span>') + badgeAseoHab;

    tr.innerHTML = [
      '<td class="text-center font-bold font-mono text-slate-900 bg-slate-100 whitespace-nowrap">#' + hab.numero + badgeHab + ((esOcupada && hab.noLlegoADormir) ? '<br><span class="text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1 py-0.2 rounded uppercase">No durmió</span>' : '') + (Number(hab.totalReembolsado || 0) > 0 ? '<br><span class="text-[9px] font-bold text-rose-800 bg-rose-100 border border-rose-300 px-1 py-0.2 rounded">Reemb -$' + Number(hab.totalReembolsado).toFixed(0) + '</span>' : '') + '</td>',
      '<td class="text-left">' + descripcionHtml + '</td>',
      '<td class="text-center font-mono text-slate-800 font-semibold">' + horaEntrada + '</td>',
      '<td class="text-center font-mono text-slate-700">' + contEntrada + '</td>',
      '<td class="text-center font-mono text-slate-700">' + toaEntrada + '</td>',
      '<td class="text-center font-mono font-semibold text-slate-800">' + numHues + '</td>',
      '<td class="' + (tieneHuesped ? 'font-bold text-slate-900' : 'text-slate-400') + '">' + nombre + '</td>',
      '<td class="font-mono text-slate-700">' + cedula + '</td>',
      '<td class="text-slate-700">' + procedencia + '</td>',
      '<td class="font-mono text-slate-700">' + telefono + '</td>',
      '<td class="text-center font-mono text-slate-700">' + horaPago + '</td>',
      '<td class="text-right font-mono font-semibold text-emerald-600">' + pagado + '</td>',
      '<td class="text-right font-mono font-semibold ' + ((debitoVal > 0) ? 'text-amber-600 font-bold' : 'text-slate-400') + '">' + debito + '</td>',
      '<td class="text-center font-mono font-semibold text-red-600">' + horaSalida + '</td>',
      '<td class="text-center font-mono text-slate-700">' + contSalida + '</td>',
      '<td class="text-center font-mono text-slate-700">' + toaSalida + '</td>',
      '<td class="text-center text-[11px] text-slate-700 font-medium">' + turno + '</td>',
      '<td class="text-slate-700 text-xs font-medium">' + obsHuesped + '</td>'
    ].join('');

    tr.onclick = () => clickCuadrado(hab.id);
    tbody.appendChild(tr);
  });
}

function verDetalleEstanciaPasada(habId, indexEstancia) {
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const hab = habs.find(h => h.id === habId);
  if (!hab || !hab.estanciasPasadas || !hab.estanciasPasadas[indexEstancia]) return;
  const est = hab.estanciasPasadas[indexEstancia];

  UIModal.aviso({
    titulo: `Habitación #${hab.numero} — ${indexEstancia + 1}ª Estancia Completada Hoy`,
    subtitulo: `${est.huesped} · Salida: ${est.horaSalida}`,
    mensaje: `Esta estancia fue registrada formalmente a las ${est.horaEntrada} por ${est.registradoPor} y el huésped realizó su Check-out a las ${est.horaSalida}. La habitación quedó posteriormente libre para nuevos ingresos.`,
    tipo: 'info',
    detalles: [
      { etiqueta: 'Huésped Titular', valor: est.huesped },
      { etiqueta: 'Identificación (Cédula)', valor: est.cedula || '—' },
      { etiqueta: 'Procedencia / Teléfono', valor: `${est.procedencia || '—'} · ${est.telefono || '—'}` },
      { etiqueta: 'Monto Recaudado', valor: '$' + Number(est.pagado || 0).toFixed(2) + ` (${est.metodoPago || 'Efectivo'})` },
      { etiqueta: 'Saldo Pendiente al Salir', valor: '$' + Number(est.debito || 0).toFixed(2) },
      { etiqueta: 'Dotación Devuelta', valor: `${est.controlesSalida ?? est.controlesEntrada} controles · ${est.toallasSalida ?? est.toallasEntrada} toallas` },
      { etiqueta: 'Horario de Estancia', valor: `${est.horaEntrada} hasta ${est.horaSalida}` },
      { etiqueta: 'Registrado por', valor: est.registradoPor || 'Sin Operador' },
      ...(est.modificadoPor ? [{ etiqueta: 'Último cambio por', valor: est.modificadoPor }] : []),
      ...(Array.isArray(est.cargosPrestamo) && est.cargosPrestamo.length > 0 ? [{ etiqueta: 'Préstamos / Pedidos', valor: '$' + est.cargosPrestamo.reduce((a, p) => a + Number(p.monto || 0), 0).toFixed(2) }] : []),
      ...(Number(est.totalReembolsado || 0) > 0 ? [{ etiqueta: 'Reembolsado', valor: '-$' + Number(est.totalReembolsado).toFixed(2) }] : []),
      ...(est.estadoEstancia === 'cambio_habitacion' ? [{ etiqueta: 'Traslado', valor: 'Cambió a Hab #' + (est.habitacionDestino || '-') }] : []),
      ...(est.salidaRegistradaPor ? [{ etiqueta: 'Salida registrada por', valor: est.salidaRegistradaPor }] : [])
    ]
  });
}
