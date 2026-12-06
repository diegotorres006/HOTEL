/* ==========================================================================
   HOTEL NORTE — LISTENERS EN TIEMPO REAL CLOUD FIRESTORE
   Archivo: src/modules/firebase/firestore-listeners.js
   Actualiza automáticamente todas las terminales abiertas al detectar cambios.
   ========================================================================== */

let _unsubscribersFirestore = [];

function refrescarVistasDespuesDeSync() {
  try {
    if (typeof actualizarBadgeBookingHeader === 'function') actualizarBadgeBookingHeader();
    if (typeof actualizarVisibilidadBotonAdmin === 'function') actualizarVisibilidadBotonAdmin();
    if (typeof renderListaEmpleados === 'function') renderListaEmpleados();
    if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
    if (typeof actualizarHeaderOperadorUI === 'function') actualizarHeaderOperadorUI();
    if (typeof renderCuadrados === 'function') renderCuadrados();
    if (typeof renderVistaBar === 'function') renderVistaBar();

    const elEmp = document.getElementById('hdr-empleado');
    const elTurno = document.getElementById('hdr-turno');
    const elInicio = document.getElementById('hdr-hora-inicio');
    if (sesionActiva && sesionActiva.empleado) {
      if (elEmp) elEmp.innerText = sesionActiva.empleado.nombre || 'Operador';
      if (elTurno) elTurno.innerText = sesionActiva.turno || '';
      if (elInicio && sesionActiva.horaInicio && typeof formatHora === 'function') {
        elInicio.innerText = formatHora(new Date(sesionActiva.horaInicio));
      }
    } else {
      if (elEmp) elEmp.innerText = 'Sin operador activo';
      if (elTurno) elTurno.innerText = 'Turno Cerrado';
      if (elInicio) elInicio.innerText = '—';
    }

    const vistaAdmin = document.getElementById('contenedor-vista-admin');
    if (vistaAdmin && !vistaAdmin.classList.contains('hidden') && typeof cambiarTabAdmin === 'function' && typeof tabAdminActivo !== 'undefined') {
      cambiarTabAdmin(tabAdminActivo);
    }

    const modalDesglose = document.getElementById('modal-desglose-caja-header');
    if (modalDesglose && typeof abrirDesgloseCajaHeader === 'function') {
      const selEmpDesglose = document.getElementById('desglose-caja-select-empleado')?.value || 'todos';
      abrirDesgloseCajaHeader(selEmpDesglose);
    }

    if (typeof window !== 'undefined' && window.HotelNorteMobile) {
      if (typeof window.HotelNorteMobile.verificarAlertas === 'function') window.HotelNorteMobile.verificarAlertas();
      if (typeof window.HotelNorteMobile.render === 'function') window.HotelNorteMobile.render();
    }
  } catch (e) {
    console.warn('Error refrescando vistas tras sincronización cloud:', e);
  }
}

function suscribirTiempoRealFirestore(inst) {
  const { sdk, db } = inst;

  const uConfig = sdk.onSnapshot(sdk.collection(db, 'config_sistema'), (snap) => {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    _aplicandoSnapshotRemoto = true;
    snap.forEach(d => aplicarDocConfigDesdeNube(d.id, d.data()));
    _aplicandoSnapshotRemoto = false;
    refrescarVistasDespuesDeSync();
  });

  const uDias = sdk.onSnapshot(sdk.collection(db, 'registros_diarios'), (snap) => {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    _aplicandoSnapshotRemoto = true;
    snap.docChanges().forEach(chg => {
      if (chg.type === 'removed') {
        delete registrosDiarios[chg.doc.id];
        delete _hashesSync.registros_diarios[chg.doc.id];
      } else {
        const data = chg.doc.data();
        if (Array.isArray(data.habitaciones)) {
          registrosDiarios[chg.doc.id] = data.habitaciones;
          _hashesSync.registros_diarios[chg.doc.id] = JSON.stringify(sanitizarValorFirestore(data.habitaciones));
        }
      }
    });
    try { localStorage.setItem('hotel_norte_registros_diarios', JSON.stringify(registrosDiarios)); } catch (e) {}
    _aplicandoSnapshotRemoto = false;
    refrescarVistasDespuesDeSync();
  });

  const uHuesp = sdk.onSnapshot(sdk.collection(db, 'huespedes'), (snap) => {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    _aplicandoSnapshotRemoto = true;
    if (snap.empty) {
      Object.keys(_hashesSync.huespedes).forEach(k => delete _hashesSync.huespedes[k]);
      baseHistoricaHuespedes = [];
      try { localStorage.setItem('hotel_norte_huespedes_db', '[]'); } catch (e) {}
    } else {
      const remotos = extraerListaDesdeSnapshot(snap, _hashesSync.huespedes, 'huespedes_db');
      const localesVigentes = Array.isArray(baseHistoricaHuespedes) ? baseHistoricaHuespedes : [];
      baseHistoricaHuespedes = typeof fusionarListaHuespedesRemotaYLocal === 'function'
        ? fusionarListaHuespedesRemotaYLocal(remotos, localesVigentes)
        : remotos;
      try { localStorage.setItem('hotel_norte_huespedes_db', JSON.stringify(baseHistoricaHuespedes)); } catch (e) {}
    }
    _aplicandoSnapshotRemoto = false;
  });

  const uTurnos = sdk.onSnapshot(sdk.collection(db, 'turnos_historicos'), (snap) => {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    _aplicandoSnapshotRemoto = true;
    turnosHistoricos = extraerListaDesdeSnapshot(snap, _hashesSync.turnos_historicos, 'turnos_historicos',
      (a, b) => String(b.horaFin || b.horaInicio || '').localeCompare(String(a.horaFin || a.horaInicio || '')));
    _aplicandoSnapshotRemoto = false;
    refrescarVistasDespuesDeSync();
  });

  const uVentas = sdk.onSnapshot(sdk.collection(db, 'ventas_bar'), (snap) => {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    _aplicandoSnapshotRemoto = true;
    ventasBar = extraerListaDesdeSnapshot(snap, _hashesSync.ventas_bar, 'ventas_bar',
      (a, b) => Number(b.id || 0) - Number(a.id || 0));
    _aplicandoSnapshotRemoto = false;
    refrescarVistasDespuesDeSync();
  });

  _unsubscribersFirestore = [uConfig, uDias, uHuesp, uTurnos, uVentas];
}

function desuscribirListenersFirestore() {
  _unsubscribersFirestore.forEach(unsub => {
    try { if (typeof unsub === 'function') unsub(); } catch (e) {}
  });
  _unsubscribersFirestore = [];
  _cloudReady = false;
  _cloudHydrated = false;
}
