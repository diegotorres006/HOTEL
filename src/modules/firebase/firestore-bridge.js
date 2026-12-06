/* ==========================================================================
   HOTEL NORTE — PUENTE EN TIEMPO REAL CON CLOUD FIRESTORE (EDICIÓN ESTÁNDAR)
   Archivo: src/modules/firebase/firestore-bridge.js
   Sincronización multi-terminal y caché IndexedDB persistente offline.
   ========================================================================== */

let _fbApp = null;
let _fbAuth = null;
let _fbDb = null;
let _cloudHydrated = false;
let _cloudReady = false;
let _cloudSoloLectura = false;
let _aplicandoSnapshotRemoto = false;
let _rolGoogleActual = 'recepcion';

const _hashesSync = {
  config: {},
  registros_diarios: {},
  huespedes: {},
  turnos_historicos: {},
  ventas_bar: {}
};

function asegurarInstanciasFirebase() {
  if (typeof window === 'undefined' || !window.FirebaseModularSDK || typeof FIREBASE_CONFIG_HOTEL_NORTE === 'undefined') {
    return null;
  }
  const sdk = window.FirebaseModularSDK;
  if (!_fbApp) {
    const apps = sdk.getApps();
    _fbApp = apps.length > 0 ? apps[0] : sdk.initializeApp(FIREBASE_CONFIG_HOTEL_NORTE);
  }
  if (!_fbAuth) {
    _fbAuth = sdk.getAuth(_fbApp);
    if (typeof sdk.setPersistence === 'function') {
      sdk.setPersistence(_fbAuth, sdk.browserLocalPersistence).catch(() => {});
    }
  }
  if (!_fbDb) {
    try {
      _fbDb = sdk.initializeFirestore(_fbApp, {
        localCache: sdk.persistentLocalCache({
          tabManager: sdk.persistentMultipleTabManager()
        })
      });
    } catch (e) {
      _fbDb = sdk.getFirestore(_fbApp);
    }
  }
  return { sdk, app: _fbApp, auth: _fbAuth, db: _fbDb };
}

function obtenerEmailOperadorCloud() {
  if (!_fbAuth || !_fbAuth.currentUser) return 'sistema';
  if (typeof obtenerEmailEfectivoUsuarioGoogle === 'function') {
    return obtenerEmailEfectivoUsuarioGoogle(_fbAuth.currentUser) || 'sistema';
  }
  return _fbAuth.currentUser.email
    ? normalizarEmailFirestore(_fbAuth.currentUser.email)
    : 'sistema';
}

function actualizarUIEstadoCloud(estado, detalle) {
  if (typeof actualizarIndicadorDisponibilidadBD === 'function') {
    actualizarIndicadorDisponibilidadBD(estado, detalle);
  }
}

function aplicarDocConfigDesdeNube(docId, data) {
  if (!data) return;
  const { updatedAt, updatedBy, ...rest } = data;
  const asignarLista = (items, storageKey, hashKey) => {
    const hash = JSON.stringify(sanitizarValorFirestore(items));
    _hashesSync.config[hashKey] = hash;
    try { localStorage.setItem('hotel_norte_' + storageKey, hash); } catch (e) {}
    return items;
  };

  if (docId === 'habitaciones' && Array.isArray(rest.items)) {
    habitacionesConfig = asignarLista(rest.items, 'habitaciones_config', 'habitaciones');
  } else if (docId === 'cajas' && typeof rest.fondoFijoHospedaje === 'number') {
    configCajas = { ...CONFIG_CAJAS_DEFAULT, ...rest };
    _hashesSync.config.cajas = JSON.stringify(sanitizarValorFirestore(configCajas));
    try { localStorage.setItem('hotel_norte_config_cajas', _hashesSync.config.cajas); } catch (e) {}
  } else if (docId === 'empleados' && Array.isArray(rest.items)) {
    empleados = asignarLista(rest.items, 'empleados', 'empleados');
  } else if (docId === 'productos_bar' && Array.isArray(rest.items)) {
    productosBar = asignarLista(rest.items, 'productos_bar', 'productos_bar');
  } else if (docId === 'sesion_activa' && 'data' in rest) {
    // Mantener la sesión independiente por computadora/navegador si ya hay un usuario con PIN validado en esta PC,
    // pero preservar y fusionar retiros/cuadres de Administradora para que ningún terminal los sobrescriba.
    const yaValidadoEnEstaPC = Boolean(typeof window !== 'undefined' && window._pinValidadoEnEstaCarga && sesionActiva && sesionActiva.empleado);
    if (!yaValidadoEnEstaPC) {
      sesionActiva = rest.data || null;
      _hashesSync.config.sesion_activa = JSON.stringify(sanitizarValorFirestore(sesionActiva));
      try { localStorage.setItem('hotel_norte_sesion_activa', _hashesSync.config.sesion_activa); } catch (e) {}
    } else if (rest.data && sesionActiva) {
      const rem = rest.data;
      const fusionarListaPorClave = (localArr, remArr, getKey) => {
        const res = Array.isArray(localArr) ? [...localArr] : [];
        const vistos = new Set(res.map(getKey));
        (Array.isArray(remArr) ? remArr : []).forEach(item => {
          if (!item) return;
          const k = getKey(item);
          if (!vistos.has(k)) {
            vistos.add(k);
            res.push(item);
          }
        });
        return res;
      };
      if (Array.isArray(rem.retirosAdmin) && rem.retirosAdmin.length > 0) {
        sesionActiva.retirosAdmin = fusionarListaPorClave(
          sesionActiva.retirosAdmin,
          rem.retirosAdmin,
          r => String(r?.id || `${r?.fecha || ''}|${r?.timestampIso || r?.hora || ''}|${r?.total || 0}`)
        );
      }
      if (!rem.fechaOperativa || rem.fechaOperativa === sesionActiva.fechaOperativa) {
        if (Array.isArray(rem.gastosTurno) && rem.gastosTurno.length > 0) {
          sesionActiva.gastosTurno = fusionarListaPorClave(
            sesionActiva.gastosTurno,
            rem.gastosTurno,
            g => String(g?.id || `${g?.fecha || ''}|${g?.hora || ''}|${g?.monto || 0}|${g?.concepto || ''}`)
          );
        }
        const retirosRegRemotos = (Array.isArray(rem.registros) ? rem.registros : [])
          .filter(r => r && String(r.tipo || '').toUpperCase() === 'RETIRO CAJA');
        if (retirosRegRemotos.length > 0) {
          sesionActiva.registros = fusionarListaPorClave(
            sesionActiva.registros,
            retirosRegRemotos,
            r => String(r?.detalleRetiro?.id || `${r?.tipo || ''}|${r?.hora || ''}|${r?.descripcion || ''}`)
          );
        }
      }
      try { localStorage.setItem('hotel_norte_sesion_activa', JSON.stringify(sanitizarValorFirestore(sesionActiva))); } catch (e) {}
    }
  } else if (docId === 'cuadres_admin' && Array.isArray(rest.items)) {
    cuadresAdmin = asignarLista(rest.items, 'cuadres_admin', 'cuadres_admin');
  } else if (docId === 'booking_reservas' && Array.isArray(rest.items)) {
    reservasBooking = asignarLista(rest.items, 'reservas_booking', 'booking_reservas');
  }
}

function construirPayloadConfig(docId, valor) {
  const email = obtenerEmailOperadorCloud();
  const limpio = sanitizarValorFirestore(valor);
  if (docId === 'cajas') {
    return { ...(limpio || CONFIG_CAJAS_DEFAULT), updatedAt: new Date().toISOString(), updatedBy: email };
  }
  if (docId === 'sesion_activa') {
    return { data: limpio || null, updatedAt: new Date().toISOString(), updatedBy: email };
  }
  return { items: Array.isArray(limpio) ? limpio : [], updatedAt: new Date().toISOString(), updatedBy: email };
}

function extraerListaDesdeSnapshot(snap, hashTarget, storageKey, sortFn) {
  const lista = [];
  Object.keys(hashTarget).forEach(k => delete hashTarget[k]);
  snap.forEach(d => {
    const { updatedAt, updatedBy, ...row } = d.data();
    lista.push(row);
    hashTarget[d.id] = JSON.stringify(sanitizarValorFirestore(row));
  });
  if (sortFn) lista.sort(sortFn);
  try { localStorage.setItem('hotel_norte_' + storageKey, JSON.stringify(lista)); } catch (e) {}
  return lista;
}

async function hidratarYSuscribirFirestore(opciones = {}) {
  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) return false;
  const inst = asegurarInstanciasFirebase();
  if (!inst) return false;
  const { sdk, db } = inst;
  const soloLectura = Boolean(opciones && opciones.soloLectura);
  _cloudSoloLectura = soloLectura;

  desuscribirListenersFirestore();
  actualizarUIEstadoCloud('connecting', soloLectura ? 'Cargando datos en vivo de Hotel Norte (Solo Lectura)...' : 'Sincronizando con Cloud Firestore...');

  try {
    const [snapConfig, snapDias, snapHuesp, snapTurnos, snapVentas] = await Promise.all([
      sdk.getDocs(sdk.collection(db, 'config_sistema')),
      sdk.getDocs(sdk.collection(db, 'registros_diarios')),
      sdk.getDocs(sdk.collection(db, 'huespedes')),
      sdk.getDocs(sdk.collection(db, 'turnos_historicos')),
      sdk.getDocs(sdk.collection(db, 'ventas_bar'))
    ]);

    _aplicandoSnapshotRemoto = true;

    if (snapConfig.empty) {
      if (!soloLectura && inst.auth && inst.auth.currentUser) {
        await sembrarEstadoInicialEnFirestore(inst, _hashesSync, obtenerEmailOperadorCloud());
      }
    } else {
      snapConfig.forEach(d => aplicarDocConfigDesdeNube(d.id, d.data()));

      // Si sesion_activa fue limpiada/eliminada en Firestore, limpiar también caché local
      const tieneDocSesionRemota = Array.isArray(snapConfig.docs)
        ? snapConfig.docs.some(d => d.id === 'sesion_activa')
        : true;
      if (!tieneDocSesionRemota) {
        sesionActiva = null;
        _hashesSync.config.sesion_activa = 'null';
        try { localStorage.setItem('hotel_norte_sesion_activa', 'null'); } catch (e) {}
      }

      const nuevoMap = {};
      _hashesSync.registros_diarios = {};
      snapDias.forEach(d => {
        const data = d.data();
        if (Array.isArray(data.habitaciones)) {
          nuevoMap[d.id] = data.habitaciones;
          _hashesSync.registros_diarios[d.id] = JSON.stringify(sanitizarValorFirestore(data.habitaciones));
        }
      });
      registrosDiarios = nuevoMap;
      try { localStorage.setItem('hotel_norte_registros_diarios', JSON.stringify(registrosDiarios)); } catch (e) {}

      if (snapHuesp.empty) {
        Object.keys(_hashesSync.huespedes).forEach(k => delete _hashesSync.huespedes[k]);
        baseHistoricaHuespedes = [];
        try { localStorage.setItem('hotel_norte_huespedes_db', '[]'); } catch (e) {}
      } else {
        let huespedesLocalesPrevios = [];
        try {
          const rawLocalHuesp = localStorage.getItem('hotel_norte_huespedes_db');
          if (rawLocalHuesp) {
            const parsedLocal = JSON.parse(rawLocalHuesp);
            if (Array.isArray(parsedLocal)) huespedesLocalesPrevios = parsedLocal;
          }
        } catch (e) {}
        if (huespedesLocalesPrevios.length === 0 && typeof baseHistoricaHuespedes !== 'undefined' && Array.isArray(baseHistoricaHuespedes)) {
          huespedesLocalesPrevios = [...baseHistoricaHuespedes];
        }

        const huespedesRemotos = [];
        Object.keys(_hashesSync.huespedes).forEach(k => delete _hashesSync.huespedes[k]);
        snapHuesp.forEach(d => {
          const { updatedAt, updatedBy, ...row } = d.data();
          huespedesRemotos.push(row);
          _hashesSync.huespedes[d.id] = JSON.stringify(sanitizarValorFirestore(row));
        });
        baseHistoricaHuespedes = typeof fusionarListaHuespedesRemotaYLocal === 'function'
          ? fusionarListaHuespedesRemotaYLocal(huespedesRemotos, huespedesLocalesPrevios)
          : huespedesRemotos;
        if (typeof reconciliarProcedenciasDesdeRegistrosDiarios === 'function') {
          reconciliarProcedenciasDesdeRegistrosDiarios(baseHistoricaHuespedes, registrosDiarios);
        }
        try { localStorage.setItem('hotel_norte_huespedes_db', JSON.stringify(baseHistoricaHuespedes)); } catch (e) {}
      }

      turnosHistoricos = extraerListaDesdeSnapshot(snapTurnos, _hashesSync.turnos_historicos, 'turnos_historicos',
        (a, b) => String(b.horaFin || b.horaInicio || '').localeCompare(String(a.horaFin || a.horaInicio || '')));
      ventasBar = extraerListaDesdeSnapshot(snapVentas, _hashesSync.ventas_bar, 'ventas_bar',
        (a, b) => Number(b.id || 0) - Number(a.id || 0));

      // Si la base operativa arrancó en cero (todos los registros de prueba borrados), limpiar también
      // restos de asistencia/actividades/anticipos de prueba en el documento de empleados preservando nómina y PINs.
      if (snapDias.empty && snapTurnos.empty && snapVentas.empty && snapHuesp.empty && Array.isArray(empleados)) {
        let huboLimpiezaEmp = false;
        empleados = empleados.map(emp => {
          const tieneAsis = emp && emp.asistenciaDiaria && Object.keys(emp.asistenciaDiaria).length > 0;
          const tieneAct = emp && emp.actividadesDiarias && Object.keys(emp.actividadesDiarias).length > 0;
          const tieneAnt = emp && Array.isArray(emp.anticipos) && emp.anticipos.length > 0;
          if (tieneAsis || tieneAct || tieneAnt) {
            huboLimpiezaEmp = true;
            return { ...emp, asistenciaDiaria: {}, actividadesDiarias: {}, anticipos: [] };
          }
          return emp;
        });
        if (huboLimpiezaEmp) {
          _hashesSync.config.empleados = '';
          try { localStorage.setItem('hotel_norte_empleados', JSON.stringify(empleados)); } catch (e) {}
          if (typeof window !== 'undefined') window._pendienteSyncLimpiezaEmpleados = true;
        }
      }
    }

    _aplicandoSnapshotRemoto = false;
    _cloudHydrated = true;
    _cloudReady = true;

    if (!soloLectura) {
      if (typeof window !== 'undefined' && window._pendienteSyncLimpiezaEmpleados && inst.auth && inst.auth.currentUser) {
        window._pendienteSyncLimpiezaEmpleados = false;
        sincronizarTablaConFirestore('empleados', empleados).catch(() => {});
      }
      if (inst.auth && inst.auth.currentUser && Array.isArray(baseHistoricaHuespedes) && baseHistoricaHuespedes.length > 0) {
        const diffHuesp = extraerCambiosListaPorId(baseHistoricaHuespedes, h => String(h.cedula || h.nombre || '').trim(), _hashesSync.huespedes);
        if (diffHuesp.upsert.length > 0) {
          sincronizarTablaConFirestore('huespedes_db', baseHistoricaHuespedes).catch(() => {});
        }
      }
      suscribirTiempoRealFirestore(inst);
    }
    refrescarVistasDespuesDeSync();
    actualizarUIEstadoCloud(navigator.onLine ? 'online' : 'offline', soloLectura ? 'Modo Pruebas (Lectura en Vivo)' : '');
    return true;
  } catch (err) {
    _aplicandoSnapshotRemoto = false;
    console.error('Error hidratando Firestore:', err);
    actualizarUIEstadoCloud('error', err.message || 'Error de conexión Firestore');
    return false;
  }
}

async function sincronizarTablaConFirestore(clave, valor) {
  if (typeof esModoDemoAislado === 'function' && esModoDemoAislado()) return;
  if (_cloudSoloLectura || !_cloudHydrated || _aplicandoSnapshotRemoto) return;
  const inst = asegurarInstanciasFirebase();
  if (!inst || !inst.auth.currentUser) return;
  const { sdk, db } = inst;
  const email = obtenerEmailOperadorCloud();

  try {
    const mapaConfig = {
      habitaciones_config: 'habitaciones',
      config_cajas: 'cajas',
      cuadres_admin: 'cuadres_admin',
      empleados: 'empleados',
      productos_bar: 'productos_bar',
      sesion_activa: 'sesion_activa',
      reservas_booking: 'booking_reservas',
      booking_reservas: 'booking_reservas'
    };

    if (mapaConfig[clave]) {
      const docId = mapaConfig[clave];
      const hash = JSON.stringify(sanitizarValorFirestore(valor));
      if (_hashesSync.config[docId] === hash) return;
      _hashesSync.config[docId] = hash;
      await sdk.setDoc(sdk.doc(db, 'config_sistema', docId), construirPayloadConfig(docId, valor));
      actualizarUIEstadoCloud(navigator.onLine ? 'online' : 'offline');
      return;
    }

    if (clave === 'registros_diarios') {
      const diff = calcularCambiosPorClaveMapa(valor, _hashesSync.registros_diarios);
      if (diff.cambiadas.length === 0 && diff.eliminadas.length === 0) return;
      const batch = sdk.writeBatch(db);
      diff.cambiadas.forEach(item => {
        _hashesSync.registros_diarios[item.key] = item.hash;
        batch.set(sdk.doc(db, 'registros_diarios', item.key), {
          fecha: item.key,
          habitaciones: sanitizarValorFirestore(item.valor),
          updatedAt: new Date().toISOString(),
          updatedBy: email
        });
      });
      diff.eliminadas.forEach(fecha => {
        delete _hashesSync.registros_diarios[fecha];
        batch.delete(sdk.doc(db, 'registros_diarios', fecha));
      });
      await batch.commit();
      actualizarUIEstadoCloud(navigator.onLine ? 'online' : 'offline');
      return;
    }

    const configColeccion = {
      huespedes_db: { col: 'huespedes', hashMap: _hashesSync.huespedes, getId: h => String(h.cedula || h.nombre || '').trim() },
      turnos_historicos: { col: 'turnos_historicos', hashMap: _hashesSync.turnos_historicos, getId: t => t.id },
      ventas_bar: { col: 'ventas_bar', hashMap: _hashesSync.ventas_bar, getId: v => v.id }
    };

    if (configColeccion[clave]) {
      const meta = configColeccion[clave];
      const diff = extraerCambiosListaPorId(valor, meta.getId, meta.hashMap);
      if (diff.upsert.length === 0) return;
      const ahoraSyncIso = typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet().toISOString() : new Date().toISOString();
      const payloads = diff.upsert.map(u => ({
        docId: u.docId,
        hash: u.hash,
        payload: clave === 'huespedes_db' && typeof sanitizarHuespedParaFirestore === 'function'
          ? sanitizarHuespedParaFirestore(u.data, email)
          : { ...u.data, updatedAt: ahoraSyncIso, updatedBy: email }
      }));

      try {
        const batch = sdk.writeBatch(db);
        payloads.forEach(p => {
          batch.set(sdk.doc(db, meta.col, p.docId), p.payload);
        });
        await batch.commit();
        payloads.forEach(p => { meta.hashMap[p.docId] = p.hash; });
        actualizarUIEstadoCloud(navigator.onLine ? 'online' : 'offline');
      } catch (batchErr) {
        // Respaldo individual para que un documento heredado nunca bloquee el guardado de los demás huéspedes
        let okCount = 0;
        let lastErr = batchErr;
        for (const p of payloads) {
          try {
            await sdk.setDoc(sdk.doc(db, meta.col, p.docId), p.payload);
            meta.hashMap[p.docId] = p.hash;
            okCount++;
          } catch (singleErr) {
            lastErr = singleErr;
            console.error(`Error guardando doc "${meta.col}/${p.docId}":`, singleErr);
          }
        }
        if (okCount === 0) throw lastErr;
        actualizarUIEstadoCloud(navigator.onLine ? 'online' : 'offline');
      }
    }
  } catch (err) {
    console.error(`Error sincronizando "${clave}" con Firestore:`, err);
    actualizarUIEstadoCloud('error', err.message || 'Error guardando en Firestore');
  }
}

window.HotelNorteFirestore = {
  asegurarInstanciasFirebase,
  hidratarYSuscribirFirestore,
  desuscribirListenersFirestore,
  sincronizarTablaConFirestore,
  crearRespaldoManualCloud,
  estaListo: () => _cloudReady && _cloudHydrated,
  esSoloLectura: () => _cloudSoloLectura,
  obtenerRolGoogle: () => _rolGoogleActual,
  establecerRolGoogle: (r) => { _rolGoogleActual = r; }
};
