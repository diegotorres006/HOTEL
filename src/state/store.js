/* ==========================================================================
   HOTEL NORTE — ESTADO GLOBAL Y GENERADOR DE HABITACIONES (MODO PRODUCCIÓN)
   Archivo: src/state/store.js
   35 Habitaciones Reales · Capacidad 100 Personas · Sin Datos Ficticios
   ========================================================================== */

let FECHA_HOY = typeof formatearFechaLocalISO === 'function' ? formatearFechaLocalISO() : (() => { const d = new Date(Date.now() - 3 * 3600000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();

let empleados = cargarStorage('empleados', EMPLEADOS_DEFAULT);
let turnosHistoricos = cargarStorage('turnos_historicos', TURNOS_HISTORICOS_DEFAULT);
let baseHistoricaHuespedes = cargarStorage('huespedes_db', HUESPEDES_DEFAULT);
let registrosDiarios = cargarStorage('registros_diarios', {});
let sesionActiva = cargarStorage('sesion_activa', null);

// Migración automática de horarios antiguos hacia los 3 turnos oficiales vigentes
function normalizarTurnoOficial(turnoStr) {
  if (!turnoStr) return TURNOS_HOTEL_NORTE.MANANA;
  if (typeof MIGRACION_TURNOS_LEGACY !== 'undefined' && MIGRACION_TURNOS_LEGACY[turnoStr]) {
    return MIGRACION_TURNOS_LEGACY[turnoStr];
  }
  return turnoStr;
}

if (Array.isArray(empleados)) {
  let cambioEmp = false;
  empleados.forEach(e => {
    const norm = normalizarTurnoOficial(e.turno);
    if (norm !== e.turno) {
      e.turno = norm;
      cambioEmp = true;
    }
    if (!e.asistenciaDiaria || typeof e.asistenciaDiaria !== 'object') {
      e.asistenciaDiaria = {};
    }
    if (!Array.isArray(e.anticipos)) {
      e.anticipos = [];
    }
    if (typeof e.tarifaHora !== 'number' || Number.isNaN(e.tarifaHora)) {
      e.tarifaHora = Number(e.tarifaHora) || 0;
    }
  });
  if (cambioEmp && typeof guardarStorage === 'function') {
    guardarStorage('empleados', empleados);
  }
}
if (sesionActiva) {
  if (sesionActiva.turno) sesionActiva.turno = normalizarTurnoOficial(sesionActiva.turno);
  if (sesionActiva.empleado?.turno) sesionActiva.empleado.turno = normalizarTurnoOficial(sesionActiva.empleado.turno);
}

function migrarCatalogoBarOficial(listaActual, persistir = false) {
  if (typeof CATALOGO_BAR_VERSION_2026 === 'undefined' || !Array.isArray(PRODUCTOS_BAR_DEFAULT)) {
    return Array.isArray(listaActual) ? listaActual : [];
  }
  if (!Array.isArray(listaActual) || listaActual.length === 0) {
    const nuevo = PRODUCTOS_BAR_DEFAULT.map(p => ({ ...p, catalogoVersion: CATALOGO_BAR_VERSION_2026 }));
    if (persistir && (typeof _aplicandoSnapshotRemoto === 'undefined' || !_aplicandoSnapshotRemoto)) {
      productosBar = nuevo;
      if (typeof guardarStorage === 'function') guardarStorage('productos_bar', productosBar, true);
    }
    return nuevo;
  }

  const yaMigrado = listaActual.some(p => p && p.catalogoVersion === CATALOGO_BAR_VERSION_2026);
  if (yaMigrado) return listaActual;

  // Conservar únicamente productos personalizados ajenos al catálogo ficticio inicial anterior
  const catsLegacy = new Set(['Bebidas Frías', 'Cervezas y Licores', 'Cafetería y Calientes', 'Snacks y Golosinas']);
  const esPrevBar42 = listaActual.some(p => p && p.catalogoVersion === '2026-11-bar-42p');
  const personalizados = esPrevBar42
    ? listaActual.filter(p => p && !PRODUCTOS_BAR_DEFAULT.some(d => d.nombre.toLowerCase() === String(p.nombre || '').toLowerCase())).map(p => ({ ...p, catalogoVersion: CATALOGO_BAR_VERSION_2026 }))
    : listaActual
        .filter(p => p && !catsLegacy.has(p.categoria) && !(typeof p.codigo === 'string' && /^BAR-0(0[1-9]|1[0-8])$/.test(p.codigo)))
        .map(p => ({ ...p, catalogoVersion: CATALOGO_BAR_VERSION_2026 }));

  const resultado = [
    ...PRODUCTOS_BAR_DEFAULT.map(p => ({ ...p, catalogoVersion: CATALOGO_BAR_VERSION_2026 })),
    ...personalizados.filter(c => !PRODUCTOS_BAR_DEFAULT.some(d => d.nombre.toLowerCase() === String(c.nombre || '').toLowerCase()))
  ];

  if (persistir && (typeof _aplicandoSnapshotRemoto === 'undefined' || !_aplicandoSnapshotRemoto)) {
    productosBar = resultado;
    if (typeof guardarStorage === 'function') {
      guardarStorage('productos_bar', productosBar, true);
    }
  }
  return resultado;
}

function obtenerProductosBar() {
  productosBar = migrarCatalogoBarOficial(productosBar, true);
  return productosBar;
}

let productosBar = migrarCatalogoBarOficial(cargarStorage('productos_bar', PRODUCTOS_BAR_DEFAULT), false);
let ventasBar = cargarStorage('ventas_bar', []);
let habitacionesConfig = cargarStorage('habitaciones_config', DISTRIBUCION_HOTEL_NORTE);
let configCajas = cargarStorage('config_cajas', CONFIG_CAJAS_DEFAULT);
let cuadresAdmin = cargarStorage('cuadres_admin', []);
if (!Array.isArray(cuadresAdmin)) cuadresAdmin = [];
if (!configCajas || typeof configCajas.fondoFijoHospedaje !== 'number') {
  configCajas = { ...CONFIG_CAJAS_DEFAULT, ...(configCajas || {}) };
}

function migrarCatalogoHabitacionesOficial(listaConfig, persistir = false) {
  if (!Array.isArray(listaConfig) || listaConfig.length === 0) {
    return DISTRIBUCION_HOTEL_NORTE.map(h => ({ ...h, catalogoVersion: CATALOGO_AUDIO_VERSION_2026 }));
  }

  let modificado = false;
  const resultado = listaConfig.map(item => ({ ...item }));
  const yaMigrado61 = resultado.some(h => h && (h.catalogoVersion === '2026-11-audio-61h' || h.catalogoVersion === CATALOGO_AUDIO_VERSION_2026));
  const yaMigradoTarifas = resultado.some(h => h && h.catalogoVersion === CATALOGO_AUDIO_VERSION_2026);
  const mapaBase = new Map(DISTRIBUCION_HOTEL_NORTE.map(d => [d.id, d]));

  resultado.forEach(h => {
    const def = mapaBase.get(h.id);
    if (typeof h.conBano !== 'boolean') {
      h.conBano = def ? def.conBano !== false : true;
      modificado = true;
    }
    if (!yaMigrado61 && h.id === 37 && def) {
      const esLegacyPdf37 = Number(h.capacidad) === 4 && String(h.descripcionCamas || '').toUpperCase().includes('2 CAMAS DE 2 PLAZAS');
      if (esLegacyPdf37) {
        Object.assign(h, {
          capacidad: def.capacidad,
          tipo: def.tipo,
          categoriaFiltro: def.categoriaFiltro,
          descripcionCamas: def.descripcionCamas,
          camas: def.camas,
          tarifa: def.tarifa,
          conBano: def.conBano
        });
        modificado = true;
      }
    }
    if (!yaMigradoTarifas && def && !h.tarifaPersonalizadaAdmin && typeof aplicarReglaTarifaOficialAHabitacion === 'function') {
      aplicarReglaTarifaOficialAHabitacion(h);
      h.catalogoVersion = CATALOGO_AUDIO_VERSION_2026;
      modificado = true;
    } else if (!h.reglaTarifa && def && typeof aplicarReglaTarifaOficialAHabitacion === 'function') {
      const tarifaPrev = h.tarifa;
      aplicarReglaTarifaOficialAHabitacion(h);
      if (h.tarifaPersonalizadaAdmin && tarifaPrev > 0) h.tarifa = tarifaPrev;
      modificado = true;
    }
  });

  if (!yaMigrado61) {
    DISTRIBUCION_HOTEL_NORTE.forEach(def => {
      if (!resultado.some(h => Number(h.id) === Number(def.id))) {
        resultado.push({ ...def, catalogoVersion: CATALOGO_AUDIO_VERSION_2026 });
        modificado = true;
      }
    });
  }
  if (!yaMigradoTarifas) {
    resultado.forEach(h => {
      if (h.catalogoVersion !== CATALOGO_AUDIO_VERSION_2026) {
        h.catalogoVersion = CATALOGO_AUDIO_VERSION_2026;
        modificado = true;
      }
    });
  }

  const ordenado = typeof ordenarListaHabitacionesCatalogo === 'function'
    ? ordenarListaHabitacionesCatalogo(resultado)
    : resultado;

  if (!modificado && ordenado.some((h, idx) => h.id !== resultado[idx]?.id)) {
    modificado = true;
  }

  if (modificado && persistir && (typeof _aplicandoSnapshotRemoto === 'undefined' || !_aplicandoSnapshotRemoto)) {
    habitacionesConfig = ordenado;
    if (typeof guardarStorage === 'function') {
      guardarStorage('habitaciones_config', habitacionesConfig, false);
    }
  }

  return ordenado;
}

function obtenerHabitacionesConfig() {
  if (!Array.isArray(habitacionesConfig) || habitacionesConfig.length === 0) {
    habitacionesConfig = DISTRIBUCION_HOTEL_NORTE.map(h => ({ ...h, catalogoVersion: CATALOGO_AUDIO_VERSION_2026 }));
  }
  habitacionesConfig = migrarCatalogoHabitacionesOficial(habitacionesConfig, true);
  return habitacionesConfig;
}

/**
 * Configuración de Temporada / Ajuste Dinámico de Tarifas (Normal / Fin de Semana / Feriado).
 * Sincronizada vía localStorage y habitaciones_config[0].temporadaConfig (Cloud Firestore).
 */
function obtenerConfigTemporadaTarifas() {
  const base = (typeof CONFIG_TEMPORADA_DEFAULT !== 'undefined' && CONFIG_TEMPORADA_DEFAULT)
    ? { ...CONFIG_TEMPORADA_DEFAULT }
    : { modo: 'normal', precioMatrimonialFinSemana: 25, recargoFeriadoPorPersona: 3, precioMatrimonialFeriado: 30, incluirEconomicasFeriado: true, etiquetaFeriado: 'Feriado' };

  if (Array.isArray(habitacionesConfig) && habitacionesConfig[0] && habitacionesConfig[0].temporadaConfig && typeof habitacionesConfig[0].temporadaConfig === 'object') {
    return { ...base, ...habitacionesConfig[0].temporadaConfig };
  }
  if (typeof cargarStorage === 'function') {
    const local = cargarStorage('config_temporada_tarifas', null);
    if (local && typeof local === 'object') return { ...base, ...local };
  }
  return base;
}

function guardarConfigTemporadaTarifas(nuevaCfg) {
  const actual = obtenerConfigTemporadaTarifas();
  const modoValido = ['normal', 'fin_semana', 'feriado'].includes(nuevaCfg?.modo) ? nuevaCfg.modo : actual.modo;
  const limpia = {
    modo: modoValido,
    precioMatrimonialFinSemana: Math.max(1, Math.round((Number(nuevaCfg?.precioMatrimonialFinSemana ?? actual.precioMatrimonialFinSemana) || 25) * 100) / 100),
    recargoFeriadoPorPersona: Math.max(0, Math.round((Number(nuevaCfg?.recargoFeriadoPorPersona ?? actual.recargoFeriadoPorPersona) || 0) * 100) / 100),
    precioMatrimonialFeriado: Math.max(1, Math.round((Number(nuevaCfg?.precioMatrimonialFeriado ?? actual.precioMatrimonialFeriado) || 30) * 100) / 100),
    incluirEconomicasFeriado: nuevaCfg?.incluirEconomicasFeriado !== undefined ? Boolean(nuevaCfg.incluirEconomicasFeriado) : Boolean(actual.incluirEconomicasFeriado),
    etiquetaFeriado: String(nuevaCfg?.etiquetaFeriado ?? actual.etiquetaFeriado ?? 'Feriado').trim().slice(0, 40) || 'Feriado'
  };

  const cfgHabs = obtenerHabitacionesConfig();
  if (Array.isArray(cfgHabs) && cfgHabs.length > 0) {
    cfgHabs[0].temporadaConfig = { ...limpia };
    if (typeof guardarStorage === 'function') {
      guardarStorage('config_temporada_tarifas', limpia, false);
      guardarStorage('habitaciones_config', cfgHabs, true);
    }
  }
  return limpia;
}

let empleadoLoginSeleccionado = null;
let pinActual = '';

let fechaSeleccionada = FECHA_HOY;
let filtroActivo = 'todas';
let filtroPisoActivo = 'todos';
let filtroTipoActivo = 'todos';
let habitacionSeleccionada = null;
let busquedaActivosTexto = '';
let modoVistaActual = 'rack';

const RESERVAS_BOOKING_DEFAULT = [];
let reservasBooking = cargarStorage('reservas_booking', RESERVAS_BOOKING_DEFAULT);

function generarHabitacionesParaFecha(fechaStr) {
  const cfg = obtenerHabitacionesConfig();
  return cfg.map((dist) => ({
    id: dist.id,
    numero: dist.numero,
    piso: dist.piso,
    pisoCorto: dist.pisoCorto,
    pisoId: dist.pisoId,
    capacidad: dist.capacidad,
    tipo: dist.tipo,
    categoriaFiltro: dist.categoriaFiltro,
    descripcionCamas: dist.descripcionCamas,
    camas: dist.camas,
    tarifa: dist.tarifa,
    reglaTarifa: dist.reglaTarifa || null,
    precioPorPersona: dist.precioPorPersona ?? null,
    precio1Persona: dist.precio1Persona ?? null,
    precioPareja: dist.precioPareja ?? null,
    precioGrupo45: dist.precioGrupo45 ?? null,
    conVentana: Boolean(dist.conVentana),
    esEconomica: Boolean(dist.esEconomica),
    aplicaFinDeSemana: Boolean(dist.aplicaFinDeSemana),
    tarifaPersonalizadaAdmin: Boolean(dist.tarifaPersonalizadaAdmin),
    conBano: dist.conBano !== false,
    estado: 'libre',
    venceHoy: false,
    huesped: null,
    noches: 1,
    fechaIngreso: fechaStr,
    fechaSalida: nextDay(fechaStr),
    adultos: dist.capacidad,
    ninos: 0,
    detallePersonas: '',
    noAseo: false,
    noLlegoADormir: false,
    estadoRevisionAusencia: '',
    vieneConCarro: false,
    placa: '',
    observacionesHuesped: '',
    controles: 0,
    toallas: 0,
    toallasPorDia: {},
    pagado: 0,
    debito: 0,
    registradoPor: null,
    modificadoPor: null,
    horaRegistro: null,
    horaEntrada: null,
    horaPago: null,
    horaModificacion: null,
    fechaModificacion: null,
    numHuespedes: dist.capacidad,
    turnoRegistro: null,
    cargosBar: [],
    cargosLavanderia: [],
    cargosPrestamo: [],
    reembolsos: [],
    totalReembolsado: 0,
    estanciasPasadas: [],
    historialCambios: []
  }));
}

function obtenerHabitacionesDia(fechaStr) {
  const cfg = obtenerHabitacionesConfig();
  const cached = registrosDiarios[fechaStr];
  if (
    !cached ||
    cached.length !== cfg.length ||
    !cached[0]?.piso ||
    !cached[0]?.categoriaFiltro ||
    cached.some((h, idx) => !cfg[idx] || h.id !== cfg[idx].id || typeof h.conBano !== 'boolean' || (h.id === 37 && h.descripcionCamas !== cfg[idx].descripcionCamas && String(h.descripcionCamas || '').includes('2 CAMAS DE 2 PLAZAS')))
  ) {
    if (cached && Array.isArray(cached) && cached.length > 0) {
      const mapaExistentes = new Map(cached.map(h => [h.id, h]));
      registrosDiarios[fechaStr] = cfg.map(dist => {
        const existente = mapaExistentes.get(dist.id);
        if (existente) {
          existente.numero = dist.numero;
          existente.piso = dist.piso;
          existente.pisoCorto = dist.pisoCorto;
          existente.pisoId = dist.pisoId;
          existente.capacidad = dist.capacidad;
          existente.tipo = dist.tipo;
          existente.categoriaFiltro = dist.categoriaFiltro;
          existente.descripcionCamas = dist.descripcionCamas;
          existente.camas = dist.camas;
          existente.tarifa = dist.tarifa;
          existente.conBano = dist.conBano !== false;
          if (!existente.cargosBar) existente.cargosBar = [];
          if (!existente.cargosLavanderia) existente.cargosLavanderia = [];
          if (!existente.cargosPrestamo) existente.cargosPrestamo = [];
          if (!existente.estanciasPasadas) existente.estanciasPasadas = [];
          if (!existente.toallasPorDia) existente.toallasPorDia = {};
          if (typeof existente.noches !== 'number') existente.noches = 1;
          if (typeof existente.adultos !== 'number') existente.adultos = existente.numHuespedes || dist.capacidad;
          if (typeof existente.ninos !== 'number') existente.ninos = 0;
          if (typeof existente.noAseo !== 'boolean') existente.noAseo = false;
      if (typeof existente.noLlegoADormir !== 'boolean') existente.noLlegoADormir = false;
      if (typeof existente.estadoRevisionAusencia !== 'string') existente.estadoRevisionAusencia = '';
      if (!Array.isArray(existente.reembolsos)) existente.reembolsos = [];
      if (typeof existente.totalReembolsado !== 'number') existente.totalReembolsado = 0;
          if (typeof existente.vieneConCarro !== 'boolean') existente.vieneConCarro = Boolean(existente.placa);
          return existente;
        } else {
          return {
            id: dist.id,
            numero: dist.numero,
            piso: dist.piso,
            pisoCorto: dist.pisoCorto,
            pisoId: dist.pisoId,
            capacidad: dist.capacidad,
            tipo: dist.tipo,
            categoriaFiltro: dist.categoriaFiltro,
            descripcionCamas: dist.descripcionCamas,
            camas: dist.camas,
            tarifa: dist.tarifa,
            conBano: dist.conBano !== false,
    estado: 'libre',
            venceHoy: false,
            huesped: null,
            noches: 1,
            fechaIngreso: fechaStr,
            fechaSalida: nextDay(fechaStr),
            adultos: dist.capacidad,
            ninos: 0,
            detallePersonas: '',
            noAseo: false,
    noLlegoADormir: false,
    estadoRevisionAusencia: '',
            vieneConCarro: false,
            placa: '',
            observacionesHuesped: '',
            controles: 0,
            toallas: 0,
            toallasPorDia: {},
            pagado: 0,
            debito: 0,
            registradoPor: null,
            modificadoPor: null,
            horaRegistro: null,
            horaEntrada: null,
            horaPago: null,
            horaModificacion: null,
            fechaModificacion: null,
            numHuespedes: dist.capacidad,
            turnoRegistro: null,
            cargosBar: [],
            cargosLavanderia: [],
            cargosPrestamo: [],
    reembolsos: [],
    totalReembolsado: 0,
            estanciasPasadas: [],
            historialCambios: []
          };
        }
      });
    } else {
      registrosDiarios[fechaStr] = generarHabitacionesParaFecha(fechaStr);
    }
    guardarStorage('registros_diarios', registrosDiarios);
  }
  // Asegurar compatibilidad para habitaciones ya en caché (y sincronizar metadatos de tarifa oficial)
  if (Array.isArray(registrosDiarios[fechaStr])) {
    const mapaCfgDia = new Map(cfg.map(x => [x.id, x]));
    registrosDiarios[fechaStr].forEach(h => {
      const dCfg = mapaCfgDia.get(h.id);
      if (typeof h.conBano !== 'boolean') {
        h.conBano = dCfg ? dCfg.conBano !== false : true;
      }
      if (dCfg) {
        if (!h.reglaTarifa && dCfg.reglaTarifa) {
          h.reglaTarifa = dCfg.reglaTarifa;
          h.precioPorPersona = dCfg.precioPorPersona ?? null;
          h.precio1Persona = dCfg.precio1Persona ?? null;
          h.precioPareja = dCfg.precioPareja ?? null;
          h.precioGrupo45 = dCfg.precioGrupo45 ?? null;
          h.conVentana = Boolean(dCfg.conVentana);
          h.esEconomica = Boolean(dCfg.esEconomica);
          h.aplicaFinDeSemana = Boolean(dCfg.aplicaFinDeSemana);
          if (h.estado === 'libre') h.tarifa = dCfg.tarifa;
        }
        h.tarifaPersonalizadaAdmin = Boolean(dCfg.tarifaPersonalizadaAdmin);
        if (dCfg.tarifaPersonalizadaAdmin && h.estado === 'libre') {
          h.tarifa = dCfg.tarifa;
        }
      }
      if (!h.cargosBar) h.cargosBar = [];
      if (!h.cargosLavanderia) h.cargosLavanderia = [];
      if (!h.cargosPrestamo) h.cargosPrestamo = [];
      if (!h.estanciasPasadas) h.estanciasPasadas = [];
      if (!Array.isArray(h.historialCambios)) h.historialCambios = [];
      if (!h.toallasPorDia) h.toallasPorDia = {};
      if (typeof h.noches !== 'number') h.noches = 1;
      if (typeof h.adultos !== 'number') h.adultos = h.numHuespedes || h.capacidad || 1;
      if (typeof h.ninos !== 'number') h.ninos = 0;
      if (typeof h.noAseo !== 'boolean') h.noAseo = false;
      if (typeof h.noLlegoADormir !== 'boolean') h.noLlegoADormir = false;
      if (typeof h.estadoRevisionAusencia !== 'string') h.estadoRevisionAusencia = '';
      if (!Array.isArray(h.reembolsos)) h.reembolsos = [];
      if (typeof h.totalReembolsado !== 'number') h.totalReembolsado = 0;
      if (typeof h.vieneConCarro !== 'boolean') h.vieneConCarro = Boolean(h.placa);
    });
  }
  return registrosDiarios[fechaStr];
}

function obtenerFechaLocalISO(fechaRef = null) {
  if (typeof formatearFechaLocalISO === 'function') {
    if (fechaRef === null || fechaRef === undefined) return formatearFechaLocalISO();
    const d = fechaRef instanceof Date ? fechaRef : new Date(fechaRef);
    if (Number.isNaN(d.getTime())) return FECHA_HOY;
    return formatearFechaLocalISO(d);
  }
  const raw = fechaRef instanceof Date ? fechaRef : new Date(fechaRef || Date.now());
  if (Number.isNaN(raw.getTime())) return FECHA_HOY;
  const d = new Date(raw.getTime() - 3 * 3600000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function obtenerOperadorActivoNombre() {
  return (sesionActiva && sesionActiva.empleado && sesionActiva.empleado.nombre)
    ? sesionActiva.empleado.nombre
    : 'Sin Operador';
}

function obtenerOperadorActivoId() {
  return (sesionActiva && sesionActiva.empleado && sesionActiva.empleado.id !== undefined)
    ? sesionActiva.empleado.id
    : null;
}

function asegurarObjetoAsistenciaEmpleado(emp, fechaDia = obtenerFechaLocalISO()) {
  if (!emp) return null;
  if (!emp.asistenciaDiaria || typeof emp.asistenciaDiaria !== 'object') {
    emp.asistenciaDiaria = {};
  }
  if (!emp.asistenciaDiaria[fechaDia]) {
    emp.asistenciaDiaria[fechaDia] = {
      fecha: fechaDia,
      empleadoId: emp.id,
      empleadoNombre: emp.nombre,
      horaIngreso: null,
      horaSalida: null,
      primerPinAt: null,
      ultimoPinAt: null,
      registrosPinCount: 0,
      minutosTrabajados: 0,
      horasTrabajadas: 0,
      tarifaHora: Number(emp.tarifaHora) || 0,
      sueldoCalculado: 0
    };
  }
  return emp.asistenciaDiaria[fechaDia];
}

function registrarIngresoPinDia(empleado, fechaHora = new Date()) {
  if (!empleado) return null;
  const ahora = fechaHora instanceof Date ? fechaHora : new Date(fechaHora);
  const fechaDia = obtenerFechaLocalISO(ahora);
  const empReal = (Array.isArray(empleados)
    ? empleados.find(e => e.id === empleado.id || (empleado.pin && e.pin === empleado.pin))
    : null) || empleado;

  const reg = asegurarObjetoAsistenciaEmpleado(empReal, fechaDia);
  const iso = ahora.toISOString();
  if (!reg.horaIngreso) {
    reg.horaIngreso = iso;
    reg.primerPinAt = iso;
  }
  reg.ultimoPinAt = iso;
  reg.registrosPinCount = (Number(reg.registrosPinCount) || 0) + 1;
  reg.empleadoNombre = empReal.nombre;
  reg.tarifaHora = Number(empReal.tarifaHora) || Number(reg.tarifaHora) || 0;
  if (reg.horaIngreso && reg.horaSalida) {
    const ms = Math.max(0, new Date(reg.horaSalida).getTime() - new Date(reg.horaIngreso).getTime());
    reg.minutosTrabajados = Math.round(ms / 60000);
    reg.horasTrabajadas = Number((ms / 3600000).toFixed(4));
    reg.sueldoCalculado = Number((reg.horasTrabajadas * reg.tarifaHora).toFixed(2));
  }
  // Si el empleado vuelve a ingresar su PIN ese día, puede seguir editando sus actividades del día
  if (empReal.actividadesDiarias && empReal.actividadesDiarias[fechaDia]) {
    empReal.actividadesDiarias[fechaDia].bloqueadoEnSalida = false;
  }
  if (empReal !== empleado) {
    empleado.asistenciaDiaria = empReal.asistenciaDiaria;
    empleado.tarifaHora = empReal.tarifaHora;
    if (empReal.actividadesDiarias) empleado.actividadesDiarias = empReal.actividadesDiarias;
  }
  if (typeof guardarStorage === 'function' && Array.isArray(empleados)) {
    guardarStorage('empleados', empleados, true);
  }
  return reg;
}

function registrarSalidaEmpleadoDia(empleado, fechaHora = new Date()) {
  if (!empleado) return null;
  const ahora = fechaHora instanceof Date ? fechaHora : new Date(fechaHora);
  const empReal = (Array.isArray(empleados)
    ? empleados.find(e => e.id === empleado.id || (empleado.pin && e.pin === empleado.pin))
    : null) || empleado;

  const fechaHoyLocal = obtenerFechaLocalISO(ahora);
  const fechaAyerDate = new Date(ahora.getTime() - 86400000);
  const fechaAyerLocal = obtenerFechaLocalISO(fechaAyerDate);

  let fechaObjetivo = fechaHoyLocal;
  const regHoy = empReal.asistenciaDiaria && empReal.asistenciaDiaria[fechaHoyLocal];
  const regAyer = empReal.asistenciaDiaria && empReal.asistenciaDiaria[fechaAyerLocal];
  const horaLocalSalida = typeof obtenerPartesHoraEcuador === 'function'
    ? obtenerPartesHoraEcuador(ahora).hours + (obtenerPartesHoraEcuador(ahora).minutes / 60)
    : (ahora.getHours() + ahora.getMinutes() / 60);
  if (regAyer && regAyer.horaIngreso && !regAyer.horaSalida) {
    const dIngAyer = new Date(regAyer.horaIngreso);
    const horaIngAyer = typeof obtenerPartesHoraEcuador === 'function'
      ? obtenerPartesHoraEcuador(dIngAyer).hours
      : dIngAyer.getHours();
    const diffMs = ahora.getTime() - dIngAyer.getTime();
    const esCierreTurnoNocturno = horaIngAyer >= 17 && horaLocalSalida < 9.5 && diffMs >= 0 && diffMs <= 18 * 3600 * 1000;
    if (((!regHoy || !regHoy.horaIngreso) && diffMs >= 0 && diffMs <= 24 * 3600 * 1000) || esCierreTurnoNocturno) {
      fechaObjetivo = fechaAyerLocal;
    }
  }

  const reg = asegurarObjetoAsistenciaEmpleado(empReal, fechaObjetivo);
  if (!reg.horaIngreso) {
    const fallbackInicio = (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.horaInicio)
      ? sesionActiva.horaInicio
      : ahora.toISOString();
    reg.horaIngreso = fallbackInicio;
    reg.primerPinAt = reg.primerPinAt || fallbackInicio;
  }

  // Tomar siempre el ÚLTIMO reporte de salida del día como horaSalida oficial
  const nuevaSalidaISO = ahora.toISOString();
  if (!reg.horaSalida || ahora.getTime() >= new Date(reg.horaSalida).getTime()) {
    reg.horaSalida = nuevaSalidaISO;
  }
  reg.reportesSalidaCount = (Number(reg.reportesSalidaCount) || 0) + 1;
  if (!Array.isArray(reg.salidasHistorial)) reg.salidasHistorial = [];
  reg.salidasHistorial.push(nuevaSalidaISO);
  if (reg.salidasHistorial.length > 20) reg.salidasHistorial = reg.salidasHistorial.slice(-20);

  reg.empleadoNombre = empReal.nombre;
  const ms = Math.max(0, new Date(reg.horaSalida).getTime() - new Date(reg.horaIngreso).getTime());
  reg.minutosTrabajados = Math.round(ms / 60000);
  reg.horasTrabajadas = Number((ms / 3600000).toFixed(4));
  const tarifa = Number(empReal.tarifaHora) || Number(reg.tarifaHora) || 0;
  reg.tarifaHora = tarifa;
  reg.sueldoCalculado = Number((reg.horasTrabajadas * tarifa).toFixed(2));

  // Consolidar marca de cierre en las actividades del día (re-editable si vuelve a ingresar PIN)
  if (empReal.actividadesDiarias && empReal.actividadesDiarias[fechaObjetivo]) {
    empReal.actividadesDiarias[fechaObjetivo].bloqueadoEnSalida = true;
    empReal.actividadesDiarias[fechaObjetivo].cerradoEnSalidaAt = nuevaSalidaISO;
  }

  if (empReal !== empleado) {
    empleado.asistenciaDiaria = empReal.asistenciaDiaria;
    if (empReal.actividadesDiarias) empleado.actividadesDiarias = empReal.actividadesDiarias;
  }
  if (typeof guardarStorage === 'function' && Array.isArray(empleados)) {
    guardarStorage('empleados', empleados, true);
  }
  return reg;
}

function formatearDuracionHorasMinutos(minutos) {
  const totalMin = Math.max(0, Math.round(Number(minutos) || 0));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

function registrarCambioHabitacion(hab, tipo, detalle, horaRef = null) {
  if (!hab) return null;
  const operador = obtenerOperadorActivoNombre();
  const ahora = new Date();
  const horaStr = horaRef || ahora.toTimeString().slice(0, 5);
  const fechaStr = obtenerFechaLocalISO(ahora);
  if (!Array.isArray(hab.historialCambios)) {
    hab.historialCambios = [];
  }
  const entry = {
    tipo: tipo || 'CAMBIO',
    detalle: detalle || '',
    empleado: operador,
    fecha: fechaStr,
    hora: horaStr
  };
  hab.modificadoPor = operador;
  hab.horaModificacion = horaStr;
  hab.fechaModificacion = fechaStr;
  hab.historialCambios.push(entry);
  if (hab.historialCambios.length > 30) {
    hab.historialCambios = hab.historialCambios.slice(-30);
  }
  return entry;
}

function registrarAccion(tipo, descripcion, hab = null, meta = null) {
  if (!sesionActiva) return null;
  const ahora = new Date();
  const registro = {
    tipo,
    descripcion,
    hab,
    hora: ahora.toISOString(),
    empleado: sesionActiva.empleado.nombre,
    ...(meta && typeof meta === 'object' ? meta : {})
  };
  sesionActiva.registros.push(registro);
  guardarStorage('sesion_activa', sesionActiva);
  const tipoUp = String(tipo || '').trim().toUpperCase();
  const tiposNoDirty = new Set([
    'INICIO_TURNO', 'PIN', 'INGRESO POR PIN', 'CAMBIO DE OPERADOR',
    'CAMBIO DE OPERADOR (PIN)', 'GUARDAR CAMBIOS', 'REPORTE DE SALIDA'
  ]);
  if (!tiposNoDirty.has(tipoUp) && typeof window !== 'undefined' && window._pinValidadoEnEstaCarga && !window._suspendChangeTracker) {
    if (typeof marcarCambiosOperativosPendientes === 'function') {
      marcarCambiosOperativosPendientes(true);
    }
  }
  return registro;
}
