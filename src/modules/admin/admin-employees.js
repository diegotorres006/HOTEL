/* ==========================================================================
   HOTEL NORTE — GESTIÓN DE NÓMINA, PIN Y HORARIOS SEMANALES POR HORAS (24H)
   Archivo: src/modules/admin/admin-employees.js
   ========================================================================== */

const DIAS_SEMANA_CALENDARIO = [
  { key: 'lunes', label: 'Lun', nombre: 'Lunes' },
  { key: 'martes', label: 'Mar', nombre: 'Martes' },
  { key: 'miercoles', label: 'Mié', nombre: 'Miércoles' },
  { key: 'jueves', label: 'Jue', nombre: 'Jueves' },
  { key: 'viernes', label: 'Vie', nombre: 'Viernes' },
  { key: 'sabado', label: 'Sáb', nombre: 'Sábado' },
  { key: 'domingo', label: 'Dom', nombre: 'Domingo' }
];

let _empIdEditandoHorario = null;
let _horarioDraftModal = null;
let _calDragActivo = false;
let _calDragValor = true;

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('mouseup', () => { _calDragActivo = false; });
  window.addEventListener('pointerup', () => { _calDragActivo = false; });
}

function crearHorarioSemanalVacio() {
  const base = {};
  DIAS_SEMANA_CALENDARIO.forEach(d => { base[d.key] = []; });
  return base;
}

function normalizarHorarioSemanal(raw) {
  const out = crearHorarioSemanalVacio();
  if (!raw || typeof raw !== 'object') return out;
  DIAS_SEMANA_CALENDARIO.forEach(d => {
    const arr = Array.isArray(raw[d.key]) ? raw[d.key] : [];
    const set = new Set();
    arr.forEach(v => {
      const h = parseInt(v, 10);
      if (Number.isInteger(h) && h >= 0 && h <= 23) set.add(h);
    });
    out[d.key] = Array.from(set).sort((a, b) => a - b);
  });
  return out;
}

function contarHorasHorarioSemanal(horarioRaw) {
  const norm = normalizarHorarioSemanal(horarioRaw);
  return DIAS_SEMANA_CALENDARIO.reduce((acc, d) => acc + norm[d.key].length, 0);
}

function formatearRangosHorasDia(horasArr) {
  if (!Array.isArray(horasArr) || horasArr.length === 0) return '';
  const sorted = Array.from(new Set(
    horasArr.map(h => parseInt(h, 10)).filter(h => Number.isInteger(h) && h >= 0 && h <= 23)
  )).sort((a, b) => a - b);
  if (sorted.length === 0) return '';

  const rangos = [];
  let ini = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      rangos.push([ini, prev + 1]);
      ini = sorted[i];
      prev = sorted[i];
    }
  }
  rangos.push([ini, prev + 1]);

  const fmtH = (h) => String(h).padStart(2, '0') + ':00';
  return rangos.map(([s, e]) => `${fmtH(s)}-${fmtH(e)}`).join(', ');
}

function formatearResumenHorarioSemanal(horarioRaw) {
  const norm = normalizarHorarioSemanal(horarioRaw);
  const totalHoras = contarHorasHorarioSemanal(norm);
  if (totalHoras === 0) return 'Sin horas asignadas (0h)';

  const grupos = [];
  DIAS_SEMANA_CALENDARIO.forEach((d, idx) => {
    const txt = formatearRangosHorasDia(norm[d.key]);
    if (!txt) return;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.txt === txt && ultimo.endIdx === idx - 1) {
      ultimo.endIdx = idx;
      ultimo.endLabel = d.label;
    } else {
      grupos.push({ startLabel: d.label, endLabel: d.label, startIdx: idx, endIdx: idx, txt });
    }
  });

  const completo = grupos
    .map(g => (g.startIdx === g.endIdx ? g.startLabel : `${g.startLabel}-${g.endLabel}`) + ' ' + g.txt)
    .join(' · ');

  const conHoras = `${completo} (${totalHoras}h/sem)`;
  if (conHoras.length <= 76) return conHoras;

  const diasActivos = DIAS_SEMANA_CALENDARIO.filter(d => norm[d.key].length > 0).map(d => d.label);
  return `${diasActivos.join(', ')} (${totalHoras}h/sem)`;
}

function asegurarHorarioDraft() {
  if (!_horarioDraftModal) {
    _horarioDraftModal = crearHorarioSemanalVacio();
  } else {
    _horarioDraftModal = normalizarHorarioSemanal(_horarioDraftModal);
  }
  return _horarioDraftModal;
}

function actualizarResumenCalendarioForm() {
  const horario = asegurarHorarioDraft();
  const totalHoras = contarHorasHorarioSemanal(horario);
  const resumenTxt = formatearResumenHorarioSemanal(horario);

  const badge = document.getElementById('ae-calendario-resumen-badge');
  if (badge) {
    badge.innerText = `${totalHoras} ${totalHoras === 1 ? 'hora/sem' : 'horas/sem'}`;
  }
  const txtEl = document.getElementById('ae-calendario-texto-resumen');
  if (txtEl) {
    txtEl.innerText = resumenTxt;
  }
}

function actualizarEstiloCeldaCalendario(diaKey, hora, activo) {
  const cell = document.getElementById(`ae-cal-cell-${diaKey}-${hora}`);
  if (!cell) return;
  cell.className = activo
    ? 'w-7 h-7 rounded text-[10px] font-mono font-bold bg-purple-600 hover:bg-purple-500 text-white border border-purple-400 shadow-2xs transition cursor-pointer'
    : 'w-7 h-7 rounded text-[10px] font-mono font-medium bg-slate-950 hover:bg-slate-800 text-slate-500 border border-slate-800 transition cursor-pointer';
  cell.setAttribute('aria-pressed', activo ? 'true' : 'false');
}

function setHoraCalendarioEmpleado(diaKey, hora, activar) {
  const horario = asegurarHorarioDraft();
  if (!Array.isArray(horario[diaKey])) return false;
  const h = parseInt(hora, 10);
  if (!Number.isInteger(h) || h < 0 || h > 23) return false;

  const idx = horario[diaKey].indexOf(h);
  if (activar && idx === -1) {
    horario[diaKey].push(h);
    horario[diaKey].sort((a, b) => a - b);
  } else if (!activar && idx !== -1) {
    horario[diaKey].splice(idx, 1);
  }

  actualizarEstiloCeldaCalendario(diaKey, h, activar);
  actualizarResumenCalendarioForm();
  return activar;
}

function toggleHoraCalendarioEmpleado(diaKey, hora) {
  const horario = asegurarHorarioDraft();
  const h = parseInt(hora, 10);
  const actual = Array.isArray(horario[diaKey]) && horario[diaKey].includes(h);
  return setHoraCalendarioEmpleado(diaKey, h, !actual);
}

function toggleDiaCompletoCalendarioEmpleado(diaKey) {
  const horario = asegurarHorarioDraft();
  if (!Array.isArray(horario[diaKey])) return;
  const activarTodo = horario[diaKey].length < 24;
  horario[diaKey] = activarTodo ? Array.from({ length: 24 }, (_, i) => i) : [];
  renderCalendarioSemanalEmpleado();
}

function toggleColumnaHoraCalendarioEmpleado(hora) {
  const horario = asegurarHorarioDraft();
  const h = parseInt(hora, 10);
  if (!Number.isInteger(h) || h < 0 || h > 23) return;
  const todosActivos = DIAS_SEMANA_CALENDARIO.every(d => horario[d.key].includes(h));
  DIAS_SEMANA_CALENDARIO.forEach(d => {
    setHoraCalendarioEmpleado(d.key, h, !todosActivos);
  });
}

function limpiarCalendarioEmpleadoForm() {
  _horarioDraftModal = crearHorarioSemanalVacio();
  renderCalendarioSemanalEmpleado();
}

function iniciarArrastreCeldaCalendario(ev, diaKey, hora) {
  if (ev && ev.button !== undefined && ev.button !== 0) return;
  if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
  const nuevoEstado = toggleHoraCalendarioEmpleado(diaKey, hora);
  _calDragActivo = true;
  _calDragValor = nuevoEstado;
}

function continuarArrastreCeldaCalendario(diaKey, hora) {
  if (!_calDragActivo) return;
  setHoraCalendarioEmpleado(diaKey, hora, _calDragValor);
}

function renderCalendarioSemanalEmpleado() {
  const container = document.getElementById('ae-calendario-grid');
  if (!container) return;
  const horario = asegurarHorarioDraft();

  const headerHoras = Array.from({ length: 24 }, (_, h) => {
    const hStr = String(h).padStart(2, '0');
    return `<th class="p-0.5 text-center">
      <button type="button" onclick="toggleColumnaHoraCalendarioEmpleado(${h})"
        class="w-7 py-1 rounded bg-slate-900 hover:bg-slate-800 text-[10px] font-mono font-bold text-slate-300 border border-slate-800 transition"
        title="Alternar ${hStr}:00–${String(h + 1).padStart(2, '0')}:00 en los 7 días">${hStr}</button>
    </th>`;
  }).join('');

  const filasDias = DIAS_SEMANA_CALENDARIO.map(dia => {
    const horasDia = horario[dia.key] || [];
    const celdas = Array.from({ length: 24 }, (_, h) => {
      const activo = horasDia.includes(h);
      const hStr = String(h).padStart(2, '0');
      const hNextStr = String(h + 1).padStart(2, '0');
      const cls = activo
        ? 'w-7 h-7 rounded text-[10px] font-mono font-bold bg-purple-600 hover:bg-purple-500 text-white border border-purple-400 shadow-2xs transition cursor-pointer'
        : 'w-7 h-7 rounded text-[10px] font-mono font-medium bg-slate-950 hover:bg-slate-800 text-slate-500 border border-slate-800 transition cursor-pointer';
      return `<td class="p-0.5 text-center">
        <button type="button" id="ae-cal-cell-${dia.key}-${h}"
          aria-pressed="${activo ? 'true' : 'false'}"
          onmousedown="iniciarArrastreCeldaCalendario(event, '${dia.key}', ${h})"
          onmouseenter="continuarArrastreCeldaCalendario('${dia.key}', ${h})"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleHoraCalendarioEmpleado('${dia.key}', ${h});}"
          title="${dia.nombre} ${hStr}:00 – ${hNextStr}:00"
          class="${cls}">${hStr}</button>
      </td>`;
    }).join('');

    return `<tr>
      <td class="pr-2 py-0.5 whitespace-nowrap">
        <button type="button" onclick="toggleDiaCompletoCalendarioEmpleado('${dia.key}')"
          class="w-full text-left px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-200 flex items-center justify-between gap-2 transition"
          title="Clic para seleccionar/limpiar las 24 horas de ${dia.nombre}">
          <span>${dia.nombre}</span>
          <span class="font-mono text-[9px] text-purple-300">${horasDia.length}h</span>
        </button>
      </td>
      ${celdas}
    </tr>`;
  }).join('');

  container.innerHTML = `
    <table class="border-collapse w-max min-w-full">
      <thead>
        <tr>
          <th class="text-left pr-2 pb-1 text-[10px] font-bold uppercase text-slate-400">Día \\ Hora</th>
          ${headerHoras}
        </tr>
      </thead>
      <tbody>${filasDias}</tbody>
    </table>
  `;

  actualizarResumenCalendarioForm();
}

function renderDesgloseHorarioEmpleadoHTML(e) {
  const horario = e && e.horarioSemanal ? normalizarHorarioSemanal(e.horarioSemanal) : null;
  const totalHoras = horario ? contarHorasHorarioSemanal(horario) : 0;

  if (totalHoras > 0) {
    const badgesDias = DIAS_SEMANA_CALENDARIO
      .filter(d => horario[d.key].length > 0)
      .map(d => `<span class="inline-block bg-purple-950/90 text-purple-200 border border-purple-700/80 px-1.5 py-0.5 rounded text-[10px] font-mono"><strong>${d.label}:</strong> ${formatearRangosHorasDia(horario[d.key])}</span>`)
      .join(' ');
    return `
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-emerald-300 font-mono font-bold text-[11px]">${totalHoras}h/sem</span>
          <span class="text-slate-400 text-[11px]">${e.turno || formatearResumenHorarioSemanal(horario)}</span>
        </div>
        <div class="flex flex-wrap gap-1">${badgesDias}</div>
      </div>
    `;
  }

  return `
    <div class="flex flex-wrap items-center gap-2">
      <span class="bg-slate-900 text-slate-300 border border-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">${e.turno || 'Sin horario'}</span>
      <span class="text-[10px] text-amber-300 font-medium">(Sin asignar por horas)</span>
    </div>
  `;
}

function renderAdminEmpleados() {
  const tbody = document.getElementById('tbody-admin-empleados');
  if (!tbody) return;
  tbody.innerHTML = '';

  empleados.forEach(e => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-700/60 hover:bg-slate-800/40 text-xs text-slate-200';

    const esAdmin = e.cargo === 'Administración';

    tr.innerHTML = `
      <td class="py-2.5 px-3">
        <div class="flex items-center gap-2.5">
          <div class="w-7 h-7 rounded-full ${e.color || 'bg-slate-800'} border border-slate-600 flex items-center justify-center font-bold text-white text-[10px] select-none">
            ${e.nombre.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong class="font-bold text-white block">${e.nombre}</strong>
            <span class="text-[10px] text-slate-400 font-medium">${e.cargo}</span>
          </div>
        </div>
      </td>
      <td class="py-2.5 px-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          ${renderDesgloseHorarioEmpleadoHTML(e)}
          <button onclick="abrirModalHorarioEmpleado(${e.id})" class="px-2.5 py-1 rounded bg-purple-900/90 hover:bg-purple-800 text-purple-100 border border-purple-600 text-[11px] font-semibold transition shrink-0" title="Configurar días y horas de trabajo (Lunes a Domingo 24h)">
            Calendario (24h)
          </button>
        </div>
      </td>
      <td class="py-2.5 px-3 font-mono text-center">
        <button onclick="cambiarTarifaHoraEmpleadoAdmin(${e.id})" class="px-2 py-0.5 rounded bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/80 text-[11px] font-bold transition" title="Configurar pago por hora USD">
          $${Number(e.tarifaHora || 0).toFixed(2)}/h
        </button>
      </td>
      <td class="py-2.5 px-3 font-mono font-bold text-center text-slate-300">
        <span class="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-[11px]">${e.pin}</span>
      </td>
      <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
        <button onclick="cambiarPinEmpleadoAdmin(${e.id})" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold transition" title="Cambiar clave PIN">
          PIN
        </button>
        <button onclick="verResumenEmpleadoDirecto(${e.id})" class="px-2 py-1 rounded bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-800 text-[11px] font-semibold transition" title="Ver desempeño y auditoría">
          Ver Resumen
        </button>
        ${esAdmin ? '' : `
          <button onclick="eliminarEmpleadoAdmin(${e.id})" class="px-2 py-1 rounded bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 text-[11px] font-semibold transition" title="Eliminar de nómina">
            Eliminar
          </button>
        `}
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (typeof renderAdminUsuariosGoogle === 'function') {
    renderAdminUsuariosGoogle();
  }
}

function asignarHorarioEmpleado(empId, nuevoHorario) {
  const e = empleados.find(x => x.id === empId);
  if (!e) return;

  if (nuevoHorario && typeof nuevoHorario === 'object') {
    const norm = normalizarHorarioSemanal(nuevoHorario);
    e.horarioSemanal = norm;
    e.turno = formatearResumenHorarioSemanal(norm);
  } else {
    e.turno = String(nuevoHorario || '').trim() || 'Sin horas asignadas';
  }

  if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.id === e.id) {
    sesionActiva.empleado.turno = e.turno;
    sesionActiva.empleado.horarioSemanal = e.horarioSemanal || null;
    sesionActiva.turno = e.turno;
    guardarStorage('sesion_activa', sesionActiva);
    const hdrT = document.getElementById('hdr-turno');
    if (hdrT) hdrT.innerText = sesionActiva.turno;
  }

  guardarStorage('empleados', empleados, true);
  if (typeof renderAdminEmpleados === 'function') renderAdminEmpleados();
  if (typeof renderListaEmpleados === 'function') renderListaEmpleados();

  UIModal.aviso({
    titulo: 'Horario Actualizado',
    mensaje: `Se actualizó el horario por horas de ${e.nombre}: "${e.turno}".`,
    tipo: 'exito'
  });
}

function cambiarTarifaHoraEmpleadoAdmin(empId, nuevaTarifaDirecta = null) {
  const e = empleados.find(x => x.id === parseInt(empId, 10));
  if (!e) return;

  const raw = nuevaTarifaDirecta !== null
    ? String(nuevaTarifaDirecta)
    : prompt(`Ingrese el valor por hora ($ USD) para calcular el sueldo de ${e.nombre}:`, Number(e.tarifaHora || 0).toFixed(2));
  if (raw === null) return;

  const val = parseFloat(String(raw).replace(',', '.'));
  if (Number.isNaN(val) || val < 0) {
    UIModal.aviso({ titulo: 'Tarifa Inválida', mensaje: 'Ingrese un valor numérico válido mayor o igual a $0.00.', tipo: 'alerta' });
    return;
  }

  const tarifa = Math.round(val * 100) / 100;
  e.tarifaHora = tarifa;
  if (e.asistenciaDiaria && typeof e.asistenciaDiaria === 'object') {
    Object.values(e.asistenciaDiaria).forEach(reg => {
      if (!reg || typeof reg !== 'object') return;
      reg.tarifaHora = tarifa;
      const hrs = Number(reg.horasTrabajadas || 0);
      reg.sueldoCalculado = Math.round(hrs * tarifa * 100) / 100;
    });
  }

  if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.id === e.id) {
    sesionActiva.empleado.tarifaHora = tarifa;
    sesionActiva.empleado.asistenciaDiaria = e.asistenciaDiaria;
    guardarStorage('sesion_activa', sesionActiva);
  }

  guardarStorage('empleados', empleados, true);
  renderAdminEmpleados();
  if (typeof cargarDetalleResumenEmpleado === 'function' && empleadoResumenSeleccionadoId) {
    cargarDetalleResumenEmpleado(empleadoResumenSeleccionadoId);
  }
  if (typeof UIModal !== 'undefined' && nuevaTarifaDirecta === null) {
    UIModal.aviso({ titulo: 'Valor por Hora Actualizado', mensaje: `Se configuró $${tarifa.toFixed(2)}/hora para ${e.nombre}.`, tipo: 'exito' });
  }
}

function cambiarPinEmpleadoAdmin(empId) {
  const e = empleados.find(x => x.id === empId);
  if (!e) return;

  const nuevoPin = prompt(`Ingrese la nueva clave PIN de 4 dígitos para ${e.nombre}:`, e.pin);
  if (nuevoPin === null) return;

  const pinLimpio = nuevoPin.trim();
  if (!/^\d{4}$/.test(pinLimpio)) {
    UIModal.aviso({ titulo: 'PIN Inválido', mensaje: 'El PIN debe contener exactamente 4 dígitos numéricos.', tipo: 'alerta' });
    return;
  }
  if (empleados.some(x => x.id !== empId && String(x.pin) === pinLimpio)) {
    UIModal.aviso({ titulo: 'PIN en Uso', mensaje: 'Ese código PIN ya pertenece a otro empleado. Cada empleado debe tener un PIN único.', tipo: 'alerta' });
    return;
  }

  e.pin = pinLimpio;
  guardarStorage('empleados', empleados, true);
  renderAdminEmpleados();
  UIModal.aviso({ titulo: 'PIN Actualizado', mensaje: `Nueva clave asignada a ${e.nombre}.`, tipo: 'exito' });
}

function abrirModalNuevoEmpleado() {
  const modal = document.getElementById('modal-admin-empleado-form');
  if (!modal) return;
  _empIdEditandoHorario = null;
  _horarioDraftModal = crearHorarioSemanalVacio();

  const titulo = document.getElementById('ae-modal-titulo');
  if (titulo) titulo.innerText = 'Agregar Colaborador y Horario por Horas';
  const btn = document.getElementById('ae-btn-guardar');
  if (btn) btn.innerText = 'Guardar en Nómina';

  const inpNom = document.getElementById('ae-nombre');
  const inpCar = document.getElementById('ae-cargo');
  const inpPin = document.getElementById('ae-pin');
  const inpTar = document.getElementById('ae-tarifa-hora');
  if (inpNom) inpNom.value = '';
  if (inpCar) inpCar.value = 'Recepcionista';
  if (inpPin) inpPin.value = '';
  if (inpTar) inpTar.value = '0.00';

  renderCalendarioSemanalEmpleado();
  modal.classList.remove('hidden');
}

function abrirModalHorarioEmpleado(empId) {
  const e = empleados.find(x => x.id === empId);
  const modal = document.getElementById('modal-admin-empleado-form');
  if (!e || !modal) return;

  _empIdEditandoHorario = e.id;
  _horarioDraftModal = e.horarioSemanal
    ? normalizarHorarioSemanal(e.horarioSemanal)
    : crearHorarioSemanalVacio();

  const titulo = document.getElementById('ae-modal-titulo');
  if (titulo) titulo.innerText = `Editar Horario por Horas — ${e.nombre}`;
  const btn = document.getElementById('ae-btn-guardar');
  if (btn) btn.innerText = 'Guardar Cambios de Horario';

  const inpNom = document.getElementById('ae-nombre');
  const inpCar = document.getElementById('ae-cargo');
  const inpPin = document.getElementById('ae-pin');
  const inpTar = document.getElementById('ae-tarifa-hora');
  if (inpNom) inpNom.value = e.nombre || '';
  if (inpCar) inpCar.value = e.cargo || 'Recepcionista';
  if (inpPin) inpPin.value = e.pin || '';
  if (inpTar) inpTar.value = Number(e.tarifaHora || 0).toFixed(2);

  renderCalendarioSemanalEmpleado();
  modal.classList.remove('hidden');
}

function cerrarModalEmpleadoForm() {
  _calDragActivo = false;
  const modal = document.getElementById('modal-admin-empleado-form');
  if (modal) modal.classList.add('hidden');
}

function guardarNuevoEmpleado() {
  const nombre = (document.getElementById('ae-nombre')?.value || '').trim();
  const cargo = (document.getElementById('ae-cargo')?.value || '').trim() || 'Recepcionista';
  const pin = (document.getElementById('ae-pin')?.value || '').trim();
  const tarifaVal = parseFloat(document.getElementById('ae-tarifa-hora')?.value || '0');
  const tarifaHora = (!Number.isNaN(tarifaVal) && tarifaVal >= 0) ? Math.round(tarifaVal * 100) / 100 : 0;
  const horarioNormalizado = normalizarHorarioSemanal(_horarioDraftModal || crearHorarioSemanalVacio());
  const totalHoras = contarHorasHorarioSemanal(horarioNormalizado);

  if (!nombre) {
    UIModal.aviso({ titulo: 'Dato Requerido', mensaje: 'Ingrese el nombre completo del colaborador.', tipo: 'alerta' });
    return;
  }
  if (!/^\d{4}$/.test(pin)) {
    UIModal.aviso({ titulo: 'PIN Requerido', mensaje: 'El PIN debe ser de 4 dígitos numéricos.', tipo: 'alerta' });
    return;
  }
  if (empleados.some(e => e.pin === pin && e.id !== _empIdEditandoHorario)) {
    UIModal.aviso({ titulo: 'PIN en Uso', mensaje: 'Ese PIN ya está asignado a otro colaborador. Elija uno diferente.', tipo: 'alerta' });
    return;
  }
  if (totalHoras === 0) {
    UIModal.aviso({
      titulo: 'Horas de Horario Requeridas',
      mensaje: 'Haga clic en el calendario semanal (Lunes a Domingo · 24h) para seleccionar las horas en que trabajará el colaborador.',
      tipo: 'alerta'
    });
    return;
  }

  const resumenTurno = formatearResumenHorarioSemanal(horarioNormalizado);

  if (_empIdEditandoHorario !== null) {
    const empEdit = empleados.find(x => x.id === _empIdEditandoHorario);
    if (empEdit) {
      empEdit.nombre = nombre;
      empEdit.cargo = cargo;
      empEdit.pin = pin;
      empEdit.tarifaHora = tarifaHora;
      empEdit.horarioSemanal = horarioNormalizado;
      empEdit.turno = resumenTurno;

      if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.id === empEdit.id) {
        sesionActiva.empleado.nombre = nombre;
        sesionActiva.empleado.cargo = cargo;
        sesionActiva.empleado.pin = pin;
        sesionActiva.empleado.tarifaHora = tarifaHora;
        sesionActiva.empleado.horarioSemanal = horarioNormalizado;
        sesionActiva.empleado.turno = resumenTurno;
        sesionActiva.turno = resumenTurno;
        guardarStorage('sesion_activa', sesionActiva);
        const hdrE = document.getElementById('hdr-empleado');
        const hdrT = document.getElementById('hdr-turno');
        if (hdrE) hdrE.innerText = nombre;
        if (hdrT) hdrT.innerText = resumenTurno;
        if (typeof actualizarHeaderOperadorUI === 'function') actualizarHeaderOperadorUI();
      }

      guardarStorage('empleados', empleados, true);
      cerrarModalEmpleadoForm();
      renderAdminEmpleados();
      if (typeof renderListaEmpleados === 'function') renderListaEmpleados();

      UIModal.aviso({
        titulo: 'Horario Guardado',
        mensaje: `El horario de ${nombre} se guardó por horas (${resumenTurno}).`,
        tipo: 'exito'
      });
      return;
    }
  }

  const colores = ['bg-slate-800', 'bg-blue-800', 'bg-teal-800', 'bg-indigo-800', 'bg-sky-800', 'bg-slate-900'];
  const color = colores[empleados.length % colores.length];

  const nuevo = {
    id: Date.now(),
    nombre,
    cargo,
    turno: resumenTurno,
    horarioSemanal: horarioNormalizado,
    pin,
    tarifaHora,
    asistenciaDiaria: {},
    color
  };

  empleados.push(nuevo);
  guardarStorage('empleados', empleados, true);
  cerrarModalEmpleadoForm();
  renderAdminEmpleados();
  if (typeof renderListaEmpleados === 'function') renderListaEmpleados();

  UIModal.aviso({
    titulo: 'Empleado Agregado',
    mensaje: `${nombre} fue incorporado a la nómina con horario "${resumenTurno}".`,
    tipo: 'exito'
  });
}

function eliminarEmpleadoAdmin(empId) {
  const e = empleados.find(x => x.id === empId);
  if (!e) return;
  if (e.cargo === 'Administración') {
    UIModal.aviso({ titulo: 'Acción No Permitida', mensaje: 'No es posible eliminar el perfil de Administradora General.', tipo: 'alerta' });
    return;
  }

  UIModal.confirmar({
    titulo: 'Eliminar Colaborador de Nómina',
    subtitulo: 'Hotel Norte · Administración',
    mensaje: `¿Confirma que desea retirar a "${e.nombre}" del sistema? No podrá autenticarse para abrir nuevos turnos.`,
    textoConfirmar: 'Sí, Eliminar de Nómina',
    tipo: 'peligro',
    onConfirm: () => {
      empleados = empleados.filter(x => x.id !== empId);
      guardarStorage('empleados', empleados, true);
      renderAdminEmpleados();
      if (typeof renderListaEmpleados === 'function') renderListaEmpleados();
      UIModal.aviso({ titulo: 'Colaborador Retirado', mensaje: `${e.nombre} fue eliminado de la nómina.`, tipo: 'info' });
    }
  });
}
