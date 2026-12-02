/* ==========================================================================
   HOTEL NORTE — PUENTE RECEPTOR EN EL SISTEMA PMS (BOOKING -> PMS)
   Archivo: booking_chrome_extension/content_pms.js
   Versión 2.2: Handshake instantáneo, reenvío de resultados reales y soporte
   completo para https://sistemahotelnorte.web.app y localhost.
   ========================================================================== */

(function () {
  if (typeof chrome === 'undefined' || !chrome.runtime) return;
  if (window.__hnBookingPmsBridgeLoaded) {
    // Re-anunciar presencia si la extensión fue recargada
    window.postMessage({ type: 'HOTEL_NORTE_EXTENSION_LISTA', version: '2.2.0' }, '*');
    return;
  }
  window.__hnBookingPmsBridgeLoaded = true;

  function anunciarExtensionLista() {
    window.postMessage({ type: 'HOTEL_NORTE_EXTENSION_LISTA', version: '2.2.0' }, '*');
  }

  // 1. Anunciar presencia de la extensión y entregar reservas en caché al instante
  anunciarExtensionLista();
  try {
    if (chrome.runtime && chrome.runtime.id) {
      chrome.runtime.sendMessage({ type: 'PMS_SOLICITA_RESERVAS' }, (resp) => {
        try { if (chrome.runtime.lastError) return; } catch (_) { return; }
        if (resp && resp.ok && Array.isArray(resp.reservas) && resp.reservas.length > 0) {
          window.postMessage(
            {
              type: 'HOTEL_NORTE_BOOKING_SYNC',
              reservas: resp.reservas,
              status: resp.status || null,
              esRespuestaSync: false
            },
            '*'
          );
        }
      });
    }
  } catch (_) {}

  // 2. Responder a pings y solicitudes manuales desde "Sincronizar ahora" en el PMS
  window.addEventListener('message', (event) => {
    if (!event.data || typeof event.data !== 'object') return;

    if (event.data.type === 'PMS_PING_EXTENSION_BOOKING') {
      anunciarExtensionLista();
      return;
    }

    if (event.data.type === 'PMS_DISPARAR_AUTO_SYNC_BOOKING') {
      anunciarExtensionLista();
      try {
        chrome.runtime.sendMessage({
          type: 'PMS_AUTO_SYNC_AHORA',
          forzar: Boolean(event.data.forzar),
          requestId: event.data.requestId || '',
          motivo: event.data.motivo || 'pms_manual_request'
        }, (resp) => {
          if (chrome.runtime.lastError) {
            window.postMessage({
              type: 'HOTEL_NORTE_BOOKING_SYNC_RESULT',
              ok: false,
              titulo: 'Extensión Recargada — Actualice la Pestaña',
              mensaje: 'La extensión de Booking fue actualizada. Recargue esta pestaña de Hotel Norte (F5) y vuelva a pulsar "Sincronizar ahora".',
              estadoTexto: 'Recargue la pestaña (F5) para reconectar la extensión'
            }, '*');
          }
        });
      } catch (e) {
        window.postMessage({
          type: 'HOTEL_NORTE_BOOKING_SYNC_RESULT',
          ok: false,
          titulo: 'Extensión Desconectada',
          mensaje: 'Recargue esta pestaña de Hotel Norte (F5) y vuelva a pulsar "Sincronizar ahora".',
          estadoTexto: 'Recargue la pestaña (F5)'
        }, '*');
      }
    }
  });

  // 3. Escuchar actualizaciones y resultados reales desde background.js
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg) return;

    if (msg.type === 'PMS_ACTUALIZAR_BOOKING') {
      window.postMessage(
        {
          type: 'HOTEL_NORTE_BOOKING_SYNC',
          reservas: msg.reservas || [],
          status: msg.status || null,
          esRespuestaSync: msg.esRespuestaSync !== false
        },
        '*'
      );
    } else if (msg.type === 'PMS_SYNC_BOOKING_RESULT') {
      window.postMessage(
        {
          type: 'HOTEL_NORTE_BOOKING_SYNC_RESULT',
          ok: msg.ok !== false,
          titulo: msg.titulo || '',
          subtitulo: msg.subtitulo || '',
          mensaje: msg.mensaje || '',
          estadoTexto: msg.estadoTexto || '',
          reservas: Array.isArray(msg.reservas) ? msg.reservas : []
        },
        '*'
      );
    } else if (msg.type === 'PMS_ESTADO_SYNC_BOOKING') {
      window.postMessage(
        {
          type: 'HOTEL_NORTE_BOOKING_STATUS',
          estadoTexto: msg.estadoTexto,
          enProgreso: Boolean(msg.enProgreso)
        },
        '*'
      );
    }
  });
})();
