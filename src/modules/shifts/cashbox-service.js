/* ==========================================================================
   HOTEL NORTE — CONTROL DE CAJAS DUALES (HOSPEDAJE $200 / BAR $50)
   Archivo: src/modules/shifts/cashbox-service.js
   ========================================================================== */

function actualizarIndicadoresCajaHeader() {
  const fHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBar = Number(configCajas?.fondoFijoBar || 50.00);

  let recEfectivoHosp = 0;
  let recEfectivoBar = 0;

  if (sesionActiva) {
    recEfectivoHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
    recEfectivoBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
  }

  const totalGavetaHosp = fHosp + recEfectivoHosp;
  const totalGavetaBar = fBar + recEfectivoBar;

  const elHospRec = document.getElementById('hdr-caja-hosp-recaudado');
  const elHospTot = document.getElementById('hdr-caja-hosp-total');
  const elBarRec = document.getElementById('hdr-caja-bar-recaudado');
  const elBarTot = document.getElementById('hdr-caja-bar-total');

  const actualizarConPulso = (el, texto) => {
    if (!el) return;
    const cambio = el.innerText && el.innerText !== texto;
    el.innerText = texto;
    if (cambio && typeof window !== 'undefined' && window.HotelNorteMotion) {
      window.HotelNorteMotion.animarPulsoValor(el);
    }
  };
  actualizarConPulso(elHospRec, recEfectivoHosp < 0 ? '-$' + Math.abs(recEfectivoHosp).toFixed(2) : '+$' + recEfectivoHosp.toFixed(2));
  actualizarConPulso(elHospTot, '$' + totalGavetaHosp.toFixed(2));
  actualizarConPulso(elBarRec, recEfectivoBar < 0 ? '-$' + Math.abs(recEfectivoBar).toFixed(2) : '+$' + recEfectivoBar.toFixed(2));
  actualizarConPulso(elBarTot, '$' + totalGavetaBar.toFixed(2));
  if (typeof actualizarBadgeGastosHeader === 'function') actualizarBadgeGastosHeader();
}

function registrarEgresoBar(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoBar = Math.round(((sesionActiva.recaudadoEfectivoBar || 0) - m) * 100) / 100;
  sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) - m) * 100) / 100;

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function revertirEgresoHospedaje(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoHospedaje = Math.round(((sesionActiva.recaudadoEfectivoHospedaje || 0) + m) * 100) / 100;
  sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) + m) * 100) / 100;

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function revertirEgresoBar(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoBar = Math.round(((sesionActiva.recaudadoEfectivoBar || 0) + m) * 100) / 100;
  sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) + m) * 100) / 100;

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarEgresoReembolsoHospedaje(monto, metodo = 'Efectivo') {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = Math.max(0, Math.round(((sesionActiva.totalPagado || 0) - m) * 100) / 100);
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoHospedaje = Math.round(((sesionActiva.recaudadoEfectivoHospedaje || 0) - m) * 100) / 100;
    sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) - m) * 100) / 100;
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaHospedaje = Math.round(((sesionActiva.recaudadoTransferenciaHospedaje || 0) - m) * 100) / 100;
    sesionActiva.totalTransferencia = Math.max(0, Math.round(((sesionActiva.totalTransferencia || 0) - m) * 100) / 100);
  } else {
    sesionActiva.recaudadoDatafonoHospedaje = Math.round(((sesionActiva.recaudadoDatafonoHospedaje || 0) - m) * 100) / 100;
    sesionActiva.totalDatafono = Math.max(0, Math.round(((sesionActiva.totalDatafono || 0) - m) * 100) / 100);
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarEgresoHospedaje(monto) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.recaudadoEfectivoHospedaje = Math.round(((sesionActiva.recaudadoEfectivoHospedaje || 0) - m) * 100) / 100;
  sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) - m) * 100) / 100;

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarIngresoHospedaje(monto, metodo) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = Math.round(((sesionActiva.totalPagado || 0) + m) * 100) / 100;
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoHospedaje = Math.round(((sesionActiva.recaudadoEfectivoHospedaje || 0) + m) * 100) / 100;
    sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) + m) * 100) / 100;
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaHospedaje = Math.round(((sesionActiva.recaudadoTransferenciaHospedaje || 0) + m) * 100) / 100;
    sesionActiva.totalTransferencia = Math.round(((sesionActiva.totalTransferencia || 0) + m) * 100) / 100;
  } else {
    sesionActiva.recaudadoDatafonoHospedaje = Math.round(((sesionActiva.recaudadoDatafonoHospedaje || 0) + m) * 100) / 100;
    sesionActiva.totalDatafono = Math.round(((sesionActiva.totalDatafono || 0) + m) * 100) / 100;
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function registrarIngresoBar(monto, metodo) {
  const m = Number(monto || 0);
  if (!sesionActiva || m <= 0) return;

  sesionActiva.totalPagado = Math.round(((sesionActiva.totalPagado || 0) + m) * 100) / 100;
  if (metodo === 'Efectivo') {
    sesionActiva.recaudadoEfectivoBar = Math.round(((sesionActiva.recaudadoEfectivoBar || 0) + m) * 100) / 100;
    sesionActiva.totalEfectivo = Math.round(((sesionActiva.totalEfectivo || 0) + m) * 100) / 100;
  } else if (metodo === 'Transferencia') {
    sesionActiva.recaudadoTransferenciaBar = Math.round(((sesionActiva.recaudadoTransferenciaBar || 0) + m) * 100) / 100;
    sesionActiva.totalTransferencia = Math.round(((sesionActiva.totalTransferencia || 0) + m) * 100) / 100;
  } else {
    sesionActiva.recaudadoDatafonoBar = Math.round(((sesionActiva.recaudadoDatafonoBar || 0) + m) * 100) / 100;
    sesionActiva.totalDatafono = Math.round(((sesionActiva.totalDatafono || 0) + m) * 100) / 100;
  }

  guardarStorage('sesion_activa', sesionActiva);
  actualizarIndicadoresCajaHeader();
}

function cuadrarExactoCaja(tipo) {
  if (!sesionActiva) return;
  if (tipo === 'hospedaje') {
    const fBaseHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
    const recHosp = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
    const inpHosp = document.getElementById('cierre-fisico-hospedaje');
    if (inpHosp) inpHosp.value = (fBaseHosp + recHosp).toFixed(2);
  } else if (tipo === 'bar') {
    const fBaseBar = Number(configCajas?.fondoFijoBar || 50.00);
    const recBar = Number(sesionActiva.recaudadoEfectivoBar || 0);
    const inpBar = document.getElementById('cierre-fisico-bar');
    if (inpBar) inpBar.value = (fBaseBar + recBar).toFixed(2);
  }
  recalcularCuadraturaCierre();
}

function recalcularCuadraturaCierre() {
  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const recHosp = Number(sesionActiva?.recaudadoEfectivoHospedaje || 0);
  const espHosp = fBaseHosp + recHosp;

  const fBaseBar = Number(configCajas?.fondoFijoBar || 50.00);
  const recBar = Number(sesionActiva?.recaudadoEfectivoBar || 0);
  const espBar = fBaseBar + recBar;

  const inpHosp = document.getElementById('cierre-fisico-hospedaje');
  const inpBar = document.getElementById('cierre-fisico-bar');

  const fisHosp = Math.max(0, parseFloat(inpHosp?.value) || 0);
  const fisBar = Math.max(0, parseFloat(inpBar?.value) || 0);

  const difHosp = Math.round((fisHosp - espHosp) * 100) / 100;
  const difBar = Math.round((fisBar - espBar) * 100) / 100;

  const elDifHosp = document.getElementById('cierre-dif-hospedaje');
  if (elDifHosp) {
    if (Math.abs(difHosp) < 0.01) {
      elDifHosp.className = 'font-bold text-emerald-600';
      elDifHosp.innerText = '$0.00 (Exacto)';
    } else if (difHosp > 0) {
      elDifHosp.className = 'font-bold text-amber-600';
      elDifHosp.innerText = '+$' + difHosp.toFixed(2) + ' (Sobrante)';
    } else {
      elDifHosp.className = 'font-bold text-red-600';
      elDifHosp.innerText = '-$' + Math.abs(difHosp).toFixed(2) + ' (Faltante)';
    }
  }

  const elDifBar = document.getElementById('cierre-dif-bar');
  if (elDifBar) {
    if (Math.abs(difBar) < 0.01) {
      elDifBar.className = 'font-bold text-sky-600';
      elDifBar.innerText = '$0.00 (Exacto)';
    } else if (difBar > 0) {
      elDifBar.className = 'font-bold text-amber-600';
      elDifBar.innerText = '+$' + difBar.toFixed(2) + ' (Sobrante)';
    } else {
      elDifBar.className = 'font-bold text-red-600';
      elDifBar.innerText = '-$' + Math.abs(difBar).toFixed(2) + ' (Faltante)';
    }
  }

  const retiroHosp = Math.max(0, Math.round((fisHosp - fBaseHosp) * 100) / 100);
  const quedanHosp = Math.min(fisHosp, fBaseHosp);

  const retiroBar = Math.max(0, Math.round((fisBar - fBaseBar) * 100) / 100);
  const quedanBar = Math.min(fisBar, fBaseBar);

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('cierre-retiro-hospedaje', '$' + retiroHosp.toFixed(2));
  setT('cierre-quedan-hospedaje', '$' + quedanHosp.toFixed(2));
  setT('cierre-retiro-bar', '$' + retiroBar.toFixed(2));
  setT('cierre-quedan-bar', '$' + quedanBar.toFixed(2));

  const totalRetiroAdmin = Math.round((retiroHosp + retiroBar) * 100) / 100;
  const totalFondosQuedan = Math.round((quedanHosp + quedanBar) * 100) / 100;
  setT('cierre-total-retiro-admin', '$' + totalRetiroAdmin.toFixed(2));
  setT('cierre-total-fondos-quedan', '$' + totalFondosQuedan.toFixed(2));

  const totalBancos = Number(sesionActiva?.totalTransferencia || 0) + Number(sesionActiva?.totalDatafono || 0);
  setT('cierre-total-bancos', '$' + totalBancos.toFixed(2));
}

/* ==========================================================================
   RETIRO DE DINERO GERENCIAL (ADMINISTRADORA: CAJA HOTEL Y CAJA BAR)
   ========================================================================== */

function abrirModalRetirarDinero() {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) {
    UIModal.aviso({
      titulo: 'Acceso Exclusivo de Administración',
      mensaje: 'Solo la Administradora puede registrar retiros de dinero de las cajas.',
      tipo: 'alerta'
    });
    return;
  }
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Sin Sesión Activa',
      mensaje: 'Debe iniciar sesión con PIN para gestionar retiros de caja.',
      tipo: 'alerta'
    });
    return;
  }

  const inpH = document.getElementById('retiro-monto-hotel');
  const inpB = document.getElementById('retiro-monto-bar');
  const inpO = document.getElementById('retiro-obs');
  if (inpH) inpH.value = '';
  if (inpB) inpB.value = '';
  if (inpO) inpO.value = '';

  actualizarPreviewRetiroDinero();
  renderListaRetirosSesion();

  document.getElementById('modal-retirar-dinero')?.classList.remove('hidden');
  setTimeout(() => inpH?.focus(), 100);
}

function cerrarModalRetirarDinero() {
  document.getElementById('modal-retirar-dinero')?.classList.add('hidden');
}

function llenarRetiroRecaudado(caja) {
  if (!sesionActiva) return;
  if (caja === 'hotel') {
    const rec = Math.max(0, Number(sesionActiva.recaudadoEfectivoHospedaje || 0));
    const inp = document.getElementById('retiro-monto-hotel');
    if (inp) inp.value = rec > 0 ? rec.toFixed(2) : '';
  } else if (caja === 'bar') {
    const rec = Math.max(0, Number(sesionActiva.recaudadoEfectivoBar || 0));
    const inp = document.getElementById('retiro-monto-bar');
    if (inp) inp.value = rec > 0 ? rec.toFixed(2) : '';
  }
  actualizarPreviewRetiroDinero();
}

function actualizarPreviewRetiroDinero() {
  const fHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBar = Number(configCajas?.fondoFijoBar || 50.00);
  const recHosp = Number(sesionActiva?.recaudadoEfectivoHospedaje || 0);
  const recBar = Number(sesionActiva?.recaudadoEfectivoBar || 0);
  const dispHosp = Math.round((fHosp + recHosp) * 100) / 100;
  const dispBar = Math.round((fBar + recBar) * 100) / 100;

  const valH = Math.max(0, Math.round((parseFloat(document.getElementById('retiro-monto-hotel')?.value) || 0) * 100) / 100);
  const valB = Math.max(0, Math.round((parseFloat(document.getElementById('retiro-monto-bar')?.value) || 0) * 100) / 100);
  const totalRet = Math.round((valH + valB) * 100) / 100;
  const quedaH = Math.round((dispHosp - valH) * 100) / 100;
  const quedaB = Math.round((dispBar - valB) * 100) / 100;

  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
  setT('retiro-disp-hotel', '$' + dispHosp.toFixed(2));
  setT('retiro-rec-hotel', (recHosp < 0 ? '-$' : '+$') + Math.abs(recHosp).toFixed(2));
  setT('retiro-disp-bar', '$' + dispBar.toFixed(2));
  setT('retiro-rec-bar', (recBar < 0 ? '-$' : '+$') + Math.abs(recBar).toFixed(2));
  setT('retiro-total-preview', '$' + totalRet.toFixed(2));

  const elQH = document.getElementById('retiro-queda-hotel');
  if (elQH) {
    elQH.innerText = (quedaH < 0 ? '-$' : '$') + Math.abs(quedaH).toFixed(2);
    elQH.className = quedaH < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-emerald-400';
  }
  const elQB = document.getElementById('retiro-queda-bar');
  if (elQB) {
    elQB.innerText = (quedaB < 0 ? '-$' : '$') + Math.abs(quedaB).toFixed(2);
    elQB.className = quedaB < 0 ? 'font-mono font-bold text-rose-400' : 'font-mono font-bold text-sky-400';
  }

  const errEl = document.getElementById('retiro-error-msg');
  if (errEl) {
    if (valH > dispHosp + 0.001) {
      errEl.innerText = `No puede retirar $${valH.toFixed(2)} de Caja Hotel: solo hay $${dispHosp.toFixed(2)} disponibles.`;
      errEl.classList.remove('hidden');
    } else if (valB > dispBar + 0.001) {
      errEl.innerText = `No puede retirar $${valB.toFixed(2)} de Caja Bar: solo hay $${dispBar.toFixed(2)} disponibles.`;
      errEl.classList.remove('hidden');
    } else {
      errEl.innerText = '';
      errEl.classList.add('hidden');
    }
  }
}

function renderListaRetirosSesion() {
  const wrap = document.getElementById('retiro-historial-wrap');
  const cont = document.getElementById('lista-retiros-sesion');
  if (!wrap || !cont) return;
  const lista = Array.isArray(sesionActiva?.retirosAdmin) ? sesionActiva.retirosAdmin : [];
  wrap.classList.toggle('hidden', lista.length === 0);
  if (lista.length === 0) {
    cont.innerHTML = '';
    return;
  }
  cont.innerHTML = lista.slice().reverse().map(r => {
    const partes = [];
    if (Number(r.montoHotel || 0) > 0) partes.push(`Hotel: $${Number(r.montoHotel).toFixed(2)}`);
    if (Number(r.montoBar || 0) > 0) partes.push(`Bar: $${Number(r.montoBar).toFixed(2)}`);
    return `
      <div class="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-[11px]">
        <div class="min-w-0">
          <strong class="text-[#f3dfae] font-mono">-$${Number(r.total || 0).toFixed(2)}</strong>
          <span class="text-slate-300 ml-1.5">${partes.join(' · ')}</span>
          ${r.nota ? `<span class="text-slate-400 block text-[10px] truncate">${r.nota}</span>` : ''}
        </div>
        <span class="font-mono text-[10px] text-slate-400 shrink-0">${r.hora || ''}</span>
      </div>
    `;
  }).join('');
}

function confirmarRetiroDineroAdmin(valoresDirectos = null) {
  if (typeof esUsuarioAdministradora === 'function' && !esUsuarioAdministradora()) return null;
  if (!sesionActiva || !sesionActiva.empleado) return null;

  const rawH = valoresDirectos && valoresDirectos.montoHotel !== undefined
    ? valoresDirectos.montoHotel
    : document.getElementById('retiro-monto-hotel')?.value;
  const rawB = valoresDirectos && valoresDirectos.montoBar !== undefined
    ? valoresDirectos.montoBar
    : document.getElementById('retiro-monto-bar')?.value;
  const notaRaw = valoresDirectos && valoresDirectos.nota !== undefined
    ? valoresDirectos.nota
    : (document.getElementById('retiro-obs')?.value || '');

  const montoHotel = Math.round((parseFloat(rawH) || 0) * 100) / 100;
  const montoBar = Math.round((parseFloat(rawB) || 0) * 100) / 100;
  const nota = String(notaRaw || '').replace(/[<>]/g, '').trim();

  if (montoHotel < 0 || montoBar < 0 || (montoHotel <= 0 && montoBar <= 0)) {
    UIModal.aviso({
      titulo: 'Cantidad Requerida',
      mensaje: 'Ingrese un monto mayor a $0.00 en Caja Hotel, Caja Bar o en ambas cajas.',
      tipo: 'alerta'
    });
    return null;
  }

  const fHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBar = Number(configCajas?.fondoFijoBar || 50.00);
  const dispHosp = Math.round((fHosp + Number(sesionActiva.recaudadoEfectivoHospedaje || 0)) * 100) / 100;
  const dispBar = Math.round((fBar + Number(sesionActiva.recaudadoEfectivoBar || 0)) * 100) / 100;

  if (montoHotel > dispHosp + 0.001) {
    UIModal.aviso({
      titulo: 'Fondos Insuficientes en Caja Hotel',
      mensaje: `No puede retirar $${montoHotel.toFixed(2)} de Caja Hotel. Disponible actual: $${dispHosp.toFixed(2)}.`,
      tipo: 'alerta'
    });
    return null;
  }
  if (montoBar > dispBar + 0.001) {
    UIModal.aviso({
      titulo: 'Fondos Insuficientes en Caja Bar',
      mensaje: `No puede retirar $${montoBar.toFixed(2)} de Caja Bar. Disponible actual: $${dispBar.toFixed(2)}.`,
      tipo: 'alerta'
    });
    return null;
  }

  if (montoHotel > 0) registrarEgresoHospedaje(montoHotel);
  if (montoBar > 0) registrarEgresoBar(montoBar);

  const total = Math.round((montoHotel + montoBar) * 100) / 100;
  const ahora = new Date();
  const horaStr = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(ahora);
  const fechaStr = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahora) : FECHA_HOY;
  const operador = sesionActiva.empleado.nombre || 'Administradora';

  const registroRetiro = {
    id: 'RET-' + Date.now().toString(36),
    fecha: fechaStr,
    hora: horaStr,
    montoHotel,
    montoBar,
    total,
    nota,
    operador
  };

  if (!Array.isArray(sesionActiva.retirosAdmin)) sesionActiva.retirosAdmin = [];
  sesionActiva.retirosAdmin.push(registroRetiro);

  const partes = [];
  if (montoHotel > 0) partes.push(`Caja Hotel -$${montoHotel.toFixed(2)}`);
  if (montoBar > 0) partes.push(`Caja Bar -$${montoBar.toFixed(2)}`);
  const desc = `Retiro de caja: ${partes.join(' · ')} (Total $${total.toFixed(2)})${nota ? ' · ' + nota : ''}`;

  if (typeof registrarAccion === 'function') {
    registrarAccion('RETIRO CAJA', desc, null, { retiroHotel: montoHotel, retiroBar: montoBar });
  }
  guardarStorage('sesion_activa', sesionActiva, true);
  actualizarIndicadoresCajaHeader();

  cerrarModalRetirarDinero();
  UIModal.aviso({
    titulo: 'Retiro de Dinero Registrado',
    subtitulo: `Total retirado: $${total.toFixed(2)} USD`,
    mensaje: desc,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Retirado de Caja Hotel', valor: '$' + montoHotel.toFixed(2) },
      { etiqueta: 'Retirado de Caja Bar', valor: '$' + montoBar.toFixed(2) },
      { etiqueta: 'Queda en Caja Hotel', valor: '$' + Math.round((dispHosp - montoHotel) * 100 / 100).toFixed(2) },
      { etiqueta: 'Queda en Caja Bar', valor: '$' + Math.round((dispBar - montoBar) * 100 / 100).toFixed(2) }
    ]
  });
  return registroRetiro;
}
