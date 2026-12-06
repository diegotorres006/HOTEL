/* ==========================================================================
   HOTEL NORTE — NÚCLEO Y ACCESO DE LA VISTA COMPLETA DE ADMINISTRACIÓN
   Archivo: src/modules/admin/admin-core.js
   Visible únicamente para la Administradora junto al botón "Bar".
   ========================================================================== */

let tabAdminActivo = 'diario';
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
 * Muestra u oculta los botones exclusivos de Administración (pestaña Administración al lado de Bar
 * y botón Retirar Dinero) y el botón Registrar Actividad exclusivo para empleados en turno.
 */
function actualizarVisibilidadBotonAdmin() {
  const haySesion = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado);
  const esAdmin = haySesion && esUsuarioAdministradora();
  const esEmpleadoOperativo = haySesion && !esAdmin;

  const idsAdmin = ['btn-vista-admin', 'btn-retirar-dinero-header', 'btn-admin-header'];
  idsAdmin.forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.classList.toggle('hidden', !esAdmin);
      btn.classList.toggle('flex', esAdmin);
      if (btn.style) btn.style.display = esAdmin ? '' : 'none';
    }
  });

  const idsSoloEmpleado = ['btn-registrar-actividad-header', 'btn-marcar-salida-top'];
  idsSoloEmpleado.forEach(id => {
    const btnEmp = document.getElementById(id);
    if (btnEmp) {
      btnEmp.classList.toggle('hidden', !esEmpleadoOperativo);
      btnEmp.classList.toggle('flex', esEmpleadoOperativo);
      if (btnEmp.style) btnEmp.style.display = esEmpleadoOperativo ? '' : 'none';
    }
  });
  if (typeof actualizarBadgeActividadesHeader === 'function') {
    actualizarBadgeActividadesHeader();
  }
  if (typeof actualizarVisibilidadBotonGuardarCambios === 'function') {
    actualizarVisibilidadBotonGuardarCambios();
  }

  if (!esAdmin) {
    adminAutenticado = false;
    if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin' && typeof cambiarModoVista === 'function') {
      cambiarModoVista('rack');
    }
    if (typeof cerrarModalRetirarDinero === 'function') cerrarModalRetirarDinero();
  }
  if (!esEmpleadoOperativo) {
    if (typeof cerrarModalRegistrarActividad === 'function') cerrarModalRegistrarActividad();
    if (typeof cerrarModalArqueo === 'function') cerrarModalArqueo();
  }
}

/**
 * Acceso exclusivo a la vista completa de Administración para la Administradora
 */
function abrirModalAdmin() {
  if (!esUsuarioAdministradora()) {
    adminAutenticado = false;
    actualizarVisibilidadBotonAdmin();
    return false;
  }

  adminAutenticado = true;
  if (typeof cambiarModoVista === 'function') {
    cambiarModoVista('admin');
  } else {
    mostrarModalAdminContenido();
  }
  return true;
}

function mostrarModalAdminContenido() {
  const vista = document.getElementById('contenedor-vista-admin');
  if (vista) vista.classList.remove('hidden');
  cambiarTabAdmin(tabAdminActivo || 'diario');
}

function cerrarModalAdmin() {
  const vista = document.getElementById('contenedor-vista-admin');
  if (vista) vista.classList.add('hidden');
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin' && typeof cambiarModoVista === 'function') {
    cambiarModoVista('rack');
  }
}

/**
 * Conmutador de pestañas de la vista de Administración en pantalla grande
 */
function cambiarTabAdmin(tabId) {
  const tabs = ['diario', 'resumen', 'habitaciones', 'cajas'];
  let tabNormalizado = tabId;
  if (tabNormalizado === 'empleados') tabNormalizado = 'habitaciones';
  else if (tabNormalizado === 'inventario') tabNormalizado = 'diario';
  const tabFinal = tabs.includes(tabNormalizado) ? tabNormalizado : 'diario';
  tabAdminActivo = tabFinal;

  tabs.forEach(t => {
    const btn = document.getElementById('tab-btn-' + t);
    const content = document.getElementById('admin-content-' + t);
    if (btn) {
      btn.className = (t === tabFinal)
        ? 'px-3.5 py-1.5 font-bold text-xs rounded-lg bg-purple-900 text-purple-100 border border-purple-500 transition flex items-center gap-1.5 cursor-pointer'
        : 'px-3.5 py-1.5 font-medium text-xs rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer';
    }
    if (content) {
      content.classList.toggle('hidden', t !== tabFinal);
    }
  });

  // Ocultar barra de fechas (Día Anterior / Día Siguiente) en Resumen de Empleados, Configurar Hotel y Cajas
  const barraFechas = document.getElementById('barra-fechas');
  if (barraFechas && typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    const ocultarBarra = ['resumen', 'habitaciones', 'cajas'].includes(tabFinal);
    barraFechas.classList.toggle('hidden', ocultarBarra);
    if (barraFechas.style) barraFechas.style.display = ocultarBarra ? 'none' : '';
  }

  if (tabFinal === 'diario' && typeof renderAdminResumenDiario === 'function') renderAdminResumenDiario();
  else if (tabFinal === 'resumen' && typeof renderAdminResumenEmpleados === 'function') renderAdminResumenEmpleados();
  else if (tabFinal === 'habitaciones') {
    if (typeof renderAdminHabitaciones === 'function') renderAdminHabitaciones();
    if (typeof renderAdminEmpleados === 'function') renderAdminEmpleados();
  }
  else if (tabFinal === 'cajas' && typeof renderAdminCajas === 'function') renderAdminCajas();
}
