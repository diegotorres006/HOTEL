/* ==========================================================================
   HOTEL NORTE — GESTIÓN DE RESERVAS, ABONOS Y REASIGNACIÓN DE HABITACIONES
   Archivo: src/modules/rooms/reservations.js
   ========================================================================== */

function abrirModalAbonoReserva() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const esOcupada = hab.estado === 'ocupada';
  const saldoPendiente = Math.max(0, Number(hab.debito || 0));
  const pagadoActual = Math.max(0, Number(hab.pagado || 0));

  const badgeHab = document.getElementById('abono-hab-badge');
  if (badgeHab) badgeHab.innerText = '#' + hab.numero;

  const tituloEl = document.getElementById('abono-titulo-modal');
  if (tituloEl) tituloEl.innerText = esOcupada ? 'Cobrar Débito Pendiente' : 'Registrar Abono a Reserva';

  const subtitulo = document.getElementById('abono-subtitulo');
  if (subtitulo) subtitulo.innerText = esOcupada ? `Habitación #${hab.numero} · Cobro de Saldo` : `Habitación #${hab.numero} · Ingreso de Anticipo`;

  const lblMonto = document.getElementById('abono-lbl-monto');
  if (lblMonto) lblMonto.innerText = esOcupada ? 'Monto a Cobrar ($ USD):' : 'Monto a Abonar ($ USD):';

  const btnTxt = document.getElementById('abono-btn-confirmar-txt');
  if (btnTxt) btnTxt.innerText = esOcupada ? 'Registrar Cobro' : 'Registrar Abono';

  const titNom = document.getElementById('abono-titular-nombre');
  if (titNom) titNom.innerText = hab.huesped?.nombre || 'Reserva Sin Nombre';

  const descHab = document.getElementById('abono-hab-desc');
  if (descHab) descHab.innerText = `Hab #${hab.numero} (${hab.pisoCorto} · ${hab.tipo} ${hab.capacidad}p)`;

  const tTotal = document.getElementById('abono-tarifa-total');
  if (tTotal) tTotal.innerText = '$' + pagadoActual.toFixed(2);

  const sPend = document.getElementById('abono-saldo-pendiente');
  if (sPend) sPend.innerText = '$' + saldoPendiente.toFixed(2);

  const inpMonto = document.getElementById('abono-monto-input');
  if (inpMonto) {
    if (esOcupada && saldoPendiente > 0) {
      inpMonto.value = saldoPendiente.toFixed(2);
    } else {
      inpMonto.value = saldoPendiente > 0 ? (saldoPendiente >= 10 ? '10.00' : saldoPendiente.toFixed(2)) : '10.00';
    }
  }

  const inpObs = document.getElementById('abono-obs-input');
  if (inpObs) inpObs.value = '';

  const selMetodo = document.getElementById('abono-metodo-pago');
  if (selMetodo) selMetodo.value = 'Efectivo';

  document.getElementById('modal-abono-reserva')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('abono-monto-input')?.focus(), 120);
}

function agregarAbonoReservaModal() {
  abrirModalAbonoReserva();
}

function cerrarModalAbonoReserva() {
  document.getElementById('modal-abono-reserva')?.classList.add('hidden');
}

function setMontoAbonoRapido(val) {
  const inp = document.getElementById('abono-monto-input');
  if (inp) {
    const cur = parseFloat(inp.value) || 0;
    inp.value = (cur + val).toFixed(2);
  }
}

function setMontoAbonoTotalPendiente() {
  if (!habitacionSeleccionada) return;
  const saldoPendiente = Math.max(0, Number(habitacionSeleccionada.debito || 0));
  const inp = document.getElementById('abono-monto-input');
  if (inp && saldoPendiente > 0) {
    inp.value = saldoPendiente.toFixed(2);
  }
}

/**
 * Al cobrar un débito / abono a una habitación, liquida primero los consumos pendientes
 * del Bar (en orden FIFO), actualiza su estado de cobro a "pagado" tanto en la habitación
 * como en el Registro de Ventas del Día (ventasBar), y devuelve el desglose exacto entre
 * Caja Bar y Caja Hotel para que el dinero ingrese a la caja correcta.
 */
function liquidarCargosBarPendientesEnPago(hab, montoCobrado, metodo = 'Efectivo', debitoRestantePostPago = 0) {
  let montoRestante = Math.max(0, Math.round((Number(montoCobrado) || 0) * 100) / 100);
  if (!hab || montoRestante <= 0) {
    return { montoParaBar: 0, montoParaHotel: montoRestante, ventasBarActualizadas: 0 };
  }

  const cargosBar = Array.isArray(hab.cargosBar) ? hab.cargosBar : [];
  let montoParaBar = 0;
  let ventasActualizadas = 0;

  const marcarVentaGlobalPagada = (cargo) => {
    if (typeof ventasBar === 'undefined' || !Array.isArray(ventasBar)) return;
    let venta = cargo.ventaId != null
      ? ventasBar.find(v => String(v.id) === String(cargo.ventaId))
      : null;
    if (!venta) {
      venta = ventasBar.find(v =>
        v.estadoPago !== 'pagado' &&
        String(v.habitacionId) === String(hab.id) &&
        v.productoNombre === cargo.producto &&
        Math.abs(Number(v.total || 0) - Number(cargo.total || 0)) < 0.02
      );
    }
    if (venta && venta.estadoPago !== 'pagado') {
      venta.estadoPago = 'pagado';
      venta.metodoPago = metodo;
      ventasActualizadas++;
    }
  };

  cargosBar.forEach(c => {
    if (!c || c.estadoPago === 'pagado') return;
    const totalCargo = Math.max(0, Math.round((Number(c.total) || 0) * 100) / 100);
    const yaPagado = Math.max(0, Math.round((Number(c.montoPagado) || 0) * 100) / 100);
    const faltaCargo = Math.max(0, Math.round((totalCargo - yaPagado) * 100) / 100);

    if (faltaCargo <= 0.001) {
      c.estadoPago = 'pagado';
      c.metodoPago = metodo;
      marcarVentaGlobalPagada(c);
      return;
    }

    if (montoRestante > 0.001) {
      const aplicado = Math.min(montoRestante, faltaCargo);
      montoParaBar = Math.round((montoParaBar + aplicado) * 100) / 100;
      montoRestante = Math.max(0, Math.round((montoRestante - aplicado) * 100) / 100);
      c.montoPagado = Math.round((yaPagado + aplicado) * 100) / 100;

      if (c.montoPagado >= totalCargo - 0.01 || debitoRestantePostPago <= 0.01) {
        c.estadoPago = 'pagado';
        c.metodoPago = metodo;
        marcarVentaGlobalPagada(c);
      }
    } else if (debitoRestantePostPago <= 0.01) {
      c.estadoPago = 'pagado';
      c.metodoPago = metodo;
      marcarVentaGlobalPagada(c);
    }
  });

  // Respaldo: si el saldo de la habitación quedó en $0.00, asegurar que cualquier venta pendiente de esta habitación en ventasBar quede pagada
  if (debitoRestantePostPago <= 0.01 && typeof ventasBar !== 'undefined' && Array.isArray(ventasBar)) {
    ventasBar.forEach(v => {
      if (
        v &&
        v.estadoPago !== 'pagado' &&
        String(v.habitacionId) === String(hab.id) &&
        (!hab.fechaIngreso || !v.fecha || v.fecha >= hab.fechaIngreso)
      ) {
        if (montoRestante > 0.001) {
          const aplicadoFallback = Math.min(montoRestante, Math.max(0, Number(v.total || 0)));
          montoParaBar = Math.round((montoParaBar + aplicadoFallback) * 100) / 100;
          montoRestante = Math.max(0, Math.round((montoRestante - aplicadoFallback) * 100) / 100);
        }
        v.estadoPago = 'pagado';
        v.metodoPago = metodo;
        ventasActualizadas++;
      }
    });
  }

  if (ventasActualizadas > 0 && typeof guardarStorage === 'function') {
    guardarStorage('ventas_bar', ventasBar, true);
  }

  const montoParaHotel = Math.max(0, Math.round((Number(montoCobrado) - montoParaBar) * 100) / 100);
  return { montoParaBar, montoParaHotel, ventasBarActualizadas: ventasActualizadas };
}

function confirmarGuardarAbonoReserva() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const saldoMax = Math.max(0, Number(hab.debito || hab.tarifa || 0));

  const inpMonto = document.getElementById('abono-monto-input');
  const resMonto = ValidadorHotelNorte.sanitizarMonto(inpMonto?.value, 0.01, 5000);

  if (!resMonto.valido) {
    UIModal.aviso({
      titulo: 'Monto de Abono Inválido',
      mensaje: resMonto.error,
      tipo: 'alerta'
    });
    return;
  }

  const valor = resMonto.valor;
  if (saldoMax > 0 && valor > (saldoMax + 0.01)) {
    UIModal.aviso({
      titulo: 'Abono Superior al Saldo',
      mensaje: `El monto a abonar ($${valor.toFixed(2)}) excede el saldo pendiente actual ($${saldoMax.toFixed(2)}). Ingrese un valor menor o igual al saldo.`,
      tipo: 'alerta'
    });
    return;
  }

  const metodoRaw = document.getElementById('abono-metodo-pago')?.value || 'Efectivo';
  const metodosValidos = ['Efectivo', 'Transferencia', 'Datafast'];
  const metodo = metodosValidos.includes(metodoRaw) ? metodoRaw : 'Efectivo';

  const obsRaw = document.getElementById('abono-obs-input')?.value || '';
  const resObs = ValidadorHotelNorte.sanitizarTexto(obsRaw, 0, 100);
  const obs = resObs.texto;

  hab.pagado = Math.round(((hab.pagado || 0) + valor) * 100) / 100;
  hab.debito = Math.max(0, Math.round(((hab.debito || 0) - valor) * 100) / 100);

  // Liquidar cargos pendientes del Bar y asignar la parte correspondiente a Caja Bar (no a Caja Hotel)
  const desglosePago = liquidarCargosBarPendientesEnPago(hab, valor, metodo, hab.debito);

  if (obs && hab.huesped) {
    hab.huesped.obs = (hab.huesped.obs ? hab.huesped.obs + ' · ' : '') + `Abono $${valor.toFixed(2)} (${metodo}: ${obs})`;
  }

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'ABONO', `$${valor.toFixed(2)} (${metodo})`);
  }
  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    obtenerRegistrosLinkedEstancia(hab).forEach(({ hab: hDia }) => {
      if (hDia !== hab) {
        hDia.pagado = hab.pagado;
        hDia.debito = hab.debito;
        hDia.cargosBar = Array.isArray(hab.cargosBar) ? hab.cargosBar.map(c => ({ ...c })) : [];
        if (hab.huesped && hDia.huesped) hDia.huesped.obs = hab.huesped.obs;
        hDia.modificadoPor = hab.modificadoPor || null;
        hDia.horaModificacion = hab.horaModificacion || null;
        hDia.fechaModificacion = hab.fechaModificacion || null;
        hDia.historialCambios = [...(hab.historialCambios || [])];
      }
    });
  }

  if (sesionActiva) {
    sesionActiva.totalDebito = Math.max(0, Math.round(((sesionActiva.totalDebito || 0) - valor) * 100) / 100);
    if (desglosePago.montoParaBar > 0 && typeof registrarIngresoBar === 'function') {
      registrarIngresoBar(desglosePago.montoParaBar, metodo);
    }
    if (desglosePago.montoParaHotel > 0 && typeof registrarIngresoHospedaje === 'function') {
      registrarIngresoHospedaje(desglosePago.montoParaHotel, metodo);
    }
    guardarStorage('sesion_activa', sesionActiva, true);
  }

  const esCobroOcupada = hab.estado === 'ocupada';
  const sufijoCajas = desglosePago.montoParaBar > 0
    ? (desglosePago.montoParaHotel > 0
      ? ` [Caja Bar: $${desglosePago.montoParaBar.toFixed(2)} · Caja Hotel: $${desglosePago.montoParaHotel.toFixed(2)}]`
      : ` [Caja Bar: $${desglosePago.montoParaBar.toFixed(2)}]`)
    : '';
  const detalleAccion = esCobroOcupada
    ? `Hab #${hab.numero} · Cobro de débito $${valor.toFixed(2)} (${metodo})${sufijoCajas} - ${hab.huesped?.nombre || 'Huésped'}${obs ? ' [' + obs + ']' : ''}`
    : `Hab #${hab.numero} · Abono $${valor.toFixed(2)} (${metodo})${sufijoCajas} - ${hab.huesped?.nombre || 'Reserva'}${obs ? ' [' + obs + ']' : ''}`;
  registrarAccion('ABONO', detalleAccion, hab.numero);
  guardarStorage('registros_diarios', registrosDiarios, true);

  cerrarModalAbonoReserva();
  cerrarModalDetalle();
  renderCuadrados();
  if (typeof renderVistaBar === 'function') renderVistaBar();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();

  const detallesCobro = [
    { etiqueta: 'Habitación', valor: '#' + hab.numero },
    { etiqueta: esCobroOcupada ? 'Monto Cobrado' : 'Monto Abonado', valor: '$' + valor.toFixed(2) },
    { etiqueta: 'Método de Pago', valor: metodo }
  ];
  if (desglosePago.montoParaBar > 0) {
    detallesCobro.push({ etiqueta: 'Ingreso a Caja Bar', valor: '$' + desglosePago.montoParaBar.toFixed(2) });
  }
  if (desglosePago.montoParaHotel > 0) {
    detallesCobro.push({ etiqueta: 'Ingreso a Caja Hotel', valor: '$' + desglosePago.montoParaHotel.toFixed(2) });
  }
  detallesCobro.push({ etiqueta: 'Saldo Pendiente', valor: '$' + hab.debito.toFixed(2) });

  UIModal.aviso({
    titulo: esCobroOcupada ? 'Débito Cobrado Exitosamente' : 'Abono Registrado Exitosamente',
    subtitulo: `Habitación #${hab.numero} · Hotel Norte`,
    mensaje: esCobroOcupada
      ? `Se registró el cobro de $${valor.toFixed(2)} (${metodo}) a la Habitación #${hab.numero}. Saldo pendiente: $${hab.debito.toFixed(2)}.`
      : `Se ha registrado el abono de $${valor.toFixed(2)} (${metodo}) a nombre de ${hab.huesped?.nombre || 'el huésped'}.`,
    tipo: 'exito',
    detalles: detallesCobro
  });
}

function cancelarReservaModal() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const nom = hab.huesped?.nombre || 'Huésped Reserva';

  UIModal.confirmar({
    titulo: 'Anulación de Reserva',
    subtitulo: `Habitación #${hab.numero} · Hotel Norte`,
    mensaje: `¿Confirma la anulación de la reserva a nombre de "${nom}" en la Habitación #${hab.numero}?\n\nLa habitación quedará libre y disponible para una nueva reserva o check-in.`,
    textoConfirmar: 'Sí, Anular Reserva',
    tipo: 'alerta',
    onConfirm: () => {
      if (typeof liberarDiasFuturosEstancia === 'function') {
        liberarDiasFuturosEstancia(hab, fechaSeleccionada);
      }
      // Garantizar anulación en TODOS los días de la reserva (incluyendo reservas multi-día o de Booking)
      const estIdAnul = hab.estanciaId || null;
      const codBookingAnul = hab.codigoBooking || null;
      const fechaMinAnul = hab.fechaIngreso && hab.fechaIngreso < fechaSeleccionada ? hab.fechaIngreso : fechaSeleccionada;
      Object.keys(registrosDiarios || {}).forEach(fKey => {
        if (fKey < fechaMinAnul) return;
        const listaDia = registrosDiarios[fKey];
        if (!Array.isArray(listaDia)) return;
        const hDia = listaDia.find(x => Number(x.id) === Number(hab.id));
        if (!hDia || hDia.estado !== 'reservada') return;
        const coincideEst = estIdAnul && hDia.estanciaId === estIdAnul;
        const coincideBook = codBookingAnul && hDia.codigoBooking === codBookingAnul;
        const coincideNombre = !estIdAnul && !codBookingAnul && hDia.huesped && hDia.huesped.nombre === nom;
        if (coincideEst || coincideBook || coincideNombre) {
          hDia.estado = 'libre';
          hDia.esContinuacionEstancia = false;
          hDia.estanciaId = null;
          hDia.huesped = null;
          hDia.noAseo = false;
          hDia.detallePersonas = '';
          hDia.pagado = 0;
          hDia.cargosBar = [];
          hDia.cargosLavanderia = [];
          hDia.cargosPrestamo = [];
          hDia.debito = 0;
          hDia.codigoBooking = null;
          hDia.origenBooking = false;
        }
      });
      registrarAccion('ANULACIÓN RESERVA', 'Hab #' + hab.numero + ' · ' + nom, hab.numero);
      hab.estado = 'libre';
      hab.esContinuacionEstancia = false;
      hab.estanciaId = null;
      hab.huesped = null;
      hab.noAseo = false;
      hab.detallePersonas = '';
      hab.pagado = 0;
      hab.cargosBar = [];
      hab.cargosLavanderia = [];
      hab.cargosPrestamo = [];
      hab.debito = 0;
      hab.codigoBooking = null;
      hab.origenBooking = false;

      // Si proviene de Booking, marcarla como Cancelada en reservasBooking para que no vuelva a re-asignarse sola
      if (typeof reservasBooking !== 'undefined' && Array.isArray(reservasBooking)) {
        let huboCambioBook = false;
        reservasBooking.forEach(rb => {
          const matchCod = codBookingAnul && String(rb.codigoBooking || '') === String(codBookingAnul);
          const matchHabNom = !codBookingAnul && Number(rb.habAsignada) === Number(hab.id) && String(rb.huesped || '').trim().toUpperCase() === String(nom || '').trim().toUpperCase();
          if (matchCod || matchHabNom) {
            rb.estadoBooking = 'Cancelada';
            rb.anuladaManualmente = true;
            huboCambioBook = true;
          }
        });
        if (huboCambioBook) {
          guardarStorage('reservas_booking', reservasBooking, true);
        }
      }

      guardarStorage('registros_diarios', registrosDiarios, true);
      cerrarModalDetalle();
      renderCuadrados();

      UIModal.aviso({
        titulo: 'Reserva Anulada',
        subtitulo: `Habitación #${hab.numero} Disponible`,
        mensaje: `La reserva de "${nom}" fue anulada y la Habitación #${hab.numero} se encuentra libre.`,
        tipo: 'info'
      });
    }
  });
}

function iniciarCheckinDesdeDetalleReserva() {
  if (!habitacionSeleccionada) return false;
  const hab = habitacionSeleccionada;

  const permitidoHoy = typeof esDiaPermitidoCheckinReserva === 'function'
    ? esDiaPermitidoCheckinReserva(hab, fechaSeleccionada)
    : (hab.estado === 'reservada' && fechaSeleccionada === FECHA_HOY && (!hab.fechaIngreso || hab.fechaIngreso <= FECHA_HOY));

  if (!permitidoHoy) {
    const fProg = hab.fechaIngreso || fechaSeleccionada;
    const fProgLeg = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fProg) : fProg;
    const fHoyLeg = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(FECHA_HOY) : FECHA_HOY;
    UIModal.aviso({
      titulo: 'Ingreso Oficial Aún No Habilitado',
      subtitulo: `Habitación #${hab.numero} · Reserva Pendiente`,
      mensaje: `Esta reserva está programada para el ${fProgLeg}.\n\nNo se puede registrar el ingreso antes de la fecha de la reserva (Hoy: ${fHoyLeg}).`,
      tipo: 'alerta'
    });
    return false;
  }

  cerrarModalDetalle();

  abrirModalCheckin(hab, 'checkin');

  if (hab.huesped) {
    if (document.getElementById('cin-nombre')) document.getElementById('cin-nombre').value = hab.huesped.nombre || '';
    if (document.getElementById('cin-cedula')) document.getElementById('cin-cedula').value = hab.huesped.cedula && !hab.huesped.cedula.startsWith('BOOKING-') ? hab.huesped.cedula : '';
    if (document.getElementById('cin-procedencia')) document.getElementById('cin-procedencia').value = hab.huesped.procedencia || '';
    if (document.getElementById('cin-telefono')) document.getElementById('cin-telefono').value = hab.huesped.telefono || '';
    if (document.getElementById('cin-obs')) document.getElementById('cin-obs').value = hab.huesped.obs || hab.observacionesHuesped || '';
    if (document.getElementById('cin-noches')) document.getElementById('cin-noches').value = String(hab.noches || 1);
    const ad = Number(hab.adultos ?? hab.numHuespedes ?? hab.capacidad ?? 1);
    const ni = Number(hab.ninos ?? 0);
    if (document.getElementById('cin-adultos')) document.getElementById('cin-adultos').value = String(ad);
    if (document.getElementById('cin-ninos')) document.getElementById('cin-ninos').value = String(ni);
    if (document.getElementById('cin-num-huespedes')) document.getElementById('cin-num-huespedes').value = String(ad + ni);
    if (document.getElementById('cin-no-aseo')) document.getElementById('cin-no-aseo').checked = Boolean(hab.noAseo);
    if (typeof actualizarEstadoCheckAseoCin === 'function') actualizarEstadoCheckAseoCin();
    if (typeof recalcularPersonasCin === 'function') recalcularPersonasCin();
    if (hab.vieneConCarro && hab.placa) {
      if (document.getElementById('cin-carro-si')) document.getElementById('cin-carro-si').checked = true;
      if (document.getElementById('cin-carro-no')) document.getElementById('cin-carro-no').checked = false;
      if (typeof toggleCampoPlacaCin === 'function') toggleCampoPlacaCin(true);
      if (document.getElementById('cin-placa')) document.getElementById('cin-placa').value = hab.placa;
    }
    if (typeof recalcularEstadiaCin === 'function') recalcularEstadiaCin(true);
    calcularDebitoCin();
  }
}

function actualizarPanelAjusteTarifaCambioHab() {
  const modo = document.getElementById('rehab-modo-tarifa')?.value || 'mantener';
  const wrap = document.getElementById('rehab-ajuste-valor-wrap');
  const esModificar = modo === 'modificar';
  if (wrap) {
    wrap.classList.toggle('is-collapsed', !esModificar);
    if (typeof wrap.setAttribute === 'function') wrap.setAttribute('aria-hidden', esModificar ? 'false' : 'true');
  }
  if (esModificar) {
    actualizarPreviewAjusteCambioHab();
    setTimeout(() => document.getElementById('rehab-ajuste-monto')?.focus(), 120);
  }
}

function seleccionarTipoAjusteCambioHab(tipo) {
  const esDev = tipo === 'devolucion';
  const inpTipo = document.getElementById('rehab-ajuste-tipo');
  if (inpTipo) inpTipo.value = esDev ? 'devolucion' : 'recargo';

  const btnRec = document.getElementById('btn-rehab-tipo-recargo');
  const btnDev = document.getElementById('btn-rehab-tipo-devolucion');
  if (btnRec) {
    btnRec.className = !esDev
      ? 'py-2 px-2.5 rounded-lg text-xs font-bold border border-emerald-500/70 bg-emerald-950/75 text-emerald-200 transition cursor-pointer'
      : 'py-2 px-2.5 rounded-lg text-xs font-bold border border-slate-600 bg-slate-900/75 text-slate-300 hover:text-white transition cursor-pointer';
  }
  if (btnDev) {
    btnDev.className = esDev
      ? 'py-2 px-2.5 rounded-lg text-xs font-bold border border-rose-500/70 bg-rose-950/75 text-rose-200 transition cursor-pointer'
      : 'py-2 px-2.5 rounded-lg text-xs font-bold border border-slate-600 bg-slate-900/75 text-slate-300 hover:text-white transition cursor-pointer';
  }

  const lbl = document.getElementById('rehab-ajuste-monto-lbl');
  if (lbl) lbl.innerText = esDev ? 'Valor a mermar / devolver ($ USD)' : 'Valor a recargar ($ USD)';

  const cobroWrap = document.getElementById('rehab-ajuste-cobro-wrap');
  if (cobroWrap) {
    cobroWrap.classList.toggle('is-collapsed', esDev);
    if (typeof cobroWrap.setAttribute === 'function') cobroWrap.setAttribute('aria-hidden', esDev ? 'true' : 'false');
  }
  actualizarPreviewAjusteCambioHab();
}

function actualizarPreviewAjusteCambioHab() {
  const hab = habitacionSeleccionada;
  const preview = document.getElementById('rehab-ajuste-preview');
  const cobroAhora = Boolean(document.getElementById('rehab-cobro-ahora')?.checked);
  const metWrap = document.getElementById('rehab-ajuste-metodo-wrap');
  if (metWrap) {
    metWrap.classList.toggle('is-collapsed', !cobroAhora);
    if (typeof metWrap.setAttribute === 'function') metWrap.setAttribute('aria-hidden', cobroAhora ? 'false' : 'true');
  }
  if (!preview || !hab) return;

  const tipo = document.getElementById('rehab-ajuste-tipo')?.value || 'recargo';
  const monto = Math.max(0, Math.round((parseFloat(document.getElementById('rehab-ajuste-monto')?.value) || 0) * 100) / 100);
  const pagAct = Number(hab.pagado || 0);
  const debAct = Number(hab.debito || 0);

  if (monto <= 0) {
    preview.innerText = 'Ingrese el monto del ajuste para ver el resultado.';
    return;
  }

  if (tipo === 'recargo') {
    if (cobroAhora) {
      preview.innerText = `Recargo +$${monto.toFixed(2)} cobrado ahora · Nuevo Pagado: $${(pagAct + monto).toFixed(2)} · Débito: $${debAct.toFixed(2)}`;
    } else {
      preview.innerText = `Recargo +$${monto.toFixed(2)} a cuenta · Pagado: $${pagAct.toFixed(2)} · Nuevo Débito: $${(debAct + monto).toFixed(2)}`;
    }
  } else {
    const descDeb = Math.min(debAct, monto);
    const devEfectivo = Math.round((monto - descDeb) * 100) / 100;
    const nuevoPag = Math.max(0, Math.round((pagAct - devEfectivo) * 100) / 100);
    const nuevoDeb = Math.max(0, Math.round((debAct - descDeb) * 100) / 100);
    if (devEfectivo > pagAct + 0.001) {
      preview.innerText = `El monto a devolver ($${devEfectivo.toFixed(2)}) supera lo pagado por el huésped ($${pagAct.toFixed(2)}).`;
    } else if (devEfectivo > 0) {
      preview.innerText = `Devolución desde Caja Hotel: -$${devEfectivo.toFixed(2)} · Pagado: $${nuevoPag.toFixed(2)} · Débito: $${nuevoDeb.toFixed(2)}`;
    } else {
      preview.innerText = `Descuento al débito: -$${descDeb.toFixed(2)} · Pagado: $${pagAct.toFixed(2)} · Nuevo Débito: $${nuevoDeb.toFixed(2)}`;
    }
  }
}

function abrirModalCambiarHab() {
  if (!habitacionSeleccionada) return;
  const habActual = habitacionSeleccionada;
  const habsDia = obtenerHabitacionesDia(fechaSeleccionada);

  const badgeHab = document.getElementById('rehab-hab-actual-badge');
  if (badgeHab) badgeHab.innerText = '#' + habActual.numero;

  const descHab = document.getElementById('rehab-hab-actual-desc');
  if (descHab) descHab.innerText = `Hab #${habActual.numero} (${habActual.pisoCorto} · ${habActual.tipo} ${habActual.capacidad}p)`;

  const titNom = document.getElementById('rehab-titular-nombre');
  if (titNom) titNom.innerText = habActual.huesped?.nombre || 'Reserva Pendiente';

  const fEst = document.getElementById('rehab-fecha-estadia');
  if (fEst) fEst.innerText = fechaSeleccionada;

  const esOcupada = habActual.estado === 'ocupada';
  const nochesTransferir = esOcupada
    ? Math.max(
        1,
        (typeof diffDiasISO === 'function' && habActual.huesped?.fechaSalida)
          ? diffDiasISO(fechaSeleccionada, habActual.huesped.fechaSalida)
          : (Number(habActual.noches) || 1)
      )
    : (habActual.origenBooking
        ? (reservasBooking.find(r => String(r.codigoBooking) === String(habActual.codigoBooking))?.noches || 1)
        : Math.max(1, Number(habActual.noches) || 1));

  const tarifaWrap = document.getElementById('rehab-tarifa-ajuste-wrap');
  const selModoTarifa = document.getElementById('rehab-modo-tarifa');
  const btnConf = document.getElementById('rehab-btn-confirmar');
  if (tarifaWrap) tarifaWrap.classList.toggle('hidden', !esOcupada);
  if (selModoTarifa) selModoTarifa.value = 'mantener';
  const inpAjMonto = document.getElementById('rehab-ajuste-monto');
  if (inpAjMonto) inpAjMonto.value = '';
  const radDeb = document.getElementById('rehab-cobro-debito');
  const radAho = document.getElementById('rehab-cobro-ahora');
  if (radDeb) radDeb.checked = true;
  if (radAho) radAho.checked = false;
  seleccionarTipoAjusteCambioHab('recargo');
  actualizarPanelAjusteTarifaCambioHab();

  if (btnConf) {
    btnConf.innerHTML = `<svg class="w-4 h-4 text-purple-200" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg> ${esOcupada ? 'Trasladar Habitación' : 'Reasignar Habitación'}`;
  }

  const origWrap = document.getElementById('rehab-origen-wrap');
  const origDesc = document.getElementById('rehab-origen-desc');
  if (origWrap) origWrap.classList.toggle('hidden', !habActual.origenBooking);
  if (origDesc) origDesc.innerText = habActual.origenBooking ? `Booking.com (Reserva #${habActual.codigoBooking || ''})` : 'Reserva Directa PMS';

  const selectEl = document.getElementById('rehab-select-nueva-hab');
  if (selectEl) {
    const catalogoBase = typeof obtenerHabitacionesConfig === 'function' ? obtenerHabitacionesConfig() : DISTRIBUCION_HOTEL_NORTE;
    const catalogoHabs = [...catalogoBase].sort((a, b) => {
      const nA = parseInt(String(a?.numero || '0').replace(/\D/g, ''), 10) || 0;
      const nB = parseInt(String(b?.numero || '0').replace(/\D/g, ''), 10) || 0;
      return nA - nB || String(a?.numero || '').localeCompare(String(b?.numero || ''));
    });
    selectEl.innerHTML = catalogoHabs.map(d => {
      const hEstado = habsDia.find(x => x.id === d.id);
      const esMisma = d.id === habActual.id;
      let estadoTxt = '';
      let disabled = '';

      if (esMisma) {
        estadoTxt = ' [Habitación Actual]';
        disabled = 'disabled';
      } else if (hEstado && hEstado.estado === 'ocupada') {
        estadoTxt = ' [Ocupada]';
        disabled = 'disabled';
      } else if (hEstado && hEstado.estado === 'reservada') {
        estadoTxt = ` [Reservada · ${hEstado.huesped?.nombre ? hEstado.huesped.nombre.slice(0, 16) : 'Pre-asignada'}]`;
        disabled = 'disabled';
      } else if (hEstado && (hEstado.estado === 'sucia' || (fechaSeleccionada === FECHA_HOY && hEstado.pendienteLimpieza === true))) {
        estadoTxt = ' [Sucia]';
        disabled = 'disabled';
      } else if (nochesTransferir > 1) {
        const dispFut = (typeof ValidadorHotelNorte !== 'undefined' && typeof ValidadorHotelNorte.verificarDisponibilidadEstadia === 'function')
          ? ValidadorHotelNorte.verificarDisponibilidadEstadia(d.id, fechaSeleccionada, nochesTransferir, habActual.codigoBooking)
          : { disponible: true };
        if (!dispFut.disponible) {
          const fConfRaw = dispFut.nocheConflicto || '';
          const fConf = typeof formatearFechaCortaDMY === 'function' && fConfRaw
            ? formatearFechaCortaDMY(fConfRaw)
            : fConfRaw;
          const hConf = dispFut.huespedConflicto ? String(dispFut.huespedConflicto).slice(0, 18) : 'otro huésped';
          estadoTxt = ` [Se queda ${nochesTransferir}n · Ocupada el ${fConf} por ${hConf}]`;
          disabled = 'disabled';
        }
      }

      return `<option value="${d.id}" ${disabled}>Habitación ${d.numero} · ${d.tipo}${estadoTxt}</option>`;
    }).join('');

    const primerLibre = catalogoHabs.find(d => {
      if (d.id === habActual.id) return false;
      const h = habsDia.find(x => x.id === d.id);
      if (h && (h.estado !== 'libre' || (fechaSeleccionada === FECHA_HOY && h.pendienteLimpieza === true))) return false;
      const dispFut = (typeof ValidadorHotelNorte !== 'undefined' && typeof ValidadorHotelNorte.verificarDisponibilidadEstadia === 'function')
        ? ValidadorHotelNorte.verificarDisponibilidadEstadia(d.id, fechaSeleccionada, nochesTransferir, habActual.codigoBooking)
        : { disponible: true };
      return dispFut.disponible;
    });
    if (primerLibre) {
      selectEl.value = String(primerLibre.id);
    }
  }

  document.getElementById('modal-cambiar-hab')?.classList.remove('hidden');
}

function abrirCambioHabitacionDirecto(habId) {
  if (!sesionActiva || !sesionActiva.empleado) {
    if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();
    return false;
  }
  const habsDia = obtenerHabitacionesDia(fechaSeleccionada);
  const hab = habsDia.find(h => Number(h.id) === Number(habId));
  if (!hab || (hab.estado !== 'ocupada' && hab.estado !== 'reservada')) return false;
  habitacionSeleccionada = hab;
  abrirModalCambiarHab();
  return true;
}

function cambiarHabitacionDesdeDetalleReserva() {
  abrirModalCambiarHab();
}

function cerrarModalCambiarHab() {
  document.getElementById('modal-cambiar-hab')?.classList.add('hidden');
}

function ejecutarCambioHabitacionActiva(habActual, nuevoId, fechaCambio = fechaSeleccionada, modoTarifa = 'mantener', ajusteValor = null) {
  if (!habActual || habActual.estado !== 'ocupada') return null;
  const fechaRef = fechaCambio || fechaSeleccionada || FECHA_HOY;
  const destId = parseInt(nuevoId, 10);
  if (!destId || !esHabitacionValidaHotelNorte(destId) || destId === habActual.id) {
    UIModal.aviso({
      titulo: 'Selección No Válida',
      mensaje: 'Seleccione una habitación disponible distinta a la actual.',
      tipo: 'alerta'
    });
    return null;
  }

  const habsDia = obtenerHabitacionesDia(fechaRef);
  const habOrigen = habsDia.find(h => h.id === habActual.id) || habActual;
  const habDestino = habsDia.find(h => h.id === destId);
  const catalogoCfg = typeof obtenerHabitacionesConfig === 'function' ? obtenerHabitacionesConfig() : DISTRIBUCION_HOTEL_NORTE;
  const destinoInfo = catalogoCfg.find(d => d.id === destId);
  const origenInfo = catalogoCfg.find(d => d.id === habOrigen.id);

  if (!habDestino) return null;

  if (habDestino.estado === 'sucia' || (fechaRef === FECHA_HOY && habDestino.pendienteLimpieza === true)) {
    UIModal.aviso({
      titulo: 'Habitación Pendiente de Limpieza',
      mensaje: `La Habitación #${habDestino.numero} está sucia / pendiente de limpieza completa. Márquela como limpiada en «Registrar Actividad» antes de trasladar un huésped allí.`,
      tipo: 'alerta'
    });
    return null;
  }

  let nochesRestantes = 1;
  if (typeof diffDiasISO === 'function' && habOrigen.huesped?.fechaSalida) {
    nochesRestantes = Math.max(1, diffDiasISO(fechaRef, habOrigen.huesped.fechaSalida));
  } else {
    nochesRestantes = Math.max(1, Number(habOrigen.noches) || 1);
  }

  const disp = ValidadorHotelNorte.verificarDisponibilidadEstadia(
    destId,
    fechaRef,
    nochesRestantes,
    habOrigen.codigoBooking
  );
  if (!disp.disponible) {
    UIModal.aviso({
      titulo: 'Conflicto de Disponibilidad',
      mensaje: disp.motivo,
      tipo: 'alerta'
    });
    return null;
  }

  const tarifaOrig = Number(habOrigen.tarifa || 0);
  let tarifaFinal = (modoTarifa === 'nueva' && destinoInfo) ? Number(destinoInfo.tarifa) : tarifaOrig;
  const diffTarifaNueva = modoTarifa === 'nueva' ? (tarifaFinal - tarifaOrig) : 0;
  let nuevoPagado = Math.round((Number(habOrigen.pagado) || 0) * 100) / 100;
  let nuevoDebito = Math.max(0, Math.round(((Number(habOrigen.debito) || 0) + diffTarifaNueva) * 100) / 100);
  let nuevoTotalEstadia = Number(habOrigen.totalEstadia || (nuevoPagado + Number(habOrigen.debito || 0)) || tarifaOrig);
  let ajusteResumenTxt = '';
  let reembolsoCambio = null;
  let ajusteRecargoCambio = null;
  let montoAjusteRecargo = 0;
  let montoDevolverEfectivo = 0;

  if (modoTarifa === 'nueva' && diffTarifaNueva > 0.005) {
    const montoDiff = Math.round(diffTarifaNueva * 100) / 100;
    const horaAjN = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
    const opAjN = typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva?.empleado?.nombre || 'Sistema');
    montoAjusteRecargo = montoDiff;
    nuevoTotalEstadia = Math.round((nuevoTotalEstadia + montoDiff) * 100) / 100;
    ajusteRecargoCambio = {
      id: 'AJC-' + Date.now().toString(36),
      fecha: fechaRef,
      hora: horaAjN,
      tipo: 'recargo',
      monto: montoDiff,
      cobradoAhora: false,
      metodo: 'Débito',
      motivo: `Ajuste por cambio de habitación (#${habOrigen.numero} -> #${habDestino.numero})`,
      operador: opAjN
    };
    ajusteResumenTxt = `Ajuste por cambio de habitación +$${montoDiff.toFixed(2)} a débito`;
  }

  if (modoTarifa === 'modificar' && ajusteValor) {
    const tipoAj = ajusteValor.tipo === 'devolucion' ? 'devolucion' : 'recargo';
    const montoAj = Math.round((parseFloat(ajusteValor.monto) || 0) * 100) / 100;
    if (!Number.isFinite(montoAj) || montoAj <= 0) {
      UIModal.aviso({
        titulo: 'Valor de Ajuste Requerido',
        mensaje: 'Ingrese un monto mayor a $0.00 para el recargo o devolución al cambiar de habitación.',
        tipo: 'alerta'
      });
      return null;
    }

    if (tipoAj === 'recargo') {
      const cobradoAhora = Boolean(ajusteValor.cobradoAhora);
      const metAj = ajusteValor.metodoPago === 'Transferencia' ? 'Transferencia' : 'Efectivo';
      const horaAj = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
      const opAj = typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva?.empleado?.nombre || 'Sistema');
      montoAjusteRecargo = montoAj;
      nuevoTotalEstadia = Math.round((nuevoTotalEstadia + montoAj) * 100) / 100;
      ajusteRecargoCambio = {
        id: 'AJC-' + Date.now().toString(36),
        fecha: fechaRef,
        hora: horaAj,
        tipo: 'recargo',
        monto: montoAj,
        cobradoAhora,
        metodo: cobradoAhora ? metAj : 'Débito',
        motivo: `Ajuste por cambio de habitación (#${habOrigen.numero} -> #${habDestino.numero})`,
        operador: opAj
      };
      if (cobradoAhora) {
        nuevoPagado = Math.round((nuevoPagado + montoAj) * 100) / 100;
        if (typeof registrarIngresoHospedaje === 'function') {
          registrarIngresoHospedaje(montoAj, metAj);
        }
        ajusteResumenTxt = `Ajuste por cambio de habitación +$${montoAj.toFixed(2)} cobrado (${metAj})`;
      } else {
        nuevoDebito = Math.round((nuevoDebito + montoAj) * 100) / 100;
        if (sesionActiva) {
          sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + montoAj) * 100) / 100;
        }
        ajusteResumenTxt = `Ajuste por cambio de habitación +$${montoAj.toFixed(2)} a débito`;
      }
    } else {
      const descDeb = Math.min(nuevoDebito, montoAj);
      montoDevolverEfectivo = Math.round((montoAj - descDeb) * 100) / 100;
      if (montoDevolverEfectivo > nuevoPagado + 0.001) {
        UIModal.aviso({
          titulo: 'Devolución Excede lo Pagado',
          mensaje: `No puede devolver $${montoDevolverEfectivo.toFixed(2)} porque el huésped solo ha pagado $${nuevoPagado.toFixed(2)}.`,
          tipo: 'alerta'
        });
        return null;
      }
      if (montoDevolverEfectivo > 0 && typeof obtenerEfectivoEnCaja === 'function') {
        const efDisp = obtenerEfectivoEnCaja('hospedaje');
        if (montoDevolverEfectivo > efDisp + 0.001) {
          UIModal.aviso({
            titulo: 'Fondos Insuficientes en Caja Hotel',
            mensaje: `Solo dispone de $${efDisp.toFixed(2)} en Caja Hotel para realizar la devolución de $${montoDevolverEfectivo.toFixed(2)}.`,
            tipo: 'alerta'
          });
          return null;
        }
      }

      nuevoDebito = Math.max(0, Math.round((nuevoDebito - descDeb) * 100) / 100);
      nuevoPagado = Math.max(0, Math.round((nuevoPagado - montoDevolverEfectivo) * 100) / 100);
      nuevoTotalEstadia = Math.max(0, Math.round((nuevoTotalEstadia - montoAj) * 100) / 100);
      if (descDeb > 0 && sesionActiva) {
        sesionActiva.totalDebito = Math.max(0, Math.round(((sesionActiva.totalDebito || 0) - descDeb) * 100) / 100);
      }
      if (montoDevolverEfectivo > 0) {
        if (typeof registrarEgresoHospedaje === 'function') {
          registrarEgresoHospedaje(montoDevolverEfectivo);
        }
        if (sesionActiva) {
          sesionActiva.totalReembolsos = Math.round(((sesionActiva.totalReembolsos || 0) + montoDevolverEfectivo) * 100) / 100;
        }
        const horaDev = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
        const opDev = typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva?.empleado?.nombre || 'Sistema');
        reembolsoCambio = {
          id: 'REEM-' + Date.now().toString(36),
          fecha: fechaRef,
          hora: horaDev,
          monto: montoDevolverEfectivo,
          metodo: 'Efectivo',
          motivo: `Ajuste por cambio de habitación (#${habOrigen.numero} -> #${habDestino.numero})`,
          operador: opDev
        };
      }
      ajusteResumenTxt = montoDevolverEfectivo > 0
        ? `Reducción -$${montoAj.toFixed(2)} (Devolución Caja Hotel: -$${montoDevolverEfectivo.toFixed(2)})`
        : `Descuento a débito: -$${descDeb.toFixed(2)}`;
    }
  }

  if (typeof liberarDiasFuturosEstancia === 'function') {
    liberarDiasFuturosEstancia(habOrigen, fechaRef);
  }

  habDestino.estado = 'ocupada';
  habDestino.huesped = habOrigen.huesped
    ? { ...habOrigen.huesped, fechaCambioHabitacion: fechaRef, habitacionAnterior: habOrigen.numero }
    : null;
  habDestino.noches = nochesRestantes;
  habDestino.fechaIngreso = fechaRef;
  habDestino.fechaSalida = typeof sumarDiasISO === 'function' ? sumarDiasISO(fechaRef, nochesRestantes) : nextDay(fechaRef);
  habDestino.adultos = habOrigen.adultos !== undefined ? habOrigen.adultos : (habOrigen.numHuespedes || 1);
  habDestino.ninos = Number(habOrigen.ninos || 0);
  habDestino.numHuespedes = habOrigen.numHuespedes || (Number(habDestino.adultos) + habDestino.ninos);
  habDestino.detallePersonas = habOrigen.detallePersonas || '';
  habDestino.vieneConCarro = Boolean(habOrigen.vieneConCarro);
  habDestino.placa = habOrigen.placa || '';
  habDestino.observacionesHuesped = habOrigen.observacionesHuesped || '';
  habDestino.horaEntrada = habOrigen.horaEntrada || habOrigen.horaRegistro || null;
  habDestino.horaPago = habOrigen.horaPago || habOrigen.horaRegistro || null;
  habDestino.tarifa = tarifaFinal;
  habDestino.totalEstadia = nuevoTotalEstadia;
  habDestino.pagado = nuevoPagado;
  habDestino.debito = nuevoDebito;
  habDestino.metodoPago = habOrigen.metodoPago || null;
  habDestino.nota = habOrigen.nota || '';
  habDestino.controles = Number(habOrigen.controles || 0);
  habDestino.toallas = Number(habOrigen.toallas || 0);
  habDestino.toallasPorDia = habOrigen.toallasPorDia ? { ...habOrigen.toallasPorDia } : {};
  habDestino.noAseo = Boolean(habOrigen.noAseo);
  habDestino.noLlegoADormir = Boolean(habOrigen.noLlegoADormir);
  habDestino.estadoRevisionAusencia = habOrigen.estadoRevisionAusencia || '';
  habDestino.facturaEmitida = habOrigen.facturaEmitida || null;
  habDestino.cargosBar = [...(habOrigen.cargosBar || [])];
  habDestino.cargosLavanderia = [...(habOrigen.cargosLavanderia || [])];
  habDestino.cargosPrestamo = [...(habOrigen.cargosPrestamo || [])];
  habDestino.reembolsos = [...(habOrigen.reembolsos || []), ...(reembolsoCambio ? [reembolsoCambio] : [])];
  habDestino.totalReembolsado = Math.round((Number(habOrigen.totalReembolsado || 0) + montoDevolverEfectivo) * 100) / 100;
  habDestino.ajustesCambioHab = [...(habOrigen.ajustesCambioHab || []), ...(ajusteRecargoCambio ? [ajusteRecargoCambio] : [])];
  habDestino.totalAjustesCambio = Math.round((Number(habOrigen.totalAjustesCambio || 0) + montoAjusteRecargo) * 100) / 100;
  habDestino.pendienteLimpieza = false;
  habDestino.limpiezaCompletadaHoy = false;
  habDestino.registradoPor = habOrigen.registradoPor || (typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : 'Sin Operador');
  habDestino.turnoRegistro = habOrigen.turnoRegistro || null;
  habDestino.horaRegistro = habOrigen.horaRegistro || null;
  habDestino.historialCambios = [...(habOrigen.historialCambios || [])];
  habDestino.origenBooking = Boolean(habOrigen.origenBooking);
  habDestino.codigoBooking = habOrigen.codigoBooking || null;

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(habDestino, 'CAMBIO HAB', `Traslado desde Hab #${habOrigen.numero} (${nochesRestantes} noche(s) desde ${fechaRef})${ajusteResumenTxt ? ' · ' + ajusteResumenTxt : ''}`);
  }

  const operadorCambio = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva?.empleado?.nombre || 'Sistema');
  const horaCambio = typeof obtenerHoraLocalActual === 'function'
    ? obtenerHoraLocalActual()
    : formatHora(new Date());

  if (!Array.isArray(habOrigen.estanciasPasadas)) habOrigen.estanciasPasadas = [];
  habOrigen.estanciasPasadas.push({
    huesped: habOrigen.huesped?.nombre || 'Huésped',
    cedula: habOrigen.huesped?.cedula || '-',
    procedencia: habOrigen.huesped?.procedencia || '-',
    telefono: habOrigen.huesped?.telefono || '-',
    numHuespedes: habOrigen.numHuespedes || ((Number(habOrigen.adultos) || 1) + (Number(habOrigen.ninos) || 0)),
    adultos: Number(habOrigen.adultos || 1),
    ninos: Number(habOrigen.ninos || 0),
    noches: Number(habOrigen.noches || 1),
    tarifa: 0,
    pagado: 0,
    debito: 0,
    estadoEstancia: 'cambio_habitacion',
    habitacionDestino: habDestino.numero,
    observaciones: `Traslado activo hacia Hab #${habDestino.numero} (${fechaRef})`,
    controlesEntrada: Number(habOrigen.controles || 0),
    toallasEntrada: Number(habOrigen.toallas || 0),
    controlesSalida: 0,
    toallasSalida: 0,
    toallasPorDia: habOrigen.toallasPorDia ? { ...habOrigen.toallasPorDia } : {},
    horaEntrada: habOrigen.horaEntrada || habOrigen.horaRegistro || '-',
    horaPago: habOrigen.horaPago || habOrigen.horaRegistro || '-',
    noAseo: Boolean(habOrigen.noAseo),
    noLlegoADormir: Boolean(habOrigen.noLlegoADormir),
    estadoRevisionAusencia: habOrigen.estadoRevisionAusencia || '',
    registradoPor: habOrigen.registradoPor || 'Sin Operador',
    salidaRegistradaPor: operadorCambio,
    horaSalida: horaCambio,
    modificadoPor: habOrigen.modificadoPor || null,
    historialCambios: [...(habOrigen.historialCambios || [])],
    cargosBar: [],
    cargosLavanderia: [],
    cargosPrestamo: [],
    reembolsos: [],
    totalReembolsado: 0
  });

  habOrigen.estado = 'libre';
  habOrigen.pendienteLimpieza = true;
  habOrigen.limpiezaCompletadaHoy = false;
  habOrigen.ultimaSalidaParaLimpieza = horaCambio;
  habOrigen.aseoRealizadoHoy = false;
  habOrigen.huesped = null;
  habOrigen.noches = 1;
  habOrigen.tarifa = origenInfo ? Number(origenInfo.tarifa) : tarifaOrig;
  habOrigen.pagado = 0;
  habOrigen.debito = 0;
  habOrigen.metodoPago = null;
  habOrigen.nota = '';
  habOrigen.controles = 0;
  habOrigen.toallas = 0;
  habOrigen.toallasPorDia = {};
  habOrigen.noAseo = false;
  habOrigen.noLlegoADormir = false;
  habOrigen.estadoRevisionAusencia = '';
  habOrigen.facturaEmitida = null;
  habOrigen.cargosBar = [];
  habOrigen.cargosLavanderia = [];
  habOrigen.cargosPrestamo = [];
  habOrigen.reembolsos = [];
  habOrigen.totalReembolsado = 0;
  habOrigen.ajustesCambioHab = [];
  habOrigen.totalAjustesCambio = 0;
  habOrigen.registradoPor = null;
  habOrigen.turnoRegistro = null;
  habOrigen.horaRegistro = null;
  habOrigen.modificadoPor = null;
  habOrigen.horaModificacion = null;
  habOrigen.fechaModificacion = null;
  habOrigen.historialCambios = [];
  habOrigen.codigoBooking = null;
  habOrigen.origenBooking = false;

  if (typeof sincronizarEstanciaMultiDia === 'function') {
    sincronizarEstanciaMultiDia(habDestino, fechaRef, nochesRestantes);
  }

  registrarAccion(
    'CAMBIO HABITACION',
    `Traslado activo: Hab #${habOrigen.numero} -> #${habDestino.numero} (${habDestino.huesped?.nombre || 'Huésped'}) · ${nochesRestantes} noche(s) desde ${fechaRef}${ajusteResumenTxt ? ' · ' + ajusteResumenTxt : ''}`,
    habDestino.numero
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (sesionActiva) guardarStorage('sesion_activa', sesionActiva, true);
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();

  if (typeof cerrarModalCambiarHab === 'function') cerrarModalCambiarHab();
  if (typeof cerrarModalDetalle === 'function') cerrarModalDetalle();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Cambio de Habitación Realizado',
    subtitulo: `Fecha de traslado: ${fechaRef} · ${nochesRestantes} noche(s) restantes`,
    mensaje: `El huésped "${habDestino.huesped?.nombre || 'Huésped'}" fue trasladado de la Hab #${habOrigen.numero} a la Hab #${habDestino.numero}.${ajusteResumenTxt ? ' ' + ajusteResumenTxt + '.' : ''}`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Habitación Anterior (Pendiente limpieza)', valor: '#' + habOrigen.numero },
      { etiqueta: 'Nueva Habitación Activa', valor: `#${habDestino.numero} (${destinoInfo ? destinoInfo.piso : '-'})` },
      ...(ajusteResumenTxt ? [{ etiqueta: 'Ajuste de Valor', valor: ajusteResumenTxt }] : [{ etiqueta: 'Tarifa Aplicada', valor: `$${Number(tarifaFinal).toFixed(2)}` }]),
      { etiqueta: 'Pagado / Saldo', valor: `$${Number(habDestino.pagado).toFixed(2)} / $${Number(habDestino.debito).toFixed(2)}` }
    ]
  });

  return habDestino;
}

function confirmarReasignarHabitacion() {
  if (!habitacionSeleccionada) return;
  const habActual = habitacionSeleccionada;
  const selectEl = document.getElementById('rehab-select-nueva-hab');
  const nuevoId = parseInt(selectEl?.value, 10);

  if (!nuevoId || !esHabitacionValidaHotelNorte(nuevoId) || nuevoId === habActual.id) {
    UIModal.aviso({
      titulo: 'Selección No Válida',
      mensaje: 'Por favor seleccione una habitación disponible diferente en la lista desplegable.',
      tipo: 'alerta'
    });
    return;
  }

  if (habActual.estado === 'ocupada') {
    const modoRaw = document.getElementById('rehab-modo-tarifa')?.value || 'mantener';
    const modoTarifa = (modoRaw === 'modificar' || modoRaw === 'nueva') ? modoRaw : 'mantener';
    let ajusteValor = null;
    if (modoTarifa === 'modificar') {
      ajusteValor = {
        tipo: document.getElementById('rehab-ajuste-tipo')?.value === 'devolucion' ? 'devolucion' : 'recargo',
        monto: parseFloat(document.getElementById('rehab-ajuste-monto')?.value) || 0,
        cobradoAhora: Boolean(document.getElementById('rehab-cobro-ahora')?.checked),
        metodoPago: document.getElementById('rehab-ajuste-metodo')?.value || 'Efectivo'
      };
    }
    ejecutarCambioHabitacionActiva(habActual, nuevoId, fechaSeleccionada, modoTarifa, ajusteValor);
    return;
  }

  const destinoInfo = DISTRIBUCION_HOTEL_NORTE.find(d => d.id === nuevoId);
  const habsDia = obtenerHabitacionesDia(fechaSeleccionada);
  const habDestino = habsDia.find(h => h.id === nuevoId);

  const nochesReserva = habActual.origenBooking
    ? (reservasBooking.find(r => String(r.codigoBooking) === String(habActual.codigoBooking))?.noches || 1)
    : 1;

  const disp = ValidadorHotelNorte.verificarDisponibilidadEstadia(
    nuevoId,
    fechaSeleccionada,
    nochesReserva,
    habActual.codigoBooking
  );

  if (!disp.disponible) {
    UIModal.aviso({
      titulo: 'Conflicto de Disponibilidad en Habitación',
      mensaje: disp.motivo,
      tipo: 'alerta'
    });
    return;
  }

  if (habActual.codigoBooking) {
    cambiarHabitacionReservaBooking(habActual.codigoBooking, nuevoId);
  } else {
    if (habDestino) {
      habDestino.estado = 'reservada';
      habDestino.huesped = { ...habActual.huesped };
      habDestino.pagado = habActual.pagado;
      habDestino.debito = habActual.debito;
      habDestino.registradoPor = habActual.registradoPor || (typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : 'Sin Operador');
      habDestino.turnoRegistro = habActual.turnoRegistro;
      habDestino.horaRegistro = habActual.horaRegistro;
      habDestino.historialCambios = [...(habActual.historialCambios || [])];
      if (typeof registrarCambioHabitacion === 'function') {
        registrarCambioHabitacion(habDestino, 'CAMBIO HAB', `De Hab #${habActual.numero} a #${habDestino.numero}`);
      }
      habDestino.origenBooking = false;
      habDestino.codigoBooking = null;
    }

    habActual.estado = 'libre';
    habActual.huesped = null;
    habActual.pagado = 0;
    habActual.debito = 0;
    habActual.registradoPor = null;
    habActual.modificadoPor = null;
    habActual.horaModificacion = null;
    habActual.fechaModificacion = null;
    habActual.historialCambios = [];
    habActual.codigoBooking = null;
    habActual.origenBooking = false;

    registrarAccion('CAMBIO HABITACIÓN', `Hab #${habActual.numero} → #${habDestino?.numero || nuevoId} (${habDestino?.huesped?.nombre || 'Reserva'})`, habDestino?.numero || habActual.numero);
    guardarStorage('registros_diarios', registrosDiarios, true);
    renderCuadrados();
  }

  cerrarModalCambiarHab();
  cerrarModalDetalle();

  UIModal.aviso({
    titulo: 'Habitación Reasignada con Éxito',
    subtitulo: `Hotel Norte · Fecha: ${fechaSeleccionada}`,
    mensaje: `La reserva de "${habActual.huesped?.nombre || 'el huésped'}" ha sido pre-asignada a la Habitación #${destinoInfo ? destinoInfo.numero : nuevoId} (${destinoInfo ? destinoInfo.tipo : ''}).`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Habitación Anterior', valor: '#' + habActual.numero },
      { etiqueta: 'Nueva Habitación Asignada', valor: '#' + (destinoInfo ? destinoInfo.numero : nuevoId) + ' (' + (destinoInfo ? destinoInfo.tipo : '') + ')' },
      { etiqueta: 'Ubicación', valor: destinoInfo ? destinoInfo.piso : '—' },
      { etiqueta: 'Tarifa', valor: '$' + (destinoInfo ? Number(destinoInfo.tarifa).toFixed(2) : '—') }
    ]
  });
}
