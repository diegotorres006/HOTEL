/* ==========================================================================
   HOTEL NORTE — UTILIDADES DE FORMATO DE FECHA, HORA Y MONEDA
   Archivo: src/utils/formatters.js
   ========================================================================== */

function formatearFechaLocalISO(fechaRef = new Date()) {
  const d = fechaRef instanceof Date ? fechaRef : new Date(fechaRef);
  const dt = Number.isNaN(d.getTime()) ? new Date() : d;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatHora(d) {
  if (!d) return '—';
  const dateObj = typeof d === 'string' ? new Date(d) : d;
  return String(dateObj.getHours()).padStart(2, '0') + ':' + String(dateObj.getMinutes()).padStart(2, '0');
}

function formatHoraCompleta(d) {
  if (!d) return '—';
  const dateObj = typeof d === 'string' ? new Date(d) : d;
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return (
    dias[dateObj.getDay()] +
    ' ' +
    String(dateObj.getDate()).padStart(2, '0') +
    '/' +
    String(dateObj.getMonth() + 1).padStart(2, '0') +
    ' ' +
    String(dateObj.getHours()).padStart(2, '0') +
    ':' +
    String(dateObj.getMinutes()).padStart(2, '0')
  );
}

function formatearFechaLegible(f) {
  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const [y, m, day] = String(f || formatearFechaLocalISO()).slice(0, 10).split('-').map(Number);
  const d = new Date(y, m - 1, day, 12, 0, 0);
  return dias[d.getDay()] + ', ' + d.getDate() + ' de ' + meses[d.getMonth()] + ' ' + d.getFullYear();
}

function formatearFechaDMY(d) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return dd + '/' + mm + '/' + yyyy;
}

function formatearFechaSQL(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + mi + ':' + ss;
}

function nextDay(fechaStr) {
  return sumarDiasISO(fechaStr, 1);
}

function sumarDiasISO(fechaStr, dias) {
  const base = (fechaStr || formatearFechaLocalISO()).slice(0, 10);
  const [y, m, d] = base.split('-').map(Number);
  const dt = new Date(y, m - 1, d + (parseInt(dias, 10) || 0), 12, 0, 0);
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
  const dt = d ? (typeof d === 'string' ? new Date(d) : d) : new Date();
  const h = dt.getHours();
  if (h >= 8 && h < 13) return 'Mañana (08:00 – 13:00)';
  if (h >= 13 && h < 18) return 'Tarde (13:00 – 18:00)';
  return 'Noche (18:00 – 08:00)';
}

function obtenerHoraLocalActual() {
  const now = new Date();
  return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}

function esPost12PM() {
  return new Date().getHours() >= 12;
}
