/* ==========================================================================
   HOTEL NORTE — CONTROL DE CAJA FÍSICA ÚNICA ($250 FIJO) Y RESUMEN DIARIO
   Archivo: src/modules/shifts/cashbox-service.js
   Físicamente existe UNA sola caja ($250.00 base fija), dividida contablemente
   en Hospedaje (Hotel) y Bar para claridad contable diaria sin incongruencias.
   ========================================================================== */

function convertirHoraAFechaTs(valor, fechaBaseCorte = (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY)) {
  if (!valor) return 0;
  const texto = String(valor).trim();
  const tsDirecto = new Date(texto).getTime();
  if (Number.isFinite(tsDirecto) && /[-T/]/.test(texto)) return tsDirecto;
  const hora = texto.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!hora) return 0;
  let hh = parseInt(hora[1], 10);
  if (/p\.?\s*m/i.test(texto) && hh < 12) hh += 12;
  if (/a\.?\s*m/i.test(texto) && hh === 12) hh = 0;
  return new Date(`${fechaBaseCorte}T${String(hh).padStart(2, '0')}:${hora[2]}:${hora[3] || '00'}`).getTime();
}

function _round2Caja(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

function obtenerFondoFijoCajaUnica() {
  const fondoHotel = Number(configCajas?.fondoFijoHospedaje ?? 200.00);
  const fondoBar = Number(configCajas?.fondoFijoBar ?? 50.00);
  const fondoTotal = _round2Caja(fondoHotel + fondoBar);
  return { fondoTotal, fondoHotel, fondoBar };
}

function _extraerFechaLocalDeRegistroCaja(isoOrDateStr) {
  if (!isoOrDateStr) return '';
  const s = String(isoOrDateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime()) && typeof obtenerFechaLocalISO === 'function') {
    return obtenerFechaLocalISO(d);
  }
  return s.slice(0, 10);
}

/**
 * Garantiza que sesionActiva pertenezca al día operativo actual (FECHA_HOY).
 * Si quedó una sesión abierta de un día anterior (ej. 24 Nov -> 25 Nov),
 * archiva automáticamente el resumen del día previo en turnosHistoricos y reinicia
 * en $0.00 los acumuladores diarios para evitar incongruencias entre fechas.
 */
function asegurarSesionActivaDelDiaActual(fechaHoyOverride = null) {
  if (typeof sesionActiva === 'undefined' || !sesionActiva || !sesionActiva.empleado) return false;
  const hoyStr = fechaHoyOverride || (typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY);
  const fechaSesion = sesionActiva.fechaOperativa
    || _extraerFechaLocalDeRegistroCaja(sesionActiva.horaInicio)
    || hoyStr;

  if (fechaSesion === hoyStr) {
    sesionActiva.fechaOperativa = hoyStr;
    return false;
  }

  // Archivar automáticamente los movimientos del día anterior si hubo actividad real
  const tieneMovimientosPrev =
    (Array.isArray(sesionActiva.registros) && sesionActiva.registros.length > 0) ||
    (Array.isArray(sesionActiva.gastosTurno) && sesionActiva.gastosTurno.length > 0) ||
    (Array.isArray(sesionActiva.retirosAdmin) && sesionActiva.retirosAdmin.length > 0) ||
    Math.abs(Number(sesionActiva.totalPagado || 0)) > 0.001 ||
    Math.abs(Number(sesionActiva.recaudadoEfectivoHospedaje || 0)) > 0.001 ||
    Math.abs(Number(sesionActiva.recaudadoEfectivoBar || 0)) > 0.001;

  if (tieneMovimientosPrev && typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    const idAuto = sesionActiva.idTurno || ('TUR-' + fechaSesion.replace(/-/g, '') + '-AUTO');
    const yaExiste = turnosHistoricos.some(t => String(t.id) === String(idAuto));
    if (!yaExiste) {
      const { fondoHotel, fondoBar } = obtenerFondoFijoCajaUnica();
      const recH = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
      const recB = Number(sesionActiva.recaudadoEfectivoBar || 0);
      const espH = _round2Caja(fondoHotel + recH);
      const espB = _round2Caja(fondoBar + recB);
      const retH = Math.max(0, _round2Caja(espH - fondoHotel));
      const retB = Math.max(0, _round2Caja(espB - fondoBar));
      const quedH = Math.max(0, Math.min(espH, fondoHotel));
      const quedB = Math.max(0, Math.min(espB, fondoBar));

      turnosHistoricos.unshift({
        id: idAuto,
        empleado: sesionActiva.empleado.nombre || 'Recepción',
        cargo: sesionActiva.empleado.cargo || 'Recepcionista',
        turno: sesionActiva.turno || 'Cierre Automático Diario',
        horaInicio: sesionActiva.horaInicio || `${fechaSesion}T00:00:00.000Z`,
        horaFin: `${fechaSesion}T23:59:59.000Z`,
        cajaHospedaje: {
          fondoBase: fondoHotel,
          recaudadoEfectivo: recH,
          totalEsperadoGaveta: espH,
          conteoFisico: Math.max(0, espH),
          diferencia: 0,
          retiroAdministradora: retH,
          fondoRemanenteGaveta: quedH,
          transferencias: Number(sesionActiva.recaudadoTransferenciaHospedaje || 0),
          datafono: Number(sesionActiva.recaudadoDatafonoHospedaje || 0)
        },
        cajaBar: {
          fondoBase: fondoBar,
          recaudadoEfectivo: recB,
          totalEsperadoGaveta: espB,
          conteoFisico: Math.max(0, espB),
          diferencia: 0,
          retiroAdministradora: retB,
          fondoRemanenteGaveta: quedB,
          transferencias: Number(sesionActiva.recaudadoTransferenciaBar || 0),
          datafono: Number(sesionActiva.recaudadoDatafonoBar || 0)
        },
        retiroTotalAdministradora: _round2Caja(retH + retB),
        fondosFijosRemanentesHotel: _round2Caja(quedH + quedB),
        totalPagado: Math.max(0, Number(sesionActiva.totalPagado || 0)),
        totalEfectivo: Math.max(0, _round2Caja(espH + espB)),
        totalTransferencia: Math.max(0, Number(sesionActiva.totalTransferencia || 0)),
        totalDatafono: Math.max(0, Number(sesionActiva.totalDatafono || 0)),
        totalDebito: Math.max(0, Number(sesionActiva.totalDebito || 0)),
        registros: Array.isArray(sesionActiva.registros) ? [...sesionActiva.registros] : []
      });
      if (typeof guardarStorage === 'function') {
        guardarStorage('turnos_historicos', turnosHistoricos, true);
      }
    }
  }

  // Reiniciar los contadores diarios para el nuevo día (caja física única vuelve a $250.00 base)
  const { fondoHotel, fondoBar } = obtenerFondoFijoCajaUnica();
  sesionActiva.idTurno = 'TUR-' + Date.now().toString().slice(-6);
  sesionActiva.fechaOperativa = hoyStr;
  sesionActiva.horaInicio = new Date().toISOString();
  sesionActiva.registros = [];
  sesionActiva.gastosTurno = [];
  sesionActiva.reembolsosTurno = [];
  sesionActiva.retirosAdmin = [];
  sesionActiva.fondoInicialHospedaje = fondoHotel;
  sesionActiva.fondoInicialBar = fondoBar;
  sesionActiva.recaudadoEfectivoHospedaje = 0;
  sesionActiva.recaudadoTransferenciaHospedaje = 0;
  sesionActiva.recaudadoDatafonoHospedaje = 0;
  sesionActiva.recaudadoEfectivoBar = 0;
  sesionActiva.recaudadoTransferenciaBar = 0;
  sesionActiva.recaudadoDatafonoBar = 0;
  sesionActiva.totalGastosHospedaje = 0;
  sesionActiva.totalGastosBar = 0;
  sesionActiva.totalAnticipos = 0;
  sesionActiva.totalReembolsos = 0;
  sesionActiva.totalPagado = 0;
  sesionActiva.totalEfectivo = 0;
  sesionActiva.totalTransferencia = 0;
  sesionActiva.totalDatafono = 0;
  sesionActiva.totalDebito = 0;

  if (typeof guardarStorage === 'function') {
    guardarStorage('sesion_activa', sesionActiva, true);
  }
  return true;
}

/**
 * MOTOR CONTABLE DIARIO ÚNICO (Fuente de verdad absoluta por fecha).
 * Calcula sin mutar registrosDiarios:
 *  - Habitaciones rentadas / ocupadas, reservas y total de huéspedes (adultos + niños) del día
 *  - Recaudado real de Hospedaje del día (efectivo y digital, sin duplicar Bar ni días previos)
 *  - Ventas y cobros reales del Bar del día
 *  - Por Cobrar real del día (coincide exacto con las tarjetas del día)
 *  - Gastos, Anticipos, Préstamos, Reembolsos y Retiros de Administradora del día
 *  - Caja Física Única ($250.00 base fija + neto efectivo diario), dividida contablemente en Hotel + Bar
 */
function calcularResumenDiarioHotel(fechaStr = null) {
  const fecha = String(fechaStr || (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY) || FECHA_HOY).slice(0, 10);
  const { fondoTotal, fondoHotel, fondoBar } = obtenerFondoFijoCajaUnica();

  let hospedajeEfectivo = 0;
  let hospedajeDigital = 0;
  let porCobrarDia = 0;
  let prestamosCajaDia = 0;
  let reembolsosDia = 0;
  let totalAdultos = 0;
  let totalNinos = 0;
  let totalEstanciasDia = 0;
  let habitacionesReservadasDia = 0;

  const habsRentadasSet = new Set();
  const habitacionesListado = [];
  const prestIds = new Set();
  const reemIds = new Set();

  const acumularPrestamosYReembolsos = (obj) => {
    if (!obj) return;
    if (Array.isArray(obj.cargosPrestamo)) {
      obj.cargosPrestamo.forEach(p => {
        if (!p) return;
        const pid = p.id || `${p.fecha || ''}-${p.hora || ''}-${p.monto || 0}`;
        if (prestIds.has(pid)) return;
        const fP = String(p.fecha || fecha).slice(0, 10);
        if (fP === fecha && p.descontadoCaja !== false) {
          prestIds.add(pid);
          prestamosCajaDia = _round2Caja(prestamosCajaDia + Math.max(0, Number(p.monto || 0)));
        }
      });
    }
    if (Array.isArray(obj.reembolsos)) {
      obj.reembolsos.forEach(r => {
        if (!r) return;
        const rid = r.id || `${r.fecha || ''}-${r.hora || ''}-${r.monto || 0}`;
        if (reemIds.has(rid)) return;
        const fR = String(r.fecha || fecha).slice(0, 10);
        if (fR === fecha) {
          reemIds.add(rid);
          reembolsosDia = _round2Caja(reembolsosDia + Math.max(0, Number(r.monto || 0)));
        }
      });
    }
  };

  const calcularBarPagadoEnObjetoHab = (obj) => {
    if (!obj || !Array.isArray(obj.cargosBar)) return 0;
    return obj.cargosBar.reduce((s, c) => {
      if (!c || c.estadoPago !== 'pagado') return s;
      const val = Number(c.montoPagado !== undefined ? c.montoPagado : c.total) || 0;
      return _round2Caja(s + Math.max(0, val));
    }, 0);
  };

  const _esMadrugadaPre3AMCaja = (obj) => {
    if (!obj || obj.esMomento) return false;
    if (obj.salidaMediodiaMismoDia || obj.politicaMadrugada === 'hoy_mediodia') return true;
    const hStr = String(obj.horaEntrada || obj.horaRegistro || '');
    const m = hStr.match(/^(\d{1,2}):(\d{2})/);
    return Boolean(m && parseInt(m[1], 10) >= 0 && parseInt(m[1], 10) < 3);
  };

  const listaDia = (typeof registrosDiarios === 'object' && registrosDiarios && Array.isArray(registrosDiarios[fecha]))
    ? registrosDiarios[fecha]
    : [];

  const fechaDiaSiguiente = (() => {
    const p = String(fecha || '').split('-').map(Number);
    if (p.length !== 3 || p.some(isNaN)) return '';
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1, 12, 0, 0));
    return d.toISOString().slice(0, 10);
  })();
  const listaDiaSiguiente = (fechaDiaSiguiente && typeof registrosDiarios === 'object' && registrosDiarios && Array.isArray(registrosDiarios[fechaDiaSiguiente]))
    ? registrosDiarios[fechaDiaSiguiente]
    : [];

  const renovacionesContadas = new Set();

  listaDiaSiguiente.forEach(hSig => {
    if (!hSig) return;
    if (Array.isArray(hSig.estanciasPasadas)) {
      hSig.estanciasPasadas.forEach((est, idxEst) => {
        if (!est || !_esMadrugadaPre3AMCaja(est)) return;
        const fEst = String(est.fechaIngreso || fechaDiaSiguiente).slice(0, 10);
        if (fEst !== fechaDiaSiguiente) return;
        const ad = Math.max(0, Number(est.adultos ?? est.numHuespedes ?? 1));
        const ni = Math.max(0, Number(est.ninos ?? 0));
        const pagBruto = Math.max(0, Number(est.pagado || 0));
        const deb = Math.max(0, Number(est.debito || 0));
        const barPagEst = calcularBarPagadoEnObjetoHab(est);
        const pagHosp = Math.max(0, _round2Caja(pagBruto - barPagEst));
        const esEfectivo = !/transfer|data|tarjeta/i.test(String(est.metodoPago || 'Efectivo'));
        if (esEfectivo) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + pagHosp);
        else hospedajeDigital = _round2Caja(hospedajeDigital + pagHosp);
        porCobrarDia = _round2Caja(porCobrarDia + deb);
        acumularPrestamosYReembolsos(est);
        habsRentadasSet.add(hSig.id);
        totalEstanciasDia++;
        totalAdultos += ad;
        totalNinos += ni;
        habitacionesListado.push({
          habId: hSig.id,
          numero: hSig.numero,
          pisoCorto: hSig.pisoCorto || '',
          tipo: hSig.tipo || '',
          huesped: est.huesped || 'Huésped',
          cedula: est.cedula || '—',
          adultos: ad,
          ninos: ni,
          personas: ad + ni,
          noches: Number(est.noches || 1),
          estado: 'finalizada',
          esMomento: false,
          esRegistroGrupal: Boolean(est.esRegistroGrupal),
          esContinuacion: false,
          totalEstadia: Number(est.totalEstadia ?? pagBruto + deb),
          pagadoHospedaje: pagHosp,
          pagadoTotalHab: pagBruto,
          debito: deb,
          metodoPago: est.metodoPago || 'Efectivo',
          fechaIngreso: fecha,
          horaRegistro: est.horaRegistro || est.horaEntrada || '',
          horaEntrada: est.horaEntrada || '—',
          horaSalida: est.horaSalida || '—',
          registradoPor: est.registradoPor || '—',
          idxEstanciaPasada: idxEst
        });
      });
    }
    if ((hSig.estado === 'ocupada' || hSig.estado === 'reservada') && _esMadrugadaPre3AMCaja(hSig)) {
      const esReserva = hSig.estado === 'reservada';
      const fIng = String(hSig.fechaIngreso || fechaDiaSiguiente).slice(0, 10);
      if (fIng === fechaDiaSiguiente) {
        const ad = Math.max(0, Number(hSig.adultos ?? hSig.numHuespedes ?? 1));
        const ni = Math.max(0, Number(hSig.ninos ?? 0));
        const pagBruto = Math.max(0, Number(hSig.pagado || 0));
        const deb = Math.max(0, Number(hSig.debito || 0));
        const barPagHab = calcularBarPagadoEnObjetoHab(hSig);
        const pagHosp = Math.max(0, _round2Caja(pagBruto - barPagHab));
        const esEfectivo = !/transfer|data|tarjeta/i.test(String(hSig.metodoPago || 'Efectivo'));
        if (esEfectivo) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + pagHosp);
        else hospedajeDigital = _round2Caja(hospedajeDigital + pagHosp);
        if (!esReserva) porCobrarDia = _round2Caja(porCobrarDia + deb);
        acumularPrestamosYReembolsos(hSig);
        if (esReserva) habitacionesReservadasDia++;
        else {
          habsRentadasSet.add(hSig.id);
          totalEstanciasDia++;
          totalAdultos += ad;
          totalNinos += ni;
        }
        habitacionesListado.push({
          habId: hSig.id,
          numero: hSig.numero,
          pisoCorto: hSig.pisoCorto || '',
          tipo: hSig.tipo || '',
          huesped: hSig.huesped?.nombre || 'Huésped',
          cedula: hSig.huesped?.cedula || '—',
          adultos: ad,
          ninos: ni,
          personas: ad + ni,
          noches: Number(hSig.noches || 1),
          estado: esReserva ? 'reservada' : 'ocupada',
          esMomento: false,
          esRegistroGrupal: Boolean(hSig.esRegistroGrupal),
          esContinuacion: false,
          totalEstadia: Number(hSig.totalEstadia ?? pagBruto + deb),
          pagadoHospedaje: pagHosp,
          pagadoTotalHab: pagBruto,
          debito: deb,
          metodoPago: hSig.metodoPago || 'Efectivo',
          fechaIngreso: fecha,
          horaRegistro: hSig.horaRegistro || hSig.horaEntrada || '',
          horaEntrada: hSig.horaEntrada || hSig.horaRegistro || '—',
          horaSalida: hSig.fechaSalida || '—',
          registradoPor: hSig.registradoPor || '—'
        });
      }
    }
  });

  listaDia.forEach(h => {
    if (!h) return;

    if (h.tipo === 'RENOVACION_COBRO' && Number(h.monto || 0) > 0) {
      const mRen = _round2Caja(Number(h.monto || 0));
      const keyRen = `${h.habitacion}|${String(h.hora || '').slice(0, 5)}|${mRen.toFixed(2)}`;
      renovacionesContadas.add(keyRen);
      const esEfecRen = !h.metodoPago || !/transfer|data|tarjeta/i.test(String(h.metodoPago));
      if (esEfecRen) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + mRen);
      else hospedajeDigital = _round2Caja(hospedajeDigital + mRen);
      habitacionesListado.push({
        habId: h.habitacion,
        numero: `${h.habitacion} (Renov.)`,
        pagadoHospedaje: mRen,
        metodoPago: h.metodoPago || 'Efectivo',
        horaRegistro: h.hora || '',
        horaEntrada: h.hora || '',
        fechaIngreso: h.fecha || fecha,
        registradoPor: h.registradoPor || 'Sistema'
      });
      return;
    }

    // 1. Estancias pasadas / finalizadas del mismo día (incl. momentos y salidas tempranas)
    if (Array.isArray(h.estanciasPasadas)) {
      h.estanciasPasadas.forEach((est, idxEst) => {
        if (!est) return;
        if (_esMadrugadaPre3AMCaja(est) && (!est.fechaIngreso || String(est.fechaIngreso).slice(0, 10) === fecha)) return;
        const ad = Math.max(0, Number(est.adultos ?? est.numHuespedes ?? 1));
        const ni = Math.max(0, Number(est.ninos ?? 0));
        const pagBruto = Math.max(0, Number(est.pagado || 0));
        const deb = Math.max(0, Number(est.debito || 0));
        const barPagEst = calcularBarPagadoEnObjetoHab(est);
        const pagHosp = Math.max(0, _round2Caja(pagBruto - barPagEst));
        const esEfectivo = !/transfer|data|tarjeta/i.test(String(est.metodoPago || 'Efectivo'));

        if (esEfectivo) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + pagHosp);
        else hospedajeDigital = _round2Caja(hospedajeDigital + pagHosp);
        porCobrarDia = _round2Caja(porCobrarDia + deb);

        acumularPrestamosYReembolsos(est);
        habsRentadasSet.add(h.id);
        totalEstanciasDia++;
        totalAdultos += ad;
        totalNinos += ni;

        habitacionesListado.push({
          habId: h.id,
          numero: h.numero,
          pisoCorto: h.pisoCorto || '',
          tipo: h.tipo || '',
          huesped: est.huesped || 'Huésped',
          cedula: est.cedula || '—',
          adultos: ad,
          ninos: ni,
          personas: ad + ni,
          noches: Number(est.noches || 1),
          estado: est.esMomento ? 'momento_salida' : 'finalizada',
          esMomento: Boolean(est.esMomento),
          esRegistroGrupal: Boolean(est.esRegistroGrupal),
          esContinuacion: false,
          totalEstadia: Number(est.totalEstadia ?? pagBruto + deb),
          pagadoHospedaje: pagHosp,
          pagadoTotalHab: pagBruto,
          debito: deb,
          metodoPago: est.metodoPago || 'Efectivo',
          horaEntrada: est.horaEntrada || '—',
          horaSalida: est.horaSalida || '—',
          registradoPor: est.registradoPor || '—',
          idxEstanciaPasada: idxEst
        });
      });
    }

    // 2. Estancia activa o reserva del día
    if (h.estado === 'ocupada' || h.estado === 'reservada') {
      const esReserva = h.estado === 'reservada';
      const esContinuacion = Boolean(h.esContinuacionEstancia && h.fechaIngreso && String(h.fechaIngreso).slice(0, 10) !== fecha);
      if (!esContinuacion && _esMadrugadaPre3AMCaja(h) && (!h.fechaIngreso || String(h.fechaIngreso).slice(0, 10) === fecha)) {
        return;
      }
      const ad = Math.max(0, Number(h.adultos ?? h.numHuespedes ?? 1));
      const ni = Math.max(0, Number(h.ninos ?? 0));
      const pagBruto = Math.max(0, Number(h.pagado || 0));
      const deb = Math.max(0, Number(h.debito || 0));

      // Una reserva todavía no es una deuda: el huésped aún no ha llegado.
      // Solo cuentan los débitos de una estancia ocupada/check-in realizado.
      if (!esReserva) porCobrarDia = _round2Caja(porCobrarDia + deb);
      acumularPrestamosYReembolsos(h);

      if ((esContinuacion || (h.fechaIngreso && String(h.fechaIngreso).slice(0, 10) !== fecha)) && Array.isArray(h.historialCambios)) {
        h.historialCambios.forEach(hc => {
          if (!hc) return;
          const tipoHc = String(hc.tipo || hc.accion || '').trim().toUpperCase().replace(/Ó/g, 'O');
          if (tipoHc !== 'RENOVACION') return;
          const fHc = hc.fecha ? String(hc.fecha).slice(0, 10) : fecha;
          if (fHc !== fecha) return;
          const mMatch = String(hc.detalle || '').match(/Cobrado\s+\$(\d+(?:\.\d+)?)\s*\(([^)]+)\)/i);
          if (!mMatch) return;
          const mRen = _round2Caja(Number(mMatch[1] || 0));
          if (mRen <= 0) return;
          const metRen = mMatch[2] || 'Efectivo';
          const horaHc = String(hc.hora || '').slice(0, 5);
          const keyRen = `${h.numero}|${horaHc}|${mRen.toFixed(2)}`;
          if (renovacionesContadas.has(keyRen)) return;
          renovacionesContadas.add(keyRen);
          const esEfecRen = !/transfer|data|tarjeta/i.test(metRen);
          if (esEfecRen) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + mRen);
          else hospedajeDigital = _round2Caja(hospedajeDigital + mRen);
          habitacionesListado.push({
            habId: h.id,
            numero: `${h.numero} (Renov.)`,
            pagadoHospedaje: mRen,
            metodoPago: metRen,
            horaRegistro: horaHc,
            horaEntrada: horaHc,
            fechaIngreso: fecha,
            registradoPor: hc.empleado || hc.operador || 'Sistema'
          });
        });
      }

      let pagHospContabilizadoHoy = 0;
      if (!esContinuacion) {
        const barPagHab = calcularBarPagadoEnObjetoHab(h);
        pagHospContabilizadoHoy = Math.max(0, _round2Caja(pagBruto - barPagHab));
        const esEfectivo = !/transfer|data|tarjeta/i.test(String(h.metodoPago || 'Efectivo'));
        if (esEfectivo) hospedajeEfectivo = _round2Caja(hospedajeEfectivo + pagHospContabilizadoHoy);
        else hospedajeDigital = _round2Caja(hospedajeDigital + pagHospContabilizadoHoy);
      }

      if (esReserva) {
        habitacionesReservadasDia++;
      } else {
        habsRentadasSet.add(h.id);
        totalEstanciasDia++;
        totalAdultos += ad;
        totalNinos += ni;
      }

      habitacionesListado.push({
        habId: h.id,
        numero: h.numero,
        pisoCorto: h.pisoCorto || '',
        tipo: h.tipo || '',
        huesped: h.huesped?.nombre || (h.origenBooking ? 'Reserva Booking' : 'Huésped'),
        cedula: h.huesped?.cedula || '—',
        adultos: ad,
        ninos: ni,
        personas: ad + ni,
        noches: Number(h.noches || 1),
        estado: esReserva ? 'reservada' : (h.esMomento ? 'momento' : 'ocupada'),
        esMomento: Boolean(h.esMomento),
        esRegistroGrupal: Boolean(h.esRegistroGrupal),
        esContinuacion,
        totalEstadia: Number(h.totalEstadia ?? pagBruto + deb),
        pagadoHospedaje: pagHospContabilizadoHoy,
        pagadoTotalHab: pagBruto,
        debito: deb,
        metodoPago: h.metodoPago || 'Efectivo',
        horaEntrada: h.horaEntrada || h.horaRegistro || '—',
        horaSalida: h.esMomento ? (h.horaRetiroPrevista || 'Hoy') : (h.fechaSalida || '—'),
        registradoPor: h.registradoPor || '—'
      });
    }
  });

  // 3. Ventas del Bar estrictamente del día `fecha`
  const ventasBarDia = (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar))
    ? ventasBar.filter(v => v && String(v.fecha || '').slice(0, 10) === fecha)
    : [];

  let barVendidoTotal = 0;
  let barCobradoEfectivo = 0;
  let barCobradoDigital = 0;
  let barPendiente = 0;
  let barUnidadesVendidas = 0;

  ventasBarDia.forEach(v => {
    const tot = Math.max(0, Number(v.total || 0));
    const cant = Math.max(0, Number(v.cantidad || 1));
    barVendidoTotal = _round2Caja(barVendidoTotal + tot);
    barUnidadesVendidas += cant;
    if (v.estadoPago === 'pagado') {
      const esEfectivo = !/transfer|data|tarjeta/i.test(String(v.metodoPago || v.metodo || v.formaPago || 'Efectivo'));
      if (esEfectivo) barCobradoEfectivo = _round2Caja(barCobradoEfectivo + tot);
      else barCobradoDigital = _round2Caja(barCobradoDigital + tot);
    } else {
      barPendiente = _round2Caja(barPendiente + tot);
    }
  });

  // 4. Gastos Hotel y Anticipos estrictamente del día `fecha`
  const gastosMap = new Map();
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.gastosTurno)) {
    sesionActiva.gastosTurno.forEach(g => {
      if (!g) return;
      const fg = String(g.fecha || '').slice(0, 10);
      if (fg === fecha) gastosMap.set(g.id || `${fg}-${g.hora}-${g.monto}`, g);
    });
  }
  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      (Array.isArray(t?.registros) ? t.registros : []).forEach(reg => {
        if (reg && (reg.tipo === 'GASTO' || reg.tipo === 'ANTICIPO') && reg.detalleGasto) {
          const g = reg.detalleGasto;
          const fg = String(g.fecha || _extraerFechaLocalDeRegistroCaja(reg.hora) || '').slice(0, 10);
          if (fg === fecha) {
            const key = g.id || `${fg}-${g.hora}-${g.monto}`;
            if (!gastosMap.has(key)) gastosMap.set(key, g);
          }
        }
      });
    });
  }
  if (typeof registrosDiarios !== 'undefined' && registrosDiarios && Array.isArray(registrosDiarios[fecha])) {
    registrosDiarios[fecha].forEach(reg => {
      if (!reg || (reg.tipo !== 'GASTO' && reg.tipo !== 'ANTICIPO')) return;
      const g = reg.detalleGasto && typeof reg.detalleGasto === 'object'
        ? reg.detalleGasto
        : {
            id: reg.id,
            tipo: reg.tipo === 'ANTICIPO' ? 'anticipo' : 'gasto',
            concepto: reg.concepto || reg.detalle || 'Gasto',
            monto: Number(reg.monto || 0),
            fecha,
            hora: reg.hora || '',
            timestamp: reg.timestamp || null,
            operador: reg.operador || reg.registradoPor || 'Sistema'
          };
      const key = g.id || `${fecha}-${g.hora || ''}-${Number(g.monto || 0).toFixed(2)}`;
      if (!gastosMap.has(key)) gastosMap.set(key, g);
    });
  }
  const gastosListado = Array.from(gastosMap.values());
  let gastosHotelDia = 0;
  let anticiposDia = 0;
  gastosListado.forEach(g => {
    const m = Math.max(0, Number(g.monto || 0));
    if (g.tipo === 'anticipo') anticiposDia = _round2Caja(anticiposDia + m);
    else gastosHotelDia = _round2Caja(gastosHotelDia + m);
  });

  // 5. Retiros / Cuadres de Caja de Administradora estrictamente del día `fecha`
  const retirosMap = new Map();
  const normalizarRetiroObj = (r, fallbackIso = '') => {
    const mH = Math.max(0, Number(r.montoHotel || 0));
    const mB = Math.max(0, Number(r.montoBar || 0));
    const tot = _round2Caja(r.total ?? (mH + mB));
    const tsIso = r.revisadoHastaIso || r.timestampIso || fallbackIso || '';
    return {
      id: r.id || `RET-${fecha}-${r.hora || ''}-${tot}`,
      fecha: String(r.fecha || fecha).slice(0, 10),
      hora: r.hora || '',
      timestampIso: tsIso,
      revisadoHastaIso: tsIso,
      esCuadreCaja: r.esCuadreCaja !== false,
      montoHotel: mH,
      montoBar: mB,
      total: tot,
      baseDejadaHotel: r.baseDejadaHotel !== undefined ? Number(r.baseDejadaHotel) : null,
      baseDejadaBar: r.baseDejadaBar !== undefined ? Number(r.baseDejadaBar) : null,
      baseDejadaTotal: r.baseDejadaTotal !== undefined ? Number(r.baseDejadaTotal) : null,
      baseConfigHotel: r.baseConfigHotel !== undefined ? Number(r.baseConfigHotel) : null,
      baseConfigBar: r.baseConfigBar !== undefined ? Number(r.baseConfigBar) : null,
      actividadesRevisadasCount: Number(r.actividadesRevisadasCount || 0),
      operadoresRevisados: Array.isArray(r.operadoresRevisados) ? [...r.operadoresRevisados] : [],
      resumenRevisado: r.resumenRevisado || null,
      nota: r.nota || '',
      operador: r.operador || 'Administradora'
    };
  };
  if (typeof cuadresAdmin !== 'undefined' && Array.isArray(cuadresAdmin)) {
    cuadresAdmin.forEach(r => {
      if (!r) return;
      const fr = String(r.fecha || '').slice(0, 10);
      if (fr === fecha) {
        const norm = normalizarRetiroObj(r);
        retirosMap.set(norm.id, norm);
      }
    });
  }
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.retirosAdmin)) {
    sesionActiva.retirosAdmin.forEach(r => {
      if (!r) return;
      const fr = String(r.fecha || '').slice(0, 10);
      if (fr === fecha) {
        const norm = normalizarRetiroObj(r);
        if (!retirosMap.has(norm.id)) retirosMap.set(norm.id, norm);
      }
    });
  }
  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      (Array.isArray(t?.registros) ? t.registros : []).forEach(reg => {
        if (!reg || String(reg.tipo || '').toUpperCase() !== 'RETIRO CAJA') return;
        const det = reg.detalleRetiro;
        const fr = String(det?.fecha || _extraerFechaLocalDeRegistroCaja(reg.hora) || '').slice(0, 10);
        if (fr !== fecha) return;
        const mH = Math.max(0, Number(det?.montoHotel ?? reg.retiroHotel ?? 0));
        const mB = Math.max(0, Number(det?.montoBar ?? reg.retiroBar ?? 0));
        const tot = _round2Caja(det?.total ?? (mH + mB));
        const idRet = det?.id || `RET-${fr}-${reg.hora || ''}-${tot}`;
        if (!retirosMap.has(idRet)) {
          retirosMap.set(idRet, normalizarRetiroObj({
            ...(det || {}),
            id: idRet,
            fecha: fr,
            hora: det?.hora || (reg.hora && typeof formatHora === 'function' ? formatHora(new Date(reg.hora)) : ''),
            montoHotel: mH,
            montoBar: mB,
            total: tot,
            operador: det?.operador || reg.empleado || 'Administradora'
          }, reg.hora || ''));
        }
      });
    });
  }
  const retirosListado = Array.from(retirosMap.values()).sort((a, b) => {
    const ta = a.timestampIso || `${a.fecha}T${a.hora || '00:00'}`;
    const tb = b.timestampIso || `${b.fecha}T${b.hora || '00:00'}`;
    return String(ta).localeCompare(String(tb));
  });
  const ultimoCuadreAdmin = retirosListado.length > 0 ? retirosListado[retirosListado.length - 1] : null;
  let retirosHotelDia = 0;
  let retirosBarDia = 0;
  retirosListado.forEach(r => {
    retirosHotelDia = _round2Caja(retirosHotelDia + Math.max(0, Number(r.montoHotel || 0)));
    retirosBarDia = _round2Caja(retirosBarDia + Math.max(0, Number(r.montoBar || 0)));
  });
  const retirosTotalDia = _round2Caja(retirosHotelDia + retirosBarDia);

  // 6. Consolidado Contable Diario — Caja Física Única ($250 fijo) dividida en Hotel y Bar
  const hospedajeCobradoTotal = _round2Caja(hospedajeEfectivo + hospedajeDigital);
  const barCobradoTotal = _round2Caja(barCobradoEfectivo + barCobradoDigital);
  const recaudadoTotalDia = _round2Caja(hospedajeCobradoTotal + barCobradoTotal);
  const recaudadoEfectivoBrutoDia = _round2Caja(hospedajeEfectivo + barCobradoEfectivo);
  const recaudadoDigitalTotalDia = _round2Caja(hospedajeDigital + barCobradoDigital);

  const egresosOperativosCajaDia = _round2Caja(gastosHotelDia + anticiposDia + prestamosCajaDia);
  const netoEfectivoHotelDia = _round2Caja(hospedajeEfectivo - egresosOperativosCajaDia - retirosHotelDia);
  const netoEfectivoBarDia = _round2Caja(barCobradoEfectivo - retirosBarDia);
  const netoEfectivoCajaUnicaDia = _round2Caja(netoEfectivoHotelDia + netoEfectivoBarDia);

  // Físicamente UNA sola caja ($250.00 fijo + neto efectivo diario)
  const cajaFisicaTotal = _round2Caja(fondoTotal + netoEfectivoCajaUnicaDia);
  const disponibleRetiroTotal = Math.max(0, _round2Caja(cajaFisicaTotal - fondoTotal));
  const disponibleRetiroHotel = Math.max(0, netoEfectivoHotelDia);
  const disponibleRetiroBar = Math.max(0, netoEfectivoBarDia);

  // Sub-saldos contables (suman exactamente cajaFisicaTotal)
  const cajaContableHotel = _round2Caja(fondoHotel + netoEfectivoHotelDia);
  const cajaContableBar = _round2Caja(fondoBar + netoEfectivoBarDia);

  return {
    fecha,
    fondoTotal,
    fondoHotel,
    fondoBar,

    // Hospedaje
    hospedajeEfectivo,
    hospedajeDigital,
    hospedajeCobradoTotal,
    habitacionesRentadasUnicas: habsRentadasSet.size,
    totalEstanciasDia,
    habitacionesReservadasDia,
    totalAdultos,
    totalNinos,
    totalHuespedes: totalAdultos + totalNinos,
    habitacionesListado,

    // Bar
    ventasBarDia,
    barVendidoTotal,
    barCobradoEfectivo,
    barCobradoDigital,
    barCobradoTotal,
    barPendiente,
    barUnidadesVendidas,

    // Totales Diarios Coherentes
    recaudadoTotalDia,
    recaudadoEfectivoBrutoDia,
    recaudadoDigitalTotalDia,
    porCobrarDia,

    // Egresos y Retiros del Día
    gastosHotelDia,
    anticiposDia,
    prestamosCajaDia,
    reembolsosDia,
    egresosOperativosCajaDia,
    gastosListado,
    retirosHotelDia,
    retirosBarDia,
    retirosTotalDia,
    retirosListado,
    ultimoCuadreAdmin,

    // Caja Física Única (Base Configurable) + División Contable Hotel / Bar
    netoEfectivoHotelDia,
    netoEfectivoBarDia,
    netoEfectivoCajaUnicaDia,
    cajaFisicaTotal,
    cajaContableHotel,
    cajaContableBar,
    disponibleRetiroTotal,
    disponibleRetiroHotel,
    disponibleRetiroBar
  };
}

/**
 * Obtiene todas las fechas (ordenadas descendente) que tienen cualquier actividad
 * registrada (habitaciones ocupadas/reservadas, ventas de bar, gastos o retiros).
 */
function obtenerFechasConActividadHotel() {
  const fechas = new Set();
  if (typeof FECHA_HOY !== 'undefined' && FECHA_HOY) fechas.add(FECHA_HOY);
  if (typeof fechaSeleccionada !== 'undefined' && fechaSeleccionada) fechas.add(fechaSeleccionada);

  if (typeof registrosDiarios === 'object' && registrosDiarios) {
    Object.entries(registrosDiarios).forEach(([f, lista]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !Array.isArray(lista)) return;
      const tiene = lista.some(h => h && (
        h.estado === 'ocupada' ||
        h.estado === 'reservada' ||
        (Array.isArray(h.estanciasPasadas) && h.estanciasPasadas.length > 0)
      ));
      if (tiene) fechas.add(f);
    });
  }

  if (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar)) {
    ventasBar.forEach(v => {
      const f = String(v?.fecha || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(f)) fechas.add(f);
    });
  }

  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      const f = _extraerFechaLocalDeRegistroCaja(t?.horaFin || t?.horaInicio);
      if (/^\d{4}-\d{2}-\d{2}$/.test(f)) fechas.add(f);
    });
  }

  return Array.from(fechas).sort((a, b) => b.localeCompare(a));
}

function obtenerSaldoCajaFisicaUnicaActual(fechaStr = null) {
  const f = fechaStr || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : fechaSeleccionada);
  return calcularResumenDiarioHotel(f);
}

/**
 * Calcula con precisión al centavo los movimientos personales de un empleado en una fecha
 * (filtrando por operador y aplicando corte desde el último retiro/cuadre admin si existe).
 * Fuente única para Reportar Salida y cierre de turno.
 */
function calcularResumenCajaEmpleadoTurno(nombreEmpleadoRaw, fechaOverride = null) {
  const fechaRef = fechaOverride || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : ''));
  const res = calcularResumenDiarioHotel(fechaRef);
  const nombreNorm = String(nombreEmpleadoRaw || '').trim().toLowerCase();

  const corteCajaTs = res.ultimoCuadreAdmin?.revisadoHastaIso
    ? new Date(res.ultimoCuadreAdmin.revisadoHastaIso).getTime()
    : 0;
  const esPosteriorCorte = (valor, fechaBase = fechaRef) => {
    if (!corteCajaTs || !valor) return true;
    const ts = convertirHoraAFechaTs(valor, fechaBase);
    return !Number.isFinite(ts) || ts <= 0 || ts > corteCajaTs;
  };
  const esDigital = (mp) => /transfer|data|tarjeta/i.test(String(mp || 'Efectivo'));

  const habsEmp = (res.habitacionesListado || []).filter(h => {
    if (Number(h.pagadoHospedaje || 0) <= 0.001) return false;
    const empH = String(h.registradoPor || h.operador || '').trim().toLowerCase();
    if (nombreNorm && empH !== nombreNorm) return false;
    return esPosteriorCorte(h.horaRegistro || h.horaEntrada, h.fechaIngreso || fechaRef);
  });
  const habTransferLista = habsEmp.filter(h => esDigital(h.metodoPago));
  const habEfectivoLista = habsEmp.filter(h => !esDigital(h.metodoPago));

  const ventasEmp = (res.ventasBarDia || []).filter(v => {
    if (!v || v.estadoPago !== 'pagado') return false;
    const empV = String(v.registradoPor || v.empleado || '').trim().toLowerCase();
    if (nombreNorm && empV !== nombreNorm) return false;
    return esPosteriorCorte(v.timestamp || `${v.fecha || fechaRef}T${v.hora || '00:00'}`, v.fecha || fechaRef);
  });
  const barTransferLista = ventasEmp.filter(v => esDigital(v.metodoPago || v.metodo || v.formaPago));
  const barEfectivoLista = ventasEmp.filter(v => !esDigital(v.metodoPago || v.metodo || v.formaPago));

  const gastosVistos = new Set();
  const gastosLista = [];
  const agregarGastoEmp = (g) => {
    if (!g) return;
    const fG = String(g.fecha || fechaRef).slice(0, 10);
    if (fG !== fechaRef) return;
    const opG = String(g.operador || g.registradoPor || '').trim().toLowerCase();
    if (nombreNorm && opG !== nombreNorm) return;
    if (!esPosteriorCorte(g.timestamp || `${fG}T${g.hora || '00:00'}`, fG)) return;
    const key = g.id || `${fG}|${g.hora || ''}|${g.concepto || ''}|${Number(g.monto || 0).toFixed(2)}`;
    if (gastosVistos.has(key)) return;
    gastosVistos.add(key);
    gastosLista.push(g);
  };
  (res.gastosListado || []).forEach(agregarGastoEmp);
  (Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : []).forEach(agregarGastoEmp);

  const habTransferencia = _round2Caja(habTransferLista.reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0));
  const habEfectivo = _round2Caja(habEfectivoLista.reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0));
  const barTransferencia = _round2Caja(barTransferLista.reduce((s, v) => s + Number(v.total || 0), 0));
  const barEfectivo = _round2Caja(barEfectivoLista.reduce((s, v) => s + Number(v.total || 0), 0));

  let gastosHotel = 0;
  let anticipos = 0;
  gastosLista.forEach(g => {
    const m = Math.max(0, Number(g.monto || 0));
    if (g.tipo === 'anticipo') anticipos = _round2Caja(anticipos + m);
    else gastosHotel = _round2Caja(gastosHotel + m);
  });
  const totalGastosYAnticipos = _round2Caja(gastosHotel + anticipos);

  const baseHotel = Number(res.ultimoCuadreAdmin?.baseDejadaHotel ?? res.fondoHotel ?? 30);
  const baseBar = Number(res.ultimoCuadreAdmin?.baseDejadaBar ?? res.fondoBar ?? 3);
  const baseTotal = _round2Caja(baseHotel + baseBar);

  const totalEfectivoBruto = _round2Caja(habEfectivo + barEfectivo);
  const netoEfectivoSinBase = _round2Caja(totalEfectivoBruto - totalGastosYAnticipos);
  const totalCajaConBase = Math.max(0, _round2Caja(baseTotal + netoEfectivoSinBase));

  return {
    fecha: fechaRef,
    empleado: nombreEmpleadoRaw || '',
    corteCajaTs,
    habTransferLista,
    habEfectivoLista,
    barTransferLista,
    barEfectivoLista,
    gastosLista,
    habTransferencia,
    habEfectivo,
    barTransferencia,
    barEfectivo,
    gastosHotel,
    anticipos,
    totalGastosYAnticipos,
    totalEfectivoBruto,
    netoEfectivoSinBase,
    baseHotel,
    baseBar,
    baseTotal,
    totalCajaConBase,
    resumenDia: res
  };
}

function actualizarIndicadoresCajaHeader(fechaOverride = null) {
  const fechaRef = fechaOverride || (typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY);
  const res = calcularResumenDiarioHotel(fechaRef);

  const actualizarConPulso = (el, texto) => {
    if (!el) return;
    const cambio = el.innerText && el.innerText !== texto;
    el.innerText = texto;
    if (cambio && typeof window !== 'undefined' && window.HotelNorteMotion) {
      window.HotelNorteMotion.animarPulsoValor(el);
    }
  };

  const fmtSigned = (n) => (n < 0 ? '-$' + Math.abs(n).toFixed(2) : '+$' + n.toFixed(2));

  // Indicador principal de Caja Física Única ($250 fijo + neto efectivo del día)
  actualizarConPulso(document.getElementById('hdr-caja-unica-total'), '$' + res.cajaFisicaTotal.toFixed(2));
  actualizarConPulso(document.getElementById('hdr-caja-unica-neto'), fmtSigned(res.netoEfectivoCajaUnicaDia));
  actualizarConPulso(document.getElementById('hdr-caja-unica-base'), '$' + res.fondoTotal.toFixed(0));

  // Desglose contable Hotel y Bar (diario, 100% coherente con el día mostrado)
  actualizarConPulso(document.getElementById('hdr-caja-hosp-recaudado'), fmtSigned(res.netoEfectivoHotelDia));
  actualizarConPulso(document.getElementById('hdr-caja-hosp-total'), '$' + res.cajaContableHotel.toFixed(2));
  actualizarConPulso(document.getElementById('hdr-caja-bar-recaudado'), fmtSigned(res.netoEfectivoBarDia));
  actualizarConPulso(document.getElementById('hdr-caja-bar-total'), '$' + res.cajaContableBar.toFixed(2));

  // La administradora ve todo lo recaudado del día. Cada empleado ve solamente
  // lo recaudado en su turno actual; Por Cobrar siempre es el total del día.
  const esAdmin = typeof esUsuarioAdministradora === 'function' && esUsuarioAdministradora(sesionActiva?.empleado);
  const nombreEmpleado = String(sesionActiva?.empleado?.nombre || '').trim().toLowerCase();
  const corteCajaTs = !esAdmin && res.ultimoCuadreAdmin?.revisadoHastaIso
    ? new Date(res.ultimoCuadreAdmin.revisadoHastaIso).getTime()
    : 0;

  const esPosteriorCorte = (valor, fechaBase = fechaRef) => {
    if (!corteCajaTs || !valor) return true;
    const ts = convertirHoraAFechaTs(valor, fechaBase);
    return !Number.isFinite(ts) || ts > corteCajaTs;
  };
  const habitacionesEmpleadoTodas = (res.habitacionesListado || []).filter(h =>
    !nombreEmpleado || String(h.registradoPor || '').trim().toLowerCase() === nombreEmpleado
  );
  const habitacionesEmpleado = habitacionesEmpleadoTodas.filter(h =>
    esPosteriorCorte(h.horaRegistro || h.horaEntrada, h.fechaIngreso || fechaRef)
  );
  const ventasBarEmpleadoTodas = (res.ventasBarDia || []).filter(v =>
    !nombreEmpleado || String(v.registradoPor || v.empleado || '').trim().toLowerCase() === nombreEmpleado
  );
  const ventasBarEmpleado = ventasBarEmpleadoTodas.filter(v =>
    esPosteriorCorte(v.timestamp || `${v.fecha || fechaRef}T${v.hora || '00:00'}`, v.fecha || fechaRef)
  );
  const hotelListadoEmpleado = _round2Caja(habitacionesEmpleadoTodas.reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0));
  const hotelEfectivoListadoEmpleado = _round2Caja(habitacionesEmpleado
    .filter(h => !/transfer|data|tarjeta/i.test(String(h.metodoPago || 'Efectivo')))
    .reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0));
  const barListadoEmpleado = _round2Caja(ventasBarEmpleadoTodas.filter(v => v.estadoPago === 'pagado').reduce((s, v) => s + Number(v.total || 0), 0));
  const barEfectivoListadoEmpleado = _round2Caja(ventasBarEmpleado
    .filter(v => v.estadoPago === 'pagado' && !/transfer|data|tarjeta/i.test(String(v.metodoPago || v.metodo || v.formaPago || 'Efectivo')))
    .reduce((s, v) => s + Number(v.total || 0), 0));
  const recTurno = esAdmin ? null : {
    // El turno activo es la única fuente para empleados; no se mezclan
    // cobros de turnos anteriores del mismo empleado.
    hotel: Number(sesionActiva?.recaudadoEfectivoHospedaje || 0) + Number(sesionActiva?.recaudadoTransferenciaHospedaje || 0) + Number(sesionActiva?.recaudadoDatafonoHospedaje || 0),
    bar: Number(sesionActiva?.recaudadoEfectivoBar || 0) + Number(sesionActiva?.recaudadoTransferenciaBar || 0) + Number(sesionActiva?.recaudadoDatafonoBar || 0)
  };
  // Cada retiro/cuadre abre un nuevo ciclo de recaudación. Por eso, para la
  // administradora, lo mostrado es lo cobrado desde el último retiro y no el
  // acumulado bruto del día. Si retiró todo, queda exactamente en $0.00.
  const recHotelMostrar = esAdmin ? Math.max(0, _round2Caja(res.hospedajeCobradoTotal - res.retirosHotelDia)) : _round2Caja(recTurno.hotel);
  const recBarMostrar = esAdmin ? Math.max(0, _round2Caja(res.barCobradoTotal - res.retirosBarDia)) : _round2Caja(recTurno.bar);
  const gastosHotelEmpleado = _round2Caja(
    (Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : [])
      .filter(g => esPosteriorCorte(g.timestamp || `${g.fecha || fechaRef}T${g.hora || '00:00'}`, g.fecha || fechaRef))
      .reduce((s, g) => s + (Number(g.monto) || 0), 0)
  );
  // Caja Hotel y Caja Bar muestran el total desde el último retiro de la administradora
  const cajaHotelMostrar = res.cajaContableHotel;
  if (!esAdmin) {
    const baseTurno = _round2Caja(Number(res.ultimoCuadreAdmin?.baseDejadaHotel ?? 30) + Number(res.ultimoCuadreAdmin?.baseDejadaBar ?? 3));
    const recaudadoEmpleado = _round2Caja(hotelListadoEmpleado + barListadoEmpleado);
    const cajaFisicaEmpleado = _round2Caja(baseTurno + hotelEfectivoListadoEmpleado + barEfectivoListadoEmpleado - gastosHotelEmpleado);
    actualizarConPulso(document.getElementById('hdr-caja-unica-total'), '$' + cajaFisicaEmpleado.toFixed(2));
    actualizarConPulso(document.getElementById('hdr-caja-unica-neto'), '+$' + _round2Caja(hotelEfectivoListadoEmpleado + barEfectivoListadoEmpleado).toFixed(2));
    actualizarConPulso(document.getElementById('top-pagado'), '$' + recaudadoEmpleado.toFixed(2));
  }
  actualizarConPulso(document.getElementById('hdr-caja-hosp-recaudado'), '$' + cajaHotelMostrar.toFixed(2));
  const cajaBarMostrar = res.cajaContableBar;
  actualizarConPulso(document.getElementById('hdr-caja-bar-recaudado'), '$' + cajaBarMostrar.toFixed(2));
  actualizarConPulso(document.getElementById('top-pagado'), '$' + (esAdmin
    ? _round2Caja(recHotelMostrar + recBarMostrar).toFixed(2)
    : _round2Caja(hotelListadoEmpleado + barListadoEmpleado).toFixed(2)));
  actualizarConPulso(document.getElementById('top-debito'), '$' + res.porCobrarDia.toFixed(2));

  if (typeof actualizarBadgeGastosHeader === 'function') actualizarBadgeGastosHeader();
}

function abrirDesgloseCajaHeader(filtroEmpleado = 'todos') {
  const fecha = typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : FECHA_HOY;
  const res = calcularResumenDiarioHotel(fecha);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const esAdmin = typeof esUsuarioAdministradora === 'function' && esUsuarioAdministradora(sesionActiva?.empleado);
  const nombreEmpleado = String(sesionActiva?.empleado?.nombre || '').trim().toLowerCase();
  const filtroEmpNorm = String(filtroEmpleado || 'todos').trim().toLowerCase();
  const empleadosSet = new Set();
  (res.habitacionesListado || []).forEach(h => {
    if (Number(h.pagadoHospedaje || 0) > 0) empleadosSet.add(String(h.registradoPor || h.operador || 'Sin operador').trim() || 'Sin operador');
  });
  (res.ventasBarDia || []).filter(v => v.estadoPago === 'pagado').forEach(v => {
    empleadosSet.add(String(v.registradoPor || v.empleado || 'Sin operador').trim() || 'Sin operador');
  });
  const empleadosDelDia = Array.from(empleadosSet).sort((a, b) => a.localeCompare(b));
  const corteCajaTs = res.ultimoCuadreAdmin?.revisadoHastaIso
    ? new Date(res.ultimoCuadreAdmin.revisadoHastaIso).getTime()
    : 0;
  const horaCuadreLabel = res.ultimoCuadreAdmin?.hora
    || (corteCajaTs && typeof formatHora === 'function' ? formatHora(new Date(corteCajaTs)) : '');
  const medio = { efectivo: 0, transferencia: 0, datafono: 0 };
  const habitacionesTransferencia = [];
  const habitacionesEfectivo = [];
  const porEmpleadoTransfer = {};
  const porEmpleadoEfectivo = {};
  const porEmpleadoBar = {};
  let postTransfer = 0;
  let postEfectivo = 0;
  let postBar = 0;
  const agregarItemEmp = (mapa, empNom, htmlItem, montoVal, esPostCorte = false) => {
    const k = String(empNom || 'Sin operador').trim() || 'Sin operador';
    if (!mapa[k]) mapa[k] = { items: [], total: 0, postCorteTotal: 0 };
    mapa[k].items.push(htmlItem);
    mapa[k].total += Number(montoVal || 0);
    if (esPostCorte) mapa[k].postCorteTotal += Number(montoVal || 0);
  };
  const habitacionesIncluidas = new Set();
  const habitacionesOrdenadas = (res.habitacionesListado || [])
    .filter(h => {
      const empH = String(h.registradoPor || h.operador || 'Sin operador').trim().toLowerCase();
      if (esAdmin && filtroEmpNorm !== 'todos') return empH === filtroEmpNorm;
      return true;
    })
    .sort((a, b) => {
      const tsA = convertirHoraAFechaTs(a.horaRegistro || a.horaEntrada, fecha);
      const tsB = convertirHoraAFechaTs(b.horaRegistro || b.horaEntrada, fecha);
      return tsA - tsB;
    });
  habitacionesOrdenadas.forEach(h => {
    const monto = Number(h.pagadoHospedaje || 0);
    if (monto <= 0) return;
    const mp = String(h.metodoPago || 'Efectivo').toLowerCase();
    const key = (mp.includes('transfer') || mp.includes('data') || mp.includes('tarjeta')) ? 'transferencia' : 'efectivo';
    habitacionesIncluidas.add(`${h.numero}|${monto.toFixed(2)}|${key}`);
    medio[key] += monto;
    const empNom = h.registradoPor || h.operador || 'Sin operador';
    const tsCobro = convertirHoraAFechaTs(h.horaRegistro || h.horaEntrada, fecha);
    const revisado = Boolean(corteCajaTs && tsCobro && tsCobro <= corteCajaTs);
    const esPostCorte = !revisado;
    const badgeRetiro = revisado ? ' <span class="text-emerald-300 text-[10px]">✓ Retirado</span>' : '';
    const horaTxt = tsCobro > 0
      ? (typeof formatHora === 'function' ? formatHora(new Date(tsCobro)) : new Date(tsCobro).toTimeString().slice(0, 5))
      : String(h.horaRegistro || h.horaEntrada || '').slice(0, 5);
    const horaSpan = horaTxt ? `<span class="text-slate-400 font-mono mr-1.5">${esc(horaTxt)}</span>` : '';
    const rowCls = revisado ? 'flex items-center justify-between gap-2 text-slate-400' : 'flex items-center justify-between gap-2 text-white';
    const item = `<div class="${rowCls}"><span class="whitespace-nowrap">${horaSpan}Hab ${esc(h.numero)}${badgeRetiro}</span><strong class="whitespace-nowrap">$${monto.toFixed(2)}</strong></div>`;
    if (key === 'transferencia') {
      habitacionesTransferencia.push(item);
      if (esPostCorte) postTransfer += monto;
      agregarItemEmp(porEmpleadoTransfer, empNom, item, monto, esPostCorte);
    } else {
      habitacionesEfectivo.push(item);
      if (esPostCorte) postEfectivo += monto;
      agregarItemEmp(porEmpleadoEfectivo, empNom, item, monto, esPostCorte);
    }
  });
  const ventas = (res.ventasBarDia || [])
    .filter(v => {
      if (v.estadoPago !== 'pagado') return false;
      const empV = String(v.registradoPor || v.empleado || 'Sin operador').trim().toLowerCase();
      if (esAdmin && filtroEmpNorm !== 'todos') return empV === filtroEmpNorm;
      return true;
    })
    .sort((a, b) => convertirHoraAFechaTs(a.timestamp || a.hora, a.fecha || fecha) - convertirHoraAFechaTs(b.timestamp || b.hora, b.fecha || fecha));
  const porEmpleadoBarEfectivo = {};
  const porEmpleadoBarTransfer = {};
  let totalBarEfectivo = 0;
  let totalBarTransfer = 0;
  let postBarEfectivo = 0;
  let postBarTransfer = 0;
  ventas.forEach(v => {
    const m = Number(v.total || 0);
    const empNom = v.registradoPor || v.empleado || 'Sin operador';
    const tsCobroBar = convertirHoraAFechaTs(v.timestamp || v.hora, v.fecha || fecha);
    const revisadoBar = Boolean(corteCajaTs && tsCobroBar && tsCobroBar <= corteCajaTs);
    const esPostCorteBar = !revisadoBar;
    const badgeRetiroBar = revisadoBar ? ' <span class="text-emerald-300 text-[10px]">✓ Retirado</span>' : '';
    const nombreProdBar = v.productoNombre || v.producto || v.nombre || 'Producto';
    const horaBarTxt = tsCobroBar > 0
      ? (typeof formatHora === 'function' ? formatHora(new Date(tsCobroBar)) : new Date(tsCobroBar).toTimeString().slice(0, 5))
      : String(v.hora || '').slice(0, 5);
    const horaBarSpan = horaBarTxt ? `<span class="text-slate-400 font-mono mr-1.5">${esc(horaBarTxt)}</span>` : '';
    const rowClsBar = revisadoBar ? 'flex justify-between gap-2 text-slate-400' : 'flex justify-between gap-2 text-white';
    const item = `<div class="${rowClsBar}"><span>${horaBarSpan}${esc(nombreProdBar)} × ${Number(v.cantidad || 1)}${badgeRetiroBar}</span><strong>$${m.toFixed(2)}</strong></div>`;
    const mpBar = String(v.metodoPago || 'Efectivo').toLowerCase();
    const esTransfBar = mpBar.includes('transfer') || mpBar.includes('data') || mpBar.includes('tarjeta');
    if (esPostCorteBar) {
      postBar += m;
      if (esTransfBar) postBarTransfer += m;
      else postBarEfectivo += m;
    }
    if (esTransfBar) {
      totalBarTransfer += m;
      agregarItemEmp(porEmpleadoBarTransfer, empNom, item, m, esPostCorteBar);
    } else {
      totalBarEfectivo += m;
      agregarItemEmp(porEmpleadoBarEfectivo, empNom, item, m, esPostCorteBar);
    }
  });
  let totalTransfer = habitacionesTransferencia.reduce((sum, html) => sum + (Number((html.match(/\$(\d+\.\d{2})/) || [])[1]) || 0), 0);
  let totalEfectivo = habitacionesEfectivo.reduce((sum, html) => sum + (Number((html.match(/\$(\d+\.\d{2})/) || [])[1]) || 0), 0);
  let totalBar = ventas.reduce((sum, v) => sum + Number(v.total || 0), 0);

  const renderColumnasEmpleados = (mapa, vacioTxt, colorSub = 'text-emerald-300') => {
    const emps = Object.keys(mapa);
    if (emps.length === 0) return `<span class="text-slate-500">${vacioTxt}</span>`;
    return `<div class="space-y-2.5">` +
      emps.map(empNom => {
        const data = mapa[empNom];
        const postCorteHtml = corteCajaTs > 0
          ? `<div class="flex justify-between text-[10.5px] font-bold text-amber-300"><span>Después del cuadre</span><span>$${data.postCorteTotal.toFixed(2)}</span></div>`
          : '';
        return `
          <div class="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between space-y-1.5 min-w-0">
            <div>
              <div class="text-[10px] font-extrabold uppercase tracking-wider ${colorSub} border-b border-slate-800 pb-1 mb-1.5 truncate">${esc(empNom)}</div>
              <div class="space-y-1 text-[11px]">${data.items.join('')}</div>
            </div>
            <div class="pt-1 border-t border-slate-800 space-y-0.5">
              <div class="flex justify-between text-[11px] font-bold text-white">
                <span>Subt.</span><span>$${data.total.toFixed(2)}</span>
              </div>
              ${postCorteHtml}
            </div>
          </div>
        `;
      }).join('') +
    `</div>`;
  };
  let habTransferHtml = renderColumnasEmpleados(porEmpleadoTransfer, 'Sin cobros por transferencia', 'text-purple-300');
  let habEfectivoHtml = renderColumnasEmpleados(porEmpleadoEfectivo, 'Sin cobros en efectivo', 'text-emerald-300');
  let barEfectivoHtml = renderColumnasEmpleados(porEmpleadoBarEfectivo, 'Sin ventas en efectivo', 'text-sky-300');
  let barTransferHtml = renderColumnasEmpleados(porEmpleadoBarTransfer, 'Sin ventas por transferencia', 'text-cyan-300');
  const old = document.getElementById('modal-desglose-caja-header');
  if (old) old.remove();
  const modal = document.createElement('div');
  modal.id = 'modal-desglose-caja-header';
  modal.className = 'fixed inset-0 z-[120] bg-slate-950/80 flex items-center justify-center p-4';
  const comboEmpHtml = esAdmin
    ? `<select id="desglose-caja-select-empleado" onchange="abrirDesgloseCajaHeader(this.value)" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-[#d4b06a]">
         <option value="todos" ${filtroEmpNorm === 'todos' ? 'selected' : ''}>Todos los empleados (${empleadosDelDia.length})</option>
         ${empleadosDelDia.map(emp => `<option value="${esc(emp)}" ${emp.toLowerCase() === filtroEmpNorm ? 'selected' : ''}>${esc(emp)}</option>`).join('')}
       </select>`
    : '';
  const totalPostCorte = _round2Caja(postTransfer + postEfectivo + postBar);
  const subtituloCuadre = corteCajaTs > 0
    ? ` · ✓ Cuadre ${esc(horaCuadreLabel || 'hoy')}`
    : '';
  const filaPostSec = (val) => corteCajaTs > 0
    ? `<div class="flex justify-between text-[11px] font-bold text-amber-300"><span>Después del cuadre</span><strong>$${val.toFixed(2)}</strong></div>`
    : '';
  const bannerPostFooter = corteCajaTs > 0
    ? `<div class="bg-amber-950/40 border border-amber-500/45 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-200"><span>Cobros realizados después del cuadre (${esc(horaCuadreLabel || 'último retiro')})</span><strong class="text-sm font-mono text-amber-300">$${totalPostCorte.toFixed(2)}</strong></div>`
    : '';
  modal.innerHTML = `<div class="w-[96vw] max-w-[1600px] max-h-[90vh] overflow-y-auto bg-slate-900 border border-[#d4b06a]/60 rounded-xl shadow-2xl text-white">
    <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-700"><div><h3 class="font-bold text-[#f3dfae] uppercase tracking-wide">Desglose de caja</h3><p class="text-[11px] text-slate-400">${esc(fecha)} · ${esAdmin ? (filtroEmpNorm === 'todos' ? 'Todos los empleados' : esc(filtroEmpleado)) : 'Turno actual'}${subtituloCuadre}</p></div><div class="flex items-center gap-3">${comboEmpHtml}<button type="button" onclick="document.getElementById('modal-desglose-caja-header')?.remove()" class="text-slate-400 hover:text-white text-xl">×</button></div></div>
    <div class="p-5 space-y-4 text-xs"><div class="grid md:grid-cols-2 xl:grid-cols-4 gap-3"><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-violet-300 font-bold uppercase">Habitaciones · transferencia</h4>${habTransferHtml}<div class="border-t border-slate-700 pt-2 space-y-0.5"><div class="flex justify-between font-bold"><span>Total</span><strong>$${totalTransfer.toFixed(2)}</strong></div>${filaPostSec(postTransfer)}</div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-emerald-300 font-bold uppercase">Habitaciones · efectivo</h4>${habEfectivoHtml}<div class="border-t border-slate-700 pt-2 space-y-0.5"><div class="flex justify-between font-bold"><span>Total</span><strong>$${totalEfectivo.toFixed(2)}</strong></div>${filaPostSec(postEfectivo)}</div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-sky-300 font-bold uppercase">Bar · efectivo</h4>${barEfectivoHtml}<div class="border-t border-slate-700 pt-2 space-y-0.5"><div class="flex justify-between font-bold"><span>Total</span><strong>$${totalBarEfectivo.toFixed(2)}</strong></div>${filaPostSec(postBarEfectivo)}</div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-cyan-300 font-bold uppercase">Bar · transferencia</h4>${barTransferHtml}<div class="border-t border-slate-700 pt-2 space-y-0.5"><div class="flex justify-between font-bold"><span>Total</span><strong>$${totalBarTransfer.toFixed(2)}</strong></div>${filaPostSec(postBarTransfer)}</div></section></div>${bannerPostFooter}<div class="bg-[#162a4a] border border-[#d4b06a]/60 rounded-lg px-4 py-3 flex justify-between text-sm font-bold"><span>Total recaudado</span><strong class="text-[#f3dfae]">$${(totalTransfer + totalEfectivo + totalBar).toFixed(2)}</strong></div></div>
  </div>`;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

function registrarEgresoBar(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoBar = _round2Caja((sesionActiva.recaudadoEfectivoBar || 0) - m);
  sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) - m);

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function revertirEgresoHospedaje(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoHospedaje = _round2Caja((sesionActiva.recaudadoEfectivoHospedaje || 0) + m);
  sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) + m);

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function revertirEgresoBar(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoBar = _round2Caja((sesionActiva.recaudadoEfectivoBar || 0) + m);
  sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) + m);

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarEgresoReembolsoHospedaje(monto, metodo = 'Efectivo') {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = Math.max(0, _round2Caja((sesionActiva.totalPagado || 0) - m));
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoHospedaje = _round2Caja((sesionActiva.recaudadoEfectivoHospedaje || 0) - m);
    sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) - m);
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaHospedaje = _round2Caja((sesionActiva.recaudadoTransferenciaHospedaje || 0) - m);
    sesionActiva.totalTransferencia = Math.max(0, _round2Caja((sesionActiva.totalTransferencia || 0) - m));
  } else {
    sesionActiva.recaudadoDatafonoHospedaje = _round2Caja((sesionActiva.recaudadoDatafonoHospedaje || 0) - m);
    sesionActiva.totalDatafono = Math.max(0, _round2Caja((sesionActiva.totalDatafono || 0) - m));
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarEgresoHospedaje(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoHospedaje = _round2Caja((sesionActiva.recaudadoEfectivoHospedaje || 0) - m);
  sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) - m);

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarIngresoHospedaje(monto, metodo) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = _round2Caja((sesionActiva.totalPagado || 0) + m);
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoHospedaje = _round2Caja((sesionActiva.recaudadoEfectivoHospedaje || 0) + m);
    sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) + m);
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaHospedaje = _round2Caja((sesionActiva.recaudadoTransferenciaHospedaje || 0) + m);
    sesionActiva.totalTransferencia = _round2Caja((sesionActiva.totalTransferencia || 0) + m);
  } else {
    sesionActiva.recaudadoDatafonoHospedaje = _round2Caja((sesionActiva.recaudadoDatafonoHospedaje || 0) + m);
    sesionActiva.totalDatafono = _round2Caja((sesionActiva.totalDatafono || 0) + m);
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarIngresoBar(monto, metodo) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = _round2Caja((sesionActiva.totalPagado || 0) + m);
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoBar = _round2Caja((sesionActiva.recaudadoEfectivoBar || 0) + m);
    sesionActiva.totalEfectivo = _round2Caja((sesionActiva.totalEfectivo || 0) + m);
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaBar = _round2Caja((sesionActiva.recaudadoTransferenciaBar || 0) + m);
    sesionActiva.totalTransferencia = _round2Caja((sesionActiva.totalTransferencia || 0) + m);
  } else {
    sesionActiva.recaudadoDatafonoBar = _round2Caja((sesionActiva.recaudadoDatafonoBar || 0) + m);
    sesionActiva.totalDatafono = _round2Caja((sesionActiva.totalDatafono || 0) + m);
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function cuadrarExactoCaja(tipo) {
  if (!sesionActiva) return;
  const { fondoHotel, fondoBar } = obtenerFondoFijoCajaUnica();
  if (tipo === 'hospedaje') {
    const recHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
    const inpHosp = document.getElementById('cierre-fisico-hospedaje');
    if (inpHosp) inpHosp.value = (fondoHotel + recHosp).toFixed(2);
  } else if (tipo === 'bar') {
    const recBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
    const inpBar = document.getElementById('cierre-fisico-bar');
    if (inpBar) inpBar.value = (fondoBar + recBar).toFixed(2);
  }
  recalcularCuadraturaCierre();
}

function recalcularCuadraturaCierre() {
  const { fondoHotel: fBaseHosp, fondoBar: fBaseBar } = obtenerFondoFijoCajaUnica();
  const recHosp = Number(sesionActiva?.recaudadoEfectivoHospedaje || 0);
  const espHosp = fBaseHosp + recHosp;

  const recBar = Number(sesionActiva?.recaudadoEfectivoBar || 0);
  const espBar = fBaseBar + recBar;

  const inpHosp = document.getElementById('cierre-fisico-hospedaje');
  const inpBar = document.getElementById('cierre-fisico-bar');

  const fisHosp = Math.max(0, parseFloat(inpHosp?.value) || 0);
  const fisBar = Math.max(0, parseFloat(inpBar?.value) || 0);

  const difHosp = _round2Caja(fisHosp - espHosp);
  const difBar = _round2Caja(fisBar - espBar);

  const elDifHosp = document.getElementById('cierre-dif-hospedaje');
  if (elDifHosp) {
    if (Math.abs(difHosp) < 0.01) {
      elDifHosp.className = 'font-bold text-emerald-600';
      elDifHosp.innerText = '$0.00 (Exacto)';
    } else if (difHosp > 0) {
      elDifHosp.className = 'font-bold text-amber-600';
      elDifHosp.innerText = '+$' + difHosp.toFixed(2) + ' (Sobrante)';
    } else {
      elDifHosp.className = 'font-bold text-red-600';
      elDifHosp.innerText = '-$' + Math.abs(difHosp).toFixed(2) + ' (Faltante)';
    }
  }

  const elDifBar = document.getElementById('cierre-dif-bar');
  if (elDifBar) {
    if (Math.abs(difBar) < 0.01) {
      elDifBar.className = 'font-bold text-sky-600';
      elDifBar.innerText = '$0.00 (Exacto)';
    } else if (difBar > 0) {
      elDifBar.className = 'font-bold text-amber-600';
      elDifBar.innerText = '+$' + difBar.toFixed(2) + ' (Sobrante)';
    } else {
      elDifBar.className = 'font-bold text-red-600';
      elDifBar.innerText = '-$' + Math.abs(difBar).toFixed(2) + ' (Faltante)';
    }
  }

  const retiroHosp = Math.max(0, _round2Caja(fisHosp - fBaseHosp));
  const quedanHosp = Math.min(fisHosp, fBaseHosp);

  const retiroBar = Math.max(0, _round2Caja(fisBar - fBaseBar));
  const quedanBar = Math.min(fisBar, fBaseBar);

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('cierre-retiro-hospedaje', '$' + retiroHosp.toFixed(2));
  setT('cierre-quedan-hospedaje', '$' + quedanHosp.toFixed(2));
  setT('cierre-retiro-bar', '$' + retiroBar.toFixed(2));
  setT('cierre-quedan-bar', '$' + quedanBar.toFixed(2));

  const totalRetiroAdmin = _round2Caja(retiroHosp + retiroBar);
  const totalFondosQuedan = _round2Caja(quedanHosp + quedanBar);
  setT('cierre-total-retiro-admin', '$' + totalRetiroAdmin.toFixed(2));
  setT('cierre-total-fondos-quedan', '$' + totalFondosQuedan.toFixed(2));

  const totalBancos = Number(sesionActiva?.totalTransferencia || 0) + Number(sesionActiva?.totalDatafono || 0);
  setT('cierre-total-bancos', '$' + totalBancos.toFixed(2));
}

/* ==========================================================================
   CUADRE DE CAJA Y RETIRO GERENCIAL — CONTROL DE ACTIVIDADES Y BASE CONFIGURABLE
   ========================================================================== */

function _escRetiroHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function obtenerCuadresAdminPorFecha(fechaStr = null) {
  const f = String(fechaStr || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : fechaSeleccionada) || '').slice(0, 10);
  if (!f) return [];
  const res = calcularResumenDiarioHotel(f);
  return Array.isArray(res?.retirosListado) ? res.retirosListado : [];
}

function obtenerUltimoCuadreAdminDelDia(fechaStr = null) {
  const lista = obtenerCuadresAdminPorFecha(fechaStr);
  return lista.length > 0 ? lista[lista.length - 1] : null;
}

function obtenerTodosCuadresAdmin() {
  const fechasSet = new Set();
  if (typeof FECHA_HOY !== 'undefined' && FECHA_HOY) fechasSet.add(FECHA_HOY);
  if (typeof cuadresAdmin !== 'undefined' && Array.isArray(cuadresAdmin)) {
    cuadresAdmin.forEach(r => {
      const f = String(r?.fecha || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(f)) fechasSet.add(f);
    });
  }
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.retirosAdmin)) {
    sesionActiva.retirosAdmin.forEach(r => {
      const f = String(r?.fecha || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(f)) fechasSet.add(f);
    });
  }
  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      (Array.isArray(t?.registros) ? t.registros : []).forEach(reg => {
        if (!reg || String(reg.tipo || '').toUpperCase() !== 'RETIRO CAJA') return;
        const f = String(reg?.detalleRetiro?.fecha || _extraerFechaLocalDeRegistroCaja(reg.hora) || '').slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(f)) fechasSet.add(f);
      });
    });
  }

  const todos = [];
  Array.from(fechasSet).forEach(f => {
    obtenerCuadresAdminPorFecha(f).forEach(c => todos.push(c));
  });

  todos.sort((a, b) => {
    const ta = a.timestampIso || `${a.fecha}T${a.hora || '00:00'}`;
    const tb = b.timestampIso || `${b.fecha}T${b.hora || '00:00'}`;
    return String(tb).localeCompare(String(ta));
  });
  return todos;
}

function _esTipoRegistroOperativoRevision(reg) {
  if (!reg) return false;
  const tipoNorm = String(reg.tipo || '').trim().toUpperCase();
  const excluidos = new Set([
    'INICIO_TURNO', 'PIN', 'INGRESO POR PIN', 'CAMBIO DE OPERADOR',
    'CAMBIO DE OPERADOR (PIN)', 'GUARDAR CAMBIOS', 'REPORTE DE SALIDA',
    'RETIRO CAJA', 'EXPORTACION_BD', 'EXPORTACION_CSV', 'EXPORTACION_CLIENTES'
  ]);
  if (excluidos.has(tipoNorm)) return false;
  const desc = String(reg.descripcion || '').trim();
  if (/valid[oó]\s+pin|cambio\s+de\s+operador|guard[oó]\s+cambios\s+operativos/i.test(desc)) return false;
  return true;
}

/**
 * Clasifica los movimientos operativos del día en:
 *  - `revisadas`: operaciones realizadas antes o en el último cuadre/retiro de la Administradora
 *  - `pendientes`: operaciones nuevas realizadas después del último cuadre (o del día si aún no hay cuadre)
 */
function obtenerActividadesPendientesRevisionAdmin(fechaStr = null) {
  const fecha = String(fechaStr || (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : fechaSeleccionada) || '').slice(0, 10);
  const cuadres = obtenerCuadresAdminPorFecha(fecha);
  const ultimoCuadre = cuadres.length > 0 ? cuadres[cuadres.length - 1] : null;
  const ultimoTs = ultimoCuadre && ultimoCuadre.revisadoHastaIso
    ? new Date(ultimoCuadre.revisadoHastaIso).getTime()
    : 0;

  const revisadas = [];
  const pendientes = [];
  const vistas = new Set();

  const clasificarLista = (registros, esSesionActual) => {
    if (!Array.isArray(registros) || registros.length === 0) return;
    let idxUltimoRetiro = -1;
    registros.forEach((r, idx) => {
      if (r && String(r.tipo || '').toUpperCase() === 'RETIRO CAJA') {
        const fr = String(r?.detalleRetiro?.fecha || _extraerFechaLocalDeRegistroCaja(r.hora) || fecha).slice(0, 10);
        if (fr === fecha) idxUltimoRetiro = idx;
      }
    });

    registros.forEach((r, idx) => {
      if (!_esTipoRegistroOperativoRevision(r)) return;
      const fr = _extraerFechaLocalDeRegistroCaja(r.hora) || fecha;
      if (fr !== fecha) return;

      const ts = r.hora ? new Date(r.hora).getTime() : 0;
      const horaTxt = r.hora && !Number.isNaN(ts) && typeof formatHora === 'function'
        ? formatHora(new Date(ts))
        : String(r.hora || '').slice(11, 16);
      const clave = `${fr}|${r.hora || idx}|${r.tipo || ''}|${String(r.descripcion || '').slice(0, 50)}`;
      if (vistas.has(clave)) return;
      vistas.add(clave);

      let yaRevisada = false;
      if (ultimoCuadre) {
        if (idxUltimoRetiro >= 0) {
          yaRevisada = idx < idxUltimoRetiro;
        } else if (!esSesionActual) {
          yaRevisada = ultimoTs > 0 ? (ts > 0 ? ts <= ultimoTs : true) : true;
        } else if (ultimoTs > 0 && ts > 0) {
          yaRevisada = ts <= ultimoTs;
        }
      }

      const item = {
        tipo: String(r.tipo || 'MOV').toUpperCase(),
        descripcion: String(r.descripcion || '').trim(),
        empleado: String(r.empleado || 'Operador').trim(),
        hab: r.hab || null,
        hora: horaTxt || '—',
        timestampIso: r.hora || '',
        revisada: yaRevisada
      };
      if (yaRevisada) revisadas.push(item);
      else pendientes.push(item);
    });
  };

  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      if (t && Array.isArray(t.registros)) clasificarLista(t.registros, false);
    });
  }
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.registros)) {
    clasificarLista(sesionActiva.registros, true);
  }

  const opsPendSet = new Set();
  pendientes.forEach(p => {
    if (p.empleado) opsPendSet.add(p.empleado);
  });

  return {
    fecha,
    ultimoCuadre,
    cuadres,
    revisadas,
    pendientes,
    operadoresPendientes: Array.from(opsPendSet)
  };
}

function renderResumenRevisionCuadreModal() {
  const info = obtenerActividadesPendientesRevisionAdmin(FECHA_HOY);
  const elUlt = document.getElementById('retiro-ultimo-cuadre-label');
  const elRes = document.getElementById('retiro-pendientes-resumen');
  const elLista = document.getElementById('retiro-pendientes-lista');

  if (elUlt) {
    if (info.ultimoCuadre) {
      const baseTxt = info.ultimoCuadre.baseDejadaTotal !== null && info.ultimoCuadre.baseDejadaTotal !== undefined
        ? ` · Dejó $${Number(info.ultimoCuadre.baseDejadaTotal).toFixed(2)}`
        : '';
      elUlt.innerText = `Último cuadre hoy: ${info.ultimoCuadre.hora || '—'}${baseTxt}`;
      elUlt.className = 'text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/70';
    } else {
      elUlt.innerText = 'Primer cuadre del día';
      elUlt.className = 'text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/70';
    }
  }

  if (elRes) {
    if (info.pendientes.length === 0) {
      elRes.innerHTML = info.ultimoCuadre
        ? '<span class="text-emerald-300">✓ Todas las actividades anteriores ya están revisadas.</span> Sin nuevos movimientos desde el último cuadre.'
        : 'Sin movimientos operativos registrados aún hoy.';
    } else {
      const habsCnt = info.pendientes.filter(p => p.tipo === 'CHECK-IN' || p.tipo === 'RESERVA' || p.tipo === 'CHECK-IN GRUPAL').length;
      const barCnt = info.pendientes.filter(p => p.tipo === 'VENTA_BAR').length;
      const actCnt = info.pendientes.filter(p => p.tipo === 'ACTIVIDADES').length;
      const partes = [];
      if (habsCnt > 0) partes.push(`${habsCnt} hab.`);
      if (barCnt > 0) partes.push(`${barCnt} bar`);
      if (actCnt > 0) partes.push(`${actCnt} aseo/limp.`);
      const opsTxt = info.operadoresPendientes.length > 0 ? ` · Personal: ${info.operadoresPendientes.join(', ')}` : '';
      elRes.innerHTML = `<strong class="text-amber-300">${info.pendientes.length} movimiento(s) por revisar</strong>${partes.length ? ' (' + partes.join(' · ') + ')' : ''}${_escRetiroHtml(opsTxt)}`;
    }
  }

  if (elLista) {
    if (info.pendientes.length === 0) {
      elLista.classList.add('hidden');
      elLista.innerHTML = '';
    } else {
      elLista.classList.remove('hidden');
      elLista.innerHTML = info.pendientes.slice().reverse().slice(0, 12).map(p => `
        <div class="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-md px-2 py-1 text-[10.5px]">
          <div class="min-w-0 truncate">
            <span class="font-bold text-teal-300 uppercase mr-1">${_escRetiroHtml(p.tipo)}</span>
            <span class="text-slate-200">${_escRetiroHtml(p.descripcion)}</span>
          </div>
          <span class="font-mono text-[9.5px] text-slate-400 shrink-0">${_escRetiroHtml(p.empleado)} · ${_escRetiroHtml(p.hora)}</span>
        </div>
      `).join('');
    }
  }
}

function abrirModalRetirarDinero() {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) {
    UIModal.aviso({
      titulo: 'Acceso Exclusivo de Administración',
      mensaje: 'Solo la Administradora puede realizar el cuadre de caja y retirar dinero.',
      tipo: 'alerta'
    });
    return;
  }
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Sin Sesión Activa',
      mensaje: 'Debe iniciar sesión con PIN para gestionar el cuadre y retiro de caja.',
      tipo: 'alerta'
    });
    return;
  }
  asegurarSesionActivaDelDiaActual();

  const res = calcularResumenDiarioHotel(FECHA_HOY);
  const inpDejarH = document.getElementById('retiro-dejar-hotel');
  const inpDejarB = document.getElementById('retiro-dejar-bar');
  const inpH = document.getElementById('retiro-monto-hotel');
  const inpB = document.getElementById('retiro-monto-bar');
  const inpO = document.getElementById('retiro-obs');
  const chkDef = document.getElementById('retiro-actualizar-base-default');

  const baseH = Math.max(0, Number(res.fondoHotel || 0));
  const baseB = Math.max(0, Number(res.fondoBar || 0));
  const retH = Math.max(0, _round2Caja(res.cajaContableHotel - baseH));
  const retB = Math.max(0, _round2Caja(res.cajaContableBar - baseB));

  if (inpDejarH) inpDejarH.value = baseH.toFixed(2);
  if (inpDejarB) inpDejarB.value = baseB.toFixed(2);
  if (inpH) inpH.value = retH.toFixed(2);
  if (inpB) inpB.value = retB.toFixed(2);
  if (inpO) inpO.value = '';
  if (chkDef) chkDef.checked = false;

  renderResumenRevisionCuadreModal();
  actualizarPreviewRetiroDinero();
  renderListaRetirosSesion();

  document.getElementById('modal-retirar-dinero')?.classList.remove('hidden');
  setTimeout(() => inpH?.focus(), 100);
}

function cerrarModalRetirarDinero() {
  document.getElementById('modal-retirar-dinero')?.classList.add('hidden');
}

function alCambiarBaseDejadaRetiro(caja) {
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  if (caja === 'hotel') {
    const dejar = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-dejar-hotel')?.value) || 0));
    const ret = Math.max(0, _round2Caja(res.cajaContableHotel - dejar));
    const inp = document.getElementById('retiro-monto-hotel');
    if (inp) inp.value = ret.toFixed(2);
  } else if (caja === 'bar') {
    const dejar = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-dejar-bar')?.value) || 0));
    const ret = Math.max(0, _round2Caja(res.cajaContableBar - dejar));
    const inp = document.getElementById('retiro-monto-bar');
    if (inp) inp.value = ret.toFixed(2);
  }
  actualizarPreviewRetiroDinero();
}

function alCambiarMontoRetiro(caja) {
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  if (caja === 'hotel') {
    const ret = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-monto-hotel')?.value) || 0));
    const dejar = Math.max(0, _round2Caja(res.cajaContableHotel - ret));
    const inpD = document.getElementById('retiro-dejar-hotel');
    if (inpD) inpD.value = dejar.toFixed(2);
  } else if (caja === 'bar') {
    const ret = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-monto-bar')?.value) || 0));
    const dejar = Math.max(0, _round2Caja(res.cajaContableBar - ret));
    const inpD = document.getElementById('retiro-dejar-bar');
    if (inpD) inpD.value = dejar.toFixed(2);
  }
  actualizarPreviewRetiroDinero();
}

function llenarRetiroRecaudado(caja) {
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  if (caja === 'hotel') {
    const rec = Math.max(0, res.disponibleRetiroHotel);
    const inp = document.getElementById('retiro-monto-hotel');
    const inpD = document.getElementById('retiro-dejar-hotel');
    if (inp) inp.value = rec.toFixed(2);
    if (inpD) inpD.value = Math.max(0, _round2Caja(res.cajaContableHotel - rec)).toFixed(2);
  } else if (caja === 'bar') {
    const rec = Math.max(0, res.disponibleRetiroBar);
    const inp = document.getElementById('retiro-monto-bar');
    const inpD = document.getElementById('retiro-dejar-bar');
    if (inp) inp.value = rec.toFixed(2);
    if (inpD) inpD.value = Math.max(0, _round2Caja(res.cajaContableBar - rec)).toFixed(2);
  } else if (caja === 'todo') {
    const recH = Math.max(0, res.disponibleRetiroHotel);
    const recB = Math.max(0, res.disponibleRetiroBar);
    const inpH = document.getElementById('retiro-monto-hotel');
    const inpB = document.getElementById('retiro-monto-bar');
    const inpDH = document.getElementById('retiro-dejar-hotel');
    const inpDB = document.getElementById('retiro-dejar-bar');
    if (inpH) inpH.value = recH.toFixed(2);
    if (inpB) inpB.value = recB.toFixed(2);
    if (inpDH) inpDH.value = Math.max(0, _round2Caja(res.cajaContableHotel - recH)).toFixed(2);
    if (inpDB) inpDB.value = Math.max(0, _round2Caja(res.cajaContableBar - recB)).toFixed(2);
  }
  actualizarPreviewRetiroDinero();
}

function actualizarPreviewRetiroDinero() {
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  const valH = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-monto-hotel')?.value) || 0));
  const valB = Math.max(0, _round2Caja(parseFloat(document.getElementById('retiro-monto-bar')?.value) || 0));
  const totalRet = _round2Caja(valH + valB);

  const quedaCajaUnica = _round2Caja(res.cajaFisicaTotal - totalRet);
  const quedaH = _round2Caja(res.cajaContableHotel - valH);
  const quedaB = _round2Caja(res.cajaContableBar - valB);

  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
  setT('retiro-caja-unica-total', '$' + res.cajaFisicaTotal.toFixed(2));
  setT('retiro-caja-unica-base', '$' + res.fondoTotal.toFixed(2));
  setT('retiro-caja-unica-rec', (res.netoEfectivoCajaUnicaDia < 0 ? '-$' : '+$') + Math.abs(res.netoEfectivoCajaUnicaDia).toFixed(2));
  const btnBaseCfg = document.getElementById('btn-retiro-dejar-base-config');
  if (btnBaseCfg) {
    btnBaseCfg.innerText = `Dejar base configurada ($${res.fondoTotal.toFixed(2)})`;
  }

  setT('retiro-disp-hotel', '$' + res.cajaContableHotel.toFixed(2));
  setT('retiro-rec-hotel', (res.netoEfectivoHotelDia < 0 ? '-$' : '+$') + Math.abs(res.netoEfectivoHotelDia).toFixed(2));
  setT('retiro-disp-bar', '$' + res.cajaContableBar.toFixed(2));
  setT('retiro-rec-bar', (res.netoEfectivoBarDia < 0 ? '-$' : '+$') + Math.abs(res.netoEfectivoBarDia).toFixed(2));
  setT('retiro-total-preview', '$' + totalRet.toFixed(2));

  const elQUnica = document.getElementById('retiro-queda-unica');
  if (elQUnica) {
    elQUnica.innerText = (quedaCajaUnica < 0 ? '-$' : '$') + Math.abs(quedaCajaUnica).toFixed(2);
    elQUnica.className = quedaCajaUnica < 0
      ? 'font-mono font-extrabold text-rose-400'
      : (Math.abs(quedaCajaUnica - res.fondoTotal) < 0.01 ? 'font-mono font-extrabold text-emerald-400' : 'font-mono font-extrabold text-white');
  }

  const elQH = document.getElementById('retiro-queda-hotel');
  if (elQH) {
    elQH.innerText = (quedaH < 0 ? '-$' : '$') + Math.abs(quedaH).toFixed(2);
    elQH.className = quedaH < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-emerald-300';
  }
  const elQB = document.getElementById('retiro-queda-bar');
  if (elQB) {
    elQB.innerText = (quedaB < 0 ? '-$' : '$') + Math.abs(quedaB).toFixed(2);
    elQB.className = quedaB < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-sky-300';
  }

  const btnConf = document.getElementById('btn-confirmar-retiro-dinero');
  if (btnConf) {
    btnConf.innerText = totalRet > 0
      ? `Confirmar Cuadre de Caja y Retirar $${totalRet.toFixed(2)}`
      : 'Confirmar Cuadre de Caja (Revisado · Sin Retiro $0.00)';
  }

  const errEl = document.getElementById('retiro-error-msg');
  if (errEl) {
    if (totalRet > res.cajaFisicaTotal + 0.001) {
      errEl.innerText = `No puede retirar $${totalRet.toFixed(2)}: en la caja física solo hay $${res.cajaFisicaTotal.toFixed(2)} disponibles.`;
      errEl.className = 'text-[11px] font-semibold text-rose-400 pt-1';
      errEl.classList.remove('hidden');
    } else if (quedaCajaUnica < res.fondoTotal - 0.001 && totalRet > 0) {
      errEl.innerText = `Aviso: al retirar $${totalRet.toFixed(2)} quedará $${quedaCajaUnica.toFixed(2)} en caja (menor a la base configurada de $${res.fondoTotal.toFixed(2)}).`;
      errEl.className = 'text-[11px] font-semibold text-amber-300 pt-1';
      errEl.classList.remove('hidden');
    } else {
      errEl.innerText = '';
      errEl.classList.add('hidden');
    }
  }
}

function renderListaRetirosSesion() {
  const wrap = document.getElementById('retiro-historial-wrap');
  const cont = document.getElementById('lista-retiros-sesion');
  if (!wrap || !cont) return;
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  const lista = Array.isArray(res.retirosListado) ? res.retirosListado : [];
  wrap.classList.toggle('hidden', lista.length === 0);
  if (lista.length === 0) {
    cont.innerHTML = '';
    return;
  }
  cont.innerHTML = lista.slice().reverse().map(r => {
    const partes = [];
    if (Number(r.montoHotel || 0) > 0) partes.push(`Hotel: $${Number(r.montoHotel).toFixed(2)}`);
    if (Number(r.montoBar || 0) > 0) partes.push(`Bar: $${Number(r.montoBar).toFixed(2)}`);
    const baseTxt = r.baseDejadaTotal !== null && r.baseDejadaTotal !== undefined
      ? ` · Dejó $${Number(r.baseDejadaTotal).toFixed(2)}`
      : '';
    return `
      <div class="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-[11px]">
        <div class="min-w-0">
          <span class="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-700/70 mr-1">✓ Cuadre</span>
          <strong class="text-[#f3dfae] font-mono">-$${Number(r.total || 0).toFixed(2)}</strong>
          <span class="text-slate-300 ml-1">${partes.length ? partes.join(' · ') : 'Revisión sin retiro'}${baseTxt}</span>
          ${r.nota ? `<span class="text-slate-400 block text-[10px] truncate">${_escRetiroHtml(r.nota)}</span>` : ''}
        </div>
        <span class="font-mono text-[10px] text-slate-400 shrink-0">${_escRetiroHtml(r.hora || '')}</span>
      </div>
    `;
  }).join('');
}

function confirmarRetiroDineroAdmin(valoresDirectos = null) {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) return null;
  if (!sesionActiva || !sesionActiva.empleado) return null;

  const resHoy = calcularResumenDiarioHotel(FECHA_HOY);
  const { fondoTotal, fondoHotel, fondoBar } = obtenerFondoFijoCajaUnica();

  let montoHotel = 0;
  let montoBar = 0;
  if (valoresDirectos && valoresDirectos.montoHotel === undefined && valoresDirectos.montoBar === undefined &&
      (valoresDirectos.baseDejadaHotel !== undefined || valoresDirectos.baseDejadaBar !== undefined)) {
    const targetH = valoresDirectos.baseDejadaHotel !== undefined ? Math.max(0, Number(valoresDirectos.baseDejadaHotel)) : fondoHotel;
    const targetB = valoresDirectos.baseDejadaBar !== undefined ? Math.max(0, Number(valoresDirectos.baseDejadaBar)) : fondoBar;
    montoHotel = Math.max(0, _round2Caja(resHoy.cajaContableHotel - targetH));
    montoBar = Math.max(0, _round2Caja(resHoy.cajaContableBar - targetB));
  } else {
    const rawH = valoresDirectos && valoresDirectos.montoHotel !== undefined
      ? valoresDirectos.montoHotel
      : document.getElementById('retiro-monto-hotel')?.value;
    const rawB = valoresDirectos && valoresDirectos.montoBar !== undefined
      ? valoresDirectos.montoBar
      : document.getElementById('retiro-monto-bar')?.value;
    montoHotel = _round2Caja(parseFloat(rawH) || 0);
    montoBar = _round2Caja(parseFloat(rawB) || 0);
  }

  const notaRaw = valoresDirectos && valoresDirectos.nota !== undefined
    ? valoresDirectos.nota
    : (document.getElementById('retiro-obs')?.value || '');
  const nota = String(notaRaw || '').replace(/[<>]/g, '').trim();

  const actualizarBaseConfig = valoresDirectos && valoresDirectos.actualizarBaseConfig !== undefined
    ? Boolean(valoresDirectos.actualizarBaseConfig)
    : Boolean(document.getElementById('retiro-actualizar-base-default')?.checked);

  const permitirEnCero = !valoresDirectos || Boolean(valoresDirectos.permitirCuadreEnCero);

  if (montoHotel < 0 || montoBar < 0 || (!permitirEnCero && montoHotel <= 0 && montoBar <= 0)) {
    UIModal.aviso({
      titulo: 'Cantidad Requerida',
      mensaje: 'Ingrese un monto mayor a $0.00 en la parte de Hotel, Bar o en ambas.',
      tipo: 'alerta'
    });
    return null;
  }

  const total = _round2Caja(montoHotel + montoBar);
  const dispSesionTotal = _round2Caja(fondoTotal + Number(sesionActiva.recaudadoEfectivoHospedaje || 0) + Number(sesionActiva.recaudadoEfectivoBar || 0));
  const dispCajaUnica = Math.max(resHoy.cajaFisicaTotal, dispSesionTotal);

  if (total > dispCajaUnica + 0.001) {
    UIModal.aviso({
      titulo: 'Fondos Insuficientes en Caja',
      mensaje: `No puede retirar $${total.toFixed(2)} porque la caja física única dispone de $${dispCajaUnica.toFixed(2)} en efectivo.`,
      tipo: 'alerta'
    });
    return null;
  }

  const baseDejadaHotel = Math.max(0, _round2Caja(resHoy.cajaContableHotel - montoHotel));
  const baseDejadaBar = Math.max(0, _round2Caja(resHoy.cajaContableBar - montoBar));
  const baseDejadaTotal = _round2Caja(baseDejadaHotel + baseDejadaBar);

  // Recopilar actividades de empleados pendientes de revisión antes de sellar el cuadre
  const infoRevAntes = obtenerActividadesPendientesRevisionAdmin(FECHA_HOY);

  if (montoHotel > 0) registrarEgresoHospedaje(montoHotel);
  if (montoBar > 0) registrarEgresoBar(montoBar);

  if (actualizarBaseConfig) {
    configCajas = {
      fondoFijoHospedaje: baseDejadaHotel,
      fondoFijoBar: baseDejadaBar
    };
    if (typeof guardarStorage === 'function') {
      guardarStorage('config_cajas', configCajas, true);
    }
    sesionActiva.fondoInicialHospedaje = baseDejadaHotel;
    sesionActiva.fondoInicialBar = baseDejadaBar;
  }

  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  const ahoraIso = ahora.toISOString();
  const horaStr = typeof formatHora === 'function' ? formatHora(ahora) : (typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : ahoraIso.slice(11, 16));
  const fechaStr = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahora) : FECHA_HOY;
  const operador = sesionActiva.empleado.nombre || 'Administradora';

  const registroRetiro = {
    id: 'RET-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
    fecha: fechaStr,
    hora: horaStr,
    timestampIso: ahoraIso,
    revisadoHastaIso: ahoraIso,
    esCuadreCaja: true,
    montoHotel,
    montoBar,
    total,
    baseDejadaHotel,
    baseDejadaBar,
    baseDejadaTotal,
    baseConfigHotel: Number(configCajas?.fondoFijoHospedaje ?? fondoHotel),
    baseConfigBar: Number(configCajas?.fondoFijoBar ?? fondoBar),
    actividadesRevisadasCount: infoRevAntes.pendientes.length,
    operadoresRevisados: infoRevAntes.operadoresPendientes,
    nota,
    operador
  };

  if (!Array.isArray(sesionActiva.retirosAdmin)) sesionActiva.retirosAdmin = [];
  sesionActiva.retirosAdmin.push(registroRetiro);

  if (typeof cuadresAdmin !== 'undefined') {
    if (!Array.isArray(cuadresAdmin)) cuadresAdmin = [];
    if (!cuadresAdmin.some(c => c && String(c.id) === String(registroRetiro.id))) {
      cuadresAdmin.push(registroRetiro);
      if (cuadresAdmin.length > 400) cuadresAdmin = cuadresAdmin.slice(-400);
    }
    if (typeof guardarStorage === 'function') {
      guardarStorage('cuadres_admin', cuadresAdmin, true);
    }
  }

  const partes = [];
  if (montoHotel > 0) partes.push(`Hotel -$${montoHotel.toFixed(2)}`);
  if (montoBar > 0) partes.push(`Bar -$${montoBar.toFixed(2)}`);
  const descBase = `Base dejada: $${baseDejadaTotal.toFixed(2)} (H: $${baseDejadaHotel.toFixed(2)} · B: $${baseDejadaBar.toFixed(2)})`;
  const desc = total > 0
    ? `Cuadre de caja y retiro: ${partes.join(' · ')} (Total $${total.toFixed(2)}) · ${descBase}${nota ? ' · ' + nota : ''}`
    : `Cuadre de caja sin retiro ($0.00) · Actividades revisadas · ${descBase}${nota ? ' · ' + nota : ''}`;

  if (typeof registrarAccion === 'function') {
    registrarAccion('RETIRO CAJA', desc, null, {
      retiroHotel: montoHotel,
      retiroBar: montoBar,
      esCuadreCaja: true,
      detalleRetiro: registroRetiro
    });
  }
  guardarStorage('sesion_activa', sesionActiva, true);

  const resPost = calcularResumenDiarioHotel(FECHA_HOY);
  actualizarIndicadoresCajaHeader();
  if (typeof renderAdminResumenDiario === 'function' && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    renderAdminResumenDiario();
  }
  if (typeof renderAdminCajas === 'function') {
    renderAdminCajas();
  }
  if (typeof renderAdminResumenEmpleados === 'function' && typeof tabAdminActivo !== 'undefined' && tabAdminActivo === 'resumen') {
    renderAdminResumenEmpleados();
  }

  cerrarModalRetirarDinero();
  UIModal.aviso({
    titulo: 'Cuadre de Caja y Retiro Confirmado',
    subtitulo: `Actividades revisadas hasta ${horaStr} · Retiro: $${total.toFixed(2)} USD`,
    mensaje: desc,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Retirado Hotel / Bar', valor: `Hotel -$${montoHotel.toFixed(2)} · Bar -$${montoBar.toFixed(2)}` },
      { etiqueta: 'Base que queda en Caja', valor: `$${baseDejadaTotal.toFixed(2)} (Hotel $${baseDejadaHotel.toFixed(2)} · Bar $${baseDejadaBar.toFixed(2)})` },
      { etiqueta: 'Control de Empleados', valor: `✓ Revisado hasta ${horaStr} (${infoRevAntes.pendientes.length} mov. verificados)` },
      { etiqueta: 'Base Configurada en Admin', valor: `$${resPost.fondoTotal.toFixed(2)} (H $${resPost.fondoHotel.toFixed(2)} · B $${resPost.fondoBar.toFixed(2)})` }
    ]
  });
  return registroRetiro;
}
