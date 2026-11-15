/* ==========================================================================
   HOTEL NORTE — MODAL DE DETALLE Y GESTIÓN DE HABITACIÓN ACTIVA
   Archivo: src/modules/rooms/room-detail.js
   ========================================================================== */

function abrirModalDetalle(hab, contexto) {
  const post12 = esPost12PM();
  const pendiente = (fechaSeleccionada === FECHA_HOY) && hab.venceHoy && post12;

  document.getElementById('det-hab-num').innerText = '#' + hab.numero;
  const tarifaAplicadaTxt = (hab.huesped && Number(hab.totalEstadia || 0) > 0)
    ? ` · Aplicada: $${Number(hab.totalEstadia).toFixed(2)}`
    : '';
  document.getElementById('det-hab-tipo').innerText = (hab.piso || '') + ' · ' + hab.tipo + ' (' + (hab.descripcionCamas || '') + ') · Capacidad: ' + (hab.capacidad || hab.camas) + ' pers. · Base $' + hab.tarifa + '.00 / noche' + tarifaAplicadaTxt;
  document.getElementById('det-huesped-nombre').innerText = hab.huesped?.nombre || '—';
  document.getElementById('det-huesped-ci').innerText = hab.huesped?.cedula || '—';
  document.getElementById('det-huesped-proc').innerText = hab.huesped?.procedencia || '—';
  document.getElementById('det-huesped-tel').innerText = hab.huesped?.telefono || '—';

  const adCount = Number(hab.adultos ?? hab.numHuespedes ?? 1);
  const niCount = Number(hab.ninos ?? 0);
  const detLegible = hab.detallePersonas || (typeof formatearDetallePersonas === 'function'
    ? formatearDetallePersonas(adCount, niCount)
    : `${adCount} ${adCount === 1 ? 'adulto' : 'adultos'}${niCount > 0 ? ' y ' + niCount + (niCount === 1 ? ' niño' : ' niños') : ''}`);
  const persTxt = `${detLegible} (${adCount + niCount} total)`;
  const elPers = document.getElementById('det-personas-desc');
  if (elPers) elPers.innerText = hab.huesped ? persTxt : '—';

  const elVeh = document.getElementById('det-vehiculo-placa');
  if (elVeh) {
    elVeh.innerText = (hab.vieneConCarro && hab.placa) ? `Con carro · Placa: ${hab.placa}` : 'No';
  }

  const obsVal = (hab.huesped?.obs || hab.observacionesHuesped || '').trim();
  const elObs = document.getElementById('det-observaciones');
  if (elObs) elObs.innerText = obsVal || 'Sin observaciones';

  document.getElementById('det-registrado-por').innerText = hab.registradoPor || 'No especificado';
  document.getElementById('det-turno-registro').innerText = hab.turnoRegistro || 'Turno previo';
  document.getElementById('det-hora-registro').innerText = hab.horaEntrada || hab.horaRegistro || '—';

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
    elFechaSal.innerText = `${salFmt} (${nNoches} ${nNoches === 1 ? 'noche' : 'noches'})`;
  }

  const elDetSalida = document.getElementById('det-hora-salida');
  if (elDetSalida) elDetSalida.innerText = hab.horaSalida || 'Alojado actualmente';

  const toallasHoy = typeof obtenerToallasDia === 'function' ? obtenerToallasDia(hab, fechaSeleccionada) : Number(hab.toallas || 0);
  document.getElementById('det-pagado').innerText = '$' + (hab.pagado || 0).toFixed(2);
  document.getElementById('det-debito').innerText = '$' + (hab.debito || 0).toFixed(2);
  document.getElementById('det-dotacion').innerText = hab.estado === 'reservada' ? 'Pendiente entrega' : ((hab.controles || 0) + ' ctrl · ' + toallasHoy + ' toa');

  const wrapAseo = document.getElementById('det-aseo-wrap');
  if (wrapAseo) {
    const mostrarAseo = Boolean(hab.huesped);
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
  if (wrapToa) {
    const mostrarToallas = contexto !== 'pasado' && hab.estado === 'ocupada';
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

  const avisoPas = document.getElementById('det-aviso-pasado-bloqueado');
  const avisoRes = document.getElementById('det-aviso-reserva-futura');
  const alerta12 = document.getElementById('det-alerta-12pm');
  [avisoPas, avisoRes, alerta12].forEach(el => el.classList.add('hidden'));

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
  [btnLN, btnExt, btnCO, btnAb, btnCan, btnCer, btnCheckin, btnCambiarHab, btnLav, btnPrest].forEach(el => { if (el) el.classList.add('hidden'); });

  if (contexto === 'pasado') {
    document.getElementById('det-hab-estado').innerText = 'Archivo Histórico (Solo Lectura)';
    avisoPas.classList.remove('hidden');
    btnCer.classList.remove('hidden');
  } else if (contexto === 'reserva' || hab.estado === 'reservada') {
    document.getElementById('det-hab-estado').innerText = hab.origenBooking ? 'Habitación Pre-Asignada (Booking.com)' : 'Habitación con Reserva Pendiente';
    avisoRes.classList.remove('hidden');
    if (btnCheckin) btnCheckin.classList.remove('hidden');
    if (btnCambiarHab) btnCambiarHab.classList.remove('hidden');
    if (btnPrest) btnPrest.classList.remove('hidden');
    btnLN.classList.remove('hidden');
    btnAb.classList.remove('hidden');
    btnCan.classList.remove('hidden');
  } else {
    document.getElementById('det-hab-estado').innerText = pendiente ? 'Verificación de Salida (12:00 PM)' : 'Habitación Ocupada (Check-in Realizado)';
    if (pendiente) alerta12.classList.remove('hidden');
    if (btnLav) btnLav.classList.remove('hidden');
    if (btnPrest) btnPrest.classList.remove('hidden');
    if (Number(hab.debito || 0) > 0.05 && btnAb) btnAb.classList.remove('hidden');
    btnLN.classList.remove('hidden');
    btnExt.classList.remove('hidden');
    btnCO.classList.remove('hidden');
  }

  const txtFac = document.getElementById('det-estado-factura-txt');
  const btnsEmitida = document.getElementById('det-botones-factura-emitida');
  const btnsEmitirAhora = document.getElementById('det-botones-emitir-ahora');
  if (txtFac && btnsEmitida && btnsEmitirAhora) {
    if (hab.facturaEmitida && hab.facturaEmitida.claveAcceso) {
      const tipoEtq = hab.facturaEmitida.modo === 'empresa' ? 'Datos de Empresa' : 'Datos del Usuario';
      txtFac.innerHTML = '<span class="text-emerald-400 font-bold">FACTURA EMITIDA (' + tipoEtq + '):</span> ' +
        '<span class="font-mono text-sky-300">' + (hab.facturaEmitida.secuencial || '001-002') + '</span> · ' +
        hab.facturaEmitida.nombres + ' (' + hab.facturaEmitida.ruc + ')';
      btnsEmitida.classList.remove('hidden');
      btnsEmitirAhora.classList.add('hidden');
    } else {
      txtFac.innerText = 'No solicitada por el cliente (Puede emitirla si el huésped la requiere)';
      btnsEmitida.classList.add('hidden');
      if (contexto === 'pasado') {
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
        return `<div class="flex items-center justify-between border-b border-slate-100 pb-1">
          <span><strong>${c.cantidad}x</strong> ${c.producto} <span class="text-slate-400">(${c.hora})</span></span>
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

  document.getElementById('modal-detalle-hab').classList.remove('hidden');
}

function cerrarModalDetalle() {
  document.getElementById('modal-detalle-hab').classList.add('hidden');
}

function actualizarBadgeAseoDetalle(noAseo) {
  const badge = document.getElementById('det-aseo-badge');
  if (!badge) return;
  if (noAseo) {
    badge.innerText = 'NO ASEO (No limpiar)';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-rose-100 text-rose-800 border border-rose-300';
  } else {
    badge.innerText = '✓ Sí Aseo (Limpiar)';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300';
  }
}

function cambiarEstadoAseoDesdeDetalle(noAseoChecked) {
  if (!habitacionSeleccionada) return;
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

function extenderEstadiaModal() {
  if (!habitacionSeleccionada) return;
  habitacionSeleccionada.venceHoy = false;
  habitacionSeleccionada.noches = Number(habitacionSeleccionada.noches || 1) + 1;
  const inicio = habitacionSeleccionada.fechaIngreso || fechaSeleccionada;
  if (typeof sumarDiasISO === 'function') {
    habitacionSeleccionada.fechaSalida = sumarDiasISO(inicio, habitacionSeleccionada.noches);
  }
  habitacionSeleccionada.pagado = Math.round(((habitacionSeleccionada.pagado || 0) + habitacionSeleccionada.tarifa) * 100) / 100;
  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(habitacionSeleccionada, 'RENOVACIÓN', `+1 noche ($${habitacionSeleccionada.tarifa})`);
  }
  registrarAccion('RENOVACIÓN', 'Hab #' + habitacionSeleccionada.numero + ' renovada por 1 día adicional ($' + habitacionSeleccionada.tarifa + ')', habitacionSeleccionada.numero);

  if (typeof registrarIngresoHospedaje === 'function') {
    registrarIngresoHospedaje(habitacionSeleccionada.tarifa, 'Efectivo');
  } else if (sesionActiva) {
    sesionActiva.totalPagado += habitacionSeleccionada.tarifa;
    sesionActiva.totalEfectivo += habitacionSeleccionada.tarifa;
    guardarStorage('sesion_activa', sesionActiva);
  }
  if (typeof sincronizarEstanciaMultiDia === 'function') {
    sincronizarEstanciaMultiDia(habitacionSeleccionada, inicio, habitacionSeleccionada.noches);
  }
  guardarStorage('registros_diarios', registrosDiarios);
  cerrarModalDetalle();
  renderCuadrados();
}

function reportarHuespedListaNegra() {
  if (!habitacionSeleccionada || !habitacionSeleccionada.huesped) return;
  const nom = habitacionSeleccionada.huesped.nombre || 'el huésped';
  const ci = habitacionSeleccionada.huesped.cedula || '';

  UIModal.confirmar({
    titulo: 'Reportar Restricción de Ingreso',
    subtitulo: 'Hotel Norte · Seguridad y Control',
    mensaje: `¿Desea registrar una alerta restrictiva para el huésped "${nom}" (ID: ${ci}) en la base de datos de Hotel Norte?`,
    textoConfirmar: 'Sí, Registrar Restricción',
    tipo: 'alerta',
    onConfirm: () => {
      const idx = baseHistoricaHuespedes.findIndex(c => c.cedula === ci);
      if (idx >= 0) {
        baseHistoricaHuespedes[idx].esListaNegra = true;
        baseHistoricaHuespedes[idx].motivoListaNegra = 'Reportado desde recepción / Incumplimiento de políticas';
      } else {
        baseHistoricaHuespedes.push({
          cedula: ci,
          nombre: nom,
          esListaNegra: true,
          motivoListaNegra: 'Reportado desde recepción / Incumplimiento de políticas'
        });
      }
      guardarStorage('huespedes_db', baseHistoricaHuespedes);
      registrarAccion('RESTRICCIÓN', `${nom} (ID: ${ci}) registrado con restricción`, habitacionSeleccionada.numero);
      UIModal.aviso({
        titulo: 'Registro de Restricción Guardado',
        mensaje: `El titular ${nom} fue marcado con alerta restrictiva para futuras consultas en el sistema.`,
        tipo: 'alerta'
      });
    }
  });
}
