/* ==========================================================================
   HOTEL NORTE — MONITOR MÓVIL EJECUTIVO DE SOLO LECTURA (PWA iPhone/Android)
   Archivo: src/modules/mobile/mobile-readonly.js
   ========================================================================== */

(function () {
  const MOBILE_VIEW_ID = 'hn-mobile-readonly-root';
  let _tabMovilActiva = 'rentadas';
  let _ultimoHashNotif = '';
  let _ultimoRenderFirma = '';
  let _swReg = null;

  function esDispositivoMovil() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = String(navigator.userAgent || '');
    const esUA = /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const esPantallaChica = window.innerWidth > 0 && window.innerWidth <= 768;
    return esUA || esPantallaChica;
  }

  function escMob(txt) {
    return String(txt || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function registrarServiceWorkerMovil() {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        _swReg = reg;
      }).catch(() => {});
    }
  }

  async function mostrarNotificacionNativa(titulo, cuerpo) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      if (_swReg && typeof _swReg.showNotification === 'function') {
        await _swReg.showNotification(titulo, { body: cuerpo, icon: './assets/img/empleados/rosita.jpg' });
        return;
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(titulo, { body: cuerpo, icon: './assets/img/empleados/rosita.jpg' });
          return;
        }
      }
      new Notification(titulo, { body: cuerpo });
    } catch (_) {}
  }

  async function solicitarPermisoNotificacionesMovil() {
    if (typeof Notification === 'undefined') {
      mostrarToastMovil('En iPhone: pulsa Compartir → "Añadir a pantalla de inicio" y abre la app desde ahí.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      actualizarBotonNotifMovil();
      if (res === 'granted') {
        mostrarToastMovil('Alertas activadas. Recibirás notificaciones en vivo.');
        mostrarNotificacionNativa('Hotel Norte · Monitor Activo', 'Recibirás alertas de habitaciones, ventas del bar, reservas y cobros.');
      } else {
        mostrarToastMovil('Permiso de notificaciones denegado en el navegador.');
      }
    } catch (e) {
      mostrarToastMovil('Para alertas en iPhone, añade esta página a tu Pantalla de Inicio.');
    }
  }

  function actualizarBotonNotifMovil() {
    const btn = document.getElementById('hn-mob-btn-notif');
    if (!btn) return;
    const perm = typeof Notification !== 'undefined' ? Notification.permission : 'default';
    if (perm === 'granted') {
      btn.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>Alertas ON</span>';
      btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/80 text-emerald-300 text-[11px] font-bold border border-emerald-500/40 shadow-sm';
    } else {
      btn.innerHTML = '<span>🔔 Activar</span>';
      btn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-200 text-[11px] font-bold border border-amber-400/50 shadow-sm';
    }
  }

  function mostrarToastMovil(texto) {
    let toast = document.getElementById('hn-mob-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'hn-mob-toast';
      toast.className = 'fixed bottom-5 left-4 right-4 z-[220] bg-slate-900/95 backdrop-blur-md text-white border border-[#d4b06a]/60 rounded-2xl px-4 py-3 text-xs font-semibold shadow-2xl transition-opacity duration-300';
      document.body.appendChild(toast);
    }
    toast.innerText = texto;
    toast.style.opacity = '1';
    clearTimeout(window._hnMobToastTimer);
    window._hnMobToastTimer = setTimeout(() => {
      if (toast) toast.style.opacity = '0';
    }, 4500);
  }

  function emitirAlertaCambioMovil(titulo, cuerpo) {
    mostrarToastMovil(`${titulo}: ${cuerpo}`);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([120, 60, 120]); } catch (_) {}
    }
    mostrarNotificacionNativa(titulo, cuerpo);
  }

  function esHabitacionLlegadaHoyMovil(h, hoy) {
    if (!h || h.estado !== 'ocupada') return false;
    if (h.esContinuacionEstancia === true) return false;
    if (h.fechaIngreso && String(h.fechaIngreso).slice(0, 10) !== hoy) return false;
    return true;
  }

  function calcularPagoSoloHotelMovil(obj) {
    const pagBruto = Math.max(0, Number(obj?.pagado || 0));
    const barPagado = Array.isArray(obj?.cargosBar)
      ? obj.cargosBar.reduce((s, c) => {
          if (!c || c.estadoPago !== 'pagado') return s;
          const val = Number(c.montoPagado !== undefined ? c.montoPagado : c.total) || 0;
          return s + Math.max(0, val);
        }, 0)
      : 0;
    return Math.max(0, Math.round((pagBruto - barPagado) * 100) / 100);
  }

  function obtenerEstadoDiaMovil(hoy) {
    const habs = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(hoy) : [];
    const ocupadasHoy = habs.filter(h => esHabitacionLlegadaHoyMovil(h, hoy));
    const todasOcupadas = habs.filter(h => h && h.estado === 'ocupada');
    const reservadas = habs.filter(h => h && h.estado === 'reservada');
    const ventasHoy = (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar))
      ? ventasBar
          .filter(v => v && String(v.fecha || '').slice(0, 10) === hoy)
          .slice()
          .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
      : [];
    const totalBarHoy = ventasHoy.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
    const totalHotelHoy = ocupadasHoy.reduce((acc, h) => acc + calcularPagoSoloHotelMovil(h), 0)
      + habs.reduce((acc, h) => {
          if (!Array.isArray(h?.estanciasPasadas)) return acc;
          return acc + h.estanciasPasadas.reduce((a, e) => {
            if (!e) return a;
            if (e.fechaIngreso && String(e.fechaIngreso).slice(0, 10) !== hoy) return a;
            return a + calcularPagoSoloHotelMovil(e);
          }, 0);
        }, 0);
    const totalDebitoHoy = todasOcupadas.reduce((acc, h) => acc + (Number(h.debito) || 0), 0);
    return { habs, ocupadasHoy, reservadas, ventasHoy, totalBarHoy, totalHotelHoy, totalDebitoHoy };
  }

  function construirFirmaEventosMovil() {
    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const { ocupadasHoy, reservadas, ventasHoy, totalHotelHoy, totalDebitoHoy } = obtenerEstadoDiaMovil(hoy);
    const ocupadas = ocupadasHoy.map(h => `${h.numero}:${h.huesped?.nombre || ''}:${h.pagado || 0}:${h.debito || 0}`).join(',');
    const reservadasSig = reservadas.map(h => `${h.numero}:${h.huesped?.nombre || ''}`).join(',');
    const ventas = ventasHoy.map(v => `${v.id}:${v.total}:${v.estadoPago || ''}`).join(',');
    const logTop = (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.accionesLog) && sesionActiva.accionesLog[0])
      ? `${sesionActiva.accionesLog[0].hora}|${sesionActiva.accionesLog[0].tipo}|${sesionActiva.accionesLog[0].detalle}`
      : '';
    return `${ocupadas}||${reservadasSig}||${ventas}||${totalHotelHoy.toFixed(2)}||${totalDebitoHoy.toFixed(2)}||${logTop}`;
  }

  let _ultimosIdsVentasMovil = null;

  function verificarNuevosEventosMovil() {
    if (!esDispositivoMovil()) return;
    const modalGoogle = document.getElementById('modal-auth-google');
    if (modalGoogle && !modalGoogle.classList.contains('hidden')) return;

    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const { ventasHoy } = obtenerEstadoDiaMovil(hoy);
    const idsVentasSet = new Set(ventasHoy.map(v => String(v.id)));
    if (_ultimosIdsVentasMovil === null) {
      _ultimosIdsVentasMovil = idsVentasSet;
    }
    const nuevaVenta = ventasHoy.find(v => !_ultimosIdsVentasMovil.has(String(v.id)));
    _ultimosIdsVentasMovil = idsVentasSet;

    const firma = construirFirmaEventosMovil();
    if (!_ultimoHashNotif) {
      _ultimoHashNotif = firma;
      return;
    }
    if (firma !== _ultimoHashNotif) {
      _ultimoHashNotif = firma;
      if (nuevaVenta) {
        emitirAlertaCambioMovil(
          `Hotel Norte · Venta Bar ($${Number(nuevaVenta.total || 0).toFixed(2)})`,
          `${Number(nuevaVenta.cantidad || 1)}× ${nuevaVenta.productoNombre || 'Producto'} · ${nuevaVenta.destino || nuevaVenta.metodoPago || 'Efectivo'} (${nuevaVenta.registradoPor || 'Recepción'} · ${nuevaVenta.hora || ''})`
        );
        return;
      }
      const log = (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.accionesLog))
        ? sesionActiva.accionesLog
        : [];
      const ultimo = log[0];
      if (ultimo) {
        emitirAlertaCambioMovil(
          `Hotel Norte · ${ultimo.tipo || 'Actualización'}`,
          `${ultimo.detalle || ''} (${ultimo.operador || 'Recepción'} · ${ultimo.hora || ''})`
        );
      } else {
        emitirAlertaCambioMovil('Hotel Norte · Nuevo Movimiento', 'Se registró una actualización en habitaciones, reservas o ventas.');
      }
    }
  }

  function cambiarTabMovil(tab) {
    _tabMovilActiva = tab;
    _ultimoRenderFirma = '';
    renderVistaMovilSoloLectura(true);
  }

  function renderVistaMovilSoloLectura(forzar = false) {
    if (!esDispositivoMovil()) return;
    if (typeof document === 'undefined' || !document.body) return;

    const modalGoogle = document.getElementById('modal-auth-google');
    const googleAbierto = Boolean(modalGoogle && !modalGoogle.classList.contains('hidden'));
    const pinModal = document.getElementById('pantalla-login');
    if (pinModal && !googleAbierto) pinModal.classList.add('hidden');

    let root = document.getElementById(MOBILE_VIEW_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = MOBILE_VIEW_ID;
      root.className = 'fixed inset-0 z-[95] bg-[#080d1a] text-slate-100 flex flex-col overflow-hidden';
      document.body.appendChild(root);
    }
    root.classList.toggle('hidden', googleAbierto);
    if (googleAbierto) return;

    const firmaActual = `${_tabMovilActiva}||${construirFirmaEventosMovil()}`;
    if (!forzar && firmaActual === _ultimoRenderFirma && root.innerHTML !== '') {
      return;
    }
    _ultimoRenderFirma = firmaActual;

    const prevScrollEl = document.getElementById('hn-mob-scroll-body');
    const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;

    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const {
      ocupadasHoy: ocupadas,
      reservadas,
      ventasHoy,
      totalBarHoy,
      totalHotelHoy,
      totalDebitoHoy
    } = obtenerEstadoDiaMovil(hoy);
    const log = (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.accionesLog))
      ? sesionActiva.accionesLog.slice(0, 35)
      : [];

    let cuerpoHtml = '';
    if (_tabMovilActiva === 'rentadas') {
      cuerpoHtml = ocupadas.length === 0
        ? '<div class="rounded-2xl bg-slate-900/60 border border-slate-800 py-12 text-center text-slate-400 text-xs">No hay habitaciones rentadas hoy.</div>'
        : ocupadas.map(h => {
            const debe = Number(h.debito || 0);
            const pagSoloHotel = calcularPagoSoloHotelMovil(h);
            const bordeLat = debe > 0 ? 'border-l-amber-400' : 'border-l-emerald-400';
            return `
              <div class="rounded-2xl bg-gradient-to-br from-[#121c33] to-[#0c1426] border border-white/10 border-l-4 ${bordeLat} p-4 shadow-lg space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-baseline gap-2 min-w-0">
                    <span class="text-xl font-black font-mono text-white tracking-tight">${escMob(h.numero)}</span>
                    <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-300 truncate">${escMob(h.tipo)}</span>
                  </div>
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 font-mono text-xs font-bold text-emerald-300 shrink-0">$${pagSoloHotel.toFixed(2)}</span>
                </div>
                <div class="text-sm font-bold text-white uppercase tracking-tight truncate">${escMob(h.huesped?.nombre || 'HUÉSPED')}</div>
                <div class="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-white/5">
                  <span>${escMob(h.detallePersonas || `${h.adultos || 1} adulto(s)`)}</span>
                  <span class="font-mono text-slate-300">Hasta ${escMob(h.fechaSalida || hoy)} · ${Number(h.noches || 1)}n</span>
                </div>
                ${debe > 0 ? `<div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] font-bold text-amber-300">Saldo pendiente: $${debe.toFixed(2)}</div>` : ''}
              </div>
            `;
          }).join('');
    } else if (_tabMovilActiva === 'ventas') {
      cuerpoHtml = ventasHoy.length === 0
        ? '<div class="rounded-2xl bg-slate-900/60 border border-slate-800 py-12 text-center text-slate-400 text-xs">Sin ventas del bar registradas hoy.</div>'
        : ventasHoy.map(v => `
            <div class="rounded-2xl bg-gradient-to-br from-[#121c33] to-[#0c1426] border border-white/10 border-l-4 border-l-sky-400 p-3.5 shadow-md flex items-center justify-between gap-3">
              <div class="min-w-0 space-y-0.5">
                <div class="text-xs font-bold text-white truncate">${Number(v.cantidad || 1)}× ${escMob(v.productoNombre)}</div>
                <div class="text-[11px] text-slate-400 truncate">${escMob(v.hora)} · ${escMob(v.destino || v.metodoPago)} · ${escMob(v.registradoPor || '')}</div>
              </div>
              <span class="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-400/30 font-mono text-xs font-extrabold text-sky-300 shrink-0">$${Number(v.total || 0).toFixed(2)}</span>
            </div>
          `).join('');
    } else if (_tabMovilActiva === 'reservas') {
      cuerpoHtml = reservadas.length === 0
        ? '<div class="rounded-2xl bg-slate-900/60 border border-slate-800 py-12 text-center text-slate-400 text-xs">No hay reservas pendientes para hoy.</div>'
        : reservadas.map(h => `
            <div class="rounded-2xl bg-gradient-to-br from-[#1c1635] to-[#110e24] border border-purple-400/25 border-l-4 border-l-purple-400 p-4 shadow-lg space-y-1.5">
              <div class="flex items-center justify-between">
                <div class="flex items-baseline gap-2">
                  <span class="text-xl font-black font-mono text-white">${escMob(h.numero)}</span>
                  <span class="text-[11px] font-bold uppercase text-purple-300">${escMob(h.tipo)}</span>
                </div>
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/35 uppercase">Reserva</span>
              </div>
              <div class="text-sm font-bold text-white uppercase truncate">${escMob(h.huesped?.nombre || 'RESERVA')}</div>
              <div class="text-[11px] text-slate-300 font-mono">Hasta ${escMob(h.fechaSalida || hoy)} · ${Number(h.noches || 1)}n</div>
            </div>
          `).join('');
    } else {
      cuerpoHtml = log.length === 0
        ? '<div class="rounded-2xl bg-slate-900/60 border border-slate-800 py-12 text-center text-slate-400 text-xs">Sin movimientos recientes registrados.</div>'
        : log.map(a => `
            <div class="rounded-2xl bg-[#10192e] border border-white/10 p-3.5 space-y-1">
              <div class="flex items-center justify-between text-[10.5px]">
                <span class="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 font-bold uppercase tracking-wide">${escMob(a.tipo)}</span>
                <span class="font-mono text-slate-400">${escMob(a.hora)} · ${escMob(a.operador || '')}</span>
              </div>
              <div class="text-xs text-slate-100 leading-relaxed">${escMob(a.detalle)}</div>
            </div>
          `).join('');
    }

    const tabCls = (t) => _tabMovilActiva === t
      ? 'flex-1 py-2 text-[11px] font-bold rounded-xl bg-gradient-to-r from-[#d4b06a] to-[#b8893a] text-slate-950 shadow-md transition'
      : 'flex-1 py-2 text-[11px] font-semibold rounded-xl text-slate-300 hover:text-white transition';

    root.innerHTML = `
      <header class="bg-gradient-to-b from-[#0e172d] to-[#0a1122] border-b border-white/10 px-4 pt-4 pb-3 space-y-3 shrink-0">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f3dfae] to-[#b8893a] text-slate-950 font-black text-xs flex items-center justify-center shadow-md shrink-0">HN</div>
            <div class="min-w-0">
              <h1 class="text-sm font-extrabold text-[#f3dfae] tracking-wider uppercase truncate">Hotel Norte</h1>
              <p class="text-[10.5px] text-slate-400 font-mono truncate">${escMob(hoy)} · Solo Lectura</p>
            </div>
          </div>
          <button type="button" id="hn-mob-btn-notif" onclick="HotelNorteMobile.solicitarNotificaciones()"></button>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div class="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <span class="text-[9.5px] uppercase tracking-wider text-slate-400 block">Hotel Hoy</span>
            <strong class="text-sm font-mono font-extrabold text-emerald-400">$${totalHotelHoy.toFixed(2)}</strong>
          </div>
          <div class="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <span class="text-[9.5px] uppercase tracking-wider text-slate-400 block">Bar Hoy</span>
            <strong class="text-sm font-mono font-extrabold text-sky-300">$${totalBarHoy.toFixed(2)}</strong>
          </div>
          <div class="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <span class="text-[9.5px] uppercase tracking-wider text-slate-400 block">Por Cobrar</span>
            <strong class="text-sm font-mono font-extrabold ${totalDebitoHoy > 0 ? 'text-amber-300' : 'text-slate-400'}">$${totalDebitoHoy.toFixed(2)}</strong>
          </div>
        </div>

        <nav class="p-1 rounded-2xl bg-slate-950/80 border border-white/10 flex gap-1">
          <button type="button" onclick="HotelNorteMobile.cambiarTab('rentadas')" class="${tabCls('rentadas')}">Rentadas (${ocupadas.length})</button>
          <button type="button" onclick="HotelNorteMobile.cambiarTab('ventas')" class="${tabCls('ventas')}">Bar (${ventasHoy.length})</button>
          <button type="button" onclick="HotelNorteMobile.cambiarTab('reservas')" class="${tabCls('reservas')}">Reservas (${reservadas.length})</button>
          <button type="button" onclick="HotelNorteMobile.cambiarTab('actividad')" class="${tabCls('actividad')}">Actividad</button>
        </nav>
      </header>

      <div id="hn-mob-scroll-body" class="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-2.5 bg-[#080d1a]" style="-webkit-overflow-scrolling: touch;">
        ${cuerpoHtml}
      </div>
    `;

    const newScrollEl = document.getElementById('hn-mob-scroll-body');
    if (newScrollEl && prevScrollTop > 0) {
      newScrollEl.scrollTop = prevScrollTop;
    }
    actualizarBotonNotifMovil();
  }

  window.HotelNorteMobile = {
    esMovil: esDispositivoMovil,
    solicitarNotificaciones: solicitarPermisoNotificacionesMovil,
    cambiarTab: cambiarTabMovil,
    render: () => renderVistaMovilSoloLectura(false),
    verificarAlertas: verificarNuevosEventosMovil
  };

  if (typeof window !== 'undefined' && esDispositivoMovil()) {
    registrarServiceWorkerMovil();
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        renderVistaMovilSoloLectura(true);
        setInterval(() => {
          verificarNuevosEventosMovil();
          renderVistaMovilSoloLectura(false);
        }, 2500);
      }, 600);
    });
  }
})();
