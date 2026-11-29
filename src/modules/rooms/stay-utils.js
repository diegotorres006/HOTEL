/* ==========================================================================
   HOTEL NORTE — UTILIDADES DE ESTADÍA MULTI-DÍA Y TOALLAS POR DÍA
   Archivo: src/modules/rooms/stay-utils.js
   ========================================================================== */

/**
 * Calcula la tarifa oficial de una habitación según:
 *  - Número de huéspedes (adultos + niños)
 *  - Regla oficial de la habitación (por persona $8/$10/$12, matrimonial c/ventana y #53 = $25,
 *    interiores buenas 1p=$12 / 2p=$20, económicas 41–50 = $10/p incluso 1p, individuales 56/66/67 = $10, #09 = $50 para 4–5p)
 *  - Temporada activa configurada por Administración (Normal / Fin de Semana / Feriado)
 */
function calcularTarifaHabitacionOficial(hab, numPersonas = 1, noches = 1, configTempOverride = null) {
  const nPers = Math.max(1, parseInt(numPersonas, 10) || 1);
  const nNoches = Math.max(1, Math.min(60, parseInt(noches, 10) || 1));
  const cfgTemp = configTempOverride || (typeof obtenerConfigTemporadaTarifas === 'function'
    ? obtenerConfigTemporadaTarifas()
    : { modo: 'normal', precioMatrimonialFinSemana: 25, recargoFeriadoPorPersona: 3, precioMatrimonialFeriado: 30, incluirEconomicasFeriado: true, etiquetaFeriado: 'Feriado' });
  const modo = cfgTemp?.modo || 'normal';

  if (!hab) {
    return { tarifaNoche: 0, totalNoches: 0, precioBaseNoche: 0, etiquetaRegla: '', modoTemporada: modo, esAjusteTemporada: false };
  }

  // Si la Administradora asignó una tarifa personalizada manual a esta habitación
  if (hab.tarifaPersonalizadaAdmin) {
    const baseMan = Math.max(0, Number(hab.tarifa || 0));
    let nocheMan = baseMan;
    let ajustado = false;
    if (modo === 'feriado' && (!hab.esEconomica || cfgTemp.incluirEconomicasFeriado)) {
      const rec = Number(cfgTemp.recargoFeriadoPorPersona || 0) * nPers;
      if (rec > 0) {
        nocheMan = Math.round((baseMan + rec) * 100) / 100;
        ajustado = true;
      }
    }
    return {
      tarifaNoche: nocheMan,
      totalNoches: Math.round(nocheMan * nNoches * 100) / 100,
      precioBaseNoche: baseMan,
      etiquetaRegla: ajustado ? `Tarifa personalizada + Feriado` : `Tarifa personalizada ($${nocheMan.toFixed(2)}/noche)`,
      modoTemporada: modo,
      esAjusteTemporada: ajustado
    };
  }

  const reglaMapa = (typeof REGLAS_TARIFA_HABITACIONES_OFICIAL !== 'undefined' && REGLAS_TARIFA_HABITACIONES_OFICIAL[Number(hab.id)])
    ? REGLAS_TARIFA_HABITACIONES_OFICIAL[Number(hab.id)]
    : null;
  const regla = hab.reglaTarifa || reglaMapa?.reglaTarifa || null;
  const pPers = Number(hab.precioPorPersona ?? reglaMapa?.precioPorPersona ?? 0);
  const p1 = Number(hab.precio1Persona ?? reglaMapa?.precio1Persona ?? pPers);
  const pPareja = hab.precioPareja != null ? Number(hab.precioPareja) : (reglaMapa?.precioPareja != null ? Number(reglaMapa.precioPareja) : null);
  const esEcon = Boolean(hab.esEconomica ?? reglaMapa?.esEconomica ?? false);
  const aplicaFds = Boolean(hab.aplicaFinDeSemana ?? reglaMapa?.aplicaFinDeSemana ?? false);

  let baseNoche = Number(hab.tarifa || 0);
  let etiqueta = `$${baseNoche.toFixed(2)}/noche`;

  if (regla === 'familiar_09') {
    if (nPers >= 4) {
      baseNoche = Number(hab.precioGrupo45 ?? reglaMapa?.precioGrupo45 ?? 50);
      etiqueta = `Familiar #09 (4–5 pers): $${baseNoche.toFixed(2)}/noche`;
    } else {
      baseNoche = Math.round(nPers * (pPers || 12) * 100) / 100;
      etiqueta = `$${(pPers || 12).toFixed(2)}/pers × ${nPers}`;
    }
  } else if (regla === 'individual_pequena') {
    baseNoche = p1 || 10;
    etiqueta = `Individual ($${baseNoche.toFixed(2)}/noche)`;
  } else if (regla === 'remodelada_booking') {
    baseNoche = pPareja || 19;
    etiqueta = `Remodelada Booking ($${baseNoche.toFixed(2)}/noche)`;
  } else if (regla === 'matrimonial_ventana') {
    if (nPers === 1) {
      baseNoche = p1 || 12;
      etiqueta = `1 persona ($${baseNoche.toFixed(2)}/noche)`;
    } else if (nPers === 2) {
      baseNoche = pPareja || 25;
      etiqueta = `Matrimonial/Doble c/ventana ($${baseNoche.toFixed(2)}/noche)`;
    } else {
      baseNoche = Math.round(((pPareja || 25) + (nPers - 2) * (pPers || 12)) * 100) / 100;
      etiqueta = `Base $${(pPareja || 25).toFixed(2)} + ${nPers - 2} adic.`;
    }
  } else if (regla === 'matrimonial_interior') {
    if (nPers === 1) {
      baseNoche = p1 || 12;
      etiqueta = `1 persona cama doble ($${baseNoche.toFixed(2)}/noche)`;
    } else if (nPers === 2) {
      baseNoche = pPareja || 20;
      etiqueta = `Interior 2 pers ($${baseNoche.toFixed(2)}/noche)`;
    } else {
      baseNoche = Math.round(nPers * (pPers || 10) * 100) / 100;
      etiqueta = `$${(pPers || 10).toFixed(2)}/pers × ${nPers}`;
    }
  } else if (regla === 'interior_doble') {
    if (nPers === 1) {
      baseNoche = p1 || 12;
      etiqueta = `1 persona ($${baseNoche.toFixed(2)}/noche)`;
    } else {
      baseNoche = Math.round(nPers * (pPers || 10) * 100) / 100;
      etiqueta = `$${(pPers || 10).toFixed(2)}/pers × ${nPers}`;
    }
  } else if (regla === 'economica_privada' || regla === 'por_persona' || regla === 'por_persona_ventana') {
    const unit = pPers || 10;
    baseNoche = Math.round(nPers * unit * 100) / 100;
    etiqueta = `$${unit.toFixed(2)}/pers × ${nPers}`;
  }

  let tarifaNoche = baseNoche;
  let esAjusteTemporada = false;

  if (modo === 'fin_semana') {
    // Fin de semana bueno: matrimoniales buenas (con o sin ventana: 17, 57, 58, 63, 68, 69, 03, 10, 51–53, 59–62) suben a precioMatrimonialFinSemana ($25).
    // Económicas (41–50, baño compartido $8/p) NO cambian en fin de semana.
    if (aplicaFds && !esEcon && nPers === 2) {
      const pFds = Number(cfgTemp.precioMatrimonialFinSemana || 25);
      if (pFds !== tarifaNoche) {
        tarifaNoche = pFds;
        esAjusteTemporada = true;
        etiqueta = `Fin de Semana ($${tarifaNoche.toFixed(2)}/noche)`;
      }
    }
  } else if (modo === 'feriado') {
    // Feriado (ej. Feriado de Noviembre): ajusta también las económicas si incluirEconomicasFeriado está activo
    if (!esEcon || cfgTemp.incluirEconomicasFeriado) {
      const etqFer = cfgTemp.etiquetaFeriado || 'Feriado';
      if (aplicaFds && !esEcon && nPers === 2) {
        tarifaNoche = Number(cfgTemp.precioMatrimonialFeriado || 30);
        esAjusteTemporada = true;
        etiqueta = `${etqFer} ($${tarifaNoche.toFixed(2)}/noche)`;
      } else {
        const recFer = Math.round(Number(cfgTemp.recargoFeriadoPorPersona || 0) * nPers * 100) / 100;
        if (recFer > 0) {
          tarifaNoche = Math.round((baseNoche + recFer) * 100) / 100;
          esAjusteTemporada = true;
          etiqueta = `${etqFer} (+$${Number(cfgTemp.recargoFeriadoPorPersona || 0).toFixed(2)}/p · $${tarifaNoche.toFixed(2)}/noche)`;
        }
      }
    }
  }

  return {
    tarifaNoche: Math.round(tarifaNoche * 100) / 100,
    totalNoches: Math.round(tarifaNoche * nNoches * 100) / 100,
    precioBaseNoche: Math.round(baseNoche * 100) / 100,
    etiquetaRegla: etiqueta,
    modoTemporada: modo,
    esAjusteTemporada
  };
}

/**
 * Calcula la tarifa oficial de estadías por Momento:
 *  - Hasta 1 hora: $12.00
 *  - De 2 horas (máximo 3 horas): $15.00
 */
function calcularTarifaMomento(horaEntradaStr, horaRetiroStr, horasDirectas = null) {
  const precio1h = (typeof TARIFAS_MOMENTOS_HOTEL_NORTE !== 'undefined' && TARIFAS_MOMENTOS_HOTEL_NORTE.unaHora) ? Number(TARIFAS_MOMENTOS_HOTEL_NORTE.unaHora) : 12;
  const precio23h = (typeof TARIFAS_MOMENTOS_HOTEL_NORTE !== 'undefined' && TARIFAS_MOMENTOS_HOTEL_NORTE.dosATresHoras) ? Number(TARIFAS_MOMENTOS_HOTEL_NORTE.dosATresHoras) : 15;

  if (horasDirectas !== null && horasDirectas !== undefined) {
    const h = Math.max(1, Number(horasDirectas) || 1);
    const monto = h <= 1 ? precio1h : precio23h;
    return {
      monto,
      horas: h,
      minutos: h * 60,
      excedeMaximo: h > 3,
      etiqueta: h <= 1 ? `1 hora ($${precio1h.toFixed(2)})` : `${h} horas ($${precio23h.toFixed(2)})`
    };
  }

  const parseMin = (s) => {
    const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  };
  const mIni = parseMin(horaEntradaStr);
  const mFin = parseMin(horaRetiroStr);
  if (mIni === null || mFin === null || mFin <= mIni) {
    return { monto: precio23h, horas: 2, minutos: 120, excedeMaximo: false, etiqueta: `2 a 3 horas ($${precio23h.toFixed(2)})` };
  }
  const diffMin = mFin - mIni;
  const horasAprox = Math.round((diffMin / 60) * 10) / 10;
  const esUnaHora = diffMin <= 65;
  const monto = esUnaHora ? precio1h : precio23h;
  return {
    monto,
    horas: horasAprox,
    minutos: diffMin,
    excedeMaximo: diffMin > 185,
    etiqueta: esUnaHora ? `Hasta 1 hora ($${precio1h.toFixed(2)})` : `${horasAprox}h ($${precio23h.toFixed(2)})`
  };
}

/**
 * Política oficial de Hotel Norte para ingresos de madrugada / anticipados:
 *  - 00:00 a 03:59: Tarifa completa normal (0% recargo) y salida HOY al mediodía (12:00 PM).
 *  - 04:00 a 05:59: +50% adicional sobre 1 noche (ej. $20 -> $30) y salida mañana 12:00 PM
 *                   (opcionalmente puede elegirse "hoy_mediodia" sin recargo).
 *  - 06:00 a 07:59: +25% (cuarta parte) adicional sobre 1 noche (ej. $20 -> $25) y salida mañana 12:00 PM
 *                   (opcionalmente puede elegirse "hoy_mediodia" sin recargo).
 *  - 08:00 a 23:59: Ingreso normal sin valor adicional (0% recargo) y salida al día siguiente 12:00 PM.
 */
function calcularPoliticaMadrugada(horaStr, tarifaBaseNoche = 0, noches = 1, fechaIngreso = (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : ''), opcionMadrugada = null) {
  const nochesClean = Math.max(1, Math.min(60, parseInt(noches, 10) || 1));
  const tarifaBase = Math.max(0, Number(tarifaBaseNoche || 0));
  const fechaBase = fechaIngreso || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '');

  const m = String(horaStr || '').trim().match(/^(\d{1,2}):(\d{2})/);
  const hh = m ? parseInt(m[1], 10) : 12;
  const mm = m ? parseInt(m[2], 10) : 0;
  const minutos = (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) ? (hh * 60 + mm) : (12 * 60);

  const calcFecha = (dias) => (typeof sumarDiasISO === 'function' && fechaBase ? sumarDiasISO(fechaBase, dias) : fechaBase);
  const fmtCorta = (iso) => (typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(iso) : iso);

  // Franja 1: 00:00 – 03:59 (hasta las 3:59 AM) -> tarifa normal completa, salida hoy al mediodía (para 1 noche)
  if (minutos < 240) {
    const diasSalida = Math.max(0, nochesClean - 1);
    const fechaSalida = calcFecha(diasSalida);
    const totalSugerido = Math.round(tarifaBase * nochesClean * 100) / 100;
    return {
      franja: 'madrugada_00_03',
      modalidad: 'hoy_mediodia',
      esMadrugada: true,
      permiteElegirModalidad: false,
      porcentajeRecargo: 0,
      recargoAdicional: 0,
      totalSugerido,
      salidaMediodiaMismoDia: true,
      diasHastaSalida: diasSalida,
      fechaSalida,
      etiquetaSalida: nochesClean === 1 ? 'Hoy · 12:00 PM' : `${fmtCorta(fechaSalida)} · 12:00 PM`,
      tituloPolitica: 'Ingreso de Madrugada (00:00 – 03:59)',
      descripcionPolitica: 'Tarifa completa normal sin recargo · Salida normal al mediodía (12:00 PM).'
    };
  }

  // Franja 2: 04:00 – 05:59 -> +50% adicional sobre 1 noche y salida al día siguiente mediodía
  if (minutos >= 240 && minutos < 360) {
    const modalidad = opcionMadrugada === 'hoy_mediodia' ? 'hoy_mediodia' : 'dia_siguiente';
    if (modalidad === 'hoy_mediodia') {
      const diasSalida = Math.max(0, nochesClean - 1);
      const fechaSalida = calcFecha(diasSalida);
      const totalSugerido = Math.round(tarifaBase * nochesClean * 100) / 100;
      return {
        franja: 'madrugada_04_06',
        modalidad: 'hoy_mediodia',
        esMadrugada: true,
        permiteElegirModalidad: true,
        porcentajeRecargo: 0,
        recargoAdicional: 0,
        totalSugerido,
        salidaMediodiaMismoDia: true,
        diasHastaSalida: diasSalida,
        fechaSalida,
        etiquetaSalida: nochesClean === 1 ? 'Hoy · 12:00 PM' : `${fmtCorta(fechaSalida)} · 12:00 PM`,
        tituloPolitica: 'Ingreso de Madrugada (04:00 – 05:59) · Salida Hoy 12:00 PM',
        descripcionPolitica: 'Tarifa normal sin adicional · El huésped se retira hoy al mediodía (12:00 PM).'
      };
    }
    const recargoAdicional = Math.round(tarifaBase * 0.50 * 100) / 100;
    const totalSugerido = Math.round((tarifaBase * nochesClean + recargoAdicional) * 100) / 100;
    const fechaSalida = calcFecha(nochesClean);
    return {
      franja: 'madrugada_04_06',
      modalidad: 'dia_siguiente',
      esMadrugada: true,
      permiteElegirModalidad: true,
      porcentajeRecargo: 50,
      recargoAdicional,
      totalSugerido,
      salidaMediodiaMismoDia: false,
      diasHastaSalida: nochesClean,
      fechaSalida,
      etiquetaSalida: `${fmtCorta(fechaSalida)} · 12:00 PM`,
      tituloPolitica: 'Ingreso de Madrugada (04:00 – 05:59) · +50% Adicional',
      descripcionPolitica: `Se cobra 50% adicional sobre 1 noche (+$${recargoAdicional.toFixed(2)}) · Pasa todo el día y sale al día siguiente al mediodía (12:00 PM).`
    };
  }

  // Franja 3: 06:00 – 07:59 -> +25% (cuarta parte) adicional sobre 1 noche y salida al día siguiente mediodía
  if (minutos >= 360 && minutos < 480) {
    const modalidad = opcionMadrugada === 'hoy_mediodia' ? 'hoy_mediodia' : 'dia_siguiente';
    if (modalidad === 'hoy_mediodia') {
      const diasSalida = Math.max(0, nochesClean - 1);
      const fechaSalida = calcFecha(diasSalida);
      const totalSugerido = Math.round(tarifaBase * nochesClean * 100) / 100;
      return {
        franja: 'madrugada_06_08',
        modalidad: 'hoy_mediodia',
        esMadrugada: true,
        permiteElegirModalidad: true,
        porcentajeRecargo: 0,
        recargoAdicional: 0,
        totalSugerido,
        salidaMediodiaMismoDia: true,
        diasHastaSalida: diasSalida,
        fechaSalida,
        etiquetaSalida: nochesClean === 1 ? 'Hoy · 12:00 PM' : `${fmtCorta(fechaSalida)} · 12:00 PM`,
        tituloPolitica: 'Ingreso Anticipado (06:00 – 07:59) · Salida Hoy 12:00 PM',
        descripcionPolitica: 'Tarifa normal sin adicional · El huésped se retira hoy al mediodía (12:00 PM).'
      };
    }
    const recargoAdicional = Math.round(tarifaBase * 0.25 * 100) / 100;
    const totalSugerido = Math.round((tarifaBase * nochesClean + recargoAdicional) * 100) / 100;
    const fechaSalida = calcFecha(nochesClean);
    return {
      franja: 'madrugada_06_08',
      modalidad: 'dia_siguiente',
      esMadrugada: true,
      permiteElegirModalidad: true,
      porcentajeRecargo: 25,
      recargoAdicional,
      totalSugerido,
      salidaMediodiaMismoDia: false,
      diasHastaSalida: nochesClean,
      fechaSalida,
      etiquetaSalida: `${fmtCorta(fechaSalida)} · 12:00 PM`,
      tituloPolitica: 'Ingreso Anticipado (06:00 – 07:59) · +25% (¼ de Noche)',
      descripcionPolitica: `Se cobra la cuarta parte (+25%, +$${recargoAdicional.toFixed(2)}) como valor adicional · Sale al día siguiente al mediodía (12:00 PM).`
    };
  }

  // Franja 4: 08:00 – 23:59 -> Ingreso normal sin valor adicional
  const fechaSalida = calcFecha(nochesClean);
  const totalSugerido = Math.round(tarifaBase * nochesClean * 100) / 100;
  return {
    franja: 'normal',
    modalidad: 'normal',
    esMadrugada: false,
    permiteElegirModalidad: false,
    porcentajeRecargo: 0,
    recargoAdicional: 0,
    totalSugerido,
    salidaMediodiaMismoDia: false,
    diasHastaSalida: nochesClean,
    fechaSalida,
    etiquetaSalida: fmtCorta(fechaSalida),
    tituloPolitica: '',
    descripcionPolitica: ''
  };
}

/**
 * Determina si una habitación ocupada requiere "Verificación de Mediodía (12:00 PM)".
 * Regla oficial hotelera:
 *  - Solo aplica en la fecha actual (HOY) y después de las 12:00 PM.
 *  - Aplica a estadías por noche (no Momentos) cuyo ingreso fue un DÍA ANTERIOR (fechaIngreso < FECHA_HOY)
 *    y cuya salida corresponde a hoy o ya venció (fechaSalida <= FECHA_HOY).
 *  - También aplica a ingresos de MADRUGADA (00:00–03:59 o salida hoy 12:00 PM) con salidaMediodiaMismoDia === true
 *    cuya fechaSalida === FECHA_HOY.
 *  - Un huésped que ingresó HOY desde las 08:00 AM (o de 04:00–07:59 con recargo hasta mañana) tiene salida mañana
 *    y nunca dispara verificación de mediodía hoy.
 */
function esPendienteVerificacionMediodia(hab, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!hab || hab.estado !== 'ocupada' || hab.esMomento) return false;
  if (fechaRef !== FECHA_HOY) return false;
  if (typeof esPost12PM === 'function' && !esPost12PM()) return false;
  const fIng = String(hab.fechaIngreso || '').trim();
  const fSal = String(hab.fechaSalida || '').trim();
  if (hab.salidaMediodiaMismoDia && fSal && fSal <= FECHA_HOY) return true;
  if (fIng && fIng >= FECHA_HOY) return false;
  if (fSal) return fSal <= FECHA_HOY;
  return Boolean(hab.venceHoy && fIng && fIng < FECHA_HOY);
}

/**
 * Verifica sin crear días vacíos en registrosDiarios si una habitación está
 * reservada u ocupada el día siguiente a fechaRef (ej. libre hoy, reservada mañana).
 */
function verificarDisponibilidadMananaHab(habId, fechaRef = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  const idNum = Number(habId);
  const fechaBase = String(fechaRef || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '')).slice(0, 10);
  const fechaManana = typeof sumarDiasISO === 'function'
    ? sumarDiasISO(fechaBase, 1)
    : (typeof nextDay === 'function' ? nextDay(fechaBase) : fechaBase);

  const libreRes = {
    bloqueada: false,
    fechaManana,
    estado: 'libre',
    huesped: '',
    origenBooking: false,
    motivoCorto: '',
    motivoDetalle: ''
  };

  if (!fechaManana || typeof registrosDiarios !== 'object' || !registrosDiarios) return libreRes;
  const listaManana = registrosDiarios[fechaManana];
  if (!Array.isArray(listaManana)) return libreRes;

  const habManana = listaManana.find(x => Number(x.id) === idNum);
  if (!habManana || (habManana.estado !== 'reservada' && habManana.estado !== 'ocupada')) {
    return libreRes;
  }

  const nom = habManana.huesped?.nombre || (habManana.origenBooking ? 'Reserva Booking' : 'Otro huésped');
  const etqEst = habManana.estado === 'reservada' ? 'Reservada' : 'Ocupada';
  const fFmt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fechaManana) : fechaManana;

  return {
    bloqueada: true,
    fechaManana,
    estado: habManana.estado,
    huesped: nom,
    origenBooking: Boolean(habManana.origenBooking),
    motivoCorto: 'No disponible mañana',
    motivoDetalle: `${etqEst} mañana (${fFmt}) a nombre de ${nom}`
  };
}

/**
 * Verifica sin mutar registrosDiarios si una habitación tiene algún conflicto
 * (ocupada o reservada) en el rango [fechaInicio + desdeDiaOffset, fechaInicio + noches - 1].
 */
function verificarConflictosRangoHab(habId, fechaInicio, noches = 1, desdeDiaOffset = 0) {
  const idNum = Number(habId);
  const totalNoches = Math.max(1, Math.min(60, parseInt(noches, 10) || 1));
  const fechaBase = String(fechaInicio || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '')).slice(0, 10);
  if (!fechaBase || typeof registrosDiarios !== 'object' || !registrosDiarios) {
    return { disponible: true, conflicto: null };
  }

  for (let d = Math.max(0, Number(desdeDiaOffset) || 0); d < totalNoches; d++) {
    const fDia = typeof sumarDiasISO === 'function' ? sumarDiasISO(fechaBase, d) : fechaBase;
    const listaDia = registrosDiarios[fDia];
    if (!Array.isArray(listaDia)) continue;
    const habDia = listaDia.find(x => Number(x.id) === idNum);
    if (habDia && (habDia.estado === 'ocupada' || habDia.estado === 'reservada')) {
      const nom = habDia.huesped?.nombre || (habDia.origenBooking ? 'Reserva Booking' : 'Otro huésped');
      const etq = habDia.estado === 'reservada' ? 'Reservada' : 'Ocupada';
      const fFmt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fDia) : fDia;
      return {
        disponible: false,
        conflicto: {
          fecha: fDia,
          fechaFmt: fFmt,
          estado: habDia.estado,
          huesped: nom,
          motivo: `Hab #${habDia.numero} ${etq.toLowerCase()} el ${fFmt} (${nom})`
        }
      };
    }
  }
  return { disponible: true, conflicto: null };
}

function obtenerToallasDia(hab, fechaStr) {
  if (!hab) return 0;
  const mapa = hab.toallasPorDia;
  if (mapa && typeof mapa === 'object' && Object.prototype.hasOwnProperty.call(mapa, fechaStr)) {
    return Number(mapa[fechaStr] || 0);
  }
  return Number(hab.toallas || 0);
}

function obtenerRegistrosLinkedEstancia(habRef) {
  const vinculados = [];
  if (!habRef || typeof registrosDiarios !== 'object') return vinculados;
  const estId = habRef.estanciaId;
  for (const [fecha, lista] of Object.entries(registrosDiarios)) {
    if (!Array.isArray(lista)) continue;
    const item = lista.find(x => x.id === habRef.id && x.huesped && (
      (estId && x.estanciaId === estId) || (!estId && fecha === fechaSeleccionada)
    ));
    if (item) {
      vinculados.push({ fecha, hab: item });
    }
  }
  return vinculados;
}

function actualizarToallasDia(habId, fechaStr, nuevoValor, silencioso = false) {
  const parsed = parseInt(nuevoValor, 10);
  const cant = Math.max(0, Math.min(20, isNaN(parsed) ? 0 : parsed));
  const habsDia = obtenerHabitacionesDia(fechaStr);
  const hab = habsDia.find(x => x.id === Number(habId));
  if (!hab || !hab.huesped) return cant;

  if (!hab.toallasPorDia || typeof hab.toallasPorDia !== 'object') {
    hab.toallasPorDia = {};
  }
  hab.toallasPorDia[fechaStr] = cant;
  hab.toallas = cant;

  if (typeof registrarCambioHabitacion === 'function' && !silencioso) {
    registrarCambioHabitacion(hab, 'TOALLAS', `Toallas (${fechaStr}): ${cant}`);
  }

  // Sincronizar el mapa histórico de toallas por día con el resto de días de la misma estadía
  const vinculados = obtenerRegistrosLinkedEstancia(hab);
  vinculados.forEach(({ fecha, hab: hDia }) => {
    hDia.toallasPorDia = { ...hab.toallasPorDia };
    hDia.modificadoPor = hab.modificadoPor || null;
    hDia.horaModificacion = hab.horaModificacion || null;
    hDia.fechaModificacion = hab.fechaModificacion || null;
    hDia.historialCambios = [...(hab.historialCambios || [])];
    if (fecha === fechaStr) {
      hDia.toallas = cant;
    }
  });

  if (typeof registrarAccion === 'function' && !silencioso) {
    registrarAccion(
      'TOALLAS POR DÍA',
      `Hab #${hab.numero} (${formatearFechaCortaDMY(fechaStr)}): dotación de toallas actualizada a ${cant}`,
      hab.numero
    );
  }

  guardarStorage('registros_diarios', registrosDiarios, true);

  if (habitacionSeleccionada && habitacionSeleccionada.id === hab.id) {
    const inpDet = document.getElementById('det-toallas-hoy-input');
    if (inpDet) inpDet.value = cant;
    const dotDet = document.getElementById('det-dotacion');
    if (dotDet) dotDet.innerText = `${hab.controles || 0} ctrl · ${cant} toa`;
    const histEl = document.getElementById('det-toallas-historial');
    if (histEl) histEl.innerText = formatearHistorialToallas(hab.toallasPorDia);
  }

  if (typeof renderCuadrados === 'function' && !silencioso) {
    renderCuadrados();
  }
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function' && !silencioso) {
    renderTablaHojaRegistro();
  }

  return cant;
}

function formatearHistorialToallas(mapaToallas) {
  if (!mapaToallas || typeof mapaToallas !== 'object') return 'Sin registros diarios';
  const fechas = Object.keys(mapaToallas).sort();
  if (fechas.length === 0) return 'Sin registros diarios';
  return 'Registro diario: ' + fechas.map(f => `${formatearFechaCortaDMY(f)}: ${mapaToallas[f]} toa`).join(' · ');
}

function sincronizarEstanciaMultiDia(habOrigen, fechaInicio, noches) {
  const totalNoches = Math.max(1, Math.min(60, parseInt(noches, 10) || 1));
  if (!habOrigen.estanciaId) {
    habOrigen.estanciaId = 'EST-' + habOrigen.id + '-' + Date.now().toString(36);
  }
  const esSalidaMismoDia = Boolean(habOrigen.salidaMediodiaMismoDia);
  const diasHastaSalida = habOrigen.esMomento ? 0 : (esSalidaMismoDia ? Math.max(0, totalNoches - 1) : totalNoches);
  const diasBloqueados = habOrigen.esMomento ? 1 : (esSalidaMismoDia ? Math.max(1, totalNoches - 1) : totalNoches);

  habOrigen.noches = totalNoches;
  habOrigen.fechaIngreso = fechaInicio;
  habOrigen.fechaSalida = sumarDiasISO(fechaInicio, diasHastaSalida);
  habOrigen.esContinuacionEstancia = false;
  habOrigen.venceHoy = Boolean(esSalidaMismoDia && diasHastaSalida === 0);

  if (!habOrigen.toallasPorDia || typeof habOrigen.toallasPorDia !== 'object') {
    habOrigen.toallasPorDia = {};
  }
  if (habOrigen.estado === 'ocupada' && !Object.prototype.hasOwnProperty.call(habOrigen.toallasPorDia, fechaInicio)) {
    habOrigen.toallasPorDia[fechaInicio] = Number(habOrigen.toallas || 0);
  }

  for (let i = 1; i < diasBloqueados; i++) {
    const fDia = sumarDiasISO(fechaInicio, i);
    const habsDia = obtenerHabitacionesDia(fDia);
    const hDia = habsDia.find(x => x.id === habOrigen.id);
    if (!hDia) continue;

    if (habOrigen.estado === 'ocupada' && !Object.prototype.hasOwnProperty.call(habOrigen.toallasPorDia, fDia)) {
      habOrigen.toallasPorDia[fDia] = Number(habOrigen.toallas || 0);
    }

    hDia.estado = habOrigen.estado;
    hDia.esContinuacionEstancia = true;
    hDia.estanciaId = habOrigen.estanciaId;
    hDia.venceHoy = (fDia >= habOrigen.fechaSalida);
    hDia.noches = totalNoches;
    hDia.fechaIngreso = habOrigen.fechaIngreso;
    hDia.fechaSalida = habOrigen.fechaSalida;
    hDia.politicaMadrugada = habOrigen.politicaMadrugada || 'normal';
    hDia.porcentajeRecargoMadrugada = Number(habOrigen.porcentajeRecargoMadrugada || 0);
    hDia.recargoMadrugada = Number(habOrigen.recargoMadrugada || 0);
    hDia.salidaMediodiaMismoDia = Boolean(habOrigen.salidaMediodiaMismoDia);
    hDia.huesped = habOrigen.huesped ? { ...habOrigen.huesped } : null;
    hDia.adultos = habOrigen.adultos;
    hDia.ninos = habOrigen.ninos;
    hDia.numHuespedes = habOrigen.numHuespedes;
    hDia.detallePersonas = habOrigen.detallePersonas || '';
    hDia.tarifaCobrada = habOrigen.tarifaCobrada ?? null;
    hDia.totalEstadia = habOrigen.totalEstadia ?? null;
    hDia.noAseo = Boolean(habOrigen.noAseo);
    hDia.noLlegoADormir = Boolean(habOrigen.noLlegoADormir);
    hDia.estadoRevisionAusencia = habOrigen.estadoRevisionAusencia || '';
    hDia.vieneConCarro = Boolean(habOrigen.vieneConCarro);
    hDia.placa = habOrigen.placa || '';
    hDia.observacionesHuesped = habOrigen.observacionesHuesped || '';
    hDia.controles = habOrigen.controles;
    hDia.toallas = habOrigen.toallasPorDia[fDia] ?? habOrigen.toallas ?? 0;
    hDia.toallasPorDia = { ...habOrigen.toallasPorDia };
    hDia.pagado = habOrigen.pagado;
    hDia.debito = habOrigen.debito;
    hDia.metodoPago = habOrigen.metodoPago;
    hDia.registradoPor = habOrigen.registradoPor;
    hDia.modificadoPor = habOrigen.modificadoPor || null;
    hDia.horaModificacion = habOrigen.horaModificacion || null;
    hDia.fechaModificacion = habOrigen.fechaModificacion || null;
    hDia.turnoRegistro = habOrigen.turnoRegistro;
    hDia.horaRegistro = habOrigen.horaRegistro;
    hDia.horaEntrada = habOrigen.horaEntrada;
    hDia.horaPago = habOrigen.horaPago;
    hDia.cargosBar = [...(habOrigen.cargosBar || [])];
    hDia.cargosLavanderia = [...(habOrigen.cargosLavanderia || [])];
    hDia.cargosPrestamo = [...(habOrigen.cargosPrestamo || [])];
    hDia.reembolsos = [...(habOrigen.reembolsos || [])];
    hDia.totalReembolsado = Number(habOrigen.totalReembolsado || 0);
    hDia.ajustesCambioHab = [...(habOrigen.ajustesCambioHab || [])];
    hDia.totalAjustesCambio = Number(habOrigen.totalAjustesCambio || 0);
    hDia.historialCambios = [...(habOrigen.historialCambios || [])];
    hDia.modoFactura = habOrigen.modoFactura;
    hDia.datosFactura = habOrigen.datosFactura ? { ...habOrigen.datosFactura } : null;
    hDia.facturaEmitida = habOrigen.facturaEmitida ? { ...habOrigen.facturaEmitida } : null;
    hDia.codigoBooking = habOrigen.codigoBooking || null;
    hDia.origenBooking = Boolean(habOrigen.origenBooking);
    hDia.esRegistroGrupal = Boolean(habOrigen.esRegistroGrupal);
    hDia.grupoId = habOrigen.grupoId || null;
    hDia.grupoTotalHabitaciones = Number(habOrigen.grupoTotalHabitaciones || 0);
    hDia.grupoHabitaciones = Array.isArray(habOrigen.grupoHabitaciones) ? [...habOrigen.grupoHabitaciones] : [];
  }
}

function liberarDiasFuturosEstancia(habRef, desdeFechaExclusiva) {
  if (!habRef || !habRef.estanciaId) return;
  for (const [fecha, lista] of Object.entries(registrosDiarios)) {
    if (fecha <= desdeFechaExclusiva || !Array.isArray(lista)) continue;
    const hDia = lista.find(x => x.id === habRef.id && x.estanciaId === habRef.estanciaId);
    if (hDia) {
      hDia.estado = 'libre';
      hDia.esContinuacionEstancia = false;
      hDia.estanciaId = null;
      hDia.huesped = null;
      hDia.noches = 1;
      hDia.fechaIngreso = fecha;
      hDia.fechaSalida = nextDay(fecha);
      hDia.adultos = hDia.capacidad || 1;
      hDia.ninos = 0;
      hDia.detallePersonas = '';
      hDia.tarifaCobrada = null;
      hDia.totalEstadia = null;
      hDia.noAseo = false;
      hDia.noLlegoADormir = false;
      hDia.estadoRevisionAusencia = '';
      hDia.vieneConCarro = false;
      hDia.placa = '';
      hDia.observacionesHuesped = '';
      hDia.controles = 0;
      hDia.toallas = 0;
      hDia.toallasPorDia = {};
      hDia.pagado = 0;
      hDia.debito = 0;
      hDia.horaEntrada = null;
      hDia.horaRegistro = null;
      hDia.horaPago = null;
      hDia.horaSalida = null;
      hDia.cargosBar = [];
      hDia.cargosLavanderia = [];
      hDia.cargosPrestamo = [];
      hDia.reembolsos = [];
      hDia.totalReembolsado = 0;
      hDia.ajustesCambioHab = [];
      hDia.totalAjustesCambio = 0;
      hDia.registradoPor = null;
      hDia.venceHoy = false;
      hDia.politicaMadrugada = 'normal';
      hDia.porcentajeRecargoMadrugada = 0;
      hDia.recargoMadrugada = 0;
      hDia.salidaMediodiaMismoDia = false;
      hDia.esRegistroGrupal = false;
      hDia.grupoId = null;
      hDia.grupoTotalHabitaciones = 0;
      hDia.grupoHabitaciones = [];
    }
  }
}
