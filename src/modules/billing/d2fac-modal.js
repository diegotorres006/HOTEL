/* ==========================================================================
   HOTEL NORTE — INTERFAZ MODAL Y FORMULARIO DE FACTURACIÓN D2FAC
   Archivo: src/modules/billing/d2fac-modal.js
   ========================================================================== */

function seleccionarModoFacturaCin(modo) {
  const inputModo = document.getElementById('cin-modo-factura');
  if (inputModo) inputModo.value = modo;

  const btnNinguna = document.getElementById('btn-modo-fac-ninguna');
  const btnUsuario = document.getElementById('btn-modo-fac-usuario');
  const btnEmpresa = document.getElementById('btn-modo-fac-empresa');
  const fields = document.getElementById('cin-factura-fields');
  const txtBanner = document.getElementById('cin-texto-modo-factura');
  const lblRuc = document.getElementById('lbl-cin-ruc');
  const lblRazon = document.getElementById('lbl-cin-razon');

  const activeCls = 'p-2.5 rounded-lg border text-left transition flex flex-col justify-between bg-blue-950/90 border-sky-400 text-white shadow-sm';
  const inactiveCls = 'p-2.5 rounded-lg border text-left transition flex flex-col justify-between bg-slate-900/50 border-slate-700 text-slate-300 hover:border-blue-500';

  if (btnNinguna) btnNinguna.className = modo === 'ninguna' ? activeCls : inactiveCls;
  if (btnUsuario) btnUsuario.className = modo === 'usuario' ? activeCls : inactiveCls;
  if (btnEmpresa) btnEmpresa.className = modo === 'empresa' ? activeCls : inactiveCls;

  if (modo === 'ninguna') {
    if (fields) fields.classList.add('hidden');
    return;
  }

  if (fields) fields.classList.remove('hidden');

  if (modo === 'usuario') {
    if (txtBanner) txtBanner.innerText = 'Modo 2: Factura con los datos personales del huésped (Cédula o RUC personal).';
    if (lblRuc) lblRuc.innerText = 'Cédula / RUC del Huésped *';
    if (lblRazon) lblRazon.innerText = 'Nombres y Apellidos del Huésped *';

    const ciHuesped = document.getElementById('cin-cedula')?.value.trim() || '';
    const nomHuesped = document.getElementById('cin-nombre')?.value.trim() || '';
    const procHuesped = document.getElementById('cin-procedencia')?.value.trim() || 'CUENCA';
    const telHuesped = document.getElementById('cin-telefono')?.value.trim() || '';

    document.getElementById('cin-ruc').value = ciHuesped;
    document.getElementById('cin-razon').value = nomHuesped;
    document.getElementById('cin-correo').value = '';
    document.getElementById('cin-direccion').value = procHuesped || 'CUENCA';
    document.getElementById('cin-tel-factura').value = telHuesped;
    window._ultimoRucEmpresaCin = ciHuesped;
    if (typeof actualizarDetalleFacturaDefaultCin === 'function') actualizarDetalleFacturaDefaultCin();
    if (ciHuesped.length >= 10) {
      consultarClienteD2FacEnVivo(ciHuesped, false);
    }
  } else if (modo === 'empresa') {
    if (txtBanner) txtBanner.innerText = 'Modo 3: Factura corporativa con RUC de Empresa (el huésped queda registrado como ocupante).';
    if (lblRuc) lblRuc.innerText = 'RUC de la Empresa (13 dígitos) *';
    if (lblRazon) lblRazon.innerText = 'Razón Social de la Empresa *';

    const ciHuesped = document.getElementById('cin-cedula')?.value.trim() || '';
    const c = typeof buscarClienteMasRecienteEnBD === 'function'
      ? buscarClienteMasRecienteEnBD(ciHuesped)
      : baseHistoricaHuespedes.find(x => String(x?.cedula || '').trim() === ciHuesped);
    if (c && c.ruc && c.ruc.length === 13) {
      document.getElementById('cin-ruc').value = c.ruc;
      document.getElementById('cin-razon').value = c.razonSocial || '';
      document.getElementById('cin-correo').value = c.correo || '';
      document.getElementById('cin-direccion').value = c.direccion || 'CUENCA';
      document.getElementById('cin-tel-factura').value = c.telefono || '';
      window._ultimoRucEmpresaCin = c.ruc;
    } else {
      document.getElementById('cin-ruc').value = '';
      document.getElementById('cin-razon').value = '';
      document.getElementById('cin-correo').value = '';
      document.getElementById('cin-direccion').value = 'CUENCA';
      document.getElementById('cin-tel-factura').value = '';
      window._ultimoRucEmpresaCin = '';
      setTimeout(() => document.getElementById('cin-ruc')?.focus(), 80);
    }
    if (typeof actualizarDetalleFacturaDefaultCin === 'function') actualizarDetalleFacturaDefaultCin();
  }
}

window._ultimoIdD2FacDirecto = '';
window._seqD2FacDirecto = 0;

function limpiarFormularioEmisionD2Fac(mostrarMensajeLimpio = false) {
  window._ultimoIdD2FacDirecto = '';
  window._seqD2FacDirecto++;
  const selHab = document.getElementById('d2fac-select-hab');
  const inpRuc = document.getElementById('d2fac-dir-ruc');
  const inpNom = document.getElementById('d2fac-dir-nombre');
  const inpEmail = document.getElementById('d2fac-dir-email');
  const inpDir = document.getElementById('d2fac-dir-direccion');
  const inpTel = document.getElementById('d2fac-dir-telefono');
  const inpTot = document.getElementById('d2fac-dir-total');
  const inpDet = document.getElementById('d2fac-dir-detalle');
  const fb = document.getElementById('d2fac-dir-feedback');

  if (selHab) selHab.value = '';
  if (inpRuc) inpRuc.value = '';
  if (inpNom) inpNom.value = '';
  if (inpEmail) inpEmail.value = '';
  if (inpDir) inpDir.value = 'CUENCA';
  if (inpTel) inpTel.value = '';
  if (inpTot) inpTot.value = '';
  if (inpDet) inpDet.value = 'SERVICIO DE HOSPEDAJE';

  if (fb) {
    fb.innerText = mostrarMensajeLimpio
      ? '✓ Formulario limpio y listo para registrar una nueva factura electrónica.'
      : '';
  }
}

function emitirFacturaDesdeDetalle(modo) {
  if (!habitacionSeleccionada) return;
  const hab = habitacionSeleccionada;
  if (hab.estado === 'reservada') {
    UIModal.aviso({
      titulo: 'Facturación Solo Después del Ingreso',
      subtitulo: `Habitación #${hab.numero} · Reserva Pendiente`,
      mensaje: 'La factura electrónica únicamente puede emitirse después de realizar el registro oficial (Check-in) cuando el huésped haya llegado.',
      tipo: 'alerta'
    });
    return;
  }
  cerrarModalDetalle();
  abrirModalD2Fac(hab.id, modo);
}

function imprimirTicketFacturaHabActual() {
  if (!habitacionSeleccionada || !habitacionSeleccionada.facturaEmitida) return;
  const ca = habitacionSeleccionada.facturaEmitida.claveAcceso;
  window.open(D2FAC_CONFIG.apiBase + 'php/web/ws_imprimirComprobante.php?ca=' + ca + '&usuario=' + D2FAC_CONFIG.rucUsuario, '_blank');
}

function verPdfFacturaHabActual() {
  if (!habitacionSeleccionada || !habitacionSeleccionada.facturaEmitida) return;
  const ca = habitacionSeleccionada.facturaEmitida.claveAcceso;
  window.open(D2FAC_CONFIG.apiBase + 'php/web/ws_verComprobante.php?ca=' + ca + '&tipo=pdfVer', '_blank');
}

function abrirModalD2Fac(preselectHabId = null, preselectModo = 'usuario') {
  const selHab = document.getElementById('d2fac-select-hab');
  if (selHab) {
    // Únicamente habitaciones con Check-in oficial (ocupadas); las reservas pendientes aún no pueden facturarse
    const habs = obtenerHabitacionesDia(fechaSeleccionada).filter(h => h.estado === 'ocupada');
    selHab.innerHTML = '<option value="">— Seleccionar Habitación Activa —</option>' +
      habs.map(h => '<option value="' + h.id + '">Hab #' + h.numero + ' — ' + (h.huesped ? h.huesped.nombre : '') + ' ($' + (h.pagado || h.tarifa) + ')</option>').join('');
    if (preselectHabId) {
      selHab.value = String(preselectHabId);
      cargarDatosHabEnD2FacDirecto(preselectHabId);
    } else {
      limpiarFormularioEmisionD2Fac(false);
    }
  }
  cambiarTabEmisionDirectaD2Fac(preselectModo || 'usuario', !preselectHabId);
  document.getElementById('modal-d2fac').classList.remove('hidden');
  cargarFacturasRealesD2Fac();
}

function cerrarModalD2Fac() {
  document.getElementById('modal-d2fac').classList.add('hidden');
}

function cambiarTabEmisionDirectaD2Fac(modo, limpiarSiCambia = false) {
  document.getElementById('d2fac-dir-modo').value = modo;
  const btnU = document.getElementById('btn-d2fac-tab-usuario');
  const btnE = document.getElementById('btn-d2fac-tab-empresa');
  const btnB = document.getElementById('btn-d2fac-tab-bar');
  const barResumen = document.getElementById('d2fac-bar-resumen');
  const barResumenTot = document.getElementById('d2fac-bar-resumen-total');
  const lblRuc = document.getElementById('lbl-d2fac-dir-ruc');
  const lblNom = document.getElementById('lbl-d2fac-dir-nombre');

  const clsActiva = 'px-3 py-1.5 rounded-md bg-blue-700 text-white border border-blue-500 font-semibold text-xs transition cursor-pointer';
  const clsInactiva = 'px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold text-xs transition cursor-pointer';
  const clsBarActiva = 'px-3 py-1.5 rounded-md bg-emerald-700 text-white border border-emerald-400 font-semibold text-xs transition cursor-pointer';
  const clsBarInactiva = 'px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-600/50 font-semibold text-xs transition cursor-pointer';

  if (btnU) btnU.className = modo === 'usuario' ? clsActiva : clsInactiva;
  if (btnE) btnE.className = modo === 'empresa' ? clsActiva : clsInactiva;
  if (btnB) btnB.className = modo === 'bar' ? clsBarActiva : clsBarInactiva;
  if (barResumen) barResumen.classList.toggle('hidden', modo !== 'bar');

  if (modo === 'usuario') {
    lblRuc.innerText = 'Cédula / RUC del Usuario *';
    lblNom.innerText = 'Nombres y Apellidos del Usuario *';
    const habId = document.getElementById('d2fac-select-hab')?.value;
    if (habId) cargarDatosHabEnD2FacDirecto(habId);
  } else if (modo === 'bar') {
    lblRuc.innerText = 'Identificación Consumidor Final *';
    lblNom.innerText = 'Razón Social *';
    const selHab = document.getElementById('d2fac-select-hab');
    if (selHab) selHab.value = '';
    window._ultimoIdD2FacDirecto = '9999999999999';
    document.getElementById('d2fac-dir-ruc').value = '9999999999999';
    document.getElementById('d2fac-dir-nombre').value = 'CONSUMIDOR FINAL';
    document.getElementById('d2fac-dir-email').value = 'hotelnortecuenca@gmail.com';
    document.getElementById('d2fac-dir-direccion').value = 'CUENCA';
    document.getElementById('d2fac-dir-telefono').value = '9999999999';

    const ventasDia = (Array.isArray(ventasBar) ? ventasBar : []).filter(v => v.fecha === fechaSeleccionada && v.estadoPago === 'pagado');
    const totalBarDia = Math.round(ventasDia.reduce((acc, v) => acc + (Number(v.total) || 0), 0) * 100) / 100;
    if (barResumenTot) {
      barResumenTot.innerText = `Ventas pagadas hoy (${ventasDia.length}): $${totalBarDia.toFixed(2)}`;
    }
    const inpTot = document.getElementById('d2fac-dir-total');
    if (inpTot) inpTot.value = totalBarDia > 0 ? totalBarDia.toFixed(2) : '';
    const inpDet = document.getElementById('d2fac-dir-detalle');
    if (inpDet) {
      inpDet.value = ventasDia.length > 0
        ? `Consumo de Bar (${ventasDia.length} ventas) - ${fechaSeleccionada}`
        : `Consumo de Bar - ${fechaSeleccionada}`;
    }
    const fb = document.getElementById('d2fac-dir-feedback');
    if (fb) fb.innerText = '✓ Listo para facturar Bar a Consumidor Final en D2Fac (puede editar el monto o detalle).';
  } else {
    lblRuc.innerText = 'RUC de la Empresa (13 dígitos) *';
    lblNom.innerText = 'Razón Social de la Empresa *';
    window._ultimoIdD2FacDirecto = '';
    document.getElementById('d2fac-dir-ruc').value = '';
    document.getElementById('d2fac-dir-nombre').value = '';
    document.getElementById('d2fac-dir-email').value = '';
    document.getElementById('d2fac-dir-telefono').value = '';
    if (!limpiarSiCambia) document.getElementById('d2fac-dir-ruc').focus();
  }
}

function cargarDatosHabEnD2FacDirecto(habId) {
  if (!habId) {
    limpiarFormularioEmisionD2Fac(false);
    return;
  }
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const hab = habs.find(h => String(h.id) === String(habId));
  if (!hab || !hab.huesped) return;

  const modo = document.getElementById('d2fac-dir-modo')?.value || 'usuario';
  if (modo === 'usuario') {
    const cedHab = (hab.huesped.cedula || '').trim();
    document.getElementById('d2fac-dir-ruc').value = cedHab;
    document.getElementById('d2fac-dir-nombre').value = hab.huesped.nombre || '';
    document.getElementById('d2fac-dir-email').value = hab.datosFactura?.correo || '';
    document.getElementById('d2fac-dir-direccion').value = hab.huesped.procedencia || 'CUENCA';
    document.getElementById('d2fac-dir-telefono').value = hab.huesped.telefono || '';
    window._ultimoIdD2FacDirecto = cedHab;
  }
  const monto = (hab.pagado && hab.pagado > 0) ? hab.pagado : hab.tarifa;
  document.getElementById('d2fac-dir-total').value = Number(monto).toFixed(2);
  const inpDet = document.getElementById('d2fac-dir-detalle');
  if (inpDet) {
    const n = Number(hab.noches || 1);
    inpDet.value = `Servicio de hospedaje por ${n} ${n === 1 ? 'noche' : 'noches'} - Hab #${hab.numero}`;
  }
}

async function buscarIdEnD2FacDirecto(valor, forzar = false) {
  const v = (valor || '').trim();
  const fb = document.getElementById('d2fac-dir-feedback');

  if (!forzar && v !== window._ultimoIdD2FacDirecto) {
    window._ultimoIdD2FacDirecto = '';
    if (document.getElementById('d2fac-dir-nombre')) document.getElementById('d2fac-dir-nombre').value = '';
    if (document.getElementById('d2fac-dir-email')) document.getElementById('d2fac-dir-email').value = '';
    if (document.getElementById('d2fac-dir-direccion')) document.getElementById('d2fac-dir-direccion').value = 'CUENCA';
    if (document.getElementById('d2fac-dir-telefono')) document.getElementById('d2fac-dir-telefono').value = '';
  }

  if (!forzar && v.length !== 10 && v.length !== 13) {
    if (fb && v.length > 0 && v.length < 10) {
      fb.innerText = 'Ingrese 10 dígitos de Cédula o 13 dígitos de RUC para consultar en SRI / D2Fac.';
    }
    return;
  }
  if (v.length < 10) return;

  const miSeq = ++window._seqD2FacDirecto;
  window._ultimoIdD2FacDirecto = v;

  // 1. Buscar primero en nuestra propia Base de Datos Hotel Norte (instantáneo, sin consultar API externa)
  if (typeof buscarClienteEnBDPropiaHotelNorte === 'function') {
    const infoPropia = buscarClienteEnBDPropiaHotelNorte(v);
    if (infoPropia) {
      document.getElementById('d2fac-dir-ruc').value = infoPropia.ruc || v;
      document.getElementById('d2fac-dir-nombre').value = infoPropia.nombres || '';
      document.getElementById('d2fac-dir-email').value = infoPropia.email || '';
      document.getElementById('d2fac-dir-direccion').value = infoPropia.direccion || 'CUENCA';
      document.getElementById('d2fac-dir-telefono').value = infoPropia.telefono || '';
      window._ultimoIdD2FacDirecto = (infoPropia.ruc || v).trim();
      if (fb) fb.innerText = '✓ Datos cargados desde Base de Datos Hotel Norte: ' + infoPropia.nombres;
      return;
    }
  }

  // 2. Solo si NO existe en nuestra BD propia, consultar en SRI / D2Fac y guardar automáticamente
  if (fb) fb.innerText = 'Consultando RUC/Cédula ' + v + ' en SRI / D2Fac...';

  const info = await consultarPersonaD2FacAPI(v);
  const actualVal = (document.getElementById('d2fac-dir-ruc')?.value || '').trim();
  if (miSeq !== window._seqD2FacDirecto || actualVal !== v) return;

  if (info) {
    document.getElementById('d2fac-dir-ruc').value = info.ruc || v;
    document.getElementById('d2fac-dir-nombre').value = info.nombres || '';
    document.getElementById('d2fac-dir-email').value = info.email || '';
    document.getElementById('d2fac-dir-direccion').value = info.direccion || 'CUENCA';
    document.getElementById('d2fac-dir-telefono').value = info.telefono || '';
    window._ultimoIdD2FacDirecto = (info.ruc || v).trim();
    if (fb) fb.innerText = '✓ Datos cargados desde ' + info.origen + ': ' + info.nombres;
  } else {
    document.getElementById('d2fac-dir-nombre').value = '';
    document.getElementById('d2fac-dir-email').value = '';
    document.getElementById('d2fac-dir-direccion').value = 'CUENCA';
    document.getElementById('d2fac-dir-telefono').value = '';
    if (fb) fb.innerText = 'Identificación no registrada previamente en D2Fac. Ingrese el nombre o razón social.';
  }
}

async function ejecutarEmisionDirectaD2Fac() {
  const modo = document.getElementById('d2fac-dir-modo')?.value || 'usuario';
  const ruc = document.getElementById('d2fac-dir-ruc')?.value.trim();
  const nombres = document.getElementById('d2fac-dir-nombre')?.value.trim();
  const email = document.getElementById('d2fac-dir-email')?.value.trim() || 'hotelnortecuenca@gmail.com';
  const direccion = document.getElementById('d2fac-dir-direccion')?.value.trim() || 'CUENCA';
  const telefono = document.getElementById('d2fac-dir-telefono')?.value.trim() || '';
  const total = parseFloat(document.getElementById('d2fac-dir-total')?.value) || 0;
  const detalle = document.getElementById('d2fac-dir-detalle')?.value.trim() || 'SERVICIO DE HOSPEDAJE';
  const habId = document.getElementById('d2fac-select-hab')?.value;

  if (!ruc || !nombres) {
    UIModal.aviso({
      titulo: 'Datos Requeridos para Facturar',
      mensaje: 'Por favor complete la Cédula/RUC y el Nombre/Razón Social antes de emitir la factura electrónica.',
      tipo: 'alerta'
    });
    return;
  }

  if (total <= 0) {
    UIModal.aviso({
      titulo: 'Monto Requerido',
      mensaje: 'Ingrese el valor total en dólares (USD) a facturar.',
      tipo: 'alerta'
    });
    return;
  }

  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const habObj = habId ? habs.find(h => String(h.id) === String(habId)) : null;

  if (habObj && habObj.estado === 'reservada') {
    UIModal.aviso({
      titulo: 'Facturación Solo Después del Ingreso',
      subtitulo: `Habitación #${habObj.numero} · Reserva Pendiente`,
      mensaje: 'No se puede emitir una factura para una reserva pendiente. Primero realice el Check-in oficial el día de llegada del huésped.',
      tipo: 'alerta'
    });
    return;
  }

  const btn = document.getElementById('btn-emitir-directo-d2fac');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'Transmitiendo a D2Fac...';
  }

  await emitirFacturaD2FacAPI({
    modo,
    ruc,
    nombres,
    direccion,
    telefono,
    email,
    montoTotal: total,
    metodoPago: habObj?.metodoPago || 'Efectivo',
    habNumero: habObj ? habObj.numero : 'S/N',
    huespedNombre: habObj?.huesped?.nombre || nombres,
    habObj: habObj,
    detallePersonalizado: detalle
  });

  if (btn) {
    btn.disabled = false;
    btn.innerText = 'Emitir y Autorizar Factura en D2Fac';
  }
  renderCuadrados();
  cargarFacturasRealesD2Fac();
}
