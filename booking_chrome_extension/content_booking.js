/* ==========================================================================
   HOTEL NORTE — EXTRACTOR SILENCIOSO PARA BOOKING.COM EXTRANET (ID: 2862226)
   Archivo: booking_chrome_extension/content_booking.js
   Versión 2.2: 100% silencioso (sin botones sobre Booking.com), escanea
   primero las reservas visibles y soporta cualquier diseño DOM de Extranet.
   ========================================================================== */

(function () {
  if (window.__hnBookingExtractorLoaded) return;
  window.__hnBookingExtractorLoaded = true;

  const HOTEL_NORTE_ID = '2862226';
  const BRIDGE_API = 'http://127.0.0.1:3847/api/booking/sync';

  const MESES_MAP = {
    ene: '01', enero: '01', jan: '01', january: '01',
    feb: '02', febrero: '02', february: '02',
    mar: '03', marzo: '03', march: '03',
    abr: '04', abril: '04', apr: '04', april: '04',
    may: '05', mayo: '05',
    jun: '06', junio: '06', june: '06',
    jul: '07', julio: '07', july: '07',
    ago: '08', agosto: '08', aug: '08', august: '08',
    sep: '09', sept: '09', septiembre: '09', set: '09', september: '09',
    oct: '10', octubre: '10', october: '10',
    nov: '11', noviembre: '11', november: '11',
    dic: '12', diciembre: '12', dec: '12', december: '12'
  };

  function obtenerRangoFechasAmplio() {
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

  function detectarSesTokenEnPagina() {
    const mUrl = window.location.search.match(/[?&]ses=([^&#]+)/);
    if (mUrl && mUrl[1]) return mUrl[1];

    const links = document.querySelectorAll('a[href*="ses="]');
    for (const a of links) {
      const m = a.href.match(/[?&]ses=([^&#]+)/);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  let observer = null;

  function enviarMensajeRuntimeSeguro(payload, callback) {
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id || !chrome.runtime.sendMessage) {
        if (observer) { try { observer.disconnect(); } catch (_) {} }
        return false;
      }
      if (typeof callback === 'function') {
        chrome.runtime.sendMessage(payload, (resp) => {
          try { void chrome.runtime.lastError; } catch (_) {}
          callback(resp);
        });
      } else {
        const res = chrome.runtime.sendMessage(payload);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
      return true;
    } catch (e) {
      // Extensión recargada mientras esta pestaña seguía abierta: desconectar limpiamente sin error
      if (observer) { try { observer.disconnect(); } catch (_) {} }
      return false;
    }
  }

  function guardarSesEnExtension() {
    const ses = detectarSesTokenEnPagina();
    if (ses) {
      enviarMensajeRuntimeSeguro({ type: 'GUARDAR_SES_BOOKING', ses });
    }
    return ses;
  }

  function esPantallaLoginBooking() {
    const href = String(window.location.href || '').toLowerCase();
    if (href.includes('account.booking.com') || href.includes('/sign-in') || href.includes('/login')) {
      return true;
    }
    const passInput = document.querySelector('input[type="password"]');
    const loginForm = document.querySelector('form[action*="login"], form[action*="signin"]');
    return Boolean(passInput && loginForm);
  }

  function verificarYRedirigirRango65DiasAutomatico() {
    const ses = guardarSesEnExtension();
    const params = new URLSearchParams(window.location.search);
    const esAutoSync = params.get('hn_autosync') === '1';
    const enSearchRes = window.location.pathname.includes('search_reservations');
    const { dateFrom, dateTo } = obtenerRangoFechasAmplio();

    // Solo redirigir automáticamente en pestañas creadas explícitamente con hn_autosync=1
    if (esAutoSync && !enSearchRes && ses) {
      window.location.replace(
        `https://admin.booking.com/hotel/hoteladmin/extranet_ng/manage/search_reservations.html?source=nav&upcoming_reservations=1&hotel_id=${HOTEL_NORTE_ID}&lang=es&ses=${ses}&date_from=${dateFrom}&date_to=${dateTo}&date_type=arrival&hn_autosync=1`
      );
      return true;
    }
    return false;
  }

  function parsearFechaBooking(texto) {
    if (!texto) return null;
    const limpio = String(texto).toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();

    const isoMatch = limpio.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

    const dmySlash = limpio.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
    if (dmySlash) {
      return `${dmySlash[3]}-${String(dmySlash[2]).padStart(2, '0')}-${String(dmySlash[1]).padStart(2, '0')}`;
    }

    // Formato español / internacional: "29 nov 2026" o "29 de noviembre de 2026"
    const espMatch = limpio.match(/\b(\d{1,2})\s+(?:de\s+)?([a-z\u00e1\u00e9\u00ed\u00f3\u00fa]{3,12})\s+(?:de\s+)?(20\d{2})\b/);
    if (espMatch) {
      const dia = String(espMatch[1]).padStart(2, '0');
      const mes = MESES_MAP[espMatch[2]] || MESES_MAP[espMatch[2].slice(0, 3)];
      if (mes) return `${espMatch[3]}-${mes}-${dia}`;
    }

    // Formato inglés: "nov 29 2026"
    const engMatch = limpio.match(/\b([a-z]{3,12})\s+(\d{1,2})\s+(20\d{2})\b/);
    if (engMatch) {
      const mes = MESES_MAP[engMatch[1]] || MESES_MAP[engMatch[1].slice(0, 3)];
      const dia = String(engMatch[2]).padStart(2, '0');
      if (mes) return `${engMatch[3]}-${mes}-${dia}`;
    }

    return null;
  }

  function calcularNoches(fEntrada, fSalida) {
    if (!fEntrada || !fSalida) return 1;
    const d1 = new Date(fEntrada + 'T00:00:00');
    const d2 = new Date(fSalida + 'T00:00:00');
    const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }

  function extraerPrecioUSD(texto) {
    if (!texto) return 0;
    const m = String(texto).match(/(?:US\$|USD|\$)\s*([0-9]+(?:[.,][0-9]{1,2})?)/i);
    if (m) {
      return parseFloat(m[1].replace(',', '.')) || 0;
    }
    return 0;
  }

  function limpiarNombreHuesped(raw) {
    if (!raw) return '';
    return String(raw)
      .split('\n')[0]
      .replace(/Genius/gi, '')
      .replace(/\b\d+\s*(adulto|adultos|ni\u00f1o|ni\u00f1os|persona|personas|hu\u00e9sped|hu\u00e9spedes|guest|guests).*/i, '')
      .replace(/Enviar mensaje|Ver detalles|M\u00e1s informaci\u00f3n|Pago online/gi, '')
      .trim();
  }

  function extraerReservaDeElemento(tr, reservasMap) {
    if (!tr) return;
    const textoFila = (tr.innerText || tr.textContent || '').trim();
    if (!textoFila || textoFila.length < 12) return;

    let codigoBooking = tr.getAttribute('data-reservation-id') || tr.getAttribute('data-res-id') || '';
    if (!codigoBooking) {
      const linkRes = tr.querySelector('a[href*="res_id="], a[href*="reservation_id="], a[href*="booking.html"]');
      if (linkRes && linkRes.href) {
        const mUrl = linkRes.href.match(/(?:res_id|reservation_id)=(\d{7,13})/);
        if (mUrl) codigoBooking = mUrl[1];
      }
    }
    if (!codigoBooking) {
      const mNum = textoFila.match(/\b(\d{9,12})\b/);
      if (mNum) codigoBooking = mNum[1];
    }
    if (!codigoBooking) return;

    const fechasEncontradas = [];
    const celdas = Array.from(tr.querySelectorAll('td, th, [role="cell"], [role="gridcell"]'));
    celdas.forEach((td) => {
      const f = parsearFechaBooking(td.innerText || td.textContent);
      if (f && !fechasEncontradas.includes(f)) fechasEncontradas.push(f);
    });

    if (fechasEncontradas.length === 0) {
      const regexFechas = /\b(\d{1,2}\s+(?:de\s+)?[a-z\u00e1\u00e9\u00ed\u00f3\u00fa]{3,12}\.?\s+(?:de\s+)?20\d{2}|[a-z]{3,12}\.?\s+\d{1,2},?\s+20\d{2}|20\d{2}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]20\d{2})\b/gi;
      let matchF;
      while ((matchF = regexFechas.exec(textoFila)) !== null) {
        const parsed = parsearFechaBooking(matchF[1]);
        if (parsed && !fechasEncontradas.includes(parsed)) fechasEncontradas.push(parsed);
      }
    }

    const fechaIngreso = fechasEncontradas[0] || new Date().toISOString().slice(0, 10);
    const fechaSalida = fechasEncontradas[1] || '';
    const noches = calcularNoches(fechaIngreso, fechaSalida);

    let huesped = '';
    const guestEl = tr.querySelector(
      '[data-testid*="guest"], .guest-name, td:first-child a, td:nth-child(1) strong, td:nth-child(2) a, a[href*="booking.html"], a[href*="res_id="]'
    );
    if (guestEl && isNaN(Number((guestEl.innerText || guestEl.textContent).trim()))) {
      huesped = limpiarNombreHuesped(guestEl.innerText || guestEl.textContent);
    }
    if (!huesped && celdas.length > 0) {
      for (const td of celdas) {
        const t = limpiarNombreHuesped(td.innerText || td.textContent);
        if (t && t.length > 3 && !/^\d+$/.test(t) && !parsearFechaBooking(t) && !/US\$|Confirmada|Cancelada|OK/i.test(t)) {
          huesped = t;
          break;
        }
      }
    }
    if (!huesped) huesped = 'Hu\u00e9sped Booking #' + codigoBooking;

    let tipoHab = 'Doble Est\u00e1ndar Matrimonial';
    const matchTipoHab = textoFila.match(
      /((?:Habitaci\u00f3n|Habitacion|Individual|Doble|Triple|Cu\u00e1druple|Cuadruple|Qu\u00edntuple|Familiar|Matrimonial|Twin|Single|Double)[^\n\r\t]*?(?:Hab\.?\s*#\s*[\d,\s]+)?)/i
    );
    if (matchTipoHab) {
      tipoHab = matchTipoHab[1].trim();
    }

    const tarifa = extraerPrecioUSD(textoFila) || 24.00;

    let numHuespedes = 2;
    const mAdultos = textoFila.match(/(\d+)\s*(?:adulto|adultos|persona|personas|hu\u00e9sped|hu\u00e9spedes|guest|guests)/i);
    if (mAdultos) numHuespedes = parseInt(mAdultos[1], 10) || 2;

    let estadoBooking = 'Confirmada';
    if (/cancelada|cancelled|canceled/i.test(textoFila)) {
      estadoBooking = 'Cancelada';
    } else if (/no presentado|no-show/i.test(textoFila)) {
      estadoBooking = 'No presentado';
    }

    reservasMap.set(codigoBooking, {
      codigoBooking,
      huesped,
      tipoHab,
      tarifa,
      fechaIngreso,
      fechaSalida,
      noches,
      numHuespedes,
      estadoBooking,
      estadoPagoBooking: 'Sincronizado desde Booking Extranet'
    });
  }

  function extraerReservasDeRaizDOM(rootDoc = document) {
    const reservasMap = new Map();

    // 1. Filas de tablas y componentes BUI / React
    const filas = rootDoc.querySelectorAll(
      'table tbody tr, tr[data-reservation-id], .bui-table__row, [data-testid*="reservation"], [class*="reservation-row"], tbody tr, [role="row"]'
    );
    filas.forEach((tr) => extraerReservaDeElemento(tr, reservasMap));

    // 2. Respaldo universal: localizar cualquier enlace directo a una reserva y subir a su fila/tarjeta contenedora
    const enlacesRes = rootDoc.querySelectorAll('a[href*="res_id="], a[href*="reservation_id="], a[href*="booking.html"]');
    enlacesRes.forEach((a) => {
      const contenedor = a.closest('tr, [role="row"], li, article, [class*="row"], [class*="card"], [class*="item"]');
      if (contenedor) {
        extraerReservaDeElemento(contenedor, reservasMap);
      }
    });

    return Array.from(reservasMap.values());
  }

  function extraerReservasDesdeDOMBooking() {
    const lista = extraerReservasDeRaizDOM(document);

    const urlParams = new URLSearchParams(window.location.search);
    const resIdDetalle = urlParams.get('res_id') || urlParams.get('reservation_id');
    if (resIdDetalle && !lista.some(r => r.codigoBooking === resIdDetalle)) {
      const bodyText = document.body.innerText || '';
      const tarifaDet = extraerPrecioUSD(bodyText) || 24.00;
      const telMatch = bodyText.match(/(?:\+593|09\d)[\d\s\-]{7,12}/);
      const h1Guest = document.querySelector('h1, [data-testid*="guest-name"], .guest-name');
      const nombreDet = h1Guest ? limpiarNombreHuesped(h1Guest.innerText) : ('Hu\u00e9sped Booking #' + resIdDetalle);

      const matchHabDet = bodyText.match(
        /((?:Habitaci\u00f3n|Habitacion|Individual|Doble|Triple|Cu\u00e1druple|Familiar)[^\n\r]*?(?:Hab\.?\s*#\s*[\d,\s]+)?)/i
      );

      lista.push({
        codigoBooking: resIdDetalle,
        huesped: nombreDet,
        telefono: telMatch ? telMatch[0].trim() : '',
        tipoHab: matchHabDet ? matchHabDet[1].trim() : 'Doble Est\u00e1ndar Matrimonial',
        tarifa: tarifaDet,
        fechaIngreso: new Date().toISOString().slice(0, 10),
        noches: 1,
        numHuespedes: 2,
        estadoBooking: /cancelada|cancelled/i.test(bodyText) ? 'Cancelada' : 'Confirmada',
        estadoPagoBooking: 'Detalle Booking Extranet'
      });
    }

    return lista;
  }

  function enviarReservasAlPMS(forzarEnvioVacio = false, metaExtra = {}) {
    guardarSesEnExtension();
    const reservas = extraerReservasDesdeDOMBooking();

    if (reservas.length === 0 && !forzarEnvioVacio) {
      return { enviadas: false, count: 0, reservas: [] };
    }

    enviarMensajeRuntimeSeguro(
      {
        type: 'BOOKING_RESERVAS_DETECTADAS',
        hotelId: HOTEL_NORTE_ID,
        urlExtranet: window.location.href,
        reservas,
        finalizadoVacio: reservas.length === 0 && forzarEnvioVacio,
        ...metaExtra
      },
      () => {}
    );

    if (reservas.length > 0) {
      fetch(BRIDGE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          hotelId: HOTEL_NORTE_ID,
          urlExtranet: window.location.href,
          reservas
        })
      }).catch(() => {});
    }

    return { enviadas: reservas.length > 0, count: reservas.length, reservas };
  }

  // Modo 100% silencioso en Booking.com: NO inyecta ningún botón, widget ni elemento visual sobre Booking.
  const widgetPrevio = document.getElementById('hn-booking-bridge-widget');
  if (widgetPrevio) widgetPrevio.remove();

  if (verificarYRedirigirRango65DiasAutomatico()) {
    return;
  }

  const paramsInit = new URLSearchParams(window.location.search);
  const esTabAutoSync = paramsInit.get('hn_autosync') === '1';
  const reqIdInit = paramsInit.get('hn_req') || '';

  // Pulsos escalonados silenciosos para capturar la tabla apenas Booking termine de renderizarla
  let yaReportadoEnAutoSync = false;
  [800, 1800, 3200, 5200, 7500].forEach((delay, idx, arr) => {
    setTimeout(() => {
      if (esTabAutoSync && yaReportadoEnAutoSync) return;
      if (esTabAutoSync && esPantallaLoginBooking()) {
        yaReportadoEnAutoSync = true;
        enviarMensajeRuntimeSeguro({
          type: 'BOOKING_REQUIERE_LOGIN',
          requestId: reqIdInit
        });
        return;
      }
      const esUltimoPulso = idx === arr.length - 1;
      const res = enviarReservasAlPMS(esTabAutoSync && esUltimoPulso, {
        requestId: reqIdInit,
        esRespuestaSync: esTabAutoSync
      });
      if (esTabAutoSync && (res.count > 0 || esUltimoPulso)) {
        yaReportadoEnAutoSync = true;
      }
    }, delay);
  });

  let debounceTimer = null;
  observer = new MutationObserver(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
      try { observer.disconnect(); } catch (_) {}
      return;
    }
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      guardarSesEnExtension();
      const res = enviarReservasAlPMS(false, {
        requestId: reqIdInit,
        esRespuestaSync: esTabAutoSync && !yaReportadoEnAutoSync
      });
      if (esTabAutoSync && res.count > 0) {
        yaReportadoEnAutoSync = true;
      }
    }, 1000);
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg) return;

      if (msg.type === 'PING_BOOKING_CS') {
        sendResponse({ ok: true, ses: guardarSesEnExtension(), href: window.location.href });
        return true;
      }

      if (msg.type === 'ESCANEAR_RESERVAS_AHORA' || msg.type === 'SOLICITAR_ESCANEO_BOOKING') {
        if (esPantallaLoginBooking()) {
          sendResponse({ ok: false, motivo: 'sin_sesion_booking', reservas: [] });
          return true;
        }
        const ses = guardarSesEnExtension();
        const reservas = extraerReservasDesdeDOMBooking();
        const enPagReservas = window.location.href.includes('search_reservations') || window.location.href.includes('reservations');
        sendResponse({
          ok: true,
          ses,
          enPagReservas,
          urlExtranet: window.location.href,
          reservas
        });
        return true;
      }
    });
  }
})();
