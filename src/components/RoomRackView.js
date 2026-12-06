/* ==========================================================================
   HOTEL NORTE — COMPONENTE DE VISTA RACK DE HABITACIONES
   Archivo: src/components/RoomRackView.js
   Soporte completo para Distribución Oficial: 61 Habitaciones en 4 Pisos
   ========================================================================== */

function actualizarContadoresCatalogoUI(listaConfig = null) {
  if (typeof calcularResumenCatalogoHabitaciones !== 'function') return;
  const cfg = Array.isArray(listaConfig)
    ? listaConfig
    : (typeof obtenerHabitacionesConfig === 'function' ? obtenerHabitacionesConfig() : DISTRIBUCION_HOTEL_NORTE);
  const res = calcularResumenCatalogoHabitaciones(cfg);
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

  setTxt('planilla-resumen-capacidad', `Hotel Norte · Registro Oficial de Recepción (${res.totalHabitaciones} Habitaciones · Capacidad: ${res.capacidadTotal} Personas)`);
  setTxt('rehab-total-habs-hint', `Se muestran las ${res.totalHabitaciones} habitaciones del Hotel Norte con su piso, tipo, baño, capacidad y estado actual.`);
}

function filtrarPiso(pisoId) {
  filtroPisoActivo = (pisoId !== 'todos' && filtroPisoActivo === pisoId) ? 'todos' : pisoId;
  const botonesPiso = ['pb', 'piso1', 'piso2', 'piso3'];
  botonesPiso.forEach(id => {
    const btn = document.getElementById('fp-' + id);
    if (!btn) return;
    btn.className = (id === filtroPisoActivo)
      ? 'px-2.5 py-1 rounded-md bg-blue-800 text-white border border-blue-500 font-semibold text-xs transition shadow-2xs cursor-pointer'
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium text-xs transition cursor-pointer';
  });
  renderCuadrados();
  if (modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
}

function filtrarTipo(tipoId) {
  filtroTipoActivo = (tipoId !== 'todos' && filtroTipoActivo === tipoId) ? 'todos' : tipoId;
  const botonesTipo = ['individual', 'matrimonial', 'doble', 'triple', 'cuadruple', 'quintuple'];
  botonesTipo.forEach(id => {
    const btn = document.getElementById('ft-' + id);
    if (!btn) return;
    btn.className = (id === filtroTipoActivo)
      ? 'px-2.5 py-1 rounded-md bg-blue-800 text-white border border-blue-500 font-semibold text-xs transition shadow-2xs cursor-pointer'
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium text-xs transition cursor-pointer';
  });
  renderCuadrados();
  if (modoVistaActual === 'hoja' && typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
}

/**
 * Construye una tarjeta distinguida de color teal/turquesa para representar
 * un alquiler del momento / estancia finalizada al final del mismo piso en el Rack.
 */
function crearTarjetaMomentoPasadoRack(hab, est, idx) {
  const tieneDebito = Number(est.debito || 0) > 0.05;
  const pagadoVal = Number(est.pagado || 0);
  const debitoVal = Number(est.debito || 0);
  const adCnt = Number(est.adultos ?? est.numHuespedes ?? 1);
  const niCnt = Number(est.ninos ?? 0);
  const codigoPers = adCnt > 0 && niCnt > 0 ? `${adCnt}A+${niCnt}N` : (adCnt > 0 ? `${adCnt}A` : `${niCnt}N`);

  let matchBusq = false;
  if (busquedaActivosTexto) {
    matchBusq =
      String(est.huesped || '').toLowerCase().includes(busquedaActivosTexto) ||
      String(est.cedula || '').includes(busquedaActivosTexto) ||
      String(hab.numero || '').includes(busquedaActivosTexto);
  }

  const card = document.createElement('div');
  card.setAttribute('data-momento-hab', String(hab.numero));
  card.setAttribute('data-momento-piso', String(hab.pisoId || ''));
  card.className = 'room-card room-momento-pasado p-3.5 cursor-pointer flex flex-col'
    + (matchBusq ? ' ring-2 ring-teal-300' : '')
    + (tieneDebito ? ' room-bar-alerta' : '');
  card.onclick = () => {
    if (typeof verDetalleEstanciaPasada === 'function') verDetalleEstanciaPasada(hab.id, idx);
  };

  const etiquetaSalida = est.esMomento
    ? 'MOMENTO · SALIDA'
    : ((hab.estanciasPasadas && hab.estanciasPasadas.length > 1) ? `${idx + 1}ª SALIDA` : 'SALIDA · CHECK-OUT');
  const badge = `<span class="bg-cyan-950/70 text-cyan-200 border border-cyan-300/50 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide">${etiquetaSalida}</span>`;

  const estadoTexto = est.estadoEstancia === 'cambio_habitacion'
    ? `Trasladado a #${est.habitacionDestino || '-'}`
    : 'Estancia finalizada';

  const pieDerecha = tieneDebito
    ? `<span class="text-amber-300 bg-amber-950/90 border border-amber-600 px-1.5 py-0.5 rounded font-bold font-mono text-[10px]">Debe $${debitoVal.toFixed(2)}</span>`
    : `<span class="text-teal-200 font-mono font-bold text-[10px]">Pagado: $${pagadoVal.toFixed(2)}</span>`;

  card.innerHTML = `
    <div class="flex items-center justify-between pb-1.5 border-b border-teal-500/30 shrink-0">
      <span class="font-extrabold text-3xl leading-none font-mono text-white tracking-tight">${hab.numero}</span>
      ${badge}
    </div>
    <div class="mt-2.5 flex-1 uppercase overflow-hidden">
      <div class="text-sm font-extrabold text-teal-200 uppercase truncate">${hab.tipo}</div>
      <div class="text-sm font-extrabold text-white uppercase truncate mt-1">${est.huesped || 'HUÉSPED'}</div>
      <div class="text-[11px] text-teal-200 font-mono font-semibold uppercase truncate mt-1">${est.horaEntrada || '—'} → ${est.horaSalida || '—'}</div>
    </div>
    <div class="flex items-center justify-between text-xs pt-1.5 mt-auto border-t border-teal-500/30 shrink-0">
      <span class="text-teal-300/90 font-semibold uppercase truncate">${estadoTexto}</span>
      ${pieDerecha}
    </div>
  `;

  return card;
}

let _ultimoContextoAnimacionRack = null;

function _esMadrugadaPre3AMRack(obj) {
  if (!obj || obj.esMomento) return false;
  if (obj.salidaMediodiaMismoDia || obj.politicaMadrugada === 'hoy_mediodia') return true;
  const hStr = String(obj.horaEntrada || obj.horaRegistro || '');
  const m = hStr.match(/^(\d{1,2}):(\d{2})/);
  return Boolean(m && parseInt(m[1], 10) >= 0 && parseInt(m[1], 10) < 3);
}

function obtenerHabitacionesRackConMadrugada(fecha) {
  const habsBase = obtenerHabitacionesDia(fecha);
  const hoyRef = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : fecha;

  // En el día actual:
  // 1) Habitaciones ingresadas hoy de madrugada (00:00–02:59) o pendientes de checkout de ayer NO deben figurar como Disponibles;
  //    aparecen como "Check-out pendiente (Día anterior)" apuntando al registro real para permitir su salida.
  // 2) Habitaciones cuyo checkout pendiente de ayer acaba de realizarse deben figurar como "Pendiente de limpieza".
  if (fecha === hoyRef) {
    const ayerRef = typeof sumarDiasISO === 'function' ? sumarDiasISO(hoyRef, -1) : '';
    const habsAyer = ayerRef && typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(ayerRef) : [];
    return habsBase.map(h => {
      if (!h) return h;
      const esMadrugadaActivaHoy = Boolean(h.estado === 'ocupada' && !h.esMomento && _esMadrugadaPre3AMRack(h) && (!h.fechaIngreso || h.fechaIngreso === hoyRef));
      const hAyer = Array.isArray(habsAyer) ? habsAyer.find(x => x && x.id === h.id) : null;
      const esPendienteAyer = Boolean(!esMadrugadaActivaHoy && h.estado === 'libre' && hAyer && hAyer.estado === 'ocupada' && !hAyer.horaSalida);

      if (esMadrugadaActivaHoy || esPendienteAyer) {
        const hOrigen = esMadrugadaActivaHoy ? h : hAyer;
        return {
          ...hOrigen,
          estado: 'ocupada',
          esCheckoutPendienteDiaAnterior: true,
          habOrigenReal: hOrigen,
          estanciasPasadas: []
        };
      }

      if (h.estado === 'libre' && !h.pendienteLimpieza && !h.limpiezaCompletadaHoy && hAyer && hAyer.pendienteLimpieza && !hAyer.limpiezaCompletadaHoy) {
        return {
          ...h,
          pendienteLimpieza: true,
          ultimaSalidaParaLimpieza: hAyer.ultimaSalidaParaLimpieza || ''
        };
      }
      return h;
    });
  }

  // Si se consulta ayer, incluir habitaciones que entraron hoy de madrugada (00:00–02:59) porque cuentan como noche de ayer
  if (fecha < hoyRef && typeof sumarDiasISO === 'function' && fecha === sumarDiasISO(hoyRef, -1)) {
    const habsHoy = obtenerHabitacionesDia(hoyRef);
    return habsBase.map(h => {
      const hHoy = habsHoy.find(x => x.id === h.id);
      if (h.estado === 'libre' && hHoy && hHoy.estado === 'ocupada' && _esMadrugadaPre3AMRack(hHoy) && (!hHoy.fechaIngreso || hHoy.fechaIngreso === hoyRef)) {
        return hHoy;
      }
      if (h.estado === 'libre' && hHoy && Array.isArray(hHoy.estanciasPasadas)) {
        const mads = hHoy.estanciasPasadas.filter(e => _esMadrugadaPre3AMRack(e));
        if (mads.length > 0) {
          const prevEst = Array.isArray(h.estanciasPasadas) ? h.estanciasPasadas : [];
          const nuevasMads = mads.filter(em => !prevEst.some(pe => pe.huesped === em.huesped && pe.horaEntrada === em.horaEntrada));
          if (nuevasMads.length > 0) {
            return { ...h, estanciasPasadas: [...prevEst, ...nuevasMads] };
          }
        }
      }
      return h;
    });
  }

  return habsBase;
}

function renderCuadrados() {
  if (modoVistaActual === 'hoja') {
    if (typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
  }
  const _esMadrugada00_03 = _esMadrugadaPre3AMRack;
  const habs = obtenerHabitacionesRackConMadrugada(fechaSeleccionada);
  const grid = document.getElementById('grid-habitaciones');
  if (!grid) return;

  const contextoAnimacion = `${fechaSeleccionada}|${filtroActivo}|${filtroPisoActivo}|${filtroTipoActivo}|${busquedaActivosTexto}`;
  const animarCascada = _ultimoContextoAnimacionRack !== contextoAnimacion;
  _ultimoContextoAnimacionRack = contextoAnimacion;

  grid.innerHTML = '';

  let libres = 0, ocupadas = 0, reservadas = 0, debito = 0, pendientes = 0, totalPag = 0, totalDeb = 0;
  const esHoy = fechaSeleccionada === FECHA_HOY;
  const esFuturo = fechaSeleccionada > FECHA_HOY;
  const esPasado = fechaSeleccionada < FECHA_HOY;
  const filtroAplicado = esPasado && filtroActivo === 'todas' ? 'ocupadas' : filtroActivo;

  const post12 = esPost12PM();

  const esCheckoutPendienteRack = (hab) => {
    if (hab && hab.esCheckoutPendienteDiaAnterior) return true;
    if (esPasado && hab && hab.estado === 'ocupada' && !hab.horaSalida) {
      if ((hab.fechaSalida && hab.fechaSalida <= FECHA_HOY) || (!hab.fechaSalida && Number(hab.noches || 1) <= 1)) {
        return true;
      }
    }
    return typeof esPendienteVerificacionMediodia === 'function'
      ? esPendienteVerificacionMediodia(hab, fechaSeleccionada)
      : false;
  };

  const obtenerEstanciaFinalizadaEnFechaRack = (hab) => {
    if (!hab || !Array.isArray(hab.estanciasPasadas)) return null;
    return hab.estanciasPasadas.find(est => {
      const fIng = String(est?.fechaIngreso || '').trim();
      const fSal = String(est?.fechaSalida || '').trim();
      return fIng && fIng <= fechaSeleccionada && (!fSal || fechaSeleccionada <= fSal);
    }) || null;
  };

  habs.forEach(hab => {
    const pendiente12 = esCheckoutPendienteRack(hab);
    if (hab.estado === 'libre' || hab.estado === 'sucia') libres++;
    else if (hab.estado === 'reservada') reservadas++;
    else if (hab.estado === 'ocupada') {
      ocupadas++;
      if (pendiente12) pendientes++;
    }
    if (Number(hab.debito || 0) > 0.05) {
      debito++;
    }

    if (Array.isArray(hab.estanciasPasadas)) {
      hab.estanciasPasadas.forEach(est => {
        totalPag += Number(est.pagado || 0);
        totalDeb += Number(est.debito || 0);
        if (Number(est.debito || 0) > 0.05) debito++;
      });
    }

    totalPag += (hab.pagado || 0);
    totalDeb += (hab.debito || 0);
  });

  const esPendienteAseoOLimpiezaRack = (hab) => {
    if (!hab || esPasado || esFuturo) return false;
    const esLimpPostSalida = hab.estado === 'sucia' || (hab.estado === 'libre' && hab.pendienteLimpieza === true);
    if (esLimpPostSalida) return true;
    return Boolean(
      hab.estado === 'ocupada' && !hab.esMomento && !hab.esCheckoutPendienteDiaAnterior &&
      hab.noAseo !== true && hab.aseoRealizadoHoy !== true &&
      hab.fechaIngreso && hab.fechaIngreso < fechaSeleccionada &&
      (Number(hab.noches || 1) > 1 || hab.esContinuacionEstancia)
    );
  };

  // Renderizar habitaciones en orden numérico ascendente (01 al 70+) sin pisos
  let totalRenderizadas = 0;
  {
    const _numHabOrden = (x) => parseInt(String(x?.numero || '0').replace(/\D/g, ''), 10) || 0;
    const habsEnPisoTotal = [...habs].sort((a, b) =>
      _numHabOrden(a) - _numHabOrden(b) || String(a?.numero || '').localeCompare(String(b?.numero || ''))
    );
    const habsVisiblesPiso = [];
    const momentosVisiblesPiso = [];

    habsEnPisoTotal.forEach(hab => {
      if (filtroTipoActivo !== 'todos' && hab.categoriaFiltro !== filtroTipoActivo) return;

      const pendiente12 = esCheckoutPendienteRack(hab);
      const estanciaFinalizadaFecha = obtenerEstanciaFinalizadaEnFechaRack(hab);
      const esHabitacionConAlojamiento = hab.estado === 'ocupada' || (esPasado && estanciaFinalizadaFecha);
      let pasaActual = true;
      if (filtroAplicado === 'libres' && hab.estado !== 'libre' && hab.estado !== 'sucia') pasaActual = false;
      if (filtroAplicado === 'ocupadas' && hab.estado !== 'ocupada' && !(esPasado && estanciaFinalizadaFecha)) pasaActual = false;
      if (filtroAplicado === 'reservadas' && hab.estado !== 'reservada') pasaActual = false;
      if (filtroAplicado === 'debito' && (!esHabitacionConAlojamiento || !(Number(hab.debito || 0) > 0.05))) pasaActual = false;
      if (filtroAplicado === 'pendientes' && !pendiente12) pasaActual = false;
      if (filtroAplicado === 'limpieza' && !esPendienteAseoOLimpiezaRack(hab)) pasaActual = false;

      const ocultarCascaronCheckoutPasado = Boolean(esPasado && hab.estado !== 'ocupada' && Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0);
      if (pasaActual && !ocultarCascaronCheckoutPasado) habsVisiblesPiso.push({ hab, estanciaFinalizadaFecha });

      // Tarjetas distinguidas para momentos / estancias finalizadas
      if (Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0) {
        hab.estanciasPasadas.forEach((est, idx) => {
          if (esHoy && _esMadrugada00_03(est)) return;
          const pasaMomento =
            filtroAplicado === 'todas' ||
            (esPasado && filtroAplicado === 'ocupadas') ||
            (filtroAplicado === 'debito' && esHabitacionConAlojamiento && Number(est.debito || 0) > 0.05);
          if (pasaMomento) {
            momentosVisiblesPiso.push({ hab, est, idx });
          }
        });
      }
    });

    habsVisiblesPiso.forEach(({ hab, estanciaFinalizadaFecha }) => {
      totalRenderizadas++;
      const pendiente12 = esCheckoutPendienteRack(hab);

      let matchB1 = false;
      if (busquedaActivosTexto && hab.huesped) {
        matchB1 =
          hab.huesped.nombre.toLowerCase().includes(busquedaActivosTexto) ||
          hab.huesped.cedula.includes(busquedaActivosTexto) ||
          hab.numero.includes(busquedaActivosTexto);
      }

      const avisoManana = (!esPasado && (hab.estado === 'libre' || hab.estado === 'sucia') && typeof verificarDisponibilidadMananaHab === 'function')
        ? verificarDisponibilidadMananaHab(hab.id, fechaSeleccionada)
        : { bloqueada: false };
      const badgeNoDispManana = avisoManana.bloqueada
        ? `<span class="bg-purple-950/60 text-purple-200/90 border border-purple-300/40 text-[8.5px] font-bold px-1.5 py-0.5 rounded uppercase tracking-tight" title="${avisoManana.motivoDetalle}">No disponible mañana</span>`
        : '';

      let stateClass = 'room-libre', badge = '';
      if (matchB1) {
        stateClass = 'ring-2 ring-blue-500 bg-blue-950/90 border-l-4 border-l-blue-400';
        badge = '<span class="bg-blue-700 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Localizado</span>';
      } else if (pendiente12) {
        stateClass = 'room-pendiente';
        badge = '<span class="bg-amber-950/55 text-[#f3e9b5] border border-[#efe3a2]/45 text-[9px] font-bold px-1.5 py-0.5 rounded">Checkout pendiente</span>';
      } else if (hab.estado === 'reservada') {
        stateClass = 'room-reservada';
        badge = hab.origenBooking
          ? '<span class="bg-purple-950/65 text-purple-200 border border-purple-300/45 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide">PRE-ASIGNADA BOOKING</span>'
          : '<span class="bg-purple-950/65 text-purple-200 border border-purple-300/45 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide">RESERVA PENDIENTE</span>';
      } else if (hab.estado === 'ocupada') {
        const debeSalirHoy = esCheckoutPendienteRack(hab);
        stateClass = esPasado
          ? (hab.horaSalida
              ? 'room-momento-pasado'
              : (debeSalirHoy ? 'room-pendiente' : 'room-ocupada'))
          : (hab.esCheckoutPendienteDiaAnterior ? 'room-pendiente' : 'room-ocupada');
        const esDiaIngreso = !hab.esContinuacionEstancia && (!hab.fechaIngreso || hab.fechaIngreso === fechaSeleccionada);
        const badgeOcupada = esDiaIngreso
          ? '<span class="bg-sky-950/75 text-sky-200 border border-sky-400/50 text-[9px] font-bold px-1.5 py-0.5 rounded">OCUPADA (CHECK-IN)</span>'
          : '<span class="bg-sky-950/75 text-sky-200 border border-sky-400/50 text-[9px] font-bold px-1.5 py-0.5 rounded">OCUPADA</span>';
        const badgeAseoRealizado = (!esPasado && !esFuturo && hab.aseoRealizadoHoy === true)
          ? '<span class="bg-teal-950/90 text-teal-200 border border-teal-400/70 text-[9px] font-bold px-1.5 py-0.5 rounded">ASEO REALIZADO</span>'
          : '';
        badge = esPasado
          ? (hab.horaSalida
              ? '<span class="bg-cyan-950/80 text-cyan-200 border border-cyan-400/60 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Checkout</span>'
              : (debeSalirHoy
                  ? '<span class="bg-amber-950/95 text-yellow-300 border border-yellow-400/80 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Check-out pendiente</span>'
                  : badgeOcupada))
          : (hab.esCheckoutPendienteDiaAnterior
              ? '<span class="bg-amber-950/95 text-yellow-300 border border-yellow-400/80 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Check-out pendiente (Día ant.)</span>'
              : `${badgeOcupada}${badgeAseoRealizado}`);
      } else if (hab.estado === 'sucia') {
        hab.estado = 'libre';
        hab.pendienteLimpieza = true;
        stateClass = esPasado ? 'room-pasado' : (esFuturo ? 'room-libre' : 'room-sucia');
        const baseDispS = esPasado
          ? '<span class="bg-slate-800 text-slate-400 text-[9px] px-1.5 py-0.5 rounded">Sin uso</span>'
          : (esFuturo
              ? '<span class="bg-sky-950/60 text-sky-200/90 border border-sky-400/35 text-[9px] font-semibold px-1.5 py-0.5 rounded">+ Reservar</span>'
              : '<span class="bg-orange-950/60 text-orange-200/90 border border-orange-300/45 text-[9px] font-bold px-1.5 py-0.5 rounded" title="Huésped ya se retiró: pendiente limpieza completa">Sucia · Limpieza</span>');
        badge = badgeNoDispManana ? `<div class="flex items-center gap-1 flex-wrap justify-end">${baseDispS}${badgeNoDispManana}</div>` : baseDispS;
      } else {
        const cantEst = (hab.estanciasPasadas || []).length;
        const pendienteLimp = Boolean(!esPasado && !esFuturo && hab.pendienteLimpieza);
        stateClass = esPasado ? 'room-pasado' : (pendienteLimp ? 'room-sucia' : 'room-libre');
        const baseDispL = esPasado
          ? '<span class="bg-slate-800 text-slate-400 text-[9px] px-1.5 py-0.5 rounded">Sin uso</span>'
          : (pendienteLimp
              ? '<span class="bg-orange-950/60 text-orange-200/90 border border-orange-300/45 text-[9px] font-bold px-1.5 py-0.5 rounded" title="Huésped ya hizo Check-out: pendiente limpieza completa (cambio de sábanas)">Sucia · Limpieza</span>'
              : (cantEst > 0
                  ? `<span class="bg-emerald-950/75 text-emerald-200 border border-emerald-400/50 text-[9px] font-bold px-1.5 py-0.5 rounded">${cantEst}x hoy · Disponible</span>`
                  : (esFuturo
                      ? '<span class="bg-emerald-950/75 text-emerald-200 border border-emerald-400/50 text-[9px] font-semibold px-1.5 py-0.5 rounded">+ Reservar</span>'
                      : '<span class="bg-emerald-950/75 text-emerald-200 border border-emerald-400/50 text-[9px] font-bold px-1.5 py-0.5 rounded">Disponible</span>')));
        badge = badgeNoDispManana ? `<div class="flex items-center gap-1 flex-wrap justify-end">${baseDispL}${badgeNoDispManana}</div>` : baseDispL;
        if (esPasado && estanciaFinalizadaFecha?.horaSalida) {
          badge = '<span class="bg-cyan-950/80 text-cyan-200 border border-cyan-400/60 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Checkout</span>';
        }
      }

      const tieneSaldoPendiente = Number(hab.debito || 0) > 0.05;
      const esSuciaPendLimpCard = Boolean(!esPasado && !esFuturo && (hab.estado === 'sucia' || (hab.estado === 'libre' && hab.pendienteLimpieza === true)));
      // Sistema limpio de barra lateral:
      // - Ocupada con pendiente 12:00 PM o saldo pendiente -> barra lateral amarillo muy claro (.room-bar-alerta) sobre el mismo fondo verde
      // - Disponible hoy pero ocupada/reservada mañana -> barra lateral lavanda (.room-bar-manana) sobre el mismo fondo azul
      const modBarraLateral = (tieneSaldoPendiente || pendiente12)
        ? ' room-bar-alerta'
        : (avisoManana.bloqueada && !esSuciaPendLimpCard ? ' room-bar-manana' : '');
      const card = document.createElement('div');
      card.className = 'room-card' + (animarCascada ? ' hn-card-reveal' : '') + ' p-3.5 cursor-pointer flex flex-col ' + stateClass + modBarraLateral;
      if (animarCascada && card.style && typeof card.style.setProperty === 'function') {
        card.style.setProperty('--hn-delay', `${Math.min(240, (totalRenderizadas - 1) * 10)}ms`);
      }
      card.onclick = () => {
        if (esPasado && hab.estado !== 'ocupada' && estanciaFinalizadaFecha) {
          const idxEst = Array.isArray(hab.estanciasPasadas)
            ? hab.estanciasPasadas.indexOf(estanciaFinalizadaFecha)
            : -1;
          if (idxEst >= 0 && typeof verDetalleEstanciaPasada === 'function') {
            verDetalleEstanciaPasada(hab.id, idxEst);
            return;
          }
        }
        clickCuadrado(hab.id);
      };

      const horaEnt = hab.horaEntrada || hab.horaRegistro || '';
      let medio = '';

      const nNoches = Number(hab.noches || 1);
      const fSalRaw = hab.fechaSalida || (typeof sumarDiasISO === 'function' ? sumarDiasISO(hab.fechaIngreso || fechaSeleccionada, nNoches) : '');
      const fSalTxt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fSalRaw) : fSalRaw;
      const adCnt = Number(hab.adultos ?? hab.numHuespedes ?? hab.capacidad ?? 1);
      const niCnt = Number(hab.ninos ?? 0);
      const banoBadgeCard = hab.conBano === false
        ? '<span class="text-[11px] font-extrabold px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-600/80 uppercase shrink-0">SIN BAÑO</span>'
        : '<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-950/75 text-emerald-300 border border-emerald-700/60 uppercase shrink-0">CON BAÑO</span>';

      if (hab.estado === 'reservada') {
        medio = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-purple-300 uppercase truncate">${hab.tipo}</span>
          </div>
          <div class="text-sm font-extrabold text-white uppercase truncate mt-1">
            <span class="text-purple-300 text-xs font-semibold">RESERVA:</span> ${hab.huesped ? hab.huesped.nombre : 'HUÉSPED BOOKING'}
          </div>
          <div class="text-xs text-purple-200 font-mono font-semibold uppercase truncate mt-1">HASTA: ${fSalTxt} (${nNoches}N)</div>
        `;
      } else if (hab.huesped) {
        const carBadge = (hab.vieneConCarro && hab.placa)
          ? ` <span class="ml-1 bg-slate-950/90 text-amber-300 border border-amber-700/80 px-1 rounded text-[9px] font-mono">${hab.placa}</span>`
          : '';
        const lavCnt = Array.isArray(hab.cargosLavanderia) ? hab.cargosLavanderia.length : 0;
        const lavBadge = lavCnt > 0 ? ` <span class="ml-1 bg-sky-950 text-sky-300 border border-sky-700 px-1 rounded text-[9px] font-semibold">Lav</span>` : '';
        const prestCnt = Array.isArray(hab.cargosPrestamo) ? hab.cargosPrestamo.length : 0;
        let ausenciaBadge = '';
        if (hab.noLlegoADormir) {
          if (hab.estadoRevisionAusencia === 'revisada_sin_cosas') {
            ausenciaBadge = ` <span class="ml-1 bg-emerald-900 text-emerald-200 border border-emerald-600 px-1 rounded text-[9px] font-bold">NO DORMIR · Sin cosas</span>`;
          } else if (hab.estadoRevisionAusencia === 'revisada_con_cosas') {
            ausenciaBadge = ` <span class="ml-1 bg-amber-900 text-amber-200 border border-amber-500 px-1 rounded text-[9px] font-bold">NO DORMIR · Con cosas</span>`;
          } else {
            ausenciaBadge = ` <span class="ml-1 bg-rose-900 text-rose-200 border border-rose-500 px-1 rounded text-[9px] font-bold">NO DORMIR · Revisar</span>`;
          }
        }
        const reembSum = Number(hab.totalReembolsado || 0);
        const reembBadge = reembSum > 0 ? ` <span class="ml-1 bg-rose-950 text-rose-300 border border-rose-700 px-1 rounded text-[9px] font-semibold">Reemb -$${reembSum.toFixed(0)}</span>` : '';
        const ajusteCambioSum = Number(hab.totalAjustesCambio || 0);
        const ajusteCambioBadge = ajusteCambioSum > 0 ? ` <span class="ml-1 bg-emerald-950 text-emerald-300 border border-emerald-600 px-1 rounded text-[9px] font-semibold">Ajuste +$${ajusteCambioSum.toFixed(0)}</span>` : '';
        const prestBadge = prestCnt > 0 ? ` <span class="ml-1 bg-amber-950 text-amber-300 border border-amber-700 px-1 rounded text-[9px] font-semibold">Prést</span>` : '';
        const aseoBadge = hab.noAseo
          ? ` <span class="ml-1 bg-rose-700 text-white border border-rose-400 px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase tracking-wide">NO ASEO</span>`
          : (hab.aseoRealizadoHoy
              ? ` <span class="ml-1 bg-teal-950/90 text-teal-200 border border-teal-500/70 px-1 py-0.2 rounded text-[9px] font-bold">✓ Aseo hecho</span>`
              : ` <span class="ml-1 bg-emerald-950/90 text-emerald-300 border border-emerald-700 px-1 py-0.2 rounded text-[9px] font-semibold">✓ Aseo</span>`);
        const detPers = hab.detallePersonas || `${adCnt} ${adCnt === 1 ? 'adulto' : 'adultos'}${niCnt > 0 ? ' y ' + niCnt + (niCnt === 1 ? ' niño' : ' niños') : ''}`;
        const tarifaTxt = hab.totalEstadia ? ` · $${Number(hab.totalEstadia).toFixed(2)}` : '';
        const modTxt = (hab.modificadoPor && hab.modificadoPor !== hab.registradoPor) ? ` · Mod: ${hab.modificadoPor}` : '';
        const vigenciaTxt = hab.esMomento
          ? `<span class="bg-teal-900/95 text-teal-200 border border-teal-400/80 px-1 py-0.2 rounded text-[9px] font-extrabold uppercase">MOMENTO · Retira ${hab.horaRetiroPrevista || 'Hoy'}</span>`
          : (hab.salidaMediodiaMismoDia && fSalRaw === fechaSeleccionada
              ? `<span class="bg-amber-950/90 text-amber-200 border border-amber-500/70 px-1 py-0.2 rounded text-[9px] font-bold">Salida Hoy 12:00 PM</span>`
              : `Hasta: ${fSalTxt} (${nNoches}n)${Number(hab.porcentajeRecargoMadrugada || 0) > 0 ? ` <span class="bg-amber-950/85 text-amber-200 border border-amber-600/70 px-1 py-0.2 rounded text-[8.5px] font-bold">+${hab.porcentajeRecargoMadrugada}%</span>` : ''}`);
        const grupoBadgeCard = hab.esRegistroGrupal
          ? ' <span class="ml-1 bg-indigo-950/90 text-indigo-200 border border-indigo-400/75 px-1 py-0.2 rounded text-[8.5px] font-extrabold uppercase tracking-wide">Grupo</span>'
          : '';
        medio = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-emerald-200 uppercase truncate">${hab.tipo}</span>
          </div>
          <div class="text-sm font-extrabold text-white uppercase truncate mt-1">${hab.huesped.nombre}${grupoBadgeCard}</div>
          <div class="text-xs text-emerald-100/90 font-semibold uppercase truncate mt-0.5">${detPers}${tarifaTxt}</div>
          <div class="text-[11px] text-slate-200 font-mono font-semibold uppercase truncate mt-1">${vigenciaTxt}${aseoBadge}${ausenciaBadge}${carBadge}${lavBadge}${prestBadge}${ajusteCambioBadge}${reembBadge}</div>
        `;
      } else {
        const cantEst = (hab.estanciasPasadas || []).length;
        const ultEst = cantEst > 0 ? hab.estanciasPasadas[cantEst - 1] : null;
        const cfgTempCard = typeof obtenerConfigTemporadaTarifas === 'function' ? obtenerConfigTemporadaTarifas() : { modo: 'normal' };
        let etiquetaTarifaCard = `$${Number(hab.tarifa || 0).toFixed(2)} / noche`;
        if (typeof calcularTarifaHabitacionOficial === 'function') {
          const rCard = hab.reglaTarifa || '';
          if (rCard === 'familiar_09') {
            const c4 = calcularTarifaHabitacionOficial(hab, 4, 1, cfgTempCard);
            etiquetaTarifaCard = `$${c4.tarifaNoche.toFixed(0)} (4–5 pers)`;
          } else if (rCard === 'matrimonial_ventana' || rCard === 'matrimonial_interior' || rCard === 'remodelada_booking') {
            const c2 = calcularTarifaHabitacionOficial(hab, 2, 1, cfgTempCard);
            const tagTemp = c2.esAjusteTemporada
              ? ` <span class="text-[8.5px] px-1 rounded font-bold uppercase ${cfgTempCard.modo === 'feriado' ? 'bg-rose-950 text-rose-300 border border-rose-700' : 'bg-amber-950 text-amber-300 border border-amber-700'}">${cfgTempCard.modo === 'feriado' ? 'Feriado' : 'Fin Sem'}</span>`
              : '';
            etiquetaTarifaCard = `$${c2.tarifaNoche.toFixed(0)} / pareja${tagTemp}`;
          } else if (rCard === 'individual_pequena') {
            const c1 = calcularTarifaHabitacionOficial(hab, 1, 1, cfgTempCard);
            etiquetaTarifaCard = `$${c1.tarifaNoche.toFixed(0)} / noche`;
          } else if (rCard === 'economica_privada' || rCard === 'por_persona' || rCard === 'por_persona_ventana' || rCard === 'interior_doble') {
            const c1 = calcularTarifaHabitacionOficial(hab, rCard === 'interior_doble' ? 2 : 1, 1, cfgTempCard);
            const unitShow = rCard === 'interior_doble' ? (c1.tarifaNoche / 2) : c1.tarifaNoche;
            const tagTemp = c1.esAjusteTemporada
              ? ` <span class="text-[8.5px] px-1 rounded font-bold uppercase bg-rose-950 text-rose-300 border border-rose-700">Feriado</span>`
              : '';
            etiquetaTarifaCard = `$${unitShow.toFixed(0)} / pers${tagTemp}`;
          }
        }
        const alertaMananaLinea = avisoManana.bloqueada
          ? `<div class="text-[9.5px] text-purple-200/90 bg-purple-950/50 border border-purple-300/35 rounded px-1.5 py-0.5 font-semibold truncate mt-1 flex items-center gap-1" title="${avisoManana.motivoDetalle}"><span class="w-1.5 h-1.5 rounded-full bg-purple-300 shrink-0"></span><span class="truncate">No disponible mañana${avisoManana.huesped ? ' · ' + avisoManana.huesped : ''}</span></div>`
          : '';
        const pendienteLimpLibre = Boolean(!esPasado && !esFuturo && (hab.estado === 'sucia' || hab.pendienteLimpieza === true));
        const horaSalidaLimp = hab.ultimaSalidaParaLimpieza || (ultEst ? ultEst.horaSalida : '');
        const lineaEstadoSalida = pendienteLimpLibre
          ? `<div class="text-[9.5px] text-amber-300 font-mono font-bold truncate mt-0.5">${horaSalidaLimp ? 'Desocupada ' + horaSalidaLimp + ' · ' : ''}Pendiente limpieza</div>`
          : '';
        medio = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-base font-extrabold text-white uppercase tracking-wide truncate">${hab.tipo}</span>
            ${banoBadgeCard}
          </div>
          <div class="text-xs font-bold text-slate-200 uppercase leading-snug mt-1.5" title="${hab.descripcionCamas}">${hab.descripcionCamas}</div>
          ${alertaMananaLinea}
          ${lineaEstadoSalida}
        `;
      }

      const recHabHoy = (hab.estanciasPasadas || []).reduce((acc, e) => acc + Number(e.pagado || 0), 0) + Number(hab.pagado || 0);

      const estadoMontoPie = hab.debito > 0
        ? '<span class="text-amber-400 bg-amber-950/80 border border-amber-700 px-1.5 py-0.5 rounded font-bold font-mono text-xs uppercase">DEBE $' + hab.debito + '</span>'
        : (hab.estado === 'ocupada' && recHabHoy > 0
            ? '<span class="text-emerald-400 font-mono font-bold text-xs uppercase">HOY: $' + recHabHoy.toFixed(2) + '</span>'
            : '');

      const pie = hab.estado === 'reservada'
        ? `<span class="text-purple-300 font-semibold text-xs uppercase">SIN CHECK-IN</span>
           <span class="text-emerald-400 font-mono font-bold text-xs">$${hab.tarifa}.00</span>`
        : estadoMontoPie;

      card.innerHTML = `
        <div class="flex items-center justify-between pb-1.5 border-b border-slate-200/60 shrink-0">
          <span class="font-extrabold text-3xl leading-none font-mono text-white tracking-tight">${hab.numero}</span>
          ${badge}
        </div>
        <div class="mt-2.5 flex-1 uppercase overflow-hidden">${medio}</div>
        ${pie ? `<div class="flex items-center justify-between text-xs pt-1.5 mt-auto border-t border-slate-200/80 shrink-0">${pie}</div>` : ''}
      `;
      grid.appendChild(card);
    });

    // Al final de este MISMO piso: agregar las tarjetas distinguidas de momentos / estancias ya finalizadas hoy
    momentosVisiblesPiso.forEach(({ hab, est, idx }) => {
      totalRenderizadas++;
      const cardMom = crearTarjetaMomentoPasadoRack(hab, est, idx);
      if (animarCascada) {
        cardMom.className += ' hn-card-reveal';
        if (cardMom.style && typeof cardMom.style.setProperty === 'function') {
          cardMom.style.setProperty('--hn-delay', `${Math.min(260, (totalRenderizadas - 1) * 10)}ms`);
        }
      }
      grid.appendChild(cardMom);
    });
  }

  if (totalRenderizadas === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'col-span-full py-10 text-center bg-slate-900/90 border border-[#d4b06a]/45 rounded-xl text-slate-100 text-xs font-medium shadow-lg backdrop-blur-md';
    emptyBox.innerHTML = 'No existen habitaciones que coincidan con la combinación de filtros seleccionada.';
    grid.appendChild(emptyBox);
  }

  const setElText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setElText('count-todas', habs.length);
  setElText('count-libres', libres);
  setElText('count-ocupadas', ocupadas);
  setElText('count-reservadas', reservadas);
  setElText('count-debito', debito);
  setElText('count-pendientes', pendientes);
  if (typeof actualizarContadoresCatalogoUI === 'function') actualizarContadoresCatalogoUI();

  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader(fechaSeleccionada);
  } else {
    setElText('top-pagado', '$' + totalPag.toFixed(2));
    setElText('top-debito', '$' + totalDeb.toFixed(2));
  }

  // Visibilidad de filtros por fecha (Pasado: Pendiente Salida, Ocupadas, Pendiente Pago; Hoy: sin Verificar 12; Futuro: solo Reservadas y Disponibles)
  const fTipoPasado = document.getElementById('filtros-habitaciones-tipo');
  if (fTipoPasado && typeof modoVistaActual !== 'undefined' && (modoVistaActual === 'rack' || modoVistaActual === 'hoja')) {
    fTipoPasado.classList.toggle('hidden', esPasado);
    if (fTipoPasado.style) fTipoPasado.style.display = esPasado ? 'none' : '';
  }
  const leyendaPlano = document.getElementById('leyenda-plano');
  if (leyendaPlano) {
    leyendaPlano.classList.toggle('xl:flex', !esPasado);
    if (leyendaPlano.style) leyendaPlano.style.display = esPasado ? 'none' : '';
  }
  const setVisBtn = (idBtn, ocultar) => {
    const btnEl = document.getElementById(idBtn);
    if (btnEl) {
      btnEl.classList.toggle('hidden', ocultar);
      if (btnEl.style) btnEl.style.display = ocultar ? 'none' : '';
    }
  };
  setVisBtn('f-pendientes', !esPasado);
  setVisBtn('f-ocupadas', esPasado);
  setVisBtn('f-debito', esFuturo);
  setVisBtn('f-limpieza', esPasado || esFuturo);
  setVisBtn('f-reservadas', esPasado);
  setVisBtn('f-libres', esPasado);

  // Mantener resaltado visualmente el botón del filtro activo (incluyendo Check-out pendiente)
  [
    { id: 'f-pendientes', key: 'pendientes' },
    { id: 'f-ocupadas', key: 'ocupadas' },
    { id: 'f-reservadas', key: 'reservadas' },
    { id: 'f-libres', key: 'libres' },
    { id: 'f-debito', key: 'debito' },
    { id: 'f-limpieza', key: 'limpieza' }
  ].forEach(({ id, key }) => {
    const b = document.getElementById(id);
    if (!b) return;
    const activo = filtroActivo === key;
    b.classList.toggle('ring-2', activo);
    b.classList.toggle('ring-amber-400', activo && (key === 'pendientes' || key === 'debito' || key === 'limpieza'));
    b.classList.toggle('ring-sky-400', activo && key !== 'pendientes' && key !== 'debito' && key !== 'limpieza');
    b.classList.toggle('font-bold', activo);
  });
}

function cambiarModoVista(modo) {
  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  const modoNorm = (modo === 'hoja') ? 'rack' : modo;
  const modoFinal = (modoNorm === 'admin' && !esAdmin) ? 'rack' : modoNorm;
  modoVistaActual = modoFinal;
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-hn-vista', modoFinal);
  }

  const btnRack = document.getElementById('btn-vista-rack');
  const btnHoja = document.getElementById('btn-vista-hoja');
  const btnBar = document.getElementById('btn-vista-bar');
  const btnAdmin = document.getElementById('btn-vista-admin');
  const gridHab = document.getElementById('grid-habitaciones');
  const tablaHoja = document.getElementById('contenedor-tabla-registro');
  const vistaBar = document.getElementById('contenedor-vista-bar');
  const vistaAdmin = document.getElementById('contenedor-vista-admin');
  const leyenda = document.getElementById('leyenda-plano');

  const estiloInactivo = 'px-3 py-1 rounded-md text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition cursor-pointer';
  const estiloActivo = 'px-3 py-1 rounded-md bg-slate-900 text-white flex items-center gap-1.5 shadow-2xs transition cursor-pointer';
  const estiloAdminInactivo = 'px-3 py-1 rounded-md text-purple-300 hover:text-white flex items-center gap-1.5 transition cursor-pointer';
  const estiloAdminActivo = 'px-3 py-1 rounded-md bg-purple-900 text-white border border-purple-500/80 flex items-center gap-1.5 shadow-2xs transition cursor-pointer';

  if (btnRack) btnRack.className = (modoFinal === 'rack') ? estiloActivo : estiloInactivo;
  if (btnHoja) btnHoja.className = (modoFinal === 'hoja') ? estiloActivo : estiloInactivo;
  if (btnBar) btnBar.className = (modoFinal === 'bar') ? estiloActivo : estiloInactivo;
  if (btnAdmin && esAdmin) {
    btnAdmin.className = (modoFinal === 'admin') ? estiloAdminActivo : estiloAdminInactivo;
    if (btnAdmin.style) btnAdmin.style.display = '';
  }

  if (gridHab) gridHab.classList.toggle('hidden', modoFinal !== 'rack');
  if (tablaHoja) tablaHoja.classList.toggle('hidden', modoFinal !== 'hoja');
  if (vistaBar) vistaBar.classList.toggle('hidden', modoFinal !== 'bar');
  if (vistaAdmin) vistaAdmin.classList.toggle('hidden', modoFinal !== 'admin');

  const esBar = modoFinal === 'bar';
  const esVistaAdmin = modoFinal === 'admin';
  const ocultarFiltrosHab = esBar || esVistaAdmin;

  if (esBar) {
    if (!esAdmin || fechaSeleccionada > FECHA_HOY) {
      fechaSeleccionada = FECHA_HOY;
    }
  }
  if (typeof actualizarInterfazSegunFecha === 'function') {
    actualizarInterfazSegunFecha();
  } else if (typeof actualizarVisibilidadBarraFechasPorVista === 'function') {
    actualizarVisibilidadBarraFechasPorVista();
  }

  if (leyenda) {
    leyenda.classList.toggle('hidden', ocultarFiltrosHab);
    leyenda.classList.toggle('xl:flex', !ocultarFiltrosHab);
    if (leyenda.style) leyenda.style.display = ocultarFiltrosHab ? 'none' : '';
  }

  const fEstado = document.getElementById('filtros-habitaciones-estado');
  const fTipo = document.getElementById('filtros-habitaciones-tipo');
  const fRow1 = document.getElementById('filter-toolbar-row1');
  if (fEstado) {
    fEstado.classList.toggle('hidden', ocultarFiltrosHab);
    if (fEstado.style) fEstado.style.display = ocultarFiltrosHab ? 'none' : '';
  }
  if (fTipo) {
    fTipo.classList.toggle('hidden', ocultarFiltrosHab);
    if (fTipo.style) fTipo.style.display = ocultarFiltrosHab ? 'none' : '';
  }
  if (fRow1) {
    fRow1.classList.toggle('justify-end', ocultarFiltrosHab);
    fRow1.classList.toggle('justify-between', !ocultarFiltrosHab);
  }

  if (modoFinal === 'hoja') {
    if (typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
    if (window.HotelNorteMotion && tablaHoja) window.HotelNorteMotion.animarEntradaVista(tablaHoja);
  } else if (modoFinal === 'bar') {
    if (typeof renderVistaBar === 'function') renderVistaBar();
    if (window.HotelNorteMotion && vistaBar) window.HotelNorteMotion.animarEntradaVista(vistaBar);
  } else if (modoFinal === 'admin') {
    if (typeof cambiarTabAdmin === 'function') cambiarTabAdmin(typeof tabAdminActivo !== 'undefined' ? tabAdminActivo : 'diario');
    if (window.HotelNorteMotion && vistaAdmin) window.HotelNorteMotion.animarEntradaVista(vistaAdmin);
  } else if (window.HotelNorteMotion && gridHab) {
    window.HotelNorteMotion.animarEntradaVista(gridHab);
  }
}
