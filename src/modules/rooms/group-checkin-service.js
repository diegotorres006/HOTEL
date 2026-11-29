/* ==========================================================================
   HOTEL NORTE — REGISTRO GRUPAL / MÚLTIPLES HABITACIONES (BUS / DELEGACIÓN)
   Archivo: src/modules/rooms/group-checkin-service.js
   Flujo en 2 pasos:
     Paso 1: Selección de habitaciones disponibles mediante checkboxes.
     Paso 2: Organizador único + cantidad de personas en cada habitación + cobro.
   ========================================================================== */

let _grpPasoActual = 1;
let _grpFiltroPiso = 'todos';
let _grpSeleccionMapa = new Map(); // habId -> { habId, adultos, ninos, toallas, subtotalManual, subtotalCalculado }
let _grpUltimaCedula = '';
window._grpAutoSyncPagado = true;
window._grpModalidadMadrugada = 'dia_siguiente';

function _escGrpHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function abrirModalRegistroGrupal() {
  if (typeof fechaSeleccionada !== 'undefined' && typeof FECHA_HOY !== 'undefined' && fechaSeleccionada < FECHA_HOY) {
    UIModal.aviso({
      titulo: 'Archivo Histórico Cerrado',
      subtitulo: typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fechaSeleccionada) : fechaSeleccionada,
      mensaje: 'No se admiten registros grupales en fechas pasadas.',
      tipo: 'alerta'
    });
    return false;
  }

  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Autenticación de Operador Requerida',
      mensaje: 'Seleccione su usuario e ingrese su clave PIN para registrar habitaciones.',
      tipo: 'alerta',
      onClose: () => { if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado(); }
    });
    return false;
  }

  _grpPasoActual = 1;
  _grpFiltroPiso = 'todos';
  _grpSeleccionMapa = new Map();
  _grpUltimaCedula = '';
  window._grpAutoSyncPagado = true;
  window._grpModalidadMadrugada = 'dia_siguiente';

  const esReserva = fechaSeleccionada > FECHA_HOY;
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('grp-modal-titulo', esReserva ? 'Reservar Varias Habitaciones' : 'Registrar Varias Habitaciones');
  setT('grp-modal-subtitulo', `${typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fechaSeleccionada) : fechaSeleccionada} · Seleccione las habitaciones del grupo y asigne personas en cada una.`);

  ['grp-buscar-hab', 'grp-cedula', 'grp-nombre', 'grp-telefono', 'grp-procedencia', 'grp-obs'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const inpNoches = document.getElementById('grp-noches');
  if (inpNoches) inpNoches.value = '1';
  const rAseoSi = document.getElementById('grp-aseo-si');
  if (rAseoSi) rAseoSi.checked = true;
  const selMet = document.getElementById('grp-metodo-pago');
  if (selMet) selMet.value = 'Efectivo';

  const ahoraHora = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const inpHora = document.getElementById('grp-hora-entrada');
  if (inpHora) inpHora.value = ahoraHora;

  document.getElementById('grp-aviso-futuro')?.classList.toggle('hidden', !esReserva);
  document.getElementById('grp-seccion-aseo')?.classList.toggle('hidden', esReserva);
  if (esReserva) setT('grp-aviso-fecha-texto', typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fechaSeleccionada) : fechaSeleccionada);
  setT('grp-lbl-pagado', esReserva ? 'Anticipo Recibido ($)' : 'Valor Pagado ($)');
  document.getElementById('grp-alerta-lista-negra')?.classList.add('hidden');
  document.getElementById('grp-cedula-badge')?.classList.add('hidden');

  actualizarEstiloPisosGrupal();
  mostrarPasoRegistroGrupal(1);
  renderGridHabitacionesGrupal();

  document.getElementById('modal-registro-grupal')?.classList.remove('hidden');
  return true;
}

function cerrarModalRegistroGrupal() {
  document.getElementById('modal-registro-grupal')?.classList.add('hidden');
}

function mostrarPasoRegistroGrupal(paso) {
  _grpPasoActual = paso === 2 ? 2 : 1;
  const p1 = document.getElementById('grp-paso-1');
  const p2 = document.getElementById('grp-paso-2');
  const pill1 = document.getElementById('grp-step-pill-1');
  const pill2 = document.getElementById('grp-step-pill-2');

  if (p1) p1.classList.toggle('hidden', _grpPasoActual !== 1);
  if (p2) p2.classList.toggle('hidden', _grpPasoActual !== 2);

  if (pill1) {
    pill1.className = _grpPasoActual === 1
      ? 'px-2 py-0.5 rounded font-bold bg-blue-700 text-white'
      : 'px-2 py-0.5 rounded font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700/70';
  }
  if (pill2) {
    pill2.className = _grpPasoActual === 2
      ? 'px-2 py-0.5 rounded font-bold bg-blue-700 text-white'
      : 'px-2 py-0.5 rounded font-semibold text-slate-400';
  }

  const activoEl = _grpPasoActual === 1 ? p1 : p2;
  if (activoEl && typeof window !== 'undefined' && window.HotelNorteMotion) {
    window.HotelNorteMotion.animarEntradaVista(activoEl);
  }
}

function actualizarEstiloPisosGrupal() {
  ['todos', 'pb', 'piso1', 'piso2', 'piso3'].forEach(id => {
    const btn = document.getElementById('grp-fp-' + id);
    if (!btn) return;
    btn.className = id === _grpFiltroPiso
      ? 'px-2.5 py-1 rounded-md bg-blue-800 text-white border border-blue-500 font-semibold text-xs transition cursor-pointer'
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium text-xs transition cursor-pointer';
  });
}

function filtrarPisoGrupal(pisoId) {
  _grpFiltroPiso = pisoId || 'todos';
  actualizarEstiloPisosGrupal();
  renderGridHabitacionesGrupal();
}

function esHabitacionDisponibleGrupal(hab, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!hab) return false;
  if (hab.estado === 'ocupada' || hab.estado === 'reservada') return false;
  const esHoy = String(fechaRef || '') === String(typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '');
  if (hab.estado === 'sucia' || (esHoy && hab.pendienteLimpieza === true)) return false;
  return hab.estado === 'libre';
}

function toggleSeleccionHabitacionGrupal(habId, forzarEstado = null) {
  const idNum = Number(habId);
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const hab = habs.find(x => Number(x.id) === idNum);
  if (!esHabitacionDisponibleGrupal(hab, fechaSeleccionada)) return false;

  const estaba = _grpSeleccionMapa.has(idNum);
  const marcar = forzarEstado === null ? !estaba : Boolean(forzarEstado);

  if (marcar) {
    if (!estaba) {
      _grpSeleccionMapa.set(idNum, {
        habId: idNum,
        adultos: 1,
        ninos: 0,
        toallas: 1,
        subtotalManual: null,
        subtotalCalculado: Number(hab.tarifa || 0)
      });
    }
  } else {
    _grpSeleccionMapa.delete(idNum);
  }

  actualizarContadoresPaso1Grupal();
  renderGridHabitacionesGrupal();
  return marcar;
}

function limpiarSeleccionHabitacionesGrupal() {
  _grpSeleccionMapa.clear();
  actualizarContadoresPaso1Grupal();
  renderGridHabitacionesGrupal();
}

function actualizarContadoresPaso1Grupal() {
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  let cant = 0;
  let capTotal = 0;
  _grpSeleccionMapa.forEach((_, idNum) => {
    const h = habs.find(x => Number(x.id) === idNum);
    if (esHabitacionDisponibleGrupal(h, fechaSeleccionada)) {
      cant++;
      capTotal += Number(h.capacidad || 0);
    } else {
      _grpSeleccionMapa.delete(idNum);
    }
  });

  const elTop = document.getElementById('grp-contador-sel-top');
  if (elTop) elTop.innerText = `${cant} seleccionada${cant === 1 ? '' : 's'} · Cap. ${capTotal} pers.`;

  const elPie = document.getElementById('grp-resumen-pie-p1');
  if (elPie) {
    elPie.innerText = cant > 0
      ? `${cant} habitación${cant === 1 ? '' : 'es'} marcada${cant === 1 ? '' : 's'} (capacidad total: ${capTotal} personas)`
      : 'Marque al menos una habitación disponible';
  }

  const btnSig = document.getElementById('btn-grp-siguiente');
  if (btnSig) btnSig.disabled = cant === 0;
}

function renderGridHabitacionesGrupal() {
  const cont = document.getElementById('grp-grid-seleccion');
  actualizarContadoresPaso1Grupal();
  if (!cont) return;

  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const q = (document.getElementById('grp-buscar-hab')?.value || '').trim().toLowerCase();
  const cfgTemp = typeof obtenerConfigTemporadaTarifas === 'function' ? obtenerConfigTemporadaTarifas() : { modo: 'normal' };

  const pisosOrden = [];
  habs.forEach(h => { if (!pisosOrden.includes(h.pisoId)) pisosOrden.push(h.pisoId); });

  let html = '';
  pisosOrden.forEach(pisoId => {
    if (_grpFiltroPiso !== 'todos' && pisoId !== _grpFiltroPiso) return;
    const habsPiso = habs.filter(h => {
      if (h.pisoId !== pisoId) return false;
      if (!q) return true;
      return String(h.numero || '').toLowerCase().includes(q) ||
        String(h.tipo || '').toLowerCase().includes(q) ||
        String(h.descripcionCamas || '').toLowerCase().includes(q);
    });
    if (habsPiso.length === 0) return;

    const dispPiso = habsPiso.filter(h => esHabitacionDisponibleGrupal(h, fechaSeleccionada)).length;
    html += `
      <div class="space-y-2">
        <div class="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900/85 border border-[#d4b06a]/35">
          <span class="text-[11px] font-bold uppercase tracking-wider text-[#f3dfae] hn-font-serif">${_escGrpHtml(habsPiso[0].piso)}</span>
          <span class="text-[10.5px] text-slate-400 font-mono">${dispPiso} disponibles / ${habsPiso.length} total</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
    `;

    habsPiso.forEach(h => {
      const esSuciaBloq = h.estado === 'sucia' || (fechaSeleccionada === FECHA_HOY && h.estado === 'libre' && h.pendienteLimpieza === true);
      const disponible = esHabitacionDisponibleGrupal(h, fechaSeleccionada);
      const marcada = disponible && _grpSeleccionMapa.has(Number(h.id));
      const avisoMan = (disponible && typeof verificarDisponibilidadMananaHab === 'function')
        ? verificarDisponibilidadMananaHab(h.id, fechaSeleccionada)
        : { bloqueada: false };

      const precioRef = typeof calcularTarifaHabitacionOficial === 'function'
        ? calcularTarifaHabitacionOficial(h, 1, 1, cfgTemp).tarifaNoche
        : Number(h.tarifa || 0);

      const cardCls = !disponible
        ? (esSuciaBloq
            ? 'opacity-65 cursor-not-allowed bg-amber-950/35 border-amber-600/60'
            : 'opacity-45 cursor-not-allowed bg-slate-900/60 border-slate-700/70')
        : (marcada
            ? 'cursor-pointer bg-blue-950/75 border-[#d4b06a] ring-2 ring-blue-500 shadow-md'
            : 'cursor-pointer bg-slate-800/80 border-slate-700 hover:border-sky-500/80 hover:bg-slate-800');

      const estadoTag = !disponible
        ? (esSuciaBloq
            ? '<span class="text-[8.5px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/80" title="Pendiente de limpieza completa en Registrar Actividad">Sucia · Limpieza</span>'
            : `<span class="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${h.estado === 'reservada' ? 'bg-purple-950 text-purple-300 border border-purple-700' : 'bg-slate-800 text-slate-400 border border-slate-600'}">${h.estado === 'reservada' ? 'Reservada' : 'Ocupada'}</span>`)
        : (avisoMan.bloqueada
            ? `<span class="text-[8.5px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-950 text-amber-200 border border-amber-500/80" title="${_escGrpHtml(avisoMan.motivoDetalle)}">No disp. mañana</span>`
            : '<span class="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-sky-950/90 text-sky-300 border border-sky-800/70">Disponible</span>');

      html += `
        <label class="rounded-xl border p-2.5 flex flex-col justify-between gap-1.5 transition select-none ${cardCls}"
          ${disponible ? `onclick="event.preventDefault(); toggleSeleccionHabitacionGrupal(${h.id});"` : ''}>
          <div class="flex items-center justify-between gap-1">
            <div class="flex items-center gap-2">
              <input type="checkbox" ${marcada ? 'checked' : ''} ${!disponible ? 'disabled' : ''} tabindex="-1"
                class="w-4 h-4 rounded accent-blue-500 cursor-pointer pointer-events-none">
              <span class="font-mono font-bold text-xs text-white">#${_escGrpHtml(h.numero)}</span>
            </div>
            ${estadoTag}
          </div>
          <div class="text-[11px] font-semibold text-slate-200 truncate">${_escGrpHtml(h.tipo)}</div>
          <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>Cap: <strong class="text-sky-300">${h.capacidad}p</strong></span>
            <span class="text-emerald-300 font-bold">$${Number(precioRef).toFixed(0)}/n</span>
          </div>
        </label>
      `;
    });

    html += '</div></div>';
  });

  if (!html) {
    html = '<div class="py-10 text-center text-slate-400 text-xs italic">No se encontraron habitaciones con el filtro aplicado.</div>';
  }
  cont.innerHTML = html;
}

function irPaso2RegistroGrupal() {
  actualizarContadoresPaso1Grupal();
  if (_grpSeleccionMapa.size === 0) {
    UIModal.aviso({
      titulo: 'Seleccione Habitaciones',
      mensaje: 'Marque con check al menos una habitación disponible antes de continuar.',
      tipo: 'alerta'
    });
    return false;
  }

  mostrarPasoRegistroGrupal(2);
  renderListaPersonasHabitacionesGrupal();
  recalcularTotalesGrupal(true);
  setTimeout(() => document.getElementById('grp-cedula')?.focus(), 100);
  return true;
}

function volverPaso1RegistroGrupal() {
  mostrarPasoRegistroGrupal(1);
  renderGridHabitacionesGrupal();
}

function seleccionarModalidadMadrugadaGrupal(modalidad) {
  window._grpModalidadMadrugada = modalidad === 'hoy_mediodia' ? 'hoy_mediodia' : 'dia_siguiente';
  recalcularTotalesGrupal(true);
}

function obtenerPoliticaMadrugadaGrupal(tarifaNocheBase, noches) {
  const esReserva = fechaSeleccionada > FECHA_HOY;
  if (esReserva || typeof calcularPoliticaMadrugada !== 'function') {
    const fechaSalida = sumarDiasISO(fechaSeleccionada, noches);
    return {
      franja: 'normal',
      modalidad: 'normal',
      esMadrugada: false,
      permiteElegirModalidad: false,
      porcentajeRecargo: 0,
      recargoAdicional: 0,
      totalSugerido: Math.round(Number(tarifaNocheBase || 0) * noches * 100) / 100,
      salidaMediodiaMismoDia: false,
      diasHastaSalida: noches,
      fechaSalida,
      etiquetaSalida: typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fechaSalida) : fechaSalida,
      tituloPolitica: ''
    };
  }
  const horaUI = document.getElementById('grp-hora-entrada')?.value || (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date()));
  return calcularPoliticaMadrugada(horaUI, tarifaNocheBase, noches, fechaSeleccionada, window._grpModalidadMadrugada);
}

function cambiarNochesGrupal(delta) {
  const inp = document.getElementById('grp-noches');
  if (!inp) return;
  const actual = parseInt(inp.value, 10) || 1;
  inp.value = String(Math.max(1, Math.min(60, actual + delta)));
  renderListaPersonasHabitacionesGrupal();
  recalcularTotalesGrupal(true);
}

function cambiarPersonasHabGrupal(habId, campo, delta) {
  const item = _grpSeleccionMapa.get(Number(habId));
  if (!item) return;
  if (campo === 'adultos') {
    const minAd = item.ninos > 0 ? 0 : 1;
    item.adultos = Math.max(minAd, Math.min(15, (item.adultos || 1) + delta));
    item.subtotalManual = null;
  } else if (campo === 'ninos') {
    item.ninos = Math.max(0, Math.min(15, (item.ninos || 0) + delta));
    if (item.ninos === 0 && item.adultos < 1) item.adultos = 1;
    item.subtotalManual = null;
  } else if (campo === 'toallas') {
    item.toallas = Math.max(0, Math.min(12, (item.toallas || 0) + delta));
  }
  renderListaPersonasHabitacionesGrupal();
  recalcularTotalesGrupal(true);
}

function actualizarSubtotalManualHabGrupal(habId, rawVal) {
  const item = _grpSeleccionMapa.get(Number(habId));
  if (!item) return;
  const num = parseFloat(rawVal);
  if (Number.isFinite(num) && num >= 0) {
    item.subtotalManual = Math.round(num * 100) / 100;
  } else {
    item.subtotalManual = null;
  }
  recalcularTotalesGrupal(false);
}

function quitarHabitacionDeGrupoPaso2(habId) {
  _grpSeleccionMapa.delete(Number(habId));
  if (_grpSeleccionMapa.size === 0) {
    volverPaso1RegistroGrupal();
    return;
  }
  renderListaPersonasHabitacionesGrupal();
  recalcularTotalesGrupal(true);
}

function aplicarPersonasMasivoGrupal(modo) {
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  _grpSeleccionMapa.forEach((item, idNum) => {
    const h = habs.find(x => Number(x.id) === idNum);
    if (!h) return;
    if (modo === 'capacidad') {
      item.adultos = Math.max(1, Number(h.capacidad || 1));
      item.ninos = 0;
      item.toallas = Math.min(12, item.adultos);
    } else {
      item.adultos = 1;
      item.ninos = 0;
      item.toallas = 1;
    }
    item.subtotalManual = null;
  });
  renderListaPersonasHabitacionesGrupal();
  recalcularTotalesGrupal(true);
}

function obtenerDetalleCalculadoHabitacionesGrupal() {
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const noches = Math.max(1, Math.min(60, parseInt(document.getElementById('grp-noches')?.value, 10) || 1));
  const esReserva = fechaSeleccionada > FECHA_HOY;
  const filas = [];

  // Ordenar por el orden oficial del catálogo
  habs.forEach(h => {
    const item = _grpSeleccionMapa.get(Number(h.id));
    if (!item) return;
    const totalPers = Math.max(1, Number(item.adultos || 0) + Number(item.ninos || 0));
    const calcTar = typeof calcularTarifaHabitacionOficial === 'function'
      ? calcularTarifaHabitacionOficial(h, totalPers, noches)
      : { tarifaNoche: Number(h.tarifa || 0), totalNoches: Number(h.tarifa || 0) * noches, etiquetaRegla: '' };
    const pol = obtenerPoliticaMadrugadaGrupal(calcTar.tarifaNoche, noches);
    const calculado = Number(pol.totalSugerido || 0);
    item.subtotalCalculado = calculado;
    const subtotalFinal = item.subtotalManual !== null && item.subtotalManual !== undefined
      ? Number(item.subtotalManual)
      : calculado;

    const diasBloq = pol.salidaMediodiaMismoDia ? Math.max(1, noches - 1) : noches;
    const checkConf = (diasBloq > 1 && typeof verificarConflictosRangoHab === 'function')
      ? verificarConflictosRangoHab(h.id, fechaSeleccionada, diasBloq, 1)
      : { disponible: true, conflicto: null };
    const avisoMan = typeof verificarDisponibilidadMananaHab === 'function'
      ? verificarDisponibilidadMananaHab(h.id, fechaSeleccionada)
      : { bloqueada: false };

    filas.push({
      hab: h,
      item,
      noches,
      esReserva,
      totalPers,
      calcTar,
      pol,
      subtotalFinal: Math.round(subtotalFinal * 100) / 100,
      conflictoRango: checkConf.conflicto,
      avisoMan
    });
  });

  return filas;
}

function renderListaPersonasHabitacionesGrupal() {
  const cont = document.getElementById('grp-lista-personas-habs');
  if (!cont) return;
  const filas = obtenerDetalleCalculadoHabitacionesGrupal();
  const esReserva = fechaSeleccionada > FECHA_HOY;

  const conflictos = filas.filter(f => f.conflictoRango);
  const elConf = document.getElementById('grp-alerta-conflictos-p2');
  if (elConf) {
    if (conflictos.length > 0) {
      elConf.innerText = 'Conflicto de reserva en estadía multi-noche: ' + conflictos.map(c => c.conflictoRango.motivo).join(' · ') + '. Quite esas habitaciones o reduzca las noches.';
      elConf.classList.remove('hidden');
    } else {
      elConf.innerText = '';
      elConf.classList.add('hidden');
    }
  }

  cont.innerHTML = filas.map(f => {
    const h = f.hab;
    const it = f.item;
    const excedeCap = f.totalPers > Number(h.capacidad || 1);
    const alertaFila = f.conflictoRango
      ? `<div class="text-[10px] font-bold text-rose-300 mt-1">⚠ ${_escGrpHtml(f.conflictoRango.motivo)}</div>`
      : (f.avisoMan.bloqueada
          ? `<div class="text-[10px] font-semibold text-amber-300 mt-1">⚠ No disponible mañana (${_escGrpHtml(f.avisoMan.huesped)}) — máx. 1 noche</div>`
          : '');

    const toallasHtml = esReserva ? '' : `
      <div class="w-24">
        <span class="block text-[9.5px] uppercase font-bold text-slate-400 mb-0.5 text-center">Toallas</span>
        <div class="flex items-center gap-1 h-[30px]">
          <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'toallas', -1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">−</button>
          <span class="flex-1 text-center font-mono font-bold text-white text-xs">${it.toallas}</span>
          <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'toallas', 1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">+</button>
        </div>
      </div>
    `;

    return `
      <div class="bg-slate-900/75 border ${f.conflictoRango ? 'border-rose-500/80' : 'border-slate-700/80'} rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-[180px] flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-bold text-xs px-2 py-0.5 rounded bg-blue-900/90 text-white border border-blue-500/60">#${_escGrpHtml(h.numero)}</span>
            <strong class="text-white text-xs">${_escGrpHtml(h.tipo)}</strong>
            <span class="text-[10px] text-slate-400 font-mono">${_escGrpHtml(h.pisoCorto)} · Cap ${h.capacidad}p</span>
            ${excedeCap ? '<span class="text-[9.5px] font-bold text-amber-300 bg-amber-950/90 border border-amber-600/70 px-1.5 py-0.2 rounded">Supera cap.</span>' : ''}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">${_escGrpHtml(f.calcTar.etiquetaRegla || '')}${f.pol.porcentajeRecargo > 0 ? ` · +${f.pol.porcentajeRecargo}% madrugada` : ''}</div>
          ${alertaFila}
        </div>

        <div class="flex items-end gap-2.5 flex-wrap">
          <div class="w-24">
            <span class="block text-[9.5px] uppercase font-bold text-slate-400 mb-0.5 text-center">Adultos</span>
            <div class="flex items-center gap-1 h-[30px]">
              <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'adultos', -1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">−</button>
              <span class="flex-1 text-center font-mono font-bold text-white text-xs">${it.adultos}</span>
              <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'adultos', 1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">+</button>
            </div>
          </div>

          <div class="w-24">
            <span class="block text-[9.5px] uppercase font-bold text-slate-400 mb-0.5 text-center">Niños</span>
            <div class="flex items-center gap-1 h-[30px]">
              <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'ninos', -1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">−</button>
              <span class="flex-1 text-center font-mono font-bold text-white text-xs">${it.ninos}</span>
              <button type="button" onclick="cambiarPersonasHabGrupal(${h.id}, 'ninos', 1)" class="w-6 h-[30px] shrink-0 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 font-bold text-white cursor-pointer">+</button>
            </div>
          </div>

          ${toallasHtml}

          <div class="w-24">
            <span class="block text-[9.5px] uppercase font-bold text-emerald-300 mb-0.5 text-right">Subtotal ($)</span>
            <input type="number" step="0.50" min="0" value="${Number.isInteger(f.subtotalFinal) ? f.subtotalFinal : f.subtotalFinal.toFixed(2)}"
              oninput="actualizarSubtotalManualHabGrupal(${h.id}, this.value)"
              class="no-number-spinner w-full h-[30px] bg-slate-950 border border-slate-600 rounded px-2 text-right font-mono font-bold text-emerald-300 text-xs focus:outline-none focus:border-emerald-400">
          </div>

          <button type="button" onclick="quitarHabitacionDeGrupoPaso2(${h.id})" title="Quitar habitación del grupo"
            class="h-[30px] px-2 rounded bg-slate-800 hover:bg-rose-900 text-slate-400 hover:text-rose-200 border border-slate-700 text-xs font-bold transition cursor-pointer">
            ✕
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function recalcularTotalesGrupal(sincronizarPagado = false) {
  const filas = obtenerDetalleCalculadoHabitacionesGrupal();
  const noches = Math.max(1, Math.min(60, parseInt(document.getElementById('grp-noches')?.value, 10) || 1));
  const esReserva = fechaSeleccionada > FECHA_HOY;

  let totalGrupo = 0;
  let totalAdultos = 0;
  let totalNinos = 0;
  filas.forEach(f => {
    totalGrupo = Math.round((totalGrupo + Number(f.subtotalFinal || 0)) * 100) / 100;
    totalAdultos += Number(f.item.adultos || 0);
    totalNinos += Number(f.item.ninos || 0);
  });
  const totalPers = totalAdultos + totalNinos;

  const polRef = filas.length > 0 ? filas[0].pol : obtenerPoliticaMadrugadaGrupal(0, noches);
  const elSal = document.getElementById('grp-fecha-salida-txt');
  if (elSal) {
    elSal.innerText = polRef.esMadrugada ? polRef.etiquetaSalida : (typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(polRef.fechaSalida) : polRef.fechaSalida);
  }

  const bannerMad = document.getElementById('grp-banner-madrugada');
  if (bannerMad) {
    bannerMad.classList.toggle('hidden', !polRef.esMadrugada);
    if (polRef.esMadrugada) {
      const elTit = document.getElementById('grp-madrugada-titulo');
      const elBadge = document.getElementById('grp-madrugada-badge');
      const elOpts = document.getElementById('grp-madrugada-opciones');
      const elPct = document.getElementById('grp-mad-pct-lbl');
      if (elTit) elTit.innerText = polRef.tituloPolitica;
      if (elBadge) elBadge.innerText = polRef.porcentajeRecargo > 0 ? `+${polRef.porcentajeRecargo}% por habitación` : 'Sin recargo';
      if (elOpts) elOpts.classList.toggle('hidden', !polRef.permiteElegirModalidad);
      if (elPct) elPct.innerText = polRef.franja === 'madrugada_04_06' ? '+50% adicional' : '+25% (¼ noche)';
    }
  }

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('grp-resumen-pers-badge', `${filas.length} hab. · ${totalPers} pers.`);
  setT('grp-resumen-financiero-txt', `${filas.length} habitación${filas.length === 1 ? '' : 'es'} · ${totalAdultos}A${totalNinos > 0 ? '+' + totalNinos + 'N' : ''} (${totalPers} pers.) · ${noches} ${noches === 1 ? 'noche' : 'noches'}`);

  const inpTotal = document.getElementById('grp-total-general');
  if (inpTotal) inpTotal.value = '$' + totalGrupo.toFixed(2);

  const inpPag = document.getElementById('grp-pagado-general');
  if (inpPag && (sincronizarPagado || window._grpAutoSyncPagado)) {
    const sugerido = esReserva ? Math.round(totalGrupo * 0.5 * 100) / 100 : totalGrupo;
    inpPag.value = Number.isInteger(sugerido) ? String(sugerido) : sugerido.toFixed(2);
  }

  const btnConf = document.getElementById('btn-grp-confirmar');
  if (btnConf) {
    btnConf.innerText = esReserva
      ? `GUARDAR RESERVA (${filas.length} HAB.)`
      : `REGISTRAR ${filas.length} HABITACIONES`;
  }

  calcularDebitoGrupal(totalGrupo);
  return { totalGrupo, totalAdultos, totalNinos, totalPers, filas };
}

function calcularDebitoGrupal(totalOverride = null) {
  let total = totalOverride;
  if (total === null || total === undefined) {
    const rawT = String(document.getElementById('grp-total-general')?.value || '0').replace(/[^0-9.]/g, '');
    total = parseFloat(rawT) || 0;
  }
  const pag = Math.max(0, parseFloat(document.getElementById('grp-pagado-general')?.value) || 0);
  const deb = Math.max(0, Math.round((total - pag) * 100) / 100);
  const elDeb = document.getElementById('grp-debito-general');
  if (elDeb) elDeb.value = '$' + deb.toFixed(2);
  return deb;
}

async function procesarBusquedaCedulaGrupal(cedulaRaw) {
  const cedula = String(cedulaRaw || '').trim();
  const badge = document.getElementById('grp-cedula-badge');
  const alertaLN = document.getElementById('grp-alerta-lista-negra');
  if (alertaLN) alertaLN.classList.add('hidden');
  if (badge) badge.classList.add('hidden');

  if (cedula !== _grpUltimaCedula) {
    _grpUltimaCedula = '';
    ['grp-nombre', 'grp-telefono', 'grp-procedencia'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const elGrpProcReset = document.getElementById('grp-procedencia');
    if (elGrpProcReset) elGrpProcReset.title = '';
  }
  if (cedula.length < 10) return;
  _grpUltimaCedula = cedula;

  const c = typeof buscarClienteMasRecienteEnBD === 'function'
    ? buscarClienteMasRecienteEnBD(cedula)
    : ((typeof baseHistoricaHuespedes !== 'undefined' && Array.isArray(baseHistoricaHuespedes))
        ? baseHistoricaHuespedes.find(x => String(x.cedula || '').trim() === cedula)
        : null);

  if (c) {
    if (c.esListaNegra && alertaLN) {
      const elMot = document.getElementById('grp-lista-negra-motivo');
      if (elMot) elMot.innerText = c.motivoListaNegra || 'Huésped reportado en lista negra.';
      alertaLN.classList.remove('hidden');
    }
    if (badge) {
      badge.innerText = c.esListaNegra ? 'RESTRINGIDO' : 'EN BD HOTEL';
      badge.className = c.esListaNegra
        ? 'absolute right-2 top-7 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-red-700 text-white'
        : 'absolute right-2 top-7 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700';
      badge.classList.remove('hidden');
    }
    const procRecienteGrp = typeof obtenerProcedenciaMasRecienteHuesped === 'function'
      ? obtenerProcedenciaMasRecienteHuesped(c)
      : (c.procedencia || c.direccion || '');
    if (document.getElementById('grp-nombre')) document.getElementById('grp-nombre').value = c.nombre || '';
    if (document.getElementById('grp-telefono')) document.getElementById('grp-telefono').value = c.telefono || c.telFactura || '';
    const elGrpProc = document.getElementById('grp-procedencia');
    if (elGrpProc) {
      elGrpProc.value = procRecienteGrp;
      elGrpProc.title = '';
    }
    return;
  }

  if (typeof consultarPersonaD2FacAPI === 'function') {
    if (badge) {
      badge.innerText = 'BUSCANDO...';
      badge.className = 'absolute right-2 top-7 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-blue-950 text-sky-300 border border-blue-700';
      badge.classList.remove('hidden');
    }
    try {
      const resApi = await consultarPersonaD2FacAPI(cedula);
      if (_grpUltimaCedula !== cedula) return;
      if (resApi && resApi.nombres) {
        if (document.getElementById('grp-nombre')) document.getElementById('grp-nombre').value = resApi.nombres;
        if (document.getElementById('grp-telefono') && resApi.telefono) document.getElementById('grp-telefono').value = resApi.telefono;
        if (document.getElementById('grp-procedencia') && (resApi.procedencia || resApi.direccion) && !document.getElementById('grp-procedencia').value) {
          document.getElementById('grp-procedencia').value = resApi.procedencia || resApi.direccion;
        }
        if (badge) {
          badge.innerText = 'ENCONTRADO';
          badge.className = 'absolute right-2 top-7 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700';
        }
      } else if (badge) {
        badge.classList.add('hidden');
      }
    } catch (e) {
      if (badge) badge.classList.add('hidden');
    }
  }
}

/**
 * Distribuye exactamente (centavo a centavo) el pago grupal entre las habitaciones
 * seleccionadas de forma proporcional a cada subtotal.
 */
function distribuirPagoGrupalExacto(filas, pagadoGrupo) {
  const totalGrupo = Math.round(filas.reduce((s, f) => s + Math.max(0, Number(f.subtotalFinal || 0)), 0) * 100) / 100;
  const pagadoTotal = Math.max(0, Math.round(Number(pagadoGrupo || 0) * 100) / 100);
  const resultado = [];

  if (filas.length === 0) return resultado;

  let restantePago = pagadoTotal;
  filas.forEach((f, idx) => {
    const sub = Math.max(0, Math.round(Number(f.subtotalFinal || 0) * 100) / 100);
    let pagHab = 0;
    if (pagadoTotal >= totalGrupo) {
      pagHab = idx === filas.length - 1
        ? Math.max(0, Math.round(restantePago * 100) / 100)
        : sub;
    } else if (totalGrupo > 0) {
      if (idx === filas.length - 1) {
        pagHab = Math.max(0, Math.round(restantePago * 100) / 100);
      } else {
        pagHab = Math.min(sub, Math.round((pagadoTotal * (sub / totalGrupo)) * 100) / 100);
      }
    }
    restantePago = Math.max(0, Math.round((restantePago - pagHab) * 100) / 100);
    const debHab = Math.max(0, Math.round((sub - pagHab) * 100) / 100);
    resultado.push({ pagado: pagHab, debito: debHab });
  });

  return resultado;
}

function guardarRegistroGrupal() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Autenticación Requerida',
      mensaje: 'Debe ingresar con su PIN antes de registrar habitaciones.',
      tipo: 'alerta'
    });
    return null;
  }

  const filas = obtenerDetalleCalculadoHabitacionesGrupal();
  if (filas.length === 0) {
    UIModal.aviso({
      titulo: 'Sin Habitaciones Seleccionadas',
      mensaje: 'Seleccione al menos una habitación disponible para registrar.',
      tipo: 'alerta'
    });
    return null;
  }

  // 1. Validar Organizador / Titular
  const nomRaw = document.getElementById('grp-nombre')?.value || '';
  const ciRaw = document.getElementById('grp-cedula')?.value || '';
  const valNom = ValidadorHotelNorte.sanitizarTexto(nomRaw, 3, 100);
  if (!valNom.valido) {
    UIModal.aviso({
      titulo: 'Nombre del Organizador Requerido',
      mensaje: 'Ingrese el nombre completo del organizador o titular del grupo (mínimo 3 caracteres).',
      tipo: 'alerta'
    });
    return null;
  }
  const valDoc = ValidadorHotelNorte.validarIdentificacionHuesped(ciRaw);
  if (!valDoc.valido) {
    UIModal.aviso({
      titulo: 'Identificación No Válida',
      mensaje: valDoc.mensaje,
      tipo: 'alerta'
    });
    return null;
  }

  // 2. Validar disponibilidad de TODAS las habitaciones en TODAS las noches (bloquea ocupadas, reservadas y sucias)
  const esReserva = fechaSeleccionada > FECHA_HOY;
  for (const f of filas) {
    if (!esHabitacionDisponibleGrupal(f.hab, fechaSeleccionada)) {
      const esSuc = f.hab.estado === 'sucia' || (fechaSeleccionada === FECHA_HOY && f.hab.pendienteLimpieza === true);
      UIModal.aviso({
        titulo: esSuc ? 'Habitación Pendiente de Limpieza' : 'Habitación Ya Ocupada',
        mensaje: esSuc
          ? `La Habitación #${f.hab.numero} está sucia / pendiente de limpieza. Márquela como limpiada en «Registrar Actividad» antes de hospedar.`
          : `La Habitación #${f.hab.numero} ya no está disponible.`,
        tipo: 'alerta'
      });
      return null;
    }
    if (f.conflictoRango) {
      UIModal.aviso({
        titulo: 'Colisión de Disponibilidad Multi-Día',
        mensaje: `${f.conflictoRango.motivo}. Quite esa habitación del grupo o reduzca el número de noches.`,
        tipo: 'alerta'
      });
      return null;
    }
  }

  // 3. Validar montos monetarios
  const totalGrupo = Math.round(filas.reduce((s, f) => s + Number(f.subtotalFinal || 0), 0) * 100) / 100;
  if (totalGrupo <= 0) {
    UIModal.aviso({
      titulo: 'Total Inválido',
      mensaje: 'El total de las habitaciones seleccionadas debe ser mayor a $0.00.',
      tipo: 'alerta'
    });
    return null;
  }
  const valPagado = ValidadorHotelNorte.sanitizarMonto(document.getElementById('grp-pagado-general')?.value, 0, 50000);
  if (!valPagado.valido) {
    UIModal.aviso({
      titulo: 'Monto Pagado Inválido',
      mensaje: `El monto pagado no es válido: ${valPagado.error}`,
      tipo: 'alerta'
    });
    return null;
  }

  const pagadoGrupo = valPagado.valor;
  const debitoGrupo = Math.max(0, Math.round((totalGrupo - pagadoGrupo) * 100) / 100);
  const distribucion = distribuirPagoGrupalExacto(filas, pagadoGrupo);

  const nom = valNom.texto;
  const ci = String(ciRaw).trim();
  const proc = (document.getElementById('grp-procedencia')?.value || '').trim();
  const tel = (document.getElementById('grp-telefono')?.value || '').trim();
  const obsTexto = (document.getElementById('grp-obs')?.value || '').trim();
  const metodo = document.getElementById('grp-metodo-pago')?.value || 'Efectivo';
  // Al registrar no se pregunta aseo; se marca "No desea aseo" en Detalle solo en estadías de >1 día
  const noAseo = false;
  const noches = Math.max(1, Math.min(60, parseInt(document.getElementById('grp-noches')?.value, 10) || 1));

  const ahora = new Date();
  const horaSistema = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(ahora);
  const operadorActivo = typeof obtenerOperadorActivoNombre === 'function' ? obtenerOperadorActivoNombre() : (sesionActiva.empleado.nombre || 'Recepción');
  const grupoId = 'GRP-' + Date.now().toString(36);
  const numsGrupo = filas.map(f => '#' + f.hab.numero);

  let totalAdultos = 0;
  let totalNinos = 0;
  const registradas = [];

  filas.forEach((f, idx) => {
    const habTarget = f.hab;
    const it = f.item;
    const distPago = distribucion[idx];
    const adultos = Math.max(it.ninos > 0 ? 0 : 1, Number(it.adultos || 1));
    const ninos = Math.max(0, Number(it.ninos || 0));
    totalAdultos += adultos;
    totalNinos += ninos;
    const detallePersonas = typeof formatearDetallePersonas === 'function'
      ? formatearDetallePersonas(adultos, ninos)
      : `${adultos} adultos${ninos > 0 ? ' y ' + ninos + ' niños' : ''}`;

    habTarget.estado = esReserva ? 'reservada' : 'ocupada';
    if (!esReserva) {
      habTarget.pendienteLimpieza = false;
      habTarget.limpiezaCompletadaHoy = false;
      habTarget.aseoRealizadoHoy = false;
    }
    habTarget.venceHoy = Boolean(f.pol.salidaMediodiaMismoDia && noches === 1);
    habTarget.esMomento = false;
    habTarget.horaRetiroPrevista = '';
    habTarget.noches = noches;
    habTarget.fechaIngreso = fechaSeleccionada;
    habTarget.fechaSalida = f.pol.fechaSalida;
    habTarget.politicaMadrugada = f.pol.franja;
    habTarget.porcentajeRecargoMadrugada = Number(f.pol.porcentajeRecargo || 0);
    habTarget.recargoMadrugada = Number(f.pol.recargoAdicional || 0);
    habTarget.salidaMediodiaMismoDia = Boolean(f.pol.salidaMediodiaMismoDia);
    habTarget.adultos = adultos;
    habTarget.ninos = ninos;
    habTarget.numHuespedes = adultos + ninos;
    habTarget.detallePersonas = detallePersonas;
    habTarget.totalEstadia = f.subtotalFinal;
    const baseSinMad = Math.max(0, f.subtotalFinal - Number(f.pol.recargoAdicional || 0));
    habTarget.tarifaCobrada = noches > 0 ? Math.round((baseSinMad / noches) * 100) / 100 : Number(habTarget.tarifa || 0);
    habTarget.noAseo = noAseo;
    habTarget.vieneConCarro = false;
    habTarget.placa = '';
    habTarget.observacionesHuesped = obsTexto ? `[Grupo ${numsGrupo.length} hab.] ${obsTexto}` : `Registro grupal (${numsGrupo.length} hab.: ${numsGrupo.join(', ')})`;
    habTarget.huesped = {
      nombre: nom,
      cedula: ci,
      procedencia: proc,
      telefono: tel,
      obs: habTarget.observacionesHuesped,
      placa: ''
    };
    habTarget.controles = esReserva ? 0 : 1;
    habTarget.toallas = esReserva ? 0 : Math.max(0, Number(it.toallas ?? 1));
    habTarget.toallasPorDia = esReserva ? {} : { [fechaSeleccionada]: habTarget.toallas };
    habTarget.cargosLavanderia = habTarget.cargosLavanderia || [];
    habTarget.pagado = distPago.pagado;
    habTarget.debito = distPago.debito;
    habTarget.metodoPago = metodo;
    habTarget.modoFactura = 'ninguna';
    habTarget.datosFactura = null;
    habTarget.facturaEmitida = null;

    habTarget.esRegistroGrupal = true;
    habTarget.grupoId = grupoId;
    habTarget.grupoTotalHabitaciones = filas.length;
    habTarget.grupoHabitaciones = [...numsGrupo];

    habTarget.registradoPor = operadorActivo;
    habTarget.modificadoPor = null;
    habTarget.horaModificacion = null;
    habTarget.fechaModificacion = null;
    habTarget.turnoRegistro = sesionActiva.turno || 'Sin horario';
    habTarget.horaRegistro = horaSistema;
    habTarget.horaEntrada = horaSistema;
    habTarget.horaPago = horaSistema;
    habTarget.horaSalida = null;
    habTarget.controlesSalida = null;
    habTarget.toallasSalida = null;
    habTarget.historialCambios = [{
      tipo: esReserva ? 'RESERVA GRUPAL' : 'CHECK-IN GRUPAL',
      detalle: `${nom} (Organizador) · ${detallePersonas} · $${distPago.pagado.toFixed(2)}`,
      empleado: operadorActivo,
      fecha: typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY,
      hora: horaSistema
    }];

    if (typeof sincronizarEstanciaMultiDia === 'function') {
      sincronizarEstanciaMultiDia(habTarget, fechaSeleccionada, noches);
    }
    registradas.push(habTarget);
  });

  // 4. Registrar/actualizar al Organizador en Base de Datos Hotel Norte (una sola visita grupal)
  if (typeof guardarOActualizarClienteEnBD === 'function') {
    guardarOActualizarClienteEnBD({
      cedula: ci,
      nombre: nom,
      procedencia: proc,
      telefono: tel,
      modoFactura: 'ninguna',
      vieneConCarro: false,
      placa: '',
      noAseo,
      esMomento: false,
      observaciones: obsTexto || `Organizador grupo (${numsGrupo.join(', ')})`,
      fechaIngreso: fechaSeleccionada,
      fechaSalida: filas[0].pol.fechaSalida,
      horaEntrada: horaSistema,
      horaPago: horaSistema,
      habitacionNumero: filas.map(f => f.hab.numero).join(',').slice(0, 20),
      tipoHabitacion: `Grupal (${filas.length} hab.)`,
      noches,
      adultos: totalAdultos,
      ninos: totalNinos,
      tarifa: totalGrupo,
      pagado: pagadoGrupo,
      debito: debitoGrupo,
      metodoPago: metodo,
      controlesEntrada: esReserva ? 0 : filas.length,
      toallasEntrada: esReserva ? 0 : filas.reduce((s, f) => s + Number(f.item.toallas || 0), 0),
      operador: operadorActivo,
      esReserva
    });
  }

  // 5. Registrar cobro y débito en Caja Hospedaje / Sesión
  if (pagadoGrupo > 0 && typeof registrarIngresoHospedaje === 'function') {
    registrarIngresoHospedaje(pagadoGrupo, metodo);
  }
  sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + debitoGrupo) * 100) / 100;

  const tipoAcc = esReserva ? 'RESERVA GRUPAL' : 'CHECK-IN GRUPAL';
  const descAcc = `${filas.length} habs (${numsGrupo.join(', ')}) - Organizador: ${nom} [${totalAdultos + totalNinos} pers.] · $${pagadoGrupo.toFixed(2)} ${metodo}${debitoGrupo > 0 ? ' · Debe $' + debitoGrupo.toFixed(2) : ''}`;
  if (typeof registrarAccion === 'function') {
    registrarAccion(tipoAcc, descAcc, filas[0].hab.numero, { grupoId, totalHabitaciones: filas.length });
  }

  guardarStorage('registros_diarios', registrosDiarios, true);
  guardarStorage('sesion_activa', sesionActiva, true);

  cerrarModalRegistroGrupal();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader(fechaSeleccionada);
  if (typeof renderAdminResumenDiario === 'function' && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    renderAdminResumenDiario();
  }

  UIModal.aviso({
    titulo: esReserva ? 'Reserva Grupal Registrada' : 'Registro Grupal Completado',
    subtitulo: `${filas.length} habitaciones · ${totalAdultos + totalNinos} huéspedes`,
    mensaje: `Se registraron ${filas.length} habitaciones a nombre de ${nom}.`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Organizador', valor: nom },
      { etiqueta: 'Habitaciones', valor: numsGrupo.join(', ') },
      { etiqueta: 'Total Huéspedes', valor: `${totalAdultos + totalNinos} (${totalAdultos}A${totalNinos > 0 ? ' + ' + totalNinos + 'N' : ''})` },
      { etiqueta: 'Total Estadía', valor: '$' + totalGrupo.toFixed(2) },
      { etiqueta: 'Pagado (' + metodo + ')', valor: '$' + pagadoGrupo.toFixed(2) },
      { etiqueta: 'Saldo Pendiente', valor: '$' + debitoGrupo.toFixed(2) }
    ]
  });

  return {
    grupoId,
    habitaciones: registradas,
    totalGrupo,
    pagadoGrupo,
    debitoGrupo,
    totalHuespedes: totalAdultos + totalNinos
  };
}
