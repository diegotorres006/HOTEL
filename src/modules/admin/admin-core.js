/* ==========================================================================
   HOTEL NORTE — NÚCLEO Y ACCESO DEL PANEL ADMINISTRATIVO
   Archivo: src/modules/admin/admin-core.js
   ========================================================================== */

let tabAdminActivo = 'inventario';
let adminAutenticado = false;
let empleadoResumenSeleccionadoId = null;

/**
 * Verifica si el operador en sesión corresponde al perfil de Administradora
 */
function esUsuarioAdministradora(empleado = (typeof sesionActiva !== 'undefined' && sesionActiva ? sesionActiva.empleado : null)) {
  if (!empleado) return false;
  const cargoNorm = String(empleado.cargo || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  const rolNorm = String(empleado.rol || empleado.role || '').trim().toLowerCase();
  return cargoNorm === 'administracion' || cargoNorm === 'administradora' || rolNorm === 'admin';
}

/**
 * Muestra u oculta el botón Administración según el perfil activo
 */
function actualizarVisibilidadBotonAdmin() {
  const esAdmin = esUsuarioAdministradora();
  const btn = document.getElementById('btn-admin-header');
  if (btn) {
    btn.classList.toggle('hidden', !esAdmin);
    btn.classList.toggle('flex', esAdmin);
    btn.style.display = esAdmin ? '' : 'none';
  }
  if (!esAdmin) {
    adminAutenticado = false;
    cerrarModalAdmin();
  }
}

/**
 * Acceso exclusivo al panel de administración para la Administradora
 */
function abrirModalAdmin() {
  if (!esUsuarioAdministradora()) {
    adminAutenticado = false;
    actualizarVisibilidadBotonAdmin();
    return;
  }

  adminAutenticado = true;
  mostrarModalAdminContenido();
}

function mostrarModalAdminContenido() {
  const modal = document.getElementById('modal-admin-panel');
  if (!modal) return;
  modal.classList.remove('hidden');
  cambiarTabAdmin(tabAdminActivo || 'inventario');
}

function cerrarModalAdmin() {
  const modal = document.getElementById('modal-admin-panel');
  if (modal) modal.classList.add('hidden');
}

/**
 * Conmutador de pestañas del panel administrativo
 */
function cambiarTabAdmin(tabId) {
  tabAdminActivo = tabId;
  const tabs = ['inventario', 'empleados', 'resumen', 'habitaciones', 'cajas', 'respaldo'];
  
  tabs.forEach(t => {
    const btn = document.getElementById('tab-btn-' + t);
    const content = document.getElementById('admin-content-' + t);
    if (btn) {
      btn.className = (t === tabId)
        ? 'px-3.5 py-1.5 font-bold text-xs rounded-lg bg-purple-900 text-purple-100 border border-purple-600 transition flex items-center gap-1.5'
        : 'px-3.5 py-1.5 font-medium text-xs rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5';
    }
    if (content) {
      content.classList.toggle('hidden', t !== tabId);
    }
  });

  if (tabId === 'inventario') renderAdminInventario();
  else if (tabId === 'empleados') renderAdminEmpleados();
  else if (tabId === 'resumen') renderAdminResumenEmpleados();
  else if (tabId === 'habitaciones') renderAdminHabitaciones();
  else if (tabId === 'cajas') renderAdminCajas();
  else if (tabId === 'respaldo' && typeof renderAdminRespaldo === 'function') renderAdminRespaldo();
}
