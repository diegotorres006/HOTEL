/* ==========================================================================
   HOTEL NORTE — SERVICIO DE REGISTRO E INGRESO (CHECK-IN)
   Archivo: src/modules/rooms/checkin-service.js
   ========================================================================== */

window._ultimaCedulaCheckin = '';
window._cinDetalleManual = false;
window._cinAutoSyncPagado = true;

function toggleCampoPlacaCin(vieneConCarro) {
  const wrap = document.getElementById('cin-placa-wrap');
  const inp = document.getElementById('cin-placa');
  if (wrap) wrap.classList.toggle('hidden', !vieneConCarro);
  if (!vieneConCarro && inp) inp.value = '';
  if (vieneConCarro && inp) setTimeout(() => inp.focus(), 60);
}

function recalcularPersonasCin() {
  const inpAd = document.getElementById('cin-adultos');
  const inpNi = document.getElementById('cin-ninos');
  const inpTot = document.getElementById('cin-num-huespedes');
  const _ninosTmp = Math.max(0, Math.min(15, parseInt(inpNi?.value, 10) || 0));
  const _rawAd = parseInt(inpAd?.value, 10);
  const adultos = Math.max(_ninosTmp > 0 ? 0 : 1, Math.min(15, Number.isNaN(_rawAd) ? 1 : _rawAd));
  const ninos = Math.max(0, Math.min(15, parseInt(inpNi?.value, 10) || 0));
  if (inpTot) inpTot.value = String(adultos + ninos);
  actualizarResumenEstadiaCin();
}

function actualizarDetalleFacturaDefaultCin() {
  const inpDet = document.getElementById('cin-factura-detalle');
  if (!inpDet || window._cinDetalleManual) return;
  const noches = Math.max(1, parseInt(document.getElementById('cin-noches')?.value, 10) || 1);
  const habNum = habitacionSeleccionada?.numero || '--';
  inpDet.value = `Servicio de hospedaje por ${noches} ${noches === 1 ? 'noche' : 'noches'} - Hab #${habNum}`;
}

function formatearDetallePersonas(adultos = 1, ninos = 0) {
  const _rawAdFmt = parseInt(adultos, 10);
  const ad = Math.max((parseInt(ninos, 10) || 0) > 0 ? 0 : 1, Number.isNaN(_rawAdFmt) ? 1 : _rawAdFmt);
  const ni = Math.max(0, parseInt(ninos, 10) || 0);
  const txtAd = `${ad} ${ad === 1 ? 'adulto' : 'adultos'}`;
  if (ad === 0 && ni > 0) return `${ni} ${ni === 1 ? 'niño' : 'niños'}`;
  return ni > 0 ? `${txtAd} y ${ni} ${ni === 1 ? 'niño' : 'niños'}` : txtAd;
}

function actualizarEstadoCheckAseoCin() {
  const chk = document.getElementById('cin-no-aseo');
  const badge = document.getElementById('cin-aseo-estado-badge');
  if (!badge) return;
  const noAseo = Boolean(chk && chk.checked);
  if (noAseo) {
    badge.innerText = 'NO ASEO (No limpiar)';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-rose-100 text-rose-800 border border-rose-300';
  } else {
    badge.innerText = '✓ Sí Aseo';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300';
  }
}

function actualizarResumenEstadiaCin() {
  const adultos = Math.max(1, parseInt(document.getElementById('cin-adultos')?.value, 10) || 1);
  const ninos = Math.max(0, parseInt(document.getElementById('cin-ninos')?.value, 10) || 0);
  const noches = Math.max(1, parseInt(document.getElementById('cin-noches')?.value, 10) || 1);
  const pTxt = formatearDetallePersonas(adultos, ninos);
  const badgeEl = document.getElementById('cin-personas-detalle-badge');
  if (badgeEl) {
    badgeEl.innerText = `${pTxt} (${adultos + ninos} total)`;
  }
  const resEl = document.getElementById('cin-resumen-calculo');
  if (resEl) {
    const nTxt = `${noches} ${noches === 1 ? 'noche' : 'noches'}`;
    const tarifaBase = habitacionSeleccionada ? Number(habitacionSeleccionada.tarifa || 0) : 0;
    resEl.innerText = `${pTxt} · ${nTxt} · Base $${tarifaBase.toFixed(2)}/noche (Tarifa ajustable)`;
  }
}

function recalcularEstadiaCin(recalcularMonto = false) {
  const inpNoches = document.getElementById('cin-noches');
  const noches = Math.max(1, Math.min(60, parseInt(inpNoches?.value, 10) || 1));
  const fechaSalida = sumarDiasISO(fechaSeleccionada, noches);
  const elSalida = document.getElementById('cin-fecha-salida-txt');
  if (elSalida) elSalida.innerText = formatearFechaCortaDMY(fechaSalida);

  if (recalcularMonto && habitacionSeleccionada) {
    const nuevoTotal = Number(habitacionSeleccionada.tarifa || 0) * noches;
    const inpTotal = document.getElementById('cin-total');
    const inpPag = document.getElementById('cin-pagado');
    if (inpTotal) inpTotal.value = Number.isInteger(nuevoTotal) ? String(nuevoTotal) : nuevoTotal.toFixed(2);
    if (inpPag && window._cinAutoSyncPagado) {
      const esRes = fechaSeleccionada > FECHA_HOY;
      const valPagIni = esRes ? Math.round(nuevoTotal * 0.5 * 100) / 100 : nuevoTotal;
      inpPag.value = Number.isInteger(valPagIni) ? String(valPagIni) : valPagIni.toFixed(2);
    }
    calcularDebitoCin();
  }
  actualizarResumenEstadiaCin();
  actualizarDetalleFacturaDefaultCin();
}

function procesarBusquedaCedula(cedula) {
  cedula = (cedula || '').trim();
  const badge = document.getElementById('cin-cedula-badge');
  const alertaLN = document.getElementById('alerta-lista-negra');
  const notifFrec = document.getElementById('notif-cliente-frecuente');
  const btnConf = document.getElementById('btn-confirmar-ingreso');

  alertaLN.classList.add('hidden');
  notifFrec.classList.add('hidden');
  badge.classList.add('hidden');
  btnConf.disabled = false;
  btnConf.className = 'bg-blue-700 hover:bg-blue-600 text-white font-extrabold uppercase tracking-wider px-8 py-2.5 rounded-lg transition text-sm shadow-md';
  btnConf.innerText = fechaSeleccionada > FECHA_HOY ? 'CONFIRMAR RESERVA' : 'REGISTRAR';

  if (cedula !== window._ultimaCedulaCheckin) {
    window._ultimaCedulaCheckin = '';
    ['cin-nombre', 'cin-procedencia', 'cin-telefono', 'cin-ruc', 'cin-razon', 'cin-correo', 'cin-tel-factura'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = 'CUENCA';
  }

  if (cedula.length < 10) return;
  window._ultimaCedulaCheckin = cedula;
  const c = baseHistoricaHuespedes.find(x => x.cedula === cedula);
  if (!c) {
    badge.innerText = 'CONSULTANDO SRI / D2FAC...';
    badge.classList.remove('hidden');
    badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-blue-950 text-sky-300 border border-blue-700';
    consultarCedulaEnD2FacParaCheckin(cedula);
    return;
  }
  if (c.esListaNegra) {
    badge.innerText = 'RESTRINGIDO';
    badge.classList.remove('hidden');
    badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-red-700 text-white';
    document.getElementById('lista-negra-motivo').innerText = c.motivoListaNegra;
    alertaLN.classList.remove('hidden');
    document.getElementById('cin-nombre').value = c.nombre;
    document.getElementById('cin-procedencia').value = c.procedencia;
    document.getElementById('cin-telefono').value = c.telefono;
    btnConf.className = 'bg-red-800 hover:bg-red-700 text-white font-semibold px-6 py-2 rounded-lg transition text-xs shadow-xs';
    btnConf.innerText = 'Autorizar Ingreso Bajo Responsabilidad';
    return;
  }
  badge.innerText = 'CLIENTE REGISTRADO (' + c.visitasPrevias + ' estancias)';
  badge.classList.remove('hidden');
  badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700';
  document.getElementById('cin-nombre').value = c.nombre;
  document.getElementById('cin-procedencia').value = c.procedencia;
  document.getElementById('cin-telefono').value = c.telefono;
  if (c.ruc) {
    document.getElementById('cin-ruc').value = c.ruc;
    document.getElementById('cin-razon').value = c.razonSocial || '';
    document.getElementById('cin-correo').value = c.correo || '';
    document.getElementById('cin-direccion').value = c.direccion || '';
  }
  document.getElementById('frecuente-detalle').innerText = 'Datos cargados automáticamente. ' + c.visitasPrevias + ' registros previos sin incidencias.';
  notifFrec.classList.remove('hidden');
}

function clickCuadrado(id) {
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const hab = habs.find(x => x.id === id);
  if (!hab) return;
  habitacionSeleccionada = hab;

  const esPasado = fechaSeleccionada < FECHA_HOY;
  const esFuturo = fechaSeleccionada > FECHA_HOY;

  if (esPasado) {
    if (hab.estado === 'ocupada') abrirModalDetalle(hab, 'pasado');
    else {
      UIModal.aviso({
        titulo: 'Archivo Histórico Cerrado',
        subtitulo: formatearFechaLegible(fechaSeleccionada),
        mensaje: 'Esta habitación permaneció en estado ' + hab.estado.toUpperCase() + ' en la fecha seleccionada. No se admiten registros retroactivos.',
        tipo: 'alerta'
      });
    }
    return;
  }

  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Autenticación de Operador Requerida',
      mensaje: 'Seleccione su usuario e ingrese su clave PIN para operar en el turno actual.',
      tipo: 'alerta',
      onClose: () => abrirModalLoginEmpleado()
    });
    return;
  }

  if (esFuturo) {
    if (hab.estado === 'libre') abrirModalCheckin(hab, 'reserva');
    else abrirModalDetalle(hab, hab.estado === 'reservada' ? 'reserva' : 'hoy');
    return;
  }

  if (hab.estado === 'libre') abrirModalCheckin(hab, 'checkin');
  else if (hab.estado === 'ocupada' || hab.estado === 'reservada') abrirModalDetalle(hab, hab.estado === 'reservada' ? 'reserva' : 'hoy');
  else if (hab.estado === 'sucia') {
    hab.estado = 'libre';
    guardarStorage('registros_diarios', registrosDiarios);
    abrirModalCheckin(hab, 'checkin');
  }
}

function limpiarCamposModalCheckin() {
  window._ultimaCedulaCheckin = '';
  window._cinDetalleManual = false;
  ['cin-cedula', 'cin-nombre', 'cin-procedencia', 'cin-telefono', 'cin-placa', 'cin-obs', 'cin-ruc', 'cin-razon', 'cin-correo', 'cin-tel-factura', 'cin-factura-detalle']
    .forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  if (document.getElementById('cin-carro-no')) document.getElementById('cin-carro-no').checked = true;
  if (document.getElementById('cin-carro-si')) document.getElementById('cin-carro-si').checked = false;
  if (document.getElementById('cin-no-aseo')) document.getElementById('cin-no-aseo').checked = false;
  actualizarEstadoCheckAseoCin();
  toggleCampoPlacaCin(false);
  if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = 'CUENCA';
  if (document.getElementById('cin-estado-busqueda-d2fac')) document.getElementById('cin-estado-busqueda-d2fac').innerText = '';
  seleccionarModoFacturaCin('ninguna');
}

function abrirModalCheckin(hab, modo) {
  const esReserva = modo === 'reserva';
  window._cinAutoSyncPagado = true;
  document.getElementById('cin-hab-num').innerText = 'HAB ' + hab.numero;
  const elHabInfo = document.getElementById('cin-hab-info');
  if (elHabInfo) {
    const banoLbl = hab.conBano === false ? 'Sin baño' : 'Con baño';
    elHabInfo.innerText = `${hab.pisoCorto || ''} · ${hab.tipo} (${hab.descripcionCamas || ''}) · ${banoLbl} · $${Number(hab.tarifa || 0).toFixed(2)}/noche`;
  }

  document.getElementById('cin-modal-titulo').innerText = esReserva ? 'Registro de Reserva Futura' : 'Registro de Ingreso (Check-in)';

  document.getElementById('cin-aviso-futuro').classList.toggle('hidden', !esReserva);
  if (esReserva) document.getElementById('cin-aviso-fecha-texto').innerText = formatearFechaLegible(fechaSeleccionada);
  const ahoraHora = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  if (document.getElementById('cin-hora-entrada')) document.getElementById('cin-hora-entrada').value = ahoraHora;
  if (document.getElementById('cin-hora-pago')) document.getElementById('cin-hora-pago').value = ahoraHora;
  if (document.getElementById('cin-noches')) document.getElementById('cin-noches').value = '1';
  if (document.getElementById('cin-adultos')) document.getElementById('cin-adultos').value = '1';
  if (document.getElementById('cin-ninos')) document.getElementById('cin-ninos').value = '0';
  if (document.getElementById('cin-num-huespedes')) document.getElementById('cin-num-huespedes').value = '1';
  document.getElementById('cin-seccion-dotacion').classList.toggle('hidden', esReserva);
  document.getElementById('cin-titulo-pagos').innerText = esReserva ? 'Liquidación de Anticipo de Reserva' : 'Liquidación de Hospedaje';
  document.getElementById('cin-lbl-pagado').innerText = esReserva ? 'Anticipo Recibido ($)' : 'Valor Pagado ($)';
  document.getElementById('btn-confirmar-ingreso').innerText = esReserva ? 'CONFIRMAR RESERVA' : 'REGISTRAR';
  document.getElementById('btn-confirmar-ingreso').className = 'bg-blue-700 hover:bg-blue-600 text-white font-extrabold uppercase tracking-wider px-8 py-2.5 rounded-lg transition text-sm shadow-md';

  limpiarCamposModalCheckin();
  recalcularEstadiaCin(true);

  if (sesionActiva) {
    const eb = document.getElementById('cin-empleado-badge'); if (eb) eb.innerText = sesionActiva.empleado.nombre;
    const tb = document.getElementById('cin-turno-badge'); if (tb) tb.innerText = sesionActiva.turno;
    const hr = document.getElementById('cin-hora-registro'); if (hr) hr.innerText = ahoraHora;
  }

  document.getElementById('alerta-lista-negra').classList.add('hidden');
  document.getElementById('notif-cliente-frecuente').classList.add('hidden');
  document.getElementById('cin-cedula-badge').classList.add('hidden');

  document.getElementById('modal-checkin').classList.remove('hidden');
  setTimeout(() => document.getElementById('cin-cedula').focus(), 150);
}

function cerrarModalCheckin() {
  document.getElementById('modal-checkin').classList.add('hidden');
}

function calcularDebitoCin() {
  const total = parseFloat(document.getElementById('cin-total').value) || 0;
  const pag = parseFloat(document.getElementById('cin-pagado').value) || 0;
  document.getElementById('cin-debito').value = '$' + Math.max(0, total - pag).toFixed(2);
}

async function guardarRegistro() {
  const nomRaw = document.getElementById('cin-nombre').value;
  const ciRaw = document.getElementById('cin-cedula').value;

  // 1. Doble validación de identidad del huésped
  const valNom = ValidadorHotelNorte.sanitizarTexto(nomRaw, 3, 100);
  if (!valNom.valido) {
    UIModal.aviso({
      titulo: 'Nombre de Huésped Requerido',
      mensaje: 'Ingrese el nombre completo del huésped (mínimo 3 caracteres alfabéticos).',
      tipo: 'alerta'
    });
    return;
  }

  const valDoc = ValidadorHotelNorte.validarIdentificacionHuesped(ciRaw);
  if (!valDoc.valido) {
    UIModal.aviso({
      titulo: 'Identificación No Válida',
      mensaje: valDoc.mensaje,
      tipo: 'alerta'
    });
    return;
  }

  const nom = valNom.texto;
  const ci = String(ciRaw).trim();
  const habTarget = habitacionSeleccionada;
  if (!habTarget) return;

  const esReserva = fechaSeleccionada > FECHA_HOY;
  const noches = Math.max(1, Math.min(60, parseInt(document.getElementById('cin-noches')?.value, 10) || 1));
  const _niCin = Math.max(0, Math.min(15, parseInt(document.getElementById('cin-ninos')?.value, 10) || 0));
  const _rawAdCin = parseInt(document.getElementById('cin-adultos')?.value, 10);
  const adultos = Math.max(_niCin > 0 ? 0 : 1, Math.min(15, Number.isNaN(_rawAdCin) ? 1 : _rawAdCin));
  const ninos = Math.max(0, Math.min(15, parseInt(document.getElementById('cin-ninos')?.value, 10) || 0));
  const vieneConCarro = Boolean(document.getElementById('cin-carro-si')?.checked);
  const placa = vieneConCarro ? (document.getElementById('cin-placa')?.value || '').trim().toUpperCase() : '';

  if (vieneConCarro && !placa) {
    UIModal.aviso({
      titulo: 'Placa de Vehículo Requerida',
      mensaje: 'Seleccionó que el huésped viene con carro. Ingrese la placa del vehículo o marque "No".',
      tipo: 'alerta'
    });
    return;
  }

  // 2. Doble validación de disponibilidad multi-día (prevención absoluta de Overbooking/colisión)
  if (!esReserva && habTarget.estado === 'ocupada') {
    UIModal.aviso({
      titulo: 'Habitación Ya Ocupada',
      mensaje: `La Habitación #${habTarget.numero} ya se encuentra ocupada por ${habTarget.huesped?.nombre || 'otro huésped'}. Debe registrar la salida (Check-out) de la estancia previa antes de asignar un nuevo huésped.`,
      tipo: 'alerta'
    });
    return;
  }
  if (typeof ValidadorHotelNorte !== 'undefined' && noches > 1) {
    for (let dIdx = 1; dIdx < noches; dIdx++) {
      const fCheck = sumarDiasISO(fechaSeleccionada, dIdx);
      const valMulti = ValidadorHotelNorte.verificarDisponibilidadEstadia(habTarget.id, fCheck, 1, habTarget.codigoBooking, habTarget.estanciaId);
      if (!valMulti.disponible) {
        UIModal.aviso({
          titulo: 'Colisión de Disponibilidad Multi-Día',
          mensaje: valMulti.motivo,
          tipo: 'alerta'
        });
        return;
      }
    }
  }

  // 3. Doble validación de montos monetarios (sin NaN, sin negativos)
  const valTotal = ValidadorHotelNorte.sanitizarMonto(document.getElementById('cin-total').value, 1, 3000);
  if (!valTotal.valido) {
    UIModal.aviso({
      titulo: 'Tarifa Inválida',
      mensaje: `El total de la tarifa no es válido: ${valTotal.error}`,
      tipo: 'alerta'
    });
    return;
  }

  const valPagado = ValidadorHotelNorte.sanitizarMonto(document.getElementById('cin-pagado').value, 0, 5000);
  if (!valPagado.valido) {
    UIModal.aviso({
      titulo: 'Monto Pagado Inválido',
      mensaje: `El monto pagado no es válido: ${valPagado.error}`,
      tipo: 'alerta'
    });
    return;
  }

  const total = valTotal.valor;
  const pagado = valPagado.valor;
  const debito = Math.max(0, Math.round((total - pagado) * 100) / 100);

  // 4. Doble validación de datos de facturación electrónica SRI
  const modoFac = document.getElementById('cin-modo-factura')?.value || 'ninguna';
  let rucFac = '', razonFac = '', correoFac = '', dirFac = '', telFac = '', detalleFac = '';
  if (modoFac !== 'ninguna') {
    rucFac = (document.getElementById('cin-ruc')?.value || '').trim();
    razonFac = (document.getElementById('cin-razon')?.value || '').trim();
    correoFac = (document.getElementById('cin-correo')?.value || '').trim() || 'hotelnortecuenca@gmail.com';
    dirFac = (document.getElementById('cin-direccion')?.value || '').trim() || 'CUENCA';
    telFac = (document.getElementById('cin-tel-factura')?.value || '').trim() || (document.getElementById('cin-telefono')?.value || '').trim() || '';
    detalleFac = (document.getElementById('cin-factura-detalle')?.value || '').trim() || `Servicio de hospedaje por ${noches} ${noches === 1 ? 'noche' : 'noches'} - Hab #${habTarget.numero}`;

    const valSRI = ValidadorHotelNorte.validarFacturacionSRI({
      modo: modoFac,
      ruc: rucFac,
      nombres: razonFac,
      email: correoFac,
      montoTotal: pagado > 0 ? pagado : total,
      habNumero: habTarget.numero
    });

    if (!valSRI.valido) {
      UIModal.aviso({
        titulo: 'Datos de Facturación SRI Incompletos o Inválidos',
        mensaje: valSRI.errores.join('\n'),
        tipo: 'alerta'
      });
      return;
    }
  }

  const metodo = document.getElementById('cin-metodo-pago').value;
  const ahora = new Date();
  const horaSistema = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(ahora);
  const obsTexto = (document.getElementById('cin-obs')?.value || '').trim();
  const numHuesElegido = adultos + ninos;
  const noAseo = Boolean(document.getElementById('cin-no-aseo')?.checked);
  const detallePersonas = formatearDetallePersonas(adultos, ninos);

  habTarget.estado = esReserva ? 'reservada' : 'ocupada';
  habTarget.venceHoy = noches === 1;
  habTarget.noches = noches;
  habTarget.fechaIngreso = fechaSeleccionada;
  habTarget.fechaSalida = sumarDiasISO(fechaSeleccionada, noches);
  habTarget.adultos = adultos;
  habTarget.ninos = ninos;
  habTarget.detallePersonas = detallePersonas;
  habTarget.totalEstadia = total;
  habTarget.tarifaCobrada = noches > 0 ? Math.round((total / noches) * 100) / 100 : Number(habTarget.tarifa || 0);
  habTarget.noAseo = noAseo;
  habTarget.vieneConCarro = vieneConCarro;
  habTarget.placa = placa;
  habTarget.observacionesHuesped = obsTexto;
  habTarget.huesped = {
    nombre: nom,
    cedula: ci,
    procedencia: document.getElementById('cin-procedencia').value,
    telefono: document.getElementById('cin-telefono').value,
    obs: obsTexto,
    placa: placa
  };
  habTarget.controles = esReserva ? 0 : (parseInt(document.getElementById('cin-controles').value) || 0);
  habTarget.toallas = esReserva ? 0 : (parseInt(document.getElementById('cin-toallas').value) || 0);
  habTarget.toallasPorDia = esReserva ? {} : { [fechaSeleccionada]: habTarget.toallas };
  habTarget.cargosLavanderia = habTarget.cargosLavanderia || [];
  habTarget.pagado = pagado;
  habTarget.debito = debito;
  habTarget.metodoPago = metodo;

  habTarget.modoFactura = modoFac;
  if (modoFac === 'ninguna') {
    habTarget.datosFactura = null;
    habTarget.facturaEmitida = null;
  } else {
    habTarget.datosFactura = {
      modo: modoFac,
      ruc: rucFac,
      razonSocial: razonFac,
      correo: correoFac,
      direccion: dirFac,
      telefono: telFac,
      detalle: detalleFac
    };
  }

  const operadorActivo = typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva ? sesionActiva.empleado.nombre : 'Sin Operador');
  habTarget.registradoPor = operadorActivo;
  habTarget.modificadoPor = null;
  habTarget.horaModificacion = null;
  habTarget.fechaModificacion = null;
  habTarget.turnoRegistro = sesionActiva ? sesionActiva.turno : 'Sin horario';
  habTarget.horaRegistro = horaSistema;
  habTarget.horaEntrada = horaSistema;
  habTarget.horaPago = horaSistema;
  habTarget.numHuespedes = numHuesElegido;
  habTarget.horaSalida = null;
  habTarget.controlesSalida = null;
  habTarget.toallasSalida = null;
  habTarget.historialCambios = [{
    tipo: esReserva ? 'RESERVA' : 'CHECK-IN',
    detalle: `${nom} · ${detallePersonas} · $${Number(pagado || 0).toFixed(2)}`,
    empleado: operadorActivo,
    fecha: typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY,
    hora: horaSistema
  }];

  if (typeof sincronizarEstanciaMultiDia === 'function') {
    sincronizarEstanciaMultiDia(habTarget, fechaSeleccionada, noches);
  }

  const existingGuest = baseHistoricaHuespedes.find(c => c.cedula === ci);
  if (!existingGuest) {
    baseHistoricaHuespedes.push({
      cedula: ci,
      nombre: nom,
      procedencia: document.getElementById('cin-procedencia').value,
      telefono: document.getElementById('cin-telefono').value,
      ruc: modoFac === 'empresa' ? rucFac : ci,
      razonSocial: modoFac === 'empresa' ? razonFac : nom,
      correo: correoFac,
      direccion: dirFac,
      visitasPrevias: 1,
      esListaNegra: false
    });
  } else if (modoFac === 'empresa') {
    existingGuest.ruc = rucFac;
    existingGuest.razonSocial = razonFac;
    existingGuest.correo = correoFac;
    existingGuest.direccion = dirFac;
  }
  guardarStorage('huespedes_db', baseHistoricaHuespedes);

  if (sesionActiva) {
    if (pagado > 0) {
      registrarIngresoHospedaje(pagado, metodo);
    }
    sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + debito) * 100) / 100;

    const etqFac = modoFac === 'ninguna' ? 'Sin factura' : (modoFac === 'empresa' ? 'Factura Empresa (' + rucFac + ')' : 'Factura Usuario (' + rucFac + ')');
    const tipo = esReserva ? 'RESERVA' : 'CHECK-IN';
    registrarAccion(tipo, 'Hab #' + habTarget.numero + ' - ' + nom + ' [' + detallePersonas + '] (ID: ' + ci + ') · ' + (noAseo ? 'NO ASEO' : 'Sí Aseo') + ' · $' + pagado.toFixed(2) + ' ' + metodo + ' · ' + etqFac, habTarget.numero);
    guardarStorage('sesion_activa', sesionActiva);
  }

  // Si esta habitación correspondía a una reserva pre-asignada de Booking, confirmar Check-in oficial
  if (habTarget.codigoBooking) {
    const bkRes = reservasBooking.find(x => String(x.codigoBooking) === String(habTarget.codigoBooking));
    if (bkRes) {
      bkRes.recibido = true;
      guardarStorage('reservas_booking', reservasBooking);
      if (typeof actualizarBadgeBookingHeader === 'function') {
        actualizarBadgeBookingHeader();
      }
      fetch('http://127.0.0.1:3847/api/booking/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigoBooking: bkRes.codigoBooking, recibido: true })
      }).catch(() => {});
    }
  }

  guardarStorage('registros_diarios', registrosDiarios);
  const autoEmitir = document.getElementById('cin-auto-emitir-d2fac')?.checked;

  limpiarCamposModalCheckin();
  cerrarModalCheckin();
  renderCuadrados();

  if (modoFac !== 'ninguna' && autoEmitir) {
    const montoFacturar = pagado > 0 ? pagado : total;
    await emitirFacturaD2FacAPI({
      modo: modoFac,
      ruc: rucFac,
      nombres: razonFac,
      direccion: dirFac,
      telefono: telFac,
      email: correoFac,
      montoTotal: montoFacturar,
      metodoPago: metodo,
      habNumero: habTarget.numero,
      huespedNombre: nom,
      habObj: habTarget,
      detallePersonalizado: detalleFac
    });
  }
}
