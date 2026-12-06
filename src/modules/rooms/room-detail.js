/* ==========================================================================
   HOTEL NORTE — MODAL DE DETALLE Y GESTIÓN DE HABITACIÓN ACTIVA
   Archivo: src/modules/rooms/room-detail.js
   ========================================================================== */

/**
 * Verifica si una reserva pendiente puede ejecutar su Check-in oficial ("Registrar Ingreso").
 * Regla de negocio: únicamente se permite el mismo día de la reserva (fechaSeleccionada === FECHA_HOY
 * y fechaIngreso <= FECHA_HOY). En fechas futuras (ej. reserva del 27/dic consultada el 25/nov) está bloqueado.
 */
function esDiaPermitidoCheckinReserva(hab, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!hab || hab.estado !== 'reservada') return false;
  const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : (typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : '');
  if (!hoy || String(fechaRef || '') !== String(hoy)) return false;
  const fIng = String(hab.fechaIngreso || '').trim();
  if (fIng && fIng > hoy) return false;
  return true;
}

/**
 * El control "No desea aseo" solo aparece en habitaciones ocupadas cuya estadía es de más de 1 día
 * (noches > 1) o cuyo ingreso fue en un día anterior (fechaIngreso < fechaRef). Nunca en reservas ni momentos.
 */
function esElegibleToggleAseoDetalle(hab, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!hab || !hab.huesped || hab.estado !== 'ocupada' || hab.esMomento) return false;
  const noches = Math.max(1, Number(hab.noches || 1));
  const fIng = String(hab.fechaIngreso || '').trim();
  const fRef = String(fechaRef || '').trim();
  const llegoDiaAnterior = Boolean(fIng && fRef && fIng < fRef);
  return noches > 1 || llegoDiaAnterior;
}

function esAyerEnVentanaHasta1PM(fecha) {
  if (!fecha || typeof FECHA_HOY === 'undefined' || typeof sumarDiasISO !== 'function') return false;
  const ayer = sumarDiasISO(FECHA_HOY, -1);
  if (String(fecha) !== String(ayer)) return false;
  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  return ahora.getHours() < 13;
}

function abrirModalDetalle(hab, contexto) {
  const permiteCheckoutHistorico = Boolean(hab && hab.estado === 'ocupada' && !hab.horaSalida);
  if (contexto === 'pasado' && (esAyerEnVentanaHasta1PM(typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : '') || permiteCheckoutHistorico)) {
    contexto = 'hoy';
  }
  const esReservaDet = contexto === 'reserva' || hab.estado === 'reservada';
  const pendiente = typeof esPendienteVerificacionMediodia === 'function'
    ? esPendienteVerificacionMediodia(hab, fechaSeleccionada)
    : false;

  document.getElementById('det-hab-num').innerText = '#' + hab.numero;
  const elTipoDet = document.getElementById('det-hab-tipo');
  if (elTipoDet) {
    elTipoDet.innerText = '';
    elTipoDet.classList.add('hidden');
  }
  const elEstDet = document.getElementById('det-hab-estado');
  if (elEstDet) elEstDet.innerText = esReservaDet ? 'Detalle de Reserva Pendiente' : 'Información del Huésped';
  const elLblTit = document.getElementById('det-lbl-titular');
  if (elLblTit) elLblTit.innerText = esReservaDet ? 'Titular de Reserva:' : 'Titular Alojado:';
  document.getElementById('det-huesped-nombre').innerText = hab.huesped?.nombre || '—';
  document.getElementById('det-huesped-ci').innerText = hab.huesped?.cedula || '—';
  const elDetProc = document.getElementById('det-huesped-proc');
  if (elDetProc) {
    // Mostrar únicamente la procedencia actual; el historial de procedencias previas es estrictamente interno de la BD
    const procDetActual = String(hab.huesped?.procedencia || '').trim();
    elDetProc.innerText = procDetActual || '—';
    elDetProc.title = procDetActual || '';
  }
  document.getElementById('det-huesped-tel').innerText = hab.huesped?.telefono || '—';

  const adCount = Number(hab.adultos ?? hab.numHuespedes ?? 1);
  const niCount = Number(hab.ninos ?? 0);
  const detLegible = hab.detallePersonas || (typeof formatearDetallePersonas === 'function'
    ? formatearDetallePersonas(adCount, niCount)
    : `${adCount} ${adCount === 1 ? 'adulto' : 'adultos'}${niCount > 0 ? ' y ' + niCount + (niCount === 1 ? ' niño' : ' niños') : ''}`);
  const persTxt = `${detLegible} (${adCount + niCount} total)`;
  const elPers = document.getElementById('det-personas-desc');
  if (elPers) elPers.innerText = hab.huesped ? persTxt : '—';

  const wrapVeh = document.getElementById('det-vehiculo-wrap');
  const elVeh = document.getElementById('det-vehiculo-placa');
  const tieneVehiculo = Boolean(hab.vieneConCarro);
  if (wrapVeh) wrapVeh.classList.toggle('hidden', !tieneVehiculo);
  if (elVeh) {
    elVeh.innerText = tieneVehiculo
      ? (hab.placa ? `Con carro · Placa: ${hab.placa}` : 'Con carro')
      : '';
  }

  const obsVal = (hab.huesped?.obs || hab.observacionesHuesped || '').trim();
  const wrapObs = document.getElementById('det-observaciones-wrap');
  const elObs = document.getElementById('det-observaciones');
  if (wrapObs) wrapObs.classList.toggle('hidden', !obsVal);
  if (elObs) elObs.innerText = obsVal;

  const elRegPor = document.getElementById('det-registrado-por');
  if (elRegPor) elRegPor.innerText = hab.registradoPor || 'No especificado';
  const elHoraReg = document.getElementById('det-hora-registro');
  if (elHoraReg) elHoraReg.innerText = hab.horaEntrada || hab.horaRegistro || '—';

  const wrapMod = document.getElementById('det-modificado-por-wrap');
  const lblMod = document.getElementById('det-modificado-por');
  if (wrapMod && lblMod) {
    if (hab.modificadoPor) {
      wrapMod.classList.remove('hidden');
      lblMod.innerText = `${hab.modificadoPor}${hab.horaModificacion ? ' (' + hab.horaModificacion + ')' : ''}`;
    } else {
      wrapMod.classList.add('hidden');
      lblMod.innerText = '';
    }
  }

  const wrapHist = document.getElementById('det-historial-cambios-wrap');
  const listaHist = document.getElementById('det-historial-cambios-lista');
  if (wrapHist && listaHist) {
    const cambios = Array.isArray(hab.historialCambios) ? hab.historialCambios : [];
    if (cambios.length > 0) {
      wrapHist.classList.remove('hidden');
      listaHist.innerHTML = cambios.slice().reverse().map(c => `
        <div class="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-1">
          <span class="truncate"><strong class="text-slate-800">${c.empleado || 'Operador'}</strong> · <span class="text-sky-700 font-semibold">${c.tipo}</span>: ${c.detalle || ''}</span>
          <span class="font-mono text-[10px] text-slate-400 shrink-0">${c.hora || ''}</span>
        </div>
      `).join('');
    } else {
      wrapHist.classList.add('hidden');
      listaHist.innerHTML = '';
    }
  }

  const nNoches = Number(hab.noches || 1);
  const fechaSal = hab.fechaSalida || (typeof sumarDiasISO === 'function' ? sumarDiasISO(hab.fechaIngreso || fechaSeleccionada, nNoches) : nextDay(fechaSeleccionada));
  const elFechaSal = document.getElementById('det-fecha-salida');
  if (elFechaSal) {
    const salFmt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fechaSal) : fechaSal;
    const pctMad = Number(hab.porcentajeRecargoMadrugada || 0);
    const recMad = Number(hab.recargoMadrugada || 0);
    if (hab.esMomento) {
      elFechaSal.innerText = `Hoy · Momento (Retirada: ${hab.horaRetiroPrevista || '—'})`;
    } else if (hab.salidaMediodiaMismoDia && fechaSal === (hab.fechaIngreso || fechaSeleccionada)) {
      elFechaSal.innerText = `Hoy · 12:00 PM (Ingreso de madrugada)`;
    } else if (pctMad > 0) {
      const etqMad = pctMad === 50 ? '+50% madrugada' : '+25% anticipado';
      elFechaSal.innerText = `${salFmt} · 12:00 PM (${nNoches} ${nNoches === 1 ? 'noche' : 'noches'} · ${etqMad}: +$${recMad.toFixed(2)})`;
    } else {
      elFechaSal.innerText = `${salFmt} (${nNoches} ${nNoches === 1 ? 'noche' : 'noches'})`;
    }
  }

  const wrapHoraReg = document.getElementById('det-hora-registro-wrap');
  if (wrapHoraReg) wrapHoraReg.classList.toggle('hidden', esReservaDet);
  const wrapHoraSal = document.getElementById('det-hora-salida-wrap');
  if (wrapHoraSal) wrapHoraSal.classList.toggle('hidden', esReservaDet);
  const elDetSalida = document.getElementById('det-hora-salida');
  if (elDetSalida) elDetSalida.innerText = esReservaDet ? '' : (hab.horaSalida || 'Alojado actualmente');

  const toallasHoy = typeof obtenerToallasDia === 'function' ? obtenerToallasDia(hab, fechaSeleccionada) : Number(hab.toallas || 0);
  const esHabitacionMensual = String(hab.numero || '').replace(/^0+/, '') === '70';
  const esFechaHoy = fechaSeleccionada === FECHA_HOY;
  const permiteCheckout = esFechaHoy || permiteCheckoutHistorico;
  document.getElementById('det-pagado').innerText = '$' + (hab.pagado || 0).toFixed(2);
  document.getElementById('det-debito').innerText = '$' + (hab.debito || 0).toFixed(2);
  document.getElementById('det-dotacion').innerText = hab.estado === 'reservada' ? 'Pendiente entrega' : ((hab.controles || 0) + ' ctrl · ' + toallasHoy + ' toa');

  const wrapAseo = document.getElementById('det-aseo-wrap');
  const mostrarAseo = !esHabitacionMensual && esFechaHoy && esElegibleToggleAseoDetalle(hab, fechaSeleccionada);
  if (wrapAseo) {
    wrapAseo.classList.toggle('hidden', !mostrarAseo);
    if (mostrarAseo) {
      const chkAseo = document.getElementById('det-no-aseo-check');
      if (chkAseo) {
        chkAseo.checked = Boolean(hab.noAseo);
        chkAseo.disabled = (contexto === 'pasado');
      }
      actualizarBadgeAseoDetalle(Boolean(hab.noAseo));
    }
  }

  const wrapToa = document.getElementById('det-toallas-dia-wrap');
  const mostrarToallas = !esHabitacionMensual && esFechaHoy && hab.estado === 'ocupada';
  if (wrapToa) {
    wrapToa.classList.toggle('hidden', !mostrarToallas);
    if (mostrarToallas) {
      const lblF = document.getElementById('det-toallas-fecha-lbl');
      if (lblF) lblF.innerText = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fechaSeleccionada) : fechaSeleccionada;
      const inpToa = document.getElementById('det-toallas-hoy-input');
      if (inpToa) inpToa.value = toallasHoy;
      const histEl = document.getElementById('det-toallas-historial');
      if (histEl && typeof formatearHistorialToallas === 'function') {
        histEl.innerText = formatearHistorialToallas(hab.toallasPorDia || { [fechaSeleccionada]: toallasHoy });
      }
    }
  }

  const filaAseoToa = document.getElementById('det-fila-aseo-toallas');
  if (filaAseoToa) {
    filaAseoToa.classList.toggle('hidden', !mostrarAseo && !mostrarToallas);
  }

  const avisoPas = document.getElementById('det-aviso-pasado-bloqueado');
  const avisoRes = document.getElementById('det-aviso-reserva-futura');
  const alerta12 = document.getElementById('det-alerta-12pm');
  [avisoPas, avisoRes, alerta12].forEach(el => el.classList.add('hidden'));

  if (typeof renderSeccionAusenciaDetalle === 'function') renderSeccionAusenciaDetalle(hab, contexto);
  const btnLN = document.getElementById('btn-det-lista-negra');
  const btnExt = document.getElementById('btn-det-extender');
  const btnCO = document.getElementById('btn-det-checkout');
  const btnAb = document.getElementById('btn-det-abonar');
  const btnCan = document.getElementById('btn-det-cancelar-reserva');
  const btnCer = document.getElementById('btn-det-cerrar-pasado');
  const btnCheckin = document.getElementById('btn-det-hacer-checkin');
  const btnCambiarHab = document.getElementById('btn-det-cambiar-hab');
  const btnLav = document.getElementById('btn-det-agregar-lavanderia');
  const btnPrest = document.getElementById('btn-det-agregar-prestamo');
  const btnReemb = document.getElementById('btn-det-reembolso');
  const btnEditar = document.getElementById('btn-det-editar');
  [btnLN, btnExt, btnCO, btnAb, btnCan, btnCer, btnCheckin, btnCambiarHab, btnLav, btnPrest, btnReemb, btnEditar].forEach(el => { if (el) el.classList.add('hidden'); });

  if (contexto === 'pasado') {
    avisoPas.classList.remove('hidden');
    btnCer.classList.remove('hidden');
  } else if (esReservaDet) {
    avisoRes.classList.remove('hidden');
    const puedeCheckinHoy = esDiaPermitidoCheckinReserva(hab, fechaSeleccionada);
    const elResTit = document.getElementById('det-aviso-reserva-titulo');
    const elResTxt = document.getElementById('det-aviso-reserva-texto');
    const fechaProgTxt = typeof formatearFechaLegible === 'function'
      ? formatearFechaLegible(hab.fechaIngreso || fechaSeleccionada)
      : (hab.fechaIngreso || fechaSeleccionada);
    if (elResTit) elResTit.innerText = puedeCheckinHoy ? 'Reserva Pendiente — Llegada Hoy' : 'Reserva Pendiente';
    if (elResTxt) {
      elResTxt.innerText = puedeCheckinHoy
        ? 'Habitación reservada para hoy. Pulse «Registrar Ingreso» cuando llegue el huésped para realizar el check-in oficial.'
        : `Programada para el ${fechaProgTxt}. El registro de ingreso y la facturación se habilitan únicamente el día de llegada.`;
    }

    if (btnCheckin && puedeCheckinHoy) btnCheckin.classList.remove('hidden');
    if (btnCambiarHab && !esHabitacionMensual) btnCambiarHab.classList.remove('hidden');
    if (btnPrest && !esHabitacionMensual) btnPrest.classList.remove('hidden');
    if (btnReemb && Number(hab.pagado || 0) > 0) btnReemb.classList.remove('hidden');

    btnLN.classList.remove('hidden');
    if (btnAb) {
      btnAb.classList.remove('hidden');
      const txtAb = document.getElementById('btn-det-abonar-txt');
      if (txtAb) {
        const debRes = Number(hab.debito || 0);
        txtAb.innerText = debRes > 0.05 ? `Registrar Abono / Cobrar ($${debRes.toFixed(2)})` : 'Registrar Abono';
      }
    }
    btnCan.classList.remove('hidden');
  } else {
    if (fechaSeleccionada === FECHA_HOY) {
      if (btnEditar) btnEditar.classList.remove('hidden');
    }
    if (pendiente) alerta12.classList.remove('hidden');
    if (esFechaHoy && btnLav) btnLav.classList.remove('hidden');
    if (esFechaHoy && btnPrest) btnPrest.classList.remove('hidden');
    if (btnCambiarHab && !esHabitacionMensual) btnCambiarHab.classList.remove('hidden');
    if (btnReemb && Number(hab.pagado || 0) > 0) btnReemb.classList.remove('hidden');

    const debAct = Number(hab.debito || 0);
    if (debAct > 0.05 && btnAb) {
      btnAb.classList.remove('hidden');
      const txtAb = document.getElementById('btn-det-abonar-txt');
      if (txtAb) txtAb.innerText = `Cobrar Débito Pendiente ($${debAct.toFixed(2)})`;
    }
    btnLN.classList.remove('hidden');
    btnExt.classList.remove('hidden');
    // El Check-out solo se puede registrar en el día presente y sin débito pendiente.
    if (btnCO && permiteCheckout) {
      btnCO.classList.remove('hidden');
      const tieneDebitoCO = debAct > 0.05;
      btnCO.disabled = tieneDebitoCO;
      btnCO.classList.toggle('opacity-45', tieneDebitoCO);
      btnCO.classList.toggle('cursor-not-allowed', tieneDebitoCO);
      btnCO.classList.toggle('cursor-pointer', !tieneDebitoCO);
      btnCO.classList.toggle('hover:bg-red-900/90', !tieneDebitoCO);
      btnCO.classList.toggle('hover:border-red-400', !tieneDebitoCO);
      btnCO.title = tieneDebitoCO
        ? `Bloqueado: cobre el saldo pendiente ($${debAct.toFixed(2)}) antes de registrar la salida`
        : '';
    }
  }

  const secFacD2 = document.getElementById('det-seccion-factura-d2fac');
  const txtFac = document.getElementById('det-estado-factura-txt');
  const btnsEmitida = document.getElementById('det-botones-factura-emitida');
  const btnsEmitirAhora = document.getElementById('det-botones-emitir-ahora');
  const tieneFacturaEmitida = Boolean(hab.facturaEmitida && hab.facturaEmitida.claveAcceso);
  if (secFacD2) {
    // La factura electrónica se emite únicamente después del Check-in oficial (nunca en reserva pendiente)
    secFacD2.classList.toggle('hidden', esReservaDet && !tieneFacturaEmitida);
  }
  if (txtFac && btnsEmitida && btnsEmitirAhora) {
    if (tieneFacturaEmitida) {
      const tipoEtq = hab.facturaEmitida.modo === 'empresa' ? 'Datos de Empresa' : 'Datos del Usuario';
      txtFac.innerHTML = '<span class="text-emerald-400 font-bold">FACTURA EMITIDA (' + tipoEtq + '):</span> ' +
        '<span class="font-mono text-sky-300">' + (hab.facturaEmitida.secuencial || '001-002') + '</span> · ' +
        hab.facturaEmitida.nombres + ' (' + hab.facturaEmitida.ruc + ')';
      btnsEmitida.classList.remove('hidden');
      btnsEmitirAhora.classList.add('hidden');
    } else {
      txtFac.innerText = 'No solicitada por el cliente (Puede emitirla si el huésped la requiere)';
      btnsEmitida.classList.add('hidden');
      if (contexto === 'pasado' || esReservaDet) {
        btnsEmitirAhora.classList.add('hidden');
      } else {
        btnsEmitirAhora.classList.remove('hidden');
      }
    }
  }

  // Servicios de Lavandería
  const seccionLav = document.getElementById('det-seccion-lavanderia');
  const listaLav = document.getElementById('det-lavanderia-lista');
  const totalLavEl = document.getElementById('det-lavanderia-total');
  if (seccionLav && listaLav && totalLavEl) {
    if (Array.isArray(hab.cargosLavanderia) && hab.cargosLavanderia.length > 0) {
      seccionLav.classList.remove('hidden');
      let sumaLav = 0;
      listaLav.innerHTML = hab.cargosLavanderia.map(l => {
        sumaLav += Number(l.total || 0);
        const estPago = l.cobradoAhora ? `<span class="text-emerald-400">(${l.metodoPago})</span>` : '<span class="text-amber-400">(En cuenta)</span>';
        return `<div class="flex items-center justify-between border-b border-slate-100 pb-1">
          <span><strong>${l.prendas} prendas</strong> · ${l.detalle || 'Lavandería'} <span class="text-slate-400">(${l.hora})</span> ${estPago}</span>
          <strong class="font-mono text-slate-800">$${Number(l.total).toFixed(2)}</strong>
        </div>`;
      }).join('');
      totalLavEl.innerText = 'Total Lavandería: $' + sumaLav.toFixed(2);
    } else {
      seccionLav.classList.add('hidden');
      listaLav.innerHTML = '';
      totalLavEl.innerText = '';
    }
  }

  // Préstamos y Pagos de Pedidos del Huésped
  const seccionPrest = document.getElementById('det-seccion-prestamos');
  const listaPrest = document.getElementById('det-prestamos-lista');
  const totalPrestEl = document.getElementById('det-prestamos-total');
  if (seccionPrest && listaPrest && totalPrestEl) {
    if (Array.isArray(hab.cargosPrestamo) && hab.cargosPrestamo.length > 0) {
      seccionPrest.classList.remove('hidden');
      let sumaPrest = 0;
      listaPrest.innerHTML = hab.cargosPrestamo.map(p => {
        const m = Number(p.monto || 0);
        sumaPrest += m;
        const badgeOrig = p.descontadoCaja
          ? '<span class="text-amber-400">(Pagado Caja)</span>'
          : '<span class="text-slate-400">(Cargo externo)</span>';
        const opTxt = p.operador ? ` · ${p.operador}` : '';
        return `<div class="flex items-center justify-between border-b border-slate-100 pb-1">
          <span><strong>${p.concepto || 'Préstamo / Pedido'}</strong> <span class="text-slate-400">(${p.hora || '—'}${opTxt})</span> ${badgeOrig}</span>
          <strong class="font-mono text-amber-400">$${m.toFixed(2)}</strong>
        </div>`;
      }).join('');
      totalPrestEl.innerText = 'Total Préstamos: $' + sumaPrest.toFixed(2);
    } else {
      seccionPrest.classList.add('hidden');
      listaPrest.innerHTML = '';
      totalPrestEl.innerText = '';
    }
  }

  // Consumos de Bar / Frigobar
  const seccionBar = document.getElementById('det-seccion-bar-cargos');
  const listaBar = document.getElementById('det-bar-lista-cargos');
  const totalBarEl = document.getElementById('det-bar-total-cargos');
  if (seccionBar && listaBar && totalBarEl) {
    if (hab.cargosBar && hab.cargosBar.length > 0) {
      seccionBar.classList.remove('hidden');
      let sumaBar = 0;
      listaBar.innerHTML = hab.cargosBar.map(c => {
        sumaBar += (c.total || 0);
        const esPag = c.estadoPago === 'pagado';
        const tagEstado = esPag
          ? '<span class="ml-1.5 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/60">Pagado</span>'
          : '<span class="ml-1.5 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-700/60">Debe</span>';
        return `<div class="flex items-center justify-between border-b border-slate-100 pb-1">
          <span><strong>${c.cantidad}x</strong> ${c.producto} <span class="text-slate-400">(${c.hora})</span>${tagEstado}</span>
          <strong class="font-mono text-slate-800">$${Number(c.total).toFixed(2)}</strong>
        </div>`;
      }).join('');
      totalBarEl.innerText = 'Total Consumos: $' + sumaBar.toFixed(2);
    } else {
      seccionBar.classList.add('hidden');
      listaBar.innerHTML = '';
      totalBarEl.innerText = '';
    }
  }

  if (typeof renderSeccionAjustesCambioDetalle === 'function') renderSeccionAjustesCambioDetalle(hab);
  if (typeof renderSeccionReembolsosDetalle === 'function') renderSeccionReembolsosDetalle(hab);
  document.getElementById('modal-detalle-hab').classList.remove('hidden');
}

function cerrarModalDetalle() {
  document.getElementById('modal-detalle-hab').classList.add('hidden');
}

function actualizarBadgeAseoDetalle(noAseo) {
  const badge = document.getElementById('det-aseo-badge');
  if (!badge) return;
  if (noAseo) {
    badge.innerText = 'NO ASEO';
    badge.className = 'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-rose-950/90 text-rose-300 border border-rose-500/60 shrink-0';
  } else {
    badge.innerText = '✓ Sí Aseo';
    badge.className = 'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-950/90 text-emerald-300 border border-emerald-600/60 shrink-0';
  }
}

function cambiarEstadoAseoDesdeDetalle(noAseoChecked) {
  if (!habitacionSeleccionada || !esElegibleToggleAseoDetalle(habitacionSeleccionada, fechaSeleccionada)) return;
  const flag = Boolean(noAseoChecked);
  habitacionSeleccionada.noAseo = flag;

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(habitacionSeleccionada, 'ASEO', flag ? 'Marcado NO ASEO' : 'Marcado Sí Aseo');
  }

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(habitacionSeleccionada);
    vinculados.forEach(({ hab: hDia }) => {
      hDia.noAseo = flag;
      hDia.modificadoPor = habitacionSeleccionada.modificadoPor || null;
      hDia.horaModificacion = habitacionSeleccionada.horaModificacion || null;
      hDia.fechaModificacion = habitacionSeleccionada.fechaModificacion || null;
      hDia.historialCambios = [...(habitacionSeleccionada.historialCambios || [])];
    });
  }

  actualizarBadgeAseoDetalle(flag);

  if (typeof registrarAccion === 'function') {
    registrarAccion(
      'ASEO',
      `Hab #${habitacionSeleccionada.numero} (${habitacionSeleccionada.huesped?.nombre || 'Huésped'}): ${flag ? 'NO ASEO (No realizar limpieza)' : 'Sí Aseo (Limpieza normal)'}`,
      habitacionSeleccionada.numero
    );
  }

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }
}

function ajustarToallasDesdeDetalle(delta) {
  if (!habitacionSeleccionada) return;
  const cur = typeof obtenerToallasDia === 'function' ? obtenerToallasDia(habitacionSeleccionada, fechaSeleccionada) : Number(habitacionSeleccionada.toallas || 0);
  guardarToallasDesdeDetalle(cur + delta);
}

function guardarToallasDesdeDetalle(nuevoValor) {
  if (!habitacionSeleccionada || typeof actualizarToallasDia !== 'function') return;
  actualizarToallasDia(habitacionSeleccionada.id, fechaSeleccionada, nuevoValor);
}

function editarHabitacionDesdeDetalle() {
  const h = habitacionSeleccionada;
  if (!h || fechaSeleccionada !== FECHA_HOY) return;
  const detalle = document.getElementById('modal-detalle-hab');
  if (detalle) detalle.classList.add('hidden');
  if (typeof abrirModalCheckin === 'function') abrirModalCheckin(h, 'edicion');
}

function guardarEdicionDesdeModal() {
  const h = habitacionSeleccionada;
  if (!h) return;
  const val = id => String(document.getElementById(id)?.value || '').trim();
  const total = Number(val('cin-total')), pagado = Number(val('cin-pagado'));
  const metodo = val('cin-metodo-pago') || 'Efectivo';
  if (![total, pagado].every(Number.isFinite) || total < 0 || pagado < 0 || pagado > total) {
    UIModal.aviso({ titulo: 'Datos inválidos', mensaje: 'Revise total y abonado.', tipo: 'alerta' }); return;
  }
  const nombre = val('cin-nombre'), cedula = val('cin-cedula');
  if (!nombre || !cedula) { UIModal.aviso({ titulo: 'Datos requeridos', mensaje: 'Complete nombre y documento.', tipo: 'alerta' }); return; }
  const oldPaid = Number(h.pagado || 0), oldMethod = h.metodoPago || 'Efectivo';
  if (oldPaid > 0 && typeof registrarEgresoReembolsoHospedaje === 'function') registrarEgresoReembolsoHospedaje(oldPaid, oldMethod);
  if (pagado > 0 && typeof registrarIngresoHospedaje === 'function') registrarIngresoHospedaje(pagado, metodo);
  h.huesped = { ...(h.huesped || {}), nombre, cedula, procedencia: val('cin-procedencia'), telefono: val('cin-telefono') };
  h.adultos = Math.max(1, Number(val('cin-adultos')) || 1); h.ninos = Math.max(0, Number(val('cin-ninos')) || 0); h.numHuespedes = h.adultos + h.ninos;
  h.observacionesHuesped = val('cin-obs'); h.totalEstadia = total; h.pagado = pagado; h.debito = total - pagado; h.metodoPago = metodo;
  if (typeof registrarAccion === 'function') registrarAccion('EDICIÓN COBRO', `Hab #${h.numero}: $${total.toFixed(2)} · $${pagado.toFixed(2)} · ${metodo}`, h.numero);
  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  } actualizarIndicadoresCajaHeader(); cerrarModalCheckin(); abrirModalDetalle(h, 'hoy'); renderCuadrados();
}

/*
  La edición usa el mismo formulario visual del Check-in y no prompts del navegador.
*/
/* old implementation removed */
/*
  const oldPaid = Number(h.pagado || 0), oldMethod = h.metodoPago || 'Efectivo';
  if (oldPaid > 0 && typeof registrarEgresoReembolsoHospedaje === 'function') registrarEgresoReembolsoHospedaje(oldPaid, oldMethod);
  if (pagado > 0 && typeof registrarIngresoHospedaje === 'function') registrarIngresoHospedaje(pagado, metodo);
  h.huesped = { ...(h.huesped || {}), nombre, cedula, procedencia, telefono };
  h.adultos = Math.max(1, Number(adultos) || 1); h.ninos = Math.max(0, Number(ninos) || 0);
  h.numHuespedes = h.adultos + h.ninos; h.observacionesHuesped = observaciones;
  h.fechaSalida = fechaSalida; h.totalEstadia = Math.round(total * 100) / 100;
  h.pagado = Math.round(pagado * 100) / 100; h.debito = Math.round((total - pagado) * 100) / 100; h.metodoPago = metodo;
  if (typeof registrarAccion === 'function') registrarAccion('EDICIÓN COBRO', `Hab #${h.numero}: total $${total.toFixed(2)}, abonado $${pagado.toFixed(2)}, método ${metodo}`, h.numero);
  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  } actualizarIndicadoresCajaHeader();
  abrirModalDetalle(h, 'hoy'); renderCuadrados();
}
*/

function mostrarListadoRegistroTurno() {
  const s = sesionActiva, nombre = String(s?.empleado?.nombre || '').trim();
  const movs = Array.isArray(s?.registros) ? s.registros.filter(r => !r.empleado || String(r.empleado).trim() === nombre) : [];
  const hospedaje = movs.filter(r => /CHECK-IN|RESERVA|ABONO|EDICIÓN COBRO/i.test(r.tipo || '')).length;
  const transferencias = movs.filter(r => /TRANSFERENCIA/i.test((r.tipo || '') + ' ' + (r.descripcion || ''))).length;
  const bar = movs.filter(r => /BAR|PEDIDO_BAR/i.test(r.tipo || '')).length;
  UIModal.aviso({ titulo: `Listado de registro · ${nombre || 'Empleado'}`, mensaje: `Desde el inicio del turno hasta ahora\n\nHospedaje y cobros: ${hospedaje}\nTransferencias: ${transferencias}\nCaja Bar: ${bar}\n\nMovimientos totales: ${movs.length}`, tipo: 'info' });
}

function renderSeccionAusenciaDetalle(hab, contexto) {
  const sec = document.getElementById('det-seccion-ausencia');
  if (!sec) return;
  const mostrar = Boolean(hab && fechaSeleccionada === FECHA_HOY && String(hab.numero || '').replace(/^0+/, '') !== '70' && hab.estado === 'ocupada' && hab.huesped);
  sec.classList.toggle('hidden', !mostrar);
  if (!mostrar) return;

  const flag = Boolean(hab.noLlegoADormir);
  const chk = document.getElementById('det-ausencia-check');
  const revWrap = document.getElementById('det-ausencia-revision-wrap');
  const sel = document.getElementById('det-ausencia-estado');
  const badge = document.getElementById('det-ausencia-badge');

  if (chk) {
    chk.checked = flag;
    chk.disabled = (contexto === 'pasado');
  }
  if (revWrap) revWrap.classList.toggle('hidden', !flag);

  const estadoRev = hab.estadoRevisionAusencia || 'pendiente_revisar';
  if (sel) {
    sel.value = ['pendiente_revisar', 'revisada_sin_cosas', 'revisada_con_cosas'].includes(estadoRev)
      ? estadoRev
      : 'pendiente_revisar';
    sel.disabled = (contexto === 'pasado');
  }

  if (badge) {
    badge.classList.toggle('hidden', !flag);
    if (flag) {
      if (estadoRev === 'revisada_sin_cosas') {
        badge.innerText = 'Revisada · Sin cosas';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-emerald-950/90 text-emerald-200 border border-emerald-500/60';
      } else if (estadoRev === 'revisada_con_cosas') {
        badge.innerText = 'Revisada · Con cosas';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-amber-900/90 text-amber-200 border border-amber-500/70';
      } else {
        badge.innerText = 'No llegó · Pendiente revisar';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-rose-950/90 text-rose-200 border border-rose-500/70';
      }
    }
  }
}

function toggleNoLlegoADormirDesdeDetalle(checked) {
  if (!habitacionSeleccionada || habitacionSeleccionada.estado !== 'ocupada') return;
  const flag = Boolean(checked);
  habitacionSeleccionada.noLlegoADormir = flag;
  habitacionSeleccionada.estadoRevisionAusencia = flag
    ? (habitacionSeleccionada.estadoRevisionAusencia || 'pendiente_revisar')
    : '';

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(
      habitacionSeleccionada,
      'AUSENCIA',
      flag ? 'Marcado: No llegó a dormir (Pendiente revisar)' : 'Desmarcado: Huésped llegó a dormir'
    );
  }

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(habitacionSeleccionada);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== habitacionSeleccionada) {
        hDia.noLlegoADormir = flag;
        hDia.estadoRevisionAusencia = habitacionSeleccionada.estadoRevisionAusencia;
        hDia.modificadoPor = habitacionSeleccionada.modificadoPor || null;
        hDia.horaModificacion = habitacionSeleccionada.horaModificacion || null;
        hDia.fechaModificacion = habitacionSeleccionada.fechaModificacion || null;
        hDia.historialCambios = [...(habitacionSeleccionada.historialCambios || [])];
      }
    });
  }

  if (typeof registrarAccion === 'function') {
    registrarAccion(
      'AUSENCIA',
      `Hab #${habitacionSeleccionada.numero} (${habitacionSeleccionada.huesped?.nombre || 'Huésped'}): ${flag ? 'No llegó a dormir (Pendiente revisar)' : 'Ausencia desmarcada'}`,
      habitacionSeleccionada.numero
    );
  }

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }
  renderSeccionAusenciaDetalle(habitacionSeleccionada, fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy');
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }
}

function cambiarEstadoRevisionAusenciaDesdeDetalle(nuevoEstado) {
  if (!habitacionSeleccionada || habitacionSeleccionada.estado !== 'ocupada') return;
  const validos = ['pendiente_revisar', 'revisada_sin_cosas', 'revisada_con_cosas'];
  const estadoFinal = validos.includes(nuevoEstado) ? nuevoEstado : 'pendiente_revisar';

  habitacionSeleccionada.noLlegoADormir = true;
  habitacionSeleccionada.estadoRevisionAusencia = estadoFinal;

  const etiquetas = {
    pendiente_revisar: 'Pendiente de revisar habitación',
    revisada_sin_cosas: 'Revisada · Sin pertenencias dentro',
    revisada_con_cosas: 'Revisada · Con pertenencias / equipaje dentro'
  };

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(habitacionSeleccionada, 'REVISIÓN', etiquetas[estadoFinal]);
  }

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(habitacionSeleccionada);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== habitacionSeleccionada) {
        hDia.noLlegoADormir = true;
        hDia.estadoRevisionAusencia = estadoFinal;
        hDia.modificadoPor = habitacionSeleccionada.modificadoPor || null;
        hDia.horaModificacion = habitacionSeleccionada.horaModificacion || null;
        hDia.fechaModificacion = habitacionSeleccionada.fechaModificacion || null;
        hDia.historialCambios = [...(habitacionSeleccionada.historialCambios || [])];
      }
    });
  }

  if (typeof registrarAccion === 'function') {
    registrarAccion(
      'REVISIÓN AUSENCIA',
      `Hab #${habitacionSeleccionada.numero} (${habitacionSeleccionada.huesped?.nombre || 'Huésped'}): ${etiquetas[estadoFinal]}`,
      habitacionSeleccionada.numero
    );
  }

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }
  renderSeccionAusenciaDetalle(habitacionSeleccionada, fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy');
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }
}

function renderSeccionAjustesCambioDetalle(hab) {
  const sec = document.getElementById('det-seccion-ajustes-cambio');
  const totalEl = document.getElementById('det-total-ajustes-cambio');
  const listaEl = document.getElementById('det-lista-ajustes-cambio');
  if (!sec || !totalEl || !listaEl) return;

  const ajustes = Array.isArray(hab?.ajustesCambioHab) ? hab.ajustesCambioHab : [];
  if (ajustes.length === 0) {
    sec.classList.add('hidden');
    listaEl.innerHTML = '';
    totalEl.innerText = '+$0.00';
    return;
  }

  sec.classList.remove('hidden');
  const totalSum = ajustes.reduce((s, a) => s + (Number(a.monto) || 0), 0);
  totalEl.innerText = `+$${Math.max(totalSum, Number(hab.totalAjustesCambio || 0)).toFixed(2)}`;
  listaEl.innerHTML = ajustes.map(a => {
    const motivoSafe = String(a.motivo || 'Ajuste por cambio de habitación').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const opSafe = String(a.operador || 'Sistema').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const estadoCobro = a.cobradoAhora ? `Cobrado (${a.metodo || 'Efectivo'})` : 'En saldo débito';
    return `
      <div class="flex justify-between items-start bg-white px-2.5 py-1.5 rounded border border-emerald-200">
        <div class="min-w-0">
          <div class="font-semibold text-emerald-900">${motivoSafe}</div>
          <div class="text-[10px] text-slate-500">${a.fecha || ''} · ${a.hora || ''} · ${estadoCobro} · Op: ${opSafe}</div>
        </div>
        <span class="font-bold font-mono text-emerald-700 shrink-0 ml-2">+$${Number(a.monto || 0).toFixed(2)}</span>
      </div>
    `;
  }).join('');
}

function renderSeccionReembolsosDetalle(hab) {
  const sec = document.getElementById('det-seccion-reembolsos');
  const totalEl = document.getElementById('det-total-reembolsos');
  const listaEl = document.getElementById('det-lista-reembolsos');
  if (!sec || !totalEl || !listaEl) return;

  const reembolsos = Array.isArray(hab?.reembolsos) ? hab.reembolsos : [];
  if (reembolsos.length === 0) {
    sec.classList.add('hidden');
    listaEl.innerHTML = '';
    totalEl.innerText = '-$0.00';
    return;
  }

  sec.classList.remove('hidden');
  const totalSum = reembolsos.reduce((s, r) => s + (Number(r.monto) || 0), 0);
  totalEl.innerText = `-$${Math.max(totalSum, Number(hab.totalReembolsado || 0)).toFixed(2)}`;
  listaEl.innerHTML = reembolsos.map(r => {
    const motivoSafe = String(r.motivo || 'Devolución').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const opSafe = String(r.operador || 'Sistema').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `
      <div class="flex justify-between items-start bg-white px-2.5 py-1.5 rounded border border-rose-200">
        <div class="min-w-0">
          <div class="font-semibold text-rose-900">${motivoSafe}</div>
          <div class="text-[10px] text-slate-500">${r.fecha || ''} · ${r.hora || ''} · ${r.metodo || 'Efectivo'} · Op: ${opSafe}</div>
        </div>
        <span class="font-bold text-rose-700 shrink-0 ml-2">-$${Number(r.monto || 0).toFixed(2)}</span>
      </div>
    `;
  }).join('');
}

function toggleMetodoCobroRenovacion(cobradoAhora) {
  const wrap = document.getElementById('ren-metodo-wrap');
  if (wrap) {
    wrap.classList.toggle('is-collapsed', !cobradoAhora);
    if (typeof wrap.setAttribute === 'function') wrap.setAttribute('aria-hidden', cobradoAhora ? 'false' : 'true');
  }
}

function abrirModalRenovarEstadia() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const nochesActual = Number(hab.noches || 1);
  const inicio = hab.fechaIngreso || fechaSeleccionada;
  const nuevaFechaSal = typeof sumarDiasISO === 'function' ? sumarDiasISO(inicio, nochesActual + 1) : '';
  const valorSugerido = Number(hab.tarifaCobrada || hab.tarifa || 0);

  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
  setT('ren-hab-badge', '#' + hab.numero);
  setT('ren-huesped-nombre', hab.huesped?.nombre || 'Huésped Titular');
  setT('ren-nueva-salida', `${typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(nuevaFechaSal) : nuevaFechaSal} (${nochesActual + 1} noches)`);

  const inpMonto = document.getElementById('ren-monto');
  if (inpMonto) inpMonto.value = valorSugerido > 0 ? valorSugerido.toFixed(2) : '';

  const radDeb = document.getElementById('ren-cobro-debito');
  const radAho = document.getElementById('ren-cobro-ahora');
  if (radDeb) radDeb.checked = true;
  if (radAho) radAho.checked = false;
  const selMet = document.getElementById('ren-metodo-pago');
  if (selMet) selMet.value = 'Efectivo';
  toggleMetodoCobroRenovacion(false);

  const modal = document.getElementById('modal-renovar-estadia');
  if (modal) {
    modal.classList.remove('hidden');
    setTimeout(() => inpMonto?.focus(), 100);
  }
}

function cerrarModalRenovarEstadia() {
  const modal = document.getElementById('modal-renovar-estadia');
  if (modal) modal.classList.add('hidden');
}

function confirmarRenovacionEstadia(opcionesDirectas = null) {
  if (!habitacionSeleccionada) return null;
  const hab = habitacionSeleccionada;

  const montoRaw = opcionesDirectas && opcionesDirectas.monto !== undefined
    ? opcionesDirectas.monto
    : (document.getElementById('ren-monto')?.value ?? (hab.tarifaCobrada || hab.tarifa || 0));
  const monto = Math.round((parseFloat(montoRaw) || 0) * 100) / 100;
  if (!Number.isFinite(monto) || monto <= 0) {
    UIModal.aviso({
      titulo: 'Valor de Noche Requerido',
      mensaje: 'Ingrese un valor mayor a $0.00 para el día adicional.',
      tipo: 'alerta'
    });
    return null;
  }

  const cobradoAhora = opcionesDirectas && opcionesDirectas.cobradoAhora !== undefined
    ? Boolean(opcionesDirectas.cobradoAhora)
    : Boolean(document.getElementById('ren-cobro-ahora')?.checked);
  const metodoRaw = opcionesDirectas && opcionesDirectas.metodoPago
    ? opcionesDirectas.metodoPago
    : (document.getElementById('ren-metodo-pago')?.value || 'Efectivo');
  const metodo = metodoRaw === 'Transferencia' ? 'Transferencia' : 'Efectivo';

  hab.venceHoy = false;
  hab.esMomento = false;
  hab.noches = Number(hab.noches || 1) + 1;
  const inicio = hab.fechaIngreso || fechaSeleccionada;
  if (typeof sumarDiasISO === 'function') {
    const diasSal = hab.salidaMediodiaMismoDia ? Math.max(0, hab.noches - 1) : hab.noches;
    hab.fechaSalida = sumarDiasISO(inicio, diasSal);
  }

  // Aumentar siempre el valor total de la estadía
  const totalBasePrev = Number(hab.totalEstadia || ((Number(hab.pagado || 0) + Number(hab.debito || 0)) || hab.tarifa || 0));
  hab.totalEstadia = Math.round((totalBasePrev + monto) * 100) / 100;

  if (cobradoAhora) {
    hab.pagado = Math.round(((Number(hab.pagado) || 0) + monto) * 100) / 100;
    if (typeof registrarIngresoHospedaje === 'function') {
      registrarIngresoHospedaje(monto, metodo);
    } else if (sesionActiva) {
      sesionActiva.totalPagado = Math.round(((sesionActiva.totalPagado || 0) + monto) * 100) / 100;
      sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) + monto) * 100) / 100;
      guardarStorage('sesion_activa', sesionActiva);
    }
    if (typeof registrosDiarios !== 'undefined' && typeof FECHA_HOY !== 'undefined') {
      if (!Array.isArray(registrosDiarios[FECHA_HOY])) registrosDiarios[FECHA_HOY] = [];
      registrosDiarios[FECHA_HOY].push({
        id: `ren-${hab.numero}-${Date.now()}`,
        tipo: 'RENOVACION_COBRO',
        habitacion: hab.numero,
        monto,
        metodoPago: metodo,
        fecha: FECHA_HOY,
        hora: typeof formatHora === 'function' ? formatHora(new Date()) : new Date().toTimeString().slice(0, 5),
        timestamp: new Date().toISOString(),
        registradoPor: (typeof sesionActiva !== 'undefined' && sesionActiva?.empleado?.nombre) ? sesionActiva.empleado.nombre : 'Sistema'
      });
    }
  } else {
    // Si no se cobró todavía, queda registrado como Débito pendiente de cobro
    hab.debito = Math.round(((Number(hab.debito) || 0) + monto) * 100) / 100;
    if (sesionActiva) {
      sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + monto) * 100) / 100;
      guardarStorage('sesion_activa', sesionActiva);
    }
  }

  const estadoTexto = cobradoAhora ? `Cobrado $${monto.toFixed(2)} (${metodo})` : `Débito pendiente +$${monto.toFixed(2)}`;
  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'RENOVACIÓN', `+1 noche · ${estadoTexto}`);
  }
  registrarAccion('RENOVACIÓN', `Hab #${hab.numero} renovada +1 día ($${monto.toFixed(2)} · ${cobradoAhora ? 'Cobrado ' + metodo : 'Pendiente / Débito'})`, hab.numero);

  if (typeof sincronizarEstanciaMultiDia === 'function') {
    sincronizarEstanciaMultiDia(hab, inicio, hab.noches);
  }
  guardarStorage('registros_diarios', registrosDiarios, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }

  cerrarModalRenovarEstadia();
  if (typeof abrirModalDetalle === 'function' && habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    abrirModalDetalle(hab, fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy');
  }
  renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Día Adicional Agregado',
    subtitulo: `Habitación #${hab.numero} · ${hab.noches} noches`,
    mensaje: cobradoAhora
      ? `Se agregó 1 noche adicional y se registró el cobro de $${monto.toFixed(2)} (${metodo}).`
      : `Se agregó 1 noche adicional (+$${monto.toFixed(2)}). Quedó registrado como saldo pendiente (Débito: $${hab.debito.toFixed(2)}) hasta que el huésped realice el pago.`,
    tipo: 'exito'
  });

  return hab;
}

function extenderEstadiaModal() {
  if (!habitacionSeleccionada) return;
  const modalRen = document.getElementById('modal-renovar-estadia');
  if (modalRen) {
    abrirModalRenovarEstadia();
  } else {
    confirmarRenovacionEstadia({ cobradoAhora: false });
  }
}

function reportarHuespedListaNegra() {
  if (!habitacionSeleccionada || !habitacionSeleccionada.huesped) return;
  const nom = habitacionSeleccionada.huesped.nombre || 'el huésped';
  const ci = habitacionSeleccionada.huesped.cedula || '';

  // Modal ejecutivo con motivo obligatorio de restricción
  let modalEl = document.getElementById('modal-motivo-restriccion');
  if (modalEl) modalEl.remove();

  modalEl = document.createElement('div');
  modalEl.id = 'modal-motivo-restriccion';
  modalEl.className = 'fixed inset-0 z-[130] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4';
  modalEl.innerHTML = `
    <div class="bg-slate-900 border border-rose-500/45 w-full max-w-md rounded-xl shadow-2xl overflow-hidden text-xs modal-animate-in">
      <div class="bg-slate-950 px-5 py-4 flex items-center justify-between border-b border-slate-800 text-white">
        <div>
          <h3 class="font-bold text-rose-300 text-sm uppercase tracking-wide">Restringir Huésped</h3>
          <p class="text-[11px] text-slate-400">${nom.replace(/</g, '&lt;')} · ID: ${ci.replace(/</g, '&lt;')}</p>
        </div>
        <button type="button" id="btn-cerrar-motivo-restriccion" class="text-slate-400 hover:text-white p-1 cursor-pointer">✕</button>
      </div>
      <div class="p-5 space-y-3.5 text-slate-200">
        <p class="text-xs text-slate-300">Indique el <strong class="text-white">motivo exacto</strong> por el cual se restringe a este huésped para no volver a rentarle:</p>
        <textarea id="inp-motivo-restriccion" rows="3" maxlength="240"
          placeholder="Ej: Daños a la habitación, falta de pago, disturbios o incumplimiento de normas..."
          class="w-full rounded-lg p-3 bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-400"></textarea>
        <p id="err-motivo-restriccion" class="hidden text-[11px] text-rose-400 font-semibold">Debe escribir el motivo de la restricción antes de continuar.</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="btn-cancelar-motivo-restriccion" class="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold cursor-pointer">Cancelar</button>
          <button type="button" id="btn-confirmar-motivo-restriccion" class="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold cursor-pointer">Guardar Restricción</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modalEl);

  const cerrar = () => modalEl.remove();
  document.getElementById('btn-cerrar-motivo-restriccion')?.addEventListener('click', cerrar);
  document.getElementById('btn-cancelar-motivo-restriccion')?.addEventListener('click', cerrar);
  setTimeout(() => document.getElementById('inp-motivo-restriccion')?.focus(), 60);

  document.getElementById('btn-confirmar-motivo-restriccion')?.addEventListener('click', () => {
    const motivo = (document.getElementById('inp-motivo-restriccion')?.value || '').replace(/[<>]/g, '').trim();
    const errEl = document.getElementById('err-motivo-restriccion');
    if (!motivo || motivo.length < 3) {
      if (errEl) errEl.classList.remove('hidden');
      document.getElementById('inp-motivo-restriccion')?.focus();
      return;
    }

    const ciTrim = String(ci || '').trim();
    const ahoraISO = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet().toISOString() : new Date().toISOString();
    const idx = baseHistoricaHuespedes.findIndex(c => String(c?.cedula || '').trim() === ciTrim);
    if (idx >= 0) {
      baseHistoricaHuespedes[idx].esListaNegra = true;
      baseHistoricaHuespedes[idx].motivoListaNegra = motivo;
      baseHistoricaHuespedes[idx].actualizadoEn = ahoraISO;
      baseHistoricaHuespedes[idx].ultimaActualizacion = ahoraISO;
    } else {
      const procLN = String(habitacionSeleccionada.huesped?.procedencia || '').trim();
      baseHistoricaHuespedes.push({
        cedula: ciTrim,
        nombre: nom,
        procedencia: procLN,
        procedenciasHistorial: procLN ? [procLN] : [],
        esListaNegra: true,
        motivoListaNegra: motivo,
        creadoEn: ahoraISO,
        actualizadoEn: ahoraISO,
        ultimaActualizacion: ahoraISO
      });
    }
    guardarStorage('huespedes_db', baseHistoricaHuespedes);
    registrarAccion('RESTRICCIÓN', `${nom} (ID: ${ci}) restringido — Motivo: ${motivo}`, habitacionSeleccionada.numero);
    cerrar();
    UIModal.aviso({
      titulo: 'Registro de Restricción Guardado',
      mensaje: `El titular ${nom} fue restringido.\nMotivo guardado: "${motivo}"`,
      tipo: 'alerta'
    });
  });
}
