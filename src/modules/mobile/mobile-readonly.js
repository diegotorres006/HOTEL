/* ==========================================================================
   HOTEL NORTE — MODO MÓVIL DE SOLO LECTURA Y NOTIFICACIONES EN TIEMPO REAL
   Archivo: src/modules/mobile/mobile-readonly.js
   ========================================================================== */

(function () {
  const MOBILE_VIEW_ID = 'hn-mobile-readonly-root';
  let _tabMovilActiva = 'rentadas';
  let _ultimoHashNotif = '';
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
      mostrarToastMovil('En iPhone: pulsa Compartir → "Añadir a pantalla de inicio" y abre la app desde ahí para activar alertas.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      actualizarBotonNotifMovil();
      if (res === 'granted') {
        mostrarToastMovil('Notificaciones activadas. Recibirás alertas en vivo de cada movimiento.');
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
      btn.innerText = '🔔 Alertas Activas';
      btn.className = 'px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold border border-emerald-400/50';
    } else {
      btn.innerText = '🔔 Activar Alertas';
      btn.className = 'px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold border border-amber-400/60';
    }
  }

  function mostrarToastMovil(texto) {
    let toast = document.getElementById('hn-mob-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'hn-mob-toast';
      toast.className = 'fixed bottom-4 left-4 right-4 z-[220] bg-slate-900 text-white border border-sky-400/60 rounded-xl px-4 py-3 text-xs font-semibold shadow-2xl transition-opacity duration-300';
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

  function construirFirmaEventosMovil() {
    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const habs = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(hoy) : [];
    const ocupadas = habs.filter(h => h.estado === 'ocupada').map(h => `${h.numero}:${h.huesped?.nombre || ''}:${h.pagado || 0}:${h.debito || 0}`).join(',');
    const reservadas = habs.filter(h => h.estado === 'reservada').map(h => `${h.numero}:${h.huesped?.nombre || ''}`).join(',');
    const ventas = (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar))
      ? ventasBar.filter(v => v.fecha === hoy).map(v => `${v.id}:${v.total}`).join(',')
      : '';
    const logTop = (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.accionesLog) && sesionActiva.accionesLog[0])
      ? `${sesionActiva.accionesLog[0].hora}|${sesionActiva.accionesLog[0].tipo}|${sesionActiva.accionesLog[0].detalle}`
      : '';
    return `${ocupadas}||${reservadas}||${ventas}||${logTop}`;
  }

  function verificarNuevosEventosMovil() {
    if (!esDispositivoMovil()) return;
    const modalGoogle = document.getElementById('modal-auth-google');
    if (modalGoogle && !modalGoogle.classList.contains('hidden')) return;

    const firma = construirFirmaEventosMovil();
    if (!_ultimoHashNotif) {
      _ultimoHashNotif = firma;
      return;
    }
    if (firma !== _ultimoHashNotif) {
      _ultimoHashNotif = firma;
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
    renderVistaMovilSoloLectura();
  }

  function renderVistaMovilSoloLectura() {
    if (!esDispositivoMovil()) return;
    if (typeof document === 'undefined' || !document.body) return;

    // Si aún falta el login único de Google, ocultar temporalmente el monitor para permitir iniciar sesión con Google
    const modalGoogle = document.getElementById('modal-auth-google');
    const googleAbierto = Boolean(modalGoogle && !modalGoogle.classList.contains('hidden'));
    const pinModal = document.getElementById('pantalla-login');
    if (pinModal && !googleAbierto) pinModal.classList.add('hidden');

    let root = document.getElementById(MOBILE_VIEW_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = MOBILE_VIEW_ID;
      root.className = 'fixed inset-0 z-[95] bg-[#0c1426] text-slate-100 flex flex-col overflow-hidden';
      document.body.appendChild(root);
    }
    root.classList.toggle('hidden', googleAbierto);
    if (googleAbierto) return;

    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const habs = typeof obtenerHabitacionesDia === 'function' ? obtenerHabitacionesDia(hoy) : [];
    const ocupadas = habs.filter(h => h.estado === 'ocupada');
    const reservadas = habs.filter(h => h.estado === 'reservada');
    const ventasHoy = (typeof ventasBar !== 'undefined' && Array.isArray(ventasBar))
      ? ventasBar.filter(v => v.fecha === hoy)
      : [];
    const totalBarHoy = ventasHoy.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
    const totalHotelHoy = ocupadas.reduce((acc, h) => acc + (Number(h.pagado) || 0), 0)
      + habs.reduce((acc, h) => acc + (Array.isArray(h.estanciasPasadas) ? h.estanciasPasadas.reduce((a, e) => a + (Number(e.pagado) || 0), 0) : 0), 0);
    const log = (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.accionesLog))
      ? sesionActiva.accionesLog.slice(0, 30)
      : [];

    let cuerpoHtml = '';
    if (_tabMovilActiva === 'rentadas') {
      cuerpoHtml = ocupadas.length === 0
        ? '<div class="text-center py-10 text-slate-400 text-xs">No hay habitaciones rentadas en este momento.</div>'
        : ocupadas.map(h => `
            <div class="bg-[#132342] border border-emerald-500/40 rounded-xl p-3.5 space-y-1">
              <div class="flex items-center justify-between">
                <span class="text-lg font-extrabold font-mono text-white">Hab ${escMob(h.numero)} · ${escMob(h.tipo)}</span>
                <span class="text-[11px] font-mono font-bold text-emerald-300">Pagado: $${Number(h.pagado || 0).toFixed(2)}</span>
              </div>
              <div class="text-xs font-bold text-emerald-200 uppercase">${escMob(h.huesped?.nombre || 'HUÉSPED')}</div>
              <div class="flex items-center justify-between text-[11px] text-slate-300">
                <span>${escMob(h.detallePersonas || `${h.adultos || 1} adulto(s)`)}</span>
                <span>Hasta: ${escMob(h.fechaSalida || hoy)} (${Number(h.noches || 1)}n)</span>
              </div>
              ${Number(h.debito || 0) > 0 ? `<div class="text-[11px] font-bold text-amber-300">Pendiente: $${Number(h.debito).toFixed(2)}</div>` : ''}
            </div>
          `).join('');
    } else if (_tabMovilActiva === 'ventas') {
      cuerpoHtml = `
        <div class="grid grid-cols-2 gap-2.5 mb-3">
          <div class="bg-[#132342] border border-emerald-500/40 rounded-xl p-3">
            <span class="text-[10px] uppercase text-slate-400 block">Hotel Hoy</span>
            <strong class="text-lg font-mono font-extrabold text-emerald-400">$${totalHotelHoy.toFixed(2)}</strong>
          </div>
          <div class="bg-[#132342] border border-sky-500/40 rounded-xl p-3">
            <span class="text-[10px] uppercase text-slate-400 block">Bar Hoy (${ventasHoy.length})</span>
            <strong class="text-lg font-mono font-extrabold text-sky-300">$${totalBarHoy.toFixed(2)}</strong>
          </div>
        </div>
        ${ventasHoy.length === 0
          ? '<div class="text-center py-8 text-slate-400 text-xs">Sin ventas de bar registradas hoy.</div>'
          : ventasHoy.map(v => `
              <div class="bg-[#132342] border border-slate-700 rounded-xl p-3 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-white truncate">${Number(v.cantidad || 1)}x ${escMob(v.productoNombre)}</div>
                  <div class="text-[10.5px] text-slate-400">${escMob(v.hora)} · ${escMob(v.destino || v.metodoPago)} · ${escMob(v.registradoPor || '')}</div>
                </div>
                <strong class="font-mono text-sm font-bold text-emerald-400 shrink-0">$${Number(v.total || 0).toFixed(2)}</strong>
              </div>
            `).join('')
        }
      `;
    } else if (_tabMovilActiva === 'reservas') {
      cuerpoHtml = reservadas.length === 0
        ? '<div class="text-center py-10 text-slate-400 text-xs">No hay reservas pendientes para hoy.</div>'
        : reservadas.map(h => `
            <div class="bg-[#1b1838] border border-purple-400/45 rounded-xl p-3.5 space-y-1">
              <div class="flex items-center justify-between">
                <span class="text-base font-extrabold font-mono text-white">Hab ${escMob(h.numero)} · ${escMob(h.tipo)}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-900/80 text-purple-200">RESERVA</span>
              </div>
              <div class="text-xs font-bold text-purple-200 uppercase">${escMob(h.huesped?.nombre || 'RESERVA')}</div>
              <div class="text-[11px] text-slate-300">Hasta: ${escMob(h.fechaSalida || hoy)} (${Number(h.noches || 1)}n)</div>
            </div>
          `).join('');
    } else {
      cuerpoHtml = log.length === 0
        ? '<div class="text-center py-10 text-slate-400 text-xs">Sin movimientos recientes registrados.</div>'
        : log.map(a => `
            <div class="bg-[#132342] border border-slate-700 rounded-xl p-3 space-y-0.5">
              <div class="flex items-center justify-between text-[10.5px]">
                <strong class="text-sky-300 uppercase">${escMob(a.tipo)}</strong>
                <span class="font-mono text-slate-400">${escMob(a.hora)} · ${escMob(a.operador || '')}</span>
              </div>
              <div class="text-xs text-slate-100">${escMob(a.detalle)}</div>
            </div>
          `).join('');
    }

    const tabCls = (t) => _tabMovilActiva === t
      ? 'flex-1 py-2 text-[11px] font-bold rounded-lg bg-blue-700 text-white'
      : 'flex-1 py-2 text-[11px] font-semibold rounded-lg text-slate-300 hover:bg-slate-800';

    root.innerHTML = `
      <div class="bg-[#0c1426] border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h1 class="text-sm font-extrabold text-white tracking-wide">HOTEL NORTE · ADMINISTRACIÓN MÓVIL</h1>
          <p class="text-[10.5px] text-slate-400 font-mono">${escMob(hoy)} · ${ocupadas.length} rentadas · ${reservadas.length} reservas</p>
        </div>
        <button type="button" id="hn-mob-btn-notif" onclick="HotelNorteMobile.solicitarNotificaciones()"></button>
      </div>

      <div class="px-3 py-2 bg-[#162540] border-b border-slate-800 flex gap-1.5 shrink-0">
        <button type="button" onclick="HotelNorteMobile.cambiarTab('rentadas')" class="${tabCls('rentadas')}">Rentadas (${ocupadas.length})</button>
        <button type="button" onclick="HotelNorteMobile.cambiarTab('ventas')" class="${tabCls('ventas')}">Ventas Hoy</button>
        <button type="button" onclick="HotelNorteMobile.cambiarTab('reservas')" class="${tabCls('reservas')}">Reservas (${reservadas.length})</button>
        <button type="button" onclick="HotelNorteMobile.cambiarTab('actividad')" class="${tabCls('actividad')}">Actividad</button>
      </div>

      <div class="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#0f172a]">
        ${cuerpoHtml}
      </div>

      <div class="bg-[#0c1426] border-t border-slate-800 px-4 py-2 text-center text-[10px] text-slate-400 shrink-0">
        Sesión Administradora · Solo Lectura en tiempo real
      </div>
    `;
    actualizarBotonNotifMovil();
  }

  window.HotelNorteMobile = {
    esMovil: esDispositivoMovil,
    solicitarNotificaciones: solicitarPermisoNotificacionesMovil,
    cambiarTab: cambiarTabMovil,
    render: renderVistaMovilSoloLectura,
    verificarAlertas: verificarNuevosEventosMovil
  };

  if (typeof window !== 'undefined' && esDispositivoMovil()) {
    registrarServiceWorkerMovil();
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        renderVistaMovilSoloLectura();
        setInterval(() => {
          verificarNuevosEventosMovil();
          renderVistaMovilSoloLectura();
        }, 2500);
      }, 600);
    });
  }
})();
