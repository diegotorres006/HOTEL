/* ==========================================================================
   HOTEL NORTE — SEMILLA INICIAL Y RESPALDOS CLOUD FIRESTORE
   Archivo: src/modules/firebase/firestore-bootstrap.js
   ========================================================================== */

async function sembrarEstadoInicialEnFirestore(inst, hashesSync, emailOperador) {
  const { sdk, db } = inst;
  const batch = sdk.writeBatch(db);

  if (!sesionActiva || !sesionActiva.empleado) {
    const emp0 = empleados[0] || EMPLEADOS_DEFAULT[0];
    sesionActiva = {
      idTurno: 'TUR-' + Date.now().toString().slice(-6),
      empleado: emp0,
      turno: emp0.turno,
      horaInicio: new Date().toISOString(),
      registros: [],
      fondoInicialHospedaje: Number(configCajas?.fondoFijoHospedaje || 200),
      recaudadoEfectivoHospedaje: 0,
      recaudadoTransferenciaHospedaje: 0,
      recaudadoDatafonoHospedaje: 0,
      fondoInicialBar: Number(configCajas?.fondoFijoBar || 50),
      recaudadoEfectivoBar: 0,
      recaudadoTransferenciaBar: 0,
      recaudadoDatafonoBar: 0,
      totalPagado: 0,
      totalEfectivo: 0,
      totalTransferencia: 0,
      totalDatafono: 0,
      totalDebito: 0
    };
  }

  const mapeoConfig = [
    ['habitaciones', obtenerHabitacionesConfig()],
    ['cajas', configCajas],
    ['empleados', empleados],
    ['productos_bar', productosBar],
    ['sesion_activa', sesionActiva],
    ['booking_reservas', reservasBooking]
  ];
  mapeoConfig.forEach(([docId, val]) => {
    const ref = sdk.doc(db, 'config_sistema', docId);
    batch.set(ref, construirPayloadConfig(docId, val));
    hashesSync.config[docId] = JSON.stringify(sanitizarValorFirestore(val));
  });

  if (typeof obtenerHabitacionesDia === 'function' && (!registrosDiarios || !registrosDiarios[FECHA_HOY])) {
    obtenerHabitacionesDia(FECHA_HOY);
  }
  Object.keys(registrosDiarios || {}).forEach(fecha => {
    if (!esFechaKeyValidaFirestore(fecha)) return;
    const habs = registrosDiarios[fecha];
    batch.set(sdk.doc(db, 'registros_diarios', fecha), {
      fecha,
      habitaciones: sanitizarValorFirestore(habs),
      updatedAt: new Date().toISOString(),
      updatedBy: emailOperador
    });
    hashesSync.registros_diarios[fecha] = JSON.stringify(sanitizarValorFirestore(habs));
  });

  const escribirLista = (lista, col, hashTarget, getId, prefijo) => {
    (lista || []).forEach(item => {
      const id = sanitizarIdDocumentoFirestore(getId(item), prefijo);
      batch.set(sdk.doc(db, col, id), {
        ...sanitizarValorFirestore(item),
        updatedAt: new Date().toISOString(),
        updatedBy: emailOperador
      });
      hashTarget[id] = JSON.stringify(sanitizarValorFirestore(item));
    });
  };

  escribirLista(baseHistoricaHuespedes, 'huespedes', hashesSync.huespedes, h => h.cedula || h.nombre, 'HUE');
  escribirLista(turnosHistoricos, 'turnos_historicos', hashesSync.turnos_historicos, t => t.id, 'TUR');
  escribirLista(ventasBar, 'ventas_bar', hashesSync.ventas_bar, v => v.id, 'VTA');

  await batch.commit();
}

async function crearRespaldoManualCloud() {
  const bridge = window.HotelNorteFirestore;
  const inst = bridge ? bridge.asegurarInstanciasFirebase() : null;
  if (!inst || !inst.auth.currentUser || !bridge.estaListo()) {
    if (typeof UIModal !== 'undefined') {
      UIModal.aviso({ titulo: 'Cloud No Conectado', mensaje: 'Inicie sesión con Google para guardar el respaldo en Cloud Firestore.', tipo: 'alerta' });
    }
    return false;
  }

  const { sdk, db } = inst;
  const ahora = new Date();
  const backupId = 'RESPALDO_' + ahora.toISOString().replace(/[:.]/g, '-');
  const email = normalizarEmailFirestore(inst.auth.currentUser.email);

  try {
    await sdk.setDoc(sdk.doc(db, 'respaldos_nube', backupId), {
      id: backupId,
      fechaCreacion: ahora.toISOString(),
      creadoPor: email,
      resumen: {
        diasRegistrados: Object.keys(registrosDiarios || {}).length,
        totalHuespedes: (baseHistoricaHuespedes || []).length,
        totalTurnosCerrados: (turnosHistoricos || []).length,
        totalVentasBar: (ventasBar || []).length
      },
      snapshot: sanitizarValorFirestore({
        habitaciones_config: habitacionesConfig,
        config_cajas: configCajas,
        empleados,
        productos_bar: productosBar,
        sesion_activa: sesionActiva,
        registros_diarios: registrosDiarios,
        huespedes_db: baseHistoricaHuespedes,
        turnos_historicos: turnosHistoricos,
        ventas_bar: ventasBar,
        reservas_booking: reservasBooking
      })
    });

    if (typeof UIModal !== 'undefined') {
      UIModal.aviso({
        titulo: 'Respaldo Guardado en Cloud Firestore',
        subtitulo: 'Colección: respaldos_nube',
        mensaje: `Copia de seguridad "${backupId}" almacenada de forma segura en la nube por ${email}.`,
        tipo: 'exito'
      });
    }
    return true;
  } catch (err) {
    console.error('Error creando respaldo en Firestore:', err);
    if (typeof UIModal !== 'undefined') {
      UIModal.aviso({ titulo: 'Error en Respaldo Cloud', mensaje: err.message || 'Verifique permisos o conexión.', tipo: 'alerta' });
    }
    return false;
  }
}
