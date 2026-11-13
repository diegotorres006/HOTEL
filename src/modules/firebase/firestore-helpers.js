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
