/* ==========================================================================
   HOTEL NORTE — CONFIGURACIÓN ADMINISTRATIVA DE CAJAS (HOSPEDAJE / BAR)
   Archivo: src/modules/admin/admin-cashboxes.js
   ========================================================================== */

function _escCajaHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _parseMontoBaseCaja(rawVal, fallbackVal) {
  if (rawVal === undefined || rawVal === null) return fallbackVal;
  const s = String(rawVal).trim();
  if (s === '') return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

function actualizarPreviewBaseCajasAdmin() {
  const inpHosp = document.getElementById('admin-fondo-hospedaje');
  const inpBar = document.getElementById('admin-fondo-bar');

  const fHosp = _parseMontoBaseCaja(inpHosp?.value, Number(configCajas?.fondoFijoHospedaje ?? 200.00));
  const fBar = _parseMontoBaseCaja(inpBar?.value, Number(configCajas?.fondoFijoBar ?? 50.00));

  const hVal = Number.isFinite(fHosp) && fHosp >= 0 ? fHosp : 0;
  const bVal = Number.isFinite(fBar) && fBar >= 0 ? fBar : 0;
  const tot = Math.round((hVal + bVal) * 100) / 100;

  const elTot = document.getElementById('admin-fondo-total-preview');
  const elDesg = document.getElementById('admin-fondo-desglose-preview');
  if (elTot) elTot.innerText = '$' + tot.toFixed(2);
  if (elDesg) elDesg.innerText = `(Hotel: $${hVal.toFixed(2)} + Bar: $${bVal.toFixed(2)})`;
}

function renderHistorialCuadresAdmin() {
  const tbody = document.getElementById('tbody-admin-cuadres-historial');
  const badge = document.getElementById('admin-cuadres-count-badge');
  if (!tbody && !badge) return;

  const lista = typeof obtenerTodosCuadresAdmin === 'function'
    ? obtenerTodosCuadresAdmin()
    : [];

  if (badge) {
    badge.innerText = `${lista.length} ${lista.length === 1 ? 'cuadre' : 'cuadres'}`;
  }
  if (!tbody) return;

  if (lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="py-6 px-4 text-center text-slate-400 italic">Aún no se han registrado cuadres ni retiros de caja.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map(r => {
    const mH = Math.max(0, Number(r.montoHotel || 0));
    const mB = Math.max(0, Number(r.montoBar || 0));
    const tot = Math.max(0, Number(r.total ?? (mH + mB)));
    const tieneBase = r.baseDejadaTotal !== undefined && r.baseDejadaTotal !== null;
    const baseTxt = tieneBase
      ? `$${Number(r.baseDejadaTotal).toFixed(2)} <span class="block text-[10px] text-slate-400 font-normal">H: $${Number(r.baseDejadaHotel ?? 0).toFixed(2)} · B: $${Number(r.baseDejadaBar ?? 0).toFixed(2)}</span>`
      : '<span class="text-slate-400">Base fija</span>';
    const opsRev = Array.isArray(r.operadoresRevisados) && r.operadoresRevisados.length > 0
      ? r.operadoresRevisados.join(', ')
      : '';
    const cntRev = Number(r.actividadesRevisadasCount || 0);
    const controlHtml = `
      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9.5px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/70">
        ✓ Revisado${r.hora ? ' · ' + _escCajaHtml(r.hora) : ''}
      </span>
      ${(cntRev > 0 || opsRev)
        ? `<div class="text-[10px] text-slate-400 mt-0.5">${cntRev > 0 ? cntRev + ' mov.' : ''}${cntRev > 0 && opsRev ? ' · ' : ''}${_escCajaHtml(opsRev)}</div>`
        : ''}
    `;

    return `
      <tr class="border-b border-slate-800/80 hover:bg-slate-800/60 transition">
        <td class="py-2.5 px-3 font-mono whitespace-nowrap">
          <strong class="text-white">${_escCajaHtml(r.fecha || '—')}</strong>
          <span class="text-slate-400 text-[10.5px] ml-1.5">${_escCajaHtml(r.hora || '')}</span>
          <div class="text-[10px] text-slate-400 font-sans">${_escCajaHtml(r.operador || 'Administradora')}</div>
        </td>
        <td class="py-2.5 px-3 text-right font-mono font-semibold text-emerald-400">$${mH.toFixed(2)}</td>
        <td class="py-2.5 px-3 text-right font-mono font-semibold text-sky-400">$${mB.toFixed(2)}</td>
        <td class="py-2.5 px-3 text-right font-mono font-extrabold text-[#f3dfae]">$${tot.toFixed(2)}</td>
        <td class="py-2.5 px-3 text-right font-mono font-bold text-white whitespace-nowrap">${baseTxt}</td>
        <td class="py-2.5 px-3">${controlHtml}</td>
        <td class="py-2.5 px-3 text-slate-300 text-[11px] max-w-[200px] truncate" title="${_escCajaHtml(r.nota || '')}">${_escCajaHtml(r.nota || '—')}</td>
      </tr>
    `;
  }).join('');
}

function renderAdminCajas() {
  const fHosp = Number(configCajas?.fondoFijoHospedaje ?? 200.00);
  const fBar = Number(configCajas?.fondoFijoBar ?? 50.00);

  const inpHosp = document.getElementById('admin-fondo-hospedaje');
  const inpBar = document.getElementById('admin-fondo-bar');

  if (inpHosp) inpHosp.value = fHosp;
  if (inpBar) inpBar.value = fBar;

  actualizarPreviewBaseCajasAdmin();
  renderHistorialCuadresAdmin();
}

function guardarConfiguracionCajasAdmin(valoresDirectos = null) {
  const inpHosp = document.getElementById('admin-fondo-hospedaje');
  const inpBar = document.getElementById('admin-fondo-bar');

  const rawHosp = valoresDirectos && valoresDirectos.fondoFijoHospedaje !== undefined
    ? valoresDirectos.fondoFijoHospedaje
    : inpHosp?.value;
  const rawBar = valoresDirectos && valoresDirectos.fondoFijoBar !== undefined
    ? valoresDirectos.fondoFijoBar
    : inpBar?.value;

  const fHosp = _parseMontoBaseCaja(rawHosp, Number(configCajas?.fondoFijoHospedaje ?? 200.00));
  const fBar = _parseMontoBaseCaja(rawBar, Number(configCajas?.fondoFijoBar ?? 50.00));

  if (!Number.isFinite(fHosp) || !Number.isFinite(fBar) || fHosp < 0 || fBar < 0) {
    UIModal.aviso({
      titulo: 'Valores Inválidos',
      mensaje: 'Ingrese montos válidos iguales o mayores a $0.00 para la base de Caja Hotel y Caja Bar.',
      tipo: 'alerta'
    });
    return false;
  }

  configCajas = {
    fondoFijoHospedaje: fHosp,
    fondoFijoBar: fBar
  };

  guardarStorage('config_cajas', configCajas, true);

  if (typeof sesionActiva !== 'undefined' && sesionActiva) {
    sesionActiva.fondoInicialHospedaje = fHosp;
    sesionActiva.fondoInicialBar = fBar;
    guardarStorage('sesion_activa', sesionActiva, true);
  }

  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  if (typeof renderAdminResumenDiario === 'function') renderAdminResumenDiario();
  if (typeof actualizarPreviewRetiroDinero === 'function') actualizarPreviewRetiroDinero();
  renderAdminCajas();

  const totalBase = Math.round((fHosp + fBar) * 100) / 100;
  if (!valoresDirectos || !valoresDirectos.silencioso) {
    UIModal.aviso({
      titulo: 'Bases de Caja Guardadas',
      subtitulo: `Base Total en Caja: $${totalBase.toFixed(2)} USD`,
      mensaje: `Se actualizaron las bases de caja para vueltos y pedidos: Caja Hotel ($${fHosp.toFixed(2)}) y Caja Bar ($${fBar.toFixed(2)}). Al realizar un cuadre/retiro, quedará configurada esta base.`,
      tipo: 'exito'
    });
  }
  return true;
}
