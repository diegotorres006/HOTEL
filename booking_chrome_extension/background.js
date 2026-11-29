/* ==========================================================================
   HOTEL NORTE — SERVICE WORKER CONECTOR BOOKING.COM -> PMS
   Archivo: booking_chrome_extension/background.js
   Versión 2.2: Sincronización real bajo demanda al pulsar "Sincronizar ahora"
   en Hotel Norte, inyección automática en pestañas ya abiertas y lectura
   sin perturbar la pestaña activa de Booking.com.
   ========================================================================== */

const HOTEL_NORTE_ID = '2862226';
const BRIDGE_API = 'http://127.0.0.1:3847/api/booking/sync';
const BRIDGE_STATUS_API = 'http://127.0.0.1:3847/api/booking/status';

let syncEnCurso = false;
let tabTemporalAutoId = null;
let timeoutCierreTabTemporal = null;
let requestIdActivo = '';

function calcularRangoFechas65Dias() {
  const hoy = new Date();
  const desde = new Date(hoy);
  desde.setDate(hoy.getDate() - 5);
  const hasta = new Date(hoy);
  hasta.setDate(hoy.getDate() + 65);
  return {
    dateFrom: desde.toISOString().slice(0, 10),
    dateTo: hasta.toISOString().slice(0, 10)
  };
}

function construirUrlReservas65Dias(sesToken, reqId = '') {
  const { dateFrom, dateTo } = calcularRangoFechas65Dias();
  const sesPart = sesToken ? `&ses=${encodeURIComponent(sesToken)}` : '';
  const reqPart = reqId ? `&hn_req=${encodeURIComponent(reqId)}` : '';
  return `https://admin.booking.com/hotel/hoteladmin/extranet_ng/manage/search_reservations.html?source=nav&upcoming_reservations=1&hotel_id=${HOTEL_NORTE_ID}&lang=es${sesPart}&date_from=${dateFrom}&date_to=${dateTo}&date_type=arrival&hn_autosync=1${reqPart}`;
}

function esPestanaPMS(url) {
  if (!url) return false;
  return (
    url.includes('sistemahotelnorte.web.app') ||
    url.includes('sistemahotelnorte.firebaseapp.com') ||
    url.includes('localhost:3847') ||
    url.includes('127.0.0.1:3847') ||
    url.includes('hotel_system')
  );
}

function enviarMensajeAPestanasPMS(payload) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((t) => {
      if (esPestanaPMS(t.url)) {
        chrome.tabs.sendMessage(t.id, payload).catch(() => {});
      }
    });
  });
}

function notificarEstadoAPestanasPMS(estadoTexto, enProgreso = false) {
  enviarMensajeAPestanasPMS({
    type: 'PMS_ESTADO_SYNC_BOOKING',
    estadoTexto,
    enProgreso
  });
}

function notificarResultadoAPestanasPMS(resultado) {
  enviarMensajeAPestanasPMS({
    type: 'PMS_SYNC_BOOKING_RESULT',
    ...resultado
  });
}

function cerrarTabTemporalSiExiste() {
  if (timeoutCierreTabTemporal) {
    clearTimeout(timeoutCierreTabTemporal);
    timeoutCierreTabTemporal = null;
  }
  if (tabTemporalAutoId !== null) {
    const idToRemove = tabTemporalAutoId;
    tabTemporalAutoId = null;
    chrome.tabs.remove(idToRemove).catch(() => {});
  }
  syncEnCurso = false;
}

// Capturar automáticamente el token "ses" de cualquier pestaña de Booking.com
chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  const url = changeInfo.url || (tab && tab.url) || '';
  if (url.includes('admin.booking.com')) {
    const mSes = url.match(/[?&]ses=([^&#]+)/);
    if (mSes && mSes[1]) {
      chrome.storage.local.set({ hotel_norte_booking_ses: mSes[1] });
    }
  }
});

// Al instalar o recargar la extensión, inyectar automáticamente en las pestañas ya abiertas de Hotel Norte y Booking
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.clear('bookingAutoPoll').catch(() => {});
  if (chrome.scripting && chrome.scripting.executeScript) {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((t) => {
        if (!t || !t.id || !t.url) return;
        if (esPestanaPMS(t.url)) {
          chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content_pms.js'] }).catch(() => {});
        } else if (t.url.includes('admin.booking.com')) {
          chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content_booking.js'] }).catch(() => {});
        }
      });
    });
  }
  console.log('[Hotel Norte v2.2] Conector Booking.com listo.');
});

async function obtenerSesTokenDisponible() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['hotel_norte_booking_ses'], async (res) => {
      if (res && res.hotel_norte_booking_ses) {
        return resolve(res.hotel_norte_booking_ses);
      }
      try {
        const resp = await fetch(BRIDGE_STATUS_API);
        if (resp.ok) {
          const data = await resp.json();
          const urlExt = data?.extranet?.urlActualExtranet || '';
          const m = urlExt.match(/[?&]ses=([^&#]+)/);
          if (m && m[1]) {
            chrome.storage.local.set({ hotel_norte_booking_ses: m[1] });
            return resolve(m[1]);
          }
        }
      } catch (e) {}
      resolve('');
    });
  });
}

function guardarYDistribuirReservas(entrantes, urlExtranet, esRespuestaSync = false, callback) {
  const mSes = String(urlExtranet || '').match(/[?&]ses=([^&#]+)/);
  if (mSes && mSes[1]) {
    chrome.storage.local.set({ hotel_norte_booking_ses: mSes[1] });
  }

  chrome.storage.local.get(['hotel_norte_booking_reservas'], (res) => {
    const actuales = Array.isArray(res.hotel_norte_booking_reservas) ? res.hotel_norte_booking_reservas : [];
    let nuevas = 0;

    (entrantes || []).forEach((r) => {
      if (!r || !r.codigoBooking) return;
      const idx = actuales.findIndex(x => String(x.codigoBooking) === String(r.codigoBooking));
      if (idx === -1) {
        actuales.unshift(r);
        nuevas++;
      } else {
        actuales[idx] = {
          ...actuales[idx],
          ...r,
          recibido: actuales[idx].recibido || r.recibido || false,
          habAsignada: actuales[idx].habAsignada || r.habAsignada || null
        };
      }
    });

    const estadoSync = {
      conectado: true,
      ultimaSincronizacion: new Date().toISOString(),
      urlActualExtranet: urlExtranet,
      hotelId: HOTEL_NORTE_ID,
      totalReservas: actuales.length,
      nuevasDetectadas: nuevas
    };

    chrome.storage.local.set({
      hotel_norte_booking_reservas: actuales,
      hotel_norte_booking_status: estadoSync
    }, () => {
      if (esRespuestaSync) {
        notificarResultadoAPestanasPMS({
          ok: true,
          reservas: actuales,
          estadoTexto: `Sincronizado (${actuales.length} reservas)`
        });
      } else {
        enviarMensajeAPestanasPMS({
          type: 'PMS_ACTUALIZAR_BOOKING',
          reservas: actuales,
          status: estadoSync,
          esRespuestaSync: false
        });
      }

      if (typeof callback === 'function') {
        callback({ actuales, nuevas, estadoSync });
      }
    });

    if (Array.isArray(entrantes) && entrantes.length > 0) {
      fetch(BRIDGE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          hotelId: HOTEL_NORTE_ID,
          urlExtranet,
          reservas: entrantes
        })
      }).catch(() => {});
    }
  });
}

function asegurarContentScriptBooking(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { type: 'PING_BOOKING_CS' }, (resp) => {
      if (!chrome.runtime.lastError && resp && resp.ok) {
        return resolve(true);
      }
      if (chrome.scripting && chrome.scripting.executeScript) {
        chrome.scripting.executeScript({ target: { tabId }, files: ['content_booking.js'] })
          .then(() => setTimeout(() => resolve(true), 250))
          .catch(() => resolve(false));
      } else {
        resolve(false);
      }
    });
  });
}

function abrirPestanaSilenciosa65Dias(sesFinal, reqId) {
  cerrarTabTemporalSiExiste();
  syncEnCurso = true;
  requestIdActivo = reqId || '';
  const urlObjetivo = construirUrlReservas65Dias(sesFinal, reqId);
  notificarEstadoAPestanasPMS('Leyendo próximas reservas (65 días) en Booking.com...', true);

  chrome.tabs.create({ url: urlObjetivo, active: false }, (nuevaTab) => {
    if (chrome.runtime.lastError || !nuevaTab) {
      syncEnCurso = false;
      notificarResultadoAPestanasPMS({
        ok: false,
        titulo: 'Error al Consultar Booking.com',
        mensaje: 'No se pudo abrir la consulta en segundo plano de Booking.com. Intente nuevamente con la página de Reservas de Booking abierta.',
        estadoTexto: 'Error al consultar Booking.com'
      });
      return;
    }
    tabTemporalAutoId = nuevaTab.id;
    timeoutCierreTabTemporal = setTimeout(() => {
      if (tabTemporalAutoId !== null) {
        cerrarTabTemporalSiExiste();
        chrome.storage.local.get(['hotel_norte_booking_reservas'], (res) => {
          const guardadas = Array.isArray(res.hotel_norte_booking_reservas) ? res.hotel_norte_booking_reservas : [];
          notificarResultadoAPestanasPMS({
            ok: true,
            reservas: guardadas,
            estadoTexto: 'Consulta finalizada'
          });
        });
      }
    }, 13000);
  });
}

async function ejecutarSyncBookingBajoDemanda(forzar = false, reqId = '') {
  if (syncEnCurso && !forzar) return;
  cerrarTabTemporalSiExiste();

  syncEnCurso = true;
  requestIdActivo = reqId || ('req_' + Date.now());
  notificarEstadoAPestanasPMS('Buscando pestaña de Booking.com...', true);

  const sesGuardado = await obtenerSesTokenDisponible();
  const { dateFrom, dateTo } = calcularRangoFechas65Dias();

  chrome.tabs.query({ url: 'https://admin.booking.com/*' }, async (tabs) => {
    if (!tabs || tabs.length === 0) {
      syncEnCurso = false;
      notificarEstadoAPestanasPMS('Abra Booking.com con sesión iniciada para sincronizar.', false);
      notificarResultadoAPestanasPMS({
        ok: false,
        titulo: 'Booking.com No Está Abierto',
        subtitulo: 'Se requiere sesión abierta en Booking Extranet',
        mensaje: 'No se detectó ninguna pestaña abierta de Booking.com (admin.booking.com).\n\nAbra la extranet de Booking.com con su cuenta iniciada y vuelva a pulsar "Sincronizar ahora".',
        estadoTexto: 'Abra Booking.com para sincronizar'
      });
      return;
    }

    // Priorizar pestaña que ya esté en Reservas (search_reservations / reservations)
    const tab = tabs.find(t => t.url && (t.url.includes('search_reservations') || t.url.includes('reservations'))) || tabs[0];
    const tabUrl = tab.url || '';
    const mSesTab = tabUrl.match(/[?&]ses=([^&#]+)/);
    let sesFinal = (mSesTab && mSesTab[1]) ? mSesTab[1] : sesGuardado;

    notificarEstadoAPestanasPMS('Leyendo reservas en Booking.com...', true);
    const csListo = await asegurarContentScriptBooking(tab.id);

    if (!csListo) {
      if (sesFinal) {
        abrirPestanaSilenciosa65Dias(sesFinal, requestIdActivo);
      } else {
        syncEnCurso = false;
        notificarResultadoAPestanasPMS({
          ok: false,
          titulo: 'Recargue la Pestaña de Booking.com',
          mensaje: 'No se pudo leer la pestaña actual de Booking.com. Recargue Booking.com (F5) y vuelva a pulsar "Sincronizar ahora".',
          estadoTexto: 'Recargue Booking.com (F5)'
        });
      }
      return;
    }

    // 1. Escanear primero lo que ya está visible en la pestaña abierta de Booking.com (sin perturbarla)
    chrome.tabs.sendMessage(tab.id, { type: 'ESCANEAR_RESERVAS_AHORA', requestId: requestIdActivo, dateFrom, dateTo }, (resp) => {
      if (chrome.runtime.lastError || !resp) {
        abrirPestanaSilenciosa65Dias(sesFinal, requestIdActivo);
        return;
      }

      if (resp.ok === false && resp.motivo === 'sin_sesion_booking') {
        syncEnCurso = false;
        notificarResultadoAPestanasPMS({
          ok: false,
          titulo: 'Inicie Sesión en Booking.com',
          mensaje: 'La pestaña abierta de Booking.com está en la pantalla de inicio de sesión. Inicie sesión en Booking Extranet y vuelva a pulsar "Sincronizar ahora".',
          estadoTexto: 'Inicie sesión en Booking.com'
        });
        return;
      }

      if (resp.ses) {
        sesFinal = resp.ses;
        chrome.storage.local.set({ hotel_norte_booking_ses: sesFinal });
      }

      const encontradasAhora = Array.isArray(resp.reservas) ? resp.reservas : [];
      if (resp.enPagReservas && encontradasAhora.length > 0) {
        syncEnCurso = false;
        guardarYDistribuirReservas(encontradasAhora, resp.urlExtranet || tabUrl, true);
        return;
      }

      // Si estamos en otra pestaña (ej. Inicio/Home), guardar cualquier reserva visible ahí y consultar también Reservas (65 días)
      if (encontradasAhora.length > 0) {
        guardarYDistribuirReservas(encontradasAhora, resp.urlExtranet || tabUrl, false);
      }

      // 2. Consultar la página oficial de Reservas (65 días) en una pestaña silenciosa sin perturbar la pestaña del usuario
      abrirPestanaSilenciosa65Dias(sesFinal, requestIdActivo);
    });
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'GUARDAR_SES_BOOKING') {
    if (msg.ses) {
      chrome.storage.local.set({ hotel_norte_booking_ses: msg.ses });
    }
    sendResponse({ ok: true });
    return true;
  }

  if (msg && msg.type === 'PMS_AUTO_SYNC_AHORA') {
    ejecutarSyncBookingBajoDemanda(Boolean(msg.forzar), msg.requestId || '');
    sendResponse({ ok: true, iniciado: true });
    return true;
  }

  if (msg && msg.type === 'BOOKING_REQUIERE_LOGIN') {
    if (sender.tab && sender.tab.id && sender.tab.id === tabTemporalAutoId) {
      cerrarTabTemporalSiExiste();
    } else {
      syncEnCurso = false;
    }
    notificarResultadoAPestanasPMS({
      ok: false,
      titulo: 'Inicie Sesión en Booking.com',
      mensaje: 'Booking.com solicitó iniciar sesión al consultar las reservas. Verifique su sesión en la pestaña de Booking Extranet y vuelva a intentar.',
      estadoTexto: 'Sesión de Booking expirada'
    });
    sendResponse({ ok: true });
    return true;
  }

  if (msg && msg.type === 'BOOKING_RESERVAS_DETECTADAS') {
    const entrantes = Array.isArray(msg.reservas) ? msg.reservas : [];
    const urlExtranet = msg.urlExtranet || (sender.tab ? sender.tab.url : '');
    const esDeTabTemp = Boolean(sender.tab && sender.tab.id && sender.tab.id === tabTemporalAutoId);
    const esRespManual = Boolean(esDeTabTemp || msg.esRespuestaSync);

    guardarYDistribuirReservas(entrantes, urlExtranet, esRespManual, ({ actuales, nuevas }) => {
      if (esDeTabTemp) {
        setTimeout(() => cerrarTabTemporalSiExiste(), 400);
      } else if (esRespManual) {
        syncEnCurso = false;
      }
      sendResponse({ ok: true, nuevas, total: actuales.length });
    });

    return true;
  }

  if (msg && msg.type === 'PMS_SOLICITA_RESERVAS') {
    chrome.storage.local.get(['hotel_norte_booking_reservas', 'hotel_norte_booking_status'], (res) => {
      sendResponse({
        ok: true,
        reservas: res.hotel_norte_booking_reservas || [],
        status: res.hotel_norte_booking_status || null
      });
    });
    return true;
  }
});
