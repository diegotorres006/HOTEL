/* ==========================================================================
   HOTEL NORTE — CLIENTE Y COMUNICACIÓN API CON D2FAC (SRI ECUADOR)
   Archivo: src/modules/billing/d2fac-client.js
   Emisor: HOTEL NORTE (RUC: 0301752861001)
   ========================================================================== */

function buscarClienteEnBDPropiaHotelNorte(identificacion) {
  const idClean = String(identificacion || '').trim();
  if (idClean.length < 10) return null;
  if (typeof baseHistoricaHuespedes === 'undefined' || !Array.isArray(baseHistoricaHuespedes)) return null;

  const exactCed = typeof buscarClienteMasRecienteEnBD === 'function'
    ? buscarClienteMasRecienteEnBD(idClean)
    : baseHistoricaHuespedes.find(c => String(c?.cedula || '').trim() === idClean);
  let exactReg = exactCed;
  if (!exactReg) {
    const porRuc = baseHistoricaHuespedes.filter(c => String(c?.ruc || '').trim() === idClean);
    if (porRuc.length === 1) {
      exactReg = porRuc[0];
    } else if (porRuc.length > 1) {
      exactReg = typeof fusionarPerfilesHuespedPorCedula === 'function'
        ? porRuc.reduce((acc, cur) => fusionarPerfilesHuespedPorCedula(acc, cur))
        : porRuc[porRuc.length - 1];
    }
  }
  if (!exactReg) return null;

  const esMatchEmpresaRuc = idClean.length === 13 && String(exactReg.ruc || '').trim() === idClean;
  const nombreResuelto = esMatchEmpresaRuc
    ? (exactReg.razonSocial || exactReg.nombre || '').trim()
    : (exactReg.nombre || exactReg.razonSocial || '').trim();

  if (!nombreResuelto) return null;

  const procReciente = typeof obtenerProcedenciaMasRecienteHuesped === 'function'
    ? obtenerProcedenciaMasRecienteHuesped(exactReg)
    : String(exactReg.procedencia || '').trim();
  const procsPrevias = typeof obtenerProcedenciasAnterioresHuesped === 'function'
    ? obtenerProcedenciasAnterioresHuesped(exactReg, procReciente)
    : [];
  const dirFiscal = String(exactReg.direccion || '').trim();
  const dirEsCiudadAnterior = dirFiscal && procsPrevias.some(p => p.toLowerCase() === dirFiscal.toLowerCase());
  const direccionResuelta = esMatchEmpresaRuc
    ? (dirFiscal || procReciente || 'CUENCA')
    : ((dirFiscal && !dirEsCiudadAnterior) ? dirFiscal : (procReciente || dirFiscal || 'CUENCA'));

  return {
    ruc: idClean,
    nombres: nombreResuelto,
    procedencia: procReciente || direccionResuelta,
    direccion: direccionResuelta,
    telefono: (exactReg.telFactura || exactReg.telefono || '').trim(),
    email: (exactReg.correo || exactReg.email || '').trim(),
    origen: 'Base de Datos Hotel Norte',
    desdeBDPropia: true
  };
}

function guardarClienteFacturacionEnBDPropia(datos) {
  if (typeof baseHistoricaHuespedes === 'undefined' || !Array.isArray(baseHistoricaHuespedes)) return null;
  const idClean = String(datos?.ruc || datos?.cedula || '').trim();
  const nombreClean = String(datos?.nombres || datos?.razonSocial || datos?.nombre || '').trim();
  if (idClean.length < 10 || !nombreClean) return null;

  const dirClean = String(datos?.direccion || '').trim().slice(0, 300);
  const telClean = String(datos?.telefono || '').trim().slice(0, 60);
  const emailRaw = String(datos?.email || datos?.correo || '').trim().slice(0, 254);
  const emailClean = emailRaw.toLowerCase() === 'hotelnortecuenca@gmail.com' ? '' : emailRaw;
  const esEmpresa = datos?.modo === 'empresa' || idClean.length === 13;
  const ahoraISO = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet().toISOString() : new Date().toISOString();

  const agregarHistorial = (arr, prev, nuevo, maxItems = 100, maxLen = 300) => {
    if (typeof registrarValorEnHistorialReciente === 'function') {
      return registrarValorEnHistorialReciente(arr, prev, nuevo, maxItems, maxLen);
    }
    const lista = Array.isArray(arr) ? [...arr] : [];
    if (nuevo && !lista.includes(nuevo)) lista.push(nuevo);
    return lista;
  };

  let cliente = baseHistoricaHuespedes.find(c => String(c?.cedula || '').trim() === idClean);
  if (!cliente) {
    cliente = {
      cedula: idClean,
      nombre: nombreClean,
      procedencia: dirClean || 'CUENCA',
      procedenciasHistorial: dirClean ? [dirClean] : [],
      telefono: telClean,
      telefonosHistorial: telClean ? [telClean] : [],
      ruc: idClean,
      razonSocial: nombreClean,
      correo: emailClean,
      correosHistorial: emailClean ? [emailClean] : [],
      direccion: dirClean || 'CUENCA',
      telFactura: telClean,
      tipoCliente: esEmpresa ? 'empresa' : 'persona',
      ultimoModoFactura: esEmpresa ? 'empresa' : 'usuario',
      visitasPrevias: 0,
      esListaNegra: false,
      motivoListaNegra: '',
      historialEstadias: [],
      creadoEn: ahoraISO,
      actualizadoEn: ahoraISO,
      ultimaActualizacion: ahoraISO,
      fuenteRegistro: datos?.origenExterno || 'Facturación Hotel Norte'
    };
    baseHistoricaHuespedes.push(cliente);
  } else {
    if (!cliente.nombre) cliente.nombre = nombreClean;
    if (esEmpresa || !cliente.razonSocial) cliente.razonSocial = nombreClean;
    if (!cliente.ruc || esEmpresa) cliente.ruc = idClean;
    if (dirClean) {
      cliente.direccion = dirClean;
      if (!String(cliente.procedencia || '').trim()) {
        cliente.procedencia = dirClean;
        cliente.procedenciasHistorial = agregarHistorial(cliente.procedenciasHistorial, null, dirClean, 100, 300);
      }
    }
    if (telClean) {
      const telPrev = String(cliente.telefono || '').trim();
      cliente.telFactura = telClean;
      if (!telPrev) cliente.telefono = telClean;
      cliente.telefonosHistorial = agregarHistorial(cliente.telefonosHistorial, telPrev, telClean, 100, 60);
    }
    if (emailClean) {
      const emailPrev = String(cliente.correo || '').trim();
      cliente.correo = emailClean;
      cliente.correosHistorial = agregarHistorial(cliente.correosHistorial, emailPrev, emailClean, 100, 254);
    }
    cliente.actualizadoEn = ahoraISO;
    cliente.ultimaActualizacion = ahoraISO;
  }

  if (typeof guardarStorage === 'function') {
    guardarStorage('huespedes_db', baseHistoricaHuespedes);
  }
  return cliente;
}

async function consultarPersonaD2FacAPI(identificacion) {
  const idClean = (identificacion || '').trim();
  if (idClean.length < 10) return null;

  // 1. PRIORIDAD ABSOLUTA: Buscar primero en nuestra propia Base de Datos Hotel Norte (local + Cloud Firestore)
  const localHit = buscarClienteEnBDPropiaHotelNorte(idClean);
  if (localHit) {
    return localHit;
  }

  // En Modo Demo Aislado nunca consultar clientes reales en el servidor D2Fac
  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) {
    return null;
  }

  // 2. SOLO SI NO EXISTE EN NUESTRA BD PROPIA: Consultar servicios externos (D2Fac / SRI) y guardar el resultado en nuestra BD
  try {
    const ahoraIsoCli = (typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date()).toISOString();
    const fechaPeticionCli = ahoraIsoCli.slice(0, 10) + ' ' + ahoraIsoCli.slice(11, 19);
    const respLocal = await fetch(D2FAC_CONFIG.apiBase + 'php/web/getClientsV2.php', {
      method: 'POST',
      body: JSON.stringify({
        ruc: D2FAC_CONFIG.rucUsuario,
        opt: 'nombres',
        bus: idClean,
        start: 0,
        limit: 5,
        etiquetas: '',
        tipo: '',
        fechaPeticion: fechaPeticionCli
      })
    });
    const dataLocal = await respLocal.json();
    if (dataLocal && Array.isArray(dataLocal.data) && dataLocal.data.length > 0) {
      const exact = dataLocal.data.find(x => x.ruc === idClean) || dataLocal.data[0];
      if (exact && exact.nombres) {
        const res = {
          ruc: exact.ruc || idClean,
          nombres: exact.nombres,
          direccion: exact.direccion || 'CUENCA',
          telefono: exact.telefono || '',
          email: exact.email || '',
          origen: 'SRI / D2Fac (guardado en BD Hotel Norte)'
        };
        guardarClienteFacturacionEnBDPropia({ ...res, origenExterno: 'D2Fac' });
        return res;
      }
    }
  } catch (err) {}

  try {
    const respGen = await fetch(D2FAC_CONFIG.apiBase + 'php/web/getClientsGeneral.php', {
      method: 'POST',
      body: JSON.stringify({
        usuario: D2FAC_CONFIG.rucUsuario,
        id: idClean
      })
    });
    const dataGen = await respGen.json();
    if (Array.isArray(dataGen) && dataGen.length > 0 && dataGen[0].nombres) {
      const item = dataGen[0];
      const res = {
        ruc: item.ruc || idClean,
        nombres: item.nombres,
        direccion: item.direccion || 'CUENCA',
        telefono: item.telefono || '',
        email: item.email || '',
        origen: 'Base Nacional SRI (guardado en BD Hotel Norte)'
      };
      guardarClienteFacturacionEnBDPropia({ ...res, origenExterno: 'SRI / D2Fac' });
      return res;
    }
  } catch (err) {}

  return null;
}

let _seqCheckinD2Fac = 0;
let _seqEmpresaD2Fac = 0;
window._ultimoRucEmpresaCin = '';

async function consultarCedulaEnD2FacParaCheckin(cedula) {
  const cedClean = (cedula || '').trim();
  const miSeq = ++_seqCheckinD2Fac;
  const badge = document.getElementById('cin-cedula-badge');
  const info = await consultarPersonaD2FacAPI(cedClean);
  const actualCed = (document.getElementById('cin-cedula')?.value || '').trim();
  if (miSeq !== _seqCheckinD2Fac || actualCed !== cedClean) return;

  if (!info) {
    if (badge) {
      badge.innerText = 'NUEVO REGISTRO';
      badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600';
    }
    return;
  }

  if (badge) {
    badge.innerText = 'LOCALIZADO EN D2FAC / SRI';
    badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-blue-950 text-sky-300 border border-sky-600';
  }
  const inputNom = document.getElementById('cin-nombre');
  const inputProc = document.getElementById('cin-procedencia');
  const inputTel = document.getElementById('cin-telefono');
  if (inputNom && (!inputNom.value || !inputNom.value.trim())) inputNom.value = info.nombres || '';
  if (inputProc && (!inputProc.value || !inputProc.value.trim())) inputProc.value = info.procedencia || info.direccion || '';
  if (inputTel && (!inputTel.value || !inputTel.value.trim()) && info.telefono) inputTel.value = info.telefono;

  const modoFac = document.getElementById('cin-modo-factura')?.value;
  if (modoFac === 'usuario') {
    if (document.getElementById('cin-ruc')) document.getElementById('cin-ruc').value = info.ruc || cedClean;
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = info.nombres || '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = info.email || '';
    if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = info.direccion || 'CUENCA';
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = info.telefono || '';
    window._ultimoRucEmpresaCin = info.ruc || cedClean;
  }
}

async function consultarClienteD2FacEnVivo(idOpcional = null, mostrarAlerta = true) {
  const rucInput = document.getElementById('cin-ruc');
  const statusEl = document.getElementById('cin-estado-busqueda-d2fac');
  const idBuscado = (idOpcional || (rucInput ? rucInput.value : '') || document.getElementById('cin-cedula')?.value || '').trim();
  if (idBuscado.length < 10) {
    if (mostrarAlerta) {
      UIModal.aviso({
        titulo: 'Identificación Incompleta',
        mensaje: 'Ingrese al menos 10 dígitos de Cédula o 13 dígitos de RUC para consultar en D2Fac.',
        tipo: 'alerta'
      });
    }
    return;
  }
  const miSeq = ++_seqEmpresaD2Fac;
  window._ultimoRucEmpresaCin = idBuscado;

  const infoPropia = buscarClienteEnBDPropiaHotelNorte(idBuscado);
  if (infoPropia) {
    if (document.getElementById('cin-ruc')) document.getElementById('cin-ruc').value = infoPropia.ruc || idBuscado;
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = infoPropia.nombres || '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = infoPropia.email || '';
    if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = infoPropia.direccion || 'CUENCA';
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = infoPropia.telefono || '';
    window._ultimoRucEmpresaCin = infoPropia.ruc || idBuscado;
    if (statusEl) statusEl.innerText = '✓ ' + infoPropia.origen;
    return;
  }

  if (statusEl) statusEl.innerText = 'Consultando en SRI / D2Fac...';
  const info = await consultarPersonaD2FacAPI(idBuscado);
  const actualRuc = (document.getElementById('cin-ruc')?.value || '').trim();
  if (miSeq !== _seqEmpresaD2Fac || (rucInput && actualRuc !== idBuscado && !idOpcional)) return;

  if (info) {
    if (document.getElementById('cin-ruc')) document.getElementById('cin-ruc').value = info.ruc || idBuscado;
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = info.nombres || '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = info.email || '';
    if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = info.direccion || 'CUENCA';
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = info.telefono || '';
    window._ultimoRucEmpresaCin = info.ruc || idBuscado;
    if (statusEl) statusEl.innerText = '✓ ' + info.origen;
  } else {
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = '';
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = '';
    if (statusEl) statusEl.innerText = 'Sin registro previo en D2Fac (complete manualmente)';
  }
}

function autoConsultarRucEmpresaD2Fac(valor) {
  const v = (valor || '').trim();
  if (v !== window._ultimoRucEmpresaCin) {
    window._ultimoRucEmpresaCin = '';
    const statusEl = document.getElementById('cin-estado-busqueda-d2fac');
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = '';
    if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = 'CUENCA';
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = '';
    if (statusEl) statusEl.innerText = '';
  }
  if (v.length === 10 || v.length === 13) {
    consultarClienteD2FacEnVivo(v, false);
  }
}

async function emitirFacturaD2FacAPI(params) {
  const {
    modo = 'usuario',
    ruc,
    nombres,
    direccion = 'CUENCA',
    telefono = '',
    email = 'hotelnortecuenca@gmail.com',
    montoTotal = 30,
    metodoPago = 'Efectivo',
    habNumero = '01',
    huespedNombre = '',
    habObj = null,
    detallePersonalizado = ''
  } = params;

  if (habObj && habObj.facturaEmitida && habObj.facturaEmitida.claveAcceso) {
    UIModal.aviso({
      titulo: 'Factura Electrónica Ya Emitida',
      subtitulo: `Habitación #${habNumero} · SRI Ecuador`,
      mensaje: `Esta habitación ya cuenta con una factura electrónica autorizada ante el SRI (Secuencial: ${habObj.facturaEmitida.secuencial || '001-002'}, Clave de Acceso: ${habObj.facturaEmitida.claveAcceso}).\n\nPor normativa tributaria, no se permite volver a emitir otra factura para la misma estancia para evitar duplicidad de comprobantes.`,
      tipo: 'alerta'
    });
    return null;
  }

  // En Modo Demo Aislado simular la factura localmente sin tocar D2Fac ni emitir comprobantes reales al SRI
  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) {
    const numDemo = 'DEMO-001-' + String(Date.now()).slice(-7);
    if (typeof UIModal !== 'undefined') {
      UIModal.aviso({
        titulo: 'Factura Simulada (Modo Demo)',
        subtitulo: `Comprobante de prueba #${numDemo}`,
        mensaje: `En Modo Demo no se emiten facturas reales ante el SRI ni se conecta al servidor D2Fac del hotel. Simulación completada por $${Number(montoTotal || 0).toFixed(2)}.`,
        tipo: 'exito'
      });
    }
    return {
      ok: true,
      demo: true,
      secuencial: numDemo,
      claveAcceso: 'DEMO-' + Date.now(),
      autorizado: false,
      total: Number(montoTotal || 0)
    };
  }

  if (typeof ValidadorHotelNorte !== 'undefined') {
    const valSRI = ValidadorHotelNorte.validarFacturacionSRI({ modo, ruc, nombres, email, montoTotal, habNumero });
    if (!valSRI.valido) {
      UIModal.aviso({
        titulo: 'Validación de Facturación SRI Rechazada',
        subtitulo: 'Hotel Norte · Emisión Electrónica',
        mensaje: valSRI.errores.join('\n'),
        tipo: 'alerta'
      });
      return null;
    }
  }

  const ahora = new Date();
  const totalNum = Number(parseFloat(montoTotal || 0).toFixed(2));
  if (totalNum <= 0) {
    UIModal.aviso({
      titulo: 'Monto Inválido',
      mensaje: 'El monto total a facturar debe ser mayor a $0.00.',
      tipo: 'alerta'
    });
    return null;
  }

  const precioUnitario = Number((totalNum / 1.15).toFixed(6));
  const subtotal = Number((precioUnitario * 1).toFixed(2));
  const ivaTotal = Number((totalNum - subtotal).toFixed(2));

  const rucLimpio = (ruc || '').trim();
  const codId = rucLimpio.length === 13 ? '04' : (rucLimpio.length === 10 ? '05' : '06');

  const esEfectivo = metodoPago === 'Efectivo';
  const tipoPagoList = [{
    id: esEfectivo ? '01' : '20',
    nombre: esEfectivo ? 'SIN UTILIZACION DEL SISTEMA FINANCIERO' : 'OTROS CON UTILIZACION DEL SISTEMA FINANCIERO',
    valor: totalNum
  }];

  const detalleLimpio = (detallePersonalizado || '').replace(/[<>]/g, '').trim();
  const obsItem = detalleLimpio || ('HABITACION #' + habNumero + (modo === 'empresa' && huespedNombre ? (' - HUESPED: ' + huespedNombre) : ''));
  const tituloItem = detalleLimpio || D2FAC_CONFIG.servicioHospedaje.titulo.trim();
  const telLimpio = (telefono || '').trim();
  const cartList = [{
    idCart: 100,
    idPromocion: D2FAC_CONFIG.servicioHospedaje.idPromocion,
    codigo: D2FAC_CONFIG.servicioHospedaje.codigo,
    titulo: tituloItem,
    obs: obsItem,
    precio: precioUnitario,
    descuento: 0,
    cantidad: 1,
    iva: 'true',
    ivaPorcentaje: '',
    ice: '',
    iceMonto: 0,
    ivaTotal: ivaTotal,
    excentoIva: 'false',
    codigoAuxiliar: D2FAC_CONFIG.servicioHospedaje.codigoAuxiliar,
    total: subtotal
  }];

  const infoAdicional = 'Habitación #' + habNumero + ' | Operador: ' + (sesionActiva ? sesionActiva.empleado.nombre : 'Recepción');
  const datosObj = {
    proforma: false,
    codId: codId,
    ruc: rucLimpio,
    nombres: (nombres || '').trim(),
    direccion: (direccion || 'CUENCA').trim(),
    telefono: telLimpio,
    email: (email || 'hotelnortecuenca@gmail.com').trim(),
    ivaActual: '15',
    ivaActualExtra: '',
    propina: 0,
    placa: '',
    socio: '',
    fechaEmision: formatearFechaDMY(ahora),
    informacionAdicional: infoAdicional,
    informacionAdicionalExtra: '[]',
    pago: 'Efectivo',
    pedido: cartList,
    tipoPago: tipoPagoList,
    creditoList: [{ idTipo: '', tiempo: 'ninguno', plazo: 0, valor: 0 }],
    reembolsos: [],
    bancosId: 0,
    bancosComp: '',
    bancosObs: '',
    bancosTipoPago: '',
    etiquetas: '[]',
    optFechaAnterior: false,
    piePagina: ''
  };

  const facturaUID = Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '-' + D2FAC_CONFIG.rucUsuario;
  const facturaItem = {
    id: 0,
    fecha: formatearFechaSQL(ahora),
    ruc: rucLimpio,
    nombres: (nombres || '').trim(),
    direccion: (direccion || 'CUENCA').trim(),
    telefono: telLimpio,
    email: (email || 'hotelnortecuenca@gmail.com').trim(),
    detalle: cartList,
    tipoPago: tipoPagoList,
    datos: JSON.stringify(datosObj),
    estadoSri: 'PENDIENTE',
    claveAcceso: null,
    anulacionSri: null,
    usuarioId: D2FAC_CONFIG.rucUsuario,
    facturaUID: facturaUID,
    transportista: '0',
    facturaMulti: 0,
    idExtra: null,
    usuarioExtra: '',
    guardar: true,
    codId: codId,
    etiquetas: '[]',
    proformaFacturaId: '',
    optFechaAnterior: false,
    moneda: '',
    imgc: '',
    reembolso: false,
    optInfoAdicional: true,
    placa: ''
  };

  const outerPayload = {
    rucUsuario: D2FAC_CONFIG.rucUsuario,
    deviceId: '',
    deviceModel: '',
    deviceManufacturer: '',
    deviceVersion: '',
    devicePlatform: 'Web',
    appVersion: '2.1.235',
    facturas: JSON.stringify([facturaItem]),
    clientes: '[]',
    servicios: '[]',
    comprobantes: '[]',
    anulaciones: '[]'
  };

  try {
    const response = await fetch(D2FAC_CONFIG.apiBase + 'php/ws_comprobantesV2.php', {
      method: 'POST',
      body: JSON.stringify(JSON.stringify(outerPayload))
    });
    const resJson = await response.json().catch(() => null);
    if (!response.ok || (resJson && resJson.error)) {
      throw new Error((resJson && (resJson.error || resJson.mensaje)) || ('HTTP ' + response.status));
    }
    const comp = (resJson && Array.isArray(resJson.data) && resJson.data[0])
      ? resJson.data[0]
      : (resJson && Array.isArray(resJson.comprobantes) && resJson.comprobantes[0] ? resJson.comprobantes[0] : null);
    if (!comp || !comp.claveAcceso) {
      throw new Error((resJson && (resJson.mensaje || resJson.message)) || 'D2Fac no devolvió clave de acceso válida para el comprobante.');
    }

    const claveReal = String(comp.claveAcceso).trim();
    const secuencialDesdeClave = claveReal.length === 49
      ? `${claveReal.slice(24, 27)}-${claveReal.slice(27, 30)}-${claveReal.slice(30, 39)}`
      : '';
    const secuencialReal = comp.comprobanteNum || comp.numero || (comp.secuencial ? ('001-002-' + comp.secuencial) : (secuencialDesdeClave || '001-002-FIRMADA'));

    const facturaGuardada = {
      modo: modo,
      ruc: rucLimpio,
      nombres: (nombres || '').trim(),
      direccion: (direccion || 'CUENCA').trim(),
      telefono: telLimpio,
      email: (email || 'hotelnortecuenca@gmail.com').trim(),
      detalle: tituloItem,
      total: totalNum,
      subtotal: subtotal,
      iva: ivaTotal,
      fecha: formatearFechaSQL(ahora),
      claveAcceso: claveReal,
      secuencial: secuencialReal,
      estadoSri: comp.estado || comp.estadoSri || 'FIRMADO'
    };

    guardarClienteFacturacionEnBDPropia({
      ruc: facturaGuardada.ruc,
      nombres: facturaGuardada.nombres,
      direccion: facturaGuardada.direccion,
      telefono: facturaGuardada.telefono,
      email: facturaGuardada.email,
      modo: modo,
      origenExterno: 'Facturación Hotel Norte'
    });

    if (habObj) {
      habObj.facturaEmitida = facturaGuardada;
      if (typeof registrarCambioHabitacion === 'function') {
        registrarCambioHabitacion(habObj, 'FACTURA', `${facturaGuardada.secuencial} ($${totalNum.toFixed(2)})`);
      }
      if (typeof obtenerRegistrosLinkedEstancia === 'function') {
        obtenerRegistrosLinkedEstancia(habObj).forEach(({ hab: hDia }) => {
          if (hDia !== habObj) {
            hDia.facturaEmitida = { ...facturaGuardada };
            hDia.modificadoPor = habObj.modificadoPor || null;
            hDia.horaModificacion = habObj.horaModificacion || null;
            hDia.fechaModificacion = habObj.fechaModificacion || null;
            hDia.historialCambios = [...(habObj.historialCambios || [])];
          }
        });
      }
      guardarStorage('registros_diarios', registrosDiarios);
    }

    registrarAccion(
      'FACTURA D2FAC',
      'Factura ' + facturaGuardada.secuencial + ' (' + (modo === 'empresa' ? 'Empresa' : 'Usuario') + ') a ' + facturaGuardada.nombres + ' (' + facturaGuardada.ruc + ') por $' + totalNum.toFixed(2),
      habNumero
    );

    limpiarFormularioEmisionD2Fac(true);

    const urlTicket = D2FAC_CONFIG.apiBase + 'php/web/ws_imprimirComprobante.php?ca=' + facturaGuardada.claveAcceso + '&usuario=' + D2FAC_CONFIG.rucUsuario;
    const urlPdf = D2FAC_CONFIG.apiBase + 'php/web/ws_verComprobante.php?ca=' + facturaGuardada.claveAcceso + '&tipo=pdfVer';
    UIModal.mostrarExitoFactura(facturaGuardada, urlTicket, urlPdf);

    return facturaGuardada;
  } catch (err) {
    UIModal.aviso({
      titulo: 'Error de Comunicación con D2Fac',
      mensaje: 'No se pudo contactar con el servidor de D2Fac en este instante: ' + err.message,
      tipo: 'alerta'
    });
    return null;
  }
}

window._cacheListaComprobantesD2Fac = null;

function renderizarListaComprobantesD2FacHTML(lista) {
  if (!Array.isArray(lista) || lista.length === 0) {
    return '<div class="text-center py-6 text-slate-400">No se encontraron comprobantes recientes.</div>';
  }
  return lista.map(doc => {
    let totalFactura = '0.00';
    if (doc.total !== undefined && doc.total !== null && doc.total !== '' && !isNaN(Number(doc.total))) {
      totalFactura = Number(doc.total).toFixed(2);
    } else {
      try {
        const det = Array.isArray(doc.detalle)
          ? doc.detalle
          : (typeof doc.detalle === 'string' ? JSON.parse(doc.detalle || '[]') : []);
        const sum = det.reduce((acc, it) => acc + Number(it.total || 0) + Number(it.ivaTotal || 0), 0);
        totalFactura = sum.toFixed(2);
      } catch (e) {}
    }

    const ca = String(doc.claveAcceso || '').trim();
    const numDesdeClave = ca.length === 49
      ? `${ca.slice(24, 27)}-${ca.slice(27, 30)}-${ca.slice(30, 39)}`
      : '';
    const numComprobante = doc.comprobanteNum || doc.numero || (doc.secuencial ? ('001-002-' + doc.secuencial) : (numDesdeClave || '001-002'));
    const estadoMostrar = String(doc.estado || doc.estadoSri || 'FIRMADO').toUpperCase();
    const urlTicket = D2FAC_CONFIG.apiBase + 'php/web/ws_imprimirComprobante.php?ca=' + ca + '&usuario=' + D2FAC_CONFIG.rucUsuario;
    const urlPdf = D2FAC_CONFIG.apiBase + 'php/web/ws_verComprobante.php?ca=' + ca + '&tipo=pdfVer';
    const esEmpresa = (doc.ruc || '').length === 13 && doc.ruc !== '9999999999999';

    return `
      <div class="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div class="space-y-0.5">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-bold text-sky-300 text-xs">${numComprobante}</span>
            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${estadoMostrar === 'AUTORIZADO' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' : 'bg-amber-950 text-amber-300 border border-amber-700'}">${estadoMostrar}</span>
            <span class="px-1.5 py-0.5 rounded text-[9px] font-semibold ${esEmpresa ? 'bg-indigo-950 text-indigo-300 border border-indigo-700' : 'bg-blue-950 text-blue-300 border border-blue-800'}">${esEmpresa ? 'Empresa (RUC)' : 'Usuario'}</span>
            <span class="text-[11px] text-slate-400 font-mono">${doc.fechaEmision || doc.fecha || ''}</span>
          </div>
          <div class="font-bold text-slate-900 text-xs">${doc.nombres || ''} <span class="font-mono font-normal text-slate-400">(${doc.ruc || ''})</span></div>
        </div>
        <div class="flex items-center gap-2 self-end sm:self-center">
          <span class="font-mono font-bold text-emerald-400 text-sm mr-2">$${totalFactura}</span>
          <a href="${urlTicket}" target="_blank" class="bg-blue-800 hover:bg-blue-700 text-white px-2.5 py-1 rounded text-[11px] font-semibold transition">Ticket</a>
          <a href="${urlPdf}" target="_blank" class="bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600 px-2.5 py-1 rounded text-[11px] font-semibold transition">PDF RIDE</a>
        </div>
      </div>
    `;
  }).join('');
}

async function cargarFacturasRealesD2Fac() {
  const cont = document.getElementById('d2fac-lista-comprobantes');
  if (!cont) return;

  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) {
    cont.innerHTML = '<div class="text-center py-8 text-amber-300 text-xs bg-slate-950/60 border border-amber-700/50 rounded-xl px-4">Modo Demo activo: las facturas electrónicas reales del hotel están protegidas y ocultas en esta vista de prueba.</div>';
    return [];
  }

  if (Array.isArray(window._cacheListaComprobantesD2Fac)) {
    cont.innerHTML = renderizarListaComprobantesD2FacHTML(window._cacheListaComprobantesD2Fac);
  } else {
    cont.innerHTML = '<div class="text-center py-8 text-slate-400">Consultando comprobantes recientes...</div>';
  }

  try {
    const resp = await fetch(D2FAC_CONFIG.apiBase + 'php/web/getDocsV3.php', {
      method: 'POST',
      body: JSON.stringify({
        ruc: D2FAC_CONFIG.rucUsuario,
        idExtra: null,
        usuarioExtra: null,
        tipo: 'facturas',
        start: 0,
        limite: 10,
        campo: 'nombres',
        fecha: '',
        param: '',
        estado: '0'
      })
    });
    const json = await resp.json().catch(() => null);
    if (!resp.ok || (json && json.error)) {
      throw new Error((json && json.error) || ('HTTP ' + resp.status));
    }
    const lista = (json && Array.isArray(json.data)) ? json.data : [];
    window._cacheListaComprobantesD2Fac = lista;
    cont.innerHTML = renderizarListaComprobantesD2FacHTML(lista);
  } catch (err) {
    if (!Array.isArray(window._cacheListaComprobantesD2Fac)) {
      cont.innerHTML = '<div class="text-center py-6 text-amber-300">Error al consultar comprobantes de D2Fac: ' + err.message + '</div>';
    }
  }
}
