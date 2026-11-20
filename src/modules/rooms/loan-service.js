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

  document.getElementById('modal-prestamo-hab')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('prest-monto')?.focus(), 120);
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
