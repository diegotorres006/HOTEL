/* ==========================================================================
   HOTEL NORTE — GESTIÓN MAESTRA DE HABITACIONES (ADMINISTRACIÓN)
   Archivo: src/modules/admin/admin-rooms.js
   ========================================================================== */

function renderPanelTemporadaAdmin() {
  const cfgTemp = typeof obtenerConfigTemporadaTarifas === 'function'
    ? obtenerConfigTemporadaTarifas()
    : { modo: 'normal', precioMatrimonialFinSemana: 25, recargoFeriadoPorPersona: 3, precioMatrimonialFeriado: 30, incluirEconomicasFeriado: true, etiquetaFeriado: 'Feriado' };
  const modo = cfgTemp.modo || 'normal';

  ['normal', 'fin_semana', 'feriado'].forEach(m => {
    const btn = document.getElementById('btn-temp-' + m);
    if (!btn) return;
    const activo = m === modo;
    if (m === 'normal') {
      btn.className = activo
        ? 'px-3 py-1 rounded-md text-xs font-bold bg-emerald-800 text-white border border-emerald-500 transition cursor-pointer'
        : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer';
    } else if (m === 'fin_semana') {
      btn.className = activo
        ? 'px-3 py-1 rounded-md text-xs font-bold bg-amber-700 text-white border border-amber-400 transition cursor-pointer'
        : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer';
    } else {
      btn.className = activo
        ? 'px-3 py-1 rounded-md text-xs font-bold bg-rose-700 text-white border border-rose-400 transition cursor-pointer'
        : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer';
    }
  });

  const wrapFds = document.getElementById('admin-temp-fds-wrap');
  const wrapFer = document.getElementById('admin-temp-feriado-wrap');
  if (wrapFds) wrapFds.classList.toggle('is-collapsed', modo !== 'fin_semana');
  if (wrapFer) wrapFer.classList.toggle('is-collapsed', modo !== 'feriado');

  const inpFds = document.getElementById('adm-temp-mat-fds');
  const inpFerNom = document.getElementById('adm-temp-fer-nombre');
  const inpFerMat = document.getElementById('adm-temp-mat-fer');
  const inpFerPers = document.getElementById('adm-temp-fer-pers');
  const chkFerEco = document.getElementById('adm-temp-fer-eco');
  if (inpFds) inpFds.value = String(cfgTemp.precioMatrimonialFinSemana ?? 25);
  if (inpFerNom) inpFerNom.value = String(cfgTemp.etiquetaFeriado || 'Feriado');
  if (inpFerMat) inpFerMat.value = String(cfgTemp.precioMatrimonialFeriado ?? 30);
  if (inpFerPers) inpFerPers.value = String(cfgTemp.recargoFeriadoPorPersona ?? 3);
  if (chkFerEco) chkFerEco.checked = Boolean(cfgTemp.incluirEconomicasFeriado);
}

function seleccionarModoTemporadaAdmin(modo) {
  if (modo === 'normal') {
    aplicarAjusteTemporadaAdmin('normal');
    return;
  }
  const actual = typeof obtenerConfigTemporadaTarifas === 'function' ? obtenerConfigTemporadaTarifas() : {};
  const wrapFds = document.getElementById('admin-temp-fds-wrap');
  const wrapFer = document.getElementById('admin-temp-feriado-wrap');
  if (wrapFds) wrapFds.classList.toggle('is-collapsed', modo !== 'fin_semana');
  if (wrapFer) wrapFer.classList.toggle('is-collapsed', modo !== 'feriado');
  if (typeof guardarConfigTemporadaTarifas === 'function') {
    guardarConfigTemporadaTarifas({ ...actual, modo });
  }
  renderAdminHabitaciones();
  if (typeof renderCuadrados === 'function') renderCuadrados();
}

function aplicarAjusteTemporadaAdmin(modoForzado = null, overrides = null) {
  const actual = typeof obtenerConfigTemporadaTarifas === 'function' ? obtenerConfigTemporadaTarifas() : {};
  const modo = modoForzado || actual.modo || 'normal';
  const nuevaCfg = {
    modo,
    precioMatrimonialFinSemana: overrides?.precioMatrimonialFinSemana ?? (parseFloat(document.getElementById('adm-temp-mat-fds')?.value) || actual.precioMatrimonialFinSemana || 25),
    etiquetaFeriado: overrides?.etiquetaFeriado ?? (document.getElementById('adm-temp-fer-nombre')?.value || actual.etiquetaFeriado || 'Feriado'),
    precioMatrimonialFeriado: overrides?.precioMatrimonialFeriado ?? (parseFloat(document.getElementById('adm-temp-mat-fer')?.value) || actual.precioMatrimonialFeriado || 30),
    recargoFeriadoPorPersona: overrides?.recargoFeriadoPorPersona ?? (parseFloat(document.getElementById('adm-temp-fer-pers')?.value) ?? actual.recargoFeriadoPorPersona ?? 3),
    incluirEconomicasFeriado: overrides?.incluirEconomicasFeriado !== undefined
      ? Boolean(overrides.incluirEconomicasFeriado)
      : (document.getElementById('adm-temp-fer-eco') ? Boolean(document.getElementById('adm-temp-fer-eco').checked) : true)
  };

  const guardada = typeof guardarConfigTemporadaTarifas === 'function'
    ? guardarConfigTemporadaTarifas(nuevaCfg)
    : nuevaCfg;

  renderAdminHabitaciones();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') {
    renderTablaHojaRegistro();
  }

  const msg = modo === 'normal'
    ? 'Se restauraron las tarifas oficiales regulares para todas las habitaciones.'
    : (modo === 'fin_semana'
      ? `Temporada Fin de Semana activada: matrimoniales buenas (con o sin ventana) a $${guardada.precioMatrimonialFinSemana.toFixed(2)}. Las económicas (#41, #43, #45…) mantienen su tarifa normal.`
      : `Temporada "${guardada.etiquetaFeriado}" activada: matrimoniales a $${guardada.precioMatrimonialFeriado.toFixed(2)} y +$${guardada.recargoFeriadoPorPersona.toFixed(2)}/persona${guardada.incluirEconomicasFeriado ? ' (incluyendo económicas)' : ' (sin modificar económicas)'}.`);

  UIModal.aviso({
    titulo: 'Tarifas de Temporada Actualizadas',
    mensaje: msg,
    tipo: 'exito'
  });
  return guardada;
}

function formatearResumenTarifaAdmin(h, cfgTemp) {
  const regla = h.reglaTarifa || '';
  const persRef = regla === 'matrimonial_ventana' || regla === 'matrimonial_interior' || regla === 'remodelada_booking'
    ? 2
    : (regla === 'familiar_09' ? 4 : 1);
  const calc = typeof calcularTarifaHabitacionOficial === 'function'
    ? calcularTarifaHabitacionOficial(h, persRef, 1, cfgTemp)
    : { tarifaNoche: Number(h.tarifa || 0), esAjusteTemporada: false };

  let detalle = '';
  if (h.tarifaPersonalizadaAdmin) {
    detalle = 'Tarifa manual';
  } else if (regla === 'familiar_09') {
    detalle = '4–5 pers: $50 · 1–3p: $12/p';
  } else if (regla === 'individual_pequena') {
    detalle = 'Individual cama pequeña';
  } else if (regla === 'matrimonial_ventana') {
    detalle = `1p: $12 · 2p: $${calc.tarifaNoche.toFixed(0)} (c/ventana)`;
  } else if (regla === 'matrimonial_interior') {
    detalle = `1p: $12 · 2p: $${calc.tarifaNoche.toFixed(0)} (interior)`;
  } else if (regla === 'interior_doble') {
    detalle = `1p: $12 · 2+p: $${Number(h.precioPorPersona || 10)}/p`;
  } else if (regla === 'economica_privada') {
    detalle = `$${calc.tarifaNoche.toFixed(0)}/pers (económica)`;
  } else if (regla === 'por_persona' || regla === 'por_persona_ventana') {
    detalle = `$${calc.tarifaNoche.toFixed(0)}/pers${h.conVentana ? ' · c/ventana' : ''}`;
  } else {
    detalle = 'Por noche';
  }

  return {
    precioPrincipal: calc.tarifaNoche,
    sufijoPrincipal: (regla === 'por_persona' || regla === 'por_persona_ventana' || regla === 'economica_privada') ? '/pers' : '/noche',
    detalle,
    esAjusteTemporada: calc.esAjusteTemporada
  };
}

function renderAdminHabitaciones() {
  renderPanelTemporadaAdmin();
  const tbody = document.getElementById('tbody-admin-habitaciones');
  if (!tbody) return;
  tbody.innerHTML = '';

  const cfg = [...obtenerHabitacionesConfig()].sort((a, b) => {
    const numA = parseInt(String(a?.numero || '0').replace(/\D/g, ''), 10) || 0;
    const numB = parseInt(String(b?.numero || '0').replace(/\D/g, ''), 10) || 0;
    return numA - numB || String(a?.numero || '').localeCompare(String(b?.numero || ''));
  });
  const cfgTemp = typeof obtenerConfigTemporadaTarifas === 'function' ? obtenerConfigTemporadaTarifas() : { modo: 'normal' };

  cfg.forEach(h => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-700/60 hover:bg-slate-800/40 text-xs text-slate-200';
    const infoTar = formatearResumenTarifaAdmin(h, cfgTemp);
    const badgeTemp = infoTar.esAjusteTemporada
      ? `<span class="ml-1 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${cfgTemp.modo === 'feriado' ? 'bg-rose-950 text-rose-300 border border-rose-700' : 'bg-amber-950 text-amber-300 border border-amber-700'}">${cfgTemp.modo === 'feriado' ? 'Feriado' : 'Fin Sem'}</span>`
      : '';

    tr.innerHTML = `
      <td class="py-2.5 px-3 font-mono font-bold text-base text-white">#${h.numero}</td>
      <td class="py-2.5 px-3 font-semibold text-purple-300">${h.pisoCorto} · ${h.piso}</td>
      <td class="py-2.5 px-3 font-bold text-white">${h.tipo}</td>
      <td class="py-2.5 px-3 text-slate-300"><div>${h.descripcionCamas}</div><span class="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded ${h.conBano === false ? 'bg-amber-950 text-amber-300 border border-amber-700' : 'bg-emerald-950 text-emerald-300 border border-emerald-700'}">${h.conBano === false ? 'Sin baño' : 'Con baño'}</span></td>
      <td class="py-2.5 px-3 text-center font-mono font-semibold">${h.capacidad} pers (${h.camas} c.)</td>
      <td class="py-2.5 px-3 text-right">
        <div class="font-mono font-bold ${infoTar.esAjusteTemporada ? 'text-amber-300' : 'text-emerald-400'} text-sm">$${Number(infoTar.precioPrincipal).toFixed(2)}<span class="text-[10px] text-slate-400 font-normal">${infoTar.sufijoPrincipal}</span>${badgeTemp}</div>
        <div class="text-[10px] text-slate-400">${infoTar.detalle}</div>
      </td>
      <td class="py-2.5 px-3 text-right space-x-1">
        <button onclick="abrirModalEditarHabitacion(${h.id})" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[11px] font-semibold transition" title="Modificar tarifa, tipo o camas">
          Modificar
        </button>
        <button onclick="eliminarHabitacionAdmin(${h.id})" class="px-2.5 py-1 rounded bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 text-[11px] font-semibold transition" title="Eliminar habitación">
          Eliminar
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function abrirModalNuevaHabitacion() {
  const modal = document.getElementById('modal-admin-hab-form');
  if (!modal) return;
  document.getElementById('ah-form-titulo').innerText = 'Agregar Nueva Habitación';
  document.getElementById('ah-hab-id').value = '';
  document.getElementById('ah-numero').value = '';
  document.getElementById('ah-piso').value = 'pb';
  document.getElementById('ah-tipo').value = 'Matrimonial';
  document.getElementById('ah-capacidad').value = '2';
  document.getElementById('ah-camas').value = '1';
  document.getElementById('ah-descripcion-camas').value = '1 CAMA DE 2 PLAZAS';
  document.getElementById('ah-tarifa').value = '30';
  const elBanoNew = document.getElementById('ah-con-bano');
  if (elBanoNew) elBanoNew.value = 'true';
  modal.classList.remove('hidden');
}

function abrirModalEditarHabitacion(habId) {
  const cfg = [...obtenerHabitacionesConfig()].sort((a, b) => {
    const numA = parseInt(String(a?.numero || '0').replace(/\D/g, ''), 10) || 0;
    const numB = parseInt(String(b?.numero || '0').replace(/\D/g, ''), 10) || 0;
    return numA - numB || String(a?.numero || '').localeCompare(String(b?.numero || ''));
  });
  const h = cfg.find(x => x.id === habId);
  if (!h) return;

  const modal = document.getElementById('modal-admin-hab-form');
  if (!modal) return;
  document.getElementById('ah-form-titulo').innerText = `Modificar Habitación #${h.numero}`;
  document.getElementById('ah-hab-id').value = h.id;
  document.getElementById('ah-numero').value = h.numero;
  document.getElementById('ah-piso').value = h.pisoId || 'pb';
  document.getElementById('ah-tipo').value = h.tipo;
  document.getElementById('ah-capacidad').value = h.capacidad;
  document.getElementById('ah-camas').value = h.camas;
  document.getElementById('ah-descripcion-camas').value = h.descripcionCamas;
  document.getElementById('ah-tarifa').value = h.tarifa;
  const elBanoEdit = document.getElementById('ah-con-bano');
  if (elBanoEdit) elBanoEdit.value = h.conBano === false ? 'false' : 'true';
  modal.classList.remove('hidden');
}

function cerrarModalHabitacionForm() {
  const modal = document.getElementById('modal-admin-hab-form');
  if (modal) modal.classList.add('hidden');
}

function guardarHabitacionAdmin() {
  const idStr = document.getElementById('ah-hab-id').value;
  const numero = document.getElementById('ah-numero').value.trim();
  const pisoId = document.getElementById('ah-piso').value;
  const tipo = document.getElementById('ah-tipo').value.trim();
  const capacidad = parseInt(document.getElementById('ah-capacidad').value, 10) || 1;
  const camas = parseInt(document.getElementById('ah-camas').value, 10) || 1;
  const descCamas = document.getElementById('ah-descripcion-camas').value.trim() || `${camas} CAMAS`;
  const tarifa = parseFloat(document.getElementById('ah-tarifa').value) || 0;
  const conBano = (document.getElementById('ah-con-bano')?.value || 'true') !== 'false';

  if (!numero) {
    UIModal.aviso({ titulo: 'Dato Requerido', mensaje: 'Ingrese el número identificador de la habitación.', tipo: 'alerta' });
    return;
  }
  if (tarifa <= 0) {
    UIModal.aviso({ titulo: 'Tarifa Requerida', mensaje: 'Ingrese la tarifa por noche de la habitación.', tipo: 'alerta' });
    return;
  }

  const mapaPisos = {
    'pb': { piso: 'PLANTA BAJA', pisoCorto: 'Planta Baja' },
    'piso1': { piso: 'PRIMER PISO ALTO', pisoCorto: '1° Piso' },
    'piso2': { piso: 'SEGUNDO PISO ALTO', pisoCorto: '2° Piso' },
    'piso3': { piso: 'TERCER PISO ALTO', pisoCorto: '3° Piso' }
  };
  const pisoInfo = mapaPisos[pisoId] || mapaPisos['pb'];

  const catFiltro = tipo.toLowerCase().includes('matrimonial') ? 'matrimonial'
    : (tipo.toLowerCase().includes('individual') ? 'individual'
    : (tipo.toLowerCase().includes('doble') ? 'doble'
    : (tipo.toLowerCase().includes('triple') ? 'triple'
    : (tipo.toLowerCase().includes('cuadruple') || tipo.toLowerCase().includes('cuádruple') ? 'cuadruple'
    : 'quintuple'))));

  let cfg = obtenerHabitacionesConfig();

  if (idStr) {
    const h = cfg.find(x => x.id === parseInt(idStr, 10));
    if (h) {
      h.numero = numero;
      h.piso = pisoInfo.piso;
      h.pisoCorto = pisoInfo.pisoCorto;
      h.pisoId = pisoId;
      h.tipo = tipo;
      h.categoriaFiltro = catFiltro;
      h.capacidad = capacidad;
      h.camas = camas;
      h.descripcionCamas = descCamas;
      if (Number(h.tarifa) !== Number(tarifa)) {
        h.tarifaPersonalizadaAdmin = true;
      }
      h.tarifa = tarifa;
      h.conBano = conBano;
      if (typeof CATALOGO_AUDIO_VERSION_2026 !== 'undefined') h.catalogoVersion = CATALOGO_AUDIO_VERSION_2026;
    }
  } else {
    const nuevoId = (cfg.reduce((max, h) => Math.max(max, h.id || 0), 0)) + 1;
    cfg.push({
      id: nuevoId,
      numero,
      piso: pisoInfo.piso,
      pisoCorto: pisoInfo.pisoCorto,
      pisoId,
      capacidad,
      tipo,
      categoriaFiltro: catFiltro,
      descripcionCamas: descCamas,
      conBano,
      ...(typeof CATALOGO_AUDIO_VERSION_2026 !== 'undefined' ? { catalogoVersion: CATALOGO_AUDIO_VERSION_2026 } : {}),
      camas,
      tarifa
    });
  }

  habitacionesConfig = typeof ordenarListaHabitacionesCatalogo === 'function' ? ordenarListaHabitacionesCatalogo(cfg) : cfg;
  guardarStorage('habitaciones_config', habitacionesConfig, true);

  if (Array.isArray(registrosDiarios[fechaSeleccionada]) && registrosDiarios[fechaSeleccionada].length > 0) {
    registrosDiarios[fechaSeleccionada][0].piso = '';
  }
  obtenerHabitacionesDia(fechaSeleccionada);
  guardarStorage('registros_diarios', registrosDiarios, true);

  cerrarModalHabitacionForm();
  renderAdminHabitaciones();
  renderCuadrados();
  if (modoVistaActual === 'hoja') renderTablaHojaRegistro();

  UIModal.aviso({
    titulo: 'Habitación Guardada',
    mensaje: `Habitación #${numero} (${tipo}) actualizada exitosamente con tarifa de $${tarifa.toFixed(2)}.`,
    tipo: 'exito'
  });
}

function eliminarHabitacionAdmin(habId) {
  const cfg = [...obtenerHabitacionesConfig()].sort((a, b) => {
    const numA = parseInt(String(a?.numero || '0').replace(/\D/g, ''), 10) || 0;
    const numB = parseInt(String(b?.numero || '0').replace(/\D/g, ''), 10) || 0;
    return numA - numB || String(a?.numero || '').localeCompare(String(b?.numero || ''));
  });
  const h = cfg.find(x => x.id === habId);
  if (!h) return;

  const habsDia = obtenerHabitacionesDia(fechaSeleccionada);
  const habActual = habsDia.find(x => x.id === habId);
  if (habActual && habActual.estado === 'ocupada') {
    UIModal.aviso({
      titulo: 'No se puede eliminar',
      mensaje: `La Habitación #${h.numero} tiene huéspedes alojados actualmente (${habActual.huesped.nombre}). Realice el Check-out antes de eliminarla.`,
      tipo: 'alerta'
    });
    return;
  }

  UIModal.confirmar({
    titulo: 'Eliminar Habitación del Hotel',
    subtitulo: 'Hotel Norte · Administración',
    mensaje: `¿Confirma que desea eliminar permanentemente la Habitación #${h.numero} (${h.tipo})? Dejará de aparecer en el Rack y en la Planilla oficial.`,
    textoConfirmar: 'Sí, Eliminar Habitación',
    tipo: 'peligro',
    onConfirm: () => {
      habitacionesConfig = cfg.filter(x => x.id !== habId);
      guardarStorage('habitaciones_config', habitacionesConfig, true);

      if (registrosDiarios[fechaSeleccionada]) {
        registrosDiarios[fechaSeleccionada] = registrosDiarios[fechaSeleccionada].filter(x => x.id !== habId);
        guardarStorage('registros_diarios', registrosDiarios, true);
      }

      renderAdminHabitaciones();
      renderCuadrados();
      if (modoVistaActual === 'hoja') renderTablaHojaRegistro();

      UIModal.aviso({
        titulo: 'Habitación Eliminada',
        mensaje: `Habitación #${h.numero} eliminada de la configuración oficial.`,
        tipo: 'info'
      });
    }
  });
}
