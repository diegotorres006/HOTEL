/* ==========================================================================
   HOTEL NORTE — GESTIÓN DE RESERVAS, ABONOS Y REASIGNACIÓN DE HABITACIONES
   Archivo: src/modules/rooms/reservations.js
   ========================================================================== */

function abrirModalAbonoReserva() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const saldoPendiente = Math.max(0, Number(hab.debito || 0));

  const badgeHab = document.getElementById('abono-hab-badge');
  if (badgeHab) badgeHab.innerText = '#' + hab.numero;

  const subtitulo = document.getElementById('abono-subtitulo');
  if (subtitulo) subtitulo.innerText = `Hotel Norte · Habitación #${hab.numero} (${hab.tipo})`;

  const titNom = document.getElementById('abono-titular-nombre');
  if (titNom) titNom.innerText = hab.huesped?.nombre || 'Reserva Sin Nombre';

  const descHab = document.getElementById('abono-hab-desc');
  if (descHab) descHab.innerText = `Hab #${hab.numero} (${hab.pisoCorto} · ${hab.tipo} ${hab.capacidad}p)`;

  const tTotal = document.getElementById('abono-tarifa-total');
  if (tTotal) tTotal.innerText = '$' + Number(hab.tarifa || 30).toFixed(2);

  const sPend = document.getElementById('abono-saldo-pendiente');
  if (sPend) sPend.innerText = '$' + saldoPendiente.toFixed(2);

  const inpMonto = document.getElementById('abono-monto-input');
  if (inpMonto) {
    inpMonto.value = saldoPendiente > 0 ? (saldoPendiente >= 10 ? '10.00' : saldoPendiente.toFixed(2)) : '10.00';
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

function confirmarGuardarAbonoReserva() {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  const saldoMax = Math.max(0, Number(hab.debito || hab.tarifa || 0));

  const inpMonto = document.getElementById('abono-monto-input');
  const resMonto = ValidadorHotelNorte.sanitizarMonto(inpMonto?.value, 0.50, 5000);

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
    if (valor > 0) {
      registrarIngresoHospedaje(valor, metodo);
    }
    guardarStorage('sesion_activa', sesionActiva);
  }

  const detalleAccion = `Hab #${hab.numero} · Abono $${valor.toFixed(2)} (${metodo}) - ${hab.huesped?.nombre || 'Reserva'}${obs ? ' [' + obs + ']' : ''}`;
  registrarAccion('ABONO', detalleAccion, hab.numero);
  guardarStorage('registros_diarios', registrosDiarios, true);

  cerrarModalAbonoReserva();
  cerrarModalDetalle();
  renderCuadrados();

  UIModal.aviso({
    titulo: 'Abono Registrado Exitosamente',
    subtitulo: `Habitación #${hab.numero} · Hotel Norte`,
    mensaje: `Se ha registrado el abono de $${valor.toFixed(2)} (${metodo}) a nombre de ${hab.huesped?.nombre || 'el huésped'}.`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Habitación', valor: '#' + hab.numero },
      { etiqueta: 'Monto Abonado', valor: '$' + valor.toFixed(2) },
      { etiqueta: 'Método de Pago', valor: metodo },
      { etiqueta: 'Saldo Pendiente', valor: '$' + hab.debito.toFixed(2) }
    ]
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

      guardarStorage('registros_diarios', registrosDiarios);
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
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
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
  const fechaCorteLbl = document.getElementById('rehab-fecha-corte-lbl');
  const bannerEl = document.getElementById('rehab-banner-info');
  const btnConf = document.getElementById('rehab-btn-confirmar');
  if (tarifaWrap) tarifaWrap.classList.toggle('hidden', !esOcupada);
  if (selModoTarifa) selModoTarifa.value = 'mantener';
  if (fechaCorteLbl) fechaCorteLbl.innerText = fechaSeleccionada;
  if (bannerEl) {
    bannerEl.innerHTML = esOcupada
      ? `<div class="flex items-center gap-1.5 font-bold text-amber-300"><span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>Cambio de Habitación en Estadía Activa (${nochesTransferir} noche(s) restantes):</div><p class="text-slate-300 leading-relaxed">Los días anteriores a <strong>${fechaSeleccionada}</strong> permanecerán en la <strong>Hab #${habActual.numero}</strong>. Desde hoy (${fechaSeleccionada}) en adelante el huésped pasará a la nueva habitación y la #${habActual.numero} quedará libre.</p>`
      : `<div class="flex items-center gap-1.5 font-bold text-purple-300"><span class="w-1.5 h-1.5 rounded-full bg-purple-400"></span>Pre-asignación Tentativa vs. Check-in Oficial:</div><p class="text-slate-300 leading-relaxed">Esta asignación da una idea previa de la habitación que ocupará el huésped y bloquea el espacio en el Rack. Puede cambiarla las veces que necesite. El <strong>Check-in</strong> oficial se realiza al momento de la llegada física del huésped.</p>`;
  }
  if (btnConf) {
    btnConf.innerHTML = `<svg class="w-4 h-4 text-purple-200" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg> ${esOcupada ? 'Trasladar a Nueva Habitación' : 'Reasignar Habitación'}`;
  }

  const origDesc = document.getElementById('rehab-origen-desc');
  if (origDesc) origDesc.innerText = habActual.origenBooking ? `Booking.com (Reserva #${habActual.codigoBooking || ''})` : 'Reserva Directa PMS';

  const selectEl = document.getElementById('rehab-select-nueva-hab');
  if (selectEl) {
    const catalogoHabs = typeof obtenerHabitacionesConfig === 'function' ? obtenerHabitacionesConfig() : DISTRIBUCION_HOTEL_NORTE;
    selectEl.innerHTML = catalogoHabs.map(d => {
      const hEstado = habsDia.find(x => x.id === d.id);
      const esMisma = d.id === habActual.id;
      let estadoTxt = '';
      let disabled = '';

      if (esMisma) {
        estadoTxt = ' [Habitación Actual]';
        disabled = 'disabled';
      } else if (hEstado && hEstado.estado === 'ocupada') {
        estadoTxt = ' [Ocupada · Check-in]';
        disabled = 'disabled';
      } else if (hEstado && hEstado.estado === 'reservada') {
        estadoTxt = ` [Reservada · ${hEstado.huesped?.nombre ? hEstado.huesped.nombre.slice(0, 16) : 'Pre-asignada'}]`;
        disabled = 'disabled';
      } else {
        const dispFut = (typeof ValidadorHotelNorte !== 'undefined' && typeof ValidadorHotelNorte.verificarDisponibilidadEstadia === 'function')
          ? ValidadorHotelNorte.verificarDisponibilidadEstadia(d.id, fechaSeleccionada, nochesTransferir, habActual.codigoBooking)
          : { disponible: true };
        if (!dispFut.disponible) {
          estadoTxt = ` [Ocupada / Reservada en ${nochesTransferir}d]`;
          disabled = 'disabled';
        } else {
          estadoTxt = ' [Disponible]';
        }
      }

      return `<option value="${d.id}" ${disabled}>
        Hab #${d.numero} (${d.pisoCorto}) · ${d.tipo} (${d.capacidad}p · ${d.conBano === false ? 'Sin baño' : 'Con baño'}) — $${d.tarifa}${estadoTxt}
      </option>`;
    }).join('');

    const primerLibre = catalogoHabs.find(d => {
      if (d.id === habActual.id) return false;
      const h = habsDia.find(x => x.id === d.id);
      if (h && h.estado !== 'libre') return false;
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

function ejecutarCambioHabitacionActiva(habActual, nuevoId, fechaCambio = fechaSeleccionada, modoTarifa = 'mantener') {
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
  const tarifaFinal = (modoTarifa === 'nueva' && destinoInfo) ? Number(destinoInfo.tarifa) : tarifaOrig;
  const diffTarifa = modoTarifa === 'nueva' ? (tarifaFinal - tarifaOrig) : 0;
  const nuevoDebito = Math.max(0, Math.round(((Number(habOrigen.debito) || 0) + diffTarifa) * 100) / 100);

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
  habDestino.pagado = Math.round((Number(habOrigen.pagado) || 0) * 100) / 100;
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
  habDestino.reembolsos = [...(habOrigen.reembolsos || [])];
  habDestino.totalReembolsado = Number(habOrigen.totalReembolsado || 0);
  habDestino.registradoPor = habOrigen.registradoPor || (typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : 'Sin Operador');
  habDestino.turnoRegistro = habOrigen.turnoRegistro || null;
  habDestino.horaRegistro = habOrigen.horaRegistro || null;
  habDestino.historialCambios = [...(habOrigen.historialCambios || [])];
  habDestino.origenBooking = Boolean(habOrigen.origenBooking);
  habDestino.codigoBooking = habOrigen.codigoBooking || null;

  if (typeof registrarCambioHabitacion === 'function') {
    registrarCambioHabitacion(habDestino, 'CAMBIO HAB', `Traslado desde Hab #${habOrigen.numero} (${nochesRestantes} noche(s) desde ${fechaRef})`);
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
    `Traslado activo: Hab #${habOrigen.numero} -> #${habDestino.numero} (${habDestino.huesped?.nombre || 'Huésped'}) · ${nochesRestantes} noche(s) desde ${fechaRef}`,
    habDestino.numero
  );

  guardarStorage('registros_diarios', registrosDiarios, true);
  if (sesionActiva) guardarStorage('sesion_activa', sesionActiva, true);

  if (typeof cerrarModalCambiarHab === 'function') cerrarModalCambiarHab();
  if (typeof cerrarModalDetalle === 'function') cerrarModalDetalle();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  UIModal.aviso({
    titulo: 'Cambio de Habitación Realizado',
    subtitulo: `Fecha de traslado: ${fechaRef} · ${nochesRestantes} noche(s) restantes`,
    mensaje: `El huésped "${habDestino.huesped?.nombre || 'Huésped'}" fue trasladado de la Hab #${habOrigen.numero} a la Hab #${habDestino.numero}. Los días previos en #${habOrigen.numero} se conservan intactos.`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Habitación Anterior (Libre hoy)', valor: '#' + habOrigen.numero },
      { etiqueta: 'Nueva Habitación Activa', valor: `#${habDestino.numero} (${destinoInfo ? destinoInfo.piso : '-'})` },
      { etiqueta: 'Tarifa Aplicada', valor: `$${Number(tarifaFinal).toFixed(2)}` },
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
    const modoTarifa = document.getElementById('rehab-modo-tarifa')?.value === 'nueva' ? 'nueva' : 'mantener';
    ejecutarCambioHabitacionActiva(habActual, nuevoId, fechaSeleccionada, modoTarifa);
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
