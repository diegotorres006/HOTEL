/* ==========================================================================
   HOTEL NORTE — REGISTRO DIARIO DE ACTIVIDADES DEL EMPLEADO (ASEO / LIMPIEZA)
   Archivo: src/modules/shifts/activity-service.js
   ========================================================================== */

let _borradorActividadesHabSet = new Set();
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

function obtenerRegistroActividadesEmpleadoDia(emp, fechaISO = null) {
  const fecha = fechaISO || _obtenerFechaActividadHoy();
  if (!emp || !emp.actividadesDiarias || !emp.actividadesDiarias[fecha]) {
    return { fecha, habitaciones: [], extras: [], actualizadoEn: null, bloqueadoEnSalida: false };
  }
  const raw = emp.actividadesDiarias[fecha];
  return {
    fecha,
    habitaciones: Array.isArray(raw.habitaciones) ? [...raw.habitaciones] : [],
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
  _borradorActividadesHabSet = new Set(existente.habitaciones.map(n => String(n)));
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

function renderGridHabitacionesActividad() {
  const cont = document.getElementById('act-grid-habitaciones');
  const contador = document.getElementById('act-contador-habs');
  if (contador) {
    const n = _borradorActividadesHabSet.size;
    contador.innerText = `${n} ${n === 1 ? 'marcada' : 'marcadas'}`;
  }
  if (!cont) return;

  const listaHabs = (typeof habitacionesConfig !== 'undefined' && Array.isArray(habitacionesConfig) && habitacionesConfig.length > 0)
    ? habitacionesConfig
    : (typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(_obtenerFechaActividadHoy()) : []);

  const filtradas = listaHabs.filter(h => {
    if (!_filtroHabActividad) return true;
    const numStr = String(h.numero || '').toLowerCase();
    const pisoStr = String(h.piso || '').toLowerCase();
    return numStr.includes(_filtroHabActividad) || pisoStr.includes(_filtroHabActividad);
  });

  if (filtradas.length === 0) {
    cont.innerHTML = '<div class="text-center text-slate-500 italic py-4 text-[11px]">No se encontraron habitaciones con ese filtro.</div>';
    return;
  }

  const ordenPisos = ['Planta Baja', 'Piso 1', 'Piso 2', 'Piso 3'];
  const pisosPresentes = [
    ...ordenPisos.filter(p => filtradas.some(h => h.piso === p)),
    ...[...new Set(filtradas.map(h => h.piso || 'Otros'))].filter(p => !ordenPisos.includes(p))
  ];

  cont.innerHTML = pisosPresentes.map(piso => {
    const habsPiso = filtradas.filter(h => (h.piso || 'Otros') === piso);
    const itemsHtml = habsPiso.map(h => {
      const num = String(h.numero);
      const checked = _borradorActividadesHabSet.has(num);
      const numEsc = _escActHtml(num);
      const clsTile = checked
        ? 'bg-teal-950/90 border-teal-400 text-teal-100 shadow-xs'
        : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white';
      return `
        <label class="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border cursor-pointer transition select-none ${clsTile}">
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleHabitacionActividad('${numEsc}')" class="accent-teal-400 w-3.5 h-3.5 cursor-pointer shrink-0">
          <span class="font-mono font-bold text-[11px]">#${numEsc}</span>
        </label>
      `;
    }).join('');

    return `
      <div class="space-y-1.5">
        <div class="text-[10px] font-bold uppercase tracking-widest text-[#d4b06a] flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-[#d4b06a]"></span>
          <span>${_escActHtml(piso)}</span>
        </div>
        <div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
          ${itemsHtml}
        </div>
      </div>
    `;
  }).join('');
}

function toggleHabitacionActividad(numeroHab) {
  const num = String(numeroHab || '').trim();
  if (!num) return;
  if (_borradorActividadesHabSet.has(num)) {
    _borradorActividadesHabSet.delete(num);
  } else {
    _borradorActividadesHabSet.add(num);
  }
  renderGridHabitacionesActividad();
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
  const habsOrdenadas = Array.from(_borradorActividadesHabSet).sort((a, b) => Number(a) - Number(b));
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
    extras: extrasCopia,
    actualizadoEn: new Date().toISOString(),
    bloqueadoEnSalida: false
  };

  if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado !== emp) {
    sesionActiva.empleado.actividadesDiarias = emp.actividadesDiarias;
  }

  if (typeof guardarStorage === 'function' && Array.isArray(empleados)) {
    guardarStorage('empleados', empleados, true);
  }
  if (typeof registrarAccion === 'function') {
    const resumenTxt = `${habsOrdenadas.length} hab(s) con aseo/limpieza` + (extrasCopia.length > 0 ? ` · ${extrasCopia.length} actividad(es) adicional(es)` : '');
    registrarAccion('ACTIVIDADES', `Actividades guardadas: ${resumenTxt}`);
  }

  actualizarBadgeActividadesHeader();
  cerrarModalRegistrarActividad();

  UIModal.aviso({
    titulo: 'Actividades Guardadas',
    subtitulo: `${emp.nombre} · ${hoy}`,
    mensaje: `Se guardaron ${habsOrdenadas.length} habitación(es) marcadas y ${extrasCopia.length} actividad(es) adicional(es). Puede seguir editándolas hasta reportar salida.`,
    tipo: 'exito'
  });

  return emp.actividadesDiarias[hoy];
}
