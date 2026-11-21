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
 * Muestra u oculta los botones exclusivos de Administración (Panel Admin y Retirar Dinero)
 * y el botón Registrar Actividad exclusivo para empleados en turno.
 */
function actualizarVisibilidadBotonAdmin() {
  const haySesion = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado);
  const esAdmin = haySesion && esUsuarioAdministradora();
  const esEmpleadoOperativo = haySesion && !esAdmin;

  const idsAdmin = ['btn-admin-header', 'btn-retirar-dinero-header'];
  idsAdmin.forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.classList.toggle('hidden', !esAdmin);
      btn.classList.toggle('flex', esAdmin);
      btn.style.display = esAdmin ? '' : 'none';
    }
  });

  const btnAct = document.getElementById('btn-registrar-actividad-header');
  if (btnAct) {
    btnAct.classList.toggle('hidden', !esEmpleadoOperativo);
    btnAct.classList.toggle('flex', esEmpleadoOperativo);
    btnAct.style.display = esEmpleadoOperativo ? '' : 'none';
  }
  if (typeof actualizarBadgeActividadesHeader === 'function') {
    actualizarBadgeActividadesHeader();
  }

  if (!esAdmin) {
    adminAutenticado = false;
    cerrarModalAdmin();
    if (typeof cerrarModalRetirarDinero === 'function') cerrarModalRetirarDinero();
  }
  if (!esEmpleadoOperativo && typeof cerrarModalRegistrarActividad === 'function') {
    cerrarModalRegistrarActividad();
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
  const tabs = ['inventario', 'empleados', 'resumen', 'habitaciones'];
  const tabFinal = tabs.includes(tabId) ? tabId : 'inventario';
  tabAdminActivo = tabFinal;

  tabs.forEach(t => {
    const btn = document.getElementById('tab-btn-' + t);
    const content = document.getElementById('admin-content-' + t);
    if (btn) {
      btn.className = (t === tabFinal)
        ? 'px-3.5 py-1.5 font-bold text-xs rounded-lg bg-purple-900 text-purple-100 border border-purple-600 transition flex items-center gap-1.5'
        : 'px-3.5 py-1.5 font-medium text-xs rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5';
    }
    if (content) {
      content.classList.toggle('hidden', t !== tabFinal);
    }
  });

  if (tabFinal === 'inventario') renderAdminInventario();
  else if (tabFinal === 'empleados') renderAdminEmpleados();
  else if (tabFinal === 'resumen') renderAdminResumenEmpleados();
  else if (tabFinal === 'habitaciones') renderAdminHabitaciones();
}
