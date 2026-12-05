/* ==========================================================================
   HOTEL NORTE — MONITOR MÓVIL EJECUTIVO DE SOLO LECTURA (PWA iPhone/Android)
   Archivo: src/modules/mobile/mobile-readonly.js
   ========================================================================== */

(function () {
  const MOBILE_VIEW_ID = 'hn-mobile-readonly-root';
  const NOTIF_STORAGE_KEY = 'hn_mob_last_notif_state_v1';
  let _tabMovilActiva = 'rentadas';
  let _ultimoHashNotif = '';
  let _ultimoRenderFirma = '';
  let _swReg = null;
  let _audioCtxMovil = null;
  let _ultimosIdsVentasMovil = null;
  let _ultimasHabsMapaMovil = null;
  let _ultimasReservasSetMovil = null;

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

  function desbloquearAudioMovil() {
    if (typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      if (!_audioCtxMovil) _audioCtxMovil = new AudioCtor();
      if (_audioCtxMovil.state === 'suspended' && typeof _audioCtxMovil.resume === 'function') {
        _audioCtxMovil.resume().catch(() => {});
      }
      return _audioCtxMovil;
    } catch (_) {
      return null;
    }
  }

  function sonarCampanaNotifMovil() {
    const ctx = desbloquearAudioMovil();
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const tocarNota = (freq, startOffset, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.02);
      };
      tocarNota(784, 0, 0.16);
      tocarNota(1046.5, 0.14, 0.24);
    } catch (_) {}
  }

  async function mostrarNotificacionNativa(titulo, cuerpo) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
    const opts = {
      body: cuerpo,
      icon: './assets/img/hotel-norte-icon-192.png',
      badge: './assets/img/hotel-norte-icon-192.png',
      tag: 'hn-alerta-' + Date.now(),
      renotify: true
    };
    if (_swReg && typeof _swReg.showNotification === 'function') {
      try {
        await _swReg.showNotification(titulo, opts);
        return true;
      } catch (_) {
        try {
          await _swReg.showNotification(titulo, { body: cuerpo, tag: opts.tag });
          return true;
        } catch (__) {}
      }
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, rej) => setTimeout(() => rej(new Error('sw-timeout')), 1500))
        ]);
        if (reg && typeof reg.showNotification === 'function') {
          _swReg = reg;
          await reg.showNotification(titulo, opts);
          return true;
        }
      } catch (_) {}
      try {
        if (navigator.serviceWorker.controller && typeof navigator.serviceWorker.controller.postMessage === 'function') {
          navigator.serviceWorker.controller.postMessage({ type: 'HN_SHOW_NOTIFICATION', title: titulo, body: cuerpo });
        }
      } catch (_) {}
    }
    try {
      new Notification(titulo, { body: cuerpo, icon: './assets/img/hotel-norte-icon-192.png' });
      return true;
    } catch (_) {
      try {
        new Notification(titulo, { body: cuerpo });
        return true;
      } catch (__) {}
    }
    return false;
  }

  async function solicitarPermisoNotificacionesMovil() {
    desbloquearAudioMovil();
    if (typeof Notification === 'undefined') {
      mostrarToastMovil('En iPhone: pulsa Compartir → "Añadir a pantalla de inicio" y abre la app desde ahí.');
      return;
    }
    try {
      const res = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      actualizarBotonNotifMovil();
      if (res === 'granted') {
        sonarCampanaNotifMovil();
        const okNativa = await mostrarNotificacionNativa(
          'Hotel Norte · Alertas Activas',
          'Recibirás alertas en vivo de habitaciones, ventas del bar y reservas.'
        );
        const esIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
        if (okNativa) {
          mostrarToastMovil('Alertas ON', 'Notificaciones activadas con sonido y banner en vivo.');
        } else if (esIOS) {
          mostrarToastMovil('Alertas en vivo activadas', 'Con el monitor abierto sonarán las alertas al instante. (iPhone bloquea alertas con pantalla apagada).');
        } else {
          mostrarToastMovil('Alertas en vivo activadas', 'Se mostrarán alertas con sonido dentro de la app.');
        }
      } else {
        mostrarToastMovil('Permiso bloqueado', 'Activa las notificaciones para Hotel Norte en Ajustes del navegador o del teléfono.');
      }
    } catch (e) {
      mostrarToastMovil('Añade a Pantalla de Inicio', 'En iPhone, abre esta app desde Pantalla de Inicio para activar alertas.');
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

  function mostrarToastMovil(titulo, cuerpo = '') {
    let toast = document.getElementById('hn-mob-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'hn-mob-toast';
      toast.className = 'fixed top-3 left-3 right-3 z-[220] bg-[#0f1a33]/95 backdrop-blur-md text-white border border-[#d4b06a]/80 rounded-2xl px-4 py-3 shadow-2xl transition-all duration-300 cursor-pointer';
      toast.onclick = () => { toast.style.opacity = '0'; toast.style.pointerEvents = 'none'; };
      if (document.body) document.body.appendChild(toast);
    }
    toast.innerHTML = cuerpo
      ? `<div class="flex items-start gap-2.5"><span class="text-base leading-none shrink-0">🔔</span><div class="min-w-0 flex-1"><div class="text-xs font-extrabold text-[#f3dfae] truncate">${escMob(titulo)}</div><div class="text-[11px] text-slate-200 leading-snug mt-0.5">${escMob(cuerpo)}</div></div></div>`
      : `<div class="text-xs font-semibold text-white">${escMob(titulo)}</div>`;
    toast.style.opacity = '1';
    toast.style.pointerEvents = 'auto';
    clearTimeout(window._hnMobToastTimer);
    window._hnMobToastTimer = setTimeout(() => {
      if (toast) {
        toast.style.opacity = '0';
        toast.style.pointerEvents = 'none';
      }
    }, 6000);
  }

  function emitirAlertaCambioMovil(titulo, cuerpo) {
    mostrarToastMovil(titulo, cuerpo);
    sonarCampanaNotifMovil();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([150, 70, 150]); } catch (_) {}
    }
    mostrarNotificacionNativa(titulo, cuerpo);
  }

  function leerEstadoNotifPersistido(hoy) {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(NOTIF_STORAGE_KEY) : null;
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.fecha !== hoy) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function guardarEstadoNotifPersistido(hoy, estado) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify({
        fecha: hoy,
        firma: estado.firma,
        ventaIds: estado.ventaIds,
        habKeys: estado.habKeys,
        reservaKeys: estado.reservaKeys
      }));
    } catch (_) {}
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

  function verificarNuevosEventosMovil() {
    if (!esDispositivoMovil()) return;
    const modalGoogle = document.getElementById('pantalla-google-auth');
    if (modalGoogle && !modalGoogle.classList.contains('hidden')) return;
    const bridge = typeof window !== 'undefined' ? window.HotelNorteFirestore : null;
    if (bridge && typeof bridge.estaListo === 'function' && !bridge.estaListo()) return;

    const hoy = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : new Date().toISOString().slice(0, 10);
    const { ocupadasHoy, reservadas, ventasHoy } = obtenerEstadoDiaMovil(hoy);
    const idsVentasArr = ventasHoy.map(v => String(v.id));
    const habKeysArr = ocupadasHoy.map(h => `${h.numero}:${h.huesped?.nombre || ''}`);
    const reservaKeysArr = reservadas.map(h => `${h.numero}:${h.huesped?.nombre || ''}`);
    const firma = construirFirmaEventosMovil();

    if (!_ultimoHashNotif) {
      const prevPersistido = leerEstadoNotifPersistido(hoy);
      if (prevPersistido) {
        _ultimoHashNotif = prevPersistido.firma || '';
        _ultimosIdsVentasMovil = new Set(prevPersistido.ventaIds || []);
        _ultimasHabsMapaMovil = new Set(prevPersistido.habKeys || []);
        _ultimasReservasSetMovil = new Set(prevPersistido.reservaKeys || []);
      } else {
        _ultimoHashNotif = firma;
        _ultimosIdsVentasMovil = new Set(idsVentasArr);
        _ultimasHabsMapaMovil = new Set(habKeysArr);
        _ultimasReservasSetMovil = new Set(reservaKeysArr);
        guardarEstadoNotifPersistido(hoy, { firma, ventaIds: idsVentasArr, habKeys: habKeysArr, reservaKeys: reservaKeysArr });
        return;
      }
    }

    const nuevaVenta = ventasHoy.find(v => !_ultimosIdsVentasMovil.has(String(v.id)));
    const nuevaHab = ocupadasHoy.find(h => !_ultimasHabsMapaMovil.has(`${h.numero}:${h.huesped?.nombre || ''}`));
    const nuevaReserva = reservadas.find(h => !_ultimasReservasSetMovil.has(`${h.numero}:${h.huesped?.nombre || ''}`));

    _ultimosIdsVentasMovil = new Set(idsVentasArr);
    _ultimasHabsMapaMovil = new Set(habKeysArr);
    _ultimasReservasSetMovil = new Set(reservaKeysArr);

    if (firma !== _ultimoHashNotif) {
      _ultimoHashNotif = firma;
      guardarEstadoNotifPersistido(hoy, { firma, ventaIds: idsVentasArr, habKeys: habKeysArr, reservaKeys: reservaKeysArr });

      if (nuevaVenta) {
        emitirAlertaCambioMovil(
          `Hotel Norte · Venta Bar ($${Number(nuevaVenta.total || 0).toFixed(2)})`,
          `${Number(nuevaVenta.cantidad || 1)}× ${nuevaVenta.productoNombre || 'Producto'} · ${nuevaVenta.destino || nuevaVenta.metodoPago || 'Efectivo'} (${nuevaVenta.registradoPor || 'Recepción'} · ${nuevaVenta.hora || ''})`
        );
        return;
      }
      if (nuevaHab) {
        emitirAlertaCambioMovil(
          `Hotel Norte · Hab #${nuevaHab.numero} ($${Number(nuevaHab.pagado || 0).toFixed(2)})`,
          `${nuevaHab.huesped?.nombre || 'Huésped'} · ${nuevaHab.registradoPor || 'Recepción'} (${nuevaHab.horaEntrada || ''})`
        );
        return;
      }
      if (nuevaReserva) {
        emitirAlertaCambioMovil(
          `Hotel Norte · Nueva Reserva Hab #${nuevaReserva.numero}`,
          `${nuevaReserva.huesped?.nombre || 'Reserva'} · Hasta ${nuevaReserva.fechaSalida || hoy}`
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

    const modalGoogle = document.getElementById('pantalla-google-auth');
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
    const desbloquearEnGesto = () => { desbloquearAudioMovil(); };
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('touchstart', desbloquearEnGesto, { passive: true, once: true });
      document.addEventListener('click', desbloquearEnGesto, { passive: true, once: true });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          verificarNuevosEventosMovil();
          renderVistaMovilSoloLectura(false);
        }
      });
    }
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        verificarNuevosEventosMovil();
        renderVistaMovilSoloLectura(true);
        setInterval(() => {
          verificarNuevosEventosMovil();
          renderVistaMovilSoloLectura(false);
        }, 2500);
      }, 600);
    });
  }
})();
