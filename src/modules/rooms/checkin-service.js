/* ==========================================================================
   HOTEL NORTE — SERVICIO DE REGISTRO E INGRESO (CHECK-IN)
   Archivo: src/modules/rooms/checkin-service.js
   ========================================================================== */

window._ultimaCedulaCheckin = '';
window._cinDetalleManual = false;
window._cinAutoSyncPagado = true;
window._cinModalidadMadrugada = 'dia_siguiente';

function seleccionarModalidadMadrugadaCin(modalidad) {
  window._cinModalidadMadrugada = modalidad === 'hoy_mediodia' ? 'hoy_mediodia' : 'dia_siguiente';
  const rMan = document.getElementById('cin-madrugada-opt-manana');
  const rHoy = document.getElementById('cin-madrugada-opt-hoy');
  if (rMan) rMan.checked = window._cinModalidadMadrugada === 'dia_siguiente';
  if (rHoy) rHoy.checked = window._cinModalidadMadrugada === 'hoy_mediodia';
  recalcularEstadiaCin(true);
}

function obtenerTotalPersonasCin() {
  const ninos = Math.max(0, Math.min(15, parseInt(document.getElementById('cin-ninos')?.value, 10) || 0));
  const rawAd = parseInt(document.getElementById('cin-adultos')?.value, 10);
  const adultos = Math.max(ninos > 0 ? 0 : 1, Math.min(15, Number.isNaN(rawAd) ? 1 : rawAd));
  return Math.max(1, adultos + ninos);
}

function obtenerTarifaOficialActualCin(nochesOverride = null) {
  const noches = nochesOverride !== null
    ? Math.max(1, Math.min(60, parseInt(nochesOverride, 10) || 1))
    : Math.max(1, Math.min(60, parseInt(document.getElementById('cin-noches')?.value, 10) || 1));
  const totalPers = obtenerTotalPersonasCin();
  if (typeof calcularTarifaHabitacionOficial === 'function' && habitacionSeleccionada) {
    return calcularTarifaHabitacionOficial(habitacionSeleccionada, totalPers, noches);
  }
  const base = habitacionSeleccionada ? Number(habitacionSeleccionada.tarifa || 0) : 0;
  return {
    tarifaNoche: base,
    totalNoches: Math.round(base * noches * 100) / 100,
    precioBaseNoche: base,
    etiquetaRegla: `$${base.toFixed(2)}/noche`,
    modoTemporada: 'normal',
    esAjusteTemporada: false
  };
}

function obtenerPoliticaMadrugadaActualCin(horaOverride = null) {
  const esReserva = typeof fechaSeleccionada !== 'undefined' && typeof FECHA_HOY !== 'undefined' && fechaSeleccionada > FECHA_HOY;
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  const noches = esMom ? 1 : Math.max(1, Math.min(60, parseInt(document.getElementById('cin-noches')?.value, 10) || 1));
  const tarifaCalc = obtenerTarifaOficialActualCin(noches);
  const tarifaBase = Number(tarifaCalc.tarifaNoche || 0);

  if (esReserva || esMom || typeof calcularPoliticaMadrugada !== 'function') {
    const fechaSal = esMom ? fechaSeleccionada : sumarDiasISO(fechaSeleccionada, noches);
    return {
      franja: 'normal',
      modalidad: 'normal',
      esMadrugada: false,
      permiteElegirModalidad: false,
      porcentajeRecargo: 0,
      recargoAdicional: 0,
      totalSugerido: Math.round(tarifaBase * noches * 100) / 100,
      salidaMediodiaMismoDia: false,
      diasHastaSalida: esMom ? 0 : noches,
      fechaSalida: fechaSal,
      etiquetaSalida: typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fechaSal) : fechaSal,
      tituloPolitica: '',
      descripcionPolitica: ''
    };
  }

  const horaUI = horaOverride || document.getElementById('cin-hora-entrada')?.value || (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date()));
  return calcularPoliticaMadrugada(horaUI, tarifaBase, noches, fechaSeleccionada, window._cinModalidadMadrugada);
}

function toggleCampoPlacaCin(vieneConCarro) {
  const wrap = document.getElementById('cin-placa-wrap');
  const inp = document.getElementById('cin-placa');
  if (wrap) wrap.classList.toggle('hidden', !vieneConCarro);
  if (!vieneConCarro && inp) inp.value = '';
  if (vieneConCarro && inp) setTimeout(() => inp.focus(), 60);
}

function cambiarNochesCin(delta) {
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  if (esMom) return;
  const inp = document.getElementById('cin-noches');
  if (!inp) return;
  const actual = parseInt(inp.value, 10) || 1;
  const nuevo = Math.max(1, Math.min(60, actual + delta));
  inp.value = String(nuevo);
  recalcularEstadiaCin(true);
}

function cambiarAdultosCin(delta) {
  const inpAd = document.getElementById('cin-adultos');
  const inpNi = document.getElementById('cin-ninos');
  if (!inpAd) return;
  const ninos = Math.max(0, Math.min(15, parseInt(inpNi?.value, 10) || 0));
  const raw = parseInt(inpAd.value, 10);
  const actual = Number.isNaN(raw) ? 1 : raw;
  const minAd = ninos > 0 ? 0 : 1;
  const nuevo = Math.max(minAd, Math.min(15, actual + delta));
  inpAd.value = String(nuevo);
  recalcularPersonasCin();
}

function cambiarNinosCin(delta) {
  const inpAd = document.getElementById('cin-adultos');
  const inpNi = document.getElementById('cin-ninos');
  if (!inpNi) return;
  const actual = parseInt(inpNi.value, 10) || 0;
  const nuevo = Math.max(0, Math.min(15, actual + delta));
  inpNi.value = String(nuevo);
  if (nuevo === 0 && inpAd && (parseInt(inpAd.value, 10) || 0) < 1) {
    inpAd.value = '1';
  }
  recalcularPersonasCin();
}

function toggleSinTelefonoCin(sinTel) {
  const inp = document.getElementById('cin-telefono');
  if (!inp) return;
  if (sinTel) {
    inp.value = '';
    inp.disabled = true;
    inp.placeholder = 'Sin teléfono';
  } else {
    inp.disabled = false;
    inp.placeholder = 'Opcional';
  }
}

function cambiarToallasCin(delta) {
  const inp = document.getElementById('cin-toallas');
  if (!inp) return;
  const raw = parseInt(inp.value, 10);
  const actual = Number.isNaN(raw) ? 0 : raw;
  const nuevo = Math.max(0, Math.min(12, actual + delta));
  inp.value = String(nuevo);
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
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  if (!esMom) {
    recalcularEstadiaCin(true);
  } else {
    actualizarResumenEstadiaCin();
  }
}

function actualizarDetalleFacturaDefaultCin() {
  const inpDet = document.getElementById('cin-factura-detalle');
  if (!inpDet || window._cinDetalleManual) return;
  const noches = Math.max(1, parseInt(document.getElementById('cin-noches')?.value, 10) || 1);
  const habNum = habitacionSeleccionada?.numero || '--';
  const pol = obtenerPoliticaMadrugadaActualCin();
  const sufMad = pol.porcentajeRecargo > 0
    ? ` (+${pol.porcentajeRecargo}% ingreso anticipado)`
    : '';
  inpDet.value = `Servicio de hospedaje por ${noches} ${noches === 1 ? 'noche' : 'noches'}${sufMad} - Hab #${habNum}`;
}

function formatearDetallePersonas(adultos = 1, ninos = 0) {
  const _rawAdFmt = parseInt(adultos, 10);
  const ad = Math.max((parseInt(ninos, 10) || 0) > 0 ? 0 : 1, Number.isNaN(_rawAdFmt) ? 1 : _rawAdFmt);
  const ni = Math.max(0, parseInt(ninos, 10) || 0);
  const txtAd = `${ad} ${ad === 1 ? 'adulto' : 'adultos'}`;
  if (ad === 0 && ni > 0) return `${ni} ${ni === 1 ? 'niño' : 'niños'}`;
  return ni > 0 ? `${txtAd} y ${ni} ${ni === 1 ? 'niño' : 'niños'}` : txtAd;
}

function seleccionarAseoCin(deseaAseo) {
  const chk = document.getElementById('cin-no-aseo');
  if (chk) chk.checked = !deseaAseo;
  const rSi = document.getElementById('cin-aseo-si');
  const rNo = document.getElementById('cin-aseo-no');
  if (rSi) rSi.checked = Boolean(deseaAseo);
  if (rNo) rNo.checked = !deseaAseo;
  actualizarEstadoCheckAseoCin();
}

function actualizarEstadoCheckAseoCin() {
  const chk = document.getElementById('cin-no-aseo');
  const noAseo = Boolean(chk && chk.checked);
  const rSi = document.getElementById('cin-aseo-si');
  const rNo = document.getElementById('cin-aseo-no');
  if (rSi) rSi.checked = !noAseo;
  if (rNo) rNo.checked = noAseo;
  const badge = document.getElementById('cin-aseo-estado-badge');
  if (!badge) return;
  if (noAseo) {
    badge.innerText = 'NO ASEO (No limpiar)';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-rose-100 text-rose-800 border border-rose-300';
  } else {
    badge.innerText = '✓ Sí Aseo';
    badge.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300';
  }
}

function parseHoraAMinutosCin(horaStr) {
  const m = String(horaStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function formatearMinutosAHoraCin(totalMin) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMin)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function calcularHoraRetiroSugeridaCin(horasSumar = 2, horaBaseStr = null) {
  const ahoraStr = horaBaseStr || (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date()));
  const minActual = parseHoraAMinutosCin(ahoraStr);
  if (minActual === null) return '23:59';
  const target = Math.min(23 * 60 + 59, minActual + Math.max(1, Number(horasSumar || 2)) * 60);
  return formatearMinutosAHoraCin(target);
}

/**
 * Valida la hora de retirada de un hospedaje por momento:
 * - Debe tener formato HH:MM válido
 * - Debe ser estrictamente posterior a la hora actual del sistema (y a la hora de ingreso)
 * - Dentro del mismo día (hasta 23:59)
 */
function validarHoraRetiroMomento(horaRetiroStr, horaReferenciaOpcional = null) {
  const hClean = String(horaRetiroStr || '').trim();
  if (!hClean) {
    return { valido: false, mensaje: 'Debe ingresar la hora de retirada para la estadía por momento.' };
  }
  const minRet = parseHoraAMinutosCin(hClean);
  if (minRet === null) {
    return { valido: false, mensaje: 'La hora de retirada ingresada no tiene un formato válido (HH:MM).' };
  }

  const horaAhoraStr = horaReferenciaOpcional || (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date()));
  const minAhora = parseHoraAMinutosCin(horaAhoraStr);
  const horaIngresoUI = horaReferenciaOpcional ? null : document.getElementById('cin-hora-entrada')?.value;
  const minIngreso = parseHoraAMinutosCin(horaIngresoUI);

  let minRef = minAhora;
  let refStr = horaAhoraStr;
  if (minIngreso !== null && (minRef === null || minIngreso > minRef)) {
    minRef = minIngreso;
    refStr = horaIngresoUI;
  }

  if (minRef !== null && minRet <= minRef) {
    return {
      valido: false,
      mensaje: `La hora de retirada (${hClean}) no puede ser igual ni anterior a la hora actual (${refStr}). Ingrese una hora posterior dentro del día de hoy.`
    };
  }
  return { valido: true, hora: formatearMinutosAHoraCin(minRet) };
}

function aplicarTarifaMomentoUI(horasDirectas = null) {
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  if (!esMom) return null;
  const horaEnt = document.getElementById('cin-hora-entrada')?.value || (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date()));
  const horaRet = (document.getElementById('cin-hora-retiro')?.value || '').trim();
  const calc = typeof calcularTarifaMomento === 'function'
    ? calcularTarifaMomento(horaEnt, horaRet, horasDirectas)
    : { monto: horasDirectas === 1 ? 12 : 15, horas: horasDirectas || 2, etiqueta: horasDirectas === 1 ? '1 hora ($12.00)' : '2 a 3 horas ($15.00)' };

  const inpTotal = document.getElementById('cin-total');
  const inpPag = document.getElementById('cin-pagado');
  if (inpTotal) inpTotal.value = Number.isInteger(calc.monto) ? String(calc.monto) : calc.monto.toFixed(2);
  if (inpPag && window._cinAutoSyncPagado) {
    inpPag.value = Number.isInteger(calc.monto) ? String(calc.monto) : calc.monto.toFixed(2);
  }
  calcularDebitoCin();
  return calc;
}

function validarHoraRetiroMomentoUI(horasDirectas = null) {
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  const errEl = document.getElementById('cin-hora-retiro-error');
  const inp = document.getElementById('cin-hora-retiro');
  if (!esMom) {
    if (errEl) { errEl.classList.add('hidden'); errEl.innerText = ''; }
    return { valido: true };
  }
  const res = validarHoraRetiroMomento(inp?.value || '');
  if (errEl) {
    if (res.valido) {
      errEl.classList.add('hidden');
      errEl.innerText = '';
    } else {
      errEl.innerText = res.mensaje;
      errEl.classList.remove('hidden');
    }
  }
  const elSalida = document.getElementById('cin-fecha-salida-txt');
  if (elSalida && res.valido) {
    elSalida.innerText = `Hoy · ${res.hora}`;
  }
  if (res.valido) {
    aplicarTarifaMomentoUI(horasDirectas);
  }
  actualizarResumenEstadiaCin();
  return res;
}

function sumarHorasMomentoCin(horas) {
  const inp = document.getElementById('cin-hora-retiro');
  if (!inp) return;
  const ahoraStr = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const entStr = document.getElementById('cin-hora-entrada')?.value || '';
  const mA = parseHoraAMinutosCin(ahoraStr);
  const mE = parseHoraAMinutosCin(entStr);
  const baseStr = (mE !== null && (mA === null || mE > mA)) ? entStr : ahoraStr;
  const sugerida = calcularHoraRetiroSugeridaCin(horas, baseStr);
  inp.value = sugerida;
  validarHoraRetiroMomentoUI(horas);
}

function toggleModoMomentoCin(esMomento) {
  const activo = Boolean(esMomento);
  const chk = document.getElementById('cin-es-momento');
  const rSi = document.getElementById('cin-momento-si');
  const rNo = document.getElementById('cin-momento-no');
  const wrapHora = document.getElementById('cin-momento-hora-wrap');
  const inpHora = document.getElementById('cin-hora-retiro');
  const inpNoches = document.getElementById('cin-noches');
  const errEl = document.getElementById('cin-hora-retiro-error');

  if (chk) chk.checked = activo;
  if (rSi) rSi.checked = activo;
  if (rNo) rNo.checked = !activo;
  if (wrapHora) wrapHora.classList.toggle('hidden', !activo);

  if (activo) {
    if (inpNoches) {
      inpNoches.value = '1';
      inpNoches.readOnly = true;
    }
    const ahoraStr = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
    if (inpHora) {
      inpHora.min = ahoraStr;
      if (!inpHora.value || !validarHoraRetiroMomento(inpHora.value, ahoraStr).valido) {
        inpHora.value = calcularHoraRetiroSugeridaCin(2, ahoraStr);
      }
    }
    validarHoraRetiroMomentoUI();
  } else {
    if (inpNoches) inpNoches.readOnly = false;
    if (inpHora) inpHora.value = '';
    if (errEl) { errEl.classList.add('hidden'); errEl.innerText = ''; }
    recalcularEstadiaCin(true);
  }
  actualizarResumenEstadiaCin();
}

function actualizarResumenEstadiaCin() {
  const ninos = Math.max(0, parseInt(document.getElementById('cin-ninos')?.value, 10) || 0);
  const _rawAdRes = parseInt(document.getElementById('cin-adultos')?.value, 10);
  const adultos = Math.max(ninos > 0 ? 0 : 1, Number.isNaN(_rawAdRes) ? 1 : _rawAdRes);
  const noches = Math.max(1, parseInt(document.getElementById('cin-noches')?.value, 10) || 1);
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  const horaRet = (document.getElementById('cin-hora-retiro')?.value || '').trim();
  const pTxt = formatearDetallePersonas(adultos, ninos);
  const badgeEl = document.getElementById('cin-personas-detalle-badge');
  if (badgeEl) {
    badgeEl.innerText = `${pTxt} (${adultos + ninos} total)`;
  }

  const tarifaCalc = obtenerTarifaOficialActualCin(noches);
  const badgeTemp = document.getElementById('cin-badge-temporada');
  if (badgeTemp) {
    const mostrarTemp = !esMom && tarifaCalc.modoTemporada && tarifaCalc.modoTemporada !== 'normal';
    badgeTemp.classList.toggle('hidden', !mostrarTemp);
    if (mostrarTemp) {
      badgeTemp.innerText = tarifaCalc.modoTemporada === 'fin_semana'
        ? 'Tarifa Fin de Semana'
        : `Tarifa ${obtenerConfigTemporadaTarifas?.()?.etiquetaFeriado || 'Feriado'}`;
    }
  }

  const resEl = document.getElementById('cin-resumen-calculo');
  if (resEl) {
    if (esMom) {
      const horaEnt = document.getElementById('cin-hora-entrada')?.value || '';
      const momCalc = typeof calcularTarifaMomento === 'function' ? calcularTarifaMomento(horaEnt, horaRet) : null;
      const momTxt = momCalc ? momCalc.etiqueta : '1h $12 · 2–3h $15';
      resEl.innerText = `${pTxt} · Momento (${momTxt}${horaRet ? ' · hasta ' + horaRet : ''})`;
    } else {
      const pol = obtenerPoliticaMadrugadaActualCin();
      const nTxt = `${noches} ${noches === 1 ? 'noche' : 'noches'}`;
      if (pol.porcentajeRecargo > 0) {
        const etqRec = pol.porcentajeRecargo === 50 ? '+50% madrugada' : '+25% ingreso anticipado';
        resEl.innerText = `${pTxt} · ${nTxt} · ${tarifaCalc.etiquetaRegla} ${etqRec} (+$${pol.recargoAdicional.toFixed(2)})`;
      } else if (pol.salidaMediodiaMismoDia) {
        resEl.innerText = `${pTxt} · ${nTxt} · Madrugada (Salida Hoy 12:00 PM) · ${tarifaCalc.etiquetaRegla}`;
      } else {
        resEl.innerText = `${pTxt} · ${nTxt} · ${tarifaCalc.etiquetaRegla}`;
      }
    }
  }
}

function actualizarAvisoDisponibilidadMananaCin() {
  const banner = document.getElementById('cin-aviso-manana-ocupada');
  const elTit = document.getElementById('cin-aviso-manana-titulo');
  const elTxt = document.getElementById('cin-aviso-manana-texto');
  if (!banner || !habitacionSeleccionada) {
    if (banner) banner.classList.add('hidden');
    return null;
  }

  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  const noches = esMom ? 1 : Math.max(1, Math.min(60, parseInt(document.getElementById('cin-noches')?.value, 10) || 1));
  const avisoMan = typeof verificarDisponibilidadMananaHab === 'function'
    ? verificarDisponibilidadMananaHab(habitacionSeleccionada.id, fechaSeleccionada)
    : { bloqueada: false };
  const checkRango = (!esMom && noches > 1 && typeof verificarConflictosRangoHab === 'function')
    ? verificarConflictosRangoHab(habitacionSeleccionada.id, fechaSeleccionada, noches, 1)
    : { disponible: true, conflicto: null };

  if (!checkRango.disponible && checkRango.conflicto) {
    banner.className = 'bg-rose-950/85 border-l-4 border-l-rose-500 border border-rose-700 p-3 rounded-lg flex items-start gap-2.5 text-rose-100 hn-expand-reveal';
    if (elTit) elTit.innerText = 'Conflicto de Reserva: Habitación ocupada/reservada en esas noches';
    if (elTxt) elTxt.innerText = `${checkRango.conflicto.motivo}. Reduzca las noches o elija otra habitación disponible para toda la estadía.`;
    banner.classList.remove('hidden');
    return { tipo: 'conflicto', detalle: checkRango.conflicto };
  }

  if (avisoMan.bloqueada) {
    banner.className = 'bg-amber-950/80 border-l-4 border-l-amber-400 border border-amber-600/80 p-3 rounded-lg flex items-start gap-2.5 text-amber-100 hn-expand-reveal';
    if (elTit) elTit.innerText = 'Advertencia: Habitación no disponible mañana';
    if (elTxt) {
      elTxt.innerText = esMom
        ? `${avisoMan.motivoDetalle}. Puede alojar por Momento hoy sin afectar la reserva de mañana.`
        : `${avisoMan.motivoDetalle}. Puede alojar solo 1 noche (salida mañana 12:00 PM); si el huésped desea más noches, avísele o elija otra habitación.`;
    }
    banner.classList.remove('hidden');
    return { tipo: 'aviso_manana', detalle: avisoMan };
  }

  banner.classList.add('hidden');
  return null;
}

function recalcularEstadiaCin(recalcularMonto = false) {
  const esMom = Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  const inpNoches = document.getElementById('cin-noches');
  const noches = esMom ? 1 : Math.max(1, Math.min(60, parseInt(inpNoches?.value, 10) || 1));
  const pol = obtenerPoliticaMadrugadaActualCin();
  const fechaSalida = esMom ? fechaSeleccionada : pol.fechaSalida;
  const elSalida = document.getElementById('cin-fecha-salida-txt');
  if (elSalida) {
    const horaRet = (document.getElementById('cin-hora-retiro')?.value || '').trim();
    elSalida.innerText = esMom
      ? `Hoy${horaRet ? ' · ' + horaRet : ''}`
      : (pol.esMadrugada ? pol.etiquetaSalida : formatearFechaCortaDMY(fechaSalida));
  }

  // Banner informativo y selector opcional de madrugada (visible solo entre 00:00 y 07:59 en check-in de hoy)
  const bannerMad = document.getElementById('cin-banner-madrugada');
  if (bannerMad) {
    bannerMad.classList.toggle('hidden', !pol.esMadrugada);
    if (pol.esMadrugada) {
      const elTit = document.getElementById('cin-madrugada-titulo');
      const elDesc = document.getElementById('cin-madrugada-desc');
      const elBadge = document.getElementById('cin-madrugada-recargo-badge');
      const elOpts = document.getElementById('cin-madrugada-opciones');
      const elPct = document.getElementById('cin-madrugada-pct-lbl');
      const rMan = document.getElementById('cin-madrugada-opt-manana');
      const rHoy = document.getElementById('cin-madrugada-opt-hoy');

      if (elTit) elTit.innerText = pol.tituloPolitica;
      if (elDesc) elDesc.innerText = pol.descripcionPolitica;
      if (elBadge) {
        elBadge.innerText = pol.recargoAdicional > 0
          ? `+$${pol.recargoAdicional.toFixed(2)} (+${pol.porcentajeRecargo}%)`
          : 'Sin recargo ($0.00)';
      }
      if (elOpts) elOpts.classList.toggle('hidden', !pol.permiteElegirModalidad);
      if (elPct && pol.permiteElegirModalidad) {
        elPct.innerText = pol.franja === 'madrugada_04_06' ? '+50% adicional' : '+25% (¼ noche)';
      }
      if (rMan) rMan.checked = pol.modalidad !== 'hoy_mediodia';
      if (rHoy) rHoy.checked = pol.modalidad === 'hoy_mediodia';
    }
  }

  if (recalcularMonto && habitacionSeleccionada) {
    let nuevoTotal = Number(pol.totalSugerido || 0);
    if (esMom) {
      const horaEnt = document.getElementById('cin-hora-entrada')?.value || '';
      const horaRet = (document.getElementById('cin-hora-retiro')?.value || '').trim();
      nuevoTotal = typeof calcularTarifaMomento === 'function'
        ? calcularTarifaMomento(horaEnt, horaRet).monto
        : 15;
    }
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
  actualizarAvisoDisponibilidadMananaCin();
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
  btnConf.innerText = fechaSeleccionada > FECHA_HOY ? 'GUARDAR RESERVA' : 'REGISTRAR';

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
  const c = typeof buscarClienteMasRecienteEnBD === 'function'
    ? buscarClienteMasRecienteEnBD(cedula)
    : baseHistoricaHuespedes.find(x => String(x?.cedula || '').trim() === cedula);
  if (!c) {
    badge.innerText = 'CONSULTANDO SRI / D2FAC...';
    badge.classList.remove('hidden');
    badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-blue-950 text-sky-300 border border-blue-700';
    consultarCedulaEnD2FacParaCheckin(cedula);
    return;
  }

  const procActual = typeof obtenerProcedenciaMasRecienteHuesped === 'function'
    ? obtenerProcedenciaMasRecienteHuesped(c)
    : (c.procedencia || c.direccion || '');
  // Historial interno de procedencias: NUNCA se muestra en pantalla (solo uso interno para mantener dirección coherente)
  const procsPreviasInterno = typeof obtenerProcedenciasAnterioresHuesped === 'function'
    ? obtenerProcedenciasAnterioresHuesped(c, procActual)
    : [];

  if (c.esListaNegra) {
    badge.innerText = 'RESTRINGIDO';
    badge.classList.remove('hidden');
    badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-red-700 text-white';
    document.getElementById('lista-negra-motivo').innerText = c.motivoListaNegra;
    alertaLN.classList.remove('hidden');
    document.getElementById('cin-nombre').value = c.nombre || '';
    document.getElementById('cin-procedencia').value = procActual;
    document.getElementById('cin-telefono').value = c.telefono || c.telFactura || '';
    btnConf.className = 'bg-red-800 hover:bg-red-700 text-white font-semibold px-6 py-2 rounded-lg transition text-xs shadow-xs';
    btnConf.innerText = 'Autorizar Ingreso Bajo Responsabilidad';
    return;
  }
  const cantVisitasPrev = Number(c.visitasPrevias || 0);
  badge.innerText = cantVisitasPrev > 0
    ? ('CLIENTE REGISTRADO (' + cantVisitasPrev + (cantVisitasPrev === 1 ? ' estancia)' : ' estancias)'))
    : 'CLIENTE EN BASE HOTEL NORTE';
  badge.classList.remove('hidden');
  badge.className = 'absolute right-3 top-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700';
  document.getElementById('cin-nombre').value = c.nombre || '';
  document.getElementById('cin-procedencia').value = procActual;
  document.getElementById('cin-telefono').value = c.telefono || c.telFactura || '';
  if (c.observaciones && document.getElementById('cin-obs')) {
    document.getElementById('cin-obs').value = c.observaciones;
  }
  if (c.placa && document.getElementById('cin-placa')) {
    document.getElementById('cin-placa').value = c.placa;
  }
  if (c.ruc || c.correo || c.direccion || c.razonSocial || c.telFactura) {
    if (document.getElementById('cin-ruc')) document.getElementById('cin-ruc').value = c.ruc || c.cedula || '';
    if (document.getElementById('cin-razon')) document.getElementById('cin-razon').value = c.razonSocial || c.nombre || '';
    if (document.getElementById('cin-correo')) document.getElementById('cin-correo').value = c.correo || '';
    const dirFacPrev = String(c.direccion || '').trim();
    const dirEsProcAnt = dirFacPrev && procsPreviasInterno.some(p => p.toLowerCase() === dirFacPrev.toLowerCase());
    if (document.getElementById('cin-direccion')) {
      document.getElementById('cin-direccion').value = (dirFacPrev && !dirEsProcAnt) ? dirFacPrev : (procActual || dirFacPrev || 'CUENCA');
    }
    if (document.getElementById('cin-tel-factura')) document.getElementById('cin-tel-factura').value = c.telFactura || c.telefono || '';
  }
  const extrasFrec = [];
  if (c.telefono || c.telFactura) extrasFrec.push('Tel: ' + (c.telefono || c.telFactura));
  if (c.placa) extrasFrec.push('Placa previa: ' + c.placa);
  if (c.ultimaHabitacion) extrasFrec.push('Última Hab: #' + c.ultimaHabitacion);
  const detalleExtras = extrasFrec.length > 0 ? ' · ' + extrasFrec.join(' · ') : '';
  document.getElementById('frecuente-detalle').innerText = cantVisitasPrev > 0
    ? ('Datos cargados desde Base de Datos Hotel Norte (' + cantVisitasPrev + ' estancia(s) previa(s))' + detalleExtras + '.')
    : ('Datos cargados desde Base de Datos Hotel Norte' + detalleExtras + '.');
  notifFrec.classList.remove('hidden');

  if (!c.nombre) {
    consultarCedulaEnD2FacParaCheckin(cedula);
  }
}

/**
 * Guarda o enriquece el perfil completo de un cliente en baseHistoricaHuespedes
 * (localStorage + Cloud Firestore colección "huespedes"), conservando TODO lo registrado:
 * teléfono, procedencia, facturación, vehículo/placa, preferencias, observaciones e historial de estadías.
 */
function guardarOActualizarClienteEnBD(datos) {
  const ci = String(datos?.cedula || '').trim();
  if (!ci) return null;

  const agregarHistorialReciente = (arr, valorPrevio, valorNuevo, maxItems = 100, maxLen = 300) => {
    if (typeof registrarValorEnHistorialReciente === 'function') {
      return registrarValorEnHistorialReciente(arr, valorPrevio, valorNuevo, maxItems, maxLen);
    }
    const lista = Array.isArray(arr) ? [...arr] : [];
    const prev = String(valorPrevio || '').trim();
    const nuevo = String(valorNuevo || '').trim();
    if (prev && !lista.some(x => String(x).toLowerCase() === prev.toLowerCase())) lista.push(prev);
    if (nuevo) {
      const idx = lista.findIndex(x => String(x).toLowerCase() === nuevo.toLowerCase());
      if (idx >= 0) lista.splice(idx, 1);
      lista.push(nuevo);
    }
    return lista;
  };

  const ahoraISO = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet().toISOString() : new Date().toISOString();
  const fechaVisita = datos.fechaIngreso || fechaSeleccionada || FECHA_HOY;
  const telLimpio = String(datos.telefono || '').trim().slice(0, 60);
  const procLimpia = String(datos.procedencia || '').trim().slice(0, 300);
  const correoLimpio = String(datos.correo || '').trim().slice(0, 254);
  const dirLimpia = String(datos.direccion || '').trim().slice(0, 300);
  const telFacLimpio = String(datos.telFactura || '').trim().slice(0, 60);
  const placaLimpia = String(datos.placa || '').trim().toUpperCase().slice(0, 30);
  const obsLimpia = String(datos.observaciones || '').trim().slice(0, 1000);
  const habNumLimpia = String(datos.habitacionNumero || '').trim().slice(0, 20);

  const registroEstadia = {
    fechaIngreso: fechaVisita,
    fechaSalida: datos.fechaSalida || fechaVisita,
    horaEntrada: datos.horaEntrada || '',
    horaPago: datos.horaPago || '',
    horaSalida: datos.horaSalida || '',
    habitacion: habNumLimpia,
    tipoHabitacion: datos.tipoHabitacion || '',
    procedencia: procLimpia,
    noches: Number(datos.noches || 1),
    adultos: Number(datos.adultos ?? 1),
    ninos: Number(datos.ninos ?? 0),
    tarifa: Number(datos.tarifa || 0),
    pagado: Number(datos.pagado || 0),
    debito: Number(datos.debito || 0),
    metodoPago: datos.metodoPago || 'Efectivo',
    controlesEntrada: datos.controlesEntrada ?? 0,
    toallasEntrada: datos.toallasEntrada ?? 0,
    vieneConCarro: Boolean(datos.vieneConCarro),
    placa: placaLimpia,
    noAseo: Boolean(datos.noAseo),
    esMomento: Boolean(datos.esMomento),
    horaRetiroPrevista: datos.horaRetiroPrevista || '',
    observaciones: obsLimpia,
    modoFactura: datos.modoFactura || 'ninguna',
    operador: datos.operador || '',
    tipoRegistro: datos.esReserva ? 'reserva' : 'checkin',
    registradoEn: ahoraISO
  };

  // Consolidar posibles duplicados históricos por cédula para que nunca sombreen al registro más reciente
  const indicesCoincidentes = [];
  for (let i = 0; i < baseHistoricaHuespedes.length; i++) {
    if (String(baseHistoricaHuespedes[i]?.cedula || '').trim() === ci) {
      indicesCoincidentes.push(i);
    }
  }
  let cliente = null;
  if (indicesCoincidentes.length === 1) {
    cliente = baseHistoricaHuespedes[indicesCoincidentes[0]];
  } else if (indicesCoincidentes.length > 1) {
    const combinados = indicesCoincidentes.map(idx => baseHistoricaHuespedes[idx]);
    cliente = typeof fusionarPerfilesHuespedPorCedula === 'function'
      ? combinados.reduce((acc, cur) => fusionarPerfilesHuespedPorCedula(acc, cur))
      : combinados[combinados.length - 1];
    baseHistoricaHuespedes[indicesCoincidentes[0]] = cliente;
    for (let k = indicesCoincidentes.length - 1; k >= 1; k--) {
      baseHistoricaHuespedes.splice(indicesCoincidentes[k], 1);
    }
  }

  if (!cliente) {
    cliente = {
      cedula: ci,
      nombre: datos.nombre || '',
      procedencia: procLimpia,
      procedenciasHistorial: procLimpia ? [procLimpia] : [],
      telefono: telLimpio,
      telefonosHistorial: telLimpio ? [telLimpio] : [],
      ruc: datos.modoFactura === 'empresa' && datos.ruc ? datos.ruc : (datos.ruc || ci),
      razonSocial: datos.modoFactura === 'empresa' && datos.razonSocial ? datos.razonSocial : (datos.razonSocial || datos.nombre || ''),
      correo: correoLimpio,
      correosHistorial: correoLimpio ? [correoLimpio] : [],
      direccion: dirLimpia || procLimpia,
      telFactura: telFacLimpio || telLimpio,
      ultimoModoFactura: datos.modoFactura || 'ninguna',
      vieneConCarro: Boolean(datos.vieneConCarro),
      placa: placaLimpia,
      placasRegistradas: placaLimpia ? [placaLimpia] : [],
      observaciones: obsLimpia,
      notasHistorial: obsLimpia ? [{ fecha: fechaVisita, nota: obsLimpia, operador: datos.operador || '' }] : [],
      preferenciaNoAseo: Boolean(datos.noAseo),
      primeraFechaVisita: fechaVisita,
      ultimaFechaVisita: fechaVisita,
      ultimaHabitacion: habNumLimpia,
      ultimoTipoHabitacion: datos.tipoHabitacion || '',
      ultimaTarifa: Number(datos.tarifa || 0),
      ultimosAdultos: Number(datos.adultos ?? 1),
      ultimosNinos: Number(datos.ninos ?? 0),
      ultimasNoches: Number(datos.noches || 1),
      ultimoMetodoPago: datos.metodoPago || 'Efectivo',
      ultimosControles: datos.controlesEntrada ?? 0,
      ultimasToallas: datos.toallasEntrada ?? 0,
      ultimoOperador: datos.operador || '',
      visitasPrevias: 1,
      esListaNegra: false,
      historialEstadias: [registroEstadia],
      creadoEn: ahoraISO,
      actualizadoEn: ahoraISO,
      ultimaActualizacion: ahoraISO
    };
    baseHistoricaHuespedes.push(cliente);
  } else {
    const procAnterior = String(cliente.procedencia || '').trim();
    const telAnterior = String(cliente.telefono || '').trim();
    const correoAnterior = String(cliente.correo || '').trim();
    const placaAnterior = String(cliente.placa || '').trim();

    if (datos.nombre) cliente.nombre = datos.nombre;
    if (procLimpia) {
      cliente.procedenciasHistorial = agregarHistorialReciente(cliente.procedenciasHistorial, procAnterior, procLimpia, 100, 300);
      cliente.procedencia = procLimpia;
      // Si no se ingresó una dirección fiscal aparte y la dirección previa era la ciudad anterior (o vacía), actualizarla con la procedencia vigente
      if (!dirLimpia) {
        const dirActual = String(cliente.direccion || '').trim();
        if (!dirActual || (procAnterior && dirActual.toLowerCase() === procAnterior.toLowerCase())) {
          cliente.direccion = procLimpia;
        }
      }
    }
    if (telLimpio) {
      cliente.telefonosHistorial = agregarHistorialReciente(cliente.telefonosHistorial, telAnterior, telLimpio, 100, 60);
      cliente.telefono = telLimpio;
    }
    if (correoLimpio) {
      cliente.correosHistorial = agregarHistorialReciente(cliente.correosHistorial, correoAnterior, correoLimpio, 100, 254);
      cliente.correo = correoLimpio;
    }
    if (dirLimpia) cliente.direccion = dirLimpia;
    if (telFacLimpio) cliente.telFactura = telFacLimpio;
    if (datos.modoFactura && datos.modoFactura !== 'ninguna') {
      cliente.ultimoModoFactura = datos.modoFactura;
      if (datos.ruc) cliente.ruc = datos.ruc;
      if (datos.razonSocial) cliente.razonSocial = datos.razonSocial;
    }
    cliente.vieneConCarro = Boolean(datos.vieneConCarro);
    if (placaLimpia) {
      cliente.placasRegistradas = agregarHistorialReciente(cliente.placasRegistradas, placaAnterior, placaLimpia, 50, 30);
      cliente.placa = placaLimpia;
    }
    if (obsLimpia) {
      cliente.observaciones = obsLimpia;
      if (!Array.isArray(cliente.notasHistorial)) cliente.notasHistorial = [];
      const yaNota = cliente.notasHistorial.some(n => n.fecha === fechaVisita && n.nota === obsLimpia);
      if (!yaNota) {
        cliente.notasHistorial.push({ fecha: fechaVisita, nota: obsLimpia, operador: datos.operador || '' });
      }
    }
    cliente.preferenciaNoAseo = Boolean(datos.noAseo);
    if (!cliente.primeraFechaVisita) cliente.primeraFechaVisita = fechaVisita;
    cliente.ultimaFechaVisita = fechaVisita;
    if (habNumLimpia) cliente.ultimaHabitacion = habNumLimpia;
    if (datos.tipoHabitacion) cliente.ultimoTipoHabitacion = datos.tipoHabitacion;
    cliente.ultimaTarifa = Number(datos.tarifa || cliente.ultimaTarifa || 0);
    cliente.ultimosAdultos = Number(datos.adultos ?? 1);
    cliente.ultimosNinos = Number(datos.ninos ?? 0);
    cliente.ultimasNoches = Number(datos.noches || 1);
    cliente.ultimoMetodoPago = datos.metodoPago || cliente.ultimoMetodoPago || 'Efectivo';
    cliente.ultimosControles = datos.controlesEntrada ?? cliente.ultimosControles ?? 0;
    cliente.ultimasToallas = datos.toallasEntrada ?? cliente.ultimasToallas ?? 0;
    cliente.ultimoOperador = datos.operador || cliente.ultimoOperador || '';
    cliente.visitasPrevias = Number(cliente.visitasPrevias || 0) + 1;
    if (!Array.isArray(cliente.historialEstadias)) cliente.historialEstadias = [];
    cliente.historialEstadias.push(registroEstadia);
    cliente.actualizadoEn = ahoraISO;
    cliente.ultimaActualizacion = ahoraISO;
  }

  guardarStorage('huespedes_db', baseHistoricaHuespedes, true);
  return cliente;
}

/**
 * Consolida los datos de salida (check-out, consumos y devoluciones) en el historial del cliente.
 */
function registrarCheckoutEnClienteBD(hab, est) {
  const ci = String(est?.cedula || hab?.huesped?.cedula || '').trim();
  if (!ci || ci === '—') return null;

  let cliente = baseHistoricaHuespedes.find(c => String(c.cedula || '').trim() === ci);
  if (!cliente) {
    cliente = guardarOActualizarClienteEnBD({
      cedula: ci,
      nombre: est?.huesped || hab?.huesped?.nombre || '',
      procedencia: est?.procedencia || '',
      telefono: est?.telefono === '—' ? '' : (est?.telefono || ''),
      fechaIngreso: est?.fechaIngreso || fechaSeleccionada,
      fechaSalida: est?.fechaSalida || fechaSeleccionada,
      horaEntrada: est?.horaEntrada || '',
      horaPago: est?.horaPago || '',
      horaSalida: est?.horaSalida || '',
      habitacionNumero: hab?.numero || '',
      tipoHabitacion: hab?.tipo || '',
      noches: est?.noches || 1,
      adultos: est?.adultos ?? 1,
      ninos: est?.ninos ?? 0,
      tarifa: est?.totalEstadia ?? est?.tarifa ?? 0,
      pagado: est?.pagado || 0,
      debito: est?.debito || 0,
      metodoPago: est?.metodoPago || 'Efectivo',
      controlesEntrada: est?.controlesEntrada ?? 0,
      toallasEntrada: est?.toallasEntrada ?? 0,
      vieneConCarro: Boolean(est?.vieneConCarro),
      placa: est?.placa || '',
      noAseo: Boolean(est?.noAseo),
      observaciones: est?.observaciones || '',
      operador: est?.registradoPor || ''
    });
  }
  if (!cliente) return null;

  if (!Array.isArray(cliente.historialEstadias)) cliente.historialEstadias = [];
  const ult = cliente.historialEstadias[cliente.historialEstadias.length - 1];
  const detalleCheckout = {
    horaSalida: est?.horaSalida || '',
    controlesSalida: est?.controlesSalida ?? 0,
    toallasSalida: est?.toallasSalida ?? 0,
    pagado: Number(est?.pagado || 0),
    debito: Number(est?.debito || 0),
    cargosBar: [...(est?.cargosBar || [])],
    cargosLavanderia: [...(est?.cargosLavanderia || [])],
    cargosPrestamo: [...(est?.cargosPrestamo || [])],
    reembolsos: [...(est?.reembolsos || [])],
    totalReembolsado: Number(est?.totalReembolsado || 0),
    noLlegoADormir: Boolean(est?.noLlegoADormir),
    estadoRevisionAusencia: est?.estadoRevisionAusencia || '',
    salidaRegistradaPor: est?.salidaRegistradaPor || '',
    estadoEstancia: est?.estadoEstancia || 'finalizada'
  };

  if (ult && String(ult.habitacion) === String(hab?.numero || '') && !ult.horaSalida) {
    Object.assign(ult, detalleCheckout);
  } else {
    cliente.historialEstadias.push({
      fechaIngreso: est?.fechaIngreso || fechaSeleccionada,
      fechaSalida: est?.fechaSalida || fechaSeleccionada,
      horaEntrada: est?.horaEntrada || '',
      habitacion: String(hab?.numero || ''),
      tipoHabitacion: hab?.tipo || '',
      noches: Number(est?.noches || 1),
      adultos: Number(est?.adultos ?? 1),
      ninos: Number(est?.ninos ?? 0),
      tarifa: Number(est?.totalEstadia ?? est?.tarifa ?? 0),
      ...detalleCheckout
    });
  }
  const ahoraOutISO = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet().toISOString() : new Date().toISOString();
  cliente.actualizadoEn = ahoraOutISO;
  cliente.ultimaActualizacion = ahoraOutISO;
  guardarStorage('huespedes_db', baseHistoricaHuespedes, true);
  return cliente;
}

function clickCuadrado(id) {
  const habs = typeof obtenerHabitacionesRackConMadrugada === 'function'
    ? obtenerHabitacionesRackConMadrugada(fechaSeleccionada)
    : obtenerHabitacionesDia(fechaSeleccionada);
  let hab = habs.find(x => x.id === id);
  if (!hab) return;

  if (hab.esCheckoutPendienteDiaAnterior) {
    const fechaHospTxt = (hab.fechaIngreso && typeof formatearFechaLegible === 'function')
      ? formatearFechaLegible(hab.fechaIngreso)
      : (hab.fechaIngreso || 'el día anterior');
    UIModal.aviso({
      titulo: 'Check-out Pendiente del Día Anterior',
      subtitulo: `Habitación #${hab.numero} · Hospedaje del día anterior`,
      mensaje: `Realice el check-out en el día que se hospedó (${fechaHospTxt}).\n\nPor favor vaya a "Día Anterior", ingrese a esta habitación y allí se habilitará el botón de Registrar Salida.`,
      tipo: 'alerta'
    });
    return;
  }

  if (hab.habOrigenReal) hab = hab.habOrigenReal;
  habitacionSeleccionada = hab;

  const esPasado = fechaSeleccionada < FECHA_HOY;
  const esFuturo = fechaSeleccionada > FECHA_HOY;

  if (esPasado) {
    if (hab.estado === 'ocupada') abrirModalDetalle(hab, 'pasado');
    else if (Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0 && typeof verDetalleEstanciaPasada === 'function') {
      let idxEst = hab.estanciasPasadas.findIndex(est => String(est?.fechaIngreso || '') <= String(fechaSeleccionada));
      if (idxEst < 0) idxEst = 0;
      verDetalleEstanciaPasada(hab.id, idxEst);
    }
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

  if (hab.estado === 'sucia' || (hab.estado === 'libre' && hab.pendienteLimpieza === true)) {
    UIModal.aviso({
      titulo: 'Habitación Sucia — Pendiente de Limpieza',
      subtitulo: `Habitación #${hab.numero} · No disponible para hospedaje`,
      mensaje: `La Habitación #${hab.numero} quedó pendiente de limpieza completa tras la última salida o cambio de habitación.\n\nNo se puede rentar hasta que un empleado la marque como limpiada en «Registrar Actividad».`,
      tipo: 'alerta'
    });
    return;
  }

  if (hab.estado === 'libre') abrirModalCheckin(hab, 'checkin');
  else if (hab.estado === 'ocupada' || hab.estado === 'reservada') abrirModalDetalle(hab, hab.estado === 'reservada' ? 'reserva' : 'hoy');
}

function limpiarCamposModalCheckin() {
  window._ultimaCedulaCheckin = '';
  window._cinDetalleManual = false;
  window._cinModalidadMadrugada = 'dia_siguiente';
  const chkSinTel = document.getElementById('cin-sin-telefono');
  if (chkSinTel) chkSinTel.checked = false;
  if (typeof toggleSinTelefonoCin === 'function') toggleSinTelefonoCin(false);
  ['cin-cedula', 'cin-nombre', 'cin-procedencia', 'cin-telefono', 'cin-placa', 'cin-obs', 'cin-ruc', 'cin-razon', 'cin-correo', 'cin-tel-factura', 'cin-factura-detalle']
    .forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  if (document.getElementById('cin-carro-no')) document.getElementById('cin-carro-no').checked = true;
  if (document.getElementById('cin-carro-si')) document.getElementById('cin-carro-si').checked = false;
  if (document.getElementById('cin-no-aseo')) document.getElementById('cin-no-aseo').checked = false;
  seleccionarAseoCin(true);
  toggleModoMomentoCin(false);
  toggleCampoPlacaCin(false);
  if (document.getElementById('cin-direccion')) document.getElementById('cin-direccion').value = 'CUENCA';
  if (document.getElementById('cin-estado-busqueda-d2fac')) document.getElementById('cin-estado-busqueda-d2fac').innerText = '';
  const elProcHistReset = document.getElementById('cin-procedencia-historial');
  if (elProcHistReset) {
    elProcHistReset.innerText = '';
    elProcHistReset.classList.add('hidden');
  }
  seleccionarModoFacturaCin('ninguna');
}

function abrirModalCheckin(hab, modo) {
  const esReserva = modo === 'reserva';
  const esEdicion = modo === 'edicion';
  window._cinModoRegistro = esEdicion ? 'edicion' : (esReserva ? 'reserva' : 'checkin');
  window._cinAutoSyncPagado = true;
  document.getElementById('cin-hab-num').innerText = 'HAB ' + hab.numero;
  const elHabInfo = document.getElementById('cin-hab-info');
  if (elHabInfo) {
    elHabInfo.innerText = '';
    elHabInfo.classList.add('hidden');
  }

  document.getElementById('cin-modal-titulo').innerText = esEdicion ? 'Editar información' : 'Registro de Habitaciones';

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
  document.getElementById('cin-seccion-identidad')?.classList.toggle('hidden', esReserva);
  document.getElementById('cin-seccion-horas')?.classList.toggle('hidden', esReserva);
  actualizarBotonesModoCin(esReserva);
  const filaDotAseo = document.getElementById('cin-fila-dotacion-aseo');
  if (filaDotAseo) filaDotAseo.classList.toggle('hidden', esReserva);
  const secAseo = document.getElementById('cin-seccion-aseo');
  if (secAseo) secAseo.classList.toggle('hidden', esReserva);
  const secMomento = document.getElementById('cin-seccion-momento');
  if (secMomento) secMomento.classList.toggle('hidden', esReserva);
  const secFacturacion = document.getElementById('cin-seccion-facturacion');
  if (secFacturacion) secFacturacion.classList.toggle('hidden', esReserva);
  document.getElementById('cin-titulo-pagos').innerText = esReserva ? 'Cobro de Anticipo de Reserva' : 'Cobro de Hospedaje';
  document.getElementById('cin-lbl-pagado').innerText = esReserva ? 'Anticipo Recibido ($)' : 'Valor Pagado ($)';
  document.getElementById('btn-confirmar-ingreso').innerText = esEdicion ? 'GUARDAR CAMBIOS' : (esReserva ? 'GUARDAR RESERVA' : 'REGISTRAR');
  document.getElementById('btn-confirmar-ingreso').className = 'bg-blue-700 hover:bg-blue-600 text-white font-extrabold uppercase tracking-wider px-8 py-2.5 rounded-lg transition text-sm shadow-md';

  limpiarCamposModalCheckin();
  if (esEdicion) {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
    set('cin-cedula', hab.huesped?.cedula); set('cin-nombre', hab.huesped?.nombre);
    set('cin-procedencia', hab.huesped?.procedencia); set('cin-telefono', hab.huesped?.telefono);
    set('cin-adultos', hab.adultos ?? 1); set('cin-ninos', hab.ninos ?? 0);
    set('cin-obs', hab.observacionesHuesped || ''); set('cin-hora-entrada', hab.horaEntrada || '');
    set('cin-hora-pago', hab.horaPago || ''); set('cin-pagado', hab.pagado || 0);
    set('cin-total', hab.totalEstadia || 0); set('cin-debito', '$' + Number(hab.debito || 0).toFixed(2));
    set('cin-metodo-pago', hab.metodoPago || 'Efectivo');
    document.getElementById('btn-modo-registrar')?.classList.add('hidden');
    document.getElementById('btn-modo-reserva')?.classList.add('hidden');
    const modal = document.getElementById('modal-checkin');
    if (modal) { modal.style.zIndex = '110'; modal.classList.remove('hidden'); }
  }
  document.getElementById('cin-seccion-identidad')?.classList.toggle('hidden', esReserva);
  document.getElementById('cin-seccion-horas')?.classList.toggle('hidden', esReserva);
  actualizarBotonesModoCin(esReserva);
  if (esEdicion) {
    document.getElementById('btn-modo-registrar')?.classList.add('hidden');
    document.getElementById('btn-modo-reserva')?.classList.add('hidden');
    document.getElementById('cin-seccion-facturacion')?.classList.add('hidden');
  }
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

function actualizarBotonesModoCin(esReserva) {
  const btnReg = document.getElementById('btn-modo-registrar');
  const btnRes = document.getElementById('btn-modo-reserva');
  const activo = 'bg-blue-700 text-white border border-blue-400/70 shadow-sm';
  const inactivo = 'bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700';
  if (btnReg) {
    btnReg.className = `px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wide transition ${esReserva ? inactivo : activo}`;
    btnReg.classList.toggle('hidden', fechaSeleccionada !== FECHA_HOY);
  }
  if (btnRes) {
    btnRes.className = `px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wide transition ${esReserva ? 'bg-indigo-700 text-white border border-indigo-400/70 shadow-sm' : inactivo}`;
  }
}

function activarModoCheckinDesdeModal() {
  if (!habitacionSeleccionada) return;
  abrirModalCheckin(habitacionSeleccionada, 'checkin');
}

function activarModoReservaDesdeCheckin() {
  if (!habitacionSeleccionada) return;
  abrirModalCheckin(habitacionSeleccionada, 'reserva');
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
  if (window._cinModoRegistro === 'edicion') { guardarEdicionDesdeModal(); return; }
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

  const esReserva = window._cinModoRegistro === 'reserva' || fechaSeleccionada > FECHA_HOY;
  if (!esReserva || String(ciRaw || '').trim().length > 0) {
    const valDoc = ValidadorHotelNorte.validarIdentificacionHuesped(ciRaw);
    if (!valDoc.valido) {
      UIModal.aviso({
        titulo: 'Identificación No Válida',
        mensaje: valDoc.mensaje,
        tipo: 'alerta'
      });
      return;
    }
  }

  const nom = valNom.texto;
  const ci = String(ciRaw || '').trim();
  const habTarget = habitacionSeleccionada;
  if (!habTarget) return;
  const esMomento = !esReserva && Boolean(document.getElementById('cin-es-momento')?.checked || document.getElementById('cin-momento-si')?.checked);
  let horaRetiroPrevista = '';
  if (esMomento) {
    const valRet = validarHoraRetiroMomento(document.getElementById('cin-hora-retiro')?.value || '');
    if (!valRet.valido) {
      UIModal.aviso({
        titulo: 'Hora de Retirada No Válida',
        mensaje: valRet.mensaje,
        tipo: 'alerta'
      });
      return;
    }
    horaRetiroPrevista = valRet.hora;
  }
  const noches = esMomento ? 1 : Math.max(1, Math.min(60, parseInt(document.getElementById('cin-noches')?.value, 10) || 1));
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

  // 2. Doble validación de disponibilidad multi-día (prevención absoluta de Overbooking/colisión y habitaciones sucias)
  if (!esReserva && habTarget.estado === 'ocupada') {
    UIModal.aviso({
      titulo: 'Habitación Ya Ocupada',
      mensaje: `La Habitación #${habTarget.numero} ya se encuentra ocupada por ${habTarget.huesped?.nombre || 'otro huésped'}. Debe registrar la salida (Check-out) de la estancia previa antes de asignar un nuevo huésped.`,
      tipo: 'alerta'
    });
    return;
  }
  if (!esReserva && (habTarget.estado === 'sucia' || habTarget.pendienteLimpieza === true)) {
    UIModal.aviso({
      titulo: 'Habitación Pendiente de Limpieza',
      mensaje: `La Habitación #${habTarget.numero} está sucia / pendiente de limpieza completa. Márquela como limpiada en «Registrar Actividad» antes de hospedar a un nuevo huésped.`,
      tipo: 'alerta'
    });
    return;
  }
  const polMadrugada = obtenerPoliticaMadrugadaActualCin();
  const diasBloqueadosCheck = polMadrugada.salidaMediodiaMismoDia ? Math.max(1, noches - 1) : noches;
  if (typeof ValidadorHotelNorte !== 'undefined' && diasBloqueadosCheck > 1) {
    for (let dIdx = 1; dIdx < diasBloqueadosCheck; dIdx++) {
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

  // 4. Doble validación de datos de facturación electrónica SRI (solo permitido en Check-in oficial, nunca en reserva)
  const modoFac = esReserva ? 'ninguna' : (document.getElementById('cin-modo-factura')?.value || 'ninguna');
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
  // Al registrar un huésped nunca se pregunta aseo; el check "No desea aseo" solo aplica en estadías de >1 día desde Detalle
  const noAseo = false;
  const detallePersonas = formatearDetallePersonas(adultos, ninos);

  habTarget.estado = esReserva ? 'reservada' : 'ocupada';
  if (!esReserva) {
    habTarget.pendienteLimpieza = false;
    habTarget.limpiezaCompletadaHoy = false;
    habTarget.aseoRealizadoHoy = false;
  }
  habTarget.ajustesCambioHab = [];
  habTarget.totalAjustesCambio = 0;
  habTarget.venceHoy = esMomento || Boolean(polMadrugada.salidaMediodiaMismoDia && noches === 1);
  habTarget.esMomento = esMomento;
  habTarget.horaRetiroPrevista = esMomento ? horaRetiroPrevista : '';
  habTarget.noches = noches;
  habTarget.fechaIngreso = fechaSeleccionada;
  habTarget.fechaSalida = esMomento ? fechaSeleccionada : polMadrugada.fechaSalida;
  habTarget.politicaMadrugada = polMadrugada.franja;
  habTarget.porcentajeRecargoMadrugada = Number(polMadrugada.porcentajeRecargo || 0);
  habTarget.recargoMadrugada = Number(polMadrugada.recargoAdicional || 0);
  habTarget.salidaMediodiaMismoDia = Boolean(polMadrugada.salidaMediodiaMismoDia);
  habTarget.adultos = adultos;
  habTarget.ninos = ninos;
  habTarget.detallePersonas = detallePersonas;
  habTarget.totalEstadia = total;
  const baseSinRecargoMad = Math.max(0, total - Number(polMadrugada.recargoAdicional || 0));
  habTarget.tarifaCobrada = noches > 0 ? Math.round((baseSinRecargoMad / noches) * 100) / 100 : Number(habTarget.tarifa || 0);
  habTarget.noAseo = noAseo;
  habTarget.vieneConCarro = vieneConCarro;
  habTarget.placa = placa;
  habTarget.observacionesHuesped = obsTexto;
  habTarget.huesped = {
    nombre: nom,
    cedula: ci,
    procedencia: (document.getElementById('cin-procedencia')?.value || '').trim(),
    telefono: (document.getElementById('cin-telefono')?.value || '').trim(),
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
  habTarget.horaRegistro = esReserva ? null : horaSistema;
  habTarget.horaEntrada = esReserva ? null : horaSistema;
  habTarget.horaPago = esReserva ? null : horaSistema;
  habTarget.numHuespedes = numHuesElegido;
  habTarget.horaSalida = null;
  habTarget.controlesSalida = null;
  habTarget.toallasSalida = null;
  habTarget.historialCambios = [{
    tipo: esReserva ? 'RESERVA' : 'CHECK-IN',
    detalle: `${nom} · ${detallePersonas} · $${Number(pagado || 0).toFixed(2)}`,
    empleado: operadorActivo,
    fecha: typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY,
    hora: esReserva ? '' : horaSistema
  }];

  if (typeof sincronizarEstanciaMultiDia === 'function') {
    sincronizarEstanciaMultiDia(habTarget, fechaSeleccionada, noches);
  }

  guardarOActualizarClienteEnBD({
    cedula: ci,
    nombre: nom,
    procedencia: (document.getElementById('cin-procedencia')?.value || '').trim(),
    telefono: (document.getElementById('cin-telefono')?.value || '').trim(),
    ruc: rucFac,
    razonSocial: razonFac,
    correo: correoFac,
    direccion: dirFac,
    telFactura: telFac,
    modoFactura: modoFac,
    vieneConCarro: vieneConCarro,
    placa: placa,
    noAseo: noAseo,
    esMomento: esMomento,
    horaRetiroPrevista: horaRetiroPrevista,
    observaciones: obsTexto,
    fechaIngreso: fechaSeleccionada,
    fechaSalida: habTarget.fechaSalida,
    horaEntrada: esReserva ? '' : horaSistema,
    horaPago: esReserva ? '' : horaSistema,
    habitacionNumero: habTarget.numero,
    tipoHabitacion: habTarget.tipo,
    noches: noches,
    adultos: adultos,
    ninos: ninos,
    tarifa: total,
    pagado: pagado,
    debito: debito,
    metodoPago: metodo,
    controlesEntrada: habTarget.controles,
    toallasEntrada: habTarget.toallas,
    operador: operadorActivo,
    esReserva: esReserva
  });

  if (sesionActiva) {
    if (pagado > 0) {
      registrarIngresoHospedaje(pagado, metodo);
    }
    sesionActiva.totalDebito = Math.round(((sesionActiva.totalDebito || 0) + debito) * 100) / 100;

    const etqFac = modoFac === 'ninguna' ? 'Sin factura' : (modoFac === 'empresa' ? 'Factura Empresa (' + rucFac + ')' : 'Factura Usuario (' + rucFac + ')');
    const etqMad = polMadrugada.porcentajeRecargo > 0
      ? ` · +${polMadrugada.porcentajeRecargo}% madrugada (+$${polMadrugada.recargoAdicional.toFixed(2)})`
      : (polMadrugada.salidaMediodiaMismoDia ? ' · Madrugada (Salida Hoy 12:00 PM)' : '');
    const tipo = esReserva ? 'RESERVA' : 'CHECK-IN';
    registrarAccion(tipo, 'Hab #' + habTarget.numero + ' - ' + nom + ' [' + detallePersonas + '] (ID: ' + ci + ') · ' + (noAseo ? 'NO ASEO' : 'Sí Aseo') + etqMad + ' · $' + pagado.toFixed(2) + ' ' + metodo + ' · ' + etqFac, habTarget.numero);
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
