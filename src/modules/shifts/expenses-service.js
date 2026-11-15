/* ==========================================================================
   HOTEL NORTE — GASTOS OPERATIVOS Y ANTICIPOS DE SUELDO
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

function obtenerEfectivoEnCaja(caja) {
  if (!sesionActiva) return 0;
  if (caja === 'bar') {
    const fBar = Number(sesionActiva.fondoInicialBar ?? configCajas?.fondoFijoBar ?? 50);
    return Math.round((fBar + Number(sesionActiva.recaudadoEfectivoBar || 0)) * 100) / 100;
  }
  const fHosp = Number(sesionActiva.fondoInicialHospedaje ?? configCajas?.fondoFijoHospedaje ?? 200);
  return Math.round((fHosp + Number(sesionActiva.recaudadoEfectivoHospedaje || 0)) * 100) / 100;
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

function poblarSelectEmpleadosAnticipo() {
  const sel = document.getElementById('gas-empleado-id');
  if (!sel) return;
  const activos = (typeof empleados !== 'undefined' && Array.isArray(empleados))
    ? empleados.filter(e => e && e.activo !== false)
    : [];

  if (activos.length === 0) {
    sel.innerHTML = '<option value="">-- Sin empleados registrados --</option>';
    return;
  }

  sel.innerHTML = activos
    .map(e => `<option value="${_escaparHTMLGasto(e.id)}">${_escaparHTMLGasto(e.nombre)} (${_escaparHTMLGasto(e.rol || 'Personal')})</option>`)
    .join('');

  if (sesionActiva?.empleado?.id && activos.some(e => e.id === sesionActiva.empleado.id)) {
    sel.value = sesionActiva.empleado.id;
  }
}

function seleccionarTipoEgreso(tipo) {
  const esAnticipo = tipo === 'anticipo';
  const inpTipo = document.getElementById('gas-tipo');
  if (inpTipo) inpTipo.value = esAnticipo ? 'anticipo' : 'gasto';

  const btnGasto = document.getElementById('gas-tab-tipo-gasto');
  const btnAnt = document.getElementById('gas-tab-tipo-anticipo');
  if (btnGasto) {
    btnGasto.className = !esAnticipo
      ? 'py-2 px-3 rounded-lg text-xs font-bold border border-amber-500 bg-amber-50 text-amber-900 transition'
      : 'py-2 px-3 rounded-lg text-xs font-bold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition';
  }
  if (btnAnt) {
    btnAnt.className = esAnticipo
      ? 'py-2 px-3 rounded-lg text-xs font-bold border border-purple-500 bg-purple-50 text-purple-900 transition'
      : 'py-2 px-3 rounded-lg text-xs font-bold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition';
  }

  const empWrap = document.getElementById('gas-empleado-wrap');
  const catWrap = document.getElementById('gas-categoria-wrap');
  if (empWrap) empWrap.classList.toggle('hidden', !esAnticipo);
  if (catWrap) catWrap.classList.toggle('hidden', esAnticipo);

  if (esAnticipo) {
    poblarSelectEmpleadosAnticipo();
  }
  actualizarInfoSaldoCajaGastos();
}

function aplicarPlantillaGasto(plantilla) {
  const selCaja = document.getElementById('gas-caja');
  const selCat = document.getElementById('gas-categoria');
  const inpConcepto = document.getElementById('gas-concepto');
  const inpMonto = document.getElementById('gas-monto');

  if (plantilla === 'desinfectante') {
    seleccionarTipoEgreso('gasto');
    if (selCaja) selCaja.value = 'hospedaje';
    if (selCat) selCat.value = 'Limpieza e Insumos';
    if (inpConcepto) inpConcepto.value = 'Compra de desinfectante / insumos de limpieza';
  } else if (plantilla === 'cocacola') {
    seleccionarTipoEgreso('gasto');
    if (selCaja) selCaja.value = 'bar';
    if (selCat) selCat.value = 'Proveedores Bar';
    if (inpConcepto) inpConcepto.value = 'Pago factura Coca-Cola / bebidas bar';
  } else if (plantilla === 'insumos') {
    seleccionarTipoEgreso('gasto');
    if (selCaja) selCaja.value = 'hospedaje';
    if (selCat) selCat.value = 'Suministros / Varios';
    if (inpConcepto) inpConcepto.value = 'Compra de insumos varios';
  } else if (plantilla === 'anticipo') {
    seleccionarTipoEgreso('anticipo');
    if (selCaja) selCaja.value = 'hospedaje';
    if (inpConcepto) inpConcepto.value = 'Anticipo de sueldo';
  }

  actualizarInfoSaldoCajaGastos();
  setTimeout(() => inpMonto?.focus(), 60);
}

function actualizarInfoSaldoCajaGastos() {
  const caja = document.getElementById('gas-caja')?.value || 'hospedaje';
  const monto = Math.max(0, parseFloat(document.getElementById('gas-monto')?.value) || 0);
  const actual = obtenerEfectivoEnCaja(caja);
  const post = Math.round((actual - monto) * 100) / 100;

  const elActual = document.getElementById('gas-efectivo-actual');
  const elPost = document.getElementById('gas-efectivo-post');
  if (elActual) elActual.innerText = `$${actual.toFixed(2)}`;
  if (elPost) {
    elPost.innerText = (post < 0 ? '-$' : '$') + Math.abs(post).toFixed(2);
    elPost.className = post < 0 ? 'font-bold text-rose-700' : 'font-bold text-emerald-700';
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

  vistaGastosTabActual = 'turno';
  seleccionarTipoEgreso('gasto');
  const selCaja = document.getElementById('gas-caja');
  const selCat = document.getElementById('gas-categoria');
  const inpConcepto = document.getElementById('gas-concepto');
  const inpMonto = document.getElementById('gas-monto');
  const inpComp = document.getElementById('gas-comprobante');
  if (selCaja) selCaja.value = 'hospedaje';
  if (selCat) selCat.value = 'Limpieza e Insumos';
  if (inpConcepto) inpConcepto.value = '';
  if (inpMonto) inpMonto.value = '';
  if (inpComp) inpComp.value = '';

  const badge = document.getElementById('gas-turno-badge');
  if (badge) badge.innerText = `${sesionActiva.empleado.nombre} · ${sesionActiva.turno || 'Turno'}`;

  cambiarTabVistaGastos('turno');
  actualizarInfoSaldoCajaGastos();

  document.getElementById('modal-gastos')?.classList.remove('hidden');
  document.getElementById('modal-gastos')?.classList.add('flex');
  setTimeout(() => inpConcepto?.focus(), 100);
}

function cerrarModalGastos() {
  const modal = document.getElementById('modal-gastos');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function cambiarTabVistaGastos(tab) {
  vistaGastosTabActual = tab === 'historial' ? 'historial' : 'turno';
  const btnT = document.getElementById('gas-vista-turno');
  const btnH = document.getElementById('gas-vista-historial');
  if (btnT) {
    btnT.className = vistaGastosTabActual === 'turno'
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-slate-900 text-white transition'
      : 'px-3 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition';
  }
  if (btnH) {
    btnH.className = vistaGastosTabActual === 'historial'
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-slate-900 text-white transition'
      : 'px-3 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition';
  }
  renderListaGastosModal();
}

function obtenerHistorialGastosHistoricos() {
  const items = [];
  const activosIds = new Set((sesionActiva?.gastosTurno || []).map(g => g.id));

  (Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : []).forEach(g => {
    items.push({ ...g, enTurnoActivo: true });
  });

  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      (Array.isArray(t.registros) ? t.registros : []).forEach(reg => {
        if ((reg.tipo === 'GASTO' || reg.tipo === 'ANTICIPO') && reg.detalleGasto) {
          const d = reg.detalleGasto;
          if (!activosIds.has(d.id)) {
            items.push({ ...d, enTurnoActivo: false, fechaTurnoCerrado: t.fecha });
          }
        }
      });
    });
  }

  return items;
}

function renderListaGastosModal() {
  const cont = document.getElementById('lista-gastos-modal');
  const elResHosp = document.getElementById('gas-res-hospedaje');
  const elResBar = document.getElementById('gas-res-bar');
  const elResAnt = document.getElementById('gas-res-anticipos');
  const elConteo = document.getElementById('gas-conteo-lista');

  const gastosTurno = Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : [];
  const sumHosp = gastosTurno.filter(g => g.tipo !== 'anticipo' && g.caja !== 'bar').reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const sumBar = gastosTurno.filter(g => g.tipo !== 'anticipo' && g.caja === 'bar').reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const sumAnt = gastosTurno.filter(g => g.tipo === 'anticipo').reduce((s, g) => s + (Number(g.monto) || 0), 0);

  if (elResHosp) elResHosp.innerText = `$${sumHosp.toFixed(2)}`;
  if (elResBar) elResBar.innerText = `$${sumBar.toFixed(2)}`;
  if (elResAnt) elResAnt.innerText = `$${sumAnt.toFixed(2)}`;

  if (!cont) return;

  const lista = vistaGastosTabActual === 'historial'
    ? obtenerHistorialGastosHistoricos()
    : gastosTurno.map(g => ({ ...g, enTurnoActivo: true }));

  if (elConteo) elConteo.innerText = `${lista.length} registro(s)`;

  if (lista.length === 0) {
    cont.innerHTML = '<div class="text-center text-slate-400 text-xs py-8 italic">No hay gastos ni anticipos registrados en esta vista.</div>';
    return;
  }

  cont.innerHTML = lista.slice().reverse().map(g => {
    const esAnt = g.tipo === 'anticipo';
    const esBar = g.caja === 'bar';
    const badgeTipo = esAnt
      ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-purple-100 text-purple-800 border border-purple-200">Anticipo</span>'
      : (esBar
        ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-sky-100 text-sky-800 border border-sky-200">Caja Bar</span>'
        : '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">Caja Hosp</span>');

    const empTag = esAnt && g.empleadoNombre
      ? `<span class="text-[10px] font-semibold text-purple-800"> · Para: ${_escaparHTMLGasto(g.empleadoNombre)}</span>`
      : '';
    const compTag = g.comprobante
      ? `<span class="text-[10px] text-slate-500"> · Doc: ${_escaparHTMLGasto(g.comprobante)}</span>`
      : '';

    const btnRevertir = g.enTurnoActivo
      ? `<button type="button" onclick="eliminarGastoTurno('${_escaparHTMLGasto(g.id)}')" class="text-[10px] font-bold text-rose-700 hover:text-rose-900 underline ml-2">Anular</button>`
      : '<span class="text-[9px] text-slate-400 ml-2">Turno cerrado</span>';

    return `
      <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
            ${badgeTipo}
            <span class="text-[10px] font-semibold text-slate-600">${_escaparHTMLGasto(g.categoria || 'Gasto')}</span>
            ${empTag}
          </div>
          <div class="text-xs font-bold text-slate-800 break-words">${_escaparHTMLGasto(g.concepto)}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">
            ${_escaparHTMLGasto(g.fecha || '')} · ${_escaparHTMLGasto(g.hora || '')} · Op: ${_escaparHTMLGasto(g.operador || 'Sistema')}${compTag}
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-sm font-extrabold text-rose-700">-$${Number(g.monto || 0).toFixed(2)}</div>
          <div class="text-[10px] text-slate-500">${esBar ? 'C. Bar' : 'C. Hosp'}${btnRevertir}</div>
        </div>
      </div>
    `;
  }).join('');
}

function registrarGastoTurno() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Sin Operador Activo',
      mensaje: 'Debe iniciar turno con su PIN antes de registrar un egreso.',
      tipo: 'alerta'
    });
    return;
  }

  const tipo = document.getElementById('gas-tipo')?.value === 'anticipo' ? 'anticipo' : 'gasto';
  const caja = document.getElementById('gas-caja')?.value === 'bar' ? 'bar' : 'hospedaje';
  const categoria = tipo === 'anticipo'
    ? 'Anticipo de Sueldo'
    : (document.getElementById('gas-categoria')?.value || 'Otros');
  const conceptoRaw = (document.getElementById('gas-concepto')?.value || '').replace(/[<>]/g, '').trim();
  const comprobanteRaw = (document.getElementById('gas-comprobante')?.value || '').replace(/[<>]/g, '').trim();
  const montoRaw = document.getElementById('gas-monto')?.value;

  const valMonto = ValidadorHotelNorte.sanitizarMonto(montoRaw, 0.01, 50000);
  if (!valMonto.valido) {
    UIModal.aviso({
      titulo: 'Monto Inválido',
      mensaje: `Ingrese un monto mayor a $0.00: ${valMonto.error}`,
      tipo: 'alerta'
    });
    return;
  }

  let empBeneficiario = null;
  if (tipo === 'anticipo') {
    const empId = document.getElementById('gas-empleado-id')?.value || '';
    empBeneficiario = (typeof empleados !== 'undefined' && Array.isArray(empleados))
      ? empleados.find(e => e.id === empId)
      : null;
    if (!empBeneficiario) {
      UIModal.aviso({
        titulo: 'Empleado Requerido',
        mensaje: 'Seleccione el empleado que recibe el anticipo de sueldo.',
        tipo: 'alerta'
      });
      return;
    }
  } else if (!conceptoRaw) {
    UIModal.aviso({
      titulo: 'Concepto Requerido',
      mensaje: 'Ingrese el concepto o descripción del gasto operativo.',
      tipo: 'alerta'
    });
    return;
  }

  const monto = valMonto.valor;
  const conceptoFinal = conceptoRaw || `Anticipo de sueldo (${empBeneficiario.nombre})`;
  const horaActual = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const fechaReg = typeof fechaSeleccionada === 'string' && fechaSeleccionada ? fechaSeleccionada : FECHA_HOY;

  if (!Array.isArray(sesionActiva.gastosTurno)) sesionActiva.gastosTurno = [];

  const item = {
    id: (tipo === 'anticipo' ? 'ANT-' : 'GAS-') + Date.now().toString(36),
    tipo,
    caja,
    categoria,
    concepto: conceptoFinal,
    comprobante: comprobanteRaw,
    monto,
    fecha: fechaReg,
    hora: horaActual,
    empleadoId: empBeneficiario ? empBeneficiario.id : null,
    empleadoNombre: empBeneficiario ? empBeneficiario.nombre : null,
    operador: sesionActiva.empleado.nombre || 'Recepción'
  };

  if (caja === 'bar') {
    if (typeof registrarEgresoBar === 'function') registrarEgresoBar(monto);
  } else {
    if (typeof registrarEgresoHospedaje === 'function') registrarEgresoHospedaje(monto);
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
      caja: item.caja,
      comprobante: item.comprobante,
      autorizadoPor: item.operador,
      turnoId: sesionActiva.id || null
    });
    guardarStorage('empleados', empleados, true);
  } else if (caja === 'bar') {
    sesionActiva.totalGastosBar = Math.round(((sesionActiva.totalGastosBar || 0) + monto) * 100) / 100;
  } else {
    sesionActiva.totalGastosHospedaje = Math.round(((sesionActiva.totalGastosHospedaje || 0) + monto) * 100) / 100;
  }

  const labelCaja = caja === 'bar' ? 'Caja Bar' : 'Caja Hospedaje';
  const descBitacora = tipo === 'anticipo'
    ? `Anticipo a ${empBeneficiario.nombre}: $${monto.toFixed(2)} (${labelCaja}) · ${conceptoFinal}`
    : `${categoria}: ${conceptoFinal} · $${monto.toFixed(2)} (${labelCaja})${comprobanteRaw ? ' · Doc: ' + comprobanteRaw : ''}`;

  registrarAccion(
    tipo === 'anticipo' ? 'ANTICIPO' : 'GASTO',
    descBitacora,
    null,
    { detalleGasto: item }
  );

  guardarStorage('sesion_activa', sesionActiva, true);

  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  actualizarBadgeGastosHeader();
  renderListaGastosModal();

  const inpConcepto = document.getElementById('gas-concepto');
  const inpMonto = document.getElementById('gas-monto');
  const inpComp = document.getElementById('gas-comprobante');
  if (inpConcepto) inpConcepto.value = '';
  if (inpMonto) inpMonto.value = '';
  if (inpComp) inpComp.value = '';
  actualizarInfoSaldoCajaGastos();

  if (typeof renderAdminResumenEmpleados === 'function') {
    renderAdminResumenEmpleados();
  }

  UIModal.aviso({
    titulo: tipo === 'anticipo' ? 'Anticipo Registrado' : 'Gasto Registrado',
    subtitulo: `${labelCaja} · -$${monto.toFixed(2)}`,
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
      const emp = empleados.find(e => e.id === item.empleadoId);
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

  const labelCaja = item.caja === 'bar' ? 'Caja Bar' : 'Caja Hospedaje';
  registrarAccion(
    'REVERSIÓN GASTO',
    `Anulado ${item.tipo === 'anticipo' ? 'anticipo' : 'gasto'}: ${item.concepto} · +$${Number(item.monto || 0).toFixed(2)} devueltos a ${labelCaja}`,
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

  return true;
}
