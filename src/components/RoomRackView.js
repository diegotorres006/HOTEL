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

  setTxt('fp-todos', `Todos (${res.totalHabitaciones})`);
  setTxt('fp-pb', `Planta Baja (${res.pisos.pb?.cantidadHabitaciones ?? 0})`);
  setTxt('fp-piso1', `1° Piso (${res.pisos.piso1?.cantidadHabitaciones ?? 0})`);
  setTxt('fp-piso2', `2° Piso (${res.pisos.piso2?.cantidadHabitaciones ?? 0})`);
  setTxt('fp-piso3', `3° Piso (${res.pisos.piso3?.cantidadHabitaciones ?? 0})`);

  setTxt('ft-todos', `Todos (${res.tipos.todos ?? 0})`);
  setTxt('ft-individual', `Individual · 1 Pers. (${res.tipos.individual ?? 0})`);
  setTxt('ft-matrimonial', `Matrimonial · 2 Pers. (${res.tipos.matrimonial ?? 0})`);
  setTxt('ft-doble', `Doble Twin · 2 Pers. (${res.tipos.doble ?? 0})`);
  setTxt('ft-triple', `Triple · 3 Pers. (${res.tipos.triple ?? 0})`);
  setTxt('ft-cuadruple', `Cuádruple · 4 Pers. (${res.tipos.cuadruple ?? 0})`);
  setTxt('ft-quintuple', `Quíntuple · 5 Pers. (${res.tipos.quintuple ?? 0})`);

  setTxt('planilla-resumen-capacidad', `Hotel Norte · Registro Oficial de Recepción (${res.totalHabitaciones} Habitaciones · Capacidad: ${res.capacidadTotal} Personas)`);
  setTxt('rehab-total-habs-hint', `Se muestran las ${res.totalHabitaciones} habitaciones del Hotel Norte con su piso, tipo, baño, capacidad y estado actual.`);
}

function filtrarPiso(pisoId) {
  filtroPisoActivo = pisoId;
  const botonesPiso = ['todos', 'pb', 'piso1', 'piso2', 'piso3'];
  botonesPiso.forEach(id => {
    const btn = document.getElementById('fp-' + id);
    if (!btn) return;
    btn.className = (id === pisoId)
      ? 'px-2.5 py-1 rounded-md bg-slate-900 text-white font-semibold text-xs transition shadow-2xs'
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium text-xs transition';
  });
  renderCuadrados();
}

function filtrarTipo(tipoId) {
  filtroTipoActivo = tipoId;
  const botonesTipo = ['todos', 'individual', 'matrimonial', 'doble', 'triple', 'cuadruple', 'quintuple'];
  botonesTipo.forEach(id => {
    const btn = document.getElementById('ft-' + id);
    if (!btn) return;
    btn.className = (id === tipoId)
      ? 'px-2.5 py-1 rounded-md bg-blue-900 text-white font-semibold text-xs transition shadow-2xs'
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium text-xs transition';
  });
  renderCuadrados();
}

function renderCuadrados() {
  if (modoVistaActual === 'hoja') {
    if (typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
  }
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  const grid = document.getElementById('grid-habitaciones');
  if (!grid) return;
  grid.innerHTML = '';

  let libres = 0, ocupadas = 0, reservadas = 0, debito = 0, pendientes = 0, totalPag = 0, totalDeb = 0;
  const esHoy = fechaSeleccionada === FECHA_HOY;
  const esFuturo = fechaSeleccionada > FECHA_HOY;
  const esPasado = fechaSeleccionada < FECHA_HOY;
  const post12 = esPost12PM();

  habs.forEach(hab => {
    const pendiente12 = esHoy && hab.estado === 'ocupada' && hab.venceHoy && post12;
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

  let ultimoPisoRenderizado = null;
  let totalRenderizadas = 0;

  habs.forEach(hab => {
    if (filtroPisoActivo !== 'todos' && hab.pisoId !== filtroPisoActivo) return;
    if (filtroTipoActivo !== 'todos' && hab.categoriaFiltro !== filtroTipoActivo) return;

    const pendiente12 = esHoy && hab.estado === 'ocupada' && hab.venceHoy && post12;
    if (filtroActivo === 'libres' && hab.estado !== 'libre' && hab.estado !== 'sucia') return;
    if (filtroActivo === 'ocupadas' && hab.estado !== 'ocupada') return;
    if (filtroActivo === 'reservadas' && hab.estado !== 'reservada') return;
    if (filtroActivo === 'debito' && !(Number(hab.debito || 0) > 0.05)) return;
    if (filtroActivo === 'pendientes' && !pendiente12) return;

    totalRenderizadas++;

    let matchB1 = false;
    if (busquedaActivosTexto && hab.huesped) {
      matchB1 =
        hab.huesped.nombre.toLowerCase().includes(busquedaActivosTexto) ||
        hab.huesped.cedula.includes(busquedaActivosTexto) ||
        hab.numero.includes(busquedaActivosTexto);
    }

    if (filtroPisoActivo === 'todos' && hab.pisoId !== ultimoPisoRenderizado) {
      ultimoPisoRenderizado = hab.pisoId;
      const habsEnPiso = habs.filter(x => x.pisoId === hab.pisoId);
      const capEnPiso = habsEnPiso.reduce((s, x) => s + Number(x.capacidad || 0), 0);
      const headerPiso = document.createElement('div');
      headerPiso.className = 'col-span-full mt-4 first:mt-0 mb-1 flex items-center justify-between px-3.5 py-2 rounded-lg hn-floor-banner';
      headerPiso.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full bg-[#d4b06a] shadow-xs"></span>
          <span class="text-xs font-bold uppercase tracking-widest text-[#f3dfae] hn-font-serif">${hab.piso}</span>
          <span class="text-[11px] text-slate-500 font-medium">(${habsEnPiso.length} Habitaciones · Capacidad: ${capEnPiso} Huéspedes)</span>
        </div>
        <span class="text-[11px] text-[#d4b06a] font-semibold tracking-wider uppercase hn-font-serif">Hotel Norte</span>
      `;
      grid.appendChild(headerPiso);
    }

    let stateClass = 'room-libre', badge = '';
    if (matchB1) {
      stateClass = 'ring-2 ring-blue-500 bg-blue-950/90 border-l-4 border-l-blue-400';
      badge = '<span class="bg-blue-700 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Localizado</span>';
    } else if (pendiente12) {
      stateClass = 'room-pendiente';
      badge = '<span class="bg-amber-950/90 text-amber-300 border border-amber-700 text-[9px] font-bold px-1.5 py-0.5 rounded">12:00 PM</span>';
    } else if (hab.estado === 'reservada') {
      stateClass = 'room-reservada';
      badge = hab.origenBooking
        ? '<span class="bg-purple-950 text-purple-200 border border-purple-400 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide shadow-xs">PRE-ASIGNADA BOOKING</span>'
        : '<span class="bg-indigo-950 text-indigo-200 border border-indigo-400 text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide shadow-xs">RESERVA PENDIENTE</span>';
    } else if (hab.estado === 'ocupada') {
      stateClass = esPasado ? 'room-pasado' : 'room-ocupada';
      badge = esPasado
        ? '<span class="bg-slate-800 text-slate-300 text-[9px] font-semibold px-1.5 py-0.5 rounded">Cerrado</span>'
        : (hab.origenBooking
            ? '<span class="bg-blue-600 text-white border border-blue-400 text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">OCUPADA (CHECK-IN)</span>'
            : '<span class="bg-blue-600 text-white border border-blue-400 text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">OCUPADA (CHECK-IN)</span>');
    } else if (hab.estado === 'sucia') {
      hab.estado = 'libre';
      stateClass = esPasado ? 'room-pasado' : 'room-libre';
      badge = esPasado
        ? '<span class="bg-slate-800 text-slate-400 text-[9px] px-1.5 py-0.5 rounded">Sin uso</span>'
        : (esFuturo
            ? '<span class="bg-sky-950/80 text-sky-300 border border-sky-800/80 text-[9px] font-semibold px-1.5 py-0.5 rounded">+ Reservar</span>'
            : '<span class="bg-sky-950/80 text-sky-300 border border-sky-800/80 text-[9px] font-semibold px-1.5 py-0.5 rounded">Disponible</span>');
    } else {
      const cantEst = (hab.estanciasPasadas || []).length;
      stateClass = esPasado ? 'room-pasado' : 'room-libre';
      badge = esPasado
        ? '<span class="bg-slate-800 text-slate-400 text-[9px] px-1.5 py-0.5 rounded">Sin uso</span>'
        : (cantEst > 0
            ? `<span class="bg-emerald-950 text-emerald-300 border border-emerald-700 text-[9px] font-bold px-1.5 py-0.5 rounded shadow-2xs">${cantEst}x hoy · Libre</span>`
            : (esFuturo
                ? '<span class="bg-sky-950/80 text-sky-300 border border-sky-800/80 text-[9px] font-semibold px-1.5 py-0.5 rounded">+ Reservar</span>'
                : '<span class="bg-sky-950/80 text-sky-300 border border-sky-800/80 text-[9px] font-semibold px-1.5 py-0.5 rounded">Disponible</span>'));
    }

    const tieneSaldoPendiente = Number(hab.debito || 0) > 0.05;
    const card = document.createElement('div');
    card.className = 'room-card p-3 cursor-pointer flex flex-col justify-between min-h-[110px] ' + stateClass + (tieneSaldoPendiente ? ' ring-1 ring-amber-500/80 border-amber-500/70 shadow-amber-950/30' : '');
    card.onclick = () => clickCuadrado(hab.id);

    const horaEnt = hab.horaEntrada || hab.horaRegistro || '';
    let medio = '';

    const nNoches = Number(hab.noches || 1);
    const fSalRaw = hab.fechaSalida || (typeof sumarDiasISO === 'function' ? sumarDiasISO(hab.fechaIngreso || fechaSeleccionada, nNoches) : '');
    const fSalTxt = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(fSalRaw) : fSalRaw;
    const adCnt = Number(hab.adultos ?? hab.numHuespedes ?? hab.capacidad ?? 1);
    const niCnt = Number(hab.ninos ?? 0);
    const banoBadgeCard = hab.conBano === false
      ? '<span class="text-[8.5px] font-extrabold px-1 py-0.2 rounded bg-amber-950/90 text-amber-300 border border-amber-600/80 uppercase shrink-0">Sin baño</span>'
      : '<span class="text-[8.5px] font-semibold px-1 py-0.2 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-700/60 shrink-0">Con baño</span>';

    if (hab.estado === 'reservada') {
      const modTxtRes = (hab.modificadoPor && hab.modificadoPor !== hab.registradoPor) ? ` · Mod: ${hab.modificadoPor}` : '';
      medio = `
        <div class="flex items-center justify-between text-[11px] text-slate-400">
          <span class="font-bold text-purple-300 truncate">${hab.tipo}</span>
          <span class="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-1 py-0.2 rounded font-semibold font-mono">${hab.capacidad} pers</span>
        </div>
        <div class="flex items-center justify-between gap-1 mt-0.5"><span class="text-[10px] text-slate-400 font-medium truncate" title="${hab.descripcionCamas}">${hab.descripcionCamas}</span>${banoBadgeCard}</div>
        <div class="text-xs font-bold text-white truncate mt-1">
          <span class="text-purple-300 text-[10px] font-semibold">Reserva:</span> ${hab.huesped ? hab.huesped.nombre : 'Huésped Booking'}
        </div>
        <div class="text-[10px] text-purple-200 font-mono truncate mt-0.5">Hasta: ${fSalTxt} (${nNoches}n)</div>
        ${hab.registradoPor ? `<div class="text-[9.5px] text-purple-300 truncate mt-0.5">Emp: <strong>${hab.registradoPor}</strong>${modTxtRes}</div>` : ''}
        <div class="text-[10px] text-amber-300 font-medium truncate mt-0.5 flex items-center gap-1">
          <span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span> Pendiente de Check-in
        </div>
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
      const prestBadge = prestCnt > 0 ? ` <span class="ml-1 bg-amber-950 text-amber-300 border border-amber-700 px-1 rounded text-[9px] font-semibold">Prést</span>` : '';
      const aseoBadge = hab.noAseo
        ? ` <span class="ml-1 bg-rose-700 text-white border border-rose-400 px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase tracking-wide">NO ASEO</span>`
        : ` <span class="ml-1 bg-emerald-950/90 text-emerald-300 border border-emerald-700 px-1 py-0.2 rounded text-[9px] font-semibold">✓ Aseo</span>`;
      const detPers = hab.detallePersonas || `${adCnt} ${adCnt === 1 ? 'adulto' : 'adultos'}${niCnt > 0 ? ' y ' + niCnt + (niCnt === 1 ? ' niño' : ' niños') : ''}`;
      const tarifaTxt = hab.totalEstadia ? ` · $${Number(hab.totalEstadia).toFixed(2)}` : '';
      const modTxt = (hab.modificadoPor && hab.modificadoPor !== hab.registradoPor) ? ` · Mod: ${hab.modificadoPor}` : '';
      medio = `
        <div class="flex items-center justify-between text-[11px] text-slate-400">
          <span class="font-bold text-blue-300 truncate">${hab.tipo}</span>
          <span class="text-[9px] bg-blue-950 text-blue-200 border border-blue-700/80 px-1 py-0.2 rounded font-semibold font-mono">${adCnt > 0 && niCnt > 0 ? adCnt + 'A+' + niCnt + 'N' : (adCnt > 0 ? adCnt + 'A' : niCnt + 'N')}</span>
        </div>
        <div class="flex items-center justify-between gap-1 mt-0.5"><span class="text-[10px] text-slate-400 font-medium truncate" title="${hab.descripcionCamas}">${hab.descripcionCamas}</span>${banoBadgeCard}</div>
        <div class="text-xs font-bold text-white truncate mt-1">${hab.huesped.nombre}</div>
        <div class="text-[10px] text-blue-200 font-medium truncate">${detPers}${tarifaTxt}</div>
        <div class="text-[10px] text-sky-300 font-mono font-semibold truncate mt-0.5">Hasta: ${fSalTxt} (${nNoches}n)${aseoBadge}${ausenciaBadge}${carBadge}${lavBadge}${prestBadge}${reembBadge}</div>
        <div class="flex items-center justify-between gap-1 mt-1">
          <div class="text-[10px] text-slate-300 font-mono truncate">${horaEnt ? 'Ent: ' + horaEnt + ' · ' : ''}Emp: <strong class="text-amber-300">${hab.registradoPor || '—'}</strong>${modTxt}</div>
          ${!esPasado ? `<button type="button" onclick="event.stopPropagation(); abrirCambioHabitacionDirecto(${hab.id})" class="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-900/90 hover:bg-purple-700 text-purple-100 border border-purple-500/70 transition" title="Cambiar a este huésped a otra habitación disponible">⇄ Cambiar</button>` : ''}
        </div>
      `;
    } else {
      const cantEst = (hab.estanciasPasadas || []).length;
      const ultEst = cantEst > 0 ? hab.estanciasPasadas[cantEst - 1] : null;
      medio = `
        <div class="flex items-center justify-between text-[11px] text-slate-400">
          <span class="font-bold text-slate-200 truncate">${hab.tipo}</span>
          <span class="text-[9px] bg-slate-800 text-slate-300 px-1 py-0.2 rounded font-semibold font-mono">${hab.capacidad} pers</span>
        </div>
        <div class="flex items-center justify-between gap-1 mt-0.5"><span class="text-[10px] text-slate-400 font-medium truncate" title="${hab.descripcionCamas}">${hab.descripcionCamas}</span>${banoBadgeCard}</div>
        <div class="text-xs font-bold text-slate-200 font-mono mt-1">$${hab.tarifa}.00 / noche</div>
        ${ultEst ? '<div class="text-[9.5px] text-emerald-400 font-mono truncate mt-0.5">Desocupada ' + ultEst.horaSalida + ' · Lista</div>' : (hab.registroSalidaPrevio ? '<div class="text-[9px] text-slate-400 font-mono truncate mt-0.5">Sal: ' + hab.registroSalidaPrevio.horaSalida + '</div>' : '')}
      `;
    }

    const recHabHoy = (hab.estanciasPasadas || []).reduce((acc, e) => acc + Number(e.pagado || 0), 0) + Number(hab.pagado || 0);

    const pie = hab.estado === 'reservada'
      ? `<span class="text-purple-300 font-medium text-[10px]">Sin Check-in (Pre-asignada)</span>
         <span class="text-emerald-400 font-mono font-bold">$${hab.tarifa}.00</span>`
      : `<span class="text-slate-400 font-medium text-[10px]">${hab.camas} ${hab.camas === 1 ? 'cama' : 'camas'} (${hab.capacidad}p)</span>
         ${hab.debito > 0 ? '<span class="text-amber-400 bg-amber-950/80 border border-amber-700 px-1.5 py-0.5 rounded font-bold font-mono text-[10px]">Debe $' + hab.debito + '</span>' : (recHabHoy > 0 ? '<span class="text-emerald-400 font-mono font-bold text-[10px]">Hoy: $' + recHabHoy.toFixed(2) + '</span>' : (hab.facturaEmitida ? '<span class="text-sky-300 font-mono text-[9px] font-bold">FAC</span>' : ''))}`;

    card.innerHTML = `
      <div class="flex items-center justify-between pb-1 border-b border-slate-200/60">
        <div class="flex items-center gap-1.5">
          <span class="font-bold text-xs font-mono text-white">#${hab.numero}</span>
          <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900/75 text-sky-200 border border-slate-600/80 uppercase">${hab.pisoCorto}</span>
        </div>
        ${badge}
      </div>
      <div class="my-1.5">${medio}</div>
      <div class="flex items-center justify-between text-[10px] pt-1 border-t border-slate-200/80">${pie}</div>
    `;
    grid.appendChild(card);
  });

  if (totalRenderizadas === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'col-span-full py-10 text-center bg-slate-100/80 border border-slate-300 rounded-xl text-slate-600 text-xs';
    emptyBox.innerHTML = 'No existen habitaciones que coincidan con la combinación de filtros seleccionada (Estado / Piso / Tipo de Habitación).';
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

  if (sesionActiva) {
    setElText('top-pagado', '$' + (sesionActiva.totalPagado || 0).toFixed(2));
    setElText('top-debito', '$' + (sesionActiva.totalDebito || 0).toFixed(2));
  } else {
    setElText('top-pagado', '$' + totalPag.toFixed(2));
    setElText('top-debito', '$' + totalDeb.toFixed(2));
  }
}

function cambiarModoVista(modo) {
  modoVistaActual = modo;
  const btnRack = document.getElementById('btn-vista-rack');
  const btnHoja = document.getElementById('btn-vista-hoja');
  const btnBar = document.getElementById('btn-vista-bar');
  const gridHab = document.getElementById('grid-habitaciones');
  const tablaHoja = document.getElementById('contenedor-tabla-registro');
  const vistaBar = document.getElementById('contenedor-vista-bar');
  const leyenda = document.getElementById('leyenda-plano');

  const estiloInactivo = 'px-3 py-1 rounded-md text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition';
  const estiloActivo = 'px-3 py-1 rounded-md bg-slate-900 text-white flex items-center gap-1.5 shadow-2xs transition';

  if (btnRack) btnRack.className = (modo === 'rack') ? estiloActivo : estiloInactivo;
  if (btnHoja) btnHoja.className = (modo === 'hoja') ? estiloActivo : estiloInactivo;
  if (btnBar) btnBar.className = (modo === 'bar') ? estiloActivo : estiloInactivo;

  if (gridHab) gridHab.classList.toggle('hidden', modo !== 'rack');
  if (tablaHoja) tablaHoja.classList.toggle('hidden', modo !== 'hoja');
  if (vistaBar) vistaBar.classList.toggle('hidden', modo !== 'bar');
  if (leyenda) leyenda.classList.toggle('hidden', modo !== 'rack');

  const fEstado = document.getElementById('filtros-habitaciones-estado');
  const fPisoTipo = document.getElementById('filtros-habitaciones-piso-tipo');
  const fRow1 = document.getElementById('filter-toolbar-row1');
  if (fEstado) fEstado.classList.toggle('hidden', modo === 'bar');
  if (fPisoTipo) fPisoTipo.classList.toggle('hidden', modo === 'bar');
  if (fRow1) {
    fRow1.classList.toggle('justify-end', modo === 'bar');
    fRow1.classList.toggle('justify-between', modo !== 'bar');
  }

  if (modo === 'hoja') {
    if (typeof renderTablaHojaRegistro === 'function') renderTablaHojaRegistro();
  } else if (modo === 'bar') {
    if (typeof renderVistaBar === 'function') renderVistaBar();
  }
}
