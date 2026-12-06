/* ==========================================================================
   HOTEL NORTE — GASTOS HOTEL Y ANTICIPOS DE SUELDO (DESCUENTO EN CAJA HOTEL)
   Archivo: src/modules/shifts/expenses-service.js
   ========================================================================== */

let vistaGastosTabActual = 'turno';

function _escaparHTMLGasto(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function obtenerEfectivoEnCaja(caja = 'unica') {
  if (!sesionActiva) return 0;
  const fHosp = Number(sesionActiva.fondoInicialHospedaje ?? configCajas?.fondoFijoHospedaje ?? 200);
  const fBar = Number(sesionActiva.fondoInicialBar ?? configCajas?.fondoFijoBar ?? 50);
  if (caja === 'bar') {
    return Math.round((fBar + Number(sesionActiva.recaudadoEfectivoBar || 0)) * 100) / 100;
  }
  // Físicamente existe UNA sola caja ($250 fijo base + efectivo neto de Hotel y Bar)
  return Math.round((fHosp + fBar + Number(sesionActiva.recaudadoEfectivoHospedaje || 0) + Number(sesionActiva.recaudadoEfectivoBar || 0)) * 100) / 100;
}

function actualizarBadgeGastosHeader() {
  const badge = document.getElementById('badge-gastos-turno');
  if (!badge) return;
  const lista = Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : [];
  if (lista.length === 0) {
    badge.innerText = '';
    badge.classList.add('hidden');
    return;
  }
  const total = lista.reduce((sum, g) => sum + (Number(g.monto) || 0), 0);
  badge.innerText = `-${lista.length} ($${total.toFixed(0)})`;
  badge.classList.remove('hidden');
}

function seleccionarTipoEgreso(tipo) {
  const esAnticipo = tipo === 'anticipo';
  const inpTipo = document.getElementById('gas-tipo');
  if (inpTipo) inpTipo.value = esAnticipo ? 'anticipo' : 'gasto';

  const btnGasto = document.getElementById('gas-tab-tipo-gasto');
  const btnAnt = document.getElementById('gas-tab-tipo-anticipo');
  if (btnGasto) {
    btnGasto.className = !esAnticipo
      ? 'py-2 px-3 rounded-lg text-xs font-bold border border-amber-400 bg-amber-900/70 text-amber-100 transition cursor-pointer'
      : 'py-2 px-3 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition cursor-pointer';
  }
  if (btnAnt) {
    btnAnt.className = esAnticipo
      ? 'py-2 px-3 rounded-lg text-xs font-bold border border-purple-400 bg-purple-900/75 text-purple-100 transition cursor-pointer'
      : 'py-2 px-3 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition cursor-pointer';
  }

  // En "Anticipar Sueldo" solo pide Cantidad (se colapsa Detalle con transición fluida de altura)
  const conceptoWrap = document.getElementById('gas-concepto-wrap');
  const inpConcepto = document.getElementById('gas-concepto');
  if (conceptoWrap) {
    conceptoWrap.classList.remove('hidden');
    conceptoWrap.classList.toggle('is-collapsed', esAnticipo);
    if (typeof conceptoWrap.setAttribute === 'function') {
      conceptoWrap.setAttribute('aria-hidden', esAnticipo ? 'true' : 'false');
    }
  }
  if (inpConcepto) {
    inpConcepto.tabIndex = esAnticipo ? -1 : 0;
  }

  actualizarInfoSaldoCajaGastos();
}

function actualizarInfoSaldoCajaGastos() {
  const rawMonto = document.getElementById('gas-monto')?.value;
  const parsed = parseFloat(rawMonto);
  const monto = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
  const actual = obtenerEfectivoEnCaja('hospedaje');
  const post = Math.round((actual - monto) * 100) / 100;

  const elActual = document.getElementById('gas-efectivo-actual');
  const elPost = document.getElementById('gas-efectivo-post');
  const elErr = document.getElementById('gas-error-saldo');

  if (elActual) elActual.innerText = `$${actual.toFixed(2)}`;
  if (elPost) {
    elPost.innerText = (post < 0 ? '-$' : '$') + Math.abs(post).toFixed(2);
    elPost.className = post < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-emerald-400';
  }
  if (elErr) {
    if (monto > actual + 0.001) {
      elErr.innerText = `Fondos insuficientes: solo dispone de $${actual.toFixed(2)} en Caja Hotel.`;
      elErr.classList.remove('hidden');
    } else {
      elErr.innerText = '';
      elErr.classList.add('hidden');
    }
  }
}

function abrirModalGastos() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Turno no Iniciado',
      mensaje: 'Debe iniciar turno con su PIN antes de registrar gastos o anticipos.',
      tipo: 'alerta'
    });
    return;
  }

  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  const dialog = document.getElementById('gas-modal-dialog');
  const colForm = document.getElementById('gas-col-form');
  const panelHist = document.getElementById('gas-panel-historial-admin');

  if (panelHist) {
    panelHist.classList.toggle('hidden', !esAdmin);
    if (panelHist.style) panelHist.style.display = esAdmin ? '' : 'none';
  }
  if (dialog) {
    dialog.classList.toggle('max-w-4xl', esAdmin);
    dialog.classList.toggle('max-w-md', !esAdmin);
  }
  if (colForm) {
    colForm.classList.toggle('lg:col-span-5', esAdmin);
    colForm.classList.toggle('lg:col-span-12', !esAdmin);
  }

  vistaGastosTabActual = 'turno';
  seleccionarTipoEgreso('gasto');
  const inpConcepto = document.getElementById('gas-concepto');
  const inpMonto = document.getElementById('gas-monto');
  if (inpConcepto) inpConcepto.value = '';
  if (inpMonto) inpMonto.value = '';

  if (esAdmin) {
    cambiarTabVistaGastos('turno');
  }
  actualizarInfoSaldoCajaGastos();

  document.getElementById('modal-gastos')?.classList.remove('hidden');
  document.getElementById('modal-gastos')?.classList.add('flex');
  setTimeout(() => inpMonto?.focus(), 100);
}

function cerrarModalGastos() {
  const modal = document.getElementById('modal-gastos');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function cambiarTabVistaGastos(tab) {
  vistaGastosTabActual = tab === 'historial' ? 'historial' : 'turno';
  const btnT = document.getElementById('gas-vista-turno');
  const btnH = document.getElementById('gas-vista-historial');
  if (btnT) {
    btnT.className = vistaGastosTabActual === 'turno'
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-blue-800 text-white border border-blue-500 transition cursor-pointer'
      : 'px-3 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition cursor-pointer';
  }
  if (btnH) {
    btnH.className = vistaGastosTabActual === 'historial'
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-blue-800 text-white border border-blue-500 transition cursor-pointer'
      : 'px-3 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition cursor-pointer';
  }
  renderListaGastosModal();
}

function _recolectarGastosDesdeRegistrosDiarios(soloFecha = null) {
  const out = [];
  if (typeof registrosDiarios === 'undefined' || !registrosDiarios || typeof registrosDiarios !== 'object') return out;
  const fechas = soloFecha ? [soloFecha] : Object.keys(registrosDiarios);
  fechas.forEach(fKey => {
    const regs = Array.isArray(registrosDiarios[fKey]) ? registrosDiarios[fKey] : [];
    regs.forEach(reg => {
      if (!reg || (reg.tipo !== 'GASTO' && reg.tipo !== 'ANTICIPO')) return;
      if (reg.detalleGasto && typeof reg.detalleGasto === 'object') {
        out.push({ ...reg.detalleGasto, fecha: reg.detalleGasto.fecha || fKey, enTurnoActivo: false });
      } else {
        out.push({
          id: reg.id || `${fKey}-${reg.hora || ''}-${reg.monto || 0}`,
          tipo: reg.tipo === 'ANTICIPO' ? 'anticipo' : 'hospedaje',
          concepto: reg.concepto || reg.detalle || reg.descripcion || 'Gasto registrado',
          monto: Number(reg.monto || 0),
          fecha: fKey,
          hora: reg.hora || '',
          timestamp: reg.timestamp || null,
          operador: reg.operador || reg.registradoPor || 'Sistema',
          enTurnoActivo: false
        });
      }
    });
  });
  return out;
}

function obtenerHistorialGastosHistoricos() {
  const items = [];
  const vistos = new Set();
  const agregar = (g) => {
    if (!g) return;
    const key = g.id || `${g.fecha || ''}|${g.hora || ''}|${g.concepto || ''}|${Number(g.monto || 0).toFixed(2)}`;
    if (vistos.has(key)) return;
    vistos.add(key);
    items.push(g);
  };

  (Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : []).forEach(g => {
    agregar({ ...g, enTurnoActivo: true });
  });

  _recolectarGastosDesdeRegistrosDiarios(null).forEach(agregar);

  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      (Array.isArray(t.registros) ? t.registros : []).forEach(reg => {
        if ((reg.tipo === 'GASTO' || reg.tipo === 'ANTICIPO') && reg.detalleGasto) {
          agregar({ ...reg.detalleGasto, enTurnoActivo: false, fechaTurnoCerrado: t.fecha });
        }
      });
    });
  }

  return items;
}

function renderListaGastosModal() {
  const cont = document.getElementById('lista-gastos-modal');
  const elResHosp = document.getElementById('gas-res-hospedaje');
  const elResAnt = document.getElementById('gas-res-anticipos');
  const elConteo = document.getElementById('gas-conteo-lista');

  const fechaRef = typeof fechaSeleccionada !== 'undefined' ? fechaSeleccionada : (typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '');
  const nombreOpActual = String(sesionActiva?.empleado?.nombre || '').trim().toLowerCase();
  const coincideOperadorGasto = (g) => {
    if (!nombreOpActual) return true;
    const opG = String(g?.operador || g?.registradoPor || '').trim().toLowerCase();
    return opG === nombreOpActual;
  };
  const gastosTurno = Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : [];
  const vistosDia = new Set();
  const gastosDia = [];
  gastosTurno.forEach(g => {
    if (!coincideOperadorGasto(g)) return;
    const key = g.id || `${g.fecha || ''}|${g.hora || ''}|${g.concepto || ''}|${Number(g.monto || 0).toFixed(2)}`;
    if (!vistosDia.has(key)) {
      vistosDia.add(key);
      gastosDia.push({ ...g, enTurnoActivo: true });
    }
  });
  _recolectarGastosDesdeRegistrosDiarios(fechaRef).forEach(g => {
    if (!coincideOperadorGasto(g)) return;
    const key = g.id || `${g.fecha || ''}|${g.hora || ''}|${g.concepto || ''}|${Number(g.monto || 0).toFixed(2)}`;
    if (!vistosDia.has(key)) {
      vistosDia.add(key);
      gastosDia.push(g);
    }
  });

  const lista = vistaGastosTabActual === 'historial'
    ? obtenerHistorialGastosHistoricos().filter(coincideOperadorGasto)
    : gastosDia;

  const sumHosp = gastosDia.filter(g => g.tipo !== 'anticipo').reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const sumAnt = gastosDia.filter(g => g.tipo === 'anticipo').reduce((s, g) => s + (Number(g.monto) || 0), 0);

  if (elResHosp) elResHosp.innerText = `$${sumHosp.toFixed(2)}`;
  if (elResAnt) elResAnt.innerText = `$${sumAnt.toFixed(2)}`;

  if (elConteo) elConteo.innerText = `${lista.length} registro(s)`;

  if (lista.length === 0) {
    cont.innerHTML = '<div class="text-center text-slate-400 text-xs py-8 italic">No hay gastos ni anticipos registrados.</div>';
    return;
  }

  cont.innerHTML = lista.slice().reverse().map(g => {
    const esAnt = g.tipo === 'anticipo';
    const badgeTipo = esAnt
      ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-purple-950 text-purple-200 border border-purple-600">Anticipo</span>'
      : '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-950 text-amber-200 border border-amber-600">Gastos Hotel</span>';

    const empTag = esAnt && g.empleadoNombre
      ? `<span class="text-[10px] font-semibold text-purple-300"> · ${_escaparHTMLGasto(g.empleadoNombre)}</span>`
      : '';

    const btnRevertir = g.enTurnoActivo
      ? `<button type="button" onclick="eliminarGastoTurno('${_escaparHTMLGasto(g.id)}')" class="text-[10px] font-bold text-rose-400 hover:text-rose-200 underline ml-2 cursor-pointer">Anular</button>`
      : '<span class="text-[9px] text-slate-500 ml-2">Turno cerrado</span>';

    const horaGastoTxt = g.hora
      ? String(g.hora).slice(0, 5)
      : (g.timestamp && typeof formatHora === 'function' ? formatHora(new Date(g.timestamp)) : '');
    const horaBadge = horaGastoTxt
      ? `<span class="text-amber-300 font-mono font-bold mr-1.5">${_escaparHTMLGasto(horaGastoTxt)}</span>`
      : '';

    return `
      <div class="bg-slate-800/75 border border-slate-700 rounded-lg p-2.5 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
            ${badgeTipo}
            ${empTag}
          </div>
          <div class="text-xs font-bold text-white break-words">${horaBadge}${_escaparHTMLGasto(g.concepto)}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">
            ${_escaparHTMLGasto(g.fecha || '')} · ${_escaparHTMLGasto(g.operador || 'Sistema')}
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-sm font-mono font-extrabold text-rose-400">-$${Number(g.monto || 0).toFixed(2)}</div>
          <div class="text-[10px] text-slate-400">Caja Hotel${btnRevertir}</div>
        </div>
      </div>
    `;
  }).join('');
}

function resolverEmpleadoEnSesion() {
  if (!sesionActiva || !sesionActiva.empleado) return null;
  const listaEmp = typeof empleados !== 'undefined' && Array.isArray(empleados) ? empleados : [];
  const porId = listaEmp.find(e => e && String(e.id) === String(sesionActiva.empleado.id));
  if (porId) return porId;
  const porNom = listaEmp.find(e => e && String(e.nombre || '').toLowerCase() === String(sesionActiva.empleado.nombre || '').toLowerCase());
  return porNom || sesionActiva.empleado;
}

/**
 * Registra un egreso (Gastos Hotel o Anticipar Sueldo) descontando siempre de Caja Hotel
 * con validaciones estrictas de monto, detalle, fondos disponibles e integridad de caja.
 */
function registrarGastoTurno() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Sin Operador Activo',
      mensaje: 'Debe iniciar turno con su PIN antes de registrar un egreso.',
      tipo: 'alerta'
    });
    return null;
  }

  const tipo = document.getElementById('gas-tipo')?.value === 'anticipo' ? 'anticipo' : 'gasto';
  const caja = 'hospedaje'; // Siempre Caja Hotel
  const conceptoRaw = (document.getElementById('gas-concepto')?.value || '').replace(/[<>]/g, '').trim();
  const montoRaw = document.getElementById('gas-monto')?.value;

  // 1. Validación estricta de cantidad numérica (> 0, finita, sin NaN)
  const valMonto = ValidadorHotelNorte.sanitizarMonto(montoRaw, 0.01, 50000);
  if (!valMonto.valido) {
    UIModal.aviso({
      titulo: 'Cantidad Inválida',
      mensaje: `Ingrese una cantidad válida mayor a $0.00: ${valMonto.error}`,
      tipo: 'alerta'
    });
    return null;
  }

  const monto = Math.round(Number(valMonto.valor) * 100) / 100;
  if (!Number.isFinite(monto) || monto <= 0) {
    UIModal.aviso({
      titulo: 'Cantidad Inválida',
      mensaje: 'La cantidad ingresada debe ser un número positivo válido.',
      tipo: 'alerta'
    });
    return null;
  }

  // 2. Validación de detalle para Gastos Hotel y beneficiario automático para Anticipar Sueldo
  let empBeneficiario = null;
  if (tipo === 'anticipo') {
    empBeneficiario = resolverEmpleadoEnSesion();
    if (!empBeneficiario) {
      UIModal.aviso({
        titulo: 'Usuario No Identificado',
        mensaje: 'No se pudo identificar al usuario activo para registrar el anticipo.',
        tipo: 'alerta'
      });
      return null;
    }
  } else {
    const valDet = ValidadorHotelNorte.sanitizarTexto(conceptoRaw, 3, 140);
    if (!valDet.valido) {
      UIModal.aviso({
        titulo: 'Detalle Requerido',
        mensaje: 'Ingrese un detalle claro del gasto del hotel (mínimo 3 caracteres).',
        tipo: 'alerta'
      });
      return null;
    }
  }

  // 3. Validación de fondos suficientes en Caja Hotel (no puede exceder efectivo físico disponible)
  const efectivoAntes = obtenerEfectivoEnCaja('hospedaje');
  if (monto > efectivoAntes + 0.001) {
    UIModal.aviso({
      titulo: 'Fondos Insuficientes en Caja Hotel',
      mensaje: `No puede registrar un egreso de $${monto.toFixed(2)} porque solo dispone de $${efectivoAntes.toFixed(2)} en efectivo en Caja Hotel.`,
      tipo: 'alerta'
    });
    return null;
  }

  const conceptoFinal = tipo === 'anticipo'
    ? `Anticipo de sueldo (${empBeneficiario.nombre})`
    : conceptoRaw;
  const categoria = tipo === 'anticipo' ? 'Anticipar Sueldo' : 'Gastos Hotel';
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const fechaReg = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO() : FECHA_HOY;

  if (!Array.isArray(sesionActiva.gastosTurno)) sesionActiva.gastosTurno = [];

  const item = {
    id: (tipo === 'anticipo' ? 'ANT-' : 'GAS-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    tipo,
    caja,
    categoria,
    concepto: conceptoFinal,
    comprobante: '',
    monto,
    fecha: fechaReg,
    hora: horaActual,
    empleadoId: empBeneficiario ? empBeneficiario.id : null,
    empleadoNombre: empBeneficiario ? empBeneficiario.nombre : null,
    operador: sesionActiva.empleado.nombre || 'Recepción'
  };

  // 4. Descontar exactamente de Caja Hotel y verificar invariante contable
  if (typeof registrarEgresoHospedaje === 'function') {
    registrarEgresoHospedaje(monto);
  }
  const efectivoDespues = obtenerEfectivoEnCaja('hospedaje');
  const esperado = Math.round((efectivoAntes - monto) * 100) / 100;
  if (Math.abs(efectivoDespues - esperado) > 0.01) {
    const fHosp = Number(sesionActiva.fondoInicialHospedaje ?? configCajas?.fondoFijoHospedaje ?? 200);
    const fBar = Number(sesionActiva.fondoInicialBar ?? configCajas?.fondoFijoBar ?? 50);
    const recBarAct = Number(sesionActiva.recaudadoEfectivoBar || 0);
    sesionActiva.recaudadoEfectivoHospedaje = Math.round((esperado - fHosp - fBar - recBarAct) * 100) / 100;
  }

  sesionActiva.gastosTurno.push(item);

  if (tipo === 'anticipo') {
    sesionActiva.totalAnticipos = Math.round(((sesionActiva.totalAnticipos || 0) + monto) * 100) / 100;
    if (!Array.isArray(empBeneficiario.anticipos)) empBeneficiario.anticipos = [];
    empBeneficiario.anticipos.push({
      id: item.id,
      fecha: item.fecha,
      hora: item.hora,
      monto: item.monto,
      motivo: item.concepto,
      caja: 'hospedaje',
      autorizadoPor: item.operador,
      turnoId: sesionActiva.id || null
    });
    guardarStorage('empleados', empleados, true);
  } else {
    sesionActiva.totalGastosHospedaje = Math.round(((sesionActiva.totalGastosHospedaje || 0) + monto) * 100) / 100;
  }

  const descBitacora = tipo === 'anticipo'
    ? `Anticipo Sueldo (${empBeneficiario.nombre}): -$${monto.toFixed(2)} de Caja Hotel`
    : `Gasto Hotel: ${conceptoFinal} · -$${monto.toFixed(2)} de Caja Hotel`;

  registrarAccion(
    tipo === 'anticipo' ? 'ANTICIPO' : 'GASTO',
    descBitacora,
    null,
    { detalleGasto: item }
  );

  // Persistencia inmediata en localStorage + Cloud Firestore
  guardarStorage('sesion_activa', sesionActiva, true);

  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  actualizarBadgeGastosHeader();
  renderListaGastosModal();

  const inpConcepto = document.getElementById('gas-concepto');
  const inpMonto = document.getElementById('gas-monto');
  if (inpConcepto) inpConcepto.value = '';
  if (inpMonto) inpMonto.value = '';
  actualizarInfoSaldoCajaGastos();

  if (typeof renderAdminResumenEmpleados === 'function') {
    renderAdminResumenEmpleados();
  }
  if (typeof renderAdminResumenDiario === 'function' && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    renderAdminResumenDiario();
  }

  UIModal.aviso({
    titulo: tipo === 'anticipo' ? 'Anticipo Registrado' : 'Gasto Registrado',
    subtitulo: `Caja Hotel · -$${monto.toFixed(2)} (Queda: $${obtenerEfectivoEnCaja('hospedaje').toFixed(2)})`,
    mensaje: descBitacora,
    tipo: 'exito'
  });

  return item;
}

function eliminarGastoTurno(gastoId) {
  if (!sesionActiva || !Array.isArray(sesionActiva.gastosTurno)) return false;
  const idx = sesionActiva.gastosTurno.findIndex(g => g.id === gastoId);
  if (idx === -1) return false;

  const item = sesionActiva.gastosTurno[idx];

  if (item.caja === 'bar') {
    if (typeof revertirEgresoBar === 'function') revertirEgresoBar(item.monto);
  } else {
    if (typeof revertirEgresoHospedaje === 'function') revertirEgresoHospedaje(item.monto);
  }

  if (item.tipo === 'anticipo') {
    sesionActiva.totalAnticipos = Math.max(0, Math.round(((sesionActiva.totalAnticipos || 0) - item.monto) * 100) / 100);
    if (item.empleadoId && typeof empleados !== 'undefined' && Array.isArray(empleados)) {
      const emp = empleados.find(e => String(e.id) === String(item.empleadoId));
      if (emp && Array.isArray(emp.anticipos)) {
        emp.anticipos = emp.anticipos.filter(a => a.id !== item.id);
        guardarStorage('empleados', empleados, true);
      }
    }
  } else if (item.caja === 'bar') {
    sesionActiva.totalGastosBar = Math.max(0, Math.round(((sesionActiva.totalGastosBar || 0) - item.monto) * 100) / 100);
  } else {
    sesionActiva.totalGastosHospedaje = Math.max(0, Math.round(((sesionActiva.totalGastosHospedaje || 0) - item.monto) * 100) / 100);
  }

  sesionActiva.gastosTurno.splice(idx, 1);

  registrarAccion(
    'REVERSIÓN GASTO',
    `Anulado ${item.tipo === 'anticipo' ? 'anticipo' : 'gasto'}: ${item.concepto} · +$${Number(item.monto || 0).toFixed(2)} devueltos a Caja Hotel`,
    null
  );

  guardarStorage('sesion_activa', sesionActiva, true);

  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  actualizarBadgeGastosHeader();
  renderListaGastosModal();
  actualizarInfoSaldoCajaGastos();

  if (typeof renderAdminResumenEmpleados === 'function') {
    renderAdminResumenEmpleados();
  }
  if (typeof renderAdminResumenDiario === 'function' && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    renderAdminResumenDiario();
  }

  return true;
}
