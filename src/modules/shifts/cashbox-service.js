/* ==========================================================================
   HOTEL NORTE — CONTROL DE CAJA FÍSICA ÚNICA ($250 FIJO) Y RESUMEN DIARIO
   Archivo: src/modules/shifts/cashbox-service.js
   Físicamente existe UNA sola caja ($250.00 base fija), dividida contablemente
   en Hospedaje (Hotel) y Bar para claridad contable diaria sin incongruencias.
   ========================================================================== */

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

  const listaDia = (typeof registrosDiarios === 'object' && registrosDiarios && Array.isArray(registrosDiarios[fecha]))
    ? registrosDiarios[fecha]
    : [];

  listaDia.forEach(h => {
    if (!h) return;

    // 1. Estancias pasadas / finalizadas del mismo día (incl. momentos y salidas tempranas)
    if (Array.isArray(h.estanciasPasadas)) {
      h.estanciasPasadas.forEach((est, idxEst) => {
        if (!est) return;
        const ad = Math.max(0, Number(est.adultos ?? est.numHuespedes ?? 1));
        const ni = Math.max(0, Number(est.ninos ?? 0));
        const pagBruto = Math.max(0, Number(est.pagado || 0));
        const deb = Math.max(0, Number(est.debito || 0));
        const barPagEst = calcularBarPagadoEnObjetoHab(est);
        const pagHosp = Math.max(0, _round2Caja(pagBruto - barPagEst));
        const esEfectivo = !est.metodoPago || String(est.metodoPago) === 'Efectivo';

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
      const ad = Math.max(0, Number(h.adultos ?? h.numHuespedes ?? 1));
      const ni = Math.max(0, Number(h.ninos ?? 0));
      const pagBruto = Math.max(0, Number(h.pagado || 0));
      const deb = Math.max(0, Number(h.debito || 0));

      porCobrarDia = _round2Caja(porCobrarDia + deb);
      acumularPrestamosYReembolsos(h);

      let pagHospContabilizadoHoy = 0;
      if (!esContinuacion) {
        const barPagHab = calcularBarPagadoEnObjetoHab(h);
        pagHospContabilizadoHoy = Math.max(0, _round2Caja(pagBruto - barPagHab));
        const esEfectivo = !h.metodoPago || String(h.metodoPago) === 'Efectivo';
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
      const esEfectivo = !v.metodoPago || String(v.metodoPago) === 'Efectivo';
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
  const gastosListado = Array.from(gastosMap.values());
  let gastosHotelDia = 0;
  let anticiposDia = 0;
  gastosListado.forEach(g => {
    const m = Math.max(0, Number(g.monto || 0));
    if (g.tipo === 'anticipo') anticiposDia = _round2Caja(anticiposDia + m);
    else gastosHotelDia = _round2Caja(gastosHotelDia + m);
  });

  // 5. Retiros de Administradora estrictamente del día `fecha`
  const retirosMap = new Map();
  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.retirosAdmin)) {
    sesionActiva.retirosAdmin.forEach(r => {
      if (!r) return;
      const fr = String(r.fecha || '').slice(0, 10);
      if (fr === fecha) retirosMap.set(r.id || `${fr}-${r.hora}-${r.total}`, r);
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
          retirosMap.set(idRet, {
            id: idRet,
            fecha: fr,
            hora: det?.hora || (reg.hora && typeof formatHora === 'function' ? formatHora(new Date(reg.hora)) : ''),
            montoHotel: mH,
            montoBar: mB,
            total: tot,
            nota: det?.nota || '',
            operador: det?.operador || reg.empleado || 'Administradora'
          });
        }
      });
    });
  }
  const retirosListado = Array.from(retirosMap.values());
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

    // Caja Física Única ($250 base fija) + División Contable Hotel / Bar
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

  // Recaudado y Por Cobrar estrictamente del día seleccionado
  actualizarConPulso(document.getElementById('top-pagado'), '$' + res.recaudadoTotalDia.toFixed(2));
  actualizarConPulso(document.getElementById('top-debito'), '$' + res.porCobrarDia.toFixed(2));

  if (typeof actualizarBadgeGastosHeader === 'function') actualizarBadgeGastosHeader();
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
   RETIRO DE DINERO GERENCIAL — CAJA FÍSICA ÚNICA ($250 BASE) DIVIDIDA EN HOTEL/BAR
   ========================================================================== */

function abrirModalRetirarDinero() {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) {
    UIModal.aviso({
      titulo: 'Acceso Exclusivo de Administración',
      mensaje: 'Solo la Administradora puede registrar retiros de dinero de la caja.',
      tipo: 'alerta'
    });
    return;
  }
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Sin Sesión Activa',
      mensaje: 'Debe iniciar sesión con PIN para gestionar retiros de caja.',
      tipo: 'alerta'
    });
    return;
  }
  asegurarSesionActivaDelDiaActual();

  const inpH = document.getElementById('retiro-monto-hotel');
  const inpB = document.getElementById('retiro-monto-bar');
  const inpO = document.getElementById('retiro-obs');
  if (inpH) inpH.value = '';
  if (inpB) inpB.value = '';
  if (inpO) inpO.value = '';

  actualizarPreviewRetiroDinero();
  renderListaRetirosSesion();

  document.getElementById('modal-retirar-dinero')?.classList.remove('hidden');
  setTimeout(() => inpH?.focus(), 100);
}

function cerrarModalRetirarDinero() {
  document.getElementById('modal-retirar-dinero')?.classList.add('hidden');
}

function llenarRetiroRecaudado(caja) {
  const res = calcularResumenDiarioHotel(FECHA_HOY);
  if (caja === 'hotel') {
    const rec = Math.max(0, res.disponibleRetiroHotel);
    const inp = document.getElementById('retiro-monto-hotel');
    if (inp) inp.value = rec > 0 ? rec.toFixed(2) : '';
  } else if (caja === 'bar') {
    const rec = Math.max(0, res.disponibleRetiroBar);
    const inp = document.getElementById('retiro-monto-bar');
    if (inp) inp.value = rec > 0 ? rec.toFixed(2) : '';
  } else if (caja === 'todo') {
    const inpH = document.getElementById('retiro-monto-hotel');
    const inpB = document.getElementById('retiro-monto-bar');
    if (inpH) inpH.value = res.disponibleRetiroHotel > 0 ? res.disponibleRetiroHotel.toFixed(2) : '';
    if (inpB) inpB.value = res.disponibleRetiroBar > 0 ? res.disponibleRetiroBar.toFixed(2) : '';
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
    elQH.className = quedaH < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-emerald-400';
  }
  const elQB = document.getElementById('retiro-queda-bar');
  if (elQB) {
    elQB.innerText = (quedaB < 0 ? '-$' : '$') + Math.abs(quedaB).toFixed(2);
    elQB.className = quedaB < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-sky-400';
  }

  const errEl = document.getElementById('retiro-error-msg');
  if (errEl) {
    if (totalRet > res.cajaFisicaTotal + 0.001) {
      errEl.innerText = `No puede retirar $${totalRet.toFixed(2)}: en la caja física única solo hay $${res.cajaFisicaTotal.toFixed(2)} disponibles.`;
      errEl.classList.remove('hidden');
    } else if (quedaCajaUnica < res.fondoTotal - 0.001 && totalRet > 0) {
      errEl.innerText = `Aviso: al retirar $${totalRet.toFixed(2)} quedaría menos del fondo fijo de $${res.fondoTotal.toFixed(2)} en caja ($${quedaCajaUnica.toFixed(2)}).`;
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
    return `
      <div class="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-[11px]">
        <div class="min-w-0">
          <strong class="text-[#f3dfae] font-mono">-$${Number(r.total || 0).toFixed(2)}</strong>
          <span class="text-slate-300 ml-1.5">${partes.join(' · ')}</span>
          ${r.nota ? `<span class="text-slate-400 block text-[10px] truncate">${r.nota}</span>` : ''}
        </div>
        <span class="font-mono text-[10px] text-slate-400 shrink-0">${r.hora || ''}</span>
      </div>
    `;
  }).join('');
}

function confirmarRetiroDineroAdmin(valoresDirectos = null) {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) return null;
  if (!sesionActiva || !sesionActiva.empleado) return null;

  const rawH = valoresDirectos && valoresDirectos.montoHotel !== undefined
    ? valoresDirectos.montoHotel
    : document.getElementById('retiro-monto-hotel')?.value;
  const rawB = valoresDirectos && valoresDirectos.montoBar !== undefined
    ? valoresDirectos.montoBar
    : document.getElementById('retiro-monto-bar')?.value;
  const notaRaw = valoresDirectos && valoresDirectos.nota !== undefined
    ? valoresDirectos.nota
    : (document.getElementById('retiro-obs')?.value || '');

  const montoHotel = _round2Caja(parseFloat(rawH) || 0);
  const montoBar = _round2Caja(parseFloat(rawB) || 0);
  const nota = String(notaRaw || '').replace(/[<>]/g, '').trim();

  if (montoHotel < 0 || montoBar < 0 || (montoHotel <= 0 && montoBar <= 0)) {
    UIModal.aviso({
      titulo: 'Cantidad Requerida',
      mensaje: 'Ingrese un monto mayor a $0.00 en la parte de Hotel, Bar o en ambas.',
      tipo: 'alerta'
    });
    return null;
  }

  const total = _round2Caja(montoHotel + montoBar);
  const resHoy = calcularResumenDiarioHotel(FECHA_HOY);
  const { fondoTotal } = obtenerFondoFijoCajaUnica();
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

  if (montoHotel > 0) registrarEgresoHospedaje(montoHotel);
  if (montoBar > 0) registrarEgresoBar(montoBar);

  const ahora = new Date();
  const horaStr = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(ahora);
  const fechaStr = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahora) : FECHA_HOY;
  const operador = sesionActiva.empleado.nombre || 'Administradora';

  const registroRetiro = {
    id: 'RET-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
    fecha: fechaStr,
    hora: horaStr,
    montoHotel,
    montoBar,
    total,
    nota,
    operador
  };

  if (!Array.isArray(sesionActiva.retirosAdmin)) sesionActiva.retirosAdmin = [];
  sesionActiva.retirosAdmin.push(registroRetiro);

  const partes = [];
  if (montoHotel > 0) partes.push(`Hotel -$${montoHotel.toFixed(2)}`);
  if (montoBar > 0) partes.push(`Bar -$${montoBar.toFixed(2)}`);
  const desc = `Retiro de caja: ${partes.join(' · ')} (Total $${total.toFixed(2)})${nota ? ' · ' + nota : ''}`;

  if (typeof registrarAccion === 'function') {
    registrarAccion('RETIRO CAJA', desc, null, {
      retiroHotel: montoHotel,
      retiroBar: montoBar,
      detalleRetiro: registroRetiro
    });
  }
  guardarStorage('sesion_activa', sesionActiva, true);

  const resPost = calcularResumenDiarioHotel(FECHA_HOY);
  actualizarIndicadoresCajaHeader();
  if (typeof renderAdminResumenDiario === 'function' && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    renderAdminResumenDiario();
  }

  cerrarModalRetirarDinero();
  UIModal.aviso({
    titulo: 'Retiro de Dinero Registrado',
    subtitulo: `Total retirado: $${total.toFixed(2)} USD`,
    mensaje: desc,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Contabilidad Hotel', valor: '-$' + montoHotel.toFixed(2) },
      { etiqueta: 'Contabilidad Bar', valor: '-$' + montoBar.toFixed(2) },
      { etiqueta: 'Queda en Caja Física Única', valor: '$' + resPost.cajaFisicaTotal.toFixed(2) },
      { etiqueta: 'Fondo Fijo de Caja', valor: '$' + resPost.fondoTotal.toFixed(2) }
    ]
  });
  return registroRetiro;
}
