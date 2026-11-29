/* ==========================================================================
   HOTEL NORTE — SERVICIO DE SALIDAS (CHECK-OUT) Y MULTI-ESTANCIAS DIARIAS
   Archivo: src/modules/rooms/checkout-service.js
   ========================================================================== */

function abrirModalCheckout() {
  if (!habitacionSeleccionada) return;
  cerrarModalDetalle();

  document.getElementById('co-hab-num').innerText = '#' + habitacionSeleccionada.numero;
  document.getElementById('co-huesped-nombre').innerText = habitacionSeleccionada.huesped?.nombre || 'Huésped';
  document.getElementById('co-hora-entrada-prev').innerText = habitacionSeleccionada.horaEntrada || habitacionSeleccionada.horaRegistro || '—';
  const horaSistema = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  document.getElementById('co-hora-salida').value = horaSistema;

  const contEsperados = habitacionSeleccionada.controles || 1;
  const toaEsperadas = typeof obtenerToallasDia === 'function'
    ? obtenerToallasDia(habitacionSeleccionada, fechaSeleccionada)
    : (habitacionSeleccionada.toallas || 2);
  document.getElementById('co-controles').value = contEsperados;
  document.getElementById('co-controles-esperados').innerText = 'Entregados al ingreso: ' + contEsperados;
  document.getElementById('co-toallas').value = toaEsperadas;
  document.getElementById('co-toallas-esperadas').innerText = 'Dotación del día: ' + toaEsperadas;

  const debito = habitacionSeleccionada.debito || 0;
  const alertDebito = document.getElementById('co-alerta-debito');
  if (debito > 0) {
    alertDebito.classList.remove('hidden');
    document.getElementById('co-monto-debito').innerText = '$' + debito.toFixed(2);
  } else {
    alertDebito.classList.add('hidden');
  }

  document.getElementById('modal-checkout').classList.remove('hidden');
}

function cerrarModalCheckout() {
  document.getElementById('modal-checkout').classList.add('hidden');
}

function confirmarSalidaHuesped() {
  if (!habitacionSeleccionada) return;
  const debitoPendiente = Number(habitacionSeleccionada.debito || 0);
  const nom = habitacionSeleccionada.huesped?.nombre || 'el huésped';

  if (debitoPendiente > 0.05) {
    UIModal.confirmar({
      titulo: 'Alerta: Saldo Pendiente sin Cobrar',
      subtitulo: `Habitación #${habitacionSeleccionada.numero} · Saldo: $${debitoPendiente.toFixed(2)}`,
      mensaje: `El huésped "${nom}" mantiene un saldo pendiente de $${debitoPendiente.toFixed(2)} USD.\n\n¿Desea registrar el Check-out de todas formas y marcar la deuda como pendiente de cobro?`,
      textoConfirmar: 'Sí, Registrar Salida con Deuda',
      tipo: 'alerta',
      onConfirm: () => {
        ejecutarSalidaHuespedEfectiva();
      }
    });
    return;
  }

  ejecutarSalidaHuespedEfectiva();
}

function ejecutarSalidaHuespedEfectiva() {
  if (!habitacionSeleccionada) return;
  const horaSal = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const cDevueltos = parseInt(document.getElementById('co-controles').value) || 0;
  const tDevueltas = parseInt(document.getElementById('co-toallas').value) || 0;
  const nom = habitacionSeleccionada.huesped?.nombre || '';
  const debitoPrevio = Number(habitacionSeleccionada.debito || 0);
  const toallasDiaSalida = typeof obtenerToallasDia === 'function'
    ? obtenerToallasDia(habitacionSeleccionada, fechaSeleccionada)
    : (habitacionSeleccionada.toallas || 0);

  if (!Array.isArray(habitacionSeleccionada.estanciasPasadas)) {
    habitacionSeleccionada.estanciasPasadas = [];
  }

  const estanciaFinalizada = {
    numeroEstancia: habitacionSeleccionada.estanciasPasadas.length + 1,
    huesped: nom,
    cedula: habitacionSeleccionada.huesped?.cedula || '—',
    procedencia: habitacionSeleccionada.huesped?.procedencia || '—',
    telefono: habitacionSeleccionada.huesped?.telefono || '—',
    numHuespedes: habitacionSeleccionada.numHuespedes || 1,
    adultos: habitacionSeleccionada.adultos ?? habitacionSeleccionada.numHuespedes ?? 1,
    ninos: habitacionSeleccionada.ninos || 0,
    noches: habitacionSeleccionada.noches || 1,
    fechaIngreso: habitacionSeleccionada.fechaIngreso || fechaSeleccionada,
    fechaSalida: habitacionSeleccionada.fechaSalida || fechaSeleccionada,
    vieneConCarro: Boolean(habitacionSeleccionada.vieneConCarro),
    placa: habitacionSeleccionada.placa || '',
    controlesEntrada: habitacionSeleccionada.controles || 0,
    toallasEntrada: toallasDiaSalida,
    toallasPorDia: { ...(habitacionSeleccionada.toallasPorDia || {}) },
    horaEntrada: habitacionSeleccionada.horaEntrada || habitacionSeleccionada.horaRegistro || '—',
    horaPago: habitacionSeleccionada.horaPago || habitacionSeleccionada.horaRegistro || '—',
    pagado: Number(habitacionSeleccionada.pagado || 0),
    debito: debitoPrevio,
    metodoPago: habitacionSeleccionada.metodoPago || 'Efectivo',
    horaSalida: horaSal,
    controlesSalida: cDevueltos,
    toallasSalida: tDevueltas,
    // adultos y ninos ya consolidados arriba
    // ninos preservado arriba
    detallePersonas: habitacionSeleccionada.detallePersonas || '',
    noAseo: Boolean(habitacionSeleccionada.noAseo),
    esMomento: Boolean(habitacionSeleccionada.esMomento),
    horaRetiroPrevista: habitacionSeleccionada.horaRetiroPrevista || '',
    politicaMadrugada: habitacionSeleccionada.politicaMadrugada || 'normal',
    porcentajeRecargoMadrugada: Number(habitacionSeleccionada.porcentajeRecargoMadrugada || 0),
    recargoMadrugada: Number(habitacionSeleccionada.recargoMadrugada || 0),
    salidaMediodiaMismoDia: Boolean(habitacionSeleccionada.salidaMediodiaMismoDia),
    noLlegoADormir: Boolean(habitacionSeleccionada.noLlegoADormir),
    estadoRevisionAusencia: habitacionSeleccionada.estadoRevisionAusencia || '',
    totalEstadia: habitacionSeleccionada.totalEstadia ?? null,
    tarifaCobrada: habitacionSeleccionada.tarifaCobrada ?? null,
    registradoPor: habitacionSeleccionada.registradoPor || (typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : 'Sin Operador'),
    modificadoPor: habitacionSeleccionada.modificadoPor || null,
    salidaRegistradaPor: typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva ? sesionActiva.empleado.nombre : 'Sin Operador'),
    turnoRegistro: habitacionSeleccionada.turnoRegistro || (sesionActiva ? sesionActiva.turno : 'Sin horario'),
    observaciones: habitacionSeleccionada.huesped?.obs || habitacionSeleccionada.observaciones || '',
    cargosBar: [...(habitacionSeleccionada.cargosBar || [])],
    cargosLavanderia: [...(habitacionSeleccionada.cargosLavanderia || [])],
    cargosPrestamo: [...(habitacionSeleccionada.cargosPrestamo || [])],
    reembolsos: [...(habitacionSeleccionada.reembolsos || [])],
    totalReembolsado: Number(habitacionSeleccionada.totalReembolsado || 0),
    ajustesCambioHab: [...(habitacionSeleccionada.ajustesCambioHab || [])],
    totalAjustesCambio: Number(habitacionSeleccionada.totalAjustesCambio || 0),
    historialCambios: [...(habitacionSeleccionada.historialCambios || [])],
    estadoEstancia: 'finalizada',
    tarifa: habitacionSeleccionada.tarifa
  };

  habitacionSeleccionada.estanciasPasadas.push(estanciaFinalizada);
  habitacionSeleccionada.registroSalidaPrevio = estanciaFinalizada;

  if (typeof registrarCheckoutEnClienteBD === 'function') {
    registrarCheckoutEnClienteBD(habitacionSeleccionada, estanciaFinalizada);
  }

  habitacionSeleccionada.horaSalida = horaSal;
  habitacionSeleccionada.controlesSalida = cDevueltos;
  habitacionSeleccionada.toallasSalida = tDevueltas;

  const obsDeuda = debitoPrevio > 0 ? ` [SALDO PENDIENTE: $${debitoPrevio.toFixed(2)}]` : '';
  registrarAccion('CHECK-OUT', 'Hab #' + habitacionSeleccionada.numero + ' - ' + nom + ' · Salida: ' + horaSal + obsDeuda, habitacionSeleccionada.numero);

  if (typeof liberarDiasFuturosEstancia === 'function') {
    liberarDiasFuturosEstancia(habitacionSeleccionada, fechaSeleccionada);
  }

  habitacionSeleccionada.estado = 'libre';
  habitacionSeleccionada.pendienteLimpieza = true;
  habitacionSeleccionada.limpiezaCompletadaHoy = false;
  habitacionSeleccionada.ultimaSalidaParaLimpieza = horaSal;
  habitacionSeleccionada.aseoRealizadoHoy = false;
  habitacionSeleccionada.esContinuacionEstancia = false;
  habitacionSeleccionada.estanciaId = null;
  habitacionSeleccionada.huesped = null;
  habitacionSeleccionada.noches = 1;
  habitacionSeleccionada.fechaIngreso = fechaSeleccionada;
  habitacionSeleccionada.fechaSalida = nextDay(fechaSeleccionada);
  habitacionSeleccionada.adultos = habitacionSeleccionada.capacidad || 1;
  habitacionSeleccionada.ninos = 0;
  habitacionSeleccionada.detallePersonas = '';
  habitacionSeleccionada.tarifaCobrada = null;
  habitacionSeleccionada.totalEstadia = null;
  habitacionSeleccionada.noAseo = false;
  habitacionSeleccionada.esMomento = false;
  habitacionSeleccionada.horaRetiroPrevista = '';
  habitacionSeleccionada.politicaMadrugada = 'normal';
  habitacionSeleccionada.porcentajeRecargoMadrugada = 0;
  habitacionSeleccionada.recargoMadrugada = 0;
  habitacionSeleccionada.salidaMediodiaMismoDia = false;
  habitacionSeleccionada.noLlegoADormir = false;
  habitacionSeleccionada.estadoRevisionAusencia = '';
  habitacionSeleccionada.vieneConCarro = false;
  habitacionSeleccionada.placa = '';
  habitacionSeleccionada.observacionesHuesped = '';
  habitacionSeleccionada.pagado = 0;
  habitacionSeleccionada.debito = 0;
  habitacionSeleccionada.controles = 0;
  habitacionSeleccionada.toallas = 0;
  habitacionSeleccionada.toallasPorDia = {};
  habitacionSeleccionada.horaEntrada = null;
  habitacionSeleccionada.horaRegistro = null;
  habitacionSeleccionada.horaPago = null;
  habitacionSeleccionada.horaSalida = null;
  habitacionSeleccionada.controlesSalida = null;
  habitacionSeleccionada.toallasSalida = null;
  habitacionSeleccionada.venceHoy = false;
  habitacionSeleccionada.origenBooking = false;
  habitacionSeleccionada.codigoBooking = null;
  habitacionSeleccionada.observaciones = '';
  habitacionSeleccionada.cargosBar = [];
  habitacionSeleccionada.cargosLavanderia = [];
  habitacionSeleccionada.cargosPrestamo = [];
  habitacionSeleccionada.reembolsos = [];
  habitacionSeleccionada.totalReembolsado = 0;
  habitacionSeleccionada.ajustesCambioHab = [];
  habitacionSeleccionada.totalAjustesCambio = 0;
  habitacionSeleccionada.registradoPor = null;
  habitacionSeleccionada.modificadoPor = null;
  habitacionSeleccionada.horaModificacion = null;
  habitacionSeleccionada.fechaModificacion = null;
  habitacionSeleccionada.historialCambios = [];

  guardarStorage('registros_diarios', registrosDiarios, true);
  cerrarModalCheckout();
  renderCuadrados();
  if (modoVistaActual === 'hoja') renderTablaHojaRegistro();

  UIModal.aviso({
    titulo: 'Salida Registrada Exitosamente',
    subtitulo: `Habitación #${habitacionSeleccionada.numero} · Pendiente de Limpieza`,
    mensaje: `Se ha registrado formalmente el Check-out de "${nom}". La habitación quedó marcada como pendiente de limpieza completa; regístrela como limpiada en «Registrar Actividad» para volver a hospedar.`,
    tipo: 'exito'
  });
}
