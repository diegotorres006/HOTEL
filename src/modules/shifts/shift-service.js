/* ==========================================================================
   HOTEL NORTE — CONTROL DE RELOJ, BITÁCORA Y CUADRE DE CAJA
   Archivo: src/modules/shifts/shift-service.js
   ========================================================================== */

function tickReloj() {
  const ahora = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date();
  const partes = typeof obtenerPartesHoraEcuador === 'function'
    ? obtenerPartesHoraEcuador(ahora)
    : {
        hours: ahora.getHours(),
        minutes: ahora.getMinutes(),
        seconds: ahora.getSeconds()
      };
  const hh = String(partes.hours).padStart(2, '0');
  const mm = String(partes.minutes).padStart(2, '0');
  const ss = String(partes.seconds).padStart(2, '0');
  const horaStr = hh + ':' + mm + ':' + ss;

  const elRelojApp = document.getElementById('reloj-real');
  if (elRelojApp) elRelojApp.innerText = horaStr;

  const elRelojLogin = document.getElementById('reloj-login');
  if (elRelojLogin) elRelojLogin.innerText = horaStr;

  const elFechaLogin = document.getElementById('fecha-login');
  if (elFechaLogin && typeof formatearFechaCortaConDiaEcuador === 'function') {
    elFechaLogin.innerText = formatearFechaCortaConDiaEcuador(ahora);
  }

  const estadoSync = typeof obtenerEstadoHoraInternet === 'function' ? obtenerEstadoHoraInternet() : null;
  const elZonaLogin = document.getElementById('reloj-login-zona');
  if (elZonaLogin) {
    elZonaLogin.innerText = estadoSync ? estadoSync.etiquetaZona : 'GMT-5 · Guayaquil';
  }
  const elDotSync = document.getElementById('reloj-login-estado-dot');
  if (elDotSync && estadoSync) {
    elDotSync.className = estadoSync.sincronizado
      ? 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] shrink-0'
      : 'w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0';
  }
  const elRelojWrap = document.getElementById('reloj-login-wrap');
  if (elRelojWrap && estadoSync) {
    elRelojWrap.title = estadoSync.sincronizado
      ? `Hora oficial de Internet (${estadoSync.fuente}) · América/Guayaquil (GMT-5)`
      : `Sincronizando hora de Internet · América/Guayaquil (GMT-5)`;
  }

  const hoyReal = typeof formatearFechaLocalISO === 'function' ? formatearFechaLocalISO(ahora) : FECHA_HOY;
  if (typeof FECHA_HOY !== 'undefined' && hoyReal !== FECHA_HOY) {
    const estabaEnHoy = typeof fechaSeleccionada !== 'undefined' && fechaSeleccionada === FECHA_HOY;
    FECHA_HOY = hoyReal;
    if (typeof asegurarSesionActivaDelDiaActual === 'function') {
      asegurarSesionActivaDelDiaActual(FECHA_HOY);
    }
    if (estabaEnHoy && typeof seleccionarFechaDirecta === 'function') {
      seleccionarFechaDirecta(FECHA_HOY);
    } else {
      if (typeof actualizarInterfazSegunFecha === 'function') actualizarInterfazSegunFecha();
      if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
    }
  }

  if (fechaSeleccionada === FECHA_HOY && mm === '00' && ss === '00' && hh === '12') {
    renderCuadrados();
  }
}

function abrirModalBitacora() {
  const modal = document.getElementById('modal-bitacora');
  const lista = document.getElementById('bitacora-lista');
  if (!modal || !lista) return;
  if (!sesionActiva || sesionActiva.registros.length === 0) {
    lista.innerHTML = '<p class="text-slate-500 text-xs text-center py-8">No existen operaciones registradas en el turno actual.</p>';
  } else {
    lista.innerHTML = [...sesionActiva.registros].reverse().map(r => `
      <div class="bg-white border border-slate-200 rounded-lg p-3 text-xs space-y-1 shadow-2xs">
        <div class="flex items-center justify-between">
          <span class="font-bold text-slate-900 uppercase tracking-wide">${r.tipo}</span>
          <span class="font-mono text-slate-500 text-[11px]">${formatHoraCompleta(new Date(r.hora))}</span>
        </div>
        <div class="text-slate-700">${r.descripcion}</div>
        <div class="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
          <span>Operador: <strong class="text-slate-800">${r.empleado}</strong></span>
          ${r.hab ? '<span class="text-slate-900 font-semibold font-mono">Habitación #' + r.hab + '</span>' : ''}
        </div>
      </div>
    `).join('');
  }
  modal.classList.remove('hidden');
}

function cerrarModalBitacora() {
  const modal = document.getElementById('modal-bitacora');
  if (modal) modal.classList.add('hidden');
}

function _escResumenHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Transforma un registro de actividad de la sesión en una línea clara y directa
 * para el Resumen de la Sesión dentro de Cuadre de Caja.
 */
function formatearLineaResumenSesion(reg) {
  if (!reg) return null;
  const tipo = String(reg.tipo || '').toUpperCase();
  const desc = String(reg.descripcion || '').trim();
  const horaFmt = reg.hora ? (typeof formatHora === 'function' ? formatHora(new Date(reg.hora)) : String(reg.hora).slice(11, 16)) : '';

  if (tipo === 'CHECK-IN GRUPAL' || tipo === 'RESERVA GRUPAL') {
    return {
      texto: desc,
      hora: horaFmt,
      color: tipo === 'RESERVA GRUPAL' ? 'text-indigo-300' : 'text-emerald-300',
      badge: tipo === 'RESERVA GRUPAL' ? 'RES. GRUPAL' : 'GRUPO'
    };
  }

  if (tipo === 'CHECK-IN' || tipo === 'RESERVA') {
    const habNum = reg.hab || (desc.match(/Hab\s*#?(\d+)/i)?.[1] || '');
    const mNom = desc.match(/Hab\s*#?\d+\s*-\s*([^\[\(·]+)/i);
    const nomHues = mNom ? mNom[1].trim() : '';
    const mMonto = desc.match(/\$(\d+(?:\.\d{1,2})?)/);
    const montoTxt = mMonto ? `cobrado $${Number(mMonto[1]).toFixed(2)}` : '';
    const pref = tipo === 'RESERVA' ? 'Reserva' : 'Registro';
    const texto = `${pref} en habitación #${habNum || '—'}${nomHues ? ' (' + nomHues + ')' : ''}${montoTxt ? ' · ' + montoTxt : ''}`;
    return { texto, hora: horaFmt, color: 'text-emerald-300', badge: tipo === 'RESERVA' ? 'RESERVA' : 'REGISTRO' };
  }

  if (tipo === 'VENTA_BAR') {
    // Formato original: "Venta Bar: 2x Cola Coca ($1.50) · Venta en Barra · Cobrado (Efectivo)"
    const mBar = desc.match(/Venta Bar:\s*(.+?)\s*\(\$(\d+(?:\.\d{1,2})?)\)\s*·\s*([^·]+?)\s*·\s*(.+)$/i);
    if (mBar) {
      const prod = mBar[1].trim();
      const val = Number(mBar[2]).toFixed(2);
      const dest = mBar[3].trim();
      const esCuenta = /pendiente|cuenta/i.test(mBar[4]);
      const texto = esCuenta
        ? `Venta Bar en ${dest}: ${prod} · pendiente $${val}`
        : `Venta en caja: ${prod} · cobrado $${val}`;
      return { texto, hora: horaFmt, color: esCuenta ? 'text-amber-300' : 'text-sky-300', badge: 'BAR' };
    }
    return { texto: desc, hora: horaFmt, color: 'text-sky-300', badge: 'BAR' };
  }

  if (tipo === 'GASTO') {
    const detG = desc
      .replace(/^Gasto\s*Hotel:\s*/i, '')
      .replace(/\s*de\s+Caja\s+Hotel\s*$/i, '')
      .trim();
    return { texto: `Gasto: ${detG || desc}`, hora: horaFmt, color: 'text-rose-300', badge: 'GASTO' };
  }

  if (tipo === 'ANTICIPO') {
    const mAnt = desc.match(/(-?\$\d+(?:\.\d{1,2})?)/);
    const valTxt = mAnt ? mAnt[1] : '';
    return {
      texto: valTxt ? `Anticipo de sueldo · ${valTxt}` : 'Anticipo de sueldo',
      hora: horaFmt,
      color: 'text-purple-300',
      badge: 'ANTICIPO'
    };
  }

  if (tipo === 'LAVANDERÍA' || tipo === 'LAVANDERIA') {
    const limpioLav = desc.replace(/\s*\[[^\]]*\]\s*$/, '').trim();
    return { texto: `Lavandería ${limpioLav}`, hora: horaFmt, color: 'text-cyan-300', badge: 'LAVANDERÍA' };
  }

  if (tipo === 'ABONO') {
    return { texto: desc, hora: horaFmt, color: 'text-emerald-300', badge: 'ABONO' };
  }

  if (tipo === 'PRÉSTAMO / PEDIDO' || tipo === 'PRESTAMO / PEDIDO') {
    const limpioPr = desc.replace(/\s*\[[^\]]*\]\s*$/, '').trim();
    return { texto: `Préstamo / Pedido ${limpioPr}`, hora: horaFmt, color: 'text-amber-300', badge: 'PEDIDO' };
  }

  if (tipo === 'REEMBOLSO') {
    return { texto: `Reembolso ${desc}`, hora: horaFmt, color: 'text-rose-300', badge: 'REEMBOLSO' };
  }

  if (tipo === 'REVERSIÓN GASTO' || tipo === 'REVERSION GASTO') {
    return { texto: desc, hora: horaFmt, color: 'text-amber-300', badge: 'ANULADO' };
  }

  if (tipo === 'CHECK-OUT') {
    return { texto: `Salida ${desc}`, hora: horaFmt, color: 'text-teal-300', badge: 'SALIDA' };
  }

  if (tipo === 'RETIRO CAJA') {
    return { texto: desc || 'Retiro de dinero de caja', hora: horaFmt, color: 'text-emerald-300', badge: 'RETIRO' };
  }

  if (tipo === 'ACTIVIDADES') {
    return { texto: desc || 'Actividades registradas', hora: horaFmt, color: 'text-teal-300', badge: 'ASEO' };
  }

  if (tipo === 'FACTURA D2FAC' || tipo === 'FACTURA') {
    return { texto: desc, hora: horaFmt, color: 'text-sky-300', badge: 'FACTURA' };
  }

  return { texto: desc || tipo, hora: horaFmt, color: 'text-slate-200', badge: tipo || 'MOV' };
}

function esRegistroOperativoParaResumen(reg, nombreUsuarioActual = '') {
  if (!reg) return false;
  const tipoNorm = String(reg.tipo || '').trim().toUpperCase();
  const descNorm = String(reg.descripcion || '').trim();

  // Excluir eventos internos de sesión/PIN/operador/guardado/exportación
  const tiposExcluidos = new Set([
    'INICIO_TURNO',
    'PIN',
    'INGRESO POR PIN',
    'CAMBIO DE OPERADOR',
    'CAMBIO DE OPERADOR (PIN)',
    'GUARDAR CAMBIOS',
    'REPORTE DE SALIDA',
    'EXPORTACION_BD',
    'EXPORTACION_CSV',
    'EXPORTACION_CLIENTES'
  ]);
  if (tiposExcluidos.has(tipoNorm)) return false;
  if (/valid[oó]\s+pin|cambio\s+de\s+operador|guard[oó]\s+cambios\s+operativos/i.test(descNorm)) return false;

  // Mostrar únicamente los movimientos realizados por la persona logueada actualmente
  if (nombreUsuarioActual) {
    const empReg = String(reg.empleado || '').trim().toLowerCase();
    if (empReg && empReg !== nombreUsuarioActual) return false;
  }
  return true;
}

function construirResumenMovimientosSesion(sesion = sesionActiva) {
  if (!sesion || !Array.isArray(sesion.registros)) return [];
  const usuarioActual = String(sesion?.empleado?.nombre || '').trim().toLowerCase();
  return sesion.registros
    .filter(r => esRegistroOperativoParaResumen(r, usuarioActual))
    .map(formatearLineaResumenSesion)
    .filter(Boolean);
}

function renderResumenSesionArqueo() {
  const cont = document.getElementById('arq-resumen-sesion');
  const elCount = document.getElementById('arq-resumen-conteo');
  const items = construirResumenMovimientosSesion(sesionActiva);

  if (elCount) {
    elCount.innerText = `${items.length} ${items.length === 1 ? 'movimiento' : 'movimientos'}`;
  }
  if (!cont) return;

  if (items.length === 0) {
    cont.innerHTML = '<div class="text-center text-slate-400 text-[11px] py-3 italic">Sin movimientos registrados en esta sesión.</div>';
    return;
  }

  cont.innerHTML = items.slice().reverse().map(it => `
    <div class="flex items-start justify-between gap-2 bg-slate-900/65 border border-slate-700/70 rounded-md px-2.5 py-1.5 text-[11px]">
      <div class="min-w-0">
        <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/70 ${it.color} mr-1.5">${_escResumenHtml(it.badge)}</span>
        <span class="text-slate-100 font-medium break-words">${_escResumenHtml(it.texto)}</span>
      </div>
      <span class="font-mono text-[10px] text-slate-400 shrink-0">${_escResumenHtml(it.hora)}</span>
    </div>
  `).join('');
}

function abrirModalArqueo() {
  if (!sesionActiva) {
    abrirModalLoginEmpleado();
    return;
  }
  if (typeof asegurarSesionActivaDelDiaActual === 'function') {
    asegurarSesionActivaDelDiaActual();
  }
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('arq-empleado', sesionActiva.empleado.nombre);
  setT('arq-turno', sesionActiva.turno);
  setT('arq-inicio', formatHoraCompleta(new Date(sesionActiva.horaInicio)));
  setT('arq-ahora', formatHoraCompleta(new Date()));

  const resHoy = typeof calcularResumenDiarioHotel === 'function'
    ? calcularResumenDiarioHotel(FECHA_HOY)
    : null;

  const fBaseUnica = resHoy ? resHoy.fondoTotal : (Number(configCajas?.fondoFijoHospedaje || 200) + Number(configCajas?.fondoFijoBar || 50));
  const fBaseHosp = resHoy ? resHoy.fondoHotel : Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBaseBar = resHoy ? resHoy.fondoBar : Number(configCajas?.fondoFijoBar || 50.00);

  const recEfectivoHosp = resHoy ? resHoy.netoEfectivoHotelDia : Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const gavetaHosp = resHoy ? resHoy.cajaContableHotel : (fBaseHosp + recEfectivoHosp);
  const digHosp = resHoy ? resHoy.hospedajeDigital : (Number(sesionActiva.recaudadoTransferenciaHospedaje || 0) + Number(sesionActiva.recaudadoDatafonoHospedaje || 0));

  const recEfectivoBar = resHoy ? resHoy.netoEfectivoBarDia : Number(sesionActiva.recaudadoEfectivoBar || 0);
  const gavetaBar = resHoy ? resHoy.cajaContableBar : (fBaseBar + recEfectivoBar);
  const cajaUnicaTotal = resHoy ? resHoy.cajaFisicaTotal : (gavetaHosp + gavetaBar);
  const netoCajaUnica = resHoy ? resHoy.netoEfectivoCajaUnicaDia : (recEfectivoHosp + recEfectivoBar);

  setT('arq-caja-unica-base', '$' + fBaseUnica.toFixed(2));
  setT('arq-caja-unica-neto', (netoCajaUnica < 0 ? '-$' : '+$') + Math.abs(netoCajaUnica).toFixed(2));
  setT('arq-caja-unica-total', '$' + cajaUnicaTotal.toFixed(2));

  setT('arq-hosp-fondo', '$' + fBaseHosp.toFixed(2));
  setT('arq-hosp-recaudado', (recEfectivoHosp < 0 ? '-$' + Math.abs(recEfectivoHosp).toFixed(2) : '+$' + recEfectivoHosp.toFixed(2)));
  setT('arq-hosp-gaveta', '$' + gavetaHosp.toFixed(2));
  setT('arq-hosp-digitales', '$' + digHosp.toFixed(2));

  setT('arq-bar-fondo', '$' + fBaseBar.toFixed(2));
  setT('arq-bar-recaudado', (recEfectivoBar < 0 ? '-$' + Math.abs(recEfectivoBar).toFixed(2) : '+$' + recEfectivoBar.toFixed(2)));
  setT('arq-bar-gaveta', '$' + gavetaBar.toFixed(2));

  const totalRetiroAdmin = resHoy ? resHoy.disponibleRetiroTotal : Math.max(0, recEfectivoHosp + recEfectivoBar);
  setT('arq-retiro-admin', '$' + totalRetiroAdmin.toFixed(2));
  const debitoMostrarArq = resHoy ? resHoy.porCobrarDia : Number(sesionActiva.totalDebito || 0);
  setT('arq-debito', '$' + debitoMostrarArq.toFixed(2));

  const escArq = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nombreArq = String(sesionActiva?.empleado?.nombre || '').trim().toLowerCase();
  const habArq = (resHoy?.habitacionesListado || []).filter(h => !nombreArq || String(h.registradoPor || '').trim().toLowerCase() === nombreArq);
  const ventasArq = (resHoy?.ventasBarDia || []).filter(v => v.estadoPago === 'pagado' && (!nombreArq || String(v.registradoPor || v.empleado || '').trim().toLowerCase() === nombreArq));
  const itemArq = (h, medio) => habArq.filter(x => {
    const mp = String(x.metodoPago || 'Efectivo').toLowerCase();
    const digital = /transfer|data|tarjeta/.test(mp);
    return (medio === 'transferencia') === digital;
  }).filter(x => Number(x.pagadoHospedaje || 0) > 0.001);
  const transferArq = itemArq(null, 'transferencia');
  const efectivoArq = itemArq(null, 'efectivo');
  const esTransferBarArq = (v) => /transfer|data|tarjeta/i.test(String(v.metodoPago || v.metodo || v.formaPago || 'Efectivo'));
  const barTransferArq = ventasArq.filter(esTransferBarArq);
  const barEfectivoArq = ventasArq.filter(v => !esTransferBarArq(v));
  const fmtHoraArq = (rawH, rawTs) => {
    if (rawTs && typeof formatHora === 'function') {
      const d = new Date(rawTs);
      if (!Number.isNaN(d.getTime())) return formatHora(d);
    }
    return String(rawH || '').slice(0, 5);
  };
  const htmlItemsArq = (lista) => lista.length
    ? lista.map(h => {
        const hTxt = fmtHoraArq(h.horaRegistro || h.horaEntrada, null);
        const hSpan = hTxt ? `<span class="text-slate-400 font-mono mr-1.5">${escArq(hTxt)}</span>` : '';
        return `<div class="flex items-center justify-between gap-3"><span class="whitespace-nowrap">${hSpan}Hab ${escArq(h.numero)}</span><strong class="whitespace-nowrap">$${Number(h.pagadoHospedaje || 0).toFixed(2)}</strong></div>`;
      }).join('')
    : '<span class="text-slate-400">Sin cobros</span>';
  const htmlBarArq = (lista) => lista.length
    ? lista.map(v => {
        const hTxt = fmtHoraArq(v.hora, v.timestamp);
        const hSpan = hTxt ? `<span class="text-slate-400 font-mono mr-1.5">${escArq(hTxt)}</span>` : '';
        return `<div class="flex items-center justify-between gap-3"><span class="truncate">${hSpan}${escArq(v.productoNombre || v.producto || v.nombre || 'Producto')} × ${Number(v.cantidad || 1)}</span><strong class="whitespace-nowrap">$${Number(v.total || 0).toFixed(2)}</strong></div>`;
      }).join('')
    : '<span class="text-slate-400">Sin ventas cobradas</span>';
  const totalTransferArq = transferArq.reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0);
  const totalEfectivoArq = efectivoArq.reduce((s, h) => s + Number(h.pagadoHospedaje || 0), 0);
  const totalBarEfectivoArq = barEfectivoArq.reduce((s, v) => s + Number(v.total || 0), 0);
  const totalBarTransferArq = barTransferArq.reduce((s, v) => s + Number(v.total || 0), 0);

  const gastosEmpArq = [];
  const vistosGastosArq = new Set();
  const agregarGastoArq = (g) => {
    if (!g) return;
    const opG = String(g.operador || g.registradoPor || '').trim().toLowerCase();
    if (nombreArq && opG !== nombreArq) return;
    const key = g.id || `${g.fecha || ''}|${g.hora || ''}|${g.concepto || ''}|${Number(g.monto || 0).toFixed(2)}`;
    if (vistosGastosArq.has(key)) return;
    vistosGastosArq.add(key);
    gastosEmpArq.push(g);
  };
  (Array.isArray(sesionActiva?.gastosTurno) ? sesionActiva.gastosTurno : []).forEach(agregarGastoArq);
  if (typeof registrosDiarios !== 'undefined' && registrosDiarios && Array.isArray(registrosDiarios[FECHA_HOY])) {
    registrosDiarios[FECHA_HOY].forEach(reg => {
      if (!reg || (reg.tipo !== 'GASTO' && reg.tipo !== 'ANTICIPO')) return;
      if (reg.detalleGasto) agregarGastoArq(reg.detalleGasto);
      else agregarGastoArq({
        id: reg.id,
        concepto: reg.concepto || reg.detalle || 'Gasto',
        monto: Number(reg.monto || 0),
        hora: reg.hora || '',
        operador: reg.operador || reg.registradoPor || ''
      });
    });
  }
  const totalGastosEmpArq = gastosEmpArq.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const htmlGastosArq = gastosEmpArq.length > 0
    ? `<div class="bg-rose-950/35 border border-rose-500/40 rounded-lg px-4 py-2.5 mt-3 space-y-1 text-xs"><div class="text-rose-300 font-bold uppercase text-[10.5px]">Gastos del turno</div>${gastosEmpArq.map(g => {
        const hTxt = fmtHoraArq(g.hora, g.timestamp);
        const hSpan = hTxt ? `<span class="text-slate-400 font-mono mr-1.5">${escArq(hTxt)}</span>` : '';
        return `<div class="flex justify-between gap-3 text-rose-100"><span>${hSpan}${escArq(g.concepto || 'Gasto')}</span><strong class="text-rose-300">-$${Number(g.monto || 0).toFixed(2)}</strong></div>`;
      }).join('')}</div>`
    : '';
  const totalEnCajaArq = Math.max(0, totalEfectivoArq + totalBarEfectivoArq - totalGastosEmpArq);

  const desgloseArq = document.getElementById('arq-desglose-caja');
  if (desgloseArq) desgloseArq.innerHTML = `<h3 class="font-bold text-[#f3dfae] uppercase tracking-wide mb-3">Desglose de caja</h3><div class="grid md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs"><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-violet-300 font-bold uppercase">Habitaciones · transferencia</h4>${htmlItemsArq(transferArq)}<div class="border-t border-slate-700 pt-2 flex justify-between font-bold"><span>Total</span><strong>$${totalTransferArq.toFixed(2)}</strong></div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-emerald-300 font-bold uppercase">Habitaciones · efectivo</h4>${htmlItemsArq(efectivoArq)}<div class="border-t border-slate-700 pt-2 flex justify-between font-bold"><span>Total</span><strong>$${totalEfectivoArq.toFixed(2)}</strong></div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-sky-300 font-bold uppercase">Bar · efectivo</h4>${htmlBarArq(barEfectivoArq)}<div class="border-t border-slate-700 pt-2 flex justify-between font-bold"><span>Total</span><strong>$${totalBarEfectivoArq.toFixed(2)}</strong></div></section><section class="bg-slate-950/70 rounded-lg p-3 space-y-2"><h4 class="text-cyan-300 font-bold uppercase">Bar · transferencia</h4>${htmlBarArq(barTransferArq)}<div class="border-t border-slate-700 pt-2 flex justify-between font-bold"><span>Total</span><strong>$${totalBarTransferArq.toFixed(2)}</strong></div></section></div>${htmlGastosArq}<div class="bg-[#162a4a] border border-[#d4b06a]/60 rounded-lg px-4 py-3 mt-3 flex justify-between text-sm font-bold"><span>Total en caja</span><strong class="text-[#f3dfae]">$${totalEnCajaArq.toFixed(2)}</strong></div>`;

  const gHospArq = resHoy ? resHoy.gastosHotelDia : Number(sesionActiva.totalGastosHospedaje || 0);
  const antArq = resHoy ? resHoy.anticiposDia : Number(sesionActiva.totalAnticipos || 0);
  const reemArq = resHoy ? resHoy.reembolsosDia : Number(sesionActiva.totalReembolsos || 0);
  setT('arq-gastos-hosp', '-$' + gHospArq.toFixed(2));
  setT('arq-anticipos', '-$' + antArq.toFixed(2));
  setT('arq-reembolsos', '-$' + reemArq.toFixed(2));
  const wrapEgArq = document.getElementById('arq-egresos-resumen-wrap');
  if (wrapEgArq) wrapEgArq.classList.toggle('hidden', (gHospArq + antArq + reemArq) <= 0);

  renderResumenSesionArqueo();

  document.getElementById('modal-arqueo').classList.remove('hidden');
}

function cerrarModalArqueo() {
  document.getElementById('modal-arqueo').classList.add('hidden');
}
