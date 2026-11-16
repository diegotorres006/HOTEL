/* ==========================================================================
   HOTEL NORTE — CONTROL DE RELOJ, BITÁCORA Y ARQUEO DE CAJA
   Archivo: src/modules/shifts/shift-service.js
   ========================================================================== */

function tickReloj() {
  const ahora = new Date();
  const hh = String(ahora.getHours()).padStart(2, '0');
  const mm = String(ahora.getMinutes()).padStart(2, '0');
  const ss = String(ahora.getSeconds()).padStart(2, '0');
  const horaStr = hh + ':' + mm + ':' + ss;

  const elRelojApp = document.getElementById('reloj-real');
  if (elRelojApp) elRelojApp.innerText = horaStr;

  const elRelojLogin = document.getElementById('reloj-login');
  if (elRelojLogin) elRelojLogin.innerText = horaStr;

  const hoyReal = typeof formatearFechaLocalISO === 'function' ? formatearFechaLocalISO(ahora) : FECHA_HOY;
  if (typeof FECHA_HOY !== 'undefined' && hoyReal !== FECHA_HOY) {
    const estabaEnHoy = typeof fechaSeleccionada !== 'undefined' && fechaSeleccionada === FECHA_HOY;
    FECHA_HOY = hoyReal;
    if (estabaEnHoy && typeof seleccionarFechaDirecta === 'function') {
      seleccionarFechaDirecta(FECHA_HOY);
    } else if (typeof actualizarInterfazSegunFecha === 'function') {
      actualizarInterfazSegunFecha();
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

function abrirModalArqueo() {
  if (!sesionActiva) {
    abrirModalLoginEmpleado();
    return;
  }
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('arq-empleado', sesionActiva.empleado.nombre);
  setT('arq-turno', sesionActiva.turno);
  setT('arq-inicio', formatHoraCompleta(new Date(sesionActiva.horaInicio)));
  setT('arq-ahora', formatHoraCompleta(new Date()));

  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const recEfectivoHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const gavetaHosp = fBaseHosp + recEfectivoHosp;
  const digHosp = Number(sesionActiva.recaudadoTransferenciaHospedaje || 0) + Number(sesionActiva.recaudadoDatafonoHospedaje || 0);

  const fBaseBar = Number(configCajas?.fondoFijoBar || 50.00);
  const recEfectivoBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
  const gavetaBar = fBaseBar + recEfectivoBar;
  const digBar = Number(sesionActiva.recaudadoTransferenciaBar || 0) + Number(sesionActiva.recaudadoDatafonoBar || 0);

  setT('arq-hosp-fondo', '$' + fBaseHosp.toFixed(2));
  setT('arq-hosp-recaudado', (recEfectivoHosp < 0 ? '-$' + Math.abs(recEfectivoHosp).toFixed(2) : '+$' + recEfectivoHosp.toFixed(2)));
  setT('arq-hosp-gaveta', '$' + gavetaHosp.toFixed(2));
  setT('arq-hosp-digitales', '$' + digHosp.toFixed(2));

  setT('arq-bar-fondo', '$' + fBaseBar.toFixed(2));
  setT('arq-bar-recaudado', (recEfectivoBar < 0 ? '-$' + Math.abs(recEfectivoBar).toFixed(2) : '+$' + recEfectivoBar.toFixed(2)));
  setT('arq-bar-gaveta', '$' + gavetaBar.toFixed(2));
  setT('arq-bar-digitales', '$' + digBar.toFixed(2));

  const totalFisico = gavetaHosp + gavetaBar;
  const totalRetiroAdmin = recEfectivoHosp + recEfectivoBar;
  const totalFondosFijos = fBaseHosp + fBaseBar;

  setT('arq-total-fisico', '$' + totalFisico.toFixed(2));
  setT('arq-retiro-admin', '$' + totalRetiroAdmin.toFixed(2));
  setT('arq-fondos-remanentes', '$' + totalFondosFijos.toFixed(2) + ` ($${fBaseHosp.toFixed(0)} Hosp + $${fBaseBar.toFixed(0)} Bar)`);
  setT('arq-debito', '$' + Number(sesionActiva.totalDebito || 0).toFixed(2));
  const gHospArq = Number(sesionActiva.totalGastosHospedaje || 0);
  const gBarArq = Number(sesionActiva.totalGastosBar || 0);
  const antArq = Number(sesionActiva.totalAnticipos || 0);
  const reemArq = Number(sesionActiva.totalReembolsos || 0);
  setT('arq-gastos-hosp', '-$' + gHospArq.toFixed(2));
  setT('arq-gastos-bar', '-$' + gBarArq.toFixed(2));
  setT('arq-anticipos', '-$' + antArq.toFixed(2));
  setT('arq-reembolsos', '-$' + reemArq.toFixed(2));
  const wrapEgArq = document.getElementById('arq-egresos-resumen-wrap');
  if (wrapEgArq) wrapEgArq.classList.toggle('hidden', (gHospArq + gBarArq + antArq + reemArq) <= 0);

  document.getElementById('modal-arqueo').classList.remove('hidden');
}

function cerrarModalArqueo() {
  document.getElementById('modal-arqueo').classList.add('hidden');
}
