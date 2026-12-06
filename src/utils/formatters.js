/* ==========================================================================
   HOTEL NORTE — UTILIDADES DE FECHA, HORA DE INTERNET (GMT-5 GUAYAQUIL) Y MONEDA
   Archivo: src/utils/formatters.js
   Toda hora operativa del sistema se calcula estrictamente en zona horaria
   America/Guayaquil (UTC-5 / GMT-5) sincronizada contra servidores de Internet,
   independiente del reloj o zona horaria configurados en la computadora local.
   ========================================================================== */

const ECUADOR_TIMEZONE_ID = 'America/Guayaquil';
const ECUADOR_UTC_OFFSET_HOURS = -5;
const ECUADOR_UTC_OFFSET_MS = ECUADOR_UTC_OFFSET_HOURS * 60 * 60 * 1000;

const _estadoRelojInternet = {
  sincronizado: false,
  fuente: 'Sincronizando...',
  baseServerUtcMs: 0,
  baseMonotonicMs: 0,
  offsetEstimadoMs: 0,
  ultimaSyncUtcMs: 0,
  enCurso: false
};

function _ahoraMonotonicoMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function aplicarSincronizacionHoraInternet(serverUtcMs, fuente = 'Internet') {
  const ts = Number(serverUtcMs);
  if (!Number.isFinite(ts) || ts <= 0) return false;
  _estadoRelojInternet.baseServerUtcMs = ts;
  _estadoRelojInternet.baseMonotonicMs = _ahoraMonotonicoMs();
  _estadoRelojInternet.offsetEstimadoMs = Math.round(ts - Date.now());
  _estadoRelojInternet.ultimaSyncUtcMs = ts;
  _estadoRelojInternet.fuente = String(fuente || 'Internet');
  _estadoRelojInternet.sincronizado = true;
  if (typeof tickReloj === 'function') {
    try { tickReloj(); } catch (e) {}
  }
  return true;
}

function reiniciarSincronizacionHoraInternet() {
  _estadoRelojInternet.sincronizado = false;
  _estadoRelojInternet.fuente = 'Sincronizando...';
  _estadoRelojInternet.baseServerUtcMs = 0;
  _estadoRelojInternet.baseMonotonicMs = 0;
  _estadoRelojInternet.offsetEstimadoMs = 0;
  _estadoRelojInternet.ultimaSyncUtcMs = 0;
  _estadoRelojInternet.enCurso = false;
}

function obtenerEstadoHoraInternet() {
  return {
    sincronizado: _estadoRelojInternet.sincronizado,
    fuente: _estadoRelojInternet.fuente,
    offsetMs: _estadoRelojInternet.offsetEstimadoMs,
    zona: ECUADOR_TIMEZONE_ID,
    etiquetaZona: 'GMT-5 · Guayaquil'
  };
}

/**
 * Devuelve un objeto Date sincronizado con la hora real de Internet (inmune a
 * cambios o desajustes en el reloj de la computadora mediante performance.now()).
 */
function obtenerAhoraInternet() {
  if (_estadoRelojInternet.sincronizado && _estadoRelojInternet.baseServerUtcMs > 0) {
    const transcurrido = Math.max(0, _ahoraMonotonicoMs() - _estadoRelojInternet.baseMonotonicMs);
    return new Date(_estadoRelojInternet.baseServerUtcMs + transcurrido);
  }
  return new Date();
}

/**
 * Extrae año, mes, día, hora, minuto, segundo y día de semana estrictamente
 * en zona horaria America/Guayaquil (GMT-5 fijo todo el año, sin cambio de horario).
 */
function obtenerPartesHoraEcuador(fechaRef = null) {
  let dt;
  if (fechaRef === null || fechaRef === undefined) {
    dt = obtenerAhoraInternet();
  } else {
    dt = fechaRef instanceof Date ? fechaRef : new Date(fechaRef);
    if (Number.isNaN(dt.getTime())) dt = obtenerAhoraInternet();
  }
  const ec = new Date(dt.getTime() + ECUADOR_UTC_OFFSET_MS);
  return {
    year: ec.getUTCFullYear(),
    month: ec.getUTCMonth() + 1,
    day: ec.getUTCDate(),
    hours: ec.getUTCHours(),
    minutes: ec.getUTCMinutes(),
    seconds: ec.getUTCSeconds(),
    dayOfWeek: ec.getUTCDay()
  };
}

async function _consultarHeaderFechaServidor(url) {
  if (typeof fetch !== 'function') return null;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 4500) : null;
  try {
    const t0 = _ahoraMonotonicoMs();
    const resp = await fetch(url, {
      method: 'HEAD',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    });
    const t1 = _ahoraMonotonicoMs();
    const dateHdr = resp && resp.headers && typeof resp.headers.get === 'function' ? resp.headers.get('date') : null;
    if (!dateHdr) return null;
    const parsed = Date.parse(dateHdr);
    if (!Number.isFinite(parsed)) return null;
    const halfRtt = Math.min(2000, Math.max(0, Math.round((t1 - t0) / 2)));
    return parsed + halfRtt;
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function _consultarApiHoraEcuador(url, parser) {
  if (typeof fetch !== 'function') return null;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 5000) : null;
  try {
    const t0 = _ahoraMonotonicoMs();
    const resp = await fetch(url, {
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    });
    const t1 = _ahoraMonotonicoMs();
    if (!resp || !resp.ok) return null;
    const json = await resp.json();
    const parsed = parser(json);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    const halfRtt = Math.min(2000, Math.max(0, Math.round((t1 - t0) / 2)));
    return parsed + halfRtt;
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Sincroniza el reloj interno contra servidores de Internet en orden de prioridad:
 *  1. Cabecera HTTP Date del propio servidor Firebase Hosting (mismo origen, sin CORS, red Google NTP).
 *  2. API pública TimeAPI.io para America/Guayaquil (respaldo).
 *  3. API pública WorldTimeAPI para America/Guayaquil (respaldo secundario).
 */
async function sincronizarHoraInternetEcuador(forzar = false) {
  if (typeof fetch !== 'function') return false;
  if (_estadoRelojInternet.enCurso && !forzar) return _estadoRelojInternet.sincronizado;
  _estadoRelojInternet.enCurso = true;

  try {
    // Fuente 1: Mismo origen HTTP/HTTPS (Firebase Hosting / Google Edge NTP)
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      const originUrl = `${window.location.origin}/?hn_time_sync=${Date.now()}`;
      const tsOrigin = await _consultarHeaderFechaServidor(originUrl);
      if (tsOrigin) {
        return aplicarSincronizacionHoraInternet(tsOrigin, 'Servidor Internet (GMT-5)');
      }
    }

    // Fuente 2: TimeAPI.io (America/Guayaquil)
    const tsTimeApi = await _consultarApiHoraEcuador(
      'https://timeapi.io/api/time/current/zone?timeZone=America/Guayaquil',
      (data) => {
        if (!data || !data.year) return NaN;
        return Date.UTC(
          Number(data.year),
          Number(data.month) - 1,
          Number(data.day),
          Number(data.hour) + 5, // America/Guayaquil es UTC-5 -> UTC = hora + 5
          Number(data.minute),
          Number(data.seconds || 0),
          Number(data.milliSeconds || 0)
        );
      }
    );
    if (tsTimeApi) {
      return aplicarSincronizacionHoraInternet(tsTimeApi, 'TimeAPI Internet (GMT-5)');
    }

    // Fuente 3: WorldTimeAPI (America/Guayaquil)
    const tsWorld = await _consultarApiHoraEcuador(
      'https://worldtimeapi.org/api/timezone/America/Guayaquil',
      (data) => {
        if (data && Number.isFinite(Number(data.unixtime))) return Number(data.unixtime) * 1000;
        if (data && data.utc_datetime) return Date.parse(data.utc_datetime);
        return NaN;
      }
    );
    if (tsWorld) {
      return aplicarSincronizacionHoraInternet(tsWorld, 'WorldTimeAPI (GMT-5)');
    }

    if (!_estadoRelojInternet.sincronizado) {
      _estadoRelojInternet.fuente = 'Sin conexión (GMT-5 local)';
    }
    return false;
  } finally {
    _estadoRelojInternet.enCurso = false;
  }
}

// Día operativo del hotel: corre de 03:00 AM a 02:59 AM del día calendario siguiente.
// Ej.: Domingo 6 a las 02:00 AM pertenece al Sábado 5 (hasta las 02:59 AM).
const HORA_CORTE_DIA_OPERATIVO = 3;

function formatearFechaLocalISO(fechaRef = null) {
  const baseDate = (fechaRef === null || fechaRef === undefined)
    ? (typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date())
    : (fechaRef instanceof Date ? fechaRef : new Date(fechaRef));
  const msBase = Number.isNaN(baseDate.getTime()) ? Date.now() : baseDate.getTime();
  const p = obtenerPartesHoraEcuador(new Date(msBase - HORA_CORTE_DIA_OPERATIVO * 3600000));
  const y = p.year;
  const m = String(p.month).padStart(2, '0');
  const day = String(p.day).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatHora(d) {
  if (!d) return '—';
  const p = obtenerPartesHoraEcuador(d);
  return String(p.hours).padStart(2, '0') + ':' + String(p.minutes).padStart(2, '0');
}

function obtenerHoraConSegundosEcuador(fechaRef = null) {
  const p = obtenerPartesHoraEcuador(fechaRef);
  return (
    String(p.hours).padStart(2, '0') + ':' +
    String(p.minutes).padStart(2, '0') + ':' +
    String(p.seconds).padStart(2, '0')
  );
}

function formatearFechaCortaConDiaEcuador(fechaRef = null) {
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const p = obtenerPartesHoraEcuador(fechaRef);
  return `${dias[p.dayOfWeek]}, ${String(p.day).padStart(2, '0')} ${meses[p.month - 1]} ${p.year}`;
}

function formatHoraCompleta(d) {
  if (!d) return '—';
  const p = obtenerPartesHoraEcuador(d);
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return (
    dias[p.dayOfWeek] +
    ' ' +
    String(p.day).padStart(2, '0') +
    '/' +
    String(p.month).padStart(2, '0') +
    ' ' +
    String(p.hours).padStart(2, '0') +
    ':' +
    String(p.minutes).padStart(2, '0')
  );
}

function formatearFechaLegible(f) {
  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const [y, m, day] = String(f || formatearFechaLocalISO()).slice(0, 10).split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, day, 17, 0, 0)); // 12:00 PM GMT-5
  const p = obtenerPartesHoraEcuador(d);
  return dias[p.dayOfWeek] + ', ' + p.day + ' de ' + meses[p.month - 1] + ' ' + p.year;
}

function formatearFechaDMY(d) {
  const p = obtenerPartesHoraEcuador(d);
  const dd = String(p.day).padStart(2, '0');
  const mm = String(p.month).padStart(2, '0');
  const yyyy = p.year;
  return dd + '/' + mm + '/' + yyyy;
}

function formatearFechaSQL(d) {
  const p = obtenerPartesHoraEcuador(d);
  const yyyy = p.year;
  const mm = String(p.month).padStart(2, '0');
  const dd = String(p.day).padStart(2, '0');
  const hh = String(p.hours).padStart(2, '0');
  const mi = String(p.minutes).padStart(2, '0');
  const ss = String(p.seconds).padStart(2, '0');
  return yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + mi + ':' + ss;
}

function nextDay(fechaStr) {
  return sumarDiasISO(fechaStr, 1);
}

function sumarDiasISO(fechaStr, dias) {
  const base = (fechaStr || formatearFechaLocalISO()).slice(0, 10);
  const [y, m, d] = base.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + (parseInt(dias, 10) || 0), 17, 0, 0));
  return formatearFechaLocalISO(dt);
}

function diffDiasISO(fechaIni, fechaFin) {
  const f1 = String(fechaIni || '').slice(0, 10);
  const f2 = String(fechaFin || '').slice(0, 10);
  if (!f1 || !f2) return 0;
  const [y1, m1, d1] = f1.split('-').map(Number);
  const [y2, m2, d2] = f2.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

function formatearFechaCortaDMY(fechaISO) {
  if (!fechaISO || typeof fechaISO !== 'string' || !fechaISO.includes('-')) return '—';
  const [y, m, d] = fechaISO.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function obtenerTurnoActualSistema(d) {
  const p = obtenerPartesHoraEcuador(d || null);
  const h = p.hours;
  if (h >= 8 && h < 13) return 'Mañana (08:00 – 13:00)';
  if (h >= 13 && h < 18) return 'Tarde (13:00 – 18:00)';
  return 'Noche (18:00 – 08:00)';
}

function obtenerHoraLocalActual() {
  const p = obtenerPartesHoraEcuador();
  return String(p.hours).padStart(2, '0') + ':' + String(p.minutes).padStart(2, '0');
}

function esPost12PM() {
  return obtenerPartesHoraEcuador().hours >= 12;
}
