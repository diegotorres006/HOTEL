/* ==========================================================================
   HOTEL NORTE — EXPORTACIÓN PORTABLE Y RESPALDO DE BASE DE DATOS POR DÍAS
   Archivo: src/modules/admin/admin-export.js
   Permite extraer toda la base de datos clasificada por días (JSON y CSV/Excel)
   para respaldo, auditoría o migración a cualquier otra plataforma.
   ========================================================================== */

function escaparValorCSV(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n;]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function obtenerFechasExportables(desde = '', hasta = '') {
  const setFechas = new Set();
  Object.keys(registrosDiarios || {}).forEach(f => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) setFechas.add(f);
  });
  (ventasBar || []).forEach(v => {
    if (v && /^\d{4}-\d{2}-\d{2}$/.test(String(v.fecha || ''))) setFechas.add(v.fecha);
  });
  (typeof gastosCaja !== 'undefined' && Array.isArray(gastosCaja) ? gastosCaja : []).forEach(g => {
    if (g && /^\d{4}-\d{2}-\d{2}$/.test(String(g.fecha || ''))) setFechas.add(g.fecha);
  });

  let fechas = Array.from(setFechas).sort();
  if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) {
    fechas = fechas.filter(f => f >= desde);
  }
  if (hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta)) {
    fechas = fechas.filter(f => f <= hasta);
  }
  return fechas;
}

function normalizarRegistroOcupacionDia(fecha, hab, estPasada = null, idxPasada = null) {
  if (estPasada) {
    const sumBar = Array.isArray(estPasada.cargosBar) ? estPasada.cargosBar.reduce((a, b) => a + Number(b.total || 0), 0) : 0;
    const sumLav = Array.isArray(estPasada.cargosLavanderia) ? estPasada.cargosLavanderia.reduce((a, l) => a + Number(l.total || 0), 0) : 0;
    const sumPrest = Array.isArray(estPasada.cargosPrestamo) ? estPasada.cargosPrestamo.reduce((a, p) => a + Number(p.monto || 0), 0) : 0;
    return {
      fecha,
      tipoRegistro: estPasada.estadoEstancia === 'cambio_habitacion' ? 'cambio_habitacion' : 'momento_salida',
      indiceEstancia: (idxPasada ?? 0) + 1,
      habitacionNumero: String(hab.numero || hab.id || ''),
      piso: hab.piso || '',
      tipoHabitacion: hab.tipo || '',
      conBano: hab.conBano !== false,
      huesped: {
        nombre: estPasada.huesped || '',
        documento: estPasada.cedula || '',
        procedencia: estPasada.procedencia || '',
        telefono: estPasada.telefono || '',
        observaciones: estPasada.observaciones || ''
      },
      adultos: Number(estPasada.adultos ?? estPasada.numHuespedes ?? 1),
      ninos: Number(estPasada.ninos ?? 0),
      noches: Number(estPasada.noches || 1),
      fechaIngreso: estPasada.fechaIngreso || fecha,
      fechaSalida: estPasada.fechaSalida || fecha,
      horaEntrada: estPasada.horaEntrada || '',
      horaPago: estPasada.horaPago || '',
      horaSalida: estPasada.horaSalida || '',
      tarifa: Number(estPasada.tarifa ?? hab.tarifa ?? 0),
      pagado: Number(estPasada.pagado || 0),
      debito: Number(estPasada.debito || 0),
      metodoPago: estPasada.metodoPago || 'Efectivo',
      controlesEntrada: estPasada.controlesEntrada ?? '',
      toallasEntrada: estPasada.toallasEntrada ?? '',
      controlesSalida: estPasada.controlesSalida ?? '',
      toallasSalida: estPasada.toallasSalida ?? '',
      noAseo: Boolean(estPasada.noAseo),
      totalBar: Number(sumBar.toFixed(2)),
      totalLavanderia: Number(sumLav.toFixed(2)),
      totalPrestamos: Number(sumPrest.toFixed(2)),
      totalReembolsado: Number(estPasada.totalReembolsado || 0),
      registradoPor: estPasada.registradoPor || '',
      modificadoPor: estPasada.modificadoPor || '',
      salidaRegistradaPor: estPasada.salidaRegistradaPor || ''
    };
  }

  const sumBar = Array.isArray(hab.cargosBar) ? hab.cargosBar.reduce((a, b) => a + Number(b.total || 0), 0) : 0;
  const sumLav = Array.isArray(hab.cargosLavanderia) ? hab.cargosLavanderia.reduce((a, l) => a + Number(l.total || 0), 0) : 0;
  const sumPrest = Array.isArray(hab.cargosPrestamo) ? hab.cargosPrestamo.reduce((a, p) => a + Number(p.monto || 0), 0) : 0;
  const toallasDia = typeof obtenerToallasDia === 'function' ? obtenerToallasDia(hab, fecha) : Number(hab.toallas ?? 0);

  return {
    fecha,
    tipoRegistro: hab.estado === 'reservada' ? 'reserva' : 'estancia_activa',
    indiceEstancia: (Array.isArray(hab.estanciasPasadas) ? hab.estanciasPasadas.length : 0) + 1,
    habitacionNumero: String(hab.numero || hab.id || ''),
    piso: hab.piso || '',
    tipoHabitacion: hab.tipo || '',
    conBano: hab.conBano !== false,
    huesped: {
      nombre: hab.huesped ? (hab.huesped.nombre || '') : '',
      documento: hab.huesped ? (hab.huesped.cedula || '') : '',
      procedencia: hab.huesped ? (hab.huesped.procedencia || '') : '',
      telefono: hab.huesped ? (hab.huesped.telefono || '') : '',
      observaciones: hab.huesped ? (hab.huesped.obs || '') : ''
    },
    adultos: Number(hab.adultos ?? hab.numHuespedes ?? 1),
    ninos: Number(hab.ninos ?? 0),
    noches: Number(hab.noches || 1),
    fechaIngreso: hab.fechaIngreso || fecha,
    fechaSalida: hab.fechaSalida || '',
    horaEntrada: hab.horaEntrada || hab.horaRegistro || '',
    horaPago: hab.horaPago || '',
    horaSalida: hab.horaSalida || '',
    tarifa: Number(hab.totalEstadia ?? hab.tarifa ?? 0),
    pagado: Number(hab.pagado || 0),
    debito: Number(hab.debito || 0),
    metodoPago: hab.metodoPago || 'Efectivo',
    controlesEntrada: hab.controles ?? '',
    toallasEntrada: toallasDia,
    controlesSalida: hab.controlesSalida ?? '',
    toallasSalida: hab.toallasSalida ?? '',
    noAseo: Boolean(hab.noAseo),
    noLlegoADormir: Boolean(hab.noLlegoADormir),
    totalBar: Number(sumBar.toFixed(2)),
    totalLavanderia: Number(sumLav.toFixed(2)),
    totalPrestamos: Number(sumPrest.toFixed(2)),
    totalReembolsado: Number(hab.totalReembolsado || 0),
    registradoPor: hab.registradoPor || '',
    modificadoPor: hab.modificadoPor || '',
    salidaRegistradaPor: ''
  };
}

/**
 * Construye el paquete portable completo de toda la base de datos clasificada por días.
 */
function construirExportacionBaseDatos(opciones = {}) {
  const desde = opciones.desde || '';
  const hasta = opciones.hasta || '';
  const fechas = obtenerFechasExportables(desde, hasta);
  const listaGastos = typeof obtenerHistorialGastosHistoricos === 'function'
    ? obtenerHistorialGastosHistoricos()
    : (typeof gastosCaja !== 'undefined' && Array.isArray(gastosCaja) ? gastosCaja : []);
  const listaBitacora = typeof bitacora !== 'undefined' && Array.isArray(bitacora) ? bitacora : [];
  const listaHabsCfg = typeof obtenerHabitacionesConfig === 'function' ? obtenerHabitacionesConfig() : (habitacionesConfig || []);
  const listaBar = typeof obtenerProductosBar === 'function' ? obtenerProductosBar() : (productosBar || []);

  let totalOcupaciones = 0;
  let totalMomentos = 0;
  let totalReservas = 0;
  let totalRecaudadoHospedaje = 0;
  let totalRecaudadoBar = 0;

  const registroPorDias = fechas.map(fecha => {
    const habsDia = Array.isArray(registrosDiarios[fecha]) ? registrosDiarios[fecha] : [];
    const habitacionesOcupadas = [];
    const habitacionesReservadas = [];
    let libresDia = 0;
    let momentosDia = 0;
    let recaudadoDia = 0;
    let debitoDia = 0;

    habsDia.forEach(hab => {
      if (Array.isArray(hab.estanciasPasadas) && hab.estanciasPasadas.length > 0) {
        hab.estanciasPasadas.forEach((est, idx) => {
          const reg = normalizarRegistroOcupacionDia(fecha, hab, est, idx);
          habitacionesOcupadas.push(reg);
          momentosDia++;
          totalMomentos++;
          totalOcupaciones++;
          recaudadoDia += reg.pagado;
          debitoDia += reg.debito;
        });
      }

      if (hab.estado === 'ocupada' && hab.huesped) {
        const reg = normalizarRegistroOcupacionDia(fecha, hab, null, null);
        habitacionesOcupadas.push(reg);
        totalOcupaciones++;
        recaudadoDia += reg.pagado;
        debitoDia += reg.debito;
      } else if (hab.estado === 'reservada') {
        const reg = normalizarRegistroOcupacionDia(fecha, hab, null, null);
        habitacionesReservadas.push(reg);
        totalReservas++;
        recaudadoDia += reg.pagado;
        debitoDia += reg.debito;
      } else {
        libresDia++;
      }
    });

    const ventasBarDia = (ventasBar || []).filter(v => v && v.fecha === fecha);
    const gastosDia = listaGastos.filter(g => g && g.fecha === fecha);
    const sumaBarDia = ventasBarDia.reduce((a, v) => a + Number(v.total || 0), 0);
    const sumaGastosDia = gastosDia.filter(g => !g.anulado).reduce((a, g) => a + Number(g.monto || 0), 0);

    totalRecaudadoHospedaje += recaudadoDia;
    totalRecaudadoBar += sumaBarDia;

    return {
      fecha,
      resumen: {
        habitacionesOcupadasCount: habitacionesOcupadas.filter(x => x.tipoRegistro === 'estancia_activa').length,
        momentosSalidasCount: momentosDia,
        totalEstanciasDia: habitacionesOcupadas.length,
        habitacionesReservadasCount: habitacionesReservadas.length,
        habitacionesLibresCount: libresDia,
        totalRecaudadoHospedaje: Number(recaudadoDia.toFixed(2)),
        totalDebitoPendiente: Number(debitoDia.toFixed(2)),
        totalVentasBar: Number(sumaBarDia.toFixed(2)),
        totalGastosDia: Number(sumaGastosDia.toFixed(2))
      },
      habitacionesOcupadas,
      habitacionesReservadas,
      ventasBar: ventasBarDia,
      gastos: gastosDia
    };
  });

  const operadorExport = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva && sesionActiva.empleado ? sesionActiva.empleado.nombre : 'Administración');

  return {
    metadata: {
      sistema: 'Hotel Norte PMS',
      versionEsquema: '1.0-portable',
      exportadoEn: new Date().toISOString(),
      exportadoPor: operadorExport,
      rangoFechas: {
        desde: fechas.length > 0 ? fechas[0] : (desde || FECHA_HOY),
        hasta: fechas.length > 0 ? fechas[fechas.length - 1] : (hasta || FECHA_HOY),
        totalDias: fechas.length
      },
      totales: {
        habitacionesCatalogo: listaHabsCfg.length,
        ocupacionesRegistradas: totalOcupaciones,
        momentosYSalidas: totalMomentos,
        reservasRegistradas: totalReservas,
        totalRecaudadoHospedaje: Number(totalRecaudadoHospedaje.toFixed(2)),
        totalRecaudadoBar: Number(totalRecaudadoBar.toFixed(2)),
        ventasBarCount: (ventasBar || []).length,
        turnosCerradosCount: (turnosHistoricos || []).length,
        empleadosCount: (empleados || []).length,
        huespedesDirectorioCount: (baseHistoricaHuespedes || []).length
      }
    },
    registroPorDias,
    catalogosYRespaldoCompleto: {
      habitacionesConfig: listaHabsCfg,
      empleados: empleados || [],
      productosBar: listaBar,
      ventasBar: ventasBar || [],
      turnosHistoricos: turnosHistoricos || [],
      gastosCaja: listaGastos,
      configCajas: configCajas || CONFIG_CAJAS_DEFAULT,
      huespedesDirectorio: baseHistoricaHuespedes || [],
      reservasBooking: typeof reservasBooking !== 'undefined' ? reservasBooking : [],
      registrosDiariosCrudos: registrosDiarios || {},
      bitacora: listaBitacora
    }
  };
}

/**
 * Genera archivo CSV (compatible con Excel / Google Sheets / SQL) clasificado por días
 * con todas las habitaciones ocupadas, momentos/check-outs y reservas.
 */
function construirCSVExportacionOcupacionDias(opciones = {}) {
  const data = construirExportacionBaseDatos(opciones);
  const columnas = [
    'Fecha',
    'Tipo Registro',
    'Habitacion',
    'Piso',
    'Tipo Habitacion',
    'Con Bano',
    'Huesped',
    'Documento',
    'Procedencia',
    'Telefono',
    'Adultos',
    'Ninos',
    'Noches',
    'Fecha Ingreso',
    'Fecha Salida',
    'Hora Entrada',
    'Hora Pago',
    'Hora Salida',
    'Tarifa',
    'Pagado',
    'Debito',
    'Metodo Pago',
    'Controles Entrada',
    'Toallas Entrada',
    'Controles Salida',
    'Toallas Salida',
    'Aseo',
    'Cargos Bar',
    'Lavanderia',
    'Prestamos',
    'Reembolsado',
    'Registrado Por',
    'Modificado Por',
    'Observaciones'
  ];

  const lineas = [columnas.map(escaparValorCSV).join(',')];

  data.registroPorDias.forEach(dia => {
    const todosDia = [...dia.habitacionesOcupadas, ...dia.habitacionesReservadas];
    todosDia.forEach(reg => {
      const tipoTxt = reg.tipoRegistro === 'momento_salida'
        ? 'Momento / Salida'
        : (reg.tipoRegistro === 'cambio_habitacion'
            ? 'Cambio Habitacion'
            : (reg.tipoRegistro === 'reserva' ? 'Reserva' : 'Ocupada'));
      const fila = [
        dia.fecha,
        tipoTxt,
        reg.habitacionNumero,
        reg.piso,
        reg.tipoHabitacion,
        reg.conBano ? 'Si' : 'No',
        reg.huesped.nombre,
        reg.huesped.documento,
        reg.huesped.procedencia,
        reg.huesped.telefono,
        reg.adultos,
        reg.ninos,
        reg.noches,
        reg.fechaIngreso,
        reg.fechaSalida,
        reg.horaEntrada,
        reg.horaPago,
        reg.horaSalida,
        reg.tarifa.toFixed(2),
        reg.pagado.toFixed(2),
        reg.debito.toFixed(2),
        reg.metodoPago,
        reg.controlesEntrada,
        reg.toallasEntrada,
        reg.controlesSalida,
        reg.toallasSalida,
        reg.noAseo ? 'No Aseo' : 'Si Aseo',
        reg.totalBar.toFixed(2),
        reg.totalLavanderia.toFixed(2),
        reg.totalPrestamos.toFixed(2),
        reg.totalReembolsado.toFixed(2),
        reg.registradoPor,
        reg.modificadoPor,
        reg.huesped.observaciones
      ];
      lineas.push(fila.map(escaparValorCSV).join(','));
    });
  });

  return '\uFEFF' + lineas.join('\r\n');
}

/**
 * Genera archivo CSV con todas las ventas del Bar filtradas por rango de fechas.
 */
function construirCSVExportacionBar(opciones = {}) {
  const desde = opciones.desde || '';
  const hasta = opciones.hasta || '';
  const lista = (ventasBar || []).filter(v => {
    if (!v) return false;
    if (desde && v.fecha < desde) return false;
    if (hasta && v.fecha > hasta) return false;
    return true;
  }).sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora || '').localeCompare(String(b.hora || '')));

  const columnas = ['Fecha', 'Hora', 'Producto', 'Categoria', 'Cantidad', 'Precio Unitario', 'Total', 'Destino', 'Huesped', 'Estado Pago', 'Metodo Pago', 'Registrado Por'];
  const lineas = [columnas.map(escaparValorCSV).join(',')];

  lista.forEach(v => {
    const fila = [
      v.fecha || '',
      v.hora || '',
      v.productoNombre || '',
      v.categoria || '',
      Number(v.cantidad || 0),
      Number(v.precioUnitario || 0).toFixed(2),
      Number(v.total || 0).toFixed(2),
      v.destino || '',
      v.huespedNombre || '',
      v.estadoPago || '',
      v.metodoPago || '',
      v.registradoPor || ''
    ];
    lineas.push(fila.map(escaparValorCSV).join(','));
  });

  return '\uFEFF' + lineas.join('\r\n');
}

/**
 * Genera archivo CSV con la Base de Datos Completa de Clientes registrados
 * (teléfonos, procedencias, placas, facturación, visitas, preferencias y observaciones).
 */
function construirCSVExportacionClientes() {
  const lista = [...(baseHistoricaHuespedes || [])].sort((a, b) =>
    String(a.nombre || '').localeCompare(String(b.nombre || ''))
  );
  const columnas = [
    'Cedula',
    'Nombre',
    'Telefono Principal',
    'Todos los Telefonos',
    'Procedencia',
    'Historial Procedencias',
    'Correo',
    'Direccion',
    'RUC Facturacion',
    'Razon Social',
    'Placa Principal',
    'Todas las Placas',
    'Preferencia Aseo',
    'Visitas Previas',
    'Primera Visita',
    'Ultima Visita',
    'Ultima Habitacion',
    'Ultima Tarifa',
    'Ultimo Metodo Pago',
    'Lista Negra',
    'Observaciones',
    'Historial Notas'
  ];
  const lineas = [columnas.map(escaparValorCSV).join(',')];

  lista.forEach(c => {
    const tels = Array.isArray(c.telefonosHistorial) && c.telefonosHistorial.length > 0
      ? c.telefonosHistorial.join(' / ')
      : (c.telefono || '');
    const procs = Array.isArray(c.procedenciasHistorial) && c.procedenciasHistorial.length > 0
      ? c.procedenciasHistorial.join(' / ')
      : (c.procedencia || '');
    const placas = Array.isArray(c.placasRegistradas) && c.placasRegistradas.length > 0
      ? c.placasRegistradas.join(' / ')
      : (c.placa || '');
    const notas = Array.isArray(c.notasHistorial) && c.notasHistorial.length > 0
      ? c.notasHistorial.map(n => `[${n.fecha || ''}] ${n.nota || ''}`).join(' | ')
      : (c.observaciones || '');

    const fila = [
      c.cedula || '',
      c.nombre || '',
      c.telefono || '',
      tels,
      c.procedencia || '',
      procs,
      c.correo || '',
      c.direccion || '',
      c.ruc || '',
      c.razonSocial || '',
      c.placa || '',
      placas,
      c.preferenciaNoAseo ? 'No Aseo' : 'Si Aseo',
      Number(c.visitasPrevias || 1),
      c.primeraFechaVisita || '',
      c.ultimaFechaVisita || '',
      c.ultimaHabitacion || '',
      c.ultimaTarifa ? Number(c.ultimaTarifa).toFixed(2) : '',
      c.ultimoMetodoPago || '',
      c.esListaNegra ? ('Si: ' + (c.motivoListaNegra || '')) : 'No',
      c.observaciones || '',
      notas
    ];
    lineas.push(fila.map(escaparValorCSV).join(','));
  });

  return '\uFEFF' + lineas.join('\r\n');
}

function exportarClientesCSV() {
  const csv = construirCSVExportacionClientes();
  const nombre = `Hotel_Norte_Clientes_${FECHA_HOY}.csv`;
  descargarArchivoTexto(nombre, csv, 'text/csv;charset=utf-8');
  if (typeof registrarAccion === 'function') {
    registrarAccion('EXPORTACION_CLIENTES', `Exportación CSV de base de clientes (${(baseHistoricaHuespedes || []).length} registros)`, 'ADMIN');
  }
  if (typeof UIModal !== 'undefined') {
    UIModal.aviso({
      titulo: 'Base de Clientes Exportada (Excel / CSV)',
      subtitulo: nombre,
      mensaje: `Se descargó el directorio completo con ${(baseHistoricaHuespedes || []).length} cliente(s) registrados, incluyendo teléfonos, procedencias, placas, facturación e historial.`,
      tipo: 'exito'
    });
  }
  return csv;
}

function descargarArchivoTexto(nombreArchivo, contenido, tipoMime) {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return false;
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  if (document.body && typeof document.body.appendChild === 'function') {
    document.body.appendChild(a);
    if (typeof a.click === 'function') a.click();
    document.body.removeChild(a);
  }
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function obtenerFiltrosExportacionUI() {
  return {
    desde: document.getElementById('exp-fecha-desde')?.value || '',
    hasta: document.getElementById('exp-fecha-hasta')?.value || ''
  };
}

function exportarBaseDatosJSON() {
  const filtros = obtenerFiltrosExportacionUI();
  const payload = construirExportacionBaseDatos(filtros);
  const nombre = `Hotel_Norte_BaseDatos_${FECHA_HOY}.json`;
  descargarArchivoTexto(nombre, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  if (typeof registrarAccion === 'function') {
    registrarAccion('EXPORTACION_BD', `Exportación completa JSON (${payload.metadata.rangoFechas.totalDias} días, ${payload.metadata.totales.ocupacionesRegistradas} ocupaciones)`, 'ADMIN');
  }
  if (typeof UIModal !== 'undefined') {
    UIModal.aviso({
      titulo: 'Base de Datos Exportada (JSON)',
      subtitulo: nombre,
      mensaje: `Se descargó el respaldo completo portable con ${payload.metadata.rangoFechas.totalDias} día(s) registrados, ${payload.metadata.totales.ocupacionesRegistradas} ocupación(es), catálogo de habitaciones, empleados, ventas del Bar, turnos y gastos.`,
      tipo: 'exito'
    });
  }
  return payload;
}

function exportarOcupacionDiasCSV() {
  const filtros = obtenerFiltrosExportacionUI();
  const csv = construirCSVExportacionOcupacionDias(filtros);
  const nombre = `Hotel_Norte_Ocupacion_Por_Dias_${FECHA_HOY}.csv`;
  descargarArchivoTexto(nombre, csv, 'text/csv;charset=utf-8');
  if (typeof registrarAccion === 'function') {
    registrarAccion('EXPORTACION_CSV', `Exportación CSV de ocupación por días (${nombre})`, 'ADMIN');
  }
  if (typeof UIModal !== 'undefined') {
    UIModal.aviso({
      titulo: 'Registro Diario Exportado (Excel / CSV)',
      subtitulo: nombre,
      mensaje: 'Archivo listo para abrir directamente en Excel, Google Sheets o importar a otra plataforma hotelera.',
      tipo: 'exito'
    });
  }
  return csv;
}

function exportarBarCSV() {
  const filtros = obtenerFiltrosExportacionUI();
  const csv = construirCSVExportacionBar(filtros);
  const nombre = `Hotel_Norte_Bar_${FECHA_HOY}.csv`;
  descargarArchivoTexto(nombre, csv, 'text/csv;charset=utf-8');
  if (typeof UIModal !== 'undefined') {
    UIModal.aviso({
      titulo: 'Ventas del Bar Exportadas (Excel / CSV)',
      subtitulo: nombre,
      mensaje: 'Historial completo de ventas del Bar descargado en formato CSV compatible con Excel.',
      tipo: 'exito'
    });
  }
  return csv;
}

function renderAdminRespaldo() {
  const filtros = obtenerFiltrosExportacionUI();
  const data = construirExportacionBaseDatos(filtros);
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

  setT('exp-stat-dias', String(data.metadata.rangoFechas.totalDias));
  setT('exp-stat-ocupaciones', String(data.metadata.totales.ocupacionesRegistradas));
  setT('exp-stat-clientes', String(data.metadata.totales.huespedesDirectorioCount));
  setT('exp-stat-bar', String(data.metadata.totales.ventasBarCount));
  setT('exp-stat-turnos', String(data.metadata.totales.turnosCerradosCount));

  const tbody = document.getElementById('tbody-admin-export-dias');
  if (!tbody) return;
  tbody.innerHTML = '';

  const diasOrdenados = [...data.registroPorDias].reverse();
  if (diasOrdenados.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-slate-400 text-xs">No existen días registrados en el rango seleccionado.</td></tr>';
    return;
  }

  diasOrdenados.forEach(dia => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-800 hover:bg-slate-800/40 text-xs text-slate-200';
    const numsOcup = dia.habitacionesOcupadas.map(h => '#' + h.habitacionNumero);
    const unicosOcup = [...new Set(numsOcup)];
    const detalleHabs = unicosOcup.length > 0
      ? unicosOcup.slice(0, 12).join(', ') + (unicosOcup.length > 12 ? ` (+${unicosOcup.length - 12})` : '')
      : 'Sin ocupaciones';

    tr.innerHTML = `
      <td class="py-2.5 px-3 font-mono font-bold text-white whitespace-nowrap">${dia.fecha}</td>
      <td class="py-2.5 px-3">
        <span class="font-bold text-sky-300 font-mono">${dia.resumen.totalEstanciasDia}</span>
        <span class="text-[11px] text-slate-400 ml-1.5">${detalleHabs}</span>
      </td>
      <td class="py-2.5 px-3 text-center font-mono text-teal-300 font-semibold">${dia.resumen.momentosSalidasCount}</td>
      <td class="py-2.5 px-3 text-center font-mono text-purple-300 font-semibold">${dia.resumen.habitacionesReservadasCount}</td>
      <td class="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">$${dia.resumen.totalRecaudadoHospedaje.toFixed(2)}</td>
      <td class="py-2.5 px-3 text-right font-mono font-semibold text-amber-400">$${dia.resumen.totalDebitoPendiente.toFixed(2)}</td>
    `;
    tbody.appendChild(tr);
  });
}
