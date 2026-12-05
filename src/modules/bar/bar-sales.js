/* ==========================================================================
   HOTEL NORTE — MODAL DE REGISTRO RÁPIDO DE VENTAS DEL BAR
   Archivo: src/modules/bar/bar-sales.js
   ========================================================================== */

let productoVentaSeleccionado = null;
let cantidadVentaActual = 1;

/**
 * Apertura del modal rápido para registrar una venta
 */
function abrirModalVentaRapida(productoId) {
  if (fechaSeleccionada !== FECHA_HOY) {
    UIModal.aviso({
      titulo: 'Solo Ventas del Día Actual',
      mensaje: 'Las ventas del Bar únicamente se registran en el día de hoy. Regrese a la fecha actual para registrar consumos.',
      tipo: 'alerta'
    });
    return;
  }
  const prod = productosBar.find(p => p.id === productoId);
  if (!prod) return;

  const stockDisp = Math.max(0, parseInt(prod.stock, 10) || 0);
  if (stockDisp <= 0) {
    UIModal.aviso({
      titulo: 'Producto Sin Stock',
      mensaje: `"${prod.nombre}" no tiene unidades disponibles en inventario (stock: 0). Solicite a Administración recargar stock antes de venderlo.`,
      tipo: 'alerta'
    });
    return;
  }

  productoVentaSeleccionado = prod;
  cantidadVentaActual = 1;

  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setEl('mv-prod-nombre', prod.nombre);
  setEl('mv-prod-codigo', prod.codigo);
  setEl('mv-prod-categoria', prod.categoria);
  setEl('mv-prod-precio', '$' + Number(prod.precio).toFixed(2));
  setEl('mv-prod-stock', '');

  const inpCant = document.getElementById('mv-cantidad');
  if (inpCant) {
    inpCant.value = 1;
    inpCant.max = stockDisp;
  }

  const selectHab = document.getElementById('mv-select-habitacion');
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const habsOcupadas = habs.filter(h => h.estado === 'ocupada' && h.huesped);

  if (selectHab) {
    if (habsOcupadas.length === 0) {
      selectHab.innerHTML = '<option value="" disabled selected>No hay habitaciones ocupadas con huéspedes alojados</option>';
    } else {
      selectHab.innerHTML = habsOcupadas.map(h => {
        return `<option value="${h.id}">Hab #${h.numero} · ${h.huesped.nombre} (Débito actual: $${Number(h.debito || 0).toFixed(2)})</option>`;
      }).join('');
    }
  }

  const selectEmp = document.getElementById('mv-select-empleado');
  if (selectEmp) {
    const listaEmps = Array.isArray(empleados) ? empleados : [];
    const actualNom = sesionActiva?.empleado?.nombre || '';
    if (listaEmps.length === 0) {
      selectEmp.innerHTML = '<option value="Empleado">Empleado</option>';
    } else {
      selectEmp.innerHTML = listaEmps.map(e => {
        const nom = String(e.nombre || 'Empleado').trim();
        const sel = nom === actualNom ? 'selected' : '';
        return `<option value="${nom.replace(/"/g, '&quot;')}" ${sel}>${nom}</option>`;
      }).join('');
    }
  }
  const inpPrecioEmp = document.getElementById('mv-precio-empleado');
  if (inpPrecioEmp) inpPrecioEmp.value = Number(prod.precio).toFixed(2);

  const radioBarra = document.getElementById('mv-dest-barra');
  if (radioBarra) radioBarra.checked = true;
  cambiarDestinoVenta('barra');

  recalcularSubtotalVenta();

  const modal = document.getElementById('modal-venta-bar');
  if (modal) modal.classList.remove('hidden');
}

function cerrarModalVentaRapida() {
  const modal = document.getElementById('modal-venta-bar');
  if (modal) modal.classList.add('hidden');
  productoVentaSeleccionado = null;
  cantidadVentaActual = 1;
}

function cambiarCantidadVenta(delta) {
  if (!productoVentaSeleccionado) return;
  const maxStock = Math.max(1, parseInt(productoVentaSeleccionado.stock, 10) || 0);
  const inp = document.getElementById('mv-cantidad');
  let val = parseInt(inp.value, 10) || 1;
  val += delta;
  if (val < 1) val = 1;
  if (val > maxStock) val = maxStock;
  inp.value = val;
  cantidadVentaActual = val;
  recalcularSubtotalVenta();
}

function recalcularSubtotalVenta() {
  if (!productoVentaSeleccionado) return;
  const maxStock = Math.max(1, parseInt(productoVentaSeleccionado.stock, 10) || 0);
  const inp = document.getElementById('mv-cantidad');
  let val = parseInt(inp?.value, 10) || 1;
  if (val < 1) val = 1;
  if (val > maxStock) {
    val = maxStock;
    if (inp) inp.value = val;
  }
  cantidadVentaActual = val;

  const esEmp = Boolean(document.getElementById('mv-dest-empleado')?.checked);
  const precioUnitario = esEmp
    ? Math.max(0, parseFloat(document.getElementById('mv-precio-empleado')?.value) || 0)
    : Number(productoVentaSeleccionado.precio);
  const subtotal = Math.round(cantidadVentaActual * precioUnitario * 100) / 100;
  const el = document.getElementById('mv-subtotal');
  if (el) el.innerText = '$' + subtotal.toFixed(2);
}

/**
 * Elección unificada:
 * - barra      => Cobro inmediato en Efectivo (Caja Bar, sin habitación)
 * - habitacion => Pendiente de cobro (a la cuenta de la habitación)
 * - empleado   => Venta a Empleado (con precio libre editable, Caja Bar)
 */
function cambiarDestinoVenta(destino) {
  const bloqueHab = document.getElementById('mv-bloque-habitacion');
  const bloqueEmp = document.getElementById('mv-bloque-empleado');
  const resumenEl = document.getElementById('mv-resumen-cobro');

  if (destino === 'habitacion') {
    if (bloqueHab) bloqueHab.classList.remove('hidden');
    if (bloqueEmp) bloqueEmp.classList.add('hidden');
    if (resumenEl) {
      resumenEl.innerText = 'Pendiente de cobro en cuenta de habitación';
      resumenEl.className = 'text-[11px] text-amber-300 font-medium';
    }
  } else if (destino === 'empleado') {
    if (bloqueHab) bloqueHab.classList.add('hidden');
    if (bloqueEmp) bloqueEmp.classList.remove('hidden');
    if (resumenEl) {
      resumenEl.innerText = 'Venta a Empleado · Efectivo en Caja Bar';
      resumenEl.className = 'text-[11px] text-sky-300 font-medium';
    }
  } else {
    if (bloqueHab) bloqueHab.classList.add('hidden');
    if (bloqueEmp) bloqueEmp.classList.add('hidden');
    if (resumenEl) {
      resumenEl.innerText = 'Cobro inmediato · Efectivo en Caja Bar';
      resumenEl.className = 'text-[11px] text-emerald-300 font-medium';
    }
  }
  recalcularSubtotalVenta();
}

function cambiarEstadoCobroVenta() {
  // Mantenido por compatibilidad: el cobro se determina automáticamente por el destino.
}

/**
 * Confirmación y ejecución formal de la venta
 */
function confirmarVentaRapida() {
  if (!productoVentaSeleccionado) return;
  if (fechaSeleccionada !== FECHA_HOY) {
    UIModal.aviso({
      titulo: 'Solo Ventas del Día Actual',
      mensaje: 'No se pueden registrar ventas del Bar en fechas pasadas o futuras.',
      tipo: 'alerta'
    });
    return;
  }

  const prodReal = productosBar.find(p => p.id === productoVentaSeleccionado.id);
  const stockActual = Math.max(0, parseInt(prodReal?.stock, 10) || 0);
  if (!prodReal || stockActual <= 0) {
    UIModal.aviso({
      titulo: 'Producto Sin Stock',
      mensaje: 'No es posible realizar esta venta porque el producto no existe o tiene stock en 0.',
      tipo: 'alerta'
    });
    return;
  }

  const inpCant = document.getElementById('mv-cantidad');
  const cant = parseInt(inpCant?.value, 10) || 1;

  if (cant <= 0) {
    UIModal.aviso({ titulo: 'Cantidad no válida', mensaje: 'Debe ingresar al menos 1 unidad para la venta.', tipo: 'alerta' });
    return;
  }

  if (cant > stockActual) {
    UIModal.aviso({
      titulo: 'Stock Insuficiente',
      mensaje: `Solo hay ${stockActual} unidad(es) disponible(s) de "${prodReal.nombre}". No se puede vender una cantidad mayor al stock actual.`,
      tipo: 'alerta'
    });
    return;
  }

  productoVentaSeleccionado = prodReal;

  const esDestHabitacion = Boolean(document.getElementById('mv-dest-hab')?.checked);
  const esDestEmpleado = Boolean(document.getElementById('mv-dest-empleado')?.checked);
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  let habObj = null;
  let empleadoComprador = null;
  let precioAplicado = Number(productoVentaSeleccionado.precio);

  if (esDestHabitacion) {
    const selHabId = parseInt(document.getElementById('mv-select-habitacion')?.value, 10);
    habObj = habs.find(h => h.id === selHabId);
    if (!habObj || habObj.estado !== 'ocupada') {
      UIModal.aviso({ titulo: 'Seleccione una Habitación', mensaje: 'Debe seleccionar una habitación ocupada válida para cargar el consumo.', tipo: 'alerta' });
      return;
    }
  } else if (esDestEmpleado) {
    empleadoComprador = (document.getElementById('mv-select-empleado')?.value || '').trim();
    if (!empleadoComprador) {
      UIModal.aviso({ titulo: 'Seleccione un Empleado', mensaje: 'Seleccione el empleado que realiza la compra.', tipo: 'alerta' });
      return;
    }
    const precioCustom = parseFloat(document.getElementById('mv-precio-empleado')?.value);
    if (!Number.isFinite(precioCustom) || precioCustom <= 0) {
      UIModal.aviso({ titulo: 'Precio Inválido', mensaje: 'Ingrese un precio unitario válido mayor a $0.00 para la venta al empleado.', tipo: 'alerta' });
      return;
    }
    precioAplicado = Math.round(precioCustom * 100) / 100;
  }

  // Regla simplificada: Cargar a Habitación = pendiente de cobro; Barra / Empleado = cobro inmediato en Efectivo
  const esPendientePago = esDestHabitacion;
  const metodoPago = esPendientePago ? 'Cuenta de Habitación' : 'Efectivo';
  const totalVenta = Math.round(cant * precioAplicado * 100) / 100;
  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  const horaStr = typeof formatHora === 'function' ? formatHora(ahora) : ahora.toTimeString().slice(0, 5);
  const operadorNombre = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva ? sesionActiva.empleado.nombre : 'Sin Operador');

  // 1. Descontar stock real del inventario
  productoVentaSeleccionado.stock = Math.max(0, stockActual - cant);
  guardarStorage('productos_bar', productosBar, true);

  // 2. Registrar venta consolidada
  const destinoTexto = esDestHabitacion
    ? `Hab #${habObj.numero}`
    : (esDestEmpleado ? `Empleado: ${empleadoComprador}` : 'Venta en Barra');
  const empCompradorLimpio = empleadoComprador ? String(empleadoComprador).trim().slice(0, 120) : null;
  const huespedNomLimpio = (habObj && habObj.huesped ? String(habObj.huesped.nombre || '') : (empCompradorLimpio || '')).trim().slice(0, 160) || null;

  const nuevaVenta = {
    id: Date.now(),
    fecha: String(fechaSeleccionada || FECHA_HOY).slice(0, 20),
    hora: String(horaStr || '').slice(0, 20),
    timestamp: ahora.toISOString(),
    productoId: productoVentaSeleccionado.id,
    productoNombre: String(productoVentaSeleccionado.nombre || 'Producto').trim().slice(0, 160) || 'Producto',
    codigo: productoVentaSeleccionado.codigo != null ? String(productoVentaSeleccionado.codigo).slice(0, 40) : null,
    categoria: productoVentaSeleccionado.categoria != null ? String(productoVentaSeleccionado.categoria).slice(0, 80) : null,
    cantidad: cant,
    precioUnitario: precioAplicado,
    total: totalVenta,
    destino: String(destinoTexto || 'Venta en Barra').slice(0, 80),
    esVentaEmpleado: Boolean(esDestEmpleado),
    empleadoComprador: empCompradorLimpio,
    habitacionId: habObj ? habObj.id : null,
    habitacionNumero: habObj && habObj.numero != null ? String(habObj.numero).slice(0, 20) : null,
    huespedNombre: huespedNomLimpio,
    estadoPago: esPendientePago ? 'pendiente' : 'pagado',
    metodoPago: metodoPago,
    registradoPor: String(operadorNombre || 'Sin Operador').trim().slice(0, 120),
    turnoId: sesionActiva && sesionActiva.idTurno != null ? String(sesionActiva.idTurno).slice(0, 80) : null
  };

  ventasBar.unshift(nuevaVenta);
  guardarStorage('ventas_bar', ventasBar, true);

  // 3. Imputar a habitación (pendiente de cobro)
  if (esDestHabitacion && habObj) {
    if (!habObj.cargosBar) habObj.cargosBar = [];
    habObj.cargosBar.push({
      ventaId: nuevaVenta.id,
      producto: productoVentaSeleccionado.nombre,
      cantidad: cant,
      precio: Number(productoVentaSeleccionado.precio),
      total: totalVenta,
      hora: horaStr,
      fecha: fechaSeleccionada,
      operador: operadorNombre,
      estadoPago: 'pendiente'
    });

    habObj.debito = Number((Number(habObj.debito || 0) + totalVenta).toFixed(2));
    if (sesionActiva) {
      sesionActiva.totalDebito = Math.round(((Number(sesionActiva.totalDebito) || 0) + totalVenta) * 100) / 100;
      guardarStorage('sesion_activa', sesionActiva, true);
    }
    if (typeof registrarCambioHabitacion === 'function') {
      registrarCambioHabitacion(habObj, 'BAR', `${cant}x ${productoVentaSeleccionado.nombre} ($${totalVenta.toFixed(2)})`, horaStr);
    }
    if (typeof obtenerRegistrosLinkedEstancia === 'function') {
      obtenerRegistrosLinkedEstancia(habObj).forEach(({ hab: hDia }) => {
        if (hDia !== habObj) {
          hDia.cargosBar = [...habObj.cargosBar];
          hDia.pagado = habObj.pagado;
          hDia.debito = habObj.debito;
          hDia.modificadoPor = habObj.modificadoPor || null;
          hDia.horaModificacion = habObj.horaModificacion || null;
          hDia.fechaModificacion = habObj.fechaModificacion || null;
          hDia.historialCambios = [...(habObj.historialCambios || [])];
        }
      });
    }

    guardarStorage('registros_diarios', registrosDiarios, true);
  }

  // 4. Si fue venta en barra, sumar directo en Efectivo a Caja Bar del turno activo
  if (!esPendientePago && sesionActiva) {
    registrarIngresoBar(totalVenta, 'Efectivo');
  }

  // 5. Registrar en bitácora de auditoría
  const nombreProd = productoVentaSeleccionado.nombre;
  const descAuditoria = `Venta Bar: ${cant}x ${nombreProd} ($${totalVenta.toFixed(2)}) · ${nuevaVenta.destino} · ${esPendientePago ? 'Pendiente de Cobro' : 'Cobrado (Efectivo)'}`;
  registrarAccion('VENTA_BAR', descAuditoria, habObj ? habObj.numero : 'BAR');

  cerrarModalVentaRapida();
  renderVistaBar();
  renderCuadrados();
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  if (modoVistaActual === 'hoja') renderTablaHojaRegistro();
  if (modoVistaActual === 'admin' && typeof renderAdminResumenDiario === 'function') renderAdminResumenDiario();

  UIModal.aviso({
    titulo: 'Venta Registrada Exitosamente',
    subtitulo: `${cant}x ${nombreProd} ($${totalVenta.toFixed(2)})`,
    mensaje: esPendientePago
      ? `Se cargó el consumo a la Habitación #${habObj.numero} (${habObj.huesped.nombre}) como pendiente de cobro ($${totalVenta.toFixed(2)}).`
      : `El valor de $${totalVenta.toFixed(2)} fue cobrado en Efectivo y asentado en Caja Bar.`,
    tipo: 'exito'
  });
}
