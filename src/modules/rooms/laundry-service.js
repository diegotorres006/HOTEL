/* ==========================================================================
   HOTEL NORTE — GESTIÓN DE CARGOS DE LAVANDERÍA POST-CHECK-IN
   Archivo: src/modules/rooms/laundry-service.js
   ========================================================================== */

let habitacionLavanderiaActual = null;

function abrirModalLavanderiaDesdeDetalle() {
  if (!habitacionSeleccionada) return;
  abrirModalLavanderia(habitacionSeleccionada);
}

function abrirModalLavanderia(hab) {
  if (!hab || hab.estado !== 'ocupada') {
    UIModal.aviso({
      titulo: 'Habitación No Ocupada',
      mensaje: 'Solo se pueden agregar cargos de lavandería a habitaciones con un huésped alojado.',
      tipo: 'alerta'
    });
    return;
  }

  habitacionLavanderiaActual = hab;

  const badge = document.getElementById('lav-hab-badge');
  if (badge) badge.innerText = '#' + hab.numero;
  const sub = document.getElementById('lav-subtitulo');
  if (sub) sub.innerText = `Habitación #${hab.numero} (${hab.tipo}) · Cargo adicional`;
  const nom = document.getElementById('lav-huesped-nombre');
  if (nom) nom.innerText = hab.huesped?.nombre || 'Huésped alojado';

  const inpPrendas = document.getElementById('lav-prendas');
  const inpTotal = document.getElementById('lav-total');
  const inpDetalle = document.getElementById('lav-detalle');
  const rdCuenta = document.getElementById('lav-cobro-cuenta');
  const rdAhora = document.getElementById('lav-cobro-ahora');
  const selMetodo = document.getElementById('lav-metodo-pago');

  if (inpPrendas) inpPrendas.value = '1';
  if (inpTotal) inpTotal.value = '';
  if (inpDetalle) inpDetalle.value = '';
  if (rdCuenta) rdCuenta.checked = true;
  if (rdAhora) rdAhora.checked = false;
  if (selMetodo) selMetodo.value = 'Efectivo';
  toggleMetodoPagoLavanderia(false);

  document.getElementById('modal-lavanderia')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('lav-prendas')?.focus(), 120);
}

function cerrarModalLavanderia() {
  document.getElementById('modal-lavanderia')?.classList.add('hidden');
}

function toggleMetodoPagoLavanderia(mostrar) {
  const wrap = document.getElementById('lav-metodo-wrap');
  if (wrap) wrap.classList.toggle('hidden', !mostrar);
}

function confirmarCargoLavanderia() {
  const hab = habitacionLavanderiaActual || habitacionSeleccionada;
  if (!hab) return;

  const prendasRaw = parseInt(document.getElementById('lav-prendas')?.value, 10);
  if (isNaN(prendasRaw) || prendasRaw < 1 || prendasRaw > 100) {
    UIModal.aviso({
      titulo: 'Cantidad de Prendas Inválida',
      mensaje: 'Ingrese una cantidad válida de prendas (entre 1 y 100).',
      tipo: 'alerta'
    });
    return;
  }

  const totalRaw = document.getElementById('lav-total')?.value;
  const valTotal = ValidadorHotelNorte.sanitizarMonto(totalRaw, 0.50, 1000);
  if (!valTotal.valido) {
    UIModal.aviso({
      titulo: 'Monto de Lavandería Inválido',
      mensaje: `El valor a cobrar debe ser mayor o igual a $0.50: ${valTotal.error}`,
      tipo: 'alerta'
    });
    return;
  }

  const total = valTotal.valor;
  const detalleRaw = (document.getElementById('lav-detalle')?.value || '').replace(/[<>]/g, '').trim();
  const cobradoAhora = Boolean(document.getElementById('lav-cobro-ahora')?.checked);
  const metodo = document.getElementById('lav-metodo-pago')?.value || 'Efectivo';
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());

  if (!Array.isArray(hab.cargosLavanderia)) hab.cargosLavanderia = [];
  const cargo = {
    id: 'LAV-' + Date.now().toString(36),
    fecha: FECHA_HOY,
    hora: horaActual,
    prendas: prendasRaw,
    detalle: detalleRaw || `${prendasRaw} prenda(s) de lavandería`,
    total,
    cobradoAhora,
    metodoPago: cobradoAhora ? metodo : 'Cargo a Habitación',
    operador: sesionActiva?.empleado?.nombre || 'Recepción'
  };

  hab.cargosLavanderia.push(cargo);

  if (cobradoAhora) {
    hab.pagado = Math.round(((Number(hab.pagado) || 0) + total) * 100) / 100;
    if (typeof registrarIngresoHospedaje === 'function') {
      registrarIngresoHospedaje(total, metodo);
    }
  } else {
    hab.debito = Math.round(((Number(hab.debito) || 0) + total) * 100) / 100;
    if (sesionActiva) {
      sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + total) * 100) / 100;
    }
  }

  // Trazabilidad por empleado activo y sincronización multi-día
  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(hab, 'LAVANDERÍA', `${prendasRaw} prenda(s) · $${total.toFixed(2)}`);
  }
  if (typeof obtenerRegistrosLinkedEstancia === 'function') {
    const vinculados = obtenerRegistrosLinkedEstancia(hab);
    vinculados.forEach(({ hab: hDia }) => {
      if (hDia !== hab) {
        hDia.cargosLavanderia = [...hab.cargosLavanderia];
        hDia.pagado = hab.pagado;
        hDia.debito = hab.debito;
        hDia.modificadoPor = hab.modificadoPor || null;
        hDia.horaModificacion = hab.horaModificacion || null;
        hDia.fechaModificacion = hab.fechaModificacion || null;
        hDia.historialCambios = [...(hab.historialCambios || [])];
      }
    });
  }

  const estTexto = cobradoAhora ? `Pagado (${metodo})` : 'Cargado a saldo pendiente';
  registrarAccion(
    'LAVANDERÍA',
    `Hab #${hab.numero}: ${prendasRaw} prenda(s) (${cargo.detalle}) · $${total.toFixed(2)} [${estTexto}]`,
    hab.numero
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (sesionActiva) guardarStorage('sesion_activa', sesionActiva, true);

  cerrarModalLavanderia();
  if (typeof abrirModalDetalle === 'function' && habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    abrirModalDetalle(hab, fechaSeleccionada < FECHA_HOY ? 'pasado' : 'hoy');
  }
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Servicio de Lavandería Registrado',
    subtitulo: `Habitación #${hab.numero} · $${total.toFixed(2)}`,
    mensaje: `Se agregaron ${prendasRaw} prenda(s) por $${total.toFixed(2)} USD (${estTexto}).`,
    tipo: 'exito'
  });
}
