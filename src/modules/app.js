/* ==========================================================================
   HOTEL NORTE — INICIALIZADOR PRINCIPAL DE LA APLICACIÓN (APP BOOTSTRAP)
   Archivo: src/modules/app.js
   ========================================================================== */

let _appInterfazInicializada = false;

function finalizarArranqueAplicacion() {
  const fBaseHosp = Number(configCajas?.fondoFijoHospedaje || 200.00);
  const fBaseBar = Number(configCajas?.fondoFijoBar || 50.00);

  if (!sesionActiva || !sesionActiva.empleado) {
    const hayTurnosPrevios = Array.isArray(turnosHistoricos) && turnosHistoricos.length > 0;
    if (hayTurnosPrevios) {
      const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = 'Sin operador activo';
      const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = 'Turno Cerrado';
      const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = '—';
      if (typeof abrirModalLoginEmpleado === 'function') {
        abrirModalLoginEmpleado();
      }
    } else {
      const empDefault = empleados[0] || EMPLEADOS_DEFAULT[0];
      const ahora = new Date();
      sesionActiva = {
        idTurno: 'TUR-' + Date.now().toString().slice(-6),
        empleado: empDefault,
        turno: empDefault.turno,
        horaInicio: ahora.toISOString(),
        registros: [],
        fondoInicialHospedaje: fBaseHosp,
        recaudadoEfectivoHospedaje: 0,
        recaudadoTransferenciaHospedaje: 0,
        recaudadoDatafonoHospedaje: 0,
        fondoInicialBar: fBaseBar,
        recaudadoEfectivoBar: 0,
        recaudadoTransferenciaBar: 0,
        recaudadoDatafonoBar: 0,
        totalPagado: 0,
        totalEfectivo: 0,
        totalTransferencia: 0,
        totalDatafono: 0,
        totalDebito: 0
      };
      guardarStorage('sesion_activa', sesionActiva);
    }
  } else if (typeof sesionActiva.fondoInicialHospedaje !== 'number') {
    sesionActiva.fondoInicialHospedaje = fBaseHosp;
    sesionActiva.recaudadoEfectivoHospedaje = sesionActiva.totalEfectivo || 0;
    sesionActiva.recaudadoTransferenciaHospedaje = sesionActiva.totalTransferencia || 0;
    sesionActiva.recaudadoDatafonoHospedaje = sesionActiva.totalDatafono || 0;
    sesionActiva.fondoInicialBar = fBaseBar;
    sesionActiva.recaudadoEfectivoBar = 0;
    sesionActiva.recaudadoTransferenciaBar = 0;
    sesionActiva.recaudadoDatafonoBar = 0;
  }

  if (sesionActiva && sesionActiva.empleado) {
    document.getElementById('pantalla-login').classList.add('hidden');
    const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = sesionActiva.empleado.nombre;
    const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = sesionActiva.turno;
    const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = formatHora(new Date(sesionActiva.horaInicio));
  }

  document.getElementById('app-principal').classList.remove('hidden');

  actualizarBadgeBookingHeader();
  renderListaEmpleados();
  if (typeof actualizarVisibilidadBotonAdmin === 'function') {
    actualizarVisibilidadBotonAdmin();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader();
  }

  const inputFecha = document.getElementById('input-fecha-selector');
  if (inputFecha && !inputFecha.value) {
    inputFecha.value = FECHA_HOY;
    fechaSeleccionada = FECHA_HOY;
  }
  actualizarInterfazSegunFecha();
  renderCuadrados();

  if (!_appInterfazInicializada) {
    _appInterfazInicializada = true;
    if (typeof iniciarEscuchaBookingEnTiempoReal === 'function') {
      iniciarEscuchaBookingEnTiempoReal();
    }
  }
}

function iniciarAplicacionHotelNorte() {
  if (typeof ComponentLoader !== 'undefined') {
    ComponentLoader.mountAll();
  }
  if (typeof UIModal !== 'undefined' && typeof UIModal.inicializarCierreModalesPorFondo === 'function') {
    UIModal.inicializarCierreModalesPorFondo();
  }

  setInterval(tickReloj, 1000);
  tickReloj();

  if (typeof window !== 'undefined' && window.HotelNorteAuthGoogle && window.FirebaseModularSDK) {
    actualizarIndicadorDisponibilidadBD('connecting', 'Verificando autenticación Google y Cloud Firestore...');
    window.HotelNorteAuthGoogle.inicializarObservadorAuthGoogle(() => {
      finalizarArranqueAplicacion();
    });
    return;
  }

  finalizarArranqueAplicacion();
}

window.addEventListener('DOMContentLoaded', iniciarAplicacionHotelNorte);
