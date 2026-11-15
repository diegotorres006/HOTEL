/* ==========================================================================
   HOTEL NORTE — REEMBOLSOS Y DEVOLUCIONES DE HABITACIÓN
   Archivo: src/modules/rooms/refund-service.js
   ========================================================================== */

let habitacionReembolsoActual = null;

function abrirModalReembolsoDesdeDetalle() {
  if (!habitacionSeleccionada) return;
  abrirModalReembolso(habitacionSeleccionada);
}

function abrirModalReembolso(hab) {
  if (!hab || (hab.estado !== 'ocupada' && hab.estado !== 'reservada')) {
    UIModal.aviso({
      titulo: 'Habitación No Elegible',
      mensaje: 'Solo se pueden registrar reembolsos en habitaciones ocupadas o reservadas.',
      tipo: 'alerta'
    });
    return;
  }

  const pagadoActual = Math.round((Number(hab.pagado) || 0) * 100) / 100;
  if (pagadoActual <= 0) {
    UIModal.aviso({
      titulo: 'Sin Pagos Registrados',
      mensaje: `La habitación #${hab.numero} no tiene montos cobrados ($0.00) para devolver.`,
      tipo: 'alerta'
    });
    return;
  }

  habitacionReembolsoActual = hab;

  const badge = document.getElementById('reem-hab-badge');
  if (badge) badge.innerText = '#' + hab.numero;
  const sub = document.getElementById('reem-subtitulo');
  if (sub) sub.innerText = `Habitación #${hab.numero} (${hab.tipo}) · Devolución con cuadre de caja`;
  const nom = document.getElementById('reem-huesped-nombre');
  if (nom) nom.innerText = hab.huesped?.nombre || 'Huésped registrado';

  const elPag = document.getElementById('reem-pagado-actual');
  const elDeb = document.getElementById('reem-debito-actual');
  const elYa = document.getElementById('reem-ya-reembolsado');
  if (elPag) elPag.innerText = `$${pagadoActual.toFixed(2)}`;
  if (elDeb) elDeb.innerText = `$${Number(hab.debito || 0).toFixed(2)}`;
  if (elYa) elYa.innerText = `$${Number(hab.totalReembolsado || 0).toFixed(2)}`;

  const inpMonto = document.getElementById('reem-monto');
  const selMetodo = document.getElementById('reem-metodo');
  const inpMotivo = document.getElementById('reem-motivo');
  const chkCheckout = document.getElementById('reem-cerrar-checkout');
  const chkWrap = document.getElementById('reem-checkout-wrap');

  if (inpMonto) inpMonto.value = (Math.round((pagadoActual * 0.5) * 100) / 100).toFixed(2);
  if (selMetodo) selMetodo.value = 'Efectivo';
  if (inpMotivo) inpMotivo.value = '';
  if (chkCheckout) chkCheckout.checked = false;
  if (chkWrap) chkWrap.classList.toggle('hidden', hab.estado !== 'ocupada');

  actualizarVistaPreviaReembolso();

  const modal = document.getElementById('modal-reembolso-hab');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
  setTimeout(() => inpMonto?.focus(), 100);
}

function cerrarModalReembolso() {
  const modal = document.getElementById('modal-reembolso-hab');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function aplicarPorcentajeReembolso(porcentaje) {
  const hab = habitacionReembolsoActual || habitacionSeleccionada;
  if (!hab) return;
  const pagado = Number(hab.pagado) || 0;
  const valor = Math.round((pagado * (Number(porcentaje) / 100)) * 100) / 100;
  const inp = document.getElementById('reem-monto');
  if (inp) inp.value = valor.toFixed(2);
  actualizarVistaPreviaReembolso();
}

function actualizarVistaPreviaReembolso() {
  const hab = habitacionReembolsoActual || habitacionSeleccionada;
  const pagado = Number(hab?.pagado || 0);
  const monto = Math.max(0, parseFloat(document.getElementById('reem-monto')?.value) || 0);
  const metodo = document.getElementById('reem-metodo')?.value || 'Efectivo';
  const nuevoPagado = Math.max(0, Math.round((pagado - monto) * 100) / 100);

  const elDev = document.getElementById('reem-prev-devolucion');
  const elNuevo = document.getElementById('reem-prev-nuevo-pagado');
  const elImp = document.getElementById('reem-prev-impacto-caja');

  if (elDev) elDev.innerText = `-$${monto.toFixed(2)}`;
  if (elNuevo) {
    elNuevo.innerText = `$${nuevoPagado.toFixed(2)}`;
    elNuevo.className = monto > pagado ? 'font-bold text-rose-700' : 'font-bold text-slate-800';
  }
  if (elImp) {
    elImp.innerText = `-$${monto.toFixed(2)} en ${metodo} (Caja Hospedaje)`;
  }
}

function confirmarReembolsoHabitacion() {
  const hab = habitacionReembolsoActual || habitacionSeleccionada;
  if (!hab) return null;

  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Turno no Iniciado',
      mensaje: 'Debe iniciar turno con su PIN antes de procesar un reembolso.',
      tipo: 'alerta'
    });
    return null;
  }

  const pagadoActual = Math.round((Number(hab.pagado) || 0) * 100) / 100;
  if (pagadoActual <= 0) {
    UIModal.aviso({
      titulo: 'Sin Monto Reembolsable',
      mensaje: `La habitación #${hab.numero} no tiene saldo cobrado para devolver.`,
      tipo: 'alerta'
    });
    return null;
  }

  const montoRaw = document.getElementById('reem-monto')?.value;
  const valMonto = ValidadorHotelNorte.sanitizarMonto(montoRaw, 0.01, pagadoActual);
  if (!valMonto.valido) {
    UIModal.aviso({
      titulo: 'Monto de Reembolso Inválido',
      mensaje: `El monto a devolver debe estar entre $0.01 y $${pagadoActual.toFixed(2)}: ${valMonto.error}`,
      tipo: 'alerta'
    });
    return null;
  }

  const monto = valMonto.valor;
  const metodo = document.getElementById('reem-metodo')?.value || 'Efectivo';
  const motivoRaw = (document.getElementById('reem-motivo')?.value || '').replace(/[<>]/g, '').trim();
  const motivoFinal = motivoRaw || 'Devolución acordada con recepción';
  const cerrarCheckout = Boolean(document.getElementById('reem-cerrar-checkout')?.checked);
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const fechaReg = typeof fechaSeleccionada === 'string' && fechaSeleccionada ? fechaSeleccionada : FECHA_HOY;
  const operador = sesionActiva.empleado.nombre || 'Recepción';

  if (typeof registrarEgresoReembolsoHospedaje === 'function') {
    registrarEgresoReembolsoHospedaje(monto, metodo);
  }

  hab.pagado = Math.max(0, Math.round((pagadoActual - monto) * 100) / 100);
  hab.totalReembolsado = Math.round(((Number(hab.totalReembolsado) || 0) + monto) * 100) / 100;

  if (!Array.isArray(hab.reembolsos)) hab.reembolsos = [];
  const item = {
    id: 'REEM-' + Date.now().toString(36),
    fecha: fechaReg,
    hora: horaActual,
    monto,
    metodo,
    motivo: motivoFinal,
    operador
  };
  hab.reembolsos.push(item);

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'REEMBOLSO', `-$${monto.toFixed(2)} (${metodo}) · ${motivoFinal}`);
  }

  if (!Array.isArray(sesionActiva.reembolsosTurno)) sesionActiva.reembolsosTurno = [];
  sesionActiva.reembolsosTurno.push({
    ...item,
    habitacion: hab.numero,
    huesped: hab.huesped?.nombre || 'Huésped'
  });
  sesionActiva.totalReembolsos = Math.round(((sesionActiva.totalReembolsos || 0) + monto) * 100) / 100;

  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(hab);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== hab) {
        hDia.pagado = hab.pagado;
        hDia.totalReembolsado = hab.totalReembolsado;
        hDia.reembolsos = [...hab.reembolsos];
        hDia.modificadoPor = hab.modificadoPor || null;
        hDia.horaModificacion = hab.horaModificacion || null;
        hDia.fechaModificacion = hab.fechaModificacion || null;
        hDia.historialCambios = [...(hab.historialCambios || [])];
      }
    });
  }

  registrarAccion(
    'REEMBOLSO',
    `Hab #${hab.numero} (${hab.huesped?.nombre || 'Huésped'}): Devolución -$${monto.toFixed(2)} (${metodo}) · ${motivoFinal}`,
    hab.numero,
    {
      detalleReembolso: {
        ...item,
        habitacion: hab.numero,
        huesped: hab.huesped?.nombre || 'Huésped'
      }
    }
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  guardarStorage('sesion_activa', sesionActiva, true);

  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();

  cerrarModalReembolso();

  if (cerrarCheckout && hab.estado === 'ocupada') {
    habitacionSeleccionada = hab;
    if ((Number(hab.debito) || 0) <= 0.05 && typeof ejecutarSalidaHuespedEfectiva === 'function') {
      ejecutarSalidaHuespedEfectiva();
      return item;
    }
    if (typeof abrirModalCheckout === 'function') {
      abrirModalCheckout();
      return item;
    }
  }

  if (typeof abrirModalDetalle === 'function' && habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    abrirModalDetalle(hab, fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy');
  }
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Reembolso Procesado',
    subtitulo: `Habitación #${hab.numero} · -$${monto.toFixed(2)} (${metodo})`,
    mensaje: `Se registró la devolución de $${monto.toFixed(2)} USD a ${hab.huesped?.nombre || 'Huésped'}. Nuevo neto pagado: $${hab.pagado.toFixed(2)}.`,
    tipo: 'exito'
  });

  return item;
}
