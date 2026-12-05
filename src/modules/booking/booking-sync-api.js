/* ==========================================================================
   HOTEL NORTE — COMUNICACIÓN Y SINCRONIZACIÓN API BOOKING.COM
   Archivo: src/modules/booking/booking-sync-api.js
   Propiedad Oficial: Hotel Norte (Booking ID: 2862226 · 35 Habitaciones)
   ========================================================================== */

const BOOKING_BRIDGE_URL = 'http://127.0.0.1:3847/api/booking';
let bookingMonitorInterval = null;
let filtroBandejaBooking = 'confirmadas';
let estadoPuenteBooking = {
  conectado: false,
  extensionDetectada: false,
  extensionVersion: null,
  ultimaSincronizacion: null
};
let _bookingSyncManualPendiente = null;

function limpiarTextoCorruptoUTF8(str) {
  if (!str) return '';
  return String(str)
    .replace(/Est\uFFFDndar/gi, 'Estándar')
    .replace(/Econ\uFFFDmica/gi, 'Económica')
    .replace(/Habitaci\uFFFDn/gi, 'Habitación')
    .replace(/Cu\uFFFDdruple/gi, 'Cuádruple')
    .replace(/Qu\uFFFDntuple/gi, 'Quíntuple')
    .replace(/Oca\uFFFDa/gi, 'Ocaña')
    .replace(/Espa\uFFFDa/gi, 'España')
    .replace(/Cebri\uFFFD/gi, 'Cebrià')
    .replace(/Fern\uFFFDndez/gi, 'Fernández')
    .replace(/Su\uFFFDrez/gi, 'Suárez')
    .replace(/Mar\uFFFDa/gi, 'María')
    .replace(/Bail\uFFFDn/gi, 'Bailón')
    .replace(/\uFFFD/g, 'ñ');
}

function emitirSonidoNotificacionBooking() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880.0, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch (e) {}
}

function esHabitacionValidaHotelNorte(habId) {
  const id = Number(habId);
  if (!Number.isFinite(id)) return false;
  // La reasignación debe validar contra el catálogo vigente (incluye
  // habitaciones agregadas o corregidas desde Administración), no únicamente
  // contra el catálogo base inicial.
  const catalogo = typeof obtenerHabitacionesConfig === 'function'
    ? obtenerHabitacionesConfig()
    : DISTRIBUCION_HOTEL_NORTE;
  return Array.isArray(catalogo) && catalogo.some(d => Number(d?.id) === id || Number(d?.numero) === id);
}

function obtenerFechasEstadiaReserva(fechaIngreso, noches = 1) {
  const fechas = [];
  const baseStr = fechaIngreso || FECHA_HOY;
  const totalNoches = Math.max(1, Math.min(30, Number(noches) || 1));
  const d = new Date(baseStr + 'T00:00:00');
  if (isNaN(d.getTime())) return [FECHA_HOY];
  for (let i = 0; i < totalNoches; i++) {
    const cur = new Date(d);
    cur.setDate(d.getDate() + i);
    fechas.push(cur.toISOString().slice(0, 10));
  }
  return fechas;
}

const BOOKING_DESTINOS_POR_ORIGEN = Object.freeze({
  7:[21,22], 8:[51,52,60,61,62], 10:[51,52,60,61,62], 12:[51,52,60,61,62],
  17:[51,52,60,61,62], 18:[51,52,60,61,62], 41:[51,52,60,61,62,18],
  43:[51,52,60,61,62,18], 45:[51,52,60,61,62,18], 46:[51,52,60,61,62,18],
  1:[13,54,12], 2:[13,54,12], 3:[13,54,12], 13:[13,54,12], 20:[13,54,12], 37:[13,54,12],
  28:[13,12], 44:[13,12], 47:[13,12], 9:[15,16], 15:[15,16], 16:[15,16], 49:[15,16], 50:[15,16],
  11:[11], 42:[53], 19:[19], 14:[14], 22:[22], 21:[21]
});

function obtenerNumeroHabitacionBooking(valor) {
  const match = String(valor ?? '').match(/\b(\d{1,2})\b/);
  return match ? Number(match[1]) : null;
}

function obtenerDestinosBooking(habSugerida) {
  const origen = obtenerNumeroHabitacionBooking(habSugerida);
  if (origen && BOOKING_DESTINOS_POR_ORIGEN[origen]) return [...BOOKING_DESTINOS_POR_ORIGEN[origen]];
  return origen && esHabitacionValidaHotelNorte(origen) ? [origen] : [];
}

function asignarHabitacionInteligenteBooking(tipoHabTexto = '', fechaIngreso = FECHA_HOY, habSugerida = null, codigoBookingActual = null, noches = 1) {
  const habsDia = obtenerHabitacionesDia(fechaIngreso || FECHA_HOY);

  const destinosMapeados = obtenerDestinosBooking(habSugerida);
  if (destinosMapeados.length) {
    for (const idCand of destinosMapeados) {
      if (!esHabitacionValidaHotelNorte(idCand)) continue;
      const h = habsDia.find(x => x.id === idCand);
      const disponible = typeof ValidadorHotelNorte !== 'undefined' && typeof ValidadorHotelNorte.verificarDisponibilidadEstadia === 'function'
        ? ValidadorHotelNorte.verificarDisponibilidadEstadia(idCand, fechaIngreso || FECHA_HOY, Math.max(1, Number(noches) || 1), codigoBookingActual)
        : Boolean(h && (h.estado === 'libre' || h.codigoBooking === codigoBookingActual));
      if (h && disponible && (h.estado === 'libre' || h.codigoBooking === codigoBookingActual)) return idCand;
    }
    return null;
  }

  if (habSugerida && esHabitacionValidaHotelNorte(habSugerida)) {
    const hSug = habsDia.find(x => x.id === Number(habSugerida));
    if (hSug && (hSug.estado === 'libre' || hSug.codigoBooking === codigoBookingActual)) {
      return Number(habSugerida);
    }
  }

  const texto = limpiarTextoCorruptoUTF8(tipoHabTexto).toLowerCase();

  const candidatos = [];
  const seccionHab = texto.split(/hab\.?\s*#/i)[1] || '';
  if (seccionHab) {
    const nums = seccionHab.match(/\b\d{1,2}\b/g);
    if (nums) {
      nums.forEach(n => {
        const idNum = parseInt(n, 10);
        if (esHabitacionValidaHotelNorte(idNum) && !candidatos.includes(idNum)) {
          candidatos.push(idNum);
        }
      });
    }
  }

  if (texto.includes('individual') || texto.includes('286222601')) {
    [56, 66, 3, 10, 51, 52].forEach(id => { if (!candidatos.includes(id)) candidatos.push(id); });
  } else if (texto.includes('triple') || texto.includes('286222606')) {
    [1, 2, 13, 20, 37, 8, 12, 54, 55, 65].forEach(id => { if (!candidatos.includes(id)) candidatos.push(id); });
  } else if (texto.includes('cuádruple') || texto.includes('cuadruple') || texto.includes('familiar')) {
    [14, 19, 64, 67, 9, 11, 15, 16].forEach(id => { if (!candidatos.includes(id)) candidatos.push(id); });
  } else {
    [18, 17, 10, 3, 51, 52, 53, 57, 58, 59, 60, 61, 62, 63, 68, 69, 8, 12].forEach(id => {
      if (!candidatos.includes(id)) candidatos.push(id);
    });
  }

  for (const idCand of candidatos) {
    const h = habsDia.find(x => x.id === idCand);
    if (h && (h.estado === 'libre' || h.codigoBooking === codigoBookingActual)) {
      return idCand;
    }
  }

  const libreCualquiera = habsDia.find(x => x.estado === 'libre' || x.codigoBooking === codigoBookingActual);
  return libreCualquiera ? libreCualquiera.id : (candidatos[0] || 18);
}

function ordenarReservasBookingCronologicamente() {
  reservasBooking.sort((a, b) => {
    const aCancel = a.estadoBooking === 'Cancelada' ? 1 : 0;
    const bCancel = b.estadoBooking === 'Cancelada' ? 1 : 0;
    if (aCancel !== bCancel) return aCancel - bCancel;

    const aRec = a.recibido ? 1 : 0;
    const bRec = b.recibido ? 1 : 0;
    if (aRec !== bRec) return aRec - bRec;

    const fa = a.fechaIngreso || '9999-12-31';
    const fb = b.fechaIngreso || '9999-12-31';
    if (fa !== fb) return fa.localeCompare(fb);

    return String(a.codigoBooking).localeCompare(String(b.codigoBooking));
  });
}

function calcularFechaSalidaReserva(r) {
  if (r && r.fechaSalida) return r.fechaSalida;
  if (!r || !r.fechaIngreso) return FECHA_HOY;
  const d = new Date(r.fechaIngreso + 'T00:00:00');
  if (isNaN(d.getTime())) return r.fechaIngreso;
  d.setDate(d.getDate() + (Number(r.noches) || 1));
  return d.toISOString().slice(0, 10);
}

function esReservaVigente(r) {
  if (!r) return false;
  const hoyStr = FECHA_HOY;
  const fIng = r.fechaIngreso || '';
  const fSal = calcularFechaSalidaReserva(r);
  if (fIng >= hoyStr) return true;
  if (fSal && fSal > hoyStr) return true;
  return false;
}

function actualizarEstadoVisualSyncBooking(texto = '', cargando = false) {
  const statusLine = document.getElementById('booking-sync-status-line');
  const timeEl = document.getElementById('booking-last-sync-time');
  const btn = document.getElementById('btn-sync-booking-ahora');
  if (statusLine && texto !== null && texto !== undefined) {
    statusLine.innerText = texto;
  }
  if (timeEl && texto) {
    timeEl.innerText = texto;
  }
  if (btn) {
    btn.disabled = Boolean(cargando);
    const spanTxt = typeof btn.querySelector === 'function' ? btn.querySelector('span') : null;
    if (spanTxt) {
      spanTxt.innerText = cargando ? 'Sincronizando...' : 'Sincronizar ahora';
    }
  }
}

function finalizarSyncManualBooking(resultado = {}) {
  const pend = _bookingSyncManualPendiente;
  if (!pend) return;
  if (pend.pingTimer) clearTimeout(pend.pingTimer);
  if (pend.timeoutTimer) clearTimeout(pend.timeoutTimer);
  _bookingSyncManualPendiente = null;

  actualizarEstadoVisualSyncBooking(
    resultado.estadoTexto || (resultado.ok ? ('Sincronizado: ' + formatHoraCompleta(new Date())) : ''),
    false
  );

  if (resultado.ok === false) {
    UIModal.aviso({
      titulo: resultado.titulo || 'No se pudo sincronizar Booking.com',
      subtitulo: resultado.subtitulo || 'Conector Booking.com · Hotel Norte',
      mensaje: resultado.mensaje || 'Verifique que Booking.com esté abierto con sesión iniciada y vuelva a intentarlo.',
      tipo: 'alerta',
      detalles: Array.isArray(resultado.detalles) ? resultado.detalles : undefined
    });
    return;
  }

  const entrantes = Array.isArray(resultado.reservas) ? resultado.reservas : [];
  if (entrantes.length > 0) {
    integrarReservasEntrantesBooking(entrantes, true);
  } else {
    sincronizarReservasEnRack(false, []);
    integrarReservasEntrantesBooking([], true);
  }
}

async function forzarSincronizacionPuenteBooking(mostrarModalFeedback = false) {
  const indEl = document.getElementById('booking-bridge-indicator');
  const timeEl = document.getElementById('booking-last-sync-time');
  const esHostLocal = typeof location !== 'undefined' &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');

  if (mostrarModalFeedback) {
    if (_bookingSyncManualPendiente) {
      if (_bookingSyncManualPendiente.pingTimer) clearTimeout(_bookingSyncManualPendiente.pingTimer);
      if (_bookingSyncManualPendiente.timeoutTimer) clearTimeout(_bookingSyncManualPendiente.timeoutTimer);
      _bookingSyncManualPendiente = null;
    }

    const requestId = 'sync_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    actualizarEstadoVisualSyncBooking('Consultando pestaña de Booking.com...', true);

    const estadoPendiente = {
      requestId,
      ackExtension: Boolean(estadoPuenteBooking.extensionDetectada),
      pingTimer: null,
      timeoutTimer: null
    };
    _bookingSyncManualPendiente = estadoPendiente;

    // 1. Verificar extensión y disparar sincronización en Booking.com
    window.postMessage({ type: 'PMS_PING_EXTENSION_BOOKING', requestId }, '*');
    window.postMessage({
      type: 'PMS_DISPARAR_AUTO_SYNC_BOOKING',
      forzar: true,
      requestId,
      motivo: 'boton_manual_pms'
    }, '*');

    // 2. Si el puente local está disponible en localhost, intentar consultarlo también
    if (esHostLocal) {
      try {
        const resp = await fetch(BOOKING_BRIDGE_URL + '/reservas', { method: 'GET' });
        if (resp.ok) {
          const data = await resp.json();
          estadoPuenteBooking.conectado = true;
          if (indEl) {
            indEl.innerText = 'CONECTADO A BOOKING.COM';
            indEl.className = 'font-mono font-bold text-emerald-600';
          }
          if (Array.isArray(data.reservas) && data.reservas.length > 0) {
            integrarReservasEntrantesBooking(data.reservas, false);
          }
        }
      } catch (e) {
        estadoPuenteBooking.conectado = false;
      }
    }

    // 3. Si la extensión no responde al ping en 1.5s, informar exactamente cómo activarla/recargarla en Chrome
    estadoPendiente.pingTimer = setTimeout(() => {
      if (_bookingSyncManualPendiente !== estadoPendiente) return;
      if (!estadoPendiente.ackExtension && !estadoPuenteBooking.extensionDetectada) {
        finalizarSyncManualBooking({
          ok: false,
          titulo: 'Extensión de Booking.com No Detectada',
          subtitulo: 'Requiere recargar la extensión en Chrome',
          mensaje: 'Esta página aún no recibe respuesta de la extensión "Hotel Norte — Conector Booking.com".\n\nPara activarla:\n1. Abra chrome://extensions en Chrome.\n2. En "Hotel Norte — Conector Booking.com" (carpeta C:\\HOTEL-NORTE\\booking_chrome_extension), pulse el botón de Recargar (↻).\n3. Recargue esta pestaña de Hotel Norte (F5) y vuelva a pulsar "Sincronizar ahora".',
          estadoTexto: 'Extensión Booking no detectada en esta pestaña'
        });
      }
    }, 1500);

    // 4. Límite máximo de espera para que Booking.com cargue su tabla de reservas
    estadoPendiente.timeoutTimer = setTimeout(() => {
      if (_bookingSyncManualPendiente !== estadoPendiente) return;
      finalizarSyncManualBooking({
        ok: false,
        titulo: 'Booking.com Tardó en Responder',
        subtitulo: 'Verifique la pestaña de Booking Extranet',
        mensaje: 'La extensión intentó leer Booking.com pero no recibió filas de reservas a tiempo.\n\nAsegúrese de tener abierta la página de Booking.com (admin.booking.com) con su sesión iniciada en la sección "Reservas" y vuelva a pulsar "Sincronizar ahora".',
        estadoTexto: 'Tiempo de espera agotado al leer Booking.com'
      });
    }, 18000);

    return;
  }

  if (!esHostLocal) {
    estadoPuenteBooking.conectado = false;
    if (indEl) {
      indEl.innerText = estadoPuenteBooking.extensionDetectada
        ? 'CONECTOR BOOKING ACTIVO'
        : 'SINCRONIZACIÓN VÍA EXTENSIÓN';
      indEl.className = 'font-mono font-bold text-sky-600';
    }
    return;
  }

  try {
    const resp = await fetch(BOOKING_BRIDGE_URL + '/reservas', { method: 'GET' });
    if (resp.ok) {
      const data = await resp.json();
      estadoPuenteBooking.conectado = true;
      if (indEl) {
        indEl.innerText = 'CONECTADO A BOOKING.COM';
        indEl.className = 'font-mono font-bold text-emerald-600';
      }
      if (timeEl) {
        timeEl.innerText = 'Sincronizado: ' + formatHoraCompleta(new Date());
      }
      if (Array.isArray(data.reservas) && data.reservas.length > 0) {
        integrarReservasEntrantesBooking(data.reservas, false);
      }
    }
  } catch (e) {
    estadoPuenteBooking.conectado = false;
    if (indEl) {
      indEl.innerText = 'CONEXIÓN VÍA EXTENSIÓN BOOKING';
      indEl.className = 'font-mono font-bold text-sky-600';
    }
  }
}

function iniciarEscuchaBookingEnTiempoReal() {
  sincronizarReservasEnRack(false, []);

  window.addEventListener('message', (event) => {
    if (!event.data || typeof event.data !== 'object') return;

    if (event.data.type === 'HOTEL_NORTE_EXTENSION_LISTA') {
      estadoPuenteBooking.extensionDetectada = true;
      estadoPuenteBooking.extensionVersion = event.data.version || '2.2';
      if (_bookingSyncManualPendiente) {
        _bookingSyncManualPendiente.ackExtension = true;
      }
      return;
    }

    if (event.data.type === 'HOTEL_NORTE_BOOKING_SYNC_RESULT') {
      estadoPuenteBooking.extensionDetectada = true;
      if (_bookingSyncManualPendiente) {
        finalizarSyncManualBooking({
          ok: event.data.ok !== false,
          titulo: event.data.titulo,
          subtitulo: event.data.subtitulo,
          mensaje: event.data.mensaje,
          estadoTexto: event.data.estadoTexto,
          reservas: Array.isArray(event.data.reservas) ? event.data.reservas : []
        });
      } else if (Array.isArray(event.data.reservas) && event.data.reservas.length > 0) {
        integrarReservasEntrantesBooking(event.data.reservas, false);
      }
      return;
    }

    if (event.data.type === 'HOTEL_NORTE_BOOKING_SYNC') {
      estadoPuenteBooking.extensionDetectada = true;
      const listaEntrante = Array.isArray(event.data.reservas) ? event.data.reservas : [];
      if (_bookingSyncManualPendiente && event.data.esRespuestaSync !== false) {
        finalizarSyncManualBooking({
          ok: true,
          reservas: listaEntrante,
          estadoTexto: 'Sincronizado: ' + formatHoraCompleta(new Date())
        });
      } else if (listaEntrante.length > 0) {
        integrarReservasEntrantesBooking(listaEntrante, false);
        actualizarEstadoVisualSyncBooking('Sincronizado: ' + formatHoraCompleta(new Date()), false);
      }
    } else if (event.data.type === 'HOTEL_NORTE_BOOKING_STATUS') {
      estadoPuenteBooking.extensionDetectada = true;
      if (_bookingSyncManualPendiente) {
        _bookingSyncManualPendiente.ackExtension = true;
      }
      if (event.data.estadoTexto) {
        actualizarEstadoVisualSyncBooking(event.data.estadoTexto, Boolean(event.data.enProgreso));
      }
    }
  });

  // Anunciar disponibilidad al cargar para detectar si la extensión está activa
  try {
    window.postMessage({ type: 'PMS_PING_EXTENSION_BOOKING', requestId: 'init' }, '*');
  } catch (e) {}

  if (bookingMonitorInterval) clearInterval(bookingMonitorInterval);
  const esHostLocal = typeof location !== 'undefined' &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  if (esHostLocal) {
    forzarSincronizacionPuenteBooking(false);
    bookingMonitorInterval = setInterval(() => {
      forzarSincronizacionPuenteBooking(false);
    }, 4000);
  }
}

function integrarReservasEntrantesBooking(entrantes = [], mostrarAvisoManual = false) {
  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) return;
  if (!Array.isArray(entrantes)) return;
  const nuevasDetectadas = [];
  const hashAntesEntrantes = JSON.stringify(reservasBooking || []);

  entrantes.forEach(ent => {
    if (!ent || !ent.codigoBooking) return;
    const codStr = String(ent.codigoBooking).trim();
    const existenteIdx = reservasBooking.findIndex(r => String(r.codigoBooking).trim() === codStr);
    const huespedLimpio = limpiarTextoCorruptoUTF8(ent.huesped || ('Huésped Booking #' + codStr));
    const tipoHabLimpio = limpiarTextoCorruptoUTF8(ent.tipoHab || 'Estándar Booking');

    if (existenteIdx === -1) {
      const fechaIng = ent.fechaIngreso || FECHA_HOY;
      const habAsig = asignarHabitacionInteligenteBooking(tipoHabLimpio, fechaIng, ent.habAsignada, codStr, ent.noches);
      const nuevaObj = {
        codigoBooking: codStr,
        huesped: huespedLimpio,
        documento: ent.documento || '',
        procedencia: ent.procedencia || 'Booking.com Extranet',
        telefono: ent.telefono || '',
        correo: ent.correo || '',
        habAsignada: habAsig,
        bookingHabitacionOrigen: ent.habAsignada ?? null,
        asignacionPendienteManual: habAsig == null,
        habitacionesPermitidasBooking: obtenerDestinosBooking(ent.habAsignada),
        tipoHab: tipoHabLimpio,
        tarifa: Number(ent.tarifa) || 30.00,
        fechaIngreso: fechaIng,
        fechaSalida: ent.fechaSalida || '',
        noches: Number(ent.noches) || 1,
        numHuespedes: Number(ent.numHuespedes) || 2,
        estadoBooking: ent.estadoBooking || 'Confirmada',
        estadoPagoBooking: ent.estadoPagoBooking || 'Reserva Booking.com',
        requiereFactura: ent.requiereFactura || 'ninguna',
        rucEmpresa: ent.rucEmpresa || '',
        razonEmpresa: ent.razonEmpresa || '',
        recibido: Boolean(ent.recibido)
      };
      reservasBooking.push(nuevaObj);
      nuevasDetectadas.push(nuevaObj);
    } else {
      const actual = reservasBooking[existenteIdx];
      // Una anulación hecha por el hotel es una decisión local y debe tener
      // prioridad sobre una copia anterior que Booking vuelva a entregar.
      // Así, pulsar "Sincronizar reservas" no reactiva ni reasigna la reserva.
      if (actual.anuladaManualmente && actual.estadoBooking === 'Cancelada') return;
      if (huespedLimpio && !huespedLimpio.startsWith('Huésped Booking #')) actual.huesped = huespedLimpio;
      if (tipoHabLimpio && tipoHabLimpio !== 'Estándar Booking') actual.tipoHab = tipoHabLimpio;
      if (ent.tarifa && Number(ent.tarifa) > 0) actual.tarifa = Number(ent.tarifa);
      if (ent.fechaIngreso) actual.fechaIngreso = ent.fechaIngreso;
      if (ent.fechaSalida) actual.fechaSalida = ent.fechaSalida;
      if (ent.noches) actual.noches = Number(ent.noches);
      if (ent.estadoBooking) actual.estadoBooking = ent.estadoBooking;
      if (ent.telefono) actual.telefono = ent.telefono;
    }
  });

  sincronizarReservasEnRack(nuevasDetectadas.length > 0, nuevasDetectadas);
  if (JSON.stringify(reservasBooking || []) !== hashAntesEntrantes && typeof guardarStorage === 'function') {
    guardarStorage('reservas_booking', reservasBooking);
  }

  const nuevasVigentes = nuevasDetectadas.filter(r => r.estadoBooking !== 'Cancelada' && esReservaVigente(r));
  if (mostrarAvisoManual && nuevasVigentes.length === 0) {
    const vigentes = reservasBooking.filter(r => !r.recibido && r.estadoBooking !== 'Cancelada' && esReservaVigente(r));
    const proxima = vigentes[0];
    UIModal.aviso({
      titulo: 'Sincronización Booking.com al Día',
      subtitulo: '',
      mensaje: vigentes.length > 0
        ? `Se verificaron las reservas: hay ${vigentes.length} reserva(s) confirmada(s) activa(s) asignadas al Rack. La próxima llegada es el ${proxima.fechaIngreso} (${proxima.huesped} — Hab #${String(proxima.habAsignada).padStart(2, '0')}).`
        : 'No se encontraron reservas vigentes próximas en Booking.com para los próximos 65 días.',
      tipo: 'exito',
      detalles: [
        { etiqueta: 'Reservas Vigentes Activas', valor: String(vigentes.length) },
        { etiqueta: 'Próximo Check-in Booking', valor: proxima ? `${proxima.fechaIngreso} · ${proxima.huesped} (Hab #${String(proxima.habAsignada).padStart(2, '0')})` : 'Sin llegadas pendientes' },
        { etiqueta: 'Total Histórico en Bandeja', valor: String(reservasBooking.length) + ' reservas' }
      ]
    });
  }
}
