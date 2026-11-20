/* ==========================================================================
   HOTEL NORTE — UTILIDADES DE ESTADÍA MULTI-DÍA Y TOALLAS POR DÍA
   Archivo: src/modules/rooms/stay-utils.js
   ========================================================================== */

/**
 * Determina si una habitación ocupada requiere "Verificación de Mediodía (12:00 PM)".
 * Regla oficial hotelera:
 *  - Solo aplica en la fecha actual (HOY) y después de las 12:00 PM.
 *  - Solo aplica a estadías por noche (no Momentos) cuyo ingreso fue un DÍA ANTERIOR (fechaIngreso < FECHA_HOY)
 *    y cuya salida corresponde a hoy o ya venció (fechaSalida <= FECHA_HOY).
 *  - Un huésped que ingresó HOY mismo tiene salida mañana y nunca dispara verificación de mediodía hoy.
 */
function esPendienteVerificacionMediodia(hab, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!hab || hab.estado !== 'ocupada' || hab.esMomento) return false;
  if (fechaRef !== FECHA_HOY) return false;
  if (typeof esPost12PM === 'function' && !esPost12PM()) return false;
  const fIng = String(hab.fechaIngreso || '').trim();
  const fSal = String(hab.fechaSalida || '').trim();
  if (fIng && fIng >= FECHA_HOY) return false;
  if (fSal) return fSal <= FECHA_HOY;
  return Boolean(hab.venceHoy && fIng && fIng < FECHA_HOY);
}

function obtenerToallasDia(hab, fechaStr) {
  if (!hab) return 0;
  const mapa = hab.toallasPorDia;
  if (mapa && typeof mapa === 'object' && Object.prototype.hasOwnProperty.call(mapa, fechaStr)) {
    return Number(mapa[fechaStr] || 0);
  }
  return Number(hab.toallas || 0);
}

function obtenerRegistrosLinkedEstancia(habRef) {
  const vinculados = [];
  if (!habRef || typeof registrosDiarios !== 'object') return vinculados;
  const estId = habRef.estanciaId;
  for (const [fecha, lista] of Object.entries(registrosDiarios)) {
    if (!Array.isArray(lista)) continue;
    const item = lista.find(x => x.id === habRef.id && x.huesped && (
      (estId && x.estanciaId === estId) || (!estId && fecha === fechaSeleccionada)
    ));
    if (item) {
      vinculados.push({ fecha, hab: item });
    }
  }
  return vinculados;
}

function actualizarToallasDia(habId, fechaStr, nuevoValor, silencioso = false) {
  const parsed = parseInt(nuevoValor, 10);
  const cant = Math.max(0, Math.min(20, isNaN(parsed) ? 0 : parsed));
  const habsDia = obtenerHabitacionesDia(fechaStr);
  const hab = habsDia.find(x => x.id === Number(habId));
  if (!hab || !hab.huesped) return cant;

  if (!hab.toallasPorDia || typeof hab.toallasPorDia !== 'object') {
    hab.toallasPorDia = {};
  }
  hab.toallasPorDia[fechaStr] = cant;
  hab.toallas = cant;

  if (typeof registrarCambioHabitacion === 'function' && !silencioso) {
    registrarCambioHabitacion(hab, 'TOALLAS', `Toallas (${fechaStr}): ${cant}`);
  }

  // Sincronizar el mapa histórico de toallas por día con el resto de días de la misma estadía
  const vinculados = obtenerRegistrosLinkedEstancia(hab);
  vinculados.forEach(({ fecha, hab: hDia }) => {
    hDia.toallasPorDia = { ...hab.toallasPorDia };
    hDia.modificadoPor = hab.modificadoPor || null;
    hDia.horaModificacion = hab.horaModificacion || null;
    hDia.fechaModificacion = hab.fechaModificacion || null;
    hDia.historialCambios = [...(hab.historialCambios || [])];
    if (fecha === fechaStr) {
      hDia.toallas = cant;
    }
  });

  if (typeof registrarAccion === 'function' && !silencioso) {
    registrarAccion(
      'TOALLAS POR DÍA',
      `Hab #${hab.numero} (${formatearFechaCortaDMY(fechaStr)}): dotación de toallas actualizada a ${cant}`,
      hab.numero
    );
  }

  guardarStorage('registros_diarios', registrosDiarios, true);

  if (habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    const inpDet = document.getElementById('det-toallas-hoy-input');
    if (inpDet) inpDet.value = cant;
    const dotDet = document.getElementById('det-dotacion');
    if (dotDet) dotDet.innerText = `${hab.controles || 0} ctrl · ${cant} toa`;
    const histEl = document.getElementById('det-toallas-historial');
    if (histEl) histEl.innerText = formatearHistorialToallas(hab.toallasPorDia);
  }

  if (typeof renderCuadrados === 'function' && !silencioso) {
    renderCuadrados();
  }
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function' && !silencioso) {
    renderTablaHojaRegistro();
  }

  return cant;
}

function formatearHistorialToallas(mapaToallas) {
  if (!mapaToallas || typeof mapaToallas !== 'object') return 'Sin registros diarios';
  const fechas = Object.keys(mapaToallas).sort();
  if (fechas.length === 0) return 'Sin registros diarios';
  return 'Registro diario: ' + fechas.map(f => `${formatearFechaCortaDMY(f)}: ${mapaToallas[f]} toa`).join(' · ');
}

function sincronizarEstanciaMultiDia(habOrigen, fechaInicio, noches) {
  const totalNoches = Math.max(1, Math.min(60, parseInt(noches, 10) || 1));
  if (!habOrigen.estanciaId) {
    habOrigen.estanciaId = 'EST-' + habOrigen.id + '-' + Date.now().toString(36);
  }
  habOrigen.noches = totalNoches;
  habOrigen.fechaIngreso = fechaInicio;
  habOrigen.fechaSalida = habOrigen.esMomento ? fechaInicio : sumarDiasISO(fechaInicio, totalNoches);
  habOrigen.esContinuacionEstancia = false;
  habOrigen.venceHoy = false;

  if (!habOrigen.toallasPorDia || typeof habOrigen.toallasPorDia !== 'object') {
    habOrigen.toallasPorDia = {};
  }
  if (habOrigen.estado === 'ocupada' && !Object.prototype.hasOwnProperty.call(habOrigen.toallasPorDia, fechaInicio)) {
    habOrigen.toallasPorDia[fechaInicio] = Number(habOrigen.toallas || 0);
  }

  for (let i = 1; i < totalNoches; i++) {
    const fDia = sumarDiasISO(fechaInicio, i);
    const habsDia = obtenerHabitacionesDia(fDia);
    const hDia = habsDia.find(x => x.id === habOrigen.id);
    if (!hDia) continue;

    if (habOrigen.estado === 'ocupada' && !Object.prototype.hasOwnProperty.call(habOrigen.toallasPorDia, fDia)) {
      habOrigen.toallasPorDia[fDia] = Number(habOrigen.toallas || 0);
    }

    hDia.estado = habOrigen.estado;
    hDia.esContinuacionEstancia = true;
    hDia.estanciaId = habOrigen.estanciaId;
    hDia.venceHoy = (fDia >= habOrigen.fechaSalida);
    hDia.noches = totalNoches;
    hDia.fechaIngreso = habOrigen.fechaIngreso;
    hDia.fechaSalida = habOrigen.fechaSalida;
    hDia.huesped = habOrigen.huesped ? { ...habOrigen.huesped } : null;
    hDia.adultos = habOrigen.adultos;
    hDia.ninos = habOrigen.ninos;
    hDia.numHuespedes = habOrigen.numHuespedes;
    hDia.detallePersonas = habOrigen.detallePersonas || '';
    hDia.tarifaCobrada = habOrigen.tarifaCobrada ?? null;
    hDia.totalEstadia = habOrigen.totalEstadia ?? null;
    hDia.noAseo = Boolean(habOrigen.noAseo);
    hDia.noLlegoADormir = Boolean(habOrigen.noLlegoADormir);
    hDia.estadoRevisionAusencia = habOrigen.estadoRevisionAusencia || '';
    hDia.vieneConCarro = Boolean(habOrigen.vieneConCarro);
    hDia.placa = habOrigen.placa || '';
    hDia.observacionesHuesped = habOrigen.observacionesHuesped || '';
    hDia.controles = habOrigen.controles;
    hDia.toallas = habOrigen.toallasPorDia[fDia] ?? habOrigen.toallas ?? 0;
    hDia.toallasPorDia = { ...habOrigen.toallasPorDia };
    hDia.pagado = habOrigen.pagado;
    hDia.debito = habOrigen.debito;
    hDia.metodoPago = habOrigen.metodoPago;
    hDia.registradoPor = habOrigen.registradoPor;
    hDia.modificadoPor = habOrigen.modificadoPor || null;
    hDia.horaModificacion = habOrigen.horaModificacion || null;
    hDia.fechaModificacion = habOrigen.fechaModificacion || null;
    hDia.turnoRegistro = habOrigen.turnoRegistro;
    hDia.horaRegistro = habOrigen.horaRegistro;
    hDia.horaEntrada = habOrigen.horaEntrada;
    hDia.horaPago = habOrigen.horaPago;
    hDia.cargosBar = [...(habOrigen.cargosBar || [])];
    hDia.cargosLavanderia = [...(habOrigen.cargosLavanderia || [])];
    hDia.cargosPrestamo = [...(habOrigen.cargosPrestamo || [])];
    hDia.reembolsos = [...(habOrigen.reembolsos || [])];
    hDia.totalReembolsado = Number(habOrigen.totalReembolsado || 0);
    hDia.historialCambios = [...(habOrigen.historialCambios || [])];
    hDia.modoFactura = habOrigen.modoFactura;
    hDia.datosFactura = habOrigen.datosFactura ? { ...habOrigen.datosFactura } : null;
    hDia.facturaEmitida = habOrigen.facturaEmitida ? { ...habOrigen.facturaEmitida } : null;
    hDia.codigoBooking = habOrigen.codigoBooking || null;
    hDia.origenBooking = Boolean(habOrigen.origenBooking);
  }
}

function liberarDiasFuturosEstancia(habRef, desdeFechaExclusiva) {
  if (!habRef || !habRef.estanciaId) return;
  for (const [fecha, lista] of Object.entries(registrosDiarios)) {
    if (fecha <= desdeFechaExclusiva || !Array.isArray(lista)) continue;
    const hDia = lista.find(x => x.id === habRef.id && x.estanciaId === habRef.estanciaId);
    if (hDia) {
      hDia.estado = 'libre';
      hDia.esContinuacionEstancia = false;
      hDia.estanciaId = null;
      hDia.huesped = null;
      hDia.noches = 1;
      hDia.fechaIngreso = fecha;
      hDia.fechaSalida = nextDay(fecha);
      hDia.adultos = hDia.capacidad || 1;
      hDia.ninos = 0;
      hDia.detallePersonas = '';
      hDia.tarifaCobrada = null;
      hDia.totalEstadia = null;
      hDia.noAseo = false;
      hDia.noLlegoADormir = false;
      hDia.estadoRevisionAusencia = '';
      hDia.vieneConCarro = false;
      hDia.placa = '';
      hDia.observacionesHuesped = '';
      hDia.controles = 0;
      hDia.toallas = 0;
      hDia.toallasPorDia = {};
      hDia.pagado = 0;
      hDia.debito = 0;
      hDia.horaEntrada = null;
      hDia.horaRegistro = null;
      hDia.horaPago = null;
      hDia.horaSalida = null;
      hDia.cargosBar = [];
      hDia.cargosLavanderia = [];
      hDia.cargosPrestamo = [];
      hDia.reembolsos = [];
      hDia.totalReembolsado = 0;
      hDia.registradoPor = null;
      hDia.venceHoy = false;
    }
  }
}
