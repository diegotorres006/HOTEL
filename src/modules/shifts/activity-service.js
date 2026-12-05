/* ==========================================================================
   HOTEL NORTE — REGISTRO DIARIO DE ACTIVIDADES DEL EMPLEADO (ASEO / LIMPIEZA)
   Archivo: src/modules/shifts/activity-service.js
   Reglas oficiales:
     - ASEO: únicamente en habitaciones OCUPADAS (huésped alojado, sin "No desea aseo"):
             tender cama y limpiar baño.
     - LIMPIEZA: únicamente en habitaciones SUCIAS / DESOCUPADAS tras Check-out:
             cambio de sábanas y limpieza completa.
   ========================================================================== */

let _borradorActividadesHabSet = new Set();
let _borradorActividadesAseoSet = new Set();
let _borradorActividadesLimpiezaSet = new Set();
let _borradorActividadesExtras = [];
let _filtroHabActividad = '';

function _obtenerEmpleadoRealSesionActividad() {
  if (typeof sesionActiva === 'undefined' || !sesionActiva || !sesionActiva.empleado) return null;
  const empSes = sesionActiva.empleado;
  if (Array.isArray(empleados)) {
    const found = empleados.find(e => String(e.id) === String(empSes.id) || (empSes.pin && String(e.pin) === String(empSes.pin)));
    if (found) return found;
  }
  return empSes;
}

function _obtenerFechaActividadHoy() {
  if (typeof obtenerFechaLocalISO === 'function') return obtenerFechaLocalISO();
  if (typeof FECHA_HOY !== 'undefined' && FECHA_HOY) return FECHA_HOY;
  return new Date().toISOString().slice(0, 10);
}

function _escActHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _sincronizarUnionBorradorActividades() {
  _borradorActividadesHabSet = new Set([
    ...Array.from(_borradorActividadesAseoSet),
    ...Array.from(_borradorActividadesLimpiezaSet)
  ]);
}

function _ordenarNumerosHabActividad(lista) {
  return Array.from(new Set((Array.isArray(lista) ? lista : []).map(n => String(n).trim()).filter(Boolean)))
    .sort((a, b) => Number(a) - Number(b));
}

/**
 * Determina qué tipo de actividad ('aseo' | 'limpieza' | null) está permitida para una habitación
 * según su estado real del día:
 *  - 'aseo': SOLO si está OCUPADA, no es Momento y NO tiene marcado "No desea aseo".
 *  - 'limpieza': SOLO si está SUCIA / pendiente de limpieza tras Check-out (huésped ya se retiró).
 *  - null: libre limpia, reservada pendiente, ocupada con "No desea aseo" o en Momento.
 */
function obtenerActividadPermitidaHabitacion(numeroHab, fechaISO = null) {
  const num = String(numeroHab || '').trim();
  if (/^Baño\s+(21|3|30|58|23)$/i.test(num)) {
    return { permitida: 'limpieza', hab: { numero: num, piso: 'Baños diarios', estado: 'libre', esBanoDiario: true }, estadoVisual: 'bano_diario', motivo: 'Baño de limpieza diaria.' };
  }
  if (num === '70' || num === '070') {
    return { permitida: null, hab: null, estadoVisual: 'habitacion_mensual', motivo: 'La Habitación #70 es mensual y no requiere Aseo.' };
  }
  const fecha = fechaISO || _obtenerFechaActividadHoy();
  const habsDia = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(fecha) : [];
  const hab = habsDia.find(h => String(h?.numero || '').trim() === num) || null;

  if (!hab) {
    return { permitida: null, hab: null, estadoVisual: 'inexistente', motivo: 'Habitación no encontrada en el día actual.' };
  }

  if (hab.estado === 'ocupada') {
    if (hab.noAseo) {
      return {
        permitida: null,
        hab,
        estadoVisual: 'ocupada_no_aseo',
        motivo: `La Habitación #${num} está ocupada y el huésped indicó «No desea aseo». Tampoco puede hacerse limpieza antes del Check-out.`
      };
    }
    if (hab.esMomento) {
      return {
        permitida: null,
        hab,
        estadoVisual: 'ocupada_momento',
        motivo: `La Habitación #${num} está en uso por Momento. La limpieza completa se habilita cuando realice el Check-out.`
      };
    }
    const fIng = String(hab.fechaIngreso || '').trim();
    const noches = Math.max(1, Number(hab.noches || 1));
    const fechaAnterior = typeof sumarDiasISO === 'function' ? sumarDiasISO(fecha, -1) : '';
    const habAnterior = (fechaAnterior && typeof obtenerHabitacionesDia === 'function')
      ? obtenerHabitacionesDia(fechaAnterior).find(x => String(x?.numero || '').trim() === num)
      : null;
    const continuidadDesdeAyer = Boolean(
      habAnterior && habAnterior.estado === 'ocupada' &&
      (habAnterior.estanciaId && hab.estanciaId
        ? String(habAnterior.estanciaId) === String(hab.estanciaId)
        : habAnterior.huesped && hab.huesped && String(habAnterior.huesped.cedula || habAnterior.huesped.nombre || '') === String(hab.huesped.cedula || hab.huesped.nombre || ''))
    );
    // Los registros antiguos pueden no tener fechaIngreso; se conservan como
    // compatibles. Cuando la fecha sí existe, el ingreso del mismo día queda
    // bloqueado explícitamente.
    const llegoDiaAnterior = !fIng || fIng < fecha;
    // Aseo significa una noche ya transcurrida: una habitación ingresada hoy
    // nunca debe aparecer, aunque arrastre `noches` o una fecha de salida.
    // También exigimos una fecha de ingreso válida para no habilitar registros
    // antiguos/incompletos por defecto.
    const masDeUnaNoche = Boolean(llegoDiaAnterior && (
      noches > 1 || (hab.fechaSalida && hab.fechaSalida > fecha) ||
      (continuidadDesdeAyer && hab.venceHoy !== true)
    ));
    if (!llegoDiaAnterior || !masDeUnaNoche) {
      return {
        permitida: null,
        hab,
        estadoVisual: 'ocupada_mismo_dia',
        motivo: `La Habitación #${num} ingresó hoy o es de 1 sola noche: el Aseo solo aplica a estadías de más de una noche desde el día siguiente.`
      };
    }
    return {
      permitida: 'aseo',
      hab,
      estadoVisual: 'ocupada_aseo',
      motivo: `La Habitación #${num} está ocupada: solo corresponde Aseo (no se puede hacer Limpieza mientras el huésped siga alojado).`
    };
  }

  const ayerISO = typeof sumarDiasISO === 'function' ? sumarDiasISO(_obtenerFechaActividadHoy(), -1) : '';
  const habAyer = (ayerISO && typeof obtenerHabitacionesDia === 'function')
    ? obtenerHabitacionesDia(ayerISO).find(x => String(x.numero).padStart(2, '0') === num)
    : null;
  const suciaDesdeAyer = Boolean(habAyer && (habAyer.estado === 'sucia' || habAyer.pendienteLimpieza === true) && !hab.limpiezaCompletadaHoy);

  const requiereLimpieza =
    hab.estado === 'sucia' ||
    (hab.estado === 'libre' && (
      hab.pendienteLimpieza === true ||
      hab.limpiezaCompletadaHoy === true ||
      suciaDesdeAyer ||
      (hab.pendienteLimpieza === undefined && Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0 && !hab.limpiezaCompletadaHoy)
    ));

  if (requiereLimpieza) {
    return {
      permitida: 'limpieza',
      hab,
      estadoVisual: 'sucia_limpieza',
      motivo: `La Habitación #${num} está desocupada tras Check-out: solo corresponde Limpieza completa (no Aseo).`
    };
  }

  if (hab.estado === 'reservada') {
    return {
      permitida: null,
      hab,
      estadoVisual: 'reservada',
      motivo: `La Habitación #${num} tiene una reserva pendiente y el huésped aún no ha llegado.`
    };
  }

  return {
    permitida: null,
    hab,
    estadoVisual: 'libre_limpia',
    motivo: `La Habitación #${num} está libre y limpia: no corresponde Aseo (no está ocupada) ni Limpieza (no tiene salida pendiente).`
  };
}

function obtenerHabitacionesElegiblesActividad(fechaISO = null) {
  const fecha = fechaISO || _obtenerFechaActividadHoy();
  const habsDia = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(fecha) : [];
  const paraAseo = [];
  const paraLimpieza = [];
  const excluidasNoAseo = [];

  habsDia.forEach(hab => {
    const num = String(hab.numero);
    const info = obtenerActividadPermitidaHabitacion(num, fecha);
    const yaEnAseo = _borradorActividadesAseoSet.has(num);
    const yaEnLimpieza = _borradorActividadesLimpiezaSet.has(num);

    if (info.permitida === 'aseo' || yaEnAseo) {
      paraAseo.push({ hab, info, yaRegistrada: yaEnAseo });
    }
    if (info.permitida === 'limpieza' || yaEnLimpieza) {
      paraLimpieza.push({ hab, info, yaRegistrada: yaEnLimpieza });
    }
    if (info.estadoVisual === 'ocupada_no_aseo' && !yaEnAseo) {
      excluidasNoAseo.push(num);
    }
  });

  // Estos baños son áreas comunes y deben estar disponibles todos los días,
  // independientemente del estado de las habitaciones.
  ['Baño 21', 'Baño 3', 'Baño 30', 'Baño 58', 'Baño 23'].forEach(num => {
    const yaEnLimpieza = _borradorActividadesLimpiezaSet.has(num);
    paraLimpieza.push({
      hab: { numero: num, piso: 'Baños diarios', estado: 'libre', esBanoDiario: true },
      info: obtenerActividadPermitidaHabitacion(num, fecha),
      yaRegistrada: yaEnLimpieza
    });
  });

  return { paraAseo, paraLimpieza, excluidasNoAseo };
}

function obtenerRegistroActividadesEmpleadoDia(emp, fechaISO = null) {
  const fecha = fechaISO || _obtenerFechaActividadHoy();
  if (!emp || !emp.actividadesDiarias || !emp.actividadesDiarias[fecha]) {
    return {
      fecha,
      habitaciones: [],
      aseoHabitaciones: [],
      limpiezaHabitaciones: [],
      extras: [],
      actualizadoEn: null,
      bloqueadoEnSalida: false
    };
  }
  const raw = emp.actividadesDiarias[fecha];
  const aseoList = Array.isArray(raw.aseoHabitaciones) ? _ordenarNumerosHabActividad(raw.aseoHabitaciones) : [];
  const limpList = Array.isArray(raw.limpiezaHabitaciones) ? _ordenarNumerosHabActividad(raw.limpiezaHabitaciones) : [];
  const habsLegacy = Array.isArray(raw.habitaciones) ? _ordenarNumerosHabActividad(raw.habitaciones) : [];
  const habsUnion = _ordenarNumerosHabActividad([...habsLegacy, ...aseoList, ...limpList]);

  return {
    fecha,
    habitaciones: habsUnion,
    aseoHabitaciones: aseoList,
    limpiezaHabitaciones: limpList,
    extras: Array.isArray(raw.extras) ? raw.extras.map(x => ({ ...x })) : [],
    actualizadoEn: raw.actualizadoEn || null,
    bloqueadoEnSalida: Boolean(raw.bloqueadoEnSalida)
  };
}

function actualizarBadgeActividadesHeader() {
  const badge = typeof document !== 'undefined' ? document.getElementById('badge-actividades-hoy') : null;
  if (!badge) return;
  const emp = _obtenerEmpleadoRealSesionActividad();
  if (!emp || (typeof esUsuarioAdministradora === 'function' && esUsuarioAdministradora(emp))) {
    badge.classList.add('hidden');
    badge.innerText = '0';
    return;
  }
  const reg = obtenerRegistroActividadesEmpleadoDia(emp);
  const total = reg.habitaciones.length + reg.extras.length;
  badge.innerText = String(total);
  badge.classList.toggle('hidden', total <= 0);
}

function abrirModalRegistrarActividad() {
  const emp = _obtenerEmpleadoRealSesionActividad();
  if (!emp) {
    if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado();
    return;
  }
  if (typeof esUsuarioAdministradora === 'function' && esUsuarioAdministradora(emp)) {
    return;
  }

  const hoy = _obtenerFechaActividadHoy();
  const existente = obtenerRegistroActividadesEmpleadoDia(emp, hoy);
  _borradorActividadesAseoSet = new Set(existente.aseoHabitaciones.map(n => String(n)));
  _borradorActividadesLimpiezaSet = new Set(existente.limpiezaHabitaciones.map(n => String(n)));

  // Compatibilidad con registros antiguos que solo guardaban `habitaciones` sin distinguir aseo/limpieza
  if (_borradorActividadesAseoSet.size === 0 && _borradorActividadesLimpiezaSet.size === 0 && existente.habitaciones.length > 0) {
    existente.habitaciones.forEach(num => {
      const info = obtenerActividadPermitidaHabitacion(num, hoy);
      if (info.permitida === 'aseo') _borradorActividadesAseoSet.add(String(num));
      else _borradorActividadesLimpiezaSet.add(String(num));
    });
  }
  _sincronizarUnionBorradorActividades();

  _borradorActividadesExtras = existente.extras.map(x => ({ ...x }));
  _filtroHabActividad = '';

  const elNom = document.getElementById('act-operador-nombre');
  const elFec = document.getElementById('act-fecha-label');
  const inpBusq = document.getElementById('act-buscar-hab');
  const inpExtra = document.getElementById('act-input-extra');
  if (elNom) elNom.innerText = emp.nombre || 'Operador';
  if (elFec) elFec.innerText = hoy;
  if (inpBusq) inpBusq.value = '';
  if (inpExtra) inpExtra.value = '';

  renderGridHabitacionesActividad();
  renderListaActividadesExtras();

  document.getElementById('modal-registrar-actividad')?.classList.remove('hidden');
}

function cerrarModalRegistrarActividad() {
  document.getElementById('modal-registrar-actividad')?.classList.add('hidden');
}

function filtrarHabitacionesActividad(query) {
  _filtroHabActividad = String(query || '').trim().toLowerCase();
  renderGridHabitacionesActividad();
}

function _renderBloqueGridTipoActividad(cont, items, tipo, emptyMsg) {
  if (!cont) return;
  const filtrados = items.filter(({ hab }) => {
    if (!_filtroHabActividad) return true;
    const numStr = String(hab.numero || '').toLowerCase();
    const pisoStr = String(hab.piso || '').toLowerCase();
    const nomStr = String(hab.huesped?.nombre || '').toLowerCase();
    return numStr.includes(_filtroHabActividad) || pisoStr.includes(_filtroHabActividad) || nomStr.includes(_filtroHabActividad);
  });

  if (filtrados.length === 0) {
    cont.innerHTML = `<div class="text-center text-slate-500 italic py-3 text-[11px]">${_escActHtml(emptyMsg)}</div>`;
    return;
  }

  const esAseo = tipo === 'aseo';
  const setObjetivo = esAseo ? _borradorActividadesAseoSet : _borradorActividadesLimpiezaSet;
  const ordenPisos = ['PLANTA BAJA', 'PRIMER PISO ALTO', 'SEGUNDO PISO ALTO', 'TERCER PISO ALTO', 'Planta Baja', 'Piso 1', 'Piso 2', 'Piso 3'];
  const pisosPresentes = [
    ...ordenPisos.filter(p => filtrados.some(x => x.hab.piso === p)),
    ...[...new Set(filtrados.map(x => x.hab.piso || 'Otros'))].filter(p => !ordenPisos.includes(p))
  ];

  cont.innerHTML = pisosPresentes.map(piso => {
    const habsPiso = filtrados.filter(x => (x.hab.piso || 'Otros') === piso);
    const itemsHtml = habsPiso.map(({ hab }) => {
      const num = String(hab.numero);
      const aseoCompartido = esAseo && hab.aseoRealizadoHoy === true;
      const limpiezaCompartida = !esAseo && hab.limpiezaCompletadaHoy === true;
      const marcadoPorEsteEmpleado = setObjetivo.has(num);
      const actividadCompartida = aseoCompartido || limpiezaCompartida;
      const checked = marcadoPorEsteEmpleado || actividadCompartida;
      const bloqueadoPorActividadCompartida = actividadCompartida && !marcadoPorEsteEmpleado;
      const numEsc = _escActHtml(num);
      const clsTile = checked
        ? (esAseo
            ? 'bg-sky-950/95 border-sky-400 text-sky-100 shadow-xs'
            : 'bg-amber-950/95 border-amber-400 text-amber-100 shadow-xs')
        : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white';
      const subTxt = esAseo
        ? (aseoCompartido
            ? `Aseo hecho · ${hab.aseoRealizadoPor || 'Empleado registrado'}`
            : (hab.huesped?.nombre ? hab.huesped.nombre.split(' ')[0] : 'Ocupada'))
        : (limpiezaCompartida ? `Limpiada ✓ · ${hab.limpiadaPor || 'Empleado registrado'}` : (hab.ultimaSalidaParaLimpieza ? `Sal. ${hab.ultimaSalidaParaLimpieza}` : 'Sucia'));
      const accentCls = esAseo ? 'accent-sky-400' : 'accent-amber-400';

      return `
        <label class="flex flex-col justify-center gap-0.5 px-2.5 py-2 rounded-lg border ${bloqueadoPorActividadCompartida ? 'cursor-default' : 'cursor-pointer'} transition select-none ${clsTile}" title="${actividadCompartida ? _escActHtml((esAseo ? 'Aseo realizado por ' : 'Limpieza realizada por ') + (esAseo ? (hab.aseoRealizadoPor || 'Empleado registrado') : (hab.limpiadaPor || 'Empleado registrado'))) : ''}">
          <div class="flex items-center gap-1.5">
            <input type="checkbox" ${checked ? 'checked' : ''} ${bloqueadoPorActividadCompartida ? 'disabled' : ''} onchange="toggleHabitacionActividad('${numEsc}', '${tipo}')" class="${accentCls} w-3.5 h-3.5 ${bloqueadoPorActividadCompartida ? 'cursor-default' : 'cursor-pointer'} shrink-0">
            <span class="font-mono font-bold text-[11px]">#${numEsc}</span>
          </div>
          <span class="text-[9.5px] opacity-80 truncate pl-5">${_escActHtml(subTxt)}</span>
        </label>
      `;
    }).join('');

    return `
      <div class="space-y-1.5">
        <div class="text-[9.5px] font-bold uppercase tracking-widest text-[#d4b06a] flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-[#d4b06a]"></span>
          <span>${_escActHtml(piso)}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          ${itemsHtml}
        </div>
      </div>
    `;
  }).join('');
}

function renderGridHabitacionesActividad() {
  _sincronizarUnionBorradorActividades();

  const contador = document.getElementById('act-contador-habs');
  const contAseoCount = document.getElementById('act-contador-aseo');
  const contLimpCount = document.getElementById('act-contador-limpieza');
  const nAseo = _borradorActividadesAseoSet.size;
  const nLimp = _borradorActividadesLimpiezaSet.size;
  const nTotal = _borradorActividadesHabSet.size;

  if (contador) contador.innerText = `${nTotal} ${nTotal === 1 ? 'marcada' : 'marcadas'}`;
  if (contAseoCount) contAseoCount.innerText = `${nAseo} aseo`;
  if (contLimpCount) contLimpCount.innerText = `${nLimp} limpieza`;

  const gridAseo = document.getElementById('act-grid-aseo');
  const gridLimpieza = document.getElementById('act-grid-limpieza');
  const notaNoAseo = document.getElementById('act-nota-no-aseo');

  const hoy = _obtenerFechaActividadHoy();
  const { paraAseo, paraLimpieza, excluidasNoAseo } = obtenerHabitacionesElegiblesActividad(hoy);

  _renderBloqueGridTipoActividad(
    gridAseo,
    paraAseo,
    'aseo',
    _filtroHabActividad
      ? 'Ninguna habitación ocupada para aseo coincide con la búsqueda.'
      : 'No hay habitaciones ocupadas disponibles para Aseo en este momento.'
  );

  _renderBloqueGridTipoActividad(
    gridLimpieza,
    paraLimpieza,
    'limpieza',
    _filtroHabActividad
      ? 'Ninguna habitación pendiente de limpieza coincide con la búsqueda.'
      : 'No hay habitaciones sucias tras Check-out pendientes de Limpieza.'
  );

  if (notaNoAseo) {
    if (excluidasNoAseo.length > 0) {
      notaNoAseo.innerText = `No aparecen porque marcaron «No desea aseo»: ${excluidasNoAseo.map(n => '#' + n).join(', ')}`;
      notaNoAseo.classList.remove('hidden');
    } else {
      notaNoAseo.innerText = '';
      notaNoAseo.classList.add('hidden');
    }
  }
}

function toggleHabitacionActividad(numeroHab, tipoSolicitado = null) {
  const num = String(numeroHab || '').trim();
  if (!num) return false;
  const tipoNorm = (tipoSolicitado === 'aseo' || tipoSolicitado === 'limpieza') ? tipoSolicitado : null;

  // Permitir siempre desmarcar una habitación que ya estaba marcada en el borrador
  if (tipoNorm === 'aseo' && _borradorActividadesAseoSet.has(num)) {
    _borradorActividadesAseoSet.delete(num);
    _sincronizarUnionBorradorActividades();
    renderGridHabitacionesActividad();
    return true;
  }
  if (tipoNorm === 'limpieza' && _borradorActividadesLimpiezaSet.has(num)) {
    _borradorActividadesLimpiezaSet.delete(num);
    _sincronizarUnionBorradorActividades();
    renderGridHabitacionesActividad();
    return true;
  }
  if (!tipoNorm && (_borradorActividadesAseoSet.has(num) || _borradorActividadesLimpiezaSet.has(num))) {
    _borradorActividadesAseoSet.delete(num);
    _borradorActividadesLimpiezaSet.delete(num);
    _sincronizarUnionBorradorActividades();
    renderGridHabitacionesActividad();
    return true;
  }

  // Al marcar: validar estrictamente el estado real de la habitación
  const hoy = _obtenerFechaActividadHoy();
  const info = obtenerActividadPermitidaHabitacion(num, hoy);
  if (!info.permitida || (tipoNorm && info.permitida !== tipoNorm)) {
    renderGridHabitacionesActividad();
    return false;
  }

  if (info.permitida === 'aseo') {
    _borradorActividadesAseoSet.add(num);
  } else if (info.permitida === 'limpieza') {
    _borradorActividadesLimpiezaSet.add(num);
  }
  _sincronizarUnionBorradorActividades();
  renderGridHabitacionesActividad();
  return true;
}

function agregarActividadExtraEmpleado(textoDirecto = null) {
  const inp = typeof document !== 'undefined' ? document.getElementById('act-input-extra') : null;
  const raw = textoDirecto !== null && textoDirecto !== undefined ? String(textoDirecto) : String(inp?.value || '');
  const limpio = raw.replace(/[<>]/g, '').trim();

  if (!limpio) {
    UIModal.aviso({
      titulo: 'Escriba una Actividad',
      mensaje: 'Ingrese la descripción de la actividad realizada (ej: Limpié la sala o Limpié el pasillo).',
      tipo: 'alerta'
    });
    return null;
  }

  const ahora = new Date();
  const horaStr = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : (typeof formatHora === 'function' ? formatHora(ahora) : ahora.toTimeString().slice(0, 5));
  const nueva = {
    id: 'ACT-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
    texto: limpio,
    hora: horaStr
  };

  _borradorActividadesExtras.push(nueva);
  if (inp) {
    inp.value = '';
    if (typeof inp.focus === 'function') inp.focus();
  }
  renderListaActividadesExtras();
  return nueva;
}

function eliminarActividadExtraEmpleado(actId) {
  _borradorActividadesExtras = _borradorActividadesExtras.filter(a => String(a.id) !== String(actId));
  renderListaActividadesExtras();
}

function renderListaActividadesExtras() {
  const cont = document.getElementById('act-lista-extras');
  if (!cont) return;
  if (_borradorActividadesExtras.length === 0) {
    cont.innerHTML = '<div class="text-center text-slate-500 italic py-2 text-[11px]">Aún no ha agregado actividades adicionales hoy.</div>';
    return;
  }

  cont.innerHTML = _borradorActividadesExtras.map(a => `
    <div class="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs">
      <div class="flex items-center gap-2 min-w-0">
        <span class="text-emerald-400 font-bold shrink-0">✓</span>
        <span class="text-white font-medium break-words">${_escActHtml(a.texto)}</span>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <span class="font-mono text-[10px] text-slate-400">${_escActHtml(a.hora || '')}</span>
        <button type="button" onclick="eliminarActividadExtraEmpleado('${_escActHtml(a.id)}')" class="text-slate-400 hover:text-rose-400 px-1 font-bold transition cursor-pointer" title="Quitar">✕</button>
      </div>
    </div>
  `).join('');
}

function guardarActividadesEmpleadoHoy() {
  const emp = _obtenerEmpleadoRealSesionActividad();
  if (!emp) return null;

  // Si escribió texto en el campo extra y olvidó pulsar el visto antes de Guardar, incorporarlo automáticamente
  const inp = typeof document !== 'undefined' ? document.getElementById('act-input-extra') : null;
  if (inp && String(inp.value || '').trim().length > 0) {
    agregarActividadExtraEmpleado(inp.value);
  }

  const hoy = _obtenerFechaActividadHoy();
  const prevReg = obtenerRegistroActividadesEmpleadoDia(emp, hoy);
  const prevAseoSet = new Set(prevReg.aseoHabitaciones.map(String));
  const prevLimpSet = new Set(prevReg.limpiezaHabitaciones.map(String));

  const aseoOrdenadas = _ordenarNumerosHabActividad(Array.from(_borradorActividadesAseoSet));
  const limpiezaOrdenadas = _ordenarNumerosHabActividad(Array.from(_borradorActividadesLimpiezaSet));
  const habsOrdenadas = _ordenarNumerosHabActividad([...aseoOrdenadas, ...limpiezaOrdenadas]);
  const extrasCopia = _borradorActividadesExtras.map(x => ({
    id: x.id,
    texto: x.texto,
    hora: x.hora
  }));

  if (!emp.actividadesDiarias || typeof emp.actividadesDiarias !== 'object') {
    emp.actividadesDiarias = {};
  }

  emp.actividadesDiarias[hoy] = {
    fecha: hoy,
    habitaciones: habsOrdenadas,
    aseoHabitaciones: aseoOrdenadas,
    limpiezaHabitaciones: limpiezaOrdenadas,
    extras: extrasCopia,
    actualizadoEn: new Date().toISOString(),
    bloqueadoEnSalida: false
  };

  if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado !== emp) {
    sesionActiva.empleado.actividadesDiarias = emp.actividadesDiarias;
  }

  // Actualizar estado operativo de limpieza y aseo en las habitaciones del día
  const horaStr = typeof obtenerHoraLocalActual === 'function'
    ? obtenerHoraLocalActual()
    : (typeof formatHora === 'function' ? formatHora(new Date()) : new Date().toTimeString().slice(0, 5));
  const habsDia = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(hoy) : [];
  let huboCambioHabs = false;

  habsDia.forEach(hab => {
    const num = String(hab.numero);
    if (_borradorActividadesLimpiezaSet.has(num)) {
      if (hab.estado === 'sucia') hab.estado = 'libre';
      if (hab.estado === 'libre') {
        hab.pendienteLimpieza = false;
        hab.limpiezaCompletadaHoy = true;
        hab.limpiadaPor = emp.nombre || 'Operador';
        hab.horaLimpieza = horaStr;
        huboCambioHabs = true;
      }
    } else if (prevLimpSet.has(num) && hab.estado === 'libre' && Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0) {
      hab.pendienteLimpieza = true;
      hab.limpiezaCompletadaHoy = false;
      huboCambioHabs = true;
    }

    if (_borradorActividadesAseoSet.has(num) && hab.estado === 'ocupada') {
      hab.aseoRealizadoHoy = true;
      hab.aseoRealizadoPor = emp.nombre || 'Operador';
      hab.horaAseo = horaStr;
      huboCambioHabs = true;
    } else if (prevAseoSet.has(num) && hab.estado === 'ocupada') {
      hab.aseoRealizadoHoy = false;
      huboCambioHabs = true;
    }
  });

  if (huboCambioHabs && typeof guardarStorage === 'function' && typeof registrosDiarios !== 'undefined') {
    guardarStorage('registros_diarios', registrosDiarios, true);
  }

  if (typeof guardarStorage === 'function' && Array.isArray(empleados)) {
    guardarStorage('empleados', empleados, true);
  }
  if (typeof registrarAccion === 'function') {
    const partes = [];
    if (aseoOrdenadas.length > 0) partes.push(`${aseoOrdenadas.length} aseo (${aseoOrdenadas.map(n => '#' + n).join(', ')})`);
    if (limpiezaOrdenadas.length > 0) partes.push(`${limpiezaOrdenadas.length} limpieza (${limpiezaOrdenadas.map(n => '#' + n).join(', ')})`);
    if (extrasCopia.length > 0) partes.push(`${extrasCopia.length} adicional(es)`);
    const resumenTxt = partes.length > 0 ? partes.join(' · ') : '0 actividades';
    registrarAccion('ACTIVIDADES', `Actividades guardadas: ${resumenTxt}`);
  }

  actualizarBadgeActividadesHeader();
  cerrarModalRegistrarActividad();
  if (huboCambioHabs && typeof renderCuadrados === 'function') {
    renderCuadrados();
  }

  UIModal.aviso({
    titulo: 'Actividades Guardadas',
    subtitulo: `${emp.nombre} · ${hoy}`,
    mensaje: `Se guardaron ${aseoOrdenadas.length} aseo(s) en ocupadas, ${limpiezaOrdenadas.length} limpieza(s) tras check-out y ${extrasCopia.length} actividad(es) adicional(es). Puede seguir editándolas hasta reportar salida.`,
    tipo: 'exito'
  });

  return emp.actividadesDiarias[hoy];
}
