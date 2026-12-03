/* ==========================================================================
   HOTEL NORTE — PRÉSTAMOS Y PAGOS DE PEDIDOS POR CUENTA DEL HUÉSPED
   Archivo: src/modules/rooms/loan-service.js
   Para huéspedes comerciantes a quienes les llegan pedidos cuando no están:
   el hotel paga el valor al entregarlo y lo carga como débito a la habitación.
   ========================================================================== */

let habitacionPrestamoActual = null;

function abrirModalPrestamoDesdeDetalle() {
  if (!habitacionSeleccionada) return;
  abrirModalPrestamo(habitacionSeleccionada);
}

function abrirModalPrestamo(hab) {
  if (!hab || (hab.estado !== 'ocupada' && hab.estado !== 'reservada')) {
    UIModal.aviso({
      titulo: 'Habitación Sin Huésped',
      mensaje: 'Solo se pueden registrar préstamos o pagos de pedidos en habitaciones ocupadas o reservadas con titular asignado.',
      tipo: 'alerta'
    });
    return;
  }

  habitacionPrestamoActual = hab;

  const badge = document.getElementById('prest-hab-badge');
  if (badge) badge.innerText = '#' + hab.numero;
  const sub = document.getElementById('prest-subtitulo');
  if (sub) sub.innerText = `Habitación #${hab.numero} (${hab.tipo}) · Débito al huésped`;
  const nom = document.getElementById('prest-huesped-nombre');
  if (nom) nom.innerText = hab.huesped?.nombre || 'Huésped Titular';
  const saldoEl = document.getElementById('prest-saldo-actual');
  if (saldoEl) saldoEl.innerText = '$' + Number(hab.debito || 0).toFixed(2);

  const inpMonto = document.getElementById('prest-monto');
  const inpConcepto = document.getElementById('prest-concepto');
  const chkCaja = document.getElementById('prest-descontar-caja');
  if (inpMonto) inpMonto.value = '';
  if (inpConcepto) inpConcepto.value = '';
  if (chkCaja) chkCaja.checked = true;
  const inpAdicPers = document.getElementById('adic-personas');
  const inpAdicMonto = document.getElementById('adic-monto');
  const inpAdicNota = document.getElementById('adic-nota');
  if (inpAdicPers) inpAdicPers.value = '1';
  if (inpAdicMonto) inpAdicMonto.value = '';
  if (inpAdicNota) inpAdicNota.value = '';
  const radEfec = document.querySelector('input[name="adic-metodo"][value="efectivo"]');
  if (radEfec) radEfec.checked = true;
  cambiarModoModalPrestamo('prestamo');

  document.getElementById('modal-prestamo-hab')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('prest-monto')?.focus(), 120);
}

function cambiarModoModalPrestamo(modo) {
  const pPrest = document.getElementById('panel-prestamo-pedido');
  const pAdic = document.getElementById('panel-persona-adicional');
  const btnP = document.getElementById('btn-tab-prestamo');
  const btnA = document.getElementById('btn-tab-adicional');
  const esAdic = modo === 'adicional';

  if (pPrest) pPrest.classList.toggle('hidden', esAdic);
  if (pAdic) pAdic.classList.toggle('hidden', !esAdic);
  if (btnP) {
    btnP.className = !esAdic
      ? 'py-2 px-3 rounded-lg bg-amber-700 text-white font-bold text-xs border border-amber-500 transition cursor-pointer'
      : 'py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-600 transition cursor-pointer';
  }
  if (btnA) {
    btnA.className = esAdic
      ? 'py-2 px-3 rounded-lg bg-sky-700 text-white font-bold text-xs border border-sky-400 transition cursor-pointer'
      : 'py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-600 transition cursor-pointer';
  }
}

function cerrarModalPrestamo() {
  document.getElementById('modal-prestamo-hab')?.classList.add('hidden');
}

function seleccionarConceptoPrestamoRapido(texto) {
  const inpConcepto = document.getElementById('prest-concepto');
  if (inpConcepto) {
    inpConcepto.value = texto;
    inpConcepto.focus();
  }
}

function confirmarCargoPrestamo() {
  const hab = habitacionPrestamoActual || habitacionSeleccionada;
  if (!hab) return;

  const montoRaw = document.getElementById('prest-monto')?.value;
  const valMonto = ValidadorHotelNorte.sanitizarMonto(montoRaw, 0.50, 5000);
  if (!valMonto.valido) {
    UIModal.aviso({
      titulo: 'Monto Inválido',
      mensaje: `Ingrese el valor pagado por el pedido o préstamo (mínimo $0.50): ${valMonto.error}`,
      tipo: 'alerta'
    });
    return;
  }

  const conceptoRaw = (document.getElementById('prest-concepto')?.value || '').replace(/[<>]/g, '').trim();
  const concepto = conceptoRaw || 'Pago de pedido / préstamo al huésped';
  // Siempre se descuenta automáticamente del efectivo de Caja Hotel
  const descontarCaja = true;
  const monto = valMonto.valor;
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const operador = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva?.empleado?.nombre || 'Recepción');

  if (!Array.isArray(hab.cargosPrestamo)) hab.cargosPrestamo = [];
  const cargo = {
    id: 'PREST-' + Date.now().toString(36),
    fecha: FECHA_HOY,
    hora: horaActual,
    concepto,
    monto,
    descontadoCaja: descontarCaja,
    operador
  };

  hab.cargosPrestamo.push(cargo);
  hab.debito = Math.round(((Number(hab.debito) || 0) + monto) * 100) / 100;

  if (sesionActiva) {
    sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + monto) * 100) / 100;
  }

  if (descontarCaja && typeof registrarEgresoHospedaje === 'function') {
    registrarEgresoHospedaje(monto);
  }

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'PRÉSTAMO / PEDIDO', `${concepto} · +$${monto.toFixed(2)}`);
  }

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(hab);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== hab) {
        hDia.cargosPrestamo = [...hab.cargosPrestamo];
        hDia.debito = hab.debito;
        hDia.modificadoPor = hab.modificadoPor || null;
        hDia.horaModificacion = hab.horaModificacion || null;
        hDia.fechaModificacion = hab.fechaModificacion || null;
        hDia.historialCambios = [...(hab.historialCambios || [])];
      }
    });
  }

  const origTxt = descontarCaja ? 'Descontado de Caja Hospedaje' : 'Cargo externo sin descuento de caja';
  registrarAccion(
    'PRÉSTAMO / PEDIDO',
    `Hab #${hab.numero} (${hab.huesped?.nombre || 'Huésped'}): ${concepto} · $${monto.toFixed(2)} [${origTxt}]`,
    hab.numero
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (sesionActiva) guardarStorage('sesion_activa', sesionActiva, true);

  cerrarModalPrestamo();
  if (typeof abrirModalDetalle === 'function' && habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    abrirModalDetalle(hab, hab.estado === 'reservada' ? 'reserva' : (fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy'));
  }
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Préstamo / Pedido Registrado',
    subtitulo: `Habitación #${hab.numero} · +$${monto.toFixed(2)} USD al Saldo`,
    mensaje: `Se cargó $${monto.toFixed(2)} USD a la Habitación #${hab.numero} (${concepto}). Nuevo saldo pendiente: $${hab.debito.toFixed(2)} USD.`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Huésped', valor: hab.huesped?.nombre || 'Titular' },
      { etiqueta: 'Valor Cargado', valor: '$' + monto.toFixed(2) },
      { etiqueta: 'Caja Hospedaje', valor: descontarCaja ? `-$${monto.toFixed(2)} (Descontado en efectivo)` : 'Sin egreso de caja' },
      { etiqueta: 'Nuevo Saldo Pendiente', valor: '$' + hab.debito.toFixed(2) },
      { etiqueta: 'Registrado por', valor: operador }
    ]
  });
}

function confirmarPersonaAdicional() {
  const hab = habitacionPrestamoActual || habitacionSeleccionada;
  if (!hab) return;

  const personasExtra = parseInt(document.getElementById('adic-personas')?.value, 10) || 0;
  if (personasExtra < 1 || personasExtra > 10) {
    UIModal.aviso({
      titulo: 'Cantidad Inválida',
      mensaje: 'Ingrese cuántas personas adicionales ingresan a la habitación (entre 1 y 10).',
      tipo: 'alerta'
    });
    return;
  }

  const montoRaw = document.getElementById('adic-monto')?.value;
  const montoNum = parseFloat(montoRaw);
  if (!Number.isFinite(montoNum) || montoNum < 0 || montoNum > 5000) {
    UIModal.aviso({
      titulo: 'Monto Inválido',
      mensaje: 'Ingrese el valor extra a cobrar ($0.00 o mayor).',
      tipo: 'alerta'
    });
    return;
  }
  const monto = Math.round(montoNum * 100) / 100;
  const metodo = document.querySelector('input[name="adic-metodo"]:checked')?.value || 'efectivo';
  const nota = (document.getElementById('adic-nota')?.value || '').replace(/[<>]/g, '').trim();
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const operador = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva?.empleado?.nombre || 'Recepción');

  hab.adultos = (Number(hab.adultos) || 1) + personasExtra;
  hab.tarifa = Math.round(((Number(hab.tarifa) || 0) + monto) * 100) / 100;

  if (!Array.isArray(hab.cargosAdicionales)) hab.cargosAdicionales = [];
  const estadoCobro = metodo === 'efectivo'
    ? 'pagado_efectivo'
    : (metodo === 'transferencia' ? 'pendiente_revision_transferencia' : 'pendiente_habitacion');

  hab.cargosAdicionales.push({
    id: 'ADIC-' + Date.now().toString(36),
    fecha: FECHA_HOY,
    hora: horaActual,
    personasExtra,
    monto,
    metodo,
    estadoCobro,
    nota: nota || `+${personasExtra} persona(s) adicional(es)`,
    operador
  });

  if (metodo === 'efectivo' && monto > 0) {
    hab.pagado = Math.round(((Number(hab.pagado) || 0) + monto) * 100) / 100;
    if (typeof registrarIngresoHospedaje === 'function') {
      registrarIngresoHospedaje(monto);
    }
    if (sesionActiva) {
      sesionActiva.totalRecaudadoHotel = Math.round(((sesionActiva.totalRecaudadoHotel || 0) + monto) * 100) / 100;
    }
  } else if (metodo === 'habitacion' && monto > 0) {
    hab.debito = Math.round(((Number(hab.debito) || 0) + monto) * 100) / 100;
    if (sesionActiva) {
      sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + monto) * 100) / 100;
    }
  } else if (metodo === 'transferencia' && monto > 0) {
    // NO se suma a la caja física; queda registrado como pendiente de revisar transferencia
    hab.pagado = Math.round(((Number(hab.pagado) || 0) + monto) * 100) / 100;
    if (!Array.isArray(hab.transferenciasPendientes)) hab.transferenciasPendientes = [];
    hab.transferenciasPendientes.push({
      id: 'TRF-' + Date.now().toString(36),
      fecha: FECHA_HOY,
      hora: horaActual,
      monto,
      concepto: `Persona adicional (+${personasExtra})${nota ? ' · ' + nota : ''}`,
      estado: 'pendiente_revision',
      operador
    });
  }

  const etiquetaMetodo = metodo === 'efectivo'
    ? 'Efectivo (Caja Hotel)'
    : (metodo === 'transferencia' ? 'Transferencia (Pendiente de revisar · Sin caja física)' : 'Cargado a Habitación (Pendiente)');

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'PERSONA ADICIONAL', `+${personasExtra} pers · $${monto.toFixed(2)} (${etiquetaMetodo})`);
  }

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(hab);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== hab) {
        hDia.adultos = hab.adultos;
        hDia.tarifa = hab.tarifa;
        hDia.pagado = hab.pagado;
        hDia.debito = hab.debito;
        hDia.cargosAdicionales = [...hab.cargosAdicionales];
        if (hab.transferenciasPendientes) hDia.transferenciasPendientes = [...hab.transferenciasPendientes];
        hDia.historialCambios = [...(hab.historialCambios || [])];
      }
    });
  }

  registrarAccion(
    metodo === 'transferencia' ? 'TRANSFERENCIA PENDIENTE' : 'PERSONA ADICIONAL',
    `Hab #${hab.numero}: +${personasExtra} persona(s) · $${monto.toFixed(2)} [${etiquetaMetodo}]${nota ? ' · ' + nota : ''}`,
    hab.numero
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (sesionActiva) guardarStorage('sesion_activa', sesionActiva, true);

  cerrarModalPrestamo();
  if (typeof actualizarBarraSuperior === 'function') actualizarBarraSuperior();
  if (typeof abrirModalDetalle === 'function' && habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    abrirModalDetalle(hab, hab.estado === 'reservada' ? 'reserva' : (fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy'));
  }
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Persona Adicional Registrada',
    subtitulo: `Habitación #${hab.numero} · +${personasExtra} persona(s)`,
    mensaje: metodo === 'transferencia'
      ? `Se registró +${personasExtra} persona(s) adicional(es) por $${monto.toFixed(2)} vía Transferencia. NO se sumó a caja física y quedó marcada como Pendiente de revisar.`
      : `Se registró +${personasExtra} persona(s) adicional(es) por $${monto.toFixed(2)} (${etiquetaMetodo}).`,
    tipo: 'exito'
  });
}
