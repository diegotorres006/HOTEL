/* ==========================================================================
   HOTEL NORTE — UTILIDADES PURAS DE SERIALIZACIÓN Y PARTICIÓN FIRESTORE
   Archivo: src/modules/firebase/firestore-helpers.js
   Funciones deterministas (compatibles con navegador y pruebas unitarias Node)
   ========================================================================== */

function normalizarEmailFirestore(email) {
  return String(email || '').trim().toLowerCase();
}

function sanitizarIdDocumentoFirestore(valor, prefijo = 'DOC') {
  const limpio = String(valor || '')
    .trim()
    .replace(/[\/\s#?\[\]]+/g, '_')
    .replace(/^\.+$/, '');
  return limpio || (prefijo + '_' + Date.now());
}

function sanitizarValorFirestore(valor) {
  if (valor === undefined) return null;
  if (valor === null) return null;
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : 0;
  }
  if (typeof valor === 'string' || typeof valor === 'boolean') {
    return valor;
  }
  if (valor instanceof Date) {
    return isNaN(valor.getTime()) ? null : valor.toISOString();
  }
  if (Array.isArray(valor)) {
    return valor.map(item => sanitizarValorFirestore(item));
  }
  if (typeof valor === 'object') {
    const out = {};
    Object.keys(valor).forEach(k => {
      if (valor[k] !== undefined && typeof valor[k] !== 'function') {
        out[k] = sanitizarValorFirestore(valor[k]);
      }
    });
    return out;
  }
  return String(valor);
}

function esFechaKeyValidaFirestore(fechaStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(fechaStr || ''));
}

function calcularCambiosPorClaveMapa(mapaActual = {}, hashesPrevios = {}) {
  const actual = (mapaActual && typeof mapaActual === 'object') ? mapaActual : {};
  const cambiadas = [];
  const eliminadas = [];

  Object.keys(actual).forEach(k => {
    if (!esFechaKeyValidaFirestore(k)) return;
    const serializado = JSON.stringify(sanitizarValorFirestore(actual[k] || []));
    if (hashesPrevios[k] !== serializado) {
      cambiadas.push({ key: k, hash: serializado, valor: actual[k] });
    }
  });

  Object.keys(hashesPrevios).forEach(k => {
    if (!(k in actual)) {
      eliminadas.push(k);
    }
  });

  return { cambiadas, eliminadas };
}

function extraerCambiosListaPorId(lista = [], extractorId, hashesPrevios = {}) {
  const items = Array.isArray(lista) ? lista : [];
  const presentes = new Set();
  const upsert = [];
  const eliminadas = [];

  items.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const docId = sanitizarIdDocumentoFirestore(extractorId(item));
    presentes.add(docId);
    const limpio = sanitizarValorFirestore(item);
    const hash = JSON.stringify(limpio);
    if (hashesPrevios[docId] !== hash) {
      upsert.push({ docId, hash, data: limpio });
    }
  });

  Object.keys(hashesPrevios).forEach(docId => {
    if (!presentes.has(docId)) {
      eliminadas.push(docId);
    }
  });

  return { upsert, eliminadas };
}

function validarCorreoGoogleBasico(email) {
  const norm = normalizarEmailFirestore(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm);
}

/**
 * Registra valores en un historial acumulativo sin perder valores previos y manteniendo
 * el valor más reciente al final (sin duplicados por mayúsculas/minúsculas).
 */
function registrarValorEnHistorialReciente(historialActual, valorPrevio, valorNuevo, maxItems = 100, maxLen = 300) {
  const resultado = [];
  const claves = new Set();

  const limpiar = (v) => String(v ?? '').trim().slice(0, maxLen);

  const agregarAlFinal = (v, moverSiExiste = false) => {
    const limpio = limpiar(v);
    if (!limpio || limpio === '—') return;
    const norm = limpio.toLowerCase();
    if (claves.has(norm)) {
      if (!moverSiExiste) return;
      const idx = resultado.findIndex(x => x.toLowerCase() === norm);
      if (idx >= 0) resultado.splice(idx, 1);
    }
    resultado.push(limpio);
    claves.add(norm);
  };

  if (Array.isArray(historialActual)) {
    historialActual.forEach(item => agregarAlFinal(item, false));
  }
  if (valorPrevio !== undefined && valorPrevio !== null) {
    agregarAlFinal(valorPrevio, false);
  }
  if (valorNuevo !== undefined && valorNuevo !== null) {
    agregarAlFinal(valorNuevo, true);
  }

  return resultado.length > maxItems ? resultado.slice(resultado.length - maxItems) : resultado;
}

function obtenerTimestampPerfilHuesped(perfil) {
  if (!perfil || typeof perfil !== 'object') return 0;
  const parseTs = (val) => {
    if (!val) return 0;
    const s = String(val).trim();
    if (!s) return 0;
    const parsed = Date.parse(s);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  let best = Math.max(
    parseTs(perfil.actualizadoEn),
    parseTs(perfil.ultimaActualizacion)
  );
  if (best > 0) return best;
  best = parseTs(perfil.creadoEn);
  if (Array.isArray(perfil.historialEstadias)) {
    perfil.historialEstadias.forEach(est => {
      const tsEst = parseTs(est?.registradoEn) || parseTs(est?.fechaIngreso ? `${est.fechaIngreso}T00:00:00.000Z` : '');
      if (tsEst > best) best = tsEst;
    });
  }
  if (perfil.ultimaFechaVisita) {
    const tsVis = parseTs(`${String(perfil.ultimaFechaVisita).trim()}T00:00:00.000Z`);
    if (tsVis > best) best = tsVis;
  }
  return best;
}

function obtenerProcedenciaMasRecienteHuesped(perfil) {
  if (!perfil || typeof perfil !== 'object') return '';
  const directa = String(perfil.procedencia || '').trim();
  if (directa && directa !== '—') return directa;
  if (Array.isArray(perfil.procedenciasHistorial) && perfil.procedenciasHistorial.length > 0) {
    for (let i = perfil.procedenciasHistorial.length - 1; i >= 0; i--) {
      const val = String(perfil.procedenciasHistorial[i] || '').trim();
      if (val && val !== '—') return val;
    }
  }
  const dir = String(perfil.direccion || '').trim();
  return (dir && dir !== '—') ? dir : '';
}

function obtenerProcedenciasAnterioresHuesped(perfil, procedenciaActualOverride = null) {
  if (!perfil || typeof perfil !== 'object') return [];
  const actual = String(procedenciaActualOverride ?? obtenerProcedenciaMasRecienteHuesped(perfil) ?? '').trim();
  const actualNorm = actual.toLowerCase();
  const historial = registrarValorEnHistorialReciente(
    perfil.procedenciasHistorial,
    perfil.procedencia,
    actual || null,
    100,
    300
  );
  return historial.filter(item => item.toLowerCase() !== actualNorm);
}

function fusionarPerfilesHuespedPorCedula(perfilA, perfilB) {
  if (!perfilA) return perfilB ? { ...perfilB } : null;
  if (!perfilB) return { ...perfilA };

  const tsA = obtenerTimestampPerfilHuesped(perfilA);
  const tsB = obtenerTimestampPerfilHuesped(perfilB);
  let masViejo = perfilA;
  let masNuevo = perfilB;

  if (tsA > tsB) {
    masViejo = perfilB;
    masNuevo = perfilA;
  } else if (tsA === tsB) {
    const visA = Math.max(Number(perfilA.visitasPrevias || 0), Array.isArray(perfilA.historialEstadias) ? perfilA.historialEstadias.length : 0);
    const visB = Math.max(Number(perfilB.visitasPrevias || 0), Array.isArray(perfilB.historialEstadias) ? perfilB.historialEstadias.length : 0);
    if (visA > visB) {
      masViejo = perfilB;
      masNuevo = perfilA;
    }
  }

  const limpiarAudit = (obj) => {
    const { updatedAt, updatedBy, ...rest } = obj || {};
    return rest;
  };
  const viejoLimpio = limpiarAudit(masViejo);
  const nuevoLimpio = limpiarAudit(masNuevo);

  const fusionado = { ...viejoLimpio, ...nuevoLimpio };

  // Conservar datos no vacíos del perfil anterior si el nuevo los trae vacíos
  [
    'cedula', 'nombre', 'telefono', 'correo', 'email', 'ruc', 'razonSocial',
    'direccion', 'telFactura', 'placa', 'observaciones', 'ultimaHabitacion',
    'ultimoTipoHabitacion', 'ultimoMetodoPago', 'ultimoOperador', 'fuenteRegistro',
    'tipoCliente', 'ultimoModoFactura'
  ].forEach(campo => {
    const vNuevo = String(nuevoLimpio[campo] ?? '').trim();
    const vViejo = String(viejoLimpio[campo] ?? '').trim();
    if (!vNuevo && vViejo) {
      fusionado[campo] = viejoLimpio[campo];
    }
  });

  // Procedencia más reciente activa + historial acumulativo completo sin borrar ciudades previas
  const procVieja = obtenerProcedenciaMasRecienteHuesped(viejoLimpio);
  const procNueva = obtenerProcedenciaMasRecienteHuesped(nuevoLimpio);
  const procActiva = procNueva || procVieja || '';
  let histProc = registrarValorEnHistorialReciente(viejoLimpio.procedenciasHistorial, procVieja, null, 100, 300);
  if (Array.isArray(nuevoLimpio.procedenciasHistorial)) {
    nuevoLimpio.procedenciasHistorial.forEach(p => {
      histProc = registrarValorEnHistorialReciente(histProc, null, p, 100, 300);
    });
  }
  histProc = registrarValorEnHistorialReciente(histProc, null, procActiva, 100, 300);
  fusionado.procedencia = procActiva;
  fusionado.procedenciasHistorial = histProc;

  // Si la dirección coincidía con la procedencia anterior y cambió la procedencia sin nueva dirección fiscal, mantenerlas coherentes
  const dirActual = String(fusionado.direccion || '').trim();
  if (procActiva && procVieja && procActiva.toLowerCase() !== procVieja.toLowerCase()) {
    if (!dirActual || dirActual.toLowerCase() === procVieja.toLowerCase()) {
      fusionado.direccion = procActiva;
    }
  }

  // Teléfonos, correos y placas acumulativos (más reciente al final)
  let histTel = registrarValorEnHistorialReciente(viejoLimpio.telefonosHistorial, viejoLimpio.telefono, null, 100, 60);
  if (Array.isArray(nuevoLimpio.telefonosHistorial)) {
    nuevoLimpio.telefonosHistorial.forEach(t => { histTel = registrarValorEnHistorialReciente(histTel, null, t, 100, 60); });
  }
  fusionado.telefonosHistorial = registrarValorEnHistorialReciente(histTel, null, fusionado.telefono, 100, 60);

  let histCor = registrarValorEnHistorialReciente(viejoLimpio.correosHistorial, viejoLimpio.correo, null, 100, 254);
  if (Array.isArray(nuevoLimpio.correosHistorial)) {
    nuevoLimpio.correosHistorial.forEach(c => { histCor = registrarValorEnHistorialReciente(histCor, null, c, 100, 254); });
  }
  fusionado.correosHistorial = registrarValorEnHistorialReciente(histCor, null, fusionado.correo, 100, 254);

  let histPlacas = registrarValorEnHistorialReciente(viejoLimpio.placasRegistradas, viejoLimpio.placa, null, 50, 30);
  if (Array.isArray(nuevoLimpio.placasRegistradas)) {
    nuevoLimpio.placasRegistradas.forEach(p => { histPlacas = registrarValorEnHistorialReciente(histPlacas, null, p, 50, 30); });
  }
  fusionado.placasRegistradas = registrarValorEnHistorialReciente(histPlacas, null, fusionado.placa, 50, 30);

  // Unión de notasHistorial
  const notasUnidas = [];
  const notasVistas = new Set();
  [...(Array.isArray(viejoLimpio.notasHistorial) ? viejoLimpio.notasHistorial : []),
    ...(Array.isArray(nuevoLimpio.notasHistorial) ? nuevoLimpio.notasHistorial : [])].forEach(n => {
    if (!n || typeof n !== 'object') return;
    const clave = `${String(n.fecha || '').trim()}|${String(n.nota || '').trim()}`;
    if (!notasVistas.has(clave)) {
      notasVistas.add(clave);
      notasUnidas.push(n);
    }
  });
  if (notasUnidas.length > 0) {
    fusionado.notasHistorial = notasUnidas.slice(-500);
  }

  // Unión cronológica de historialEstadias
  const estUnidas = [];
  const estVistas = new Set();
  [...(Array.isArray(viejoLimpio.historialEstadias) ? viejoLimpio.historialEstadias : []),
    ...(Array.isArray(nuevoLimpio.historialEstadias) ? nuevoLimpio.historialEstadias : [])].forEach(est => {
    if (!est || typeof est !== 'object') return;
    const clave = String(est.registradoEn || '').trim() ||
      `${String(est.fechaIngreso || '')}|${String(est.habitacion || '')}|${String(est.horaEntrada || '')}|${Number(est.noches || 1)}`;
    if (!estVistas.has(clave)) {
      estVistas.add(clave);
      estUnidas.push(est);
    }
  });
  estUnidas.sort((a, b) => {
    const ka = String(a.registradoEn || a.fechaIngreso || '');
    const kb = String(b.registradoEn || b.fechaIngreso || '');
    return ka.localeCompare(kb);
  });
  fusionado.historialEstadias = estUnidas.slice(-1000);

  fusionado.visitasPrevias = Math.max(
    Number(viejoLimpio.visitasPrevias || 0),
    Number(nuevoLimpio.visitasPrevias || 0),
    fusionado.historialEstadias.length
  );

  // Fechas extremas y timestamps ISO
  const primFechas = [viejoLimpio.primeraFechaVisita, nuevoLimpio.primeraFechaVisita].map(f => String(f || '').trim()).filter(Boolean).sort();
  if (primFechas.length > 0) fusionado.primeraFechaVisita = primFechas[0];
  const ultFechas = [viejoLimpio.ultimaFechaVisita, nuevoLimpio.ultimaFechaVisita].map(f => String(f || '').trim()).filter(Boolean).sort();
  if (ultFechas.length > 0) fusionado.ultimaFechaVisita = ultFechas[ultFechas.length - 1];

  fusionado.esListaNegra = Boolean(nuevoLimpio.esListaNegra || viejoLimpio.esListaNegra);
  if (fusionado.esListaNegra) {
    fusionado.motivoListaNegra = String(nuevoLimpio.motivoListaNegra || viejoLimpio.motivoListaNegra || '');
  }

  const tsMax = Math.max(tsA, tsB);
  const isoMasReciente = tsMax > 0
    ? new Date(tsMax).toISOString()
    : (nuevoLimpio.actualizadoEn || nuevoLimpio.ultimaActualizacion || viejoLimpio.actualizadoEn || viejoLimpio.ultimaActualizacion || '');
  if (isoMasReciente) {
    fusionado.actualizadoEn = isoMasReciente;
    fusionado.ultimaActualizacion = isoMasReciente;
  }

  if (fusionado.ultimaHabitacion) {
    fusionado.ultimaHabitacion = String(fusionado.ultimaHabitacion).trim().slice(0, 20);
  }
  return fusionado;
}

function fusionarListaHuespedesRemotaYLocal(listaRemota = [], listaLocal = []) {
  const mapa = new Map();
  const orden = [];

  const obtenerClave = (h, idx) => {
    const ci = String(h?.cedula || '').trim();
    if (ci) return 'CI:' + ci;
    const nom = String(h?.nombre || '').trim().toLowerCase();
    if (nom) return 'NOM:' + nom;
    return 'IDX:' + idx;
  };

  const procesarLista = (lista) => {
    if (!Array.isArray(lista)) return;
    lista.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const clave = obtenerClave(item, idx);
      if (mapa.has(clave)) {
        mapa.set(clave, fusionarPerfilesHuespedPorCedula(mapa.get(clave), item));
      } else {
        const { updatedAt, updatedBy, ...limpio } = item;
        mapa.set(clave, limpio);
        orden.push(clave);
      }
    });
  };

  procesarLista(listaRemota);
  procesarLista(listaLocal);

  return orden.map(k => mapa.get(k)).filter(Boolean);
}

function buscarClienteMasRecienteEnBD(cedula, listaOpcional = null) {
  const ci = String(cedula || '').trim();
  if (!ci) return null;
  const fuente = Array.isArray(listaOpcional)
    ? listaOpcional
    : (typeof baseHistoricaHuespedes !== 'undefined' && Array.isArray(baseHistoricaHuespedes) ? baseHistoricaHuespedes : []);

  const coincidencias = fuente.filter(x => String(x?.cedula || '').trim() === ci);
  if (coincidencias.length === 0) return null;
  if (coincidencias.length === 1) return coincidencias[0];

  return coincidencias.reduce((acc, cur) => fusionarPerfilesHuespedPorCedula(acc, cur));
}

function reconciliarProcedenciasDesdeRegistrosDiarios(listaHuespedes = [], mapaRegistrosDiarios = null) {
  if (!Array.isArray(listaHuespedes) || listaHuespedes.length === 0) return false;
  const mapa = mapaRegistrosDiarios || (typeof registrosDiarios !== 'undefined' ? registrosDiarios : null);
  if (!mapa || typeof mapa !== 'object') return false;

  const estadiasPorCedula = new Map();
  const fechas = Object.keys(mapa).filter(esFechaKeyValidaFirestore).sort();

  const registrarEstadia = (ciRaw, procRaw, fechaEst, horaEst) => {
    const ci = String(ciRaw || '').trim();
    const proc = String(procRaw || '').trim();
    if (!ci || ci === '—' || !proc || proc === '—') return;
    if (!estadiasPorCedula.has(ci)) estadiasPorCedula.set(ci, []);
    estadiasPorCedula.get(ci).push({
      fecha: String(fechaEst || '').trim(),
      hora: String(horaEst || '').trim(),
      procedencia: proc.slice(0, 300)
    });
  };

  fechas.forEach(fechaDia => {
    const habs = mapa[fechaDia];
    if (!Array.isArray(habs)) return;
    habs.forEach(hab => {
      if (!hab || typeof hab !== 'object') return;
      if (Array.isArray(hab.estanciasPasadas)) {
        hab.estanciasPasadas.forEach(est => {
          registrarEstadia(est?.cedula, est?.procedencia, est?.fechaIngreso || fechaDia, est?.horaEntrada || est?.horaRegistro || '');
        });
      }
      if (hab.huesped && typeof hab.huesped === 'object') {
        registrarEstadia(hab.huesped.cedula, hab.huesped.procedencia, hab.fechaIngreso || fechaDia, hab.horaEntrada || hab.horaRegistro || '');
      }
    });
  });

  let huboCambios = false;
  listaHuespedes.forEach(cliente => {
    const ci = String(cliente?.cedula || '').trim();
    if (!ci || !estadiasPorCedula.has(ci)) return;

    const ests = estadiasPorCedula.get(ci);
    ests.sort((a, b) => {
      const fCmp = a.fecha.localeCompare(b.fecha);
      return fCmp !== 0 ? fCmp : a.hora.localeCompare(b.hora);
    });

    const procActual = obtenerProcedenciaMasRecienteHuesped(cliente);
    const ultVisitaCli = String(cliente.ultimaFechaVisita || '').trim();
    const ultEst = ests[ests.length - 1];
    const esEstadiaMasReciente = Boolean(
      ultEst && ultEst.fecha && (
        !ultVisitaCli ||
        ultEst.fecha > ultVisitaCli
      )
    );

    let hist = Array.isArray(cliente.procedenciasHistorial) ? [...cliente.procedenciasHistorial] : [];
    const histAntes = JSON.stringify(hist);

    // Conservar todas las procedencias históricas encontradas en estadías sin borrar las previas
    if (procActual) {
      hist = registrarValorEnHistorialReciente(hist, procActual, null, 100, 300);
    }
    ests.forEach(e => {
      hist = registrarValorEnHistorialReciente(hist, e.procedencia, null, 100, 300);
    });

    if (esEstadiaMasReciente) {
      hist = registrarValorEnHistorialReciente(hist, procActual, ultEst.procedencia, 100, 300);
      if (ultEst.procedencia.toLowerCase() !== procActual.toLowerCase()) {
        const dirActual = String(cliente.direccion || '').trim();
        if (!dirActual || dirActual.toLowerCase() === procActual.toLowerCase()) {
          cliente.direccion = ultEst.procedencia;
        }
        cliente.procedencia = ultEst.procedencia;
        huboCambios = true;
      }
      cliente.ultimaFechaVisita = ultEst.fecha;
    } else if (procActual) {
      hist = registrarValorEnHistorialReciente(hist, null, procActual, 100, 300);
    }

    cliente.procedenciasHistorial = hist;
    if (JSON.stringify(hist) !== histAntes) {
      huboCambios = true;
    }
  });

  return huboCambios;
}
