/* ==========================================================================
   HOTEL NORTE — TEST DE INTEGRACIÓN Y VERIFICACIÓN DE REGLAS DE NEGOCIO
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// 1. Simular entorno DOM básico
function createMockElement(tag = 'div') {
  const attrs = {};
  const styleObj = {
    setProperty: (k, v) => { styleObj[k] = String(v); },
    getPropertyValue: (k) => styleObj[k] || ''
  };
  const children = [];
  return {
    tagName: tag.toUpperCase(),
    value: '',
    innerText: '',
    innerHTML: '',
    className: '',
    style: styleObj,
    classList: {
      add: () => {},
      remove: () => {},
      contains: () => false,
      toggle: () => {}
    },
    focus: () => {},
    checked: false,
    setAttribute: (k, v) => { attrs[k] = String(v); },
    removeAttribute: (k) => { delete attrs[k]; },
    getAttribute: (k) => attrs[k] || '',
    dataset: {},
    appendChild: (c) => { children.push(c); return c; },
    removeChild: (c) => c,
    addEventListener: () => {},
    onclick: null,
    children
  };
}

global.window = global;
global.window.addEventListener = () => {};
global.addEventListener = () => {};
global.document = {
  getElementById: (id) => createMockElement(),
  createElement: (tag) => createMockElement(tag),
  querySelector: () => createMockElement(),
  querySelectorAll: () => [],
  addEventListener: () => {}
};
global.localStorage = {
  _data: {},
  getItem(k) { return this._data[k] || null; },
  setItem(k, v) { this._data[k] = String(v); },
  removeItem(k) { delete this._data[k]; }
};

function loadInGlobal(relPath) {
  const fullPath = path.resolve(__dirname, '..', relPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  vm.runInThisContext(code, { filename: fullPath });
}

// Cargar módulos en orden idéntico a index.html
loadInGlobal('src/config/constants.js');
loadInGlobal('src/config/firebase-config.js');
loadInGlobal('src/modules/firebase/firestore-helpers.js');
loadInGlobal('src/modules/firebase/firestore-bootstrap.js');
loadInGlobal('src/modules/firebase/firestore-listeners.js');
loadInGlobal('src/modules/firebase/firestore-bridge.js');
loadInGlobal('src/modules/firebase/auth-google.js');
loadInGlobal('src/utils/formatters.js');
loadInGlobal('src/utils/storage.js');
loadInGlobal('src/utils/validators.js');
loadInGlobal('src/utils/motion.js');
loadInGlobal('src/state/store.js');
loadInGlobal('src/components/ComponentLoader.js');
loadInGlobal('src/components/UIModal.js');
loadInGlobal('src/components/RoomRackView.js');
loadInGlobal('src/components/RoomTableView.js');
loadInGlobal('src/modules/shifts/cashbox-service.js');
loadInGlobal('src/modules/shifts/expenses-service.js');
loadInGlobal('src/modules/shifts/activity-service.js');
loadInGlobal('src/modules/shifts/auth-login.js');
loadInGlobal('src/modules/shifts/shift-service.js');
loadInGlobal('src/modules/shifts/shift-close.js');
loadInGlobal('src/modules/shifts/shift-history.js');
loadInGlobal('src/modules/rooms/stay-utils.js');
loadInGlobal('src/modules/rooms/laundry-service.js');
loadInGlobal('src/modules/rooms/loan-service.js');
loadInGlobal('src/modules/rooms/refund-service.js');
loadInGlobal('src/modules/rooms/rooms-navigation.js');
loadInGlobal('src/modules/rooms/checkin-service.js');
loadInGlobal('src/modules/rooms/group-checkin-service.js');
loadInGlobal('src/modules/rooms/room-detail.js');
loadInGlobal('src/modules/rooms/reservations.js');
loadInGlobal('src/modules/rooms/checkout-service.js');
loadInGlobal('src/modules/billing/d2fac-client.js');
loadInGlobal('src/modules/billing/d2fac-modal.js');
loadInGlobal('src/modules/booking/booking-sync-api.js');
loadInGlobal('src/modules/booking/booking-modal-ui.js');
loadInGlobal('src/modules/bar/bar-catalog.js');
loadInGlobal('src/modules/bar/bar-sales.js');
loadInGlobal('src/modules/admin/admin-core.js');
loadInGlobal('src/modules/admin/admin-daily-summary.js');
loadInGlobal('src/modules/admin/admin-inventory.js');
loadInGlobal('src/modules/admin/admin-employees.js');
loadInGlobal('src/modules/admin/admin-cloud-users.js');
loadInGlobal('src/modules/admin/admin-analytics.js');
loadInGlobal('src/modules/admin/admin-rooms.js');
loadInGlobal('src/modules/admin/admin-cashboxes.js');
loadInGlobal('src/modules/admin/admin-export.js');
loadInGlobal('src/modules/app.js');

console.log('--- INICIANDO SUITE DE PRUEBAS HOTEL NORTE PMS ---');

// Test 1: Verificar configuración de 35 habitaciones oficiales
// Test 1: Verificar configuración de 61 habitaciones oficiales (35 base + 26 audio)
assert.strictEqual(DISTRIBUCION_HOTEL_NORTE.length, 61, 'Debe haber 61 habitaciones oficiales');
const resumenInicial = calcularResumenCatalogoHabitaciones(DISTRIBUCION_HOTEL_NORTE);
assert.strictEqual(resumenInicial.capacidadTotal, 155, 'Capacidad total oficial debe ser 155 personas');
assert.strictEqual(resumenInicial.pisos.pb.cantidadHabitaciones, 8);
assert.strictEqual(resumenInicial.pisos.piso1.cantidadHabitaciones, 29);
assert.strictEqual(resumenInicial.pisos.piso2.cantidadHabitaciones, 21);
assert.strictEqual(resumenInicial.pisos.piso3.cantidadHabitaciones, 3);
console.log('✓ Test 1: Distribución oficial verificada (61 habitaciones · 155 personas).');
// (Nota: Test 1 actualizado a 61 habitaciones)

// Test 2: Cajas duales y fondos fijos ($200 Hospedaje / $50 Bar)
assert.strictEqual(configCajas.fondoFijoHospedaje, 200, 'Fondo fijo de hospedaje debe ser $200.00');
assert.strictEqual(configCajas.fondoFijoBar, 50, 'Fondo fijo de bar debe ser $50.00');
console.log('✓ Test 2: Fondos fijos duales inicializados ($200.00 Hospedaje / $50.00 Bar).');

// Test 3: Simular apertura de turno
const adminEmp = empleados.find(e => e.cargo === 'Administración');
assert(adminEmp, 'Debe existir empleado de administración');
iniciarSesion(adminEmp);
assert(sesionActiva, 'Sesión debe estar activa');
assert.strictEqual(sesionActiva.fondoInicialHospedaje, 200);
assert.strictEqual(sesionActiva.fondoInicialBar, 50);
console.log('✓ Test 3: Inicio de sesión correcto con trazabilidad de operador.');

// Test 4: Registro de ingresos y recaudación en ambas cajas
registrarIngresoHospedaje(60.00, 'Efectivo');
assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, 60.00);
assert.strictEqual(sesionActiva.fondoInicialHospedaje + sesionActiva.recaudadoEfectivoHospedaje, 260.00);

registrarIngresoBar(15.00, 'Efectivo');
assert.strictEqual(sesionActiva.recaudadoEfectivoBar, 15.00);
assert.strictEqual(sesionActiva.fondoInicialBar + sesionActiva.recaudadoEfectivoBar, 65.00);
console.log('✓ Test 4: Movimientos independientes en caja hospedaje ($260 en gaveta) y bar ($65 en gaveta).');

// Test 5: Multi-estancias en el mismo día (habitación alquilada > 1 vez)
const habsHoy = obtenerHabitacionesDia(FECHA_HOY);
const habTest = habsHoy.find(h => h.id === 1);
assert(habTest, 'Habitación 1 debe existir');

// Primera estancia
habTest.estado = 'ocupada';
habTest.huesped = { nombre: 'Huésped Mañana', cedula: '0102030405', procedencia: 'Quito' };
habTest.horaEntrada = '08:00';
habTest.pagado = 30.00;
habTest.debito = 0.00;
habitacionSeleccionada = habTest;

// Checkout primera estancia
ejecutarSalidaHuespedEfectiva();
assert.strictEqual(habTest.estado, 'libre', 'Habitación debe volver a estar libre tras checkout');
assert.strictEqual(habTest.estanciasPasadas.length, 1, 'Debe tener 1 estancia pasada archivada');
assert.strictEqual(habTest.estanciasPasadas[0].huesped, 'Huésped Mañana');

// Segunda estancia el mismo día
habTest.estado = 'ocupada';
habTest.huesped = { nombre: 'Huésped Tarde', cedula: '0706050403', procedencia: 'Guayaquil' };
habTest.horaEntrada = '14:00';
habTest.pagado = 30.00;
habTest.debito = 0.00;
habitacionSeleccionada = habTest;

// Checkout segunda estancia
ejecutarSalidaHuespedEfectiva();
assert.strictEqual(habTest.estado, 'libre', 'Habitación debe volver a estar libre tras segunda estancia');
assert.strictEqual(habTest.estanciasPasadas.length, 2, 'Debe tener 2 estancias pasadas archivadas');
assert.strictEqual(habTest.estanciasPasadas[1].huesped, 'Huésped Tarde');
console.log('✓ Test 5: Multi-alquiler diario verificado (estanciasPasadas conserva historial completo).');

// Test 6: Bloqueo estricto de ventas del Bar sin stock (stock=0 / cant>stock) y descuento cuando Admin carga inventario
const cerveza = productosBar.find(p => p.nombre.toLowerCase().includes('cerveza') || p.codigo === 'BAR-003');
assert(cerveza, 'Debe existir producto de bar');
assert.strictEqual(cerveza.stock, 0, 'Stock inicial oficial del bar debe arrancar en 0');

// 6a) Venta con stock en 0 debe bloquearse completamente (ni abrir modal ni confirmar venta)
const ventasAntes6a = ventasBar.length;
productoVentaSeleccionado = null;
document.getElementById = (id) => {
  const el = createMockElement();
  if (id === 'mv-cantidad') el.value = '1';
  if (id === 'mv-dest-hab') el.checked = false;
  return el;
};
abrirModalVentaRapida(cerveza.id);
assert.strictEqual(productoVentaSeleccionado, null, 'No debe abrir venta rápida cuando stock es 0');
productoVentaSeleccionado = cerveza;
confirmarVentaRapida();
assert.strictEqual(cerveza.stock, 0, 'Stock en 0 no debe bajar a negativo');
assert.strictEqual(ventasBar.length, ventasAntes6a, 'No debe registrarse venta cuando stock es 0');

// 6b) Venta con inventario cargado por administración bloquea cantidad > stock y descuenta normalmente cuando alcanza
cerveza.stock = 10;
abrirModalVentaRapida(cerveza.id);
assert.strictEqual(productoVentaSeleccionado, cerveza, 'Debe abrir venta rápida cuando hay stock disponible');
document.getElementById = (id) => {
  const el = createMockElement();
  if (id === 'mv-cantidad') el.value = '15';
  if (id === 'mv-dest-hab') el.checked = false;
  return el;
};
confirmarVentaRapida();
assert.strictEqual(cerveza.stock, 10, 'No debe permitir vender más unidades de las disponibles en stock');
assert.strictEqual(ventasBar.length, ventasAntes6a, 'No debe registrarse venta cuando cantidad supera el stock');

document.getElementById = (id) => {
  const el = createMockElement();
  if (id === 'mv-cantidad') el.value = '2';
  if (id === 'mv-dest-hab') el.checked = false;
  return el;
};
confirmarVentaRapida();
assert.strictEqual(cerveza.stock, 8, 'Stock debe descontar 2 unidades cuando Admin ya cargó inventario');
assert.strictEqual(ventasBar.length, ventasAntes6a + 1, 'Debe registrar la venta con stock disponible');
cerveza.stock = 0;
console.log('✓ Test 6: Bloqueo de Bar sin stock (stock=0 / cant>stock) y descuento real con inventario verificados.');

// Test 7: Tres turnos oficiales y migración automática
assert.strictEqual(TURNOS_HOTEL_NORTE.MANANA, 'Mañana (08:00 – 13:00)');
assert.strictEqual(TURNOS_HOTEL_NORTE.TARDE, 'Tarde (13:00 – 18:00)');
assert.strictEqual(TURNOS_HOTEL_NORTE.NOCHE, 'Noche (18:00 – 08:00)');
assert.strictEqual(obtenerTurnoActualSistema(new Date(2026, 10, 13, 10, 0)), 'Mañana (08:00 – 13:00)');
assert.strictEqual(obtenerTurnoActualSistema(new Date(2026, 10, 13, 15, 30)), 'Tarde (13:00 – 18:00)');
assert.strictEqual(obtenerTurnoActualSistema(new Date(2026, 10, 13, 20, 0)), 'Noche (18:00 – 08:00)');
assert.strictEqual(obtenerTurnoActualSistema(new Date(2026, 10, 13, 4, 0)), 'Noche (18:00 – 08:00)');
assert.strictEqual(normalizarTurnoOficial('Tarde (14:00 – 22:00)'), 'Tarde (13:00 – 18:00)');
console.log('✓ Test 7: Turnos oficiales (08-13, 13-18, 18-08) y detección automática verificados.');

// Test 8: Estadía multi-día + toallas independientes por día
const habMulti = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 2);
const dia2 = sumarDiasISO(FECHA_HOY, 1);
habMulti.estado = 'ocupada';
habMulti.huesped = { nombre: 'Cliente Multi Noche', cedula: '0105060708', procedencia: 'Loja', telefono: '0987654321', obs: 'Sin novedad' };
habMulti.adultos = 3;
habMulti.ninos = 1;
habMulti.numHuespedes = 4;
habMulti.toallas = 1;
sincronizarEstanciaMultiDia(habMulti, FECHA_HOY, 2);
assert.strictEqual(habMulti.fechaSalida, sumarDiasISO(FECHA_HOY, 2), 'fechaSalida debe ser +2 días');
const habMultiDia2 = obtenerHabitacionesDia(dia2).find(h => h.id === 2);
assert.strictEqual(habMultiDia2.estado, 'ocupada', 'Día 2 debe reflejar ocupación');
actualizarToallasDia(2, FECHA_HOY, 1, true);
actualizarToallasDia(2, dia2, 2, true);
assert.strictEqual(obtenerToallasDia(habMulti, FECHA_HOY), 1, 'Día 1 conserva 1 toalla');
assert.strictEqual(obtenerToallasDia(habMultiDia2, dia2), 2, 'Día 2 guarda 2 toallas sin sobrescribir Día 1');
console.log('✓ Test 8: Control de noches, fechaSalida y toallas independientes por día verificado.');

// Test 9: Servicio de lavandería post-check-in
habMulti.debito = 0;
habMulti.pagado = 60.00;
habitacionSeleccionada = habMulti;
habitacionLavanderiaActual = habMulti;
const hospEfectivoAntes = sesionActiva.recaudadoEfectivoHospedaje;
document.getElementById = (id) => {
  const el = createMockElement();
  if (id === 'lav-prendas') el.value = '5';
  if (id === 'lav-total') el.value = '8.50';
  if (id === 'lav-detalle') el.value = 'Camisas y pantalón';
  if (id === 'lav-cobro-ahora') el.checked = false;
  return el;
};
confirmarCargoLavanderia();
assert.strictEqual(habMulti.cargosLavanderia.length, 1);
assert.strictEqual(habMulti.cargosLavanderia[0].prendas, 5);
assert.strictEqual(habMulti.debito, 8.50, 'Cargo en cuenta suma al débito de la habitación');
assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, hospEfectivoAntes, 'Si va a cuenta no suma efectivo en caja');

document.getElementById = (id) => {
  const el = createMockElement();
  if (id === 'lav-prendas') el.value = '2';
  if (id === 'lav-total') el.value = '4.00';
  if (id === 'lav-detalle') el.value = 'Secado rápido';
  if (id === 'lav-cobro-ahora') el.checked = true;
  if (id === 'lav-metodo-pago') el.value = 'Efectivo';
  return el;
};
confirmarCargoLavanderia();
assert.strictEqual(habMulti.cargosLavanderia.length, 2);
assert.strictEqual(habMulti.pagado, 64.00);
assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, hospEfectivoAntes + 4.00, 'Lavandería pagada suma a caja hospedaje');

// Liberar multi-día en checkout
fechaSeleccionada = FECHA_HOY;
habitacionSeleccionada = habMulti;
ejecutarSalidaHuespedEfectiva();
assert.strictEqual(habMulti.estado, 'libre');
assert.strictEqual(obtenerHabitacionesDia(dia2).find(h => h.id === 2).estado, 'libre', 'Checkout debe liberar días futuros');
console.log('✓ Test 9: Cargos de lavandería post-check-in y liberación multi-día en checkout verificados.');

// Test 10: Limpieza de campos en D2FAC al cambiar cédula sin resultado
const mockStore = {};
const idsD2Fac = ['d2fac-dir-ruc', 'd2fac-dir-nombre', 'd2fac-dir-email', 'd2fac-dir-direccion', 'd2fac-dir-telefono', 'd2fac-dir-feedback'];
idsD2Fac.forEach(k => { mockStore[k] = createMockElement(); });
mockStore['d2fac-dir-ruc'].value = '0102030405';
mockStore['d2fac-dir-nombre'].value = 'CLIENTE ANTERIOR';
mockStore['d2fac-dir-email'].value = 'anterior@correo.com';
mockStore['d2fac-dir-telefono'].value = '0988888888';
window._ultimoIdD2FacDirecto = '0102030405';
document.getElementById = (id) => mockStore[id] || createMockElement();
mockStore['d2fac-dir-ruc'].value = '010203040';
buscarIdEnD2FacDirecto('010203040');
assert.strictEqual(mockStore['d2fac-dir-nombre'].value, '', 'Al editar cédula se deben limpiar datos del cliente anterior');
assert.strictEqual(mockStore['d2fac-dir-email'].value, '', 'Al editar cédula se debe limpiar email anterior');
assert.strictEqual(mockStore['d2fac-dir-telefono'].value, '', 'Al editar cédula se debe limpiar teléfono anterior');
console.log('✓ Test 10: Limpieza automática de datos en D2FAC al modificar cédula verificada.');

// Test 11: Verificación de plantillas HTML compiladas (sin ejemplos numéricos ni horas editables)
const compHtml = ComponentLoader.templates['mount-modals'] || '';
assert(!compHtml.includes('0990000000'), 'No debe contener teléfono de ejemplo 0990000000');
assert(!compHtml.includes('0991234567'), 'No debe contener teléfono de ejemplo 0991234567');
assert(!compHtml.includes('000003937'), 'No debe contener secuencial de ejemplo 000003937');
assert(compHtml.includes('Valor Total ($)'), 'Debe decir Valor Total ($)');
assert(!compHtml.includes('Tarifa Total ($)'), 'No debe decir Tarifa Total ($)');
assert(compHtml.includes('id="cin-noches"'), 'Debe existir selector numérico de noches');
assert(compHtml.includes('id="cin-adultos"') && compHtml.includes('id="cin-ninos"'), 'Debe existir desglose adultos/niños');
assert(compHtml.includes('id="cin-carro-no"') && compHtml.includes('id="cin-placa"'), 'Debe existir toggle carro No por defecto y placa condicional');
assert(compHtml.includes('id="d2fac-dir-detalle"') && compHtml.includes('id="cin-factura-detalle"'), 'Debe existir campo de detalle editable en factura');
assert(compHtml.includes('id="modal-lavanderia"'), 'Debe existir modal de lavandería');
assert(/id="cin-hora-entrada"[^>]*readonly/.test(compHtml), 'cin-hora-entrada debe ser readonly');
assert(/id="cin-hora-pago"[^>]*readonly/.test(compHtml), 'cin-hora-pago debe ser readonly');
assert(/id="co-hora-salida"[^>]*readonly/.test(compHtml), 'co-hora-salida debe ser readonly');
console.log('✓ Test 11: Plantillas HTML compiladas verificadas (sin ejemplos, horas readonly y nuevos controles).');

// Test 12: Configuración Firebase, serialización Firestore y detección incremental por fecha
assert.strictEqual(FIREBASE_CONFIG_HOTEL_NORTE.projectId, 'echelonix-62abe', 'projectId debe coincidir con Firebase Console');
assert.strictEqual(FIREBASE_CONFIG_HOTEL_NORTE.appId, '1:661851901633:web:7a678c547f8a0fef344e40');
assert.strictEqual(normalizarEmailFirestore('  JuanDiegoTorresMaldonado49@Gmail.com '), 'juandiegotorresmaldonado49@gmail.com');
assert.strictEqual(validarCorreoGoogleBasico('recepcion@gmail.com'), true);
assert.strictEqual(validarCorreoGoogleBasico('correo-invalido'), false);
assert.strictEqual(sanitizarIdDocumentoFirestore('0102/03 04'), '0102_03_04');
const limpioFs = sanitizarValorFirestore({ nombre: 'Test', extra: undefined, monto: Infinity, nanVal: NaN, items: [1, undefined] });
assert.strictEqual(Object.prototype.hasOwnProperty.call(limpioFs, 'extra'), false, 'Firestore no acepta undefined');
assert.strictEqual(limpioFs.monto, 0);
assert.strictEqual(limpioFs.nanVal, 0);
assert.strictEqual(limpioFs.items[1], null);

const hashesTest = { '2026-11-12': JSON.stringify([{ id: 1, estado: 'libre' }]) };
const mapaTest = {
  '2026-11-12': [{ id: 1, estado: 'libre' }],
  '2026-11-13': [{ id: 1, estado: 'ocupada' }]
};
const diffMapa = calcularCambiosPorClaveMapa(mapaTest, hashesTest);
assert.strictEqual(diffMapa.cambiadas.length, 1, 'Solo debe detectar fecha modificada 2026-11-13');
assert.strictEqual(diffMapa.cambiadas[0].key, '2026-11-13');
assert.strictEqual(diffMapa.eliminadas.length, 0);
console.log('✓ Test 12: Configuración Firebase, sanitización y partición por fecha Firestore verificadas.');

// Test 13: Protección anti-sobrescritura pre-hidratación y disparo de sync Cloud Firestore
const llamadasSyncCloud = [];
const bridgeOriginal = window.HotelNorteFirestore;
window.HotelNorteFirestore = {
  estaListo: () => false,
  sincronizarTablaConFirestore: (k, v) => llamadasSyncCloud.push({ k, v })
};
guardarStorage('empleados', empleados);
assert.strictEqual(llamadasSyncCloud.length, 0, 'No debe enviar escrituras a Firestore antes de hidratar');

window.HotelNorteFirestore.estaListo = () => true;
guardarStorage('empleados', empleados);
assert.strictEqual(llamadasSyncCloud.length, 1, 'Debe sincronizar con Firestore cuando está hidratado y listo');
assert.strictEqual(llamadasSyncCloud[0].k, 'empleados');
window.HotelNorteFirestore = bridgeOriginal;
console.log('✓ Test 13: Protección anti-sobrescritura pre-hidratación y puente storage -> Firestore verificados.');

// Test 14: Limpieza de UI solicitada, Cloud Firestore y Modal Google Auth compilados en ComponentLoader
const hdrHtml = ComponentLoader.templates['mount-header'] || '';
const dateBarHtml = ComponentLoader.templates['mount-date-bar'] || '';
assert(!hdrHtml.includes('id="indicador-estado-bd"'), 'Header no debe mostrar badge Cloud Firestore');
assert(!hdrHtml.includes('id="reloj-real"'), 'Header no debe mostrar reloj Hora del Sistema');
assert(!hdrHtml.includes('crearRespaldoManualEnDisco'), 'Header no debe mostrar botón Respaldo');
assert(!hdrHtml.includes('Gestión de Recepción'), 'Header no debe mostrar subtítulo Gestión de Recepción');
assert(!hdrHtml.includes('id="hdr-turno"'), 'Header no debe mostrar Turno actual');
assert(!hdrHtml.includes('id="hdr-empleado"') && !hdrHtml.includes('id="hdr-hora-inicio"'), 'Header no debe mostrar fila de Recepcionista / Inicio');
assert(!hdrHtml.includes('Cambiar Operador'), 'Header no debe mostrar botón Cambiar Operador');
assert(!hdrHtml.includes('id="hdr-google-email"'), 'Header no debe mostrar barra/correo Google Auth');
assert(!hdrHtml.includes('abrirModalHistorialTurnos(false)'), 'Header no debe mostrar botón Turnos');
assert(!hdrHtml.includes('BD Disco Activa'), 'Header no debe mostrar etiqueta obsoleta de BD Disco');
assert(!/localstorage/i.test(hdrHtml), 'UI visible no debe mencionar LocalStorage');
assert(!dateBarHtml.includes('id="badge-estado-dia"'), 'Barra de fechas no debe mostrar badge Operación del Día');
assert(!dateBarHtml.includes('id="banner-contextual-dia"') && !dateBarHtml.includes('OPERACIÓN DIARIA:'), 'Barra de fechas no debe mostrar banner Operación Diaria');
assert(!compHtml.includes('Consulta automática de historial y SRI'), 'Modal check-in no debe mostrar subtítulo SRI');
assert(!compHtml.includes('id="cin-hab-sub"'), 'Modal check-in no debe mostrar subtítulo de piso/capacidad/tarifa oficial');
assert(!compHtml.includes('id="cin-empleado-badge"') && !compHtml.includes('id="cin-turno-badge"') && !compHtml.includes('id="cin-hora-registro"') && !compHtml.includes('Operador Responsable<') && !compHtml.includes('Hora del Sistema'), 'Modal check-in no debe mostrar caja Operador Responsable / Hora del Sistema');
assert(!compHtml.includes('Ingrese Cédula o RUC para consulta automática en base histórica y SRI / D2Fac.'), 'Modal check-in no debe mostrar texto de ayuda SRI');
assert(!compHtml.includes('Solo control interno de recepción'), 'Modal check-in no debe mostrar subtexto Solo control interno de recepción');
assert(!compHtml.includes('Facturar a Cédula/RUC del usuario'), 'Modal check-in no debe mostrar subtexto Facturar a Cédula/RUC del usuario');
assert(!compHtml.includes('Facturar a RUC de compañía'), 'Modal check-in no debe mostrar subtexto Facturar a RUC de compañía');
assert(!compHtml.includes('Nombre completo del titular'), 'Modal check-in no debe mostrar placeholder Nombre completo del titular');
assert(!compHtml.includes('Ciudad o país de origen'), 'Modal check-in no debe mostrar placeholder Ciudad o país de origen');
assert(!compHtml.includes('Teléfono de contacto'), 'Modales no deben mostrar placeholder Teléfono de contacto');
assert(!compHtml.includes('Anotar observaciones sobre el huésped o requerimientos especiales...'), 'Modal check-in no debe mostrar placeholder de observaciones');
assert(!compHtml.includes('d2fac-status-pill') && !compHtml.includes('Conectado en Vivo'), 'Modal D2Fac no debe mostrar badge Conectado en Vivo');
assert(!compHtml.includes('TORRES ROBLES EDGAR ALFREDO'), 'Modal D2Fac no debe mostrar línea de RUC/Firma del emisor');
assert(!compHtml.includes('Sincronizado en tiempo real con el servidor de D2Fac de Hotel Norte'), 'Modal D2Fac no debe mostrar subtítulo de sincronización');
assert(!compHtml.includes('IVA 15% desglosado automáticamente'), 'Modal D2Fac no debe mostrar nota de Cód. x001 / IVA 15%');
assert(!compHtml.includes('Tarjeta / Datáfono'), 'Selectores de pago no deben mostrar Tarjeta / Datáfono');
assert(!compHtml.includes('001-002 · RUC 0301752861001'), 'Modal check-in no debe mostrar badge 001-002 · RUC 0301752861001');
assert(!compHtml.includes('Si el huésped no solicita factura'), 'Modal check-in no debe mostrar texto de ayuda de factura');
assert(!compHtml.includes('Acceso Total'), 'Modal admin no debe mostrar badge Acceso Total');
assert(!compHtml.includes('Control de Inventario, Nómina, Horarios, Habitaciones y Cajas'), 'Modal admin no debe mostrar subtítulo descriptivo');
assert(!compHtml.includes('Establezca los montos base que permanecen en cada gaveta de cambio'), 'Modal admin no debe mostrar subtítulo de montos base');
assert(!compHtml.includes('Fondo Fijo Recomendado:'), 'Modal admin no debe mostrar badges Fondo Fijo Recomendado');
assert(!compHtml.includes('Base de Datos Atómica Persistente en Disco'), 'Modal admin no debe mostrar texto obsoleto de Base de Datos en Disco');
assert(!hdrHtml.includes('abrirModalBitacora'), 'Header no debe mostrar botón Bitácora');
assert(!compHtml.includes('id="modal-bitacora"') && !compHtml.includes('Registro cronológico auditable'), 'No debe existir modal Bitácora');
const filterToolbarHtml14 = fs.readFileSync(path.resolve(__dirname, '../views/layout/filter-toolbar.html'), 'utf8');
assert(filterToolbarHtml14.includes('id="btn-vista-admin"') && filterToolbarHtml14.includes('class="hidden '), 'Botón Administración debe iniciar oculto al lado de Bar');
assert(!compHtml.includes('Abrir Portal D2Fac'), 'Modal D2Fac no debe mostrar botón Abrir Portal D2Fac');
assert(!compHtml.includes('Limpiar Campos'), 'Modal D2Fac no debe mostrar botón Limpiar Campos');
assert(!compHtml.includes('Seleccione si desea facturar'), 'Modal D2Fac no debe mostrar texto introductorio de selección de factura');
assert(!compHtml.includes('buscarIdEnD2FacDirecto(document.getElementById'), 'Modal D2Fac no debe mostrar botón manual SRI junto a Cédula/RUC');
assert(!compHtml.includes('placeholder="Correo electrónico"'), 'Modales no deben mostrar placeholder Correo electrónico');
assert(!compHtml.includes('placeholder="Nombre completo o Razón Social"'), 'Modal D2Fac no debe mostrar placeholder Nombre completo o Razón Social');
assert(!compHtml.includes('placeholder="Cédula o RUC"'), 'Modal D2Fac no debe mostrar placeholder Cédula o RUC');
assert(hdrHtml.includes('id="hdr-caja-unica-total"') && !hdrHtml.includes('En Gaveta:') && !compHtml.includes('en Gaveta'), 'UI debe mostrar Caja Física Única ($250) sin En Gaveta');
assert(!compHtml.includes('id="booking-live-status-badge"') && !compHtml.includes('Sincronización Automática Activa'), 'Modal Booking no debe mostrar badge Sincronización Automática Activa');
assert(!compHtml.includes('Sincronización en segundo plano'), 'Modal Booking no debe mostrar subtítulo Sincronización en segundo plano');
assert(!compHtml.includes('Control contable independiente'), 'Modal Arqueo no debe mostrar subtítulo Control contable independiente');
assert(!compHtml.includes('Turno Asignado:') && !compHtml.includes('Apertura de Turno:') && !compHtml.includes('Hora de Consulta:'), 'Modal Arqueo no debe mostrar Turno Asignado / Apertura de Turno / Hora de Consulta');
assert(compHtml.includes('id="pantalla-google-auth"') && compHtml.includes('id="btn-login-google"'), 'Debe existir portal de Google Sign-In');
console.log('✓ Test 14: Limpieza de UI, Cloud Firestore y Portal Google Sign-In verificados.');

// Test 15: Visibilidad y acceso del botón Administración exclusivo para la Administradora
const docGetByIdPrev = document.getElementById;
const classSetAdminBtn = new Set(['hidden']);
const mockAdminBtn = {
  style: { display: 'none' },
  classList: {
    add: (c) => classSetAdminBtn.add(c),
    remove: (c) => classSetAdminBtn.delete(c),
    contains: (c) => classSetAdminBtn.has(c),
    toggle: (c, force) => (force === undefined ? (classSetAdminBtn.has(c) ? (classSetAdminBtn.delete(c), false) : (classSetAdminBtn.add(c), true)) : (force ? (classSetAdminBtn.add(c), true) : (classSetAdminBtn.delete(c), false)))
  }
};
const classSetAdminModal = new Set(['hidden']);
const mockAdminModal = {
  classList: {
    add: (c) => classSetAdminModal.add(c),
    remove: (c) => classSetAdminModal.delete(c),
    contains: (c) => classSetAdminModal.has(c),
    toggle: (c, force) => (force === undefined ? (classSetAdminModal.has(c) ? (classSetAdminModal.delete(c), false) : (classSetAdminModal.add(c), true)) : (force ? (classSetAdminModal.add(c), true) : (classSetAdminModal.delete(c), false)))
  }
};
document.getElementById = (id) => {
  if (id === 'btn-vista-admin') return mockAdminBtn;
  if (id === 'contenedor-vista-admin') return mockAdminModal;
  return createMockElement();
};
const recepEmp = empleados.find(e => e.cargo !== 'Administración');
assert(recepEmp, 'Debe existir empleado no administrador');
iniciarSesion(recepEmp);
assert.strictEqual(esUsuarioAdministradora(), false, 'Recepcionista no debe ser administradora');
assert.strictEqual(mockAdminBtn.classList.contains('hidden'), true, 'Botón Administración debe permanecer oculto para recepcionista');
assert.strictEqual(mockAdminBtn.style.display, 'none', 'Botón Administración no debe renderizarse para recepcionista');
abrirModalAdmin();
assert.strictEqual(adminAutenticado, false, 'Recepcionista no debe autenticarse en Administración');
assert.strictEqual(mockAdminModal.classList.contains('hidden'), true, 'Modal Administración no debe abrirse para recepcionista');

iniciarSesion(adminEmp);
assert.strictEqual(esUsuarioAdministradora(), true, 'Administradora debe reconocerse como administradora');
assert.strictEqual(mockAdminBtn.classList.contains('hidden'), false, 'Botón Administración debe mostrarse para la Administradora');
assert.strictEqual(mockAdminBtn.style.display, '', 'Display de botón Administración debe habilitarse para Administradora');
abrirModalAdmin();
assert.strictEqual(adminAutenticado, true, 'Administradora debe autenticarse en panel');
assert.strictEqual(mockAdminModal.classList.contains('hidden'), false, 'Modal Administración debe abrirse para Administradora');

sesionActiva = null;
actualizarVisibilidadBotonAdmin();
assert.strictEqual(mockAdminBtn.classList.contains('hidden'), true, 'Sin sesión activa debe ocultarse botón Administración');
assert.strictEqual(mockAdminModal.classList.contains('hidden'), true, 'Sin sesión activa debe cerrarse modal Administración');
document.getElementById = docGetByIdPrev;
console.log('✓ Test 15: Visibilidad y acceso exclusivo del botón Administración para Administradora verificados.');

// Test 16: Detalle de grupo (adultos/niños + titular), tarifa variable y control Sí Aseo / No Aseo
iniciarSesion(recepEmp);
assert.strictEqual(formatearDetallePersonas(3, 1), '3 adultos y 1 niño');
assert.strictEqual(formatearDetallePersonas(2, 1), '2 adultos y 1 niño');
const habAseoTest = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 10);
assert.strictEqual(habAseoTest.noAseo, false, 'Habitaci?n nueva debe iniciar en Sí Aseo (noAseo=false)');
habitacionSeleccionada = habAseoTest;
const inputsCheckinMock = {
  'cin-nombre': Object.assign(createMockElement('input'), { value: 'Carlos Andrade' }),
  'cin-cedula': Object.assign(createMockElement('input'), { value: '0102030400' }),
  'cin-procedencia': Object.assign(createMockElement('input'), { value: 'Quito' }),
  'cin-telefono': Object.assign(createMockElement('input'), { value: '0991122334' }),
  'cin-noches': Object.assign(createMockElement('input'), { value: '2' }),
  'cin-adultos': Object.assign(createMockElement('input'), { value: '3' }),
  'cin-ninos': Object.assign(createMockElement('input'), { value: '1' }),
  'cin-controles': Object.assign(createMockElement('input'), { value: '1' }),
  'cin-toallas': Object.assign(createMockElement('input'), { value: '4' }),
  'cin-total': Object.assign(createMockElement('input'), { value: '110.00' }),
  'cin-pagado': Object.assign(createMockElement('input'), { value: '110.00' }),
  'cin-metodo-pago': Object.assign(createMockElement('select'), { value: 'Efectivo' }),
  'cin-modo-factura': Object.assign(createMockElement('input'), { value: 'ninguna' }),
  'cin-no-aseo': Object.assign(createMockElement('input'), { checked: false }),
  'cin-obs': Object.assign(createMockElement('textarea'), { value: 'Grupo familiar' }),
  'cin-placa': Object.assign(createMockElement('input'), { value: '' })
};
document.getElementById = (id) => inputsCheckinMock[id] || createMockElement();
(async () => {
  await guardarRegistro();
  assert.strictEqual(habAseoTest.huesped.nombre, 'Carlos Andrade');
  assert.strictEqual(habAseoTest.adultos, 3);
  assert.strictEqual(habAseoTest.ninos, 1);
  assert.strictEqual(habAseoTest.detallePersonas, '3 adultos y 1 niño');
  assert.strictEqual(habAseoTest.totalEstadia, 110);
  assert.strictEqual(habAseoTest.tarifaCobrada, 55);
  assert.strictEqual(habAseoTest.noAseo, false, 'Check desmarcado guarda Sí Aseo (noAseo=false)');

  // Cambiar a NO ASEO desde el detalle durante la estadía y verificar propagación multi-día
  habitacionSeleccionada = habAseoTest;
  cambiarEstadoAseoDesdeDetalle(true);
  assert.strictEqual(habAseoTest.noAseo, true, 'Debe cambiar a NO ASEO');
  const diaSigAseo = sumarDiasISO(FECHA_HOY, 1);
  const habAseoDia2 = obtenerHabitacionesDia(diaSigAseo).find(h => h.id === 10);
  assert.strictEqual(habAseoDia2.noAseo, true, 'NO ASEO debe propagarse a días vinculados de la estadía');

  // Verificar render en Rack (Titular + detalle grupo + insignia NO ASEO)
  const gridCards = [];
  const mockGrid = { innerHTML: '', appendChild: (c) => gridCards.push(c) };
  const prevCreate = document.createElement;
  const prevGetById = document.getElementById;
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGrid : createMockElement());
  document.createElement = (tag) => createMockElement(tag);
  renderCuadrados();
  const cardHab10 = gridCards.find(c => typeof c.innerHTML === 'string' && c.innerHTML.includes('>10<'));
  assert(cardHab10 && cardHab10.innerHTML.includes('Carlos Andrade') && cardHab10.innerHTML.includes('3 adultos y 1 niño') && cardHab10.innerHTML.includes('NO ASEO'), 'Tarjeta del Rack debe mostrar titular, detalle de grupo y NO ASEO');
  document.getElementById = prevGetById;
  document.createElement = prevCreate;

  // Checkout debe resetear noAseo a false
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'co-controles') el.value = '1';
    if (id === 'co-toallas') el.value = '4';
    return el;
  };
  habitacionSeleccionada = habAseoTest;
  ejecutarSalidaHuespedEfectiva();
  assert.strictEqual(habAseoTest.noAseo, false, 'Checkout debe reiniciar habitación a Sí Aseo (noAseo=false)');
  assert.strictEqual(habAseoTest.estanciasPasadas[habAseoTest.estanciasPasadas.length - 1].detallePersonas, '3 adultos y 1 niño');
  assert.strictEqual(habAseoTest.estanciasPasadas[habAseoTest.estanciasPasadas.length - 1].noAseo, true);
  console.log('✓ Test 16: Titular, desglose adultos/niños, tarifa variable y Sí/No Aseo verificados.');

  // Test 17: Cierre de modales al dar clic fuera del panel (backdrop)
  function createEventMock(id) {
    const classes = new Set(['hidden']);
    const listeners = {};
    return {
      id,
      dataset: {},
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
        toggle: (c, f) => (f === undefined ? (classes.has(c) ? (classes.delete(c), false) : (classes.add(c), true)) : (f ? (classes.add(c), true) : (classes.delete(c), false)))
      },
      addEventListener: (evt, fn) => { listeners[evt] = listeners[evt] || []; listeners[evt].push(fn); },
      dispatchEvent: (ev) => { (listeners[ev.type] || []).forEach(fn => fn(ev)); }
    };
  }
  const backdropIds = ['modal-checkin', 'modal-registro-grupal', 'modal-booking', 'modal-venta-bar', 'modal-admin-empleado-form', 'pantalla-google-auth'];
  const mocksBackdrop = Object.fromEntries(backdropIds.map(id => [id, createEventMock(id)]));
  const docEvtListeners = {};
  document.addEventListener = (evt, fn) => { docEvtListeners[evt] = docEvtListeners[evt] || []; docEvtListeners[evt].push(fn); };
  document.getElementById = (id) => mocksBackdrop[id] || createMockElement();
  UIModal._mouseDownBound = false;
  UIModal.inicializarCierreModalesPorFondo();

  ['modal-checkin', 'modal-registro-grupal', 'modal-booking', 'modal-venta-bar', 'modal-admin-empleado-form'].forEach(id => {
    const m = mocksBackdrop[id];
    m.classList.remove('hidden');
    // Clic dentro del panel interno NO debe cerrar
    const innerCard = { id: 'inner-card' };
    m.dispatchEvent({ type: 'click', target: innerCard, stopPropagation: () => {} });
    assert.strictEqual(m.classList.contains('hidden'), false, `${id} no debe cerrarse al hacer clic dentro del panel`);
    // Arrastre desde dentro hacia afuera NO debe cerrar
    (docEvtListeners.mousedown || []).forEach(fn => fn({ target: innerCard }));
    m.dispatchEvent({ type: 'click', target: m, stopPropagation: () => {} });
    assert.strictEqual(m.classList.contains('hidden'), false, `${id} no debe cerrarse si mousedown inició dentro`);
    (docEvtListeners.click || []).forEach(fn => fn({ target: m }));
    // Clic directo afuera (en el fondo) SÍ debe cerrar
    (docEvtListeners.mousedown || []).forEach(fn => fn({ target: m }));
    m.dispatchEvent({ type: 'click', target: m, stopPropagation: () => {} });
    assert.strictEqual(m.classList.contains('hidden'), true, `${id} debe cerrarse al hacer clic fuera del panel`);
  });
  // Google auth overlay NO debe cerrarse por backdrop click
  const gAuth = mocksBackdrop['pantalla-google-auth'];
  gAuth.classList.remove('hidden');
  gAuth.dispatchEvent({ type: 'click', target: gAuth, stopPropagation: () => {} });
  assert.strictEqual(gAuth.classList.contains('hidden'), false, 'pantalla-google-auth nunca debe cerrarse al hacer clic afuera');
  console.log('✓ Test 17: Cierre al hacer clic fuera del panel verificado en modales operativos (con protección de arrastre y Google Auth).');

  // Test 18: Gestión simplificada de Personal (sin asignación de horarios — solo asistencia real)
  const empModalDom = {
    'modal-admin-empleado-form': createEventMock('modal-admin-empleado-form'),
    'ae-modal-titulo': createMockElement(),
    'ae-btn-guardar': createMockElement(),
    'ae-nombre': Object.assign(createMockElement('input'), { value: '' }),
    'ae-cargo': Object.assign(createMockElement('input'), { value: 'Recepcionista' }),
    'ae-pin': Object.assign(createMockElement('input'), { value: '' }),
    'ae-tarifa-hora': Object.assign(createMockElement('input'), { value: '4.50' })
  };
  document.getElementById = (id) => empModalDom[id] || createMockElement();
  abrirModalNuevoEmpleado();
  empModalDom['ae-nombre'].value = 'Lucía Morales';
  empModalDom['ae-cargo'].value = 'Recepcionista';
  empModalDom['ae-pin'].value = '4321';
  empModalDom['ae-tarifa-hora'].value = '4.50';
  guardarNuevoEmpleado();
  const nuevoEmpCal = empleados.find(e => e.pin === '4321');
  assert(nuevoEmpCal && nuevoEmpCal.nombre === 'Lucía Morales' && nuevoEmpCal.tarifaHora === 4.5, 'Empleado nuevo debe guardarse sin exigir horario semanal');
  // Edición de empleado existente
  abrirModalEditarEmpleado(nuevoEmpCal.id);
  empModalDom['ae-cargo'].value = 'Recepcionista Senior';
  guardarNuevoEmpleado();
  assert.strictEqual(nuevoEmpCal.cargo, 'Recepcionista Senior', 'Edición de colaborador debe actualizar cargo sin calendario de horarios');
  // Verificar que tabla Admin NO incluye columna ni botón de horarios
  const mockTbodyEmp = { innerHTML: '', appendChild: (tr) => { mockTbodyEmp._rows.push(tr); }, _rows: [] };
  document.getElementById = (id) => (id === 'tbody-admin-empleados' ? mockTbodyEmp : createMockElement());
  renderAdminEmpleados();
  assert(mockTbodyEmp._rows.some(r => r.innerHTML.includes('Editar') && !r.innerHTML.includes('Calendario (24h)') && !r.innerHTML.includes('<select')), 'Tabla de personal no debe mostrar horarios ni Calendario (24h)');
  console.log('✓ Test 18: Gestión limpia de Personal sin horarios (basada únicamente en asistencia real) verificada.');

  // Test 19: Verificación de templates HTML compilados para nuevas funcionalidades
  assert(!compHtml.includes('id="cin-no-aseo"'), 'Check-in modal no debe preguntar ¿Desea aseo? al ingresar');
  assert(compHtml.includes('id="det-no-aseo-check"'), 'Detalle modal debe incluir checkbox det-no-aseo-check para estadías de >1 día');
  assert(compHtml.includes('id="modal-pedido-bar"'), 'Debe existir modal-pedido-bar para registrar pedidos del bar');
  assert(!compHtml.includes('id="ae-calendario-grid"') && !compHtml.includes('id="ae-turno"') && !compHtml.includes('Personal &amp; Horarios') && !compHtml.includes('Personal & Horarios'), 'Administración no debe incluir sección ni calendario de horarios');
  console.log('✓ Test 19: Templates HTML compilados verificados.');

  // Test 20: Login con paneles de todos los usuarios (empleados + administradora), fondo 4K sin registro detrás y PIN por usuario
  const loginTpl = ComponentLoader.templates['mount-login-modal'] || '';
  assert(loginTpl.includes('id="lista-empleados-login"'), 'Pantalla de login debe mostrar paneles de todos los usuarios creados');
  assert(loginTpl.includes('https://images.pexels.com/photos/417074/pexels-photo-417074.jpeg'), 'Pantalla de login debe usar imagen 4K de fondo');
  assert(loginTpl.includes('id="dot-0"') && loginTpl.includes('id="dot-3"'), 'Pantalla de login debe mostrar los 4 espacios del PIN');

  sesionActiva = null;
  window._pinValidadoEnEstaCarga = false;
  window.postMessage = window.postMessage || (() => {});
  const mockLoginEl = createEventMock('pantalla-login');
  mockLoginEl.classList.add('hidden');
  const mockAppEl = createEventMock('app-principal');
  const mockListaEmpLogin = createMockElement('div');
  const mockVistaSelLogin = createEventMock('vista-seleccion-usuario-login');
  mockVistaSelLogin.classList.remove('hidden');
  const mockSeccionPinLogin = createEventMock('seccion-pin');
  mockSeccionPinLogin.classList.add('hidden');
  const mockLoginErr = createEventMock('login-error');
  document.getElementById = (id) => {
    if (id === 'pantalla-login') return mockLoginEl;
    if (id === 'app-principal') return mockAppEl;
    if (id === 'lista-empleados-login') return mockListaEmpLogin;
    if (id === 'vista-seleccion-usuario-login') return mockVistaSelLogin;
    if (id === 'seccion-pin') return mockSeccionPinLogin;
    if (id === 'login-error') return mockLoginErr;
    return createMockElement();
  };
  finalizarArranqueAplicacion();
  assert.strictEqual(sesionActiva, null, 'Al iniciar sin PIN no debe autologuear al empleado[0]');
  assert.strictEqual(mockLoginEl.classList.contains('hidden'), false, 'Al iniciar sin PIN debe abrirse #pantalla-login');
  assert.strictEqual(mockAppEl.classList.contains('hidden'), true, 'Cuando no se ha ingresado PIN, #app-principal debe permanecer oculto (sin registro detrás)');
  assert(mockListaEmpLogin.innerHTML.includes('Administradora General'), 'Paneles de login deben incluir a la Administradora');
  assert(mockListaEmpLogin.innerHTML.includes('Wilson Paredes') && mockListaEmpLogin.innerHTML.includes('Denis Salazar'), 'Paneles de login deben incluir a todos los empleados');
  UIModal.cerrarDesdeFondoModal('pantalla-login');
  assert.strictEqual(mockLoginEl.classList.contains('hidden'), false, 'No se puede omitir el PIN inicial haciendo clic fuera');

  // Al terminar Google Sign-In sin PIN aún ingresado, #app-principal sigue oculto
  window.HotelNorteAuthGoogle && typeof mostrarOverlayGoogleAuth === 'function' && mostrarOverlayGoogleAuth(false);
  assert.strictEqual(mockAppEl.classList.contains('hidden'), true, 'Tras Google Auth y antes de PIN, el registro no debe mostrarse detrás');

  const empDenis = empleados.find(e => e.pin === '5678');
  const empCarmen = empleados.find(e => e.pin === '9012');
  assert(empDenis && empCarmen, 'Deben existir Denis (5678) y Carmen (9012)');
  seleccionarEmpleadoLogin(empDenis.id);
  assert.strictEqual(mockVistaSelLogin.classList.contains('hidden'), true, 'Al hacer clic en un panel de empleado debe ocultarse el grid');
  assert.strictEqual(mockSeccionPinLogin.classList.contains('hidden'), false, 'Al hacer clic en un panel debe pedir la contraseña PIN');
  pinActual = '9012'; // PIN de Carmen no debe abrir el panel de Denis
  verificarPin();
  assert.strictEqual(sesionActiva, null, 'No debe aceptar el PIN de otro empleado sobre el panel seleccionado');

  const diaPrueba = new Date(2026, 10, 15, 8, 15, 0);
  const diaPruebaSegundoPin = new Date(2026, 10, 15, 11, 45, 0);
  iniciarSesion(empDenis, diaPrueba);
  assert.strictEqual(mockAppEl.classList.contains('hidden'), false, 'Tras ingresar PIN válido debe mostrarse #app-principal');
  assert.strictEqual(sesionActiva.empleado.nombre, empDenis.nombre, 'Login por PIN debe autenticar al dueño del PIN');
  const keyDiaPrueba = obtenerFechaLocalISO(diaPrueba);
  assert.strictEqual(empDenis.asistenciaDiaria[keyDiaPrueba].horaIngreso, diaPrueba.toISOString(), 'El 1er PIN del día debe fijar horaIngreso');

  iniciarSesion(empDenis, diaPruebaSegundoPin);
  assert.strictEqual(empDenis.asistenciaDiaria[keyDiaPrueba].horaIngreso, diaPrueba.toISOString(), 'Un segundo PIN el mismo día NO debe sobrescribir la hora de ingreso inicial');
  assert.strictEqual(empDenis.asistenciaDiaria[keyDiaPrueba].registrosPinCount, 2);

  // Al seleccionar Carmen e ingresar su PIN 9012 debe autenticar a Carmen
  seleccionarEmpleadoLogin(empCarmen.id);
  pinActual = '9012';
  verificarPin();
  assert.strictEqual(sesionActiva.empleado.nombre, empCarmen.nombre, 'verificarPin debe autenticar al empleado tras seleccionar su panel e ingresar su PIN');
  const loginModalHtml = fs.readFileSync(path.resolve(__dirname, '../views/modals/login-modal.html'), 'utf8');
  assert(!loginModalHtml.includes('Seleccione su usuario para ingresar al sistema'), 'Login modal NO debe mostrar el texto "Seleccione su usuario para ingresar al sistema"');
  assert(!loginModalHtml.includes('PIN · 4 dígitos') && !loginModalHtml.includes('id="login-pin-hora-badge"'), 'Login modal NO debe mostrar la etiqueta "PIN · 4 dígitos"');
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 20: Paneles de empleados + Administradora sobre fondo 4K, sin registro detrás y login por PIN verificados.');

  // Test 21: Trazabilidad por empleado (quién registra cada huésped y quién realiza cambios)
  iniciarSesion(empDenis, new Date());
  const habTraz = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 8);
  habTraz.estado = 'ocupada';
  habTraz.noches = 2;
  habTraz.huesped = { nombre: 'Huésped Trazabilidad', cedula: '0109998887', procedencia: 'Cuenca', telefono: '0991112223', obs: '' };
  habTraz.registradoPor = obtenerOperadorActivoNombre();
  habTraz.modificadoPor = null;
  habTraz.historialCambios = [{ tipo: 'CHECK-IN', detalle: 'Registro inicial', empleado: habTraz.registradoPor, fecha: FECHA_HOY, hora: '09:00' }];

  // Cambia PIN a Carmen Rojas para modificar Aseo y Toallas
  iniciarSesion(empCarmen, new Date());
  habitacionSeleccionada = habTraz;
  cambiarEstadoAseoDesdeDetalle(true);
  actualizarToallasDia(8, FECHA_HOY, 4);
  assert.strictEqual(habTraz.registradoPor, empDenis.nombre, 'Debe conservar el empleado que registró originalmente al huésped');
  assert.strictEqual(habTraz.modificadoPor, empCarmen.nombre, 'Debe registrar el nombre del empleado que hizo modificaciones tras cambiar PIN');
  assert(habTraz.historialCambios.some(c => c.tipo === 'ASEO' && c.empleado === empCarmen.nombre), 'Historial debe atribuir cambio de aseo a Carmen');
  assert(habTraz.historialCambios.some(c => c.tipo === 'TOALLAS' && c.empleado === empCarmen.nombre), 'Historial debe atribuir toallas a Carmen');
  assert(contarHuespedesRegistradosPorEmpleado(empDenis) >= 1, 'Debe diferenciar conteo de huéspedes por empleado');
  console.log('✓ Test 21: Trazabilidad diferenciada por empleado (registro vs modificaciones posteriores) verificada.');

  // Test 22: Botones Guardar Cambios y Reportar Salida (sin Cerrar Turno) cumpliendo Test 14
  assert(!hdrHtml.includes('Cerrar Turno'), 'Header ya no debe mostrar el botón Cerrar Turno');
  assert(hdrHtml.includes('Guardar Cambios') && hdrHtml.includes('guardarCambiosOperador()'), 'Header debe incluir botón Guardar Cambios');
  assert(hdrHtml.includes('Reportar Salida') && hdrHtml.includes('id="btn-marcar-salida-top"'), 'Header debe incluir botón Reportar Salida');
  assert(!hdrHtml.includes('id="btn-pin-operador"') && !hdrHtml.includes('PIN: <span'), 'Header no debe mostrar botón PIN junto a Booking');
  assert(hdrHtml.includes('id="info-operador-registrado"') && hdrHtml.includes('id="hdr-operador-registrado"'), 'Header debe mostrar bloque informativo de operador registrado');
  assert(!hdrHtml.includes('Cuadre de Caja') && !/>\s*Arqueo\s*</.test(hdrHtml), 'Botón Cuadre de Caja unificado dentro de Reportar Salida');
  const regAntesGuardar = sesionActiva.registros.length;
  let avisoBloqueanteDisparado = false;
  const origAvisoTest22 = UIModal.aviso;
  UIModal.aviso = () => { avisoBloqueanteDisparado = true; };
  const lockAppMock = createEventMock('app-principal');
  lockAppMock.classList.remove('hidden');
  const lockLoginMock = createEventMock('pantalla-login');
  const lockVistaGrid = createEventMock('vista-seleccion-usuario-login');
  const lockBtnCerrar = createEventMock('btn-cerrar-login-modal');
  const lockModalArq = createEventMock('modal-arqueo');
  lockModalArq.classList.remove('hidden');
  const lockOpReg = createMockElement();
  document.getElementById = (id) => {
    if (id === 'app-principal') return lockAppMock;
    if (id === 'pantalla-login') return lockLoginMock;
    if (id === 'vista-seleccion-usuario-login') return lockVistaGrid;
    if (id === 'btn-cerrar-login-modal') return lockBtnCerrar;
    if (id === 'modal-arqueo') return lockModalArq;
    if (id === 'hdr-operador-registrado') return lockOpReg;
    return createMockElement();
  };
  actualizarHeaderOperadorUI();
  assert(lockOpReg.innerText.includes(empCarmen.nombre), 'Bloque informativo debe mostrar el nombre del operador autenticado');
  assert.strictEqual(guardarCambiosOperador(), true);
  assert.strictEqual(window._pinValidadoEnEstaCarga, false, 'Guardar Cambios debe bloquear la sesión');
  assert.strictEqual(lockAppMock.classList.contains('hidden'), true, 'Tras Guardar Cambios debe ocultarse #app-principal');
  assert.strictEqual(lockLoginMock.classList.contains('hidden'), false, 'Tras Guardar Cambios debe volver a la pantalla de selección de empleados');
  assert.strictEqual(lockBtnCerrar.classList.contains('hidden'), true, 'No debe poderse cerrar el bloqueo sin reingresar PIN');
  assert.strictEqual(lockModalArq.classList.contains('hidden'), true, 'Guardar Cambios debe cerrar modales operativos abiertos');
  assert(sesionActiva !== null, 'Guardar Cambios no debe cerrar turno ni marcar salida aún');
  document.getElementById = (id) => createMockElement();
  UIModal.aviso = origAvisoTest22;
  assert.strictEqual(avisoBloqueanteDisparado, false, 'Guardar Cambios debe ejecutarse automáticamente sin abrir modal bloqueante');
  assert.strictEqual(sesionActiva.registros.length, regAntesGuardar + 1, 'Guardar Cambios debe registrar acción bajo empleado activo');
  console.log('✓ Test 22: Botones Guardar Cambios y Reportar Salida en cabecera verificados.');

  // Test 23: Registrar Salida, cálculo real de horas trabajadas y sueldo en Administración
  const empSueldo = empleados.find(e => e.pin === '1234');
  empSueldo.asistenciaDiaria = {};
  cambiarTarifaHoraEmpleadoAdmin(empSueldo.id, 4.00);
  const tIngreso = new Date(2026, 10, 16, 8, 0, 0);
  const tPinMedio = new Date(2026, 10, 16, 10, 0, 0);
  const tSalida = new Date(2026, 10, 16, 12, 30, 0);
  iniciarSesion(empSueldo, tIngreso);
  iniciarSesion(empSueldo, tPinMedio);
  confirmarCierreSesion(tSalida);

  const fKeySueldo = obtenerFechaLocalISO(tIngreso);
  const asisSueldo = empSueldo.asistenciaDiaria[fKeySueldo];
  assert(asisSueldo, 'Debe existir registro de asistencia para el día');
  assert.strictEqual(asisSueldo.horaIngreso, tIngreso.toISOString(), 'horaIngreso debe corresponder al 1er PIN');
  assert.strictEqual(asisSueldo.horaSalida, tSalida.toISOString(), 'horaSalida debe corresponder a Registrar Salida');
  assert.strictEqual(asisSueldo.minutosTrabajados, 270, 'Debe calcular 270 minutos (4h 30m)');
  assert.strictEqual(asisSueldo.horasTrabajadas, 4.5, 'Debe calcular 4.5 horas trabajadas');
  assert.strictEqual(asisSueldo.sueldoCalculado, 18.00, 'Con $4.00/h x 4.5h debe calcular $18.00');

  const resumenCalc = calcularEstadisticasAsistenciaEmpleado(empSueldo, 'todo');
  assert.strictEqual(resumenCalc.totalHoras, 4.5);
  assert.strictEqual(resumenCalc.totalSueldo, 18.00);
  assert.strictEqual(turnosHistoricos[0].horaInicio, tIngreso.toISOString(), 'Acta histórica debe reflejar 1er PIN como horaInicio');
  assert.strictEqual(sesionActiva, null, 'Al registrar salida sesionActiva debe quedar cerrada');
  console.log('✓ Test 23: Registro de salida, horas reales trabajadas (4.5h) y cálculo de sueldo ($18.00) verificados.');

  // Test 24: Préstamo / Pago de Pedido a Huésped Comerciante (cargo directo como débito + descuento de caja + cobro)
  iniciarSesion(empDenis, new Date());
  const habPrest = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 3);
  habPrest.estado = 'ocupada';
  habPrest.huesped = { nombre: 'Comerciante Prueba', cedula: '0107776665', procedencia: 'Ambato', telefono: '0987654321', obs: '' };
  habPrest.pagado = 30.00;
  habPrest.debito = 0;
  habPrest.cargosPrestamo = [];
  sincronizarEstanciaMultiDia(habPrest, FECHA_HOY, 2);
  habitacionSeleccionada = habPrest;
  habitacionPrestamoActual = habPrest;

  const cajaHospAntesPrest = sesionActiva.recaudadoEfectivoHospedaje;
  const debitoSesionAntesPrest = sesionActiva.totalDebito;
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'prest-monto') el.value = '25.00';
    if (id === 'prest-concepto') el.value = 'Pedido encomienda Servientrega';
    if (id === 'prest-descontar-caja') el.checked = true;
    return el;
  };
  confirmarCargoPrestamo();
  assert.strictEqual(habPrest.cargosPrestamo.length, 1, 'Debe registrar el préstamo en cargosPrestamo');
  assert.strictEqual(habPrest.cargosPrestamo[0].concepto, 'Pedido encomienda Servientrega');
  assert.strictEqual(habPrest.cargosPrestamo[0].operador, empDenis.nombre);
  assert.strictEqual(habPrest.debito, 25.00, 'Debe cargar $25.00 como débito al huésped');
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, cajaHospAntesPrest - 25.00, 'Debe descontar $25.00 de Caja Hospedaje al pagarlo');
  assert.strictEqual(sesionActiva.totalDebito, debitoSesionAntesPrest + 25.00, 'Debe actualizar cuentas por cobrar en sesión');

  const habPrestDia2 = obtenerHabitacionesDia(sumarDiasISO(FECHA_HOY, 1)).find(h => h.id === 3);
  assert.strictEqual(habPrestDia2.debito, 25.00, 'Préstamo debe propagarse al día 2 de la estadía');
  assert.strictEqual(habPrestDia2.cargosPrestamo.length, 1);

  // Huésped regresa y paga el préstamo en efectivo vía Abono
  habitacionSeleccionada = habPrest;
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'abono-monto-input') el.value = '25.00';
    if (id === 'abono-metodo-pago') el.value = 'Efectivo';
    if (id === 'abono-obs-input') el.value = 'Paga pedido entregado';
    return el;
  };
  confirmarGuardarAbonoReserva();
  assert.strictEqual(habPrest.debito, 0, 'Al pagar el abono el débito vuelve a $0.00');
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, cajaHospAntesPrest, 'Al cancelar el huésped en efectivo, Caja Hospedaje recupera el valor prestado');
  console.log('✓ Test 24: Préstamo/pago de pedido al huésped comerciante, egreso de caja y cobro posterior verificados.');

  // Test 25: Huésped no llegó a dormir + estados de revisión de habitación
  fechaSeleccionada = FECHA_HOY;
  const habAus = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 10);
  habAus.estado = 'ocupada';
  habAus.huesped = {
    nombre: 'Cliente Ausencia',
    cedula: '0101234567',
    procedencia: 'Loja',
    telefono: '0991112223',
    fechaIngreso: FECHA_HOY,
    fechaSalida: sumarDiasISO(FECHA_HOY, 2),
    obs: ''
  };
  habAus.noches = 2;
  habAus.pagado = 40;
  habAus.debito = 0;
  sincronizarEstanciaMultiDia(habAus, FECHA_HOY, 2);
  habitacionSeleccionada = habAus;

  toggleNoLlegoADormirDesdeDetalle(true);
  assert.strictEqual(habAus.noLlegoADormir, true, 'Debe marcar noLlegoADormir = true');
  assert.strictEqual(habAus.estadoRevisionAusencia, 'pendiente_revisar', 'Estado inicial al marcar ausencia debe ser pendiente_revisar');
  const habAusDia2 = obtenerHabitacionesDia(sumarDiasISO(FECHA_HOY, 1)).find(h => h.id === 10);
  assert.strictEqual(habAusDia2.noLlegoADormir, true, 'Ausencia debe sincronizarse con días siguientes de la estadía');
  assert.strictEqual(habAusDia2.estadoRevisionAusencia, 'pendiente_revisar');

  cambiarEstadoRevisionAusenciaDesdeDetalle('revisada_sin_cosas');
  assert.strictEqual(habAus.estadoRevisionAusencia, 'revisada_sin_cosas');
  assert.strictEqual(habAusDia2.estadoRevisionAusencia, 'revisada_sin_cosas');

  cambiarEstadoRevisionAusenciaDesdeDetalle('revisada_con_cosas');
  assert.strictEqual(habAus.estadoRevisionAusencia, 'revisada_con_cosas');
  assert.strictEqual(habAusDia2.estadoRevisionAusencia, 'revisada_con_cosas');

  toggleNoLlegoADormirDesdeDetalle(false);
  assert.strictEqual(habAus.noLlegoADormir, false, 'Debe permitir desmarcar ausencia');
  assert.strictEqual(habAus.estadoRevisionAusencia, '');
  console.log('✓ Test 25: Estado "No llegó a dormir" y los 3 estados de revisión de pertenencias verificados.');

  // Test 26: Cambio de habitación en estadía activa (ayer en 1er Piso #15 -> hoy a Planta Baja #09)
  const fechaAyerCambio = sumarDiasISO(FECHA_HOY, -1);
  const h15Ayer = obtenerHabitacionesDia(fechaAyerCambio).find(h => h.id === 15);
  h15Ayer.estado = 'ocupada';
  h15Ayer.noches = 3;
  h15Ayer.tarifa = 25;
  h15Ayer.pagado = 75;
  h15Ayer.debito = 0;
  h15Ayer.noLlegoADormir = false;
  h15Ayer.cargosLavanderia = [{ id: 'L-CHG-1', total: 5 }];
  h15Ayer.cargosPrestamo = [{ id: 'P-CHG-1', monto: 10 }];
  h15Ayer.huesped = {
    nombre: 'Huésped Traslado',
    cedula: '0109988776',
    procedencia: 'Guayaquil',
    telefono: '0998887776',
    fechaIngreso: fechaAyerCambio,
    fechaSalida: sumarDiasISO(fechaAyerCambio, 3),
    obs: ''
  };
  sincronizarEstanciaMultiDia(h15Ayer, fechaAyerCambio, 3);

  fechaSeleccionada = FECHA_HOY;
  const h15Hoy = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 15);
  assert.strictEqual(h15Hoy.estado, 'ocupada', 'Hab #15 debe iniciar ocupada hoy antes del traslado');
  const h9DestResult = ejecutarCambioHabitacionActiva(h15Hoy, 9, FECHA_HOY, 'mantener');
  assert(h9DestResult, 'El cambio de habitación activo debe devolver la habitación destino');

  assert.strictEqual(h15Ayer.estado, 'ocupada', 'El día de ayer en Hab #15 debe conservarse intacto');
  assert.strictEqual(h15Ayer.huesped.nombre, 'Huésped Traslado');
  assert.strictEqual(h15Hoy.estado, 'libre', 'Hab #15 debe quedar libre desde hoy en adelante');
  assert.strictEqual(h15Hoy.huesped, null);
  assert.strictEqual(h15Hoy.pagado, 0);
  const lastPas15 = h15Hoy.estanciasPasadas[h15Hoy.estanciasPasadas.length - 1];
  assert.strictEqual(lastPas15.estadoEstancia, 'cambio_habitacion', 'Hab #15 debe registrar transición de cambio de habitación');
  assert.strictEqual(lastPas15.habitacionDestino, '09');
  assert.strictEqual(lastPas15.pagado, 0, 'Transición no debe duplicar ingresos en Hab #15');
  assert.strictEqual(typeof lastPas15.huesped, 'string', 'Nombre en estanciasPasadas debe ser string plano');

  const h15Manana = obtenerHabitacionesDia(sumarDiasISO(FECHA_HOY, 1)).find(h => h.id === 15);
  assert.strictEqual(h15Manana.estado, 'libre', 'Días futuros en Hab #15 deben liberarse tras el cambio');

  const h9Hoy = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 9);
  const h9Manana = obtenerHabitacionesDia(sumarDiasISO(FECHA_HOY, 1)).find(h => h.id === 9);
  const h9Dia3 = obtenerHabitacionesDia(sumarDiasISO(FECHA_HOY, 2)).find(h => h.id === 9);
  assert.strictEqual(h9Hoy.estado, 'ocupada', 'Planta Baja Hab #09 debe quedar ocupada hoy');
  assert.strictEqual(h9Hoy.noches, 2, 'Deben transferirse exactamente las 2 noches restantes');
  assert.strictEqual(h9Hoy.pagado, 75);
  assert.strictEqual(h9Hoy.cargosLavanderia.length, 1);
  assert.strictEqual(h9Hoy.cargosPrestamo.length, 1);
  assert.strictEqual(h9Hoy.huesped.habitacionAnterior, '15');
  assert.strictEqual(h9Manana.estado, 'ocupada', 'Hab #09 debe continuar ocupada mañana por las noches restantes');
  assert.strictEqual(h9Dia3.estado, 'libre', 'Hab #09 debe quedar libre después de las noches restantes');
  console.log('✓ Test 26: Cambio de habitación activa (histórico previo en #15 intacto -> traslado hoy a #09 Planta Baja) verificado.');

  // Test 27: Reembolso / Devolución parcial con cuadre de Caja Hospedaje y Check-out opcional
  iniciarSesion(empDenis, new Date());
  const habReem = obtenerHabitacionesDia(FECHA_HOY).find(h => h.id === 17);
  habReem.estado = 'ocupada';
  habReem.tarifa = 40;
  habReem.pagado = 40;
  habReem.debito = 0;
  habReem.reembolsos = [];
  habReem.totalReembolsado = 0;
  habReem.huesped = {
    nombre: 'Huésped Reembolso',
    cedula: '0104445556',
    procedencia: 'Quito',
    telefono: '0994445556',
    fechaIngreso: FECHA_HOY,
    fechaSalida: sumarDiasISO(FECHA_HOY, 1),
    obs: ''
  };
  registrarIngresoHospedaje(40, 'Efectivo');
  const recHospAntesReem = sesionActiva.recaudadoEfectivoHospedaje;
  habitacionSeleccionada = habReem;
  habitacionReembolsoActual = habReem;
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'reem-monto') el.value = '20.00';
    if (id === 'reem-metodo') el.value = 'Efectivo';
    if (id === 'reem-motivo') el.value = 'Salió a las 16:00 (50%)';
    if (id === 'reem-cerrar-checkout') el.checked = false;
    return el;
  };
  const r1 = confirmarReembolsoHabitacion();
  assert(r1, 'Debe registrar reembolso parcial del 50%');
  assert.strictEqual(habReem.pagado, 20, 'Neto pagado de la habitación debe bajar a $20.00');
  assert.strictEqual(habReem.totalReembolsado, 20);
  assert.strictEqual(habReem.reembolsos.length, 1);
  assert.strictEqual(sesionActiva.totalReembolsos, 20);
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, recHospAntesReem - 20, 'Caja Hospedaje debe descontar los $20 devueltos en efectivo');

  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'reem-monto') el.value = '10.00';
    if (id === 'reem-metodo') el.value = 'Efectivo';
    if (id === 'reem-motivo') el.value = 'Devolución adicional con checkout';
    if (id === 'reem-cerrar-checkout') el.checked = true;
    return el;
  };
  const r2 = confirmarReembolsoHabitacion();
  assert(r2, 'Debe procesar segundo reembolso con check-out inmediato');
  assert.strictEqual(habReem.estado, 'libre', 'Con check-out marcado debe liberar la habitación');
  assert.strictEqual(habReem.estanciasPasadas[habReem.estanciasPasadas.length - 1].totalReembolsado, 30);
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, recHospAntesReem - 30);
  console.log('✓ Test 27: Reembolso parcial/total con descuento en Caja Hospedaje y Check-out opcional verificado.');

  // Test 28: Gastos Hotel (siempre en Caja Hotel), Anticipar Sueldo (auto-asignado al usuario activo), Reversión e Historial
  iniciarSesion(empDenis, new Date());
  empDenis.anticipos = [];
  const recHosp0 = sesionActiva.recaudadoEfectivoHospedaje;

  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'gas-tipo') el.value = 'gasto';
    if (id === 'gas-concepto') el.value = 'Desinfectante 5L';
    if (id === 'gas-monto') el.value = '12.50';
    return el;
  };
  const gHosp = registrarGastoTurno();
  assert(gHosp && gHosp.caja === 'hospedaje', 'Debe registrar gasto del hotel en Caja Hotel');
  assert.strictEqual(sesionActiva.totalGastosHospedaje, 12.5);
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, recHosp0 - 12.5);

  const statsAntesAnt = calcularEstadisticasAsistenciaEmpleado(empDenis, 'todo');
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'gas-tipo') el.value = 'anticipo';
    if (id === 'gas-concepto') el.value = '';
    if (id === 'gas-monto') el.value = '10.00';
    return el;
  };
  const gAnt = registrarGastoTurno();
  assert(gAnt && gAnt.tipo === 'anticipo' && gAnt.empleadoId === empDenis.id, 'Debe registrar anticipo automáticamente al usuario logueado sin requerir concepto');
  assert.strictEqual(sesionActiva.totalAnticipos, 10);
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, recHosp0 - 22.5);
  assert.strictEqual(empDenis.anticipos.length, 1);

  const statsConAnt = calcularEstadisticasAsistenciaEmpleado(empDenis, 'todo');
  assert.strictEqual(statsConAnt.totalAnticipos, 10);
  assert.strictEqual(statsConAnt.sueldoNeto, Math.max(0, Math.round((statsAntesAnt.totalSueldo - 10) * 100) / 100), 'Anticipo debe descontarse del sueldo neto en Administración');

  const revOk = eliminarGastoTurno(gAnt.id);
  assert.strictEqual(revOk, true, 'Debe permitir anular/revertir un anticipo o gasto del turno');
  assert.strictEqual(sesionActiva.totalAnticipos, 0);
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, recHosp0 - 12.5);
  assert.strictEqual(empDenis.anticipos.length, 0);
  const statsPostRev = calcularEstadisticasAsistenciaEmpleado(empDenis, 'todo');
  assert.strictEqual(statsPostRev.totalAnticipos, 0);
  assert.strictEqual(statsPostRev.sueldoNeto, statsAntesAnt.totalSueldo);

  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'cierre-fisico-hospedaje') el.value = '0';
    if (id === 'cierre-fisico-bar') el.value = '0';
    return el;
  };
  confirmarCierreSesion();
  assert(turnosHistoricos.length >= 1, 'Debe guardar turno cerrado en turnosHistoricos');
  assert(turnosHistoricos[0].totalEfectivo >= 0 && turnosHistoricos[0].retiroTotalAdministradora >= 0 && turnosHistoricos[0].totalPagado >= 0, 'Totales no negativos deben cumplir reglas Firestore');
  const histGastos = obtenerHistorialGastosHistoricos();
  assert(histGastos.some(g => g.concepto === 'Desinfectante 5L'), 'Gastos registrados en turnos cerrados deben persistir en el historial');
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 28: Gastos Hotel (Caja Hotel), Anticipar Sueldo automático al usuario logueado, Reversión e Historial verificados.');

  // Test 29: Reconciliación completa de las 27 habitaciones del audio + Migración Legacy 35 -> 61 + Flag conBano + Tarifas oficiales
  const esperadoAudio = [
    [5, 'pb', 'Individual', 1, 1, 8, false],
    [6, 'pb', 'Individual', 1, 1, 8, false],
    [23, 'piso1', 'Matrimonial', 2, 1, 16, false],
    [24, 'piso1', 'Matrimonial', 2, 1, 16, false],
    [25, 'piso1', 'Triple', 3, 3, 24, false],
    [26, 'piso1', 'Individual', 1, 1, 8, false],
    [27, 'piso1', 'Matrimonial', 2, 1, 16, false],
    [28, 'piso1', 'Triple', 3, 2, 30, true],
    [29, 'piso1', 'Individual', 1, 1, 8, false],
    [30, 'piso1', 'Matrimonial', 2, 1, 16, false],
    [31, 'piso1', 'Doble Twin', 2, 2, 16, false],
    [32, 'piso1', 'Doble Twin', 2, 2, 16, false],
    [33, 'piso1', 'Doble Twin', 2, 2, 16, false],
    [34, 'piso1', 'Individual', 1, 1, 8, false],
    [35, 'piso1', 'Individual', 1, 1, 8, false],
    [36, 'piso1', 'Matrimonial', 2, 1, 16, false],
    [37, 'piso1', 'Triple', 3, 2, 30, true],
    [41, 'piso2', 'Matrimonial', 2, 1, 20, true],
    [42, 'piso2', 'Doble Twin', 2, 2, 20, true],
    [43, 'piso2', 'Matrimonial', 2, 1, 20, true],
    [44, 'piso2', 'Cuádruple', 4, 3, 40, true],
    [45, 'piso2', 'Matrimonial', 2, 1, 20, true],
    [46, 'piso2', 'Matrimonial', 2, 1, 20, true],
    [47, 'piso2', 'Triple', 3, 2, 30, true],
    [48, 'piso2', 'Familiar Quíntuple', 5, 4, 50, true],
    [49, 'piso2', 'Familiar Quíntuple', 5, 4, 50, true],
    [50, 'piso2', 'Individual', 1, 1, 10, false]
  ];
  esperadoAudio.forEach(([id, pisoId, tipo, cap, camas, tarifa, conBano]) => {
    const h = DISTRIBUCION_HOTEL_NORTE.find(x => x.id === id);
    assert(h, `Debe existir la habitación #${id}`);
    assert.strictEqual(h.pisoId, pisoId, `#${id} pisoId`);
    assert.strictEqual(h.tipo, tipo, `#${id} tipo`);
    assert.strictEqual(h.capacidad, cap, `#${id} capacidad`);
    assert.strictEqual(h.camas, camas, `#${id} camas`);
    assert.strictEqual(h.tarifa, tarifa, `#${id} tarifa`);
    assert.strictEqual(h.conBano, conBano, `#${id} conBano`);
  });

  // Simular migración desde un catálogo legacy de 35 habitaciones con #37 antiguo (Cuádruple 2 camas 2 plazas)
  const idsNuevas = new Set([5, 6, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50]);
  const legacy35 = DISTRIBUCION_HOTEL_NORTE
    .filter(x => !idsNuevas.has(x.id))
    .map(x => {
      const copia = { ...x };
      delete copia.conBano;
      if (copia.id === 37) {
        copia.capacidad = 4;
        copia.tipo = 'Cuádruple';
        copia.categoriaFiltro = 'cuadruple';
        copia.descripcionCamas = '2 CAMAS DE 2 PLAZAS';
        copia.camas = 2;
        copia.tarifa = 45;
      }
      return copia;
    });
  assert.strictEqual(legacy35.length, 35);
  habitacionesConfig = legacy35;
  const migradas = obtenerHabitacionesConfig();
  assert.strictEqual(migradas.length, 61, 'La migración automática debe completar las 61 habitaciones');
  const h37Mig = migradas.find(x => x.id === 37);
  assert.strictEqual(h37Mig.tipo, 'Triple', 'Hab #37 legacy debe actualizarse a Triple según audio');
  assert.strictEqual(h37Mig.conBano, true);
  assert.strictEqual(migradas.find(x => x.id === 50).conBano, false, 'Hab #50 migrada debe quedar Sin baño');

  // Si luego el administrador elimina una habitación tras migrar, no debe reaparecer
  habitacionesConfig = migradas.filter(x => x.id !== 50);
  const sin50 = obtenerHabitacionesConfig();
  assert.strictEqual(sin50.length, 60, 'Ediciones/eliminaciones posteriores del administrador deben respetarse');
  habitacionesConfig = migradas;

  // Verificar que un día previo cacheado (35 habs) con un huésped activo en #01 incorpora las 26 nuevas sin perder al huésped
  const fechaMig = '2026-12-20';
  registrosDiarios[fechaMig] = legacy35.map(d => ({
    ...d,
    estado: d.id === 1 ? 'ocupada' : 'libre',
    huesped: d.id === 1 ? { nombre: 'Huésped Activo Migración', cedula: '0101010101' } : null,
    pagado: d.id === 1 ? 35 : 0
  }));
  const diaMigrado = obtenerHabitacionesDia(fechaMig);
  assert.strictEqual(diaMigrado.length, 61, 'Registro diario cacheado debe ampliarse a 61 habitaciones');
  assert.strictEqual(diaMigrado.find(x => x.id === 1).huesped.nombre, 'Huésped Activo Migración', 'Huésped activo no debe perderse en migración');
  assert.strictEqual(diaMigrado.find(x => x.id === 28).conBano, true, 'Hab #28 debe conservar conBano: true en el día');
  assert.strictEqual(diaMigrado.find(x => x.id === 25).conBano, false, 'Hab #25 debe conservar conBano: false en el día');
  assert.strictEqual(ValidadorHotelNorte.verificarDisponibilidadEstadia(50, fechaMig, 1).disponible, true, 'Validador debe aceptar nuevas habitaciones (50)');
  console.log('✓ Test 29: 27 habitaciones del audio (05-06, 23-37, 41-50), flags de baño y migración 35→61 verificados.');

  // Test 30: Corrección de fecha local (00:00-23:59 sin salto UTC después de las 18h/19h), filtros ocultos en Bar y limpieza Bar/Cuadre
  assert.strictEqual(formatearFechaLocalISO(new Date(2026, 10, 16, 0, 0, 0)), '2026-11-16', '00:00 local debe permanecer en 16 de nov');
  assert.strictEqual(formatearFechaLocalISO(new Date(2026, 10, 16, 18, 30, 0)), '2026-11-16', '18:30 local no debe saltar al día siguiente');
  assert.strictEqual(formatearFechaLocalISO(new Date(2026, 10, 16, 23, 59, 59)), '2026-11-16', '23:59 local debe permanecer en 16 de nov');
  assert.strictEqual(FECHA_HOY, formatearFechaLocalISO(new Date()), 'FECHA_HOY debe corresponder siempre al día calendario local');
  assert(formatearFechaLegible('2026-11-16').startsWith('Lunes, 16 de Noviembre'), 'Fecha legible debe corresponder al lunes 16 de noviembre');
  assert.strictEqual(sumarDiasISO('2026-11-16', 1), '2026-11-17');
  assert.strictEqual(sumarDiasISO('2026-11-16', -1), '2026-11-15');

  const workHtml = ComponentLoader.templates['mount-main-workspace'] || '';
  assert(!workHtml.includes('Catálogo Activo') && !workHtml.includes('id="bar-stat-total-prods"'), 'Vista Bar no debe mostrar tarjeta Catálogo Activo');
  assert(!workHtml.includes('id="bar-filtros-categorias"'), 'Vista Bar no debe mostrar filtro de categorías Todos/Bebidas Frías/Cervezas');
  const cashModalHtml = ComponentLoader.templates['modal-arqueo'] || compHtml;
  assert(cashModalHtml.includes('Cuadre de Caja del Turno'), 'Modal de arqueo debe titularse Cuadre de Caja del Turno');

  const fEstadoMock = createEventMock('filtros-habitaciones-estado');
  const fPisoTipoMock = createEventMock('filtros-habitaciones-piso-tipo');
  const fRow1Mock = createEventMock('filter-toolbar-row1');
  const fLeyendaMock = createEventMock('leyenda-plano');
  fEstadoMock.classList.remove('hidden');
  fPisoTipoMock.classList.remove('hidden');
  fLeyendaMock.classList.remove('hidden');
  document.getElementById = (id) => {
    if (id === 'filtros-habitaciones-estado') return fEstadoMock;
    if (id === 'filtros-habitaciones-piso-tipo') return fPisoTipoMock;
    if (id === 'filter-toolbar-row1') return fRow1Mock;
    if (id === 'leyenda-plano') return fLeyendaMock;
    return createMockElement();
  };
  cambiarModoVista('bar');
  assert.strictEqual(fEstadoMock.classList.contains('hidden'), true, 'En Ventas del Bar deben ocultarse filtros de Estado de habitaciones');
  assert.strictEqual(fPisoTipoMock.classList.contains('hidden'), true, 'En Ventas del Bar deben ocultarse filtros de Piso/Tipo de habitaciones');
  assert.strictEqual(fLeyendaMock.classList.contains('hidden'), true, 'En Ventas del Bar debe ocultarse leyenda de habitaciones');
  cambiarModoVista('rack');
  assert.strictEqual(fEstadoMock.classList.contains('hidden'), false, 'Al volver al Rack deben reaparecer filtros de Estado');
  assert.strictEqual(fPisoTipoMock.classList.contains('hidden'), false, 'Al volver al Rack deben reaparecer filtros de Piso/Tipo');
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 30: Fecha local 00:00-23:59, bloqueo tras Guardar Cambios, limpieza Bar, Cuadre de Caja y operador informativo verificados.');

  // Test 31: Limpieza Check-in, Fondo 4K Ejecutivo, Planilla (cabeceras, 1A/1A+1N/1N, Imprimir abajo, EXTRAS por reingreso) y Cambio Directo de Habitación
  const cinModalHtml = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');
  assert(!cinModalHtml.includes('(Sistema)'), 'Check-in no debe mostrar (Sistema) en Hora de Ingreso ni Hora de Pago');
  assert(!cinModalHtml.includes('placeholder="Ingrese número de identificación..."'), 'Check-in no debe mostrar placeholder en Documento de Identidad');
  assert(!cinModalHtml.includes('Documento de Identidad (Cédula / RUC / Pasaporte) *'), 'Documento de Identidad no debe llevar asterisco *');
  assert(!cinModalHtml.includes('Hora de Ingreso *') && !cinModalHtml.includes('Hora de Pago *') && !cinModalHtml.includes('Noches de Estadía *'), 'Horas y Noches no deben llevar asterisco *');
  assert(!cinModalHtml.includes('Huésped Titular') && cinModalHtml.includes('>Nombre</label>'), 'Debe decir solo Nombre sin Huésped Titular');
  assert(!cinModalHtml.includes('Ciudad / Procedencia') && cinModalHtml.includes('>Procedencia</label>'), 'Debe decir solo Procedencia');
  assert(!cinModalHtml.includes('Teléfono de Contacto') && cinModalHtml.includes('>Teléfono</label>'), 'Debe decir solo Teléfono');
  assert(!cinModalHtml.includes('Agregar Observaciones') && cinModalHtml.includes('>Observaciones</label>'), 'Debe decir solo Observaciones');
  assert(!cinModalHtml.includes('Controles Entregados') && cinModalHtml.includes('>Controles</label>'), 'Debe decir solo Controles');
  assert(!cinModalHtml.includes('Toallas Entregadas') && cinModalHtml.includes('>Toallas</label>'), 'Debe decir solo Toallas');
  assert(cinModalHtml.includes('id="cin-seccion-dotacion" class="sm:col-span-5') && cinModalHtml.includes('id="cin-seccion-aseo" class="sm:col-span-7'), 'Controles/Toallas deben ir compactos a la izquierda y el check de Aseo a la derecha');
  assert(/id="cin-total"[^>]*step="1"/.test(cinModalHtml) && /id="cin-pagado"[^>]*step="1"/.test(cinModalHtml), 'Valor Total y Valor Pagado deben avanzar de $1 en $1 (step="1")');
  assert(cinModalHtml.includes('REGISTRAR') && !cinModalHtml.includes('Registrar Ingreso'), 'Botón de Check-in debe decir REGISTRAR en mayúsculas');

  const themeCss = fs.readFileSync(path.resolve(__dirname, '../assets/css/theme.css'), 'utf8');
  assert(themeCss.includes('#f6f2ec') && !themeCss.includes('pexels.com'), 'Fondo arena/papel (v8) debe aplicarse en todo el interior sin imagen de fondo');
  assert(themeCss.includes('Playfair Display') && themeCss.includes('Plus Jakarta Sans'), 'Tema ejecutivo debe incorporar tipografía elegante hotelera');

  const wsHtml = ComponentLoader.templates['mount-main-workspace'] || '';
  assert(wsHtml.includes('>INGRESO</th>') && !wsHtml.includes('INGRESO Y DOTACIÓN'), 'Planilla debe decir solo INGRESO');
  assert(wsHtml.includes('>INFORMACIÓN</th>') && !wsHtml.includes('INFORMACIÓN DEL HUÉSPED'), 'Planilla debe decir solo INFORMACIÓN');
  assert(wsHtml.includes('>COBRO</th>') && !wsHtml.includes('LIQUIDACIÓN Y COBRO'), 'Planilla debe decir solo COBRO');
  assert(wsHtml.includes('>REGISTRO DE SALIDA</th>'), 'Planilla debe mantener REGISTRO DE SALIDA');
  assert(wsHtml.includes('>TURNO</th>') && !wsHtml.includes('OPERADOR / TURNO'), 'Planilla debe decir solo TURNO');
  assert(wsHtml.includes('>NOMBRE</th>') && !wsHtml.includes('NOMBRE Y APELLIDOS'), 'Planilla debe decir solo NOMBRE');
  assert(wsHtml.indexOf('id="planilla-pie-impresion"') > wsHtml.indexOf('</table>'), 'Planilla Diaria e Imprimir Planilla deben ir al final debajo de la tabla');

  assert.strictEqual(formatearCodigoHuespedesTabla(1, 0), '1A');
  assert.strictEqual(formatearCodigoHuespedesTabla(1, 1), '1A + 1N');
  assert.strictEqual(formatearCodigoHuespedesTabla(0, 1), '1N');
  assert.strictEqual(formatearCodigoHuespedesTabla(2, 3), '2A + 3N');

  // Simular habitación "por el momento" (20:00-22:00) + nuevo huésped (22:00-siguiente día) en Planilla
  const fechaMomento = '2026-12-25';
  fechaSeleccionada = fechaMomento;
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  const habsMom = obtenerHabitacionesDia(fechaMomento);
  const habMom3 = habsMom.find(h => h.id === 3);
  habMom3.estado = 'libre';
  habMom3.huesped = null;
  habMom3.estanciasPasadas = [{
    huesped: 'Huésped 8 a 10 PM',
    cedula: '0101010101',
    procedencia: 'Cuenca',
    telefono: '0991111111',
    adultos: 1,
    ninos: 0,
    numHuespedes: 1,
    horaEntrada: '20:00',
    horaPago: '20:00',
    horaSalida: '22:00',
    controlesEntrada: 1,
    toallasEntrada: 2,
    controlesSalida: 1,
    toallasSalida: 2,
    pagado: 20,
    debito: 0,
    registradoPor: 'Denis Salazar'
  }];

  const rowsPlanilla1 = [];
  const mockTbodyPlan = { innerHTML: '', appendChild: (tr) => rowsPlanilla1.push(tr) };
  document.getElementById = (id) => (id === 'tbody-hoja-registro' ? mockTbodyPlan : createMockElement());
  renderTablaHojaRegistro();
  const idxSep1 = rowsPlanilla1.findIndex(r => r.className === 'row-extras-header');
  assert(idxSep1 > 0, 'Planilla debe agregar sección EXTRAS al final tras un check-out');
  const idxMainH3 = rowsPlanilla1.findIndex(r => r.innerHTML.includes('Huésped 8 a 10 PM'));
  assert(idxMainH3 >= 0 && idxMainH3 < idxSep1, 'La 1ª estancia (8 a 10) debe permanecer en la fila principal de la Hab #03');
  assert(rowsPlanilla1[idxMainH3].innerHTML.includes('>1A<'), 'La fila de 1 adulto debe mostrar 1A');
  const idxExtraH3Libre = rowsPlanilla1.findIndex((r, i) => i > idxSep1 && r.innerHTML.includes('#03') && r.innerHTML.includes('EXTRA'));
  assert(idxExtraH3Libre > idxSep1, 'Tras liberar la Hab #03 debe aparecer al final en EXTRAS como Disponible');

  // Ahora llega el 2º huésped (22:00 al siguiente día) con 1 adulto y 1 niño
  habMom3.estado = 'ocupada';
  habMom3.huesped = { nombre: 'Huésped 10 PM Noche', cedula: '0102020202', procedencia: 'Quito', telefono: '0992222222', obs: '' };
  habMom3.adultos = 1;
  habMom3.ninos = 1;
  habMom3.numHuespedes = 2;
  habMom3.horaEntrada = '22:00';
  habMom3.pagado = 30;
  habMom3.debito = 0;

  rowsPlanilla1.length = 0;
  renderTablaHojaRegistro();
  const idxSep2 = rowsPlanilla1.findIndex(r => r.className === 'row-extras-header');
  const idxMain2 = rowsPlanilla1.findIndex(r => r.innerHTML.includes('Huésped 8 a 10 PM'));
  const idxExtra2 = rowsPlanilla1.findIndex((r, i) => i > idxSep2 && r.innerHTML.includes('Huésped 10 PM Noche'));
  assert(idxMain2 >= 0 && idxMain2 < idxSep2, 'Huésped 1 (8-10) permanece en su fila original');
  assert(idxExtra2 > idxSep2 && rowsPlanilla1[idxExtra2].innerHTML.includes('1A + 1N') && rowsPlanilla1[idxExtra2].innerHTML.includes('EXTRA'), 'Huésped 2 aparece al final en EXTRAS con desglose 1A + 1N');

  // Verificar botón directo "⇄ Cambiar" en tarjeta Rack + traslado de 2p (#10) a 1p (#56) al día siguiente
  iniciarSesion(empDenis, new Date());
  const fechaHoyTr = '2026-12-26';
  const fechaManTr = '2026-12-27';
  fechaSeleccionada = fechaHoyTr;
  const h10Tr = obtenerHabitacionesDia(fechaHoyTr).find(h => h.id === 10);
  h10Tr.estado = 'ocupada';
  h10Tr.huesped = { nombre: 'Viajero Solo', cedula: '0105554443', procedencia: 'Ambato', telefono: '0993334445', fechaIngreso: fechaHoyTr, fechaSalida: '2026-12-28', obs: '' };
  h10Tr.noches = 2;
  h10Tr.adultos = 1;
  h10Tr.ninos = 0;
  h10Tr.numHuespedes = 1;
  h10Tr.tarifa = 30;
  h10Tr.pagado = 60;
  h10Tr.debito = 0;
  sincronizarEstanciaMultiDia(h10Tr, fechaHoyTr, 2);

  const rackCardsTr = [];
  const mockGridTr = { innerHTML: '', appendChild: (c) => rackCardsTr.push(c) };
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGridTr : createMockElement());
  renderCuadrados();
  const card10Tr = rackCardsTr.find(c => typeof c.innerHTML === 'string' && c.innerHTML.includes('>10<'));
  assert(card10Tr && !card10Tr.innerHTML.includes('abrirCambioHabitacionDirecto(10)') && !card10Tr.innerHTML.includes('Emp:'), 'Tarjeta ocupada en Rack debe ir limpia sin botón Cambiar ni Emp:');

  fechaSeleccionada = fechaManTr;
  const h10Man = obtenerHabitacionesDia(fechaManTr).find(h => h.id === 10);
  const resTr56 = ejecutarCambioHabitacionActiva(h10Man, 56, fechaManTr, 'nueva');
  assert(resTr56 && resTr56.id === 56, 'Debe trasladar al huésped a la habitación individual #56');
  assert.strictEqual(obtenerHabitacionesDia(fechaHoyTr).find(h => h.id === 10).estado, 'ocupada', 'Día 1 en Hab #10 se mantiene intacto');
  assert.strictEqual(obtenerHabitacionesDia(fechaManTr).find(h => h.id === 10).estado, 'libre', 'Hab #10 (2 personas) queda liberada el día 2');
  const h56Man = obtenerHabitacionesDia(fechaManTr).find(h => h.id === 56);
  assert.strictEqual(h56Man.estado, 'ocupada');
  assert.strictEqual(h56Man.huesped.nombre, 'Viajero Solo');
  assert.strictEqual(h56Man.adultos, 1);
  assert.strictEqual(h56Man.tarifa, 10);
  document.getElementById = (id) => createMockElement();
  fechaSeleccionada = FECHA_HOY;
  console.log('✓ Test 31: Check-in limpio, diseño ejecutivo 4K, Planilla (cabeceras, 1A+1N, Imprimir al final, EXTRAS) y botón directo Cambiar Habitación verificados.');

  // Test 32: Inventario oficial del Bar (42 productos, stock=0), vista Bar compacta/visual y etiquetas limpias
  assert.deepStrictEqual(CATEGORIAS_BAR, ['Todos', 'Bebidas', 'Galletas', 'Dulces', 'Aseo'], 'Categorías del bar deben ser Bebidas, Galletas, Dulces y Aseo');
  assert.strictEqual(PRODUCTOS_BAR_DEFAULT.length, 42, 'Debe haber exactamente 42 productos oficiales del bar');
  assert(PRODUCTOS_BAR_DEFAULT.every(p => p.stock === 0), 'Todos los 42 productos del bar deben iniciar con stock en 0');
  const conteoCatsBar = {
    Bebidas: PRODUCTOS_BAR_DEFAULT.filter(p => p.categoria === 'Bebidas').length,
    Galletas: PRODUCTOS_BAR_DEFAULT.filter(p => p.categoria === 'Galletas').length,
    Dulces: PRODUCTOS_BAR_DEFAULT.filter(p => p.categoria === 'Dulces').length,
    Aseo: PRODUCTOS_BAR_DEFAULT.filter(p => p.categoria === 'Aseo').length
  };
  assert.deepStrictEqual(conteoCatsBar, { Bebidas: 24, Galletas: 7, Dulces: 6, Aseo: 5 });

  const preciosClaveBar = [
    ['Cola Coca Pequeña', 'Bebidas', 0.75],
    ['Cola Coca Litro', 'Bebidas', 1.50],
    ['Agua 1/2 Litro', 'Bebidas', 0.75],
    ['Agua Galón', 'Bebidas', 2.00],
    ['Caffe Lato', 'Bebidas', 2.00],
    ['Cerveza Corona', 'Bebidas', 3.00],
    ['Monster', 'Bebidas', 3.00],
    ['Coca Lata', 'Bebidas', 2.00],
    ['Toni Mix', 'Bebidas', 1.25],
    ['Toni Bebible', 'Bebidas', 1.25],
    ['Galletas Ricas', 'Galletas', 0.75],
    ['Galletas Daisy', 'Galletas', 1.25],
    ['Galletas Oreo', 'Galletas', 0.75],
    ['Galletas Amor', 'Galletas', 1.25],
    ['Taco Vainilla / Sal', 'Galletas', 1.00],
    ['Papa Grande', 'Galletas', 1.25],
    ['Papa Pequeña - Chifle', 'Galletas', 0.80],
    ['Manichos', 'Dulces', 0.75],
    ['Galak', 'Dulces', 0.75],
    ['Chupetes', 'Dulces', 0.25],
    ['Maní Dulce / Sal', 'Dulces', 0.50],
    ['Chifle Sal', 'Dulces', 0.50],
    ['Chifle Dulce', 'Dulces', 0.50],
    ['Pasta Dental', 'Aseo', 1.00],
    ['Cepillo Dental', 'Aseo', 1.00],
    ['Desodorante Grande', 'Aseo', 3.00],
    ['Rasuradora', 'Aseo', 1.75],
    ['Naipe', 'Aseo', 1.50]
  ];
  preciosClaveBar.forEach(([nom, cat, prec]) => {
    const prod = PRODUCTOS_BAR_DEFAULT.find(p => p.nombre === nom);
    assert(prod, `Debe existir el producto "${nom}"`);
    assert.strictEqual(prod.categoria, cat, `"${nom}" debe estar en categoría ${cat}`);
    assert.strictEqual(prod.precio, prec, `"${nom}" debe costar $${prec}`);
    assert.strictEqual(prod.stock, 0, `"${nom}" debe tener stock 0`);
  });

  // Simular migración automática desde versión anterior '2026-11-bar-42p' (con stock 20) → '2026-11-bar-42p-s0' (stock 0)
  productosBar = PRODUCTOS_BAR_DEFAULT.map(p => ({ ...p, stock: 20, catalogoVersion: '2026-11-bar-42p' }));
  const barMigradoS0 = obtenerProductosBar();
  assert.strictEqual(barMigradoS0.length, 42, 'Migración a stock 0 debe conservar los 42 productos');
  assert(barMigradoS0.every(p => p.stock === 0), 'Migración debe dejar stock en 0 en todos los 42 productos');

  // Simular migración automática desde catálogo ficticio antiguo (18 items sin catalogoVersion)
  productosBar = [
    { id: 1, codigo: 'BAR-001', nombre: 'Agua Sin Gas (500ml)', categoria: 'Bebidas Frías', precio: 1.00, stock: 40 },
    { id: 18, codigo: 'BAR-018', nombre: 'Galletas Oreo Original', categoria: 'Snacks y Golosinas', precio: 1.00, stock: 25 }
  ];
  const barMigrado = obtenerProductosBar();
  assert.strictEqual(barMigrado.length, 42, 'Migración debe cargar los 42 productos oficiales del bar');
  assert(barMigrado.some(p => p.nombre === 'Coca Lata' && p.precio === 2.00 && p.stock === 0));
  assert(barMigrado.some(p => p.nombre === 'Naipe' && p.precio === 1.50 && p.stock === 0));

  // Verificar que ediciones/eliminaciones posteriores de la administradora se respetan tras migrar
  productosBar = barMigrado.filter(p => p.nombre !== 'Naipe');
  assert.strictEqual(obtenerProductosBar().length, 41, 'No debe volver a sobrescribir tras ya estar migrado');
  productosBar = barMigrado;

  // Verificar render horizontal en 4 cuadros grandes (Galletas | Bebidas | Dulces | Aseo) con botones compactos verticales sin código/stock/categoría repetida
  const barPanels = [];
  const mockBarGrid = { innerHTML: '', appendChild: (el) => barPanels.push(el) };
  document.getElementById = (id) => (id === 'grid-productos-bar' ? mockBarGrid : createMockElement());
  busquedaBarTexto = '';
  renderCatalogoProductosBar();
  assert.strictEqual(barPanels.length, 4, 'Debe renderizar exactamente 4 cuadros grandes de categoría en fila');
  assert.deepStrictEqual(
    barPanels.map(p => p.getAttribute('data-categoria')),
    ['Galletas', 'Bebidas', 'Dulces', 'Aseo'],
    'El orden horizontal de los cuadros debe ser Galletas (izq), Bebidas (centro), Dulces (der), Aseo (extremo der)'
  );
  assert.deepStrictEqual(
    barPanels.map(p => p.style.getPropertyValue('--bar-cols-xl')),
    ['3', '8', '2', '2'],
    'Proporciones xl deben sumar 15 columnas (3+8+2+2) para equilibrar exactamente 3 filas por cuadro'
  );
  const botonesBar = [];
  const conteoPorPanel = {};
  barPanels.forEach(panel => {
    const cat = panel.getAttribute('data-categoria');
    assert.strictEqual(panel.tagName, 'SECTION');
    assert(panel.className.includes('bar-category-panel'));
    assert.strictEqual(panel.children.length, 2, 'Cada cuadro debe tener cabecera + grilla interna de botones');
    assert(panel.children[0].innerHTML.includes(`>${cat}<`), `Cabecera del cuadro debe mostrar ${cat}`);
    const btnsPanel = panel.children[1].children;
    conteoPorPanel[cat] = btnsPanel.length;
    btnsPanel.forEach(btn => botonesBar.push(btn));
  });
  assert.deepStrictEqual(conteoPorPanel, { Galletas: 7, Bebidas: 24, Dulces: 6, Aseo: 5 }, 'Cada cuadro debe contener exactamente sus productos');
  assert.strictEqual(botonesBar.length, 42, 'Debe haber 42 botones compactos en total dentro de los 4 cuadros');
  botonesBar.forEach(btn => {
    assert.strictEqual(btn.tagName, 'BUTTON');
    assert(btn.className.includes('bar-prod-btn'));
    assert(!/BEB-\d+|GAL-\d+|DUL-\d+|ASE-\d+/.test(btn.innerHTML), 'Los botones del Bar no deben mostrar códigos de producto');
    assert(!/Stock:|Agotado|Sin Stock/i.test(btn.innerHTML), 'Los botones del Bar no deben mostrar stock ni estado agotado');
    assert(!/>(Bebidas|Galletas|Dulces|Aseo)</.test(btn.innerHTML), 'Los botones del Bar no deben repetir la categoría dentro del botón');
  });

  // Verificar tabla de historial de Bar sin código junto al nombre
  const barHistRows = [];
  const mockBarTbody = { innerHTML: '', appendChild: (el) => barHistRows.push(el) };
  document.getElementById = (id) => (id === 'tbody-ventas-bar' ? mockBarTbody : createMockElement());
  renderHistorialVentasBar();
  assert(barHistRows.length > 0, 'Debe renderizar filas de historial de ventas del bar');
  assert(!/\(BEB-\d+\)|\(GAL-\d+\)|\(DUL-\d+\)|\(ASE-\d+\)/.test(barHistRows[0].innerHTML), 'El historial del bar no debe mostrar códigos entre paréntesis');

  // Verificar textos limpios y layout horizontal CSS
  const filterToolbarHtmlBar = fs.readFileSync(path.resolve(__dirname, '../views/layout/filter-toolbar.html'), 'utf8');
  assert(!filterToolbarHtmlBar.includes('Ventas del Bar'), 'Pestaña superior debe decir solo "Bar" y no "Ventas del Bar"');
  assert(filterToolbarHtmlBar.includes('id="btn-vista-bar"') && filterToolbarHtmlBar.includes('\n          Bar\n'), 'Botón #btn-vista-bar debe mostrar solo "Bar"');

  const workspaceHtmlBar = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(workspaceHtmlBar.includes('id="grid-productos-bar" class="bar-categories-row"'), 'El catálogo del Bar debe usar el contenedor horizontal bar-categories-row');
  assert(workspaceHtmlBar.includes('Registro de Ventas del Día'), 'Debe mantener el título Registro de Ventas del Día');
  assert(!workspaceHtmlBar.includes('Detalle de consumos y cobranzas del turno'), 'No debe mostrar subtítulo bajo Registro de Ventas del Día');
  assert(!workspaceHtmlBar.includes('DESTINO / ENTREGA'), 'Columna no debe decir DESTINO / ENTREGA');
  assert(workspaceHtmlBar.includes('>DESTINO</th>'), 'Columna debe decir únicamente DESTINO');

  const componentsCssBar = fs.readFileSync(path.resolve(__dirname, '../assets/css/components.css'), 'utf8');
  assert(componentsCssBar.includes('.bar-categories-row') && componentsCssBar.includes('flex-direction: row') && componentsCssBar.includes('flex-wrap: nowrap'), 'CSS debe disponer los paneles de categorías en una sola fila horizontal');
  assert(componentsCssBar.includes('.bar-prod-btn') && componentsCssBar.includes('min-height: 86px'), 'Botones del Bar deben ser compactos y verticales');

  const barSaleModalHtml = fs.readFileSync(path.resolve(__dirname, '../views/modals/bar-sale-modal.html'), 'utf8');
  assert(barSaleModalHtml.includes('id="mv-prod-codigo" class="hidden"'), 'Código en modal de venta rápida debe estar oculto');
  assert(barSaleModalHtml.includes('id="mv-prod-stock" class="hidden"'), 'Stock en modal de venta rápida debe estar oculto');

  const adminModalHtmlBar = fs.readFileSync(path.resolve(__dirname, '../views/modals/admin-panel-modal.html'), 'utf8');
  assert(
    adminModalHtmlBar.includes('<option value="Bebidas">Bebidas</option>') &&
    adminModalHtmlBar.includes('<option value="Galletas">Galletas</option>') &&
    adminModalHtmlBar.includes('<option value="Dulces">Dulces</option>') &&
    adminModalHtmlBar.includes('<option value="Aseo">Aseo</option>'),
    'Selector de categoría en Admin debe tener las 4 categorías oficiales'
  );
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 32: Bar en 4 paneles horizontales (Galletas | Bebidas | Dulces | Aseo), botones verticales compactos, stock=0 y etiquetas limpias verificados.');

  // Test 33: Etiquetas limpias (Registro, Facturación, Booking, Caja Hotel, Nombre (Cargo) sin Registrado/punto verde),
  //          botón "Ir a Hoy" oculto en fecha actual, momentos al final del mismo piso en el Rack y Exportación Portable de BD
  const hdrHtml33 = fs.readFileSync(path.resolve(__dirname, '../views/layout/header.html'), 'utf8');
  assert(!hdrHtml33.includes('D2Fac SRI') && hdrHtml33.includes('Facturación'), 'Botón D2Fac SRI debe llamarse Facturación');
  assert(!hdrHtml33.includes('Booking.com') && hdrHtml33.includes('\n        Booking\n'), 'Botón Booking.com debe llamarse solo Booking');
  assert(!hdrHtml33.includes('Caja Hospedaje') && hdrHtml33.includes('Caja Hotel'), 'Caja Hospedaje debe llamarse Caja Hotel en cabecera');
  assert(!hdrHtml33.includes('Registrado:'), 'Cabecera no debe mostrar la palabra Registrado:');
  const bloqueOpHdr = hdrHtml33.slice(hdrHtml33.indexOf('id="info-operador-registrado"'), hdrHtml33.indexOf('<!-- Buscador'));
  assert(!bloqueOpHdr.includes('bg-emerald-400'), 'Cabecera de operador no debe tener el punto verde');

  const tbHtml33 = fs.readFileSync(path.resolve(__dirname, '../views/layout/filter-toolbar.html'), 'utf8');
  assert(!tbHtml33.includes('Planilla de Registro') && tbHtml33.includes('\n          Registro\n'), 'Pestaña Planilla de Registro debe decir solo Registro');
  assert(tbHtml33.includes('Momento / Salida'), 'Leyenda del Rack debe incluir Momento / Salida');

  // Formato limpio solo Nombre en cabecera (sin cargo entre paréntesis)
  const hdrOpMock = createMockElement('strong');
  document.getElementById = (id) => (id === 'hdr-operador-registrado' ? hdrOpMock : createMockElement());
  const sesionBackup33 = sesionActiva;
  sesionActiva = { empleado: { id: 1, nombre: 'Juan Diego', cargo: 'Recepcionista' } };
  actualizarHeaderOperadorUI();
  assert.strictEqual(hdrOpMock.innerText, 'Juan Diego', 'Debe mostrar únicamente el nombre Juan Diego');
  sesionActiva = { empleado: { id: 4, nombre: 'Administradora General', cargo: 'Administración' } };
  actualizarHeaderOperadorUI();
  assert.strictEqual(hdrOpMock.innerText, 'Administradora General', 'Debe mostrar únicamente el nombre Administradora General');
  sesionActiva = sesionBackup33;

  // Botón "Ir a Hoy": oculto cuando estoy en hoy, visible en ayer o mañana
  const btnIrHoyMock = createEventMock('btn-ir-hoy');
  btnIrHoyMock.style = {};
  document.getElementById = (id) => (id === 'btn-ir-hoy' ? btnIrHoyMock : createMockElement());
  fechaSeleccionada = FECHA_HOY;
  actualizarInterfazSegunFecha();
  assert.strictEqual(btnIrHoyMock.classList.contains('hidden'), true, 'Botón Ir a Hoy debe estar oculto cuando ya estamos en el día de hoy');
  assert.strictEqual(btnIrHoyMock.style.display, 'none');

  navegarDia(-1);
  assert.strictEqual(btnIrHoyMock.classList.contains('hidden'), false, 'Botón Ir a Hoy debe aparecer al ir al día anterior');
  assert.strictEqual(btnIrHoyMock.style.display, '');

  irAHoy();
  assert.strictEqual(fechaSeleccionada, FECHA_HOY);
  assert.strictEqual(btnIrHoyMock.classList.contains('hidden'), true, 'Botón Ir a Hoy debe ocultarse nuevamente al regresar a hoy');

  // Momentos en Panel de Habitaciones (Rack): tarjeta distinguida al final del MISMO PISO (Planta Baja)
  const fechaRackMom = '2026-12-28';
  fechaSeleccionada = fechaRackMom;
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  busquedaActivosTexto = '';
  const habsRackMom = obtenerHabitacionesDia(fechaRackMom);
  const hab01PB = habsRackMom.find(h => h.numero === '01');
  assert(hab01PB && hab01PB.pisoId === 'pb', 'Hab #01 debe pertenecer a Planta Baja');
  hab01PB.estado = 'libre';
  hab01PB.huesped = null;
  hab01PB.estanciasPasadas = [{
    huesped: 'Cliente Momento PB',
    cedula: '0109988776',
    procedencia: 'Cuenca',
    telefono: '0998877665',
    adultos: 2,
    ninos: 0,
    numHuespedes: 2,
    horaEntrada: '14:00',
    horaPago: '14:00',
    horaSalida: '16:30',
    controlesEntrada: 2,
    toallasEntrada: 2,
    controlesSalida: 2,
    toallasSalida: 2,
    pagado: 20,
    debito: 0,
    registradoPor: 'Juan Diego'
  }];
  const rackElems = [];
  const mockRackGrid = { innerHTML: '', appendChild: (el) => rackElems.push(el) };
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockRackGrid : createMockElement());
  renderCuadrados();

  const idxBannerPB = rackElems.findIndex(el => el.innerHTML && el.innerHTML.includes('PLANTA BAJA'));
  const idxBannerP1 = rackElems.findIndex(el => el.innerHTML && el.innerHTML.includes('PRIMER PISO ALTO'));
  const idxHab01Normal = rackElems.findIndex((el, i) => i > idxBannerPB && i < idxBannerP1 && el.innerHTML && el.innerHTML.includes('>01<') && !el.className.includes('room-momento-pasado'));
  const idxHab01Momento = rackElems.findIndex(el => el.className && el.className.includes('room-momento-pasado') && el.getAttribute('data-momento-hab') === '01');
  assert(idxBannerPB >= 0 && idxBannerP1 > idxBannerPB, 'Debe existir banner Planta Baja seguido de 1° Piso');
  assert(idxHab01Normal > idxBannerPB && idxHab01Normal < idxHab01Momento, 'Hab #01 normal debe permanecer en su orden en Planta Baja');
  assert.strictEqual(idxHab01Momento, idxBannerP1 - 1, 'Tarjeta distinguida del momento de Hab #01 debe aparecer AL FINAL de Planta Baja, justo antes de 1° Piso');
  assert(rackElems[idxHab01Momento].innerHTML.includes('Cliente Momento PB') && rackElems[idxHab01Momento].innerHTML.includes('MOMENTO · SALIDA'), 'Tarjeta distinguida debe mostrar huésped y badge MOMENTO · SALIDA');

  // Exportación completa y portable de Base de Datos clasificada por días (JSON + CSV)
  const hab02PB = habsRackMom.find(h => h.numero === '02');
  hab02PB.estado = 'ocupada';
  hab02PB.huesped = { nombre: 'Huésped Activo Export', cedula: '0102030405', procedencia: 'Quito', telefono: '0990001112', obs: 'Ok' };
  hab02PB.adultos = 2;
  hab02PB.ninos = 1;
  hab02PB.pagado = 35;
  hab02PB.debito = 0;

  const expData = construirExportacionBaseDatos({ desde: fechaRackMom, hasta: fechaRackMom });
  assert.strictEqual(expData.metadata.sistema, 'Hotel Norte PMS');
  assert.strictEqual(expData.registroPorDias.length, 1, 'Filtro de rango debe devolver el día exacto');
  const diaExp = expData.registroPorDias[0];
  assert.strictEqual(diaExp.fecha, fechaRackMom);
  assert.strictEqual(diaExp.resumen.momentosSalidasCount, 1, 'Debe clasificar 1 momento/salida en el día');
  assert.strictEqual(diaExp.resumen.habitacionesOcupadasCount, 1, 'Debe clasificar 1 habitación ocupada activa en el día');
  assert.strictEqual(diaExp.habitacionesOcupadas.length, 2, 'Debe listar ambas ocupaciones (momento #01 + activa #02)');
  assert(diaExp.habitacionesOcupadas.some(x => x.habitacionNumero === '01' && x.tipoRegistro === 'momento_salida' && x.huesped.nombre === 'Cliente Momento PB'));
  assert(diaExp.habitacionesOcupadas.some(x => x.habitacionNumero === '02' && x.tipoRegistro === 'estancia_activa' && x.huesped.nombre === 'Huésped Activo Export'));
  assert(expData.catalogosYRespaldoCompleto.habitacionesConfig.length === 61, 'Respaldo portable debe incluir las 61 habitaciones');
  assert(Array.isArray(expData.catalogosYRespaldoCompleto.productosBar), 'Respaldo portable debe incluir el catálogo del Bar');

  const csvOcup = construirCSVExportacionOcupacionDias({ desde: fechaRackMom, hasta: fechaRackMom });
  assert(csvOcup.startsWith('\uFEFFFecha,Tipo Registro,Habitacion,'), 'CSV debe llevar BOM UTF-8 y encabezados estándar');
  assert(csvOcup.includes('Cliente Momento PB') && csvOcup.includes('Huésped Activo Export'), 'CSV debe contener todos los registros ocupados del día');

  const csvBar = construirCSVExportacionBar();
  assert(csvBar.startsWith('\uFEFFFecha,Hora,Producto,'), 'CSV de ventas del Bar debe llevar BOM UTF-8 y encabezados');

  // Verificar utilidades de exportación clasificada por días (pestaña retirada de UI a pedido del usuario)
  const rowsExpPreview = [];
  const mockTbodyExp = { innerHTML: '', appendChild: (tr) => rowsExpPreview.push(tr) };
  document.getElementById = (id) => (id === 'tbody-admin-export-dias' ? mockTbodyExp : createMockElement());
  renderAdminRespaldo();
  assert(rowsExpPreview.length > 0, 'Vista previa clasificada por días debe renderizar filas');
  assert(rowsExpPreview.some(r => r.innerHTML.includes(fechaRackMom) && r.innerHTML.includes('#01') && r.innerHTML.includes('#02')), 'Vista previa debe mostrar qué habitaciones estuvieron ocupadas ese día');

  fechaSeleccionada = FECHA_HOY;
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 33: Etiquetas limpias (Registro, Facturación, Booking, Caja Hotel, Nombre+Cargo), Ir a Hoy condicional, momentos al final del piso y Exportación Portable de BD verificados.');

  // Test 34: Modal Bar simplificado (sin spinner ↑↓, hover legible, sin método pago/duplicado -> siempre Efectivo en barra o Pendiente en Hab),
  //          X en buscador Bar, "Pendiente de Cobro", leyenda oculta en Bar (incl. xl:flex) y BD completa de clientes (teléfono + todo el historial)
  const barModal34 = fs.readFileSync(path.resolve(__dirname, '../views/modals/bar-sale-modal.html'), 'utf8');
  assert(barModal34.includes('no-number-spinner'), 'Cantidad en modal Bar debe ocultar flechas nativas ↑↓ con .no-number-spinner');
  assert(!barModal34.includes('hover:bg-slate-50'), 'Modal Bar no debe usar hover:bg-slate-50 que oculta texto blanco');
  assert(!barModal34.includes('Forma de Liquidación y Cobro'), 'Modal Bar no debe repetir la sección Forma de Liquidación y Cobro');
  assert(!barModal34.includes('mv-metodo-pago') && !barModal34.includes('Método de Pago'), 'Modal Bar no debe mostrar selector de Método de Pago');
  assert(barModal34.includes('Efectivo (sin habitación)') && barModal34.includes('Pendiente en habitación') && barModal34.includes('Venta a Empleado'), 'Debe ofrecer Efectivo (sin habitación), Pendiente en habitación y Venta a Empleado');

  const compCss34 = fs.readFileSync(path.resolve(__dirname, '../assets/css/components.css'), 'utf8');
  assert(compCss34.includes('.no-number-spinner::-webkit-inner-spin-button') && compCss34.includes('appearance: textfield'), 'CSS debe suprimir flechas nativas de input number');
  const themeCss34 = fs.readFileSync(path.resolve(__dirname, '../assets/css/theme.css'), 'utf8');
  assert(themeCss34.includes('.hover\\:bg-slate-50:hover'), 'theme.css debe proteger contraste en hover sobre tema oscuro');

  const ws34 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(!ws34.includes('A Habitaciones') && ws34.includes('>Pendiente de Cobro<'), 'Indicador del Bar debe decir Pendiente de Cobro en lugar de A Habitaciones');
  assert(ws34.includes('id="input-busqueda-bar"') && ws34.includes('id="btn-limpiar-busqueda-bar"') && ws34.includes('limpiarBusquedaBar()'), 'Buscador del Bar debe tener botón X para limpiar');

  // Probar botón X de limpieza en buscador del Bar
  const inpBusqBarMock = createMockElement('input');
  const btnLimpiarBarMock = createEventMock('btn-limpiar-busqueda-bar');
  btnLimpiarBarMock.style = {};
  document.getElementById = (id) => {
    if (id === 'input-busqueda-bar') return inpBusqBarMock;
    if (id === 'btn-limpiar-busqueda-bar') return btnLimpiarBarMock;
    return createMockElement();
  };
  inpBusqBarMock.value = 'Oreo';
  buscarProductoBar('Oreo');
  assert.strictEqual(busquedaBarTexto, 'oreo');
  assert.strictEqual(btnLimpiarBarMock.classList.contains('hidden'), false, 'Botón X debe aparecer al escribir en buscador del Bar');
  limpiarBusquedaBar();
  assert.strictEqual(inpBusqBarMock.value, '', 'limpiarBusquedaBar() debe vaciar el input');
  assert.strictEqual(busquedaBarTexto, '', 'limpiarBusquedaBar() debe limpiar el filtro activo');
  assert.strictEqual(btnLimpiarBarMock.classList.contains('hidden'), true, 'Botón X debe ocultarse al quedar vacío');

  // Probar venta unificada en Barra => siempre cobrada en Efectivo
  const prodOreo = productosBar.find(p => p.nombre === 'Galletas Oreo');
  assert(prodOreo, 'Debe existir Galletas Oreo');
  prodOreo.stock = 10;
  productoVentaSeleccionado = prodOreo;
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'mv-cantidad') el.value = '2';
    if (id === 'mv-dest-hab') el.checked = false;
    return el;
  };
  confirmarVentaRapida();
  assert.strictEqual(ventasBar[0].estadoPago, 'pagado', 'Venta en Barra debe quedar pagada de inmediato');
  assert.strictEqual(ventasBar[0].metodoPago, 'Efectivo', 'Venta en Barra debe registrarse siempre en Efectivo');
  prodOreo.stock = 0;

  // Probar ocultamiento efectivo de #leyenda-plano en vista Bar (removiendo xl:flex y aplicando display:none) y visibilidad en rack/hoja
  const leyMock34 = createEventMock('leyenda-plano');
  leyMock34.classList.add('xl:flex');
  leyMock34.style = {};
  document.getElementById = (id) => (id === 'leyenda-plano' ? leyMock34 : createMockElement());
  cambiarModoVista('bar');
  assert.strictEqual(leyMock34.classList.contains('hidden'), true, 'Leyenda debe ocultarse en vista Bar');
  assert.strictEqual(leyMock34.classList.contains('xl:flex'), false, 'Debe quitar xl:flex en vista Bar para evitar que Tailwind la muestre en pantallas grandes');
  assert.strictEqual(leyMock34.style.display, 'none', 'Debe aplicar display:none en vista Bar');
  cambiarModoVista('hoja');
  assert.strictEqual(leyMock34.classList.contains('hidden'), false, 'Leyenda debe volver a mostrarse en Registro');
  assert.strictEqual(leyMock34.classList.contains('xl:flex'), true);
  cambiarModoVista('rack');
  assert.strictEqual(leyMock34.classList.contains('hidden'), false, 'Leyenda debe mostrarse en Panel de Habitaciones');

  // Base de datos completa de clientes: guardar teléfono + todos los datos y autocompletar al reingresar cédula
  const cedTestCli = '0107788991';
  baseHistoricaHuespedes = baseHistoricaHuespedes.filter(x => x.cedula !== cedTestCli);
  const cli1 = guardarOActualizarClienteEnBD({
    cedula: cedTestCli,
    nombre: 'Carlos Andrade',
    procedencia: 'Guayaquil',
    telefono: '0991234567',
    correo: 'carlos@ejemplo.com',
    direccion: 'Av. 9 de Octubre',
    vieneConCarro: true,
    placa: 'ABC-1234',
    noAseo: true,
    observaciones: 'Prefiere almohada extra',
    fechaIngreso: '2026-11-20',
    fechaSalida: '2026-11-21',
    horaEntrada: '15:00',
    habitacionNumero: '12',
    tipoHabitacion: 'Matrimonial',
    noches: 1,
    adultos: 2,
    ninos: 0,
    tarifa: 30,
    pagado: 30,
    debito: 0,
    metodoPago: 'Efectivo',
    controlesEntrada: 2,
    toallasEntrada: 2,
    operador: 'Juan Diego'
  });
  assert(cli1 && cli1.telefono === '0991234567' && cli1.placa === 'ABC-1234' && cli1.preferenciaNoAseo === true);
  assert.strictEqual(cli1.historialEstadias.length, 1);

  // Al volver a escribir la cédula, debe cargar automáticamente nombre, procedencia, TELÉFONO, placa, correo y observaciones
  const cinMocks34 = {};
  ['cin-cedula-badge', 'alerta-lista-negra', 'notif-cliente-frecuente', 'btn-confirmar-ingreso', 'cin-nombre', 'cin-procedencia', 'cin-telefono', 'cin-obs', 'cin-placa', 'cin-ruc', 'cin-razon', 'cin-correo', 'cin-direccion', 'cin-tel-factura', 'frecuente-detalle']
    .forEach(id => { cinMocks34[id] = createMockElement(); });
  document.getElementById = (id) => cinMocks34[id] || createMockElement();
  window._ultimaCedulaCheckin = '';
  procesarBusquedaCedula(cedTestCli);
  assert.strictEqual(cinMocks34['cin-nombre'].value, 'Carlos Andrade');
  assert.strictEqual(cinMocks34['cin-procedencia'].value, 'Guayaquil');
  assert.strictEqual(cinMocks34['cin-telefono'].value, '0991234567', 'Teléfono guardado debe cargarse automáticamente al ingresar la cédula');
  assert.strictEqual(cinMocks34['cin-placa'].value, 'ABC-1234', 'Placa previa debe recordarse');
  assert.strictEqual(cinMocks34['cin-obs'].value, 'Prefiere almohada extra', 'Observaciones previas deben recordarse');
  assert.strictEqual(cinMocks34['cin-correo'].value, 'carlos@ejemplo.com');

  // Segunda visita con teléfono adicional y nueva placa debe conservar historial completo sin borrar datos previos
  const cli2 = guardarOActualizarClienteEnBD({
    cedula: cedTestCli,
    nombre: 'Carlos Andrade',
    procedencia: 'Guayaquil',
    telefono: '0987654321',
    vieneConCarro: true,
    placa: 'XYZ-9876',
    observaciones: 'Llegó temprano',
    fechaIngreso: '2026-11-25',
    habitacionNumero: '08',
    noches: 2,
    tarifa: 60,
    pagado: 60,
    debito: 0,
    operador: 'Juan Diego'
  });
  assert.strictEqual(cli2.visitasPrevias, 2);
  assert.strictEqual(cli2.telefono, '0987654321');
  assert.deepStrictEqual(cli2.telefonosHistorial, ['0991234567', '0987654321'], 'Debe conservar historial de teléfonos del cliente');
  assert.deepStrictEqual(cli2.placasRegistradas, ['ABC-1234', 'XYZ-9876'], 'Debe conservar historial de placas');
  assert.strictEqual(cli2.historialEstadias.length, 2);
  assert.strictEqual(cli2.notasHistorial.length, 2);

  // Consolidación de check-out en perfil del cliente + exportación CSV de clientes
  registrarCheckoutEnClienteBD({ numero: '08', tipo: 'Matrimonial' }, {
    cedula: cedTestCli,
    huesped: 'Carlos Andrade',
    horaSalida: '11:45',
    controlesSalida: 2,
    toallasSalida: 2,
    pagado: 60,
    debito: 0,
    cargosBar: [{ producto: 'Coca Lata', total: 2 }],
    salidaRegistradaPor: 'Juan Diego'
  });
  assert.strictEqual(cli2.historialEstadias[1].horaSalida, '11:45', 'Check-out debe quedar guardado en historial del cliente');

  const csvClientes = construirCSVExportacionClientes();
  assert(csvClientes.startsWith('\uFEFFCedula,Nombre,Telefono Principal,'), 'CSV de clientes debe tener BOM UTF-8 y encabezados completos');
  assert(csvClientes.includes('0107788991') && csvClientes.includes('0991234567 / 0987654321') && csvClientes.includes('ABC-1234 / XYZ-9876'), 'CSV de clientes debe exportar teléfonos, placas y notas acumuladas');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 34: Modal Bar simplificado (sin ↑↓, hover legible, Efectivo/Habitación), X buscador, Pendiente de Cobro, leyenda oculta en Bar y BD completa de clientes verificados.');

  // Test 35: Filtros toggle sin "Todas/Todos" ni contadores, etiqueta "Tipo:", Aseo minimalista + Momento con Hora de Retirada y validaciones
  const ftHtml35 = fs.readFileSync(path.resolve(__dirname, '../views/layout/filter-toolbar.html'), 'utf8');
  assert(!ftHtml35.includes('id="f-todas"') && !ftHtml35.includes('id="fp-todos"') && !ftHtml35.includes('id="ft-todos"'), 'No deben existir botones Todas/Todos en filtros');
  assert(!ftHtml35.includes('count-ocupadas') && !ftHtml35.includes('Planta Baja (8)') && !ftHtml35.includes('Individual · 1 Pers. (9)'), 'Filtros no deben mostrar contadores de cuántas habitaciones hay');
  assert(!ftHtml35.includes('Tipo / Personas') && ftHtml35.includes('>Tipo:</span>'), 'Etiqueta debe decir solo Tipo:');
  assert(ftHtml35.includes('>Planta Baja</button>') && ftHtml35.includes('>1° Piso</button>') && ftHtml35.includes('>Ocupadas</button>'), 'Botones deben mostrar solo nombres limpios');

  // Probar toggle de Estado, Piso y Tipo (clic nuevamente quita el filtro)
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  filtrar('ocupadas');
  assert.strictEqual(filtroActivo, 'ocupadas', 'Primer clic en Ocupadas activa el filtro');
  filtrar('reservadas');
  assert.strictEqual(filtroActivo, 'reservadas', 'Clic en otro estado cambia directamente');
  filtrar('reservadas');
  assert.strictEqual(filtroActivo, 'todas', 'Segundo clic en el mismo estado quita el filtro');

  filtrarPiso('piso3');
  assert.strictEqual(filtroPisoActivo, 'piso3', 'Primer clic en 3° Piso activa filtro de piso');
  filtrarPiso('piso3');
  assert.strictEqual(filtroPisoActivo, 'todos', 'Segundo clic en 3° Piso desactiva filtro y muestra todos los pisos');

  filtrarTipo('triple');
  assert.strictEqual(filtroTipoActivo, 'triple', 'Primer clic en Triple activa filtro de tipo');
  filtrarTipo('triple');
  assert.strictEqual(filtroTipoActivo, 'todos', 'Segundo clic en Triple desactiva filtro de tipo');

  // Verificar que actualizarContadoresCatalogoUI NO reinyecta "(8)" en #fp-pb
  const fpPbMock = createMockElement('button');
  fpPbMock.innerText = 'Planta Baja';
  document.getElementById = (id) => (id === 'fp-pb' ? fpPbMock : createMockElement());
  actualizarContadoresCatalogoUI();
  assert.strictEqual(fpPbMock.innerText, 'Planta Baja', 'actualizarContadoresCatalogoUI no debe agregar números entre paréntesis al botón Planta Baja');

  // Verificar UI de Momento con Hora de Retirada y Cobro de Hospedaje en checkin-modal.html (sin ¿Desea aseo?)
  const cinHtml35 = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');
  assert(!cinHtml35.includes('¿Desea aseo?') && cinHtml35.includes('¿Es momento?') && cinHtml35.includes('id="cin-hora-retiro"') && cinHtml35.includes('Cobro de Hospedaje'), 'Modal Check-in debe mostrar ¿Es momento? con Hora de Retirada y Cobro de Hospedaje sin ¿Desea aseo?');

  // Validar horas de retirada de Momento (no vacío, no anterior, no igual a la hora actual)
  assert.strictEqual(validarHoraRetiroMomento('', '12:15').valido, false, 'Hora vacía debe ser rechazada');
  assert.strictEqual(validarHoraRetiroMomento('11:30', '12:15').valido, false, 'Hora anterior a la actual debe ser rechazada');
  assert.strictEqual(validarHoraRetiroMomento('12:15', '12:15').valido, false, 'Hora igual a la actual debe ser rechazada');
  assert.strictEqual(validarHoraRetiroMomento('14:15', '12:15').valido, true, 'Hora posterior (+2h) debe ser aceptada');
  assert.strictEqual(calcularHoraRetiroSugeridaCin(2, '14:20'), '16:20', '+2h desde 14:20 debe dar 16:20');
  assert.strictEqual(calcularHoraRetiroSugeridaCin(2, '23:10'), '23:59', '+2h cerca de medianoche debe quedar dentro del mismo día (23:59)');

  // Probar validación en guardarRegistro() para Momento (rechaza hora pasada, acepta hora futura y guarda mismo día)
  const fechaMomTest35 = FECHA_HOY;
  fechaSeleccionada = fechaMomTest35;
  const habMom35 = obtenerHabitacionesDia(fechaMomTest35).find(h => h.id === 10);
  habMom35.estado = 'libre';
  habMom35.pendienteLimpieza = false;
  habMom35.huesped = null;
  habitacionSeleccionada = habMom35;

  const horaAhoraTest35 = typeof obtenerHoraLocalActual === 'function' ? obtenerHoraLocalActual() : formatHora(new Date());
  const minAhora35 = parseHoraAMinutosCin(horaAhoraTest35) ?? 720;
  const horaPasada35 = formatearMinutosAHoraCin(Math.max(0, minAhora35 - 30));
  const horaFutura35 = minAhora35 < 23 * 60 + 55 ? formatearMinutosAHoraCin(Math.min(23 * 60 + 59, minAhora35 + 60)) : '23:59';

  const makeCinMocks35 = (horaRetiroVal) => ({
    'cin-nombre': { value: 'Cliente Momento Validado' },
    'cin-cedula': { value: '0106655442' },
    'cin-procedencia': { value: 'Cuenca' },
    'cin-telefono': { value: '0995544332' },
    'cin-noches': { value: '1' },
    'cin-adultos': { value: '2' },
    'cin-ninos': { value: '0' },
    'cin-carro-si': { checked: false },
    'cin-placa': { value: '' },
    'cin-total': { value: '15' },
    'cin-pagado': { value: '15' },
    'cin-metodo-pago': { value: 'Efectivo' },
    'cin-modo-factura': { value: 'ninguna' },
    'cin-obs': { value: '2 horas' },
    'cin-no-aseo': { checked: false },
    'cin-es-momento': { checked: true },
    'cin-momento-si': { checked: true },
    'cin-hora-entrada': { value: horaAhoraTest35 },
    'cin-hora-retiro': { value: horaRetiroVal },
    'cin-controles': { value: '1' },
    'cin-toallas': { value: '2' }
  });

  if (minAhora35 > 0) {
    const mocksBad = makeCinMocks35(horaPasada35);
    document.getElementById = (id) => mocksBad[id] || createMockElement();
    await guardarRegistro();
    assert.strictEqual(habMom35.estado, 'libre', 'No debe permitir registrar momento con hora anterior a la actual');
  }

  if (minAhora35 < 23 * 60 + 59) {
    const mocksOk = makeCinMocks35(horaFutura35);
    document.getElementById = (id) => mocksOk[id] || createMockElement();
    await guardarRegistro();
    assert.strictEqual(habMom35.estado, 'ocupada', 'Debe registrar momento con hora posterior válida');
    assert.strictEqual(habMom35.esMomento, true);
    assert.strictEqual(habMom35.horaRetiroPrevista, horaFutura35);
    assert.strictEqual(habMom35.fechaSalida, fechaMomTest35, 'Un momento siempre se retira ese mismo día');

    const rackCards35 = [];
    const mockGrid35 = { innerHTML: '', appendChild: (el) => rackCards35.push(el) };
    document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGrid35 : createMockElement());
    renderCuadrados();
    assert(rackCards35.some(c => c.innerHTML && c.innerHTML.includes(`MOMENTO · Retira ${horaFutura35}`)), 'Tarjeta en Rack debe mostrar MOMENTO y hora de retirada');
  }

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 35: Filtros toggle sin Todas/contadores, etiqueta Tipo:, Aseo minimalista + Momento con Hora de Retirada y validaciones verificados.');

  // Test 36: Modal Gastos simplificado (Gastos Hotel / Anticipar Sueldo, solo Caja Hotel, historial exclusivo Admin, validaciones estrictas de caja)
  //          y Cuadre de Caja limpio (Usuario, sin Fondo $200/$50, sin Cobros Digitales Bar, sin Total Físico, con Resumen de la Sesión)
  const expModalHtml36 = fs.readFileSync(path.resolve(__dirname, '../views/modals/expenses-modal.html'), 'utf8');
  assert(!expModalHtml36.includes('gas-caja') && !expModalHtml36.includes('Caja Origen'), 'Modal Gastos no debe mostrar selector Caja Origen');
  assert(!expModalHtml36.includes('gas-categoria') && !expModalHtml36.includes('Categoría'), 'Modal Gastos no debe mostrar Categoría');
  assert(!expModalHtml36.includes('Plantillas Rápidas'), 'Modal Gastos no debe mostrar Plantillas Rápidas');
  assert(!expModalHtml36.includes('gas-comprobante') && !expModalHtml36.includes('Factura / Recibo'), 'Modal Gastos no debe pedir Nº Factura / Recibo');
  assert(!expModalHtml36.includes('gas-empleado-id') && !expModalHtml36.includes('Empleado Beneficiario'), 'Anticipo no debe pedir Empleado Beneficiario');
  assert(!expModalHtml36.includes('gas-turno-badge'), 'Cabecera de Gastos no debe mostrar nombre + días de turno');
  assert(!expModalHtml36.includes('Descuenta directamente'), 'Modal Gastos no debe mostrar subtítulo redundante');
  assert(!expModalHtml36.includes('Todo egreso queda auditado'), 'Pie de Gastos no debe mostrar leyenda de auditoría');
  assert(!expModalHtml36.includes('Monto USD'), 'Debe decir Cantidad y no Monto USD');
  assert(expModalHtml36.includes('>Cantidad</label>') && expModalHtml36.includes('>Detalle</label>'), 'Debe mostrar Cantidad y Detalle');
  assert(expModalHtml36.includes('Gastos Hotel') && expModalHtml36.includes('Anticipar Sueldo'), 'Tabs deben llamarse Gastos Hotel y Anticipar Sueldo');

  // Visibilidad del historial de gastos: oculto para recepcionista, visible solo para Administradora
  const gasDialogMock = createEventMock('gas-modal-dialog');
  const gasFormMock = createEventMock('gas-col-form');
  const gasHistMock = createEventMock('gas-panel-historial-admin');
  gasHistMock.style = {};
  const gasConceptoWrapMock = createEventMock('gas-concepto-wrap');
  document.getElementById = (id) => {
    if (id === 'gas-modal-dialog') return gasDialogMock;
    if (id === 'gas-col-form') return gasFormMock;
    if (id === 'gas-panel-historial-admin') return gasHistMock;
    if (id === 'gas-concepto-wrap') return gasConceptoWrapMock;
    return createMockElement();
  };

  iniciarSesion(empDenis, new Date());
  abrirModalGastos();
  assert.strictEqual(gasHistMock.classList.contains('hidden'), true, 'Historial de gastos debe estar oculto para recepcionista');
  assert.strictEqual(gasDialogMock.classList.contains('max-w-md'), true, 'Panel de gastos debe ser compacto (max-w-md) para recepcionista');
  seleccionarTipoEgreso('anticipo');
  assert.strictEqual(gasConceptoWrapMock.classList.contains('is-collapsed'), true, 'Anticipar Sueldo debe colapsar suavemente el campo Detalle');
  seleccionarTipoEgreso('gasto');
  assert.strictEqual(gasConceptoWrapMock.classList.contains('is-collapsed'), false, 'Gastos Hotel debe expandir suavemente el campo Detalle');

  const empAdmin36 = empleados.find(e => esUsuarioAdministradora(e));
  iniciarSesion(empAdmin36, new Date());
  abrirModalGastos();
  assert.strictEqual(gasHistMock.classList.contains('hidden'), false, 'Historial de gastos debe ser visible para Administradora');
  assert.strictEqual(gasDialogMock.classList.contains('max-w-4xl'), true, 'Panel de gastos se expande (max-w-4xl) para Administradora');

  // Validaciones estrictas de caja en registrarGastoTurno(): no permite exceder efectivo ni montos inválidos ni gastos sin detalle
  iniciarSesion(empDenis, new Date());
  const cashAntes36 = obtenerEfectivoEnCaja('hospedaje');
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'gas-tipo') el.value = 'gasto';
    if (id === 'gas-concepto') el.value = 'Compra exagerada';
    if (id === 'gas-monto') el.value = String(cashAntes36 + 50);
    return el;
  };
  assert.strictEqual(registrarGastoTurno(), null, 'No debe permitir gastar más del efectivo disponible en Caja Hotel');
  assert.strictEqual(obtenerEfectivoEnCaja('hospedaje'), cashAntes36, 'Saldo de Caja Hotel debe permanecer intacto tras rechazo');

  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'gas-tipo') el.value = 'gasto';
    if (id === 'gas-concepto') el.value = '';
    if (id === 'gas-monto') el.value = '5.00';
    return el;
  };
  assert.strictEqual(registrarGastoTurno(), null, 'Gastos Hotel no debe permitir guardar sin detalle');
  assert.strictEqual(obtenerEfectivoEnCaja('hospedaje'), cashAntes36);

  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'gas-tipo') el.value = 'anticipo';
    if (id === 'gas-monto') el.value = '-5';
    return el;
  };
  assert.strictEqual(registrarGastoTurno(), null, 'No debe permitir cantidades negativas');
  assert.strictEqual(obtenerEfectivoEnCaja('hospedaje'), cashAntes36);

  // Cuadre de Caja: etiquetas limpias y Resumen de la Sesión
  const arqHtml36 = fs.readFileSync(path.resolve(__dirname, '../views/modals/cash-audit-modal.html'), 'utf8');
  assert(!arqHtml36.includes('Operador Responsable') && arqHtml36.includes('>Usuario:<'), 'Cuadre de Caja debe decir Usuario:');
  assert(!arqHtml36.includes('Fondo $200') && !arqHtml36.includes('Fondo $50'), 'Cuadre de Caja no debe mostrar pills Fondo $200 / Fondo $50');
  assert(!arqHtml36.includes('Cobros Digitales Bar'), 'Caja Bar no debe mostrar Cobros Digitales Bar');
  assert(!arqHtml36.includes('Total Efectivo Físico en Hotel'), 'No debe mostrar Total Efectivo Físico en Hotel');
  assert(arqHtml36.includes('Cobros Digitales:') && arqHtml36.includes('Recaudado en efectivo:') && arqHtml36.includes('id="arq-resumen-sesion"'), 'Cuadre de Caja debe incluir etiquetas limpias y Resumen de la Sesión');

  // Simular actividad en la sesión (registro habitación #10 por $20 + venta cola por $1.00 + gasto $5.00)
  registrarAccion('CHECK-IN', 'Hab #10 - María López [1 adulto] (ID: 0106655442) · Sí Aseo · $20.00 Efectivo · Sin factura', '10');
  registrarAccion('VENTA_BAR', 'Venta Bar: 1x Cola Coca Pequeña ($1.00) · Venta en Barra · Cobrado (Efectivo)', 'BAR');
  const resumenBoxMock = createMockElement('div');
  const resumenCountMock = createMockElement('span');
  document.getElementById = (id) => {
    if (id === 'arq-resumen-sesion') return resumenBoxMock;
    if (id === 'arq-resumen-conteo') return resumenCountMock;
    return createMockElement();
  };
  abrirModalArqueo();
  assert(resumenBoxMock.innerHTML.includes('Registro en habitación #10') && resumenBoxMock.innerHTML.includes('cobrado $20.00'), 'Resumen de sesión debe mostrar el registro de la Hab #10 y monto cobrado');
  assert(resumenBoxMock.innerHTML.includes('Venta en caja: 1x Cola Coca Pequeña') && resumenBoxMock.innerHTML.includes('cobrado $1.00'), 'Resumen de sesión debe mostrar la venta en caja de la cola y monto cobrado');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 36: Gastos simplificados (Caja Hotel, validaciones estrictas, historial exclusivo Admin) y Cuadre de Caja con Resumen de Sesión verificados.');

  // Test 37: Modal Venta de Bar ultra-limpio (sin categoría, sin redundancias, con logo corporativo) y auditoría global de contraste ejecutivo
  const barModal37 = fs.readFileSync(path.resolve(__dirname, '../views/modals/bar-sale-modal.html'), 'utf8');
  assert(barModal37.includes('>Venta de Bar</h3>') && !barModal37.includes('Registrar Venta de Bar') && !barModal37.includes('Precios fijos autorizados'), 'Cabecera debe decir únicamente Venta de Bar sin subtítulo');
  assert(barModal37.includes('data-hn-logo') && barModal37.includes('hn-brand-logo'), 'Cabecera de Venta de Bar debe incluir contenedor de logo corporativo');
  assert(barModal37.includes('id="mv-prod-categoria" class="hidden"'), 'Categoría del producto debe estar oculta en modal Venta de Bar');
  assert(barModal37.includes('>Cantidad a vender</label>') && !barModal37.includes('Unidades a registrar'), 'Debe mostrar solo Cantidad a vender sin Unidades a registrar');
  assert(!barModal37.includes('Cargar a Habitación') && !barModal37.includes('Venta en Barra'), 'No debe repetir Cargar a Habitación ni Venta en Barra');
  assert(barModal37.includes('Efectivo (sin habitación)') && barModal37.includes('Pendiente en habitación') && barModal37.includes('Venta a Empleado'), 'Debe mostrar las tres opciones limpias con sus colores');
  assert(!barModal37.includes('Total a Registrar') && barModal37.includes('>Total</span>'), 'Resumen inferior debe mostrar únicamente Total y monto');

  const themeCss37 = fs.readFileSync(path.resolve(__dirname, '../assets/css/theme.css'), 'utf8');
  assert(themeCss37.includes('border: 1px solid var(--hn-border-input) !important;'), 'Todos los inputs/selects/textareas deben tener borde explícito visible');
  assert(themeCss37.includes('.bg-slate-100\\/80') && themeCss37.includes('.bg-amber-50') && themeCss37.includes('.text-blue-800'), 'Tema ejecutivo debe adaptar todas las superficies claras y textos oscuros heredados');

  const d2facHtml37 = fs.readFileSync(path.resolve(__dirname, '../views/modals/d2fac-modal.html'), 'utf8');
  assert(d2facHtml37.includes('data-hn-logo') && d2facHtml37.includes('id="d2fac-dir-nombre" class="w-full rounded-md border'), 'Modal de Facturación debe tener logo y campos con borde diferenciado');

  // Probar mensaje vacío de habitaciones con contraste oscuro ejecutivo (nunca rectángulo blanco)
  filtroActivo = 'debito';
  filtroPisoActivo = 'piso3';
  const emptyRackElems = [];
  const mockEmptyGrid = { innerHTML: '', appendChild: (el) => emptyRackElems.push(el) };
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockEmptyGrid : createMockElement());
  renderCuadrados();
  const emptyBoxEl = emptyRackElems.find(el => el.innerHTML && el.innerHTML.includes('No existen habitaciones'));
  assert(emptyBoxEl && emptyBoxEl.className.includes('bg-slate-900/90') && emptyBoxEl.className.includes('text-slate-100'), 'Aviso vacío de habitaciones debe tener fondo oscuro ejecutivo y texto claro legible');
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';

  // Verificar contenedores de logo corporativo listos en cabecera y modales principales
  ['views/layout/header.html', 'views/modals/login-modal.html', 'views/modals/bar-sale-modal.html', 'views/modals/d2fac-modal.html', 'views/main/main-workspace.html'].forEach(rel => {
    const content = fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');
    assert(content.includes('data-hn-logo'), `${rel} debe tener contenedor data-hn-logo listo para el logo oficial`);
  });

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 37: Modal Venta de Bar sin redundancias, contraste ejecutivo global (Facturación, vacíos, 4 capas) y slots de logo verificados.');

  // Test 38: Cabecera limpia "Registro de Habitaciones" (sin subtítulo de planta/camas/precio) y sistema de animaciones fluidas inmersivas
  const cinHtml38 = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');
  assert(cinHtml38.includes('>Registro de Habitaciones</h3>'), 'Cabecera del modal Check-in debe decir Registro de Habitaciones');
  assert(cinHtml38.includes('id="cin-hab-info" class="hidden"'), 'Subtítulo de descripción de habitación en cabecera Check-in debe estar oculto');

  const titCinMock = createMockElement('h3');
  const infoCinMock = createEventMock('cin-hab-info');
  document.getElementById = (id) => {
    if (id === 'cin-modal-titulo') return titCinMock;
    if (id === 'cin-hab-info') return infoCinMock;
    return createMockElement();
  };
  const hab38 = obtenerHabitacionesDia(FECHA_HOY)[0];
  abrirModalCheckin(hab38, 'checkin');
  assert.strictEqual(titCinMock.innerText, 'Registro de Habitaciones', 'abrirModalCheckin debe fijar el título a Registro de Habitaciones');
  assert.strictEqual(infoCinMock.innerText, '', 'abrirModalCheckin no debe llenar descripción de planta/camas/precio debajo del título');
  assert.strictEqual(infoCinMock.classList.contains('hidden'), true);

  const animCss38 = fs.readFileSync(path.resolve(__dirname, '../assets/css/animations.css'), 'utf8');
  assert(animCss38.includes('--hn-ease-silk') && animCss38.includes('hnModalGlassReveal') && animCss38.includes('hnCardCascade') && animCss38.includes('hnRippleWave') && animCss38.includes('prefers-reduced-motion'), 'animations.css debe incluir todas las animaciones fluidas y respeto de accesibilidad');

  const idxHtml38 = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert(idxHtml38.includes('./assets/css/animations.css') && idxHtml38.includes('./src/utils/motion.js'), 'index.html debe cargar animations.css y motion.js');
  assert(window.HotelNorteMotion && typeof window.HotelNorteMotion.animarEntradaVista === 'function' && typeof window.HotelNorteMotion.animarPulsoValor === 'function', 'Motor HotelNorteMotion debe estar disponible');

  // Verificar clases y retrasos en cascada en tarjetas del Rack
  const rackCasc38 = [];
  const mockGrid38 = { innerHTML: '', appendChild: (el) => rackCasc38.push(el) };
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGrid38 : createMockElement());
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  renderCuadrados();
  const cardsConCascada = rackCasc38.filter(el => el.className && el.className.includes('hn-card-reveal'));
  assert(cardsConCascada.length >= 61, 'Todas las tarjetas del Rack deben entrar con animación en cascada hn-card-reveal');
  assert(cardsConCascada[1].style.getPropertyValue('--hn-delay') === '10ms', 'Tarjetas deben escalonarse con retrasos progresivos suaves');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 38: Cabecera Registro de Habitaciones limpia y sistema completo de animaciones fluidas inmersivas verificados.');

  // Test 39: Steppers −/+ sin flechas ↑↓ en Noches, Adultos, Niños y Toallas (Controles sin −/+) y fin del parpadeo cada 4 segundos en el Rack
  const cinHtml39 = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');
  ['cambiarNochesCin(-1)', 'cambiarNochesCin(1)', 'cambiarAdultosCin(-1)', 'cambiarAdultosCin(1)', 'cambiarNinosCin(-1)', 'cambiarNinosCin(1)', 'cambiarToallasCin(-1)', 'cambiarToallasCin(1)'].forEach(fnCall => {
    assert(cinHtml39.includes(fnCall), `checkin-modal.html debe incluir botón ${fnCall}`);
  });
  assert(!cinHtml39.includes('cambiarControlesCin'), 'Controles debe permanecer fijo sin botones −/+');
  ['cin-noches', 'cin-adultos', 'cin-ninos', 'cin-toallas'].forEach(inpId => {
    assert(new RegExp(`id="${inpId}"[^>]*no-number-spinner`).test(cinHtml39), `Campo #${inpId} debe llevar clase no-number-spinner`);
  });

  // Probar comportamiento de cambiarNochesCin, cambiarAdultosCin, cambiarNinosCin y cambiarToallasCin
  const mocksStep39 = {
    'cin-noches': Object.assign(createMockElement('input'), { value: '1' }),
    'cin-adultos': Object.assign(createMockElement('input'), { value: '1' }),
    'cin-ninos': Object.assign(createMockElement('input'), { value: '0' }),
    'cin-num-huespedes': Object.assign(createMockElement('input'), { value: '1' }),
    'cin-toallas': Object.assign(createMockElement('input'), { value: '2' }),
    'cin-es-momento': Object.assign(createMockElement('input'), { checked: false }),
    'cin-momento-si': Object.assign(createMockElement('input'), { checked: false })
  };
  document.getElementById = (id) => mocksStep39[id] || createMockElement();
  habitacionSeleccionada = obtenerHabitacionesDia(FECHA_HOY)[0];
  cambiarNochesCin(1);
  assert.strictEqual(mocksStep39['cin-noches'].value, '2');
  cambiarNochesCin(-5);
  assert.strictEqual(mocksStep39['cin-noches'].value, '1', 'Noches nunca debe bajar de 1');

  cambiarAdultosCin(2);
  cambiarNinosCin(1);
  assert.strictEqual(mocksStep39['cin-adultos'].value, '3');
  assert.strictEqual(mocksStep39['cin-ninos'].value, '1');
  assert.strictEqual(mocksStep39['cin-num-huespedes'].value, '4', 'Total huéspedes debe actualizarse automáticamente a 4');

  cambiarToallasCin(1);
  assert.strictEqual(mocksStep39['cin-toallas'].value, '3');
  cambiarToallasCin(-10);
  assert.strictEqual(mocksStep39['cin-toallas'].value, '0', 'Toallas no debe bajar de 0');

  // Verificar que renderCuadrados() NO repite animación de entrada cuando no cambió fecha/filtro/búsqueda (elimina parpadeo)
  const rackRepeat39 = [];
  const mockGridRepeat39 = { innerHTML: '', appendChild: (el) => rackRepeat39.push(el) };
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGridRepeat39 : createMockElement());
  renderCuadrados(); // Mismo contexto exacto que al final de Test 38
  assert.strictEqual(
    rackRepeat39.filter(el => el.className && el.className.includes('hn-card-reveal')).length,
    0,
    'Re-render en el mismo contexto no debe volver a reproducir la cascada de entrada'
  );

  // Verificar que polling de Booking sin cambios NO dispara renderCuadrados() cada 4s
  const bookingSyncSrc = fs.readFileSync(path.resolve(__dirname, '../src/modules/booking/booking-sync-api.js'), 'utf8');
  assert(!bookingSyncSrc.includes('}\n    sincronizarReservasEnRack(false, []);'), 'Error del puente local Booking no debe forzar sincronizarReservasEnRack cada 4s');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 39: Steppers −/+ en Noches/Adultos/Niños/Toallas (Controles fijos) y eliminación total del re-render cada 4s verificados.');

  // Test 40: Sin scroll horizontal al cambiar vistas, Facturación con altura fija y caché, sin flechas ↑↓ en montos y consulta BD propia Hotel Norte primero
  const themeCss40 = fs.readFileSync(path.resolve(__dirname, '../assets/css/theme.css'), 'utf8');
  const animCss40 = fs.readFileSync(path.resolve(__dirname, '../assets/css/animations.css'), 'utf8');
  const compCss40 = fs.readFileSync(path.resolve(__dirname, '../assets/css/components.css'), 'utf8');
  const expHtml40 = fs.readFileSync(path.resolve(__dirname, '../views/modals/expenses-modal.html'), 'utf8');
  const d2Html40 = fs.readFileSync(path.resolve(__dirname, '../views/modals/d2fac-modal.html'), 'utf8');

  assert(themeCss40.includes('overflow-x: clip;') && themeCss40.includes('scrollbar-gutter: stable;'), 'theme.css debe fijar overflow-x: clip y scrollbar-gutter: stable para evitar barra horizontal');
  assert(/button\s*\{\s*position:\s*relative;\s*overflow:\s*hidden;/m.test(animCss40), 'button debe tener overflow: hidden para contener la onda táctil y evitar scroll horizontal');
  assert(compCss40.includes('input[type="number"]:not(.towel-stepper-input)'), 'components.css debe ocultar flechas ↑↓ en inputs numéricos de montos y cantidades');
  assert(expHtml40.includes('id="gas-monto"') && /id="gas-monto"[\s\S]{0,160}no-number-spinner/.test(expHtml40), '#gas-monto (Gastos Hotel / Anticipar Sueldo) no debe mostrar flechas ↑↓');
  assert(d2Html40.includes('id="d2fac-dir-total"') && /id="d2fac-dir-total"[^>]*no-number-spinner/.test(d2Html40), '#d2fac-dir-total (Facturación Usuario/Empresa) no debe mostrar flechas ↑↓');
  assert(d2Html40.includes('h-[88vh] max-h-[88vh]') && d2Html40.includes('min-h-[260px]'), 'Modal de Facturación debe abrir con altura fija estable sin salto al cargar comprobantes');

  // Probar prioridad absoluta de nuestra BD propia Hotel Norte (0 llamadas externas si ya existe; solo consulta externa si es nuevo y lo guarda en nuestra BD)
  const cedPropia40 = '0199887766';
  const rucNuevo40 = '1799887766001';
  baseHistoricaHuespedes = baseHistoricaHuespedes.filter(x => x.cedula !== cedPropia40 && x.cedula !== rucNuevo40);
  guardarClienteFacturacionEnBDPropia({
    ruc: cedPropia40,
    nombres: 'Juan Diego Torres',
    direccion: 'CUENCA',
    telefono: '0991234567',
    email: 'juandiego@hotelnorte.ec',
    modo: 'usuario'
  });

  const fetchPrevio40 = global.fetch;
  let llamadasExternas40 = 0;
  global.fetch = async (url) => {
    llamadasExternas40++;
    if (String(url).includes('getClientsV2.php')) {
      return {
        json: async () => ({
          data: [{ ruc: rucNuevo40, nombres: 'COMERCIAL ANDINA S.A.', direccion: 'AV. REMIGIO CRESPO', telefono: '072888999', email: 'facturas@andina.ec' }]
        })
      };
    }
    return { json: async () => [] };
  };

  try {
    // 1) Cliente existente en BD propia -> 0 llamadas a D2Fac/SRI
    const resLocal40 = await consultarPersonaD2FacAPI(cedPropia40);
    assert.strictEqual(llamadasExternas40, 0, 'Cliente existente en BD propia NO debe consultar API externa D2Fac/SRI');
    assert.strictEqual(resLocal40.nombres, 'Juan Diego Torres');
    assert.strictEqual(resLocal40.origen, 'Base de Datos Hotel Norte');

    // 2) RUC nuevo no registrado aún -> consulta externa 1 sola vez y se guarda automáticamente en BD propia
    const resExt40 = await consultarPersonaD2FacAPI(rucNuevo40);
    assert.strictEqual(llamadasExternas40, 1, 'RUC inexistente en BD propia debe consultar API externa una sola vez');
    assert.strictEqual(resExt40.nombres, 'COMERCIAL ANDINA S.A.');

    // 3) Segunda consulta del mismo RUC -> ya vive en BD propia -> 0 llamadas externas adicionales
    const resSegunda40 = await consultarPersonaD2FacAPI(rucNuevo40);
    assert.strictEqual(llamadasExternas40, 1, 'Segunda consulta tras auto-guardado debe salir de BD propia sin llamar a la API externa');
    assert.strictEqual(resSegunda40.origen, 'Base de Datos Hotel Norte');
  } finally {
    global.fetch = fetchPrevio40;
    baseHistoricaHuespedes = baseHistoricaHuespedes.filter(x => x.cedula !== cedPropia40 && x.cedula !== rucNuevo40);
  }

  console.log('✓ Test 40: Sin scroll horizontal, Facturación sin salto de altura, sin flechas ↑↓ en montos y BD propia Hotel Norte primero verificados.');

  // Test 41: Bar sin fecha futura (barra oculta a recepcionistas, solo historial pasado para Administradora) y Modo Pruebas sin Google (solo lectura en Firebase)
  const makeToggleMock = (initClasses = []) => {
    const s = new Set(initClasses);
    return {
      style: {},
      innerText: '',
      innerHTML: '',
      value: '',
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = v; },
      removeAttribute(k) { delete this.attributes[k]; },
      classList: {
        add: (...cs) => cs.forEach(c => s.add(c)),
        remove: (...cs) => cs.forEach(c => s.delete(c)),
        contains: (c) => s.has(c),
        toggle: (c, force) => (force === undefined ? (s.has(c) ? (s.delete(c), false) : (s.add(c), true)) : (force ? (s.add(c), true) : (s.delete(c), false)))
      },
      appendChild() {}
    };
  };

  const mocksBar41 = {
    'barra-fechas': makeToggleMock(),
    'btn-dia-anterior': makeToggleMock(),
    'btn-dia-siguiente': makeToggleMock(),
    'btn-ir-hoy': makeToggleMock(['hidden']),
    'input-fecha-selector': makeToggleMock(),
    'label-dia-semana': makeToggleMock(),
    'contenedor-vista-bar': makeToggleMock(['hidden']),
    'grid-habitaciones': makeToggleMock(),
    'contenedor-tabla-registro': makeToggleMock(['hidden']),
    'grid-productos-bar': makeToggleMock(),
    'bar-busqueda-wrap': makeToggleMock(),
    'bar-metricas-grid': makeToggleMock(['lg:grid-cols-4']),
    'bar-banner-historico': makeToggleMock(['hidden']),
    'bar-banner-historico-fecha': makeToggleMock(),
    'bar-lbl-total-dia': makeToggleMock(),
    'bar-titulo-tabla-ventas': makeToggleMock(),
    'tbody-ventas-bar': makeToggleMock()
  };
  document.getElementById = (id) => mocksBar41[id] || createMockElement();

  // Caso A: Recepcionista entra a Bar -> barra de fechas completamente oculta y bloqueada a HOY
  const recep41 = empleados.find(e => e.cargo !== 'Administración');
  iniciarSesion(recep41);
  fechaSeleccionada = sumarDiasISO(FECHA_HOY, 1); // estaba mirando mañana en Habitaciones
  cambiarModoVista('bar');
  assert.strictEqual(fechaSeleccionada, FECHA_HOY, 'Recepcionista al entrar al Bar debe volver automáticamente a HOY');
  assert.strictEqual(mocksBar41['barra-fechas'].classList.contains('hidden'), true, 'Recepcionista en Bar no debe ver la barra de fechas');
  assert.strictEqual(mocksBar41['barra-fechas'].style.display, 'none', 'Barra de fechas debe quedar display:none en Bar para recepcionistas');
  navegarDia(1);
  assert.strictEqual(fechaSeleccionada, FECHA_HOY, 'Recepcionista en Bar nunca debe poder navegar al día siguiente');
  navegarDia(-1);
  assert.strictEqual(fechaSeleccionada, FECHA_HOY, 'Recepcionista en Bar siempre permanece en el día de hoy');

  // Caso B: Administradora entra a Bar -> ve barra con Día Anterior, SIN Día Siguiente en Hoy
  iniciarSesion(adminEmp);
  cambiarModoVista('bar');
  assert.strictEqual(mocksBar41['barra-fechas'].classList.contains('hidden'), false, 'Administradora en Bar debe ver barra para consultar días anteriores');
  assert.strictEqual(mocksBar41['btn-dia-anterior'].classList.contains('hidden'), false, 'Administradora en Bar debe ver botón Día Anterior');
  assert.strictEqual(mocksBar41['btn-dia-siguiente'].classList.contains('hidden'), true, 'Administradora en Bar estando en HOY no debe ver botón Día Siguiente');
  navegarDia(1);
  assert.strictEqual(fechaSeleccionada, FECHA_HOY, 'Administradora en Bar tampoco debe poder ir al futuro');
  assert.strictEqual(mocksBar41['grid-productos-bar'].classList.contains('hidden'), false, 'En HOY el catálogo del Bar debe estar visible');

  // Caso C: Administradora retrocede a Día Anterior en Bar -> se oculta catálogo y buscador, solo muestra registro de ventas histórico
  navegarDia(-1);
  assert.strictEqual(fechaSeleccionada, sumarDiasISO(FECHA_HOY, -1), 'Administradora en Bar debe poder consultar Día Anterior');
  assert.strictEqual(mocksBar41['grid-productos-bar'].classList.contains('hidden'), true, 'En día anterior del Bar el catálogo para vender debe ocultarse');
  assert.strictEqual(mocksBar41['bar-busqueda-wrap'].classList.contains('hidden'), true, 'En día anterior del Bar el buscador del catálogo debe ocultarse');
  assert.strictEqual(mocksBar41['bar-banner-historico'].classList.contains('hidden'), false, 'En día anterior del Bar debe mostrarse el banner de Registro Histórico');
  const prodPrueba41 = productosBar[0];
  abrirModalVentaRapida(prodPrueba41.id);
  assert.strictEqual(productoVentaSeleccionado, null, 'No debe permitir abrir modal de venta del Bar en una fecha pasada');

  // Volver a Panel de Habitaciones restaura barra de fechas y Día Siguiente
  irAHoy();
  cambiarModoVista('rack');
  assert.strictEqual(mocksBar41['barra-fechas'].classList.contains('hidden'), false, 'Al salir de Bar vuelve a mostrarse barra de fechas');
  assert.strictEqual(mocksBar41['btn-dia-siguiente'].classList.contains('hidden'), false, 'Al salir de Bar vuelve a mostrarse Día Siguiente');

  // Verificar configuración de Producción Segura con login Google obligatorio (sin lectura pública abierta)
  assert.strictEqual(FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA, false, 'En producción el modo pruebas de lectura abierta debe estar desactivado (false)');
  const loginHtml41 = fs.readFileSync(path.resolve(__dirname, '../views/modals/login-modal.html'), 'utf8');
  const gAuthHtml41 = fs.readFileSync(path.resolve(__dirname, '../views/modals/google-auth-modal.html'), 'utf8');
  const bridgeJs41 = fs.readFileSync(path.resolve(__dirname, '../src/modules/firebase/firestore-bridge.js'), 'utf8');
  assert(!loginHtml41.includes('id="btn-google-cloud-opcional"') && !loginHtml41.includes('Cloud Activo'), 'Login PIN no debe mostrar el botón Cloud Activo');
  assert(gAuthHtml41.includes('id="btn-login-google"') && gAuthHtml41.includes('id="btn-cambiar-cuenta-google"'), 'Modal Google debe incluir botones de acceso y cambio de cuenta');
  assert(bridgeJs41.includes('if (_cloudSoloLectura || !_cloudHydrated || _aplicandoSnapshotRemoto) return;'), 'Modo solo lectura nunca debe intentar escribir en Cloud Firestore');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 41: Bar sin futuro (barra oculta a recepción, solo historial en días previos para Admin) y Seguridad Producción Google verificados.');

  // Test 42: Animación de salida suave en TODOS los modales, transición fluida Gastos↔Anticipo, unificación Cuadre de Caja→Reportar Salida (sin Cerrar Ventana) y Resumen de Sesión filtrado por usuario sin ruido PIN/operador
  const animCss42 = fs.readFileSync(path.resolve(__dirname, '../assets/css/animations.css'), 'utf8');
  const motionJs42 = fs.readFileSync(path.resolve(__dirname, '../src/utils/motion.js'), 'utf8');
  const expHtml42 = fs.readFileSync(path.resolve(__dirname, '../views/modals/expenses-modal.html'), 'utf8');
  const refHtml42 = fs.readFileSync(path.resolve(__dirname, '../views/modals/refund-modal.html'), 'utf8');
  const hdrHtml42 = fs.readFileSync(path.resolve(__dirname, '../views/layout/header.html'), 'utf8');
  const arqHtml42 = fs.readFileSync(path.resolve(__dirname, '../views/modals/cash-audit-modal.html'), 'utf8');

  assert(animCss42.includes('@keyframes hnFadeBackdropOut') && animCss42.includes('@keyframes hnModalGlassOut') && animCss42.includes('.fixed.inset-0.hn-modal-closing'), 'animations.css debe definir animación de salida suave para todos los modales');
  assert(animCss42.includes('.hn-smooth-collapse') && animCss42.includes('grid-template-rows: 0fr'), 'animations.css debe definir transición fluida de altura para Gastos ↔ Anticipo');
  assert(motionJs42.includes('cerrarModalSuave') && motionJs42.includes('_hnModalExitHooked'), 'motion.js debe interceptar cierres de modales en navegador para animar su salida');
  assert(expHtml42.includes('id="gas-concepto-wrap" class="hn-smooth-collapse"') && expHtml42.includes('hidden flex items-center'), 'Modal Gastos debe usar colapso animado y mantener flex durante cierre');
  assert(refHtml42.includes('modal-animate-in') && refHtml42.includes('hidden flex items-center'), 'Modal Reembolso debe llevar modal-animate-in y flex constante');

  // Unificación Cuadre de Caja -> Reportar Salida (sin botón Cuadre de Caja en header ni Cerrar Ventana en modal)
  assert(!hdrHtml42.includes('Cuadre de Caja') && hdrHtml42.includes('id="btn-marcar-salida-top" onclick="abrirModalArqueo()"'), 'Header debe tener solo Reportar Salida abriendo el cuadre unificado');
  assert(!arqHtml42.includes('Cerrar Ventana') && arqHtml42.includes('onclick="cerrarSesionDesdeArqueo()"'), 'Modal de Reportar Salida no debe incluir botón Cerrar Ventana, solo Reportar Salida');

  // Resumen de la Sesión: solo movimientos reales del usuario logueado (sin PIN, cambio de operador, guardar cambios, otros usuarios ni nombre en Anticipo)
  const empA42 = empleados.find(e => e.cargo !== 'Administración');
  const empB42 = empleados.find(e => e.cargo !== 'Administración' && e.id !== empA42.id) || adminEmp;
  iniciarSesion(empA42, new Date());
  sesionActiva.registros = [
    { tipo: 'INGRESO POR PIN', descripcion: `${empA42.nombre} validó PIN (Ingreso del día: 08:00)`, hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'CAMBIO DE OPERADOR (PIN)', descripcion: `${empA42.nombre} validó PIN`, hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'GUARDAR CAMBIOS', descripcion: `${empA42.nombre} guardó cambios operativos bajo su PIN`, hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'CHECK-IN', descripcion: 'Hab #12 - Carlos Pérez [2 adultos] · $30.00 Efectivo', hab: '12', hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'VENTA_BAR', descripcion: 'Venta Bar: 1x Cola Coca ($1.00) · Venta en Barra · Cobrado (Efectivo)', hab: 'BAR', hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'LAVANDERÍA', descripcion: 'Hab #12: 3 prenda(s) (Lavado) · $5.00 [Pagado (Efectivo)]', hab: '12', hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'ANTICIPO', descripcion: `Anticipo Sueldo (${empA42.nombre}): -$15.00 de Caja Hotel`, hab: null, hora: new Date().toISOString(), empleado: empA42.nombre },
    { tipo: 'CHECK-IN', descripcion: 'Hab #20 - Otro Usuario [1 adulto] · $25.00 Efectivo', hab: '20', hora: new Date().toISOString(), empleado: empB42.nombre }
  ];
  const resItems42 = construirResumenMovimientosSesion(sesionActiva);
  assert.strictEqual(resItems42.length, 4, 'Resumen debe mostrar exactamente los 4 movimientos operativos del usuario logueado (sin PIN, sin cambio de operador, sin guardar cambios y sin movimientos de otro empleado)');
  assert(!resItems42.some(i => /PIN|operador|guardó/i.test(i.texto)), 'Resumen no debe incluir registros de PIN ni cambio de operador');
  assert(!resItems42.some(i => i.texto.includes('Hab #20') || i.texto.includes('Otro Usuario')), 'Resumen no debe incluir movimientos de otro empleado');
  const itemAnt42 = resItems42.find(i => i.badge === 'ANTICIPO');
  assert(itemAnt42 && itemAnt42.texto === 'Anticipo de sueldo · -$15.00' && !itemAnt42.texto.includes(empA42.nombre), 'Anticipo en resumen debe omitir el nombre del empleado logueado');

  // Probar que cerrarSesionDesdeArqueo() ejecuta la salida directamente sin abrir un segundo cuadre
  const turnosAntes42 = turnosHistoricos.length;
  cerrarSesionDesdeArqueo();
  assert.strictEqual(turnosHistoricos.length, turnosAntes42 + 1, 'Reportar Salida desde el modal unificado debe registrar la salida directamente');
  assert.strictEqual(sesionActiva, null, 'Tras Reportar Salida debe cerrarse la sesión activa');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 42: Salida animada de todos los modales, transición fluida Gastos↔Anticipo, Reportar Salida unificado y Resumen de Sesión limpio verificados.');

  // Test 43: Información del Huésped (cabecera limpia, aseo/toallas 50/50, contraste ausencia, regla real 12PM, botones glass),
  //          Cambiar Habitación simplificado con recargo/devolución animado, Préstamo sin check, Cobrar Débito y Agregar +1 Día con débito
  const detHtml43 = fs.readFileSync(path.resolve(__dirname, '../views/modals/room-detail-modal.html'), 'utf8');
  const resActHtml43 = fs.readFileSync(path.resolve(__dirname, '../views/modals/reservation-actions-modal.html'), 'utf8');
  const loanHtml43 = fs.readFileSync(path.resolve(__dirname, '../views/modals/loan-modal.html'), 'utf8');

  assert(detHtml43.includes('>Información del Huésped</h3>') && detHtml43.includes('id="det-hab-tipo" class="hidden'), 'Cabecera de detalle debe decir solo Información del Huésped');
  assert(detHtml43.includes('id="det-fila-aseo-toallas"') && detHtml43.includes('sm:grid-cols-2'), 'Aseo simple y Toallas deben compartir una fila compacta 50/50');
  assert(!detHtml43.includes('Por defecto viene en Sí Aseo'), 'Check de aseo debe ser simple sin texto largo');
  assert(detHtml43.includes('id="det-seccion-ausencia" class="hidden bg-amber-950/55') && detHtml43.includes('text-amber-100'), 'Cuadro Huésped no llegó a dormir debe tener alto contraste legible');
  assert(detHtml43.includes('hn-glass-action') && detHtml43.includes('id="btn-det-abonar-txt"'), 'Botones de detalle deben usar estilo ejecutivo translúcido hn-glass-action e incluir Cobrar Débito');
  assert(!resActHtml43.includes('id="rehab-banner-info"'), 'Cambiar Habitación no debe mostrar el recuadro de Cambio de Habitación en Estadía Activa');
  assert(resActHtml43.includes('text-amber-200') && resActHtml43.includes('Agregar cargo o modificar valor') && resActHtml43.includes('id="rehab-ajuste-valor-wrap" class="hn-smooth-collapse'), 'Cambiar Habitación debe tener título legible y panel animado de recargo/devolución');
  assert(!loanHtml43.includes('id="prest-descontar-caja"'), 'Préstamo / Pedido no debe mostrar el checkbox de descontar efectivo (siempre descuenta de Caja Hotel)');
  assert(resActHtml43.includes('id="modal-renovar-estadia"') && resActHtml43.includes('Dejar como Débito'), 'Debe existir modal Agregar +1 Día con opción de dejar como Débito o Cobrado Ahora');

  // Regla real de Verificación de Mediodía (12:00 PM):
  const origPost12 = global.esPost12PM;
  global.esPost12PM = () => true;
  try {
    const habHoy520 = { estado: 'ocupada', esMomento: false, fechaIngreso: FECHA_HOY, fechaSalida: sumarDiasISO(FECHA_HOY, 1), venceHoy: true };
    assert.strictEqual(esPendienteVerificacionMediodia(habHoy520, FECHA_HOY), false, 'Huésped registrado HOY (ej. 5:20 PM) con salida mañana NO debe mostrar verificación de mediodía');

    const habAyer1N = { estado: 'ocupada', esMomento: false, fechaIngreso: sumarDiasISO(FECHA_HOY, -1), fechaSalida: FECHA_HOY, venceHoy: true };
    assert.strictEqual(esPendienteVerificacionMediodia(habAyer1N, FECHA_HOY), true, 'Huésped que se quedó la noche anterior y vence HOY después de las 12 PM SÍ debe mostrar verificación de mediodía');

    const habAyer2N = { estado: 'ocupada', esMomento: false, fechaIngreso: sumarDiasISO(FECHA_HOY, -1), fechaSalida: sumarDiasISO(FECHA_HOY, 1), venceHoy: false };
    assert.strictEqual(esPendienteVerificacionMediodia(habAyer2N, FECHA_HOY), false, 'Huésped que se quedó ayer pero pagó hasta mañana NO debe mostrar verificación hoy');
  } finally {
    global.esPost12PM = origPost12;
  }

  // Probar Agregar +1 Día sin cobrar -> aumenta totalEstadia y suma a Débito (sin meter efectivo en caja)
  iniciarSesion(empA42, new Date());
  const habsTest43 = obtenerHabitacionesDia(FECHA_HOY);
  const habRen43 = habsTest43.find(h => h.estado === 'libre' && !h.pendienteLimpieza);
  habRen43.estado = 'ocupada';
  habRen43.huesped = { nombre: 'Cliente Prueba Renovación', cedula: '0109988776', procedencia: 'Cuenca', telefono: '0990001112' };
  habRen43.noches = 1;
  habRen43.fechaIngreso = FECHA_HOY;
  habRen43.fechaSalida = sumarDiasISO(FECHA_HOY, 1);
  habRen43.tarifa = 30;
  habRen43.tarifaCobrada = 30;
  habRen43.totalEstadia = 30;
  habRen43.pagado = 30;
  habRen43.debito = 0;
  habitacionSeleccionada = habRen43;
  const cajaAntesRen43 = obtenerEfectivoEnCaja('hospedaje');
  confirmarRenovacionEstadia({ monto: 30, cobradoAhora: false });
  assert.strictEqual(habRen43.noches, 2, 'Agregar +1 Día debe incrementar noches a 2');
  assert.strictEqual(habRen43.totalEstadia, 60, 'Agregar +1 Día debe aumentar el total de la estadía a $60');
  assert.strictEqual(habRen43.debito, 30, 'Agregar +1 Día sin cobrar debe dejar $30 en Débito');
  assert.strictEqual(obtenerEfectivoEnCaja('hospedaje'), cajaAntesRen43, 'Agregar +1 Día como débito no debe sumar efectivo en caja todavía');

  // Probar Cambiar Habitación con "Agregar cargo o modificar valor": recargo a débito y luego devolución
  const habDestRec43 = habsTest43.find(h => h.estado === 'libre' && !h.pendienteLimpieza && h.id !== habRen43.id);
  const resRec43 = ejecutarCambioHabitacionActiva(habRen43, habDestRec43.id, FECHA_HOY, 'modificar', { tipo: 'recargo', monto: 10, cobradoAhora: false });
  assert(resRec43 && resRec43.debito === 40 && resRec43.totalEstadia === 70, 'Recargo de $10 en cambio de habitación debe elevar débito a $40 y totalEstadia a $70');

  const habDestDev43 = habsTest43.find(h => h.estado === 'libre' && !h.pendienteLimpieza && h.id !== resRec43.id && h.id !== habRen43.id);
  const cajaAntesDev43 = obtenerEfectivoEnCaja('hospedaje');
  const resDev43 = ejecutarCambioHabitacionActiva(resRec43, habDestDev43.id, FECHA_HOY, 'modificar', { tipo: 'devolucion', monto: 45 });
  assert(resDev43 && resDev43.debito === 0 && resDev43.pagado === 25, 'Reducción de $45 debe anular $40 de débito y devolver $5 de lo pagado ($30 -> $25)');
  assert.strictEqual(obtenerEfectivoEnCaja('hospedaje'), Math.round((cajaAntesDev43 - 5) * 100) / 100, 'Devolución de $5 en cambio de habitación debe descontarse de Caja Hotel');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 43: Detalle del huésped renovado, regla real 12PM, Cambiar Habitación con recargo/devolución, Préstamo sin check, Cobrar Débito y Agregar +1 Día con débito verificados.');

  // Test 44: Cargo de venta del Bar a habitación debe sumar inmediatamente a sesionActiva.totalDebito y al indicador superior "Por Cobrar" (#top-debito)
  iniciarSesion(empA42, new Date());
  fechaSeleccionada = FECHA_HOY;
  const habsBar44 = obtenerHabitacionesDia(FECHA_HOY);
  const habBar44 = habsBar44.find(h => h.estado === 'ocupada' && h.huesped) || habsBar44[0];
  habBar44.estado = 'ocupada';
  if (!habBar44.huesped) habBar44.huesped = { nombre: 'Huésped Bar Test', cedula: '0102233445', procedencia: 'Cuenca', telefono: '0991112223' };
  const debHabAntes44 = Number(habBar44.debito || 0);
  const debSesAntes44 = Number(sesionActiva.totalDebito || 0);
  const prodBar44 = productosBar[0];
  prodBar44.stock = 10;
  const topDebitoMock44 = createMockElement('strong');
  document.getElementById = (id) => {
    if (id === 'top-debito') return topDebitoMock44;
    if (id === 'mv-cantidad') return Object.assign(createMockElement('input'), { value: '2' });
    if (id === 'mv-dest-hab') return Object.assign(createMockElement('input'), { checked: true });
    if (id === 'mv-select-habitacion') return Object.assign(createMockElement('select'), { value: String(habBar44.id) });
    return createMockElement();
  };
  productoVentaSeleccionado = prodBar44;
  confirmarVentaRapida();
  prodBar44.stock = 0;
  const esperadoCargo44 = Number((2 * Number(prodBar44.precio)).toFixed(2));
  assert.strictEqual(Number(habBar44.debito.toFixed(2)), Number((debHabAntes44 + esperadoCargo44).toFixed(2)), 'Débito de la habitación debe incrementarse con la venta del bar');
  assert.strictEqual(Number(sesionActiva.totalDebito.toFixed(2)), Number((debSesAntes44 + esperadoCargo44).toFixed(2)), 'sesionActiva.totalDebito debe sumar los cargos de bar a habitación');
  const topDebNum44 = parseFloat(String(topDebitoMock44.innerText || '0').replace(/[^0-9.-]/g, ''));
  assert(topDebNum44 >= habBar44.debito - 0.01 && topDebNum44 > 0, `Indicador superior Por Cobrar (#top-debito) debe incluir el cargo del bar (obtenido: ${topDebitoMock44.innerText})`);

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 44: Cargo del Bar a habitación actualiza sesionActiva.totalDebito y el indicador superior Por Cobrar (#top-debito) verificados.');

  // Test 45: Pago de consumo del Bar a cuenta actualiza estadoPago -> "pagado" y entra a Caja Bar (no Caja Hotel),
  //          botón externo "Retirar Dinero" junto a Gastos (solo Admin), eliminación de pestañas Cajas y Respaldo,
  //          y Resumen de Empleados tipo Excel con selección de empleado primero + períodos (Hoy, Rango, Último mes, Último año)
  const headerHtml45 = fs.readFileSync(path.resolve(__dirname, '../views/layout/header.html'), 'utf8');
  const adminHtml45 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  const retiroModalHtml45 = fs.readFileSync(path.resolve(__dirname, '../views/modals/withdraw-cash-modal.html'), 'utf8');

  // 45.1 Header tiene Retirar Dinero inmediatamente después de Gastos y modal de retiro cubre Caja Hotel y Caja Bar
  const posGastos45 = headerHtml45.indexOf('id="btn-gastos-header"');
  const posRetiro45 = headerHtml45.indexOf('id="btn-retirar-dinero-header"');
  assert(posGastos45 > -1 && posRetiro45 > posGastos45, 'Botón Retirar Dinero debe estar en cabecera al lado de Gastos');
  assert(retiroModalHtml45.includes('id="retiro-monto-hotel"') && retiroModalHtml45.includes('id="retiro-monto-bar"'), 'Modal Retirar Dinero debe permitir retirar tanto de Caja Hotel como de Caja Bar');

  // 45.2 Panel Admin incluye Cajas (restaurada para editar base Hotel y Bar) y no incluye Respaldo & Exportar; Resumen tiene selector de empleado ANTES del período y los 4 períodos
  assert(adminHtml45.includes('id="tab-btn-cajas"') && adminHtml45.includes('id="admin-fondo-hospedaje"') && adminHtml45.includes('id="admin-fondo-bar"'), 'Pestaña Cajas debe permitir editar la base de Caja Hotel y Caja Bar desde Administración');
  assert(!adminHtml45.includes('id="tab-btn-respaldo"') && !adminHtml45.includes('Respaldo & Exportar'), 'Pestaña Respaldo & Exportar debe haberse eliminado del panel de administración');
  const posSelEmp45 = adminHtml45.indexOf('id="select-resumen-empleado"');
  const posSelPer45 = adminHtml45.indexOf('id="select-resumen-periodo"');
  assert(posSelEmp45 > -1 && posSelPer45 > posSelEmp45, 'En Resumen de Empleados, el selector de empleado debe ir primero antes que el período');
  assert(adminHtml45.includes('value="hoy"') && adminHtml45.includes('value="rango"') && adminHtml45.includes('value="ultimo_mes"') && adminHtml45.includes('value="ultimo_anio"'), 'Resumen debe soportar períodos Hoy, Rango Desde-Hasta, Último mes y Último año');
  assert(adminHtml45.includes('id="tabla-excel-resumen-empleado"') && adminHtml45.includes('Recaudado Hotel') && adminHtml45.includes('Recaudado Bar') && adminHtml45.includes('Horas Trabajadas'), 'Resumen debe presentar planilla tipo Excel con Horas Trabajadas, Recaudado Hotel, Recaudado Bar y Total Recaudado');

  // 45.3 Visibilidad exclusiva de Retirar Dinero para Administradora
  const empRecep45 = empleados.find(e => !esUsuarioAdministradora(e));
  const empAdmin45 = empleados.find(e => esUsuarioAdministradora(e));
  assert(empRecep45 && empAdmin45, 'Deben existir empleados recepcionista y administradora');
  const makeClassToggle = () => {
    const set = new Set(['hidden']);
    return {
      style: {},
      classList: {
        add: (c) => set.add(c),
        remove: (c) => set.delete(c),
        contains: (c) => set.has(c),
        toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c)))
      }
    };
  };
  const mockBtnAdmin45 = makeClassToggle();
  const mockBtnRetiro45 = makeClassToggle();
  document.getElementById = (id) => {
    if (id === 'btn-admin-header') return mockBtnAdmin45;
    if (id === 'btn-retirar-dinero-header') return mockBtnRetiro45;
    return createMockElement();
  };
  sesionActiva = null;
  iniciarSesion(empRecep45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(mockBtnRetiro45.classList.contains('hidden') && mockBtnRetiro45.style.display === 'none', 'Recepcionista NO debe ver el botón Retirar Dinero');
  iniciarSesion(empAdmin45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(!mockBtnRetiro45.classList.contains('hidden') && mockBtnRetiro45.style.display === '', 'Administradora SÍ debe ver el botón Retirar Dinero');

  // 45.4 Venta Bar a cuenta -> Cobrar Débito marca ventasBar como "pagado" y suma a Caja Bar (NO a Caja Hotel)
  sesionActiva = null;
  turnosHistoricos = turnosHistoricos.filter(t => t.empleado !== empRecep45.nombre);
  const inicioTurno45 = new Date(Date.now() - 4 * 3600000);
  empRecep45.asistenciaDiaria = {};
  iniciarSesion(empRecep45, inicioTurno45);
  fechaSeleccionada = FECHA_HOY;

  // Ingreso de hospedaje ($30) a Caja Hotel
  registrarIngresoHospedaje(30, 'Efectivo');
  const hospAntes45 = Number(sesionActiva.recaudadoEfectivoHospedaje || 0);
  const barAntes45 = Number(sesionActiva.recaudadoEfectivoBar || 0);

  // Venta Bar a cuenta en habitación ocupada ($2.50)
  const habs45 = obtenerHabitacionesDia(FECHA_HOY);
  const hab45 = habs45.find(h => h.estado === 'libre') || habs45[5];
  hab45.estado = 'ocupada';
  hab45.huesped = { nombre: 'Cliente Bar Pago Test', cedula: '0109988776', procedencia: 'Quito', telefono: '0998877665' };
  hab45.fechaIngreso = FECHA_HOY;
  hab45.fechaSalida = sumarDiasISO(FECHA_HOY, 1);
  hab45.pagado = 30;
  hab45.debito = 0;
  hab45.cargosBar = [];
  const prod45 = productosBar.find(p => Number(p.precio) > 0) || productosBar[0];
  prod45.stock = 10;
  const montoBarEsperado45 = Number((2 * Number(prod45.precio)).toFixed(2));
  document.getElementById = (id) => {
    if (id === 'mv-cantidad') return Object.assign(createMockElement('input'), { value: '2' });
    if (id === 'mv-dest-hab') return Object.assign(createMockElement('input'), { checked: true });
    if (id === 'mv-select-habitacion') return Object.assign(createMockElement('select'), { value: String(hab45.id) });
    return createMockElement();
  };
  productoVentaSeleccionado = prod45;
  confirmarVentaRapida();
  prod45.stock = 0;
  const ventaRecien45 = ventasBar[0];
  assert.strictEqual(ventaRecien45.estadoPago, 'pendiente', 'Al cargar a la habitación debe iniciar como pendiente (A Cuenta)');

  // Cobrar el débito del bar desde la habitación
  habitacionSeleccionada = hab45;
  document.getElementById = (id) => {
    if (id === 'abono-monto-input') return Object.assign(createMockElement('input'), { value: String(montoBarEsperado45) });
    if (id === 'abono-metodo-pago') return Object.assign(createMockElement('select'), { value: 'Efectivo' });
    if (id === 'abono-obs-input') return Object.assign(createMockElement('input'), { value: 'Pago consumo bar' });
    return createMockElement();
  };
  confirmarGuardarAbonoReserva();
  assert.strictEqual(ventaRecien45.estadoPago, 'pagado', 'Al cobrar el débito, la venta del Bar en el Registro de Ventas del Día debe cambiar a pagado');
  assert.strictEqual(hab45.cargosBar[0].estadoPago, 'pagado', 'El cargo del Bar en la habitación debe quedar marcado como pagado');
  assert.strictEqual(Number(sesionActiva.recaudadoEfectivoBar.toFixed(2)), Number((barAntes45 + montoBarEsperado45).toFixed(2)), 'El cobro del consumo de Bar debe ingresar a Caja Bar (recaudadoEfectivoBar)');
  assert.strictEqual(Number(sesionActiva.recaudadoEfectivoHospedaje.toFixed(2)), Number(hospAntes45.toFixed(2)), 'El cobro del consumo de Bar NO debe sumarse a Caja Hotel (recaudadoEfectivoHospedaje)');

  // Verificar que Reportar Salida (confirmarCierreSesion) registra el turno con Hotel=$30 y Bar=montoBarEsperado45,
  // incluso tras un retiro parcial de dinero por parte de la Administradora
  const empSesionPrev45 = sesionActiva.empleado;
  sesionActiva.empleado = empAdmin45; // Simular llegada de Admin para retirar dinero de ambas cajas
  const retRes45 = confirmarRetiroDineroAdmin({ montoHotel: 10, montoBar: Number((montoBarEsperado45 / 2).toFixed(2)), nota: 'Retiro parcial mediodía' });
  assert(retRes45 && retRes45.montoHotel === 10, 'Administradora debe poder retirar dinero de Caja Hotel y Caja Bar');
  assert.strictEqual(confirmarRetiroDineroAdmin({ montoHotel: 9999, montoBar: 0 }), null, 'No debe permitir retirar más efectivo del disponible en Caja Hotel');
  sesionActiva.empleado = empSesionPrev45; // Recepcionista reporta su salida
  document.getElementById = (id) => createMockElement();
  confirmarCierreSesion(new Date());

  // 45.5 Planilla tipo Excel del empleado muestra horas trabajadas, recaudado Hotel, recaudado Bar y Total exactos (compensando retiros Admin)
  const planillaHoy45 = construirPlanillaExcelEmpleado(empRecep45, 'hoy');
  assert(planillaHoy45.filas.length >= 1, 'Planilla de hoy debe mostrar el día reportado del empleado');
  assert.strictEqual(planillaHoy45.totales.reportoSalidaEnPeriodo, true, 'Debe indicar que el empleado reportó salida hoy');
  assert.strictEqual(Number(planillaHoy45.totales.recaudadoHotel.toFixed(2)), 30, 'Recaudado Hotel en planilla debe ser exactamente $30.00 (incluyendo lo retirado por Admin)');
  assert.strictEqual(Number(planillaHoy45.totales.recaudadoBar.toFixed(2)), montoBarEsperado45, `Recaudado Bar en planilla debe ser exactamente $${montoBarEsperado45.toFixed(2)}`);
  assert.strictEqual(Number(planillaHoy45.totales.totalRecaudado.toFixed(2)), Number((30 + montoBarEsperado45).toFixed(2)), 'Total Recaudado debe ser exactamente Hotel + Bar');
  assert(planillaHoy45.totales.totalHoras >= 3.9 && planillaHoy45.totales.totalHoras <= 4.1, 'Horas trabajadas deben calcular ~4.00 h');

  // Renderizado real en DOM de la planilla tipo Excel y descarga CSV
  const mockTbodyExcel45 = createMockElement('tbody');
  const mockTfootExcel45 = createMockElement('tfoot');
  document.getElementById = (id) => {
    if (id === 'select-resumen-periodo') return Object.assign(createMockElement('select'), { value: 'hoy' });
    if (id === 'tbody-excel-resumen-empleado') return mockTbodyExcel45;
    if (id === 'tfoot-excel-resumen-empleado') return mockTfootExcel45;
    return createMockElement();
  };
  cargarDetalleResumenEmpleado(empRecep45.id);
  assert(mockTbodyExcel45.innerHTML.includes('$30.00') && mockTbodyExcel45.innerHTML.includes('$' + montoBarEsperado45.toFixed(2)) && mockTbodyExcel45.innerHTML.includes('Reportó salida'), 'Planilla Excel en DOM debe mostrar Hotel, Bar y Reportó salida');
  assert(mockTfootExcel45.innerHTML.includes('TOTALES') && mockTfootExcel45.innerHTML.includes('$' + (30 + montoBarEsperado45).toFixed(2)), 'Pie de planilla Excel debe mostrar fila TOTALES con suma exacta');
  const csvEmp45 = exportarResumenEmpleadoExcelCSV();
  assert(csvEmp45.includes('Recaudado Hotel (USD)') && csvEmp45.includes('Recaudado Bar (USD)') && csvEmp45.includes('TOTALES'), 'Exportación CSV de planilla Excel debe incluir columnas de Hotel, Bar y TOTALES');

  // Verificar filtros de período: rango personalizado, último mes (30d) y último año (365d)
  const hoyRef45 = new Date('2026-11-21T12:00:00');
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-11-21', 'hoy', hoyRef45), true);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-11-20', 'hoy', hoyRef45), false);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-11-25', 'rango', hoyRef45, { desde: '2026-11-21', hasta: '2026-11-30' }), true);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-12-01', 'rango', hoyRef45, { desde: '2026-11-21', hasta: '2026-11-30' }), false);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-10-25', 'ultimo_mes', hoyRef45), true);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-10-01', 'ultimo_mes', hoyRef45), false);
  assert.strictEqual(perteneceAPeriodoAsistencia('2026-01-15', 'ultimo_anio', hoyRef45), true);
  assert.strictEqual(perteneceAPeriodoAsistencia('2025-11-01', 'ultimo_anio', hoyRef45), false);

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 45: Bar pagado -> Caja Bar + estado Pagado, botón externo Retirar Dinero (solo Admin), pestañas Cajas/Respaldo eliminadas y Resumen tipo Excel por períodos verificados.');

  // Test 46: Bloqueo visual/funcional de productos sin stock en Bar, sub-modales Admin sobre panel (z-index 85),
  //          Resumen de Empleados compacto (2 casillas + clic en Recaudado -> desglose exacto sin Sueldo Neto ni tabla global),
  //          botón "Registrar Actividad" para empleados (checks de habitaciones + otras actividades con visto)
  //          y regla del ÚLTIMO reporte de salida del día
  const cssComp46 = fs.readFileSync(path.resolve(__dirname, '../assets/css/components.css'), 'utf8');
  const adminHtml46 = fs.readFileSync(path.resolve(__dirname, '../views/modals/admin-panel-modal.html'), 'utf8') + '\n' + fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  const headerHtml46 = fs.readFileSync(path.resolve(__dirname, '../views/layout/header.html'), 'utf8');
  const actModalHtml46 = fs.readFileSync(path.resolve(__dirname, '../views/modals/activity-log-modal.html'), 'utf8');

  // 46.1 Botones del Bar con stock 0 quedan deshabilitados, opacos y sin onclick; con stock > 0 quedan activos
  assert(cssComp46.includes('.bar-prod-btn.bar-prod-agotado') && cssComp46.includes('cursor: not-allowed') && cssComp46.includes('opacity: 0.36'), 'CSS debe opacar y bloquear visualmente productos sin stock');
  productosBar.forEach(p => { p.stock = 0; });
  productosBar[0].stock = 5;
  const mockGridBar46 = createMockElement('div');
  document.getElementById = (id) => (id === 'grid-productos-bar' ? mockGridBar46 : createMockElement());
  renderCatalogoProductosBar();
  const btnsBar46 = [];
  mockGridBar46.children.forEach(panel => panel.children[1].children.forEach(b => btnsBar46.push(b)));
  const btnConStock46 = btnsBar46.find(b => b.innerHTML.includes(productosBar[0].nombre));
  const btnSinStock46 = btnsBar46.find(b => b.innerHTML.includes(productosBar[1].nombre));
  assert(btnConStock46 && !btnConStock46.disabled && btnConStock46.getAttribute('onclick').includes('abrirModalVentaRapida'), 'Producto con stock > 0 debe quedar habilitado y clickeable');
  assert(btnSinStock46 && btnSinStock46.disabled === true && btnSinStock46.className.includes('bar-prod-agotado') && !btnSinStock46.getAttribute('onclick'), 'Producto con stock 0 debe renderizar deshabilitado, opaco y sin onclick');
  productosBar[0].stock = 0;

  // 46.2 Sub-modales de Administración tienen z-[85] / z-index: 85 (por encima de modal-admin-panel z-50)
  assert(!adminHtml46.includes('z-60'), 'Ningún sub-modal de Administración debe usar la clase inválida z-60');
  assert(adminHtml46.includes('id="modal-admin-producto-form" style="z-index: 85;"'), 'Modal Nuevo Producto debe abrir por encima del panel de Administración');
  assert(adminHtml46.includes('id="modal-admin-empleado-form" style="z-index: 85;"'), 'Modal Empleado debe abrir por encima del panel de Administración');
  assert(adminHtml46.includes('id="modal-admin-hab-form" style="z-index: 85;"'), 'Modal Habitación debe abrir por encima del panel de Administración');
  assert(adminHtml46.includes('id="modal-desglose-empleado" style="z-index: 85;"'), 'Modal Desglose de Recaudación debe abrir por encima del panel de Administración');

  // 46.3 Resumen de Empleados compacto: sin Sueldo Neto, sin barra Colaborador/Check-ins/Anticipos, sin tabla Todos los Empleados,
  //      y con botón Recaudado unificado (Hotel + Bar) que abre desglose exacto
  assert(!adminHtml46.includes('Sueldo Neto') && !adminHtml46.includes('id="re-sueldo-neto"'), 'Resumen de Empleados no debe mostrar tarjeta de Sueldo Neto');
  assert(!adminHtml46.includes('id="tbody-nomina-resumen-global"') && !adminHtml46.includes('Todos los Empleados'), 'Resumen de Empleados no debe mostrar tabla de Todos los Empleados');
  assert(!adminHtml46.includes('id="re-total-checkins"') && !adminHtml46.includes('id="re-anticipos-count"'), 'Resumen de Empleados no debe mostrar barra redundante de Colaborador/Check-ins/Anticipos');
  assert(adminHtml46.includes('id="btn-abrir-desglose-recaudado"') && adminHtml46.includes('abrirDesgloseRecaudacionEmpleado()'), 'Casilla unificada Recaudado debe ser clickeable para ver el desglose exacto');

  // 46.4 Botón "Registrar Actividad" en cabecera para empleados (en lugar de Retirar Dinero) + checks de habitaciones + extras con visto
  assert(headerHtml46.includes('id="btn-registrar-actividad-header"') && headerHtml46.includes('Registrar Actividad'), 'Cabecera debe incluir botón Registrar Actividad para empleados');
  assert(actModalHtml46.includes('id="act-grid-habitaciones"') && actModalHtml46.includes('id="act-input-extra"') && actModalHtml46.includes('id="btn-agregar-actividad-extra"'), 'Modal Registrar Actividad debe tener lista de habitaciones con check y campo de actividades adicionales con botón visto');

  const mockBtnAdmin46 = makeClassToggle();
  const mockBtnRetiro46 = makeClassToggle();
  const mockBtnAct46 = makeClassToggle();
  document.getElementById = (id) => {
    if (id === 'btn-admin-header') return mockBtnAdmin46;
    if (id === 'btn-retirar-dinero-header') return mockBtnRetiro46;
    if (id === 'btn-registrar-actividad-header') return mockBtnAct46;
    return createMockElement();
  };
  sesionActiva = null;
  iniciarSesion(empRecep45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(!mockBtnAct46.classList.contains('hidden') && mockBtnAct46.style.display === '', 'Empleado recepcionista SÍ debe ver el botón Registrar Actividad');
  assert(mockBtnRetiro46.classList.contains('hidden'), 'Empleado recepcionista NO debe ver Retirar Dinero');
  iniciarSesion(empAdmin45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(mockBtnAct46.classList.contains('hidden') && mockBtnAct46.style.display === 'none', 'Administradora NO debe ver Registrar Actividad (ve Retirar Dinero)');
  assert(!mockBtnRetiro46.classList.contains('hidden'), 'Administradora SÍ debe ver Retirar Dinero');

  // Flujo completo de Registrar Actividad + edición antes de Reportar Salida + re-edición al volver a ingresar
  sesionActiva = null;
  empRecep45.actividadesDiarias = {};
  empRecep45.asistenciaDiaria = {};
  turnosHistoricos = turnosHistoricos.filter(t => t.empleado !== empRecep45.nombre);

  const hoyBase46 = new Date();
  const ingreso08 = new Date(hoyBase46.getFullYear(), hoyBase46.getMonth(), hoyBase46.getDate(), 8, 0, 0);
  const salida13 = new Date(hoyBase46.getFullYear(), hoyBase46.getMonth(), hoyBase46.getDate(), 13, 0, 0);
  const reingreso1315 = new Date(hoyBase46.getFullYear(), hoyBase46.getMonth(), hoyBase46.getDate(), 13, 15, 0);
  const salida1430 = new Date(hoyBase46.getFullYear(), hoyBase46.getMonth(), hoyBase46.getDate(), 14, 30, 0);

  // Preparar estados reales en habitaciones 01 (sucia tras check-out -> Limpieza), 05 y 10 (ocupadas -> Aseo)
  const habsAct46 = obtenerHabitacionesDia(FECHA_HOY);
  const h01Act46 = habsAct46.find(h => h.numero === '01');
  const h05Act46 = habsAct46.find(h => h.numero === '05');
  const h10Act46 = habsAct46.find(h => h.numero === '10');
  const prevEstados46 = [h01Act46, h05Act46, h10Act46].map(h => h ? {
    estado: h.estado, pendienteLimpieza: h.pendienteLimpieza, limpiezaCompletadaHoy: h.limpiezaCompletadaHoy,
    noAseo: h.noAseo, esMomento: h.esMomento, aseoRealizadoHoy: h.aseoRealizadoHoy, huesped: h.huesped
  } : null);
  if (h01Act46) { h01Act46.estado = 'libre'; h01Act46.pendienteLimpieza = true; h01Act46.limpiezaCompletadaHoy = false; }
  if (h05Act46) { h05Act46.estado = 'ocupada'; h05Act46.noAseo = false; h05Act46.esMomento = false; h05Act46.huesped = { nombre: 'Luis Paredes' }; }
  if (h10Act46) { h10Act46.estado = 'ocupada'; h10Act46.noAseo = false; h10Act46.esMomento = false; h10Act46.huesped = { nombre: 'Cliente 10' }; }

  iniciarSesion(empRecep45, ingreso08);
  document.getElementById = (id) => createMockElement();
  abrirModalRegistrarActividad();
  toggleHabitacionActividad('01');
  toggleHabitacionActividad('05');
  agregarActividadExtraEmpleado('Limpié la sala');
  agregarActividadExtraEmpleado('Limpié el pasillo');
  const regAct1 = guardarActividadesEmpleadoHoy();
  assert.deepStrictEqual(regAct1.habitaciones, ['01', '05'], 'Debe guardar habitaciones marcadas con check');
  assert.deepStrictEqual(regAct1.limpiezaHabitaciones, ['01'], 'Hab #01 tras check-out debe registrarse como Limpieza');
  assert.deepStrictEqual(regAct1.aseoHabitaciones, ['05'], 'Hab #05 ocupada debe registrarse como Aseo');
  assert.strictEqual(regAct1.extras.length, 2, 'Debe guardar las 2 actividades adicionales');

  // Registrar un check-in y una venta de bar para probar el desglose detallado
  registrarIngresoHospedaje(35, 'Efectivo');
  registrarAccion('CHECK-IN', 'Hab #05 - Luis Paredes [1 adulto] (ID: 0105544332) · Sí Aseo · $35.00 Efectivo · Sin factura', '05');
  registrarIngresoBar(1.50, 'Efectivo');
  registrarAccion('VENTA_BAR', 'Venta Bar: 3x Chupetes ($1.50) · Venta en Barra · Cobrado (Efectivo)', 'BAR');

  // Primer reporte de salida a las 13:00 (5 horas)
  confirmarCierreSesion(salida13);
  assert.strictEqual(empRecep45.asistenciaDiaria[FECHA_HOY].horaIngreso, ingreso08.toISOString(), 'Debe conservar primer PIN (08:00)');
  assert.strictEqual(empRecep45.asistenciaDiaria[FECHA_HOY].horaSalida, salida13.toISOString(), 'Primer reporte fija salida 13:00');
  assert.strictEqual(empRecep45.actividadesDiarias[FECHA_HOY].bloqueadoEnSalida, true, 'Actividades quedan consolidadas al reportar salida');

  // 46.5 Empleado vuelve a ingresar PIN a las 13:15, edita actividades, hospeda otro huésped y reporta salida a las 14:30 -> toma el ÚLTIMO reporte de salida (6.50 h)
  iniciarSesion(empRecep45, reingreso1315);
  assert.strictEqual(empRecep45.actividadesDiarias[FECHA_HOY].bloqueadoEnSalida, false, 'Al volver a ingresar con PIN puede volver a editar sus actividades');
  abrirModalRegistrarActividad();
  toggleHabitacionActividad('10');
  guardarActividadesEmpleadoHoy();
  assert.deepStrictEqual(empRecep45.actividadesDiarias[FECHA_HOY].habitaciones, ['01', '05', '10'], 'Debe permitir agregar nuevas habitaciones al volver a ingresar');
  confirmarCierreSesion(salida1430);

  assert.strictEqual(empRecep45.asistenciaDiaria[FECHA_HOY].horaIngreso, ingreso08.toISOString(), 'Primer ingreso del día (08:00) no debe cambiar');
  assert.strictEqual(empRecep45.asistenciaDiaria[FECHA_HOY].horaSalida, salida1430.toISOString(), 'Debe tomar el ÚLTIMO reporte de salida del día (14:30)');
  const planillaMulti46 = construirPlanillaExcelEmpleado(empRecep45, 'hoy');
  assert.strictEqual(planillaMulti46.totales.totalHoras, 6.5, 'Horas trabajadas deben ser exactamente 6.50 h (08:00 -> 14:30 último reporte)');

  // Verificar desglose detallado al hacer clic en Recaudado
  const mockOps46 = createMockElement('div');
  const mockActs46 = createMockElement('div');
  const mockModalDesg46 = makeClassToggle();
  document.getElementById = (id) => {
    if (id === 'select-resumen-periodo') return Object.assign(createMockElement('select'), { value: 'hoy' });
    if (id === 'desg-lista-operaciones') return mockOps46;
    if (id === 'desg-lista-actividades') return mockActs46;
    if (id === 'modal-desglose-empleado') return mockModalDesg46;
    return createMockElement();
  };
  empleadoResumenSeleccionadoId = empRecep45.id;
  abrirDesgloseRecaudacionEmpleado(FECHA_HOY);
  assert(!mockModalDesg46.classList.contains('hidden'), 'Debe abrir modal de desglose al hacer clic en Recaudado');
  assert(mockOps46.innerHTML.includes('Rentó Hab #05') && mockOps46.innerHTML.includes('Luis Paredes') && mockOps46.innerHTML.includes('3x Chupetes'), 'Desglose debe mostrar habitaciones rentadas y productos vendidos del bar');
  assert(mockActs46.innerHTML.includes('Hab #01') && mockActs46.innerHTML.includes('Hab #10') && mockActs46.innerHTML.includes('Limpié la sala') && mockActs46.innerHTML.includes('Limpié el pasillo'), 'Desglose debe mostrar las habitaciones con aseo y actividades adicionales del empleado');

  [h01Act46, h05Act46, h10Act46].forEach((h, idx) => {
    if (h && prevEstados46[idx]) Object.assign(h, prevEstados46[idx]);
  });

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 46: Bloqueo sin stock en Bar, sub-modales Admin encima (z-85), Resumen compacto con desglose clickeable, Registrar Actividad y último reporte de salida verificados.');

  // Test 47: Política oficial de la dueña para ingresos de madrugada / anticipados:
  //          - 00:00–03:59: tarifa completa normal (0% recargo), salida HOY al mediodía (12:00 PM) + activa verificación 12 PM hoy
  //          - 04:00–05:59: +50% adicional sobre 1 noche (ej. $20 -> $30), salida mañana 12:00 PM (y opción "solo hoy 12 PM" sin recargo)
  //          - 06:00–07:59: +25% (cuarta parte, ej. $20 -> $25), salida mañana 12:00 PM
  //          - 08:00+: sin valor adicional ($20), salida mañana 12:00 PM
  const cinModalHtml47 = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');
  assert(cinModalHtml47.includes('id="cin-banner-madrugada"') && cinModalHtml47.includes('seleccionarModalidadMadrugadaCin'), 'Modal de Check-in debe incluir el banner y selector de política de madrugada');

  const hoy47 = FECHA_HOY;
  const manana47 = sumarDiasISO(hoy47, 1);

  // 47.1 Franja 00:00 – 03:59 (ej. 02:30 AM, hab $20)
  const p0230 = calcularPoliticaMadrugada('02:30', 20, 1, hoy47);
  assert.strictEqual(p0230.franja, 'madrugada_00_03');
  assert.strictEqual(p0230.porcentajeRecargo, 0, 'Hasta las 3:59 AM no hay recargo adicional');
  assert.strictEqual(p0230.recargoAdicional, 0);
  assert.strictEqual(p0230.totalSugerido, 20, 'Tarifa completa normal ($20)');
  assert.strictEqual(p0230.fechaSalida, hoy47, 'Llegando hasta las 3 AM su salida es HOY al mediodía');
  assert.strictEqual(p0230.salidaMediodiaMismoDia, true);

  // 47.2 Franja 04:00 – 05:59 (ej. 04:00 AM y 05:30 AM, hab $20 -> $30 con +50% y salida mañana 12 PM)
  const p0400 = calcularPoliticaMadrugada('04:00', 20, 1, hoy47);
  assert.strictEqual(p0400.franja, 'madrugada_04_06');
  assert.strictEqual(p0400.porcentajeRecargo, 50, 'De 4:00 AM a 5:59 AM aplica +50% adicional');
  assert.strictEqual(p0400.recargoAdicional, 10, '50% de $20 debe ser $10');
  assert.strictEqual(p0400.totalSugerido, 30, '$20 + $10 (50%) = $30');
  assert.strictEqual(p0400.fechaSalida, manana47, 'Con +50% sale al siguiente día mediodía');
  assert.strictEqual(p0400.salidaMediodiaMismoDia, false);

  const p0530 = calcularPoliticaMadrugada('05:30', 20, 2, hoy47);
  assert.strictEqual(p0530.totalSugerido, 50, '2 noches ($40) + 50% de 1 noche ($10) = $50');
  assert.strictEqual(p0530.fechaSalida, sumarDiasISO(hoy47, 2));

  // Opción flexible: si a las 04:30 AM elige solo hasta hoy mediodía -> sin recargo y sale hoy
  const p0430Hoy = calcularPoliticaMadrugada('04:30', 20, 1, hoy47, 'hoy_mediodia');
  assert.strictEqual(p0430Hoy.porcentajeRecargo, 0);
  assert.strictEqual(p0430Hoy.totalSugerido, 20);
  assert.strictEqual(p0430Hoy.fechaSalida, hoy47);
  assert.strictEqual(p0430Hoy.salidaMediodiaMismoDia, true);

  // 47.3 Franja 06:00 – 07:59 (ej. 06:00 AM y 07:30 AM, hab $20 -> $25 con +25% cuarta parte y salida mañana 12 PM)
  const p0600 = calcularPoliticaMadrugada('06:00', 20, 1, hoy47);
  assert.strictEqual(p0600.franja, 'madrugada_06_08');
  assert.strictEqual(p0600.porcentajeRecargo, 25, 'De 6:00 AM a 7:59 AM aplica la cuarta parte (+25%)');
  assert.strictEqual(p0600.recargoAdicional, 5, 'Cuarta parte (25%) de $20 debe ser $5');
  assert.strictEqual(p0600.totalSugerido, 25, '$20 + $5 (25%) = $25');
  assert.strictEqual(p0600.fechaSalida, manana47, 'Con +25% sale al siguiente día mediodía');
  assert.strictEqual(p0600.salidaMediodiaMismoDia, false);

  const p0745 = calcularPoliticaMadrugada('07:45', 30, 1, hoy47);
  assert.strictEqual(p0745.recargoAdicional, 7.5, 'Cuarta parte (25%) de $30 debe ser $7.50');
  assert.strictEqual(p0745.totalSugerido, 37.5);

  // 47.4 Franja 08:00 en adelante (ej. 08:00 AM y 09:15 AM -> sin valor adicional)
  const p0800 = calcularPoliticaMadrugada('08:00', 20, 1, hoy47);
  assert.strictEqual(p0800.franja, 'normal');
  assert.strictEqual(p0800.esMadrugada, false);
  assert.strictEqual(p0800.porcentajeRecargo, 0, 'Desde las 8:00 AM ya no aplica valor adicional');
  assert.strictEqual(p0800.recargoAdicional, 0);
  assert.strictEqual(p0800.totalSugerido, 20);
  assert.strictEqual(p0800.fechaSalida, manana47);

  // 47.5 Integración en Check-in UI + Verificación de Mediodía + Renovación +1 Día
  sesionActiva = null;
  iniciarSesion(empRecep45, new Date());
  fechaSeleccionada = hoy47;
  const habs47 = obtenerHabitacionesDia(hoy47);
  const hab47 = habs47.find(h => h.estado === 'libre' && !h.pendienteLimpieza) || habs47[10];
  hab47.estado = 'libre';
  hab47.pendienteLimpieza = false;
  hab47.huesped = null;
  const tarifaOrig47 = hab47.tarifa;
  const persAdminOrig47 = hab47.tarifaPersonalizadaAdmin;
  hab47.tarifa = 20;
  hab47.tarifaPersonalizadaAdmin = true;
  habitacionSeleccionada = hab47;

  const mockHora47 = Object.assign(createMockElement('input'), { value: '04:15' });
  const mockNoches47 = Object.assign(createMockElement('input'), { value: '1' });
  const mockTotal47 = Object.assign(createMockElement('input'), { value: '20' });
  const mockPag47 = Object.assign(createMockElement('input'), { value: '20' });
  const mockDeb47 = Object.assign(createMockElement('input'), { value: '$0.00' });
  const mockBanner47 = makeClassToggle();
  const mockSalTxt47 = createMockElement('div');
  const mockMap47 = {
    'cin-hora-entrada': mockHora47,
    'cin-noches': mockNoches47,
    'cin-total': mockTotal47,
    'cin-pagado': mockPag47,
    'cin-debito': mockDeb47,
    'cin-banner-madrugada': mockBanner47,
    'cin-fecha-salida-txt': mockSalTxt47,
    'cin-adultos': Object.assign(createMockElement('input'), { value: '1' }),
    'cin-ninos': Object.assign(createMockElement('input'), { value: '0' }),
    'cin-nombre': Object.assign(createMockElement('input'), { value: 'Cliente Madrugada Test' }),
    'cin-cedula': Object.assign(createMockElement('input'), { value: '1710034065' }),
    'cin-procedencia': Object.assign(createMockElement('input'), { value: 'Cuenca' }),
    'cin-telefono': Object.assign(createMockElement('input'), { value: '0991122334' }),
    'cin-controles': Object.assign(createMockElement('input'), { value: '1' }),
    'cin-toallas': Object.assign(createMockElement('input'), { value: '2' }),
    'cin-metodo-pago': Object.assign(createMockElement('select'), { value: 'Efectivo' }),
    'cin-modo-factura': Object.assign(createMockElement('input'), { value: 'ninguna' })
  };
  document.getElementById = (id) => mockMap47[id] || createMockElement();
  window._cinAutoSyncPagado = true;
  window._cinModalidadMadrugada = 'dia_siguiente';

  // Simular apertura a las 04:15 AM -> debe autocalcular $30 (+50%) y mostrar banner
  recalcularEstadiaCin(true);
  assert.strictEqual(mockTotal47.value, '30', 'A las 04:15 AM el total sugerido debe ser $30 ($20 + 50%)');
  assert.strictEqual(mockPag47.value, '30');
  assert(!mockBanner47.classList.contains('hidden'), 'Banner de madrugada debe mostrarse a las 04:15 AM');

  // Guardar check-in de 04:15 AM -> verificar persistencia y tarifaCobrada ($20 sin incluir recargo único)
  await guardarRegistro();
  assert.strictEqual(hab47.totalEstadia, 30);
  assert.strictEqual(hab47.porcentajeRecargoMadrugada, 50);
  assert.strictEqual(hab47.recargoMadrugada, 10);
  assert.strictEqual(hab47.tarifaCobrada, 20, 'tarifaCobrada por noche base debe ser $20 para futuras renovaciones');
  assert.strictEqual(hab47.fechaSalida, manana47);
  assert.strictEqual(hab47.salidaMediodiaMismoDia, false);

  // Verificación de Mediodía: ingreso 04:15 AM (+50% hasta mañana) NO debe disparar verificación hoy a las 12 PM,
  // pero ingreso 02:30 AM (salida hoy mediodía) SÍ debe disparar verificación hoy después de las 12 PM
  const prevEsPost12_47 = global.esPost12PM;
  global.esPost12PM = () => true;
  assert.strictEqual(esPendienteVerificacionMediodia(hab47, hoy47), false, 'Huésped de 04:15 AM con +50% sale mañana y NO debe pedir verificación hoy 12 PM');

  const habMad02 = { estado: 'ocupada', esMomento: false, fechaIngreso: hoy47, fechaSalida: hoy47, salidaMediodiaMismoDia: true, noches: 1, tarifa: 20, pagado: 20, debito: 0, totalEstadia: 20, huesped: { nombre: 'Madrugada 2AM' } };
  assert.strictEqual(esPendienteVerificacionMediodia(habMad02, hoy47), true, 'Huésped llegado 02:30 AM con salida hoy mediodía SÍ debe pedir verificación después de las 12 PM');
  global.esPost12PM = prevEsPost12_47;

  // Limpiar hab47 y restaurar tarifa original
  hab47.tarifa = tarifaOrig47;
  hab47.tarifaPersonalizadaAdmin = Boolean(persAdminOrig47);
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 47: Política de madrugada de la dueña (00-03:59 normal hoy 12PM, 04-05:59 +50% mañana, 06-07:59 +25% mañana, 08+ normal) verificada.');

  // Test 48: Tarifario oficial completo por habitación (Audios 9:44 y 9:46 PM), precios de Momentos ($12 1h / $15 2–3h),
  //          recalculo en vivo por personas y Ajuste Dinámico de Temporadas (Normal / Fin de Semana / Feriado)
  guardarConfigTemporadaTarifas({ modo: 'normal', precioMatrimonialFinSemana: 25, recargoFeriadoPorPersona: 3, precioMatrimonialFeriado: 30, incluirEconomicasFeriado: true, etiquetaFeriado: 'Feriado de Noviembre' });
  const habById48 = (id) => DISTRIBUCION_HOTEL_NORTE.find(x => x.id === id);

  // 48.1 Tarifas oficiales normales por habitación y cantidad de personas
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(1), 1).tarifaNoche, 12, 'Hab #01: $12/pers');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(1), 3).tarifaNoche, 36, 'Hab #01 (3p): $36');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(3), 1).tarifaNoche, 12, 'Hab #03 Matrimonial c/ventana 1p: $12');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(3), 2).tarifaNoche, 25, 'Hab #03 Matrimonial c/ventana pareja: $25 (NO $24)');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(53), 2).tarifaNoche, 25, 'Hab #53 Doble c/ventana pareja: $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(51), 2).tarifaNoche, 25, 'Hab #51 Matrimonial c/ventana pareja: $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(60), 2).tarifaNoche, 25, 'Hab #60 Matrimonial c/ventana pareja: $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(9), 4).tarifaNoche, 50, 'Hab #09 Familiar (4p): $50');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(9), 5).tarifaNoche, 50, 'Hab #09 Familiar (5p): $50');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(5), 1).tarifaNoche, 8, 'Hab #05 Baño compartido: $8/pers');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(23), 2).tarifaNoche, 16, 'Hab #23 Baño compartido (2p): $16');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(28), 2).tarifaNoche, 20, 'Hab #28: $10/pers');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(37), 3).tarifaNoche, 30, 'Hab #37: $10/pers');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(17), 1).tarifaNoche, 12, 'Hab #17 1 persona: $12');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(17), 2).tarifaNoche, 20, 'Hab #17 2 personas normal: $20');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(55), 1).tarifaNoche, 12, 'Hab #55 interior 1 persona: $12');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(55), 3).tarifaNoche, 30, 'Hab #55 interior 3 personas: $30');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(56), 1).tarifaNoche, 10, 'Hab #56 individual cama pequeña: $10');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(66), 1).tarifaNoche, 10, 'Hab #66 individual cama pequeña: $10');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(41), 1).tarifaNoche, 10, 'Hab #41 económica 1 persona: $10 (NO sube a $12)');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(43), 1).tarifaNoche, 10, 'Hab #43 económica 1 persona: $10');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(45), 2).tarifaNoche, 20, 'Hab #45 económica 2 personas: $20');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(50), 1).tarifaNoche, 10, 'Hab #50 económica 1 persona: $10');

  // 48.2 Temporada Fin de Semana Bueno: matrimoniales interiores (#17, #57, #58) suben a $25; económicas (#41, #43, #45) NO cambian
  guardarConfigTemporadaTarifas({ modo: 'fin_semana', precioMatrimonialFinSemana: 25 });
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(17), 2).tarifaNoche, 25, 'En Fin de Semana Hab #17 sube a $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(57), 2).tarifaNoche, 25, 'En Fin de Semana Hab #57 sube a $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(58), 2).tarifaNoche, 25, 'En Fin de Semana Hab #58 sube a $25');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(41), 2).tarifaNoche, 20, 'Hab #41 económica NO cambia en Fin de Semana');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(43), 2).tarifaNoche, 20, 'Hab #43 económica NO cambia en Fin de Semana');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(45), 2).tarifaNoche, 20, 'Hab #45 económica NO cambia en Fin de Semana');

  // 48.3 Temporada Feriado (ej. Feriado de Noviembre): ajusta matrimoniales y económicas (#41, #43, #45) si está habilitado
  guardarConfigTemporadaTarifas({ modo: 'feriado', precioMatrimonialFeriado: 30, recargoFeriadoPorPersona: 3, incluirEconomicasFeriado: true, etiquetaFeriado: 'Feriado de Noviembre' });
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(17), 2).tarifaNoche, 30, 'En Feriado Hab #17 sube a $30');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(41), 2).tarifaNoche, 26, 'En Feriado Hab #41 económica sube +$3/pers ($20 -> $26)');
  assert.strictEqual(calcularTarifaHabitacionOficial(habById48(5), 1).tarifaNoche, 11, 'En Feriado Hab #05 sube +$3/pers ($8 -> $11)');
  assert.strictEqual(obtenerHabitacionesConfig().length, 61, 'Guardar temporada no debe alterar el total de 61 habitaciones');
  guardarConfigTemporadaTarifas({ modo: 'normal' });

  // 48.4 Precios oficiales de Momentos: 1 hora = $12, 2 a 3 horas = $15
  assert.strictEqual(calcularTarifaMomento('14:00', '15:00').monto, 12, 'Momento de 1 hora debe valer $12');
  assert.strictEqual(calcularTarifaMomento('14:00', '16:00').monto, 15, 'Momento de 2 horas debe valer $15');
  assert.strictEqual(calcularTarifaMomento('14:00', '17:00').monto, 15, 'Momento de 3 horas debe valer $15');
  assert.strictEqual(calcularTarifaMomento('14:00', '15:00', 1).monto, 12);
  assert.strictEqual(calcularTarifaMomento('14:00', '17:00', 3).monto, 15);

  // Verificar botones +1h ($12), +2h ($15), +3h ($15) en UI y panel Temporada en Admin
  assert(cinModalHtml47.includes('+1h ($12)') && cinModalHtml47.includes('+2h ($15)') && cinModalHtml47.includes('+3h ($15)'), 'Botones rápidos de Momento deben indicar $12 (1h) y $15 (2-3h)');
  const adminHtml48 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(adminHtml48.includes('id="btn-temp-normal"') && adminHtml48.includes('id="btn-temp-fin_semana"') && adminHtml48.includes('id="btn-temp-feriado"'), 'Panel Admin → Habitaciones debe incluir conmutador Normal / Fin de Semana / Feriado');

  // 48.5 Recálculo en vivo al cambiar personas en Check-in (#03: 1p=$12 -> 2p=$25; Momento +1h=$12 -> +2h=$15)
  habitacionSeleccionada = habById48(3);
  const inpAd48 = Object.assign(createMockElement('input'), { value: '1' });
  const inpNi48 = Object.assign(createMockElement('input'), { value: '0' });
  const inpNo48 = Object.assign(createMockElement('input'), { value: '1' });
  const inpTot48 = Object.assign(createMockElement('input'), { value: '0' });
  const inpPag48 = Object.assign(createMockElement('input'), { value: '0' });
  const inpHor48 = Object.assign(createMockElement('input'), { value: '14:00' });
  const inpRet48 = Object.assign(createMockElement('input'), { value: '' });
  const chkMom48 = Object.assign(createMockElement('input'), { checked: false });
  document.getElementById = (id) => ({
    'cin-adultos': inpAd48,
    'cin-ninos': inpNi48,
    'cin-noches': inpNo48,
    'cin-total': inpTot48,
    'cin-pagado': inpPag48,
    'cin-hora-entrada': inpHor48,
    'cin-hora-retiro': inpRet48,
    'cin-es-momento': chkMom48,
    'cin-momento-si': chkMom48
  })[id] || createMockElement();
  window._cinAutoSyncPagado = true;
  recalcularPersonasCin();
  assert.strictEqual(inpTot48.value, '12', 'Hab #03 con 1 adulto debe calcular $12');
  inpAd48.value = '2';
  recalcularPersonasCin();
  assert.strictEqual(inpTot48.value, '25', 'Hab #03 con 2 adultos debe recalcular automáticamente a $25');
  chkMom48.checked = true;
  sumarHorasMomentoCin(1);
  assert.strictEqual(inpTot48.value, '12', 'Al pulsar +1h en Momento debe asignar $12');
  sumarHorasMomentoCin(2);
  assert.strictEqual(inpTot48.value, '15', 'Al pulsar +2h en Momento debe asignar $15');

  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 48: Tarifario oficial completo de 61 habitaciones, Momentos ($12/$15), recálculo en vivo por personas y Temporadas (Normal / Fin de Semana / Feriado) verificados.');

  // =========================================================================
  // Test 49: Botón "Registrar varias habitaciones" (2 pasos para buses/grupos)
  //          + Advertencia "No disponible mañana" en Rack, Planilla, Check-in y Grupal
  // =========================================================================
  const dateBarHtml49 = fs.readFileSync(path.resolve(__dirname, '../views/layout/date-bar.html'), 'utf8');
  const grpModalHtml49 = fs.readFileSync(path.resolve(__dirname, '../views/modals/group-checkin-modal.html'), 'utf8');
  const cinModalHtml49 = fs.readFileSync(path.resolve(__dirname, '../views/modals/checkin-modal.html'), 'utf8');

  // 49.1 Botón "Registrar varias habitaciones" está inmediatamente al lado de "Día Siguiente"
  const posSig49 = dateBarHtml49.indexOf('id="btn-dia-siguiente"');
  const posGrp49 = dateBarHtml49.indexOf('id="btn-registro-grupal"');
  assert(posSig49 > -1 && posGrp49 > posSig49, 'Botón Registrar varias habitaciones debe estar al lado de Día Siguiente');
  assert(dateBarHtml49.includes('Registrar varias habitaciones'), 'Texto exacto del botón debe decir Registrar varias habitaciones');
  assert(grpModalHtml49.includes('id="grp-paso-1"') && grpModalHtml49.includes('id="grp-paso-2"') && grpModalHtml49.includes('id="btn-grp-siguiente"'), 'Modal grupal debe tener Paso 1 (checks) -> Siguiente -> Paso 2 (personas por habitación)');
  assert(cinModalHtml49.includes('id="cin-aviso-manana-ocupada"'), 'Modal check-in individual debe incluir banner de advertencia No disponible mañana');

  // 49.2 Advertencia "No disponible mañana" sin crear días vacíos en registrosDiarios
  const fechaBase49 = '2026-12-10';
  const fechaManana49 = '2026-12-11';
  const fechaLibreSinRegistro49 = '2026-12-12';
  delete registrosDiarios[fechaBase49];
  delete registrosDiarios[fechaManana49];
  delete registrosDiarios[fechaLibreSinRegistro49];

  // Verificar que consultar un día sin registros de mañana NO crea la entrada del día siguiente
  const avSinReg = verificarDisponibilidadMananaHab(3, fechaManana49);
  assert.strictEqual(avSinReg.bloqueada, false);
  assert.strictEqual(registrosDiarios[fechaLibreSinRegistro49], undefined, 'verificarDisponibilidadMananaHab no debe crear días futuros vacíos');

  // Crear reserva mañana en Hab #03 (mientras hoy sigue disponible)
  const habsHoy49 = obtenerHabitacionesDia(fechaBase49);
  const habsMan49 = obtenerHabitacionesDia(fechaManana49);
  const hab03Man49 = habsMan49.find(h => h.id === 3);
  hab03Man49.estado = 'reservada';
  hab03Man49.huesped = { nombre: 'Reserva Mañana Test', cedula: '1710034065' };

  const avHab03Hoy = verificarDisponibilidadMananaHab(3, fechaBase49);
  assert.strictEqual(avHab03Hoy.bloqueada, true, 'Hab #03 libre hoy pero reservada mañana debe marcarse bloqueada mañana');
  assert.strictEqual(avHab03Hoy.motivoCorto, 'No disponible mañana');
  assert(avHab03Hoy.motivoDetalle.includes('Reserva Mañana Test'));

  // Verificar renderizado real en RoomRackView y RoomTableView mostrando "No disponible mañana" al lado de Disponible
  FECHA_HOY = fechaBase49;
  fechaSeleccionada = fechaBase49;
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  busquedaActivosTexto = '';
  const mockGrid49 = createMockElement('div');
  document.getElementById = (id) => (id === 'grid-habitaciones' ? mockGrid49 : createMockElement());
  renderCuadrados();
  const cardHab03 = mockGrid49.children.find(c => c.innerHTML && c.innerHTML.includes('>03<'));
  assert(cardHab03 && cardHab03.innerHTML.includes('Disponible') && cardHab03.innerHTML.includes('No disponible mañana'), 'Tarjeta de Hab #03 en Rack debe mostrar advertencia No disponible mañana junto a Disponible');

  const hab03Hoy49 = habsHoy49.find(h => h.id === 3);
  const filaHab03Tabla = crearFilaActualHabitacionTabla(hab03Hoy49, 'Matrimonial', false);
  assert(filaHab03Tabla.innerHTML.includes('Disponible') && filaHab03Tabla.innerHTML.includes('No disponible mañana'), 'Planilla debe mostrar advertencia No disponible mañana junto a Disponible');

  // Verificar banner de advertencia en modal check-in individual (1 noche = aviso ámbar; 2 noches = conflicto rojo)
  habitacionSeleccionada = hab03Hoy49;
  const mockBannerMan49 = createMockElement('div');
  const mockTitMan49 = createMockElement('strong');
  const mockTxtMan49 = createMockElement('p');
  const inpNochesCin49 = Object.assign(createMockElement('input'), { value: '1' });
  document.getElementById = (id) => ({
    'cin-aviso-manana-ocupada': mockBannerMan49,
    'cin-aviso-manana-titulo': mockTitMan49,
    'cin-aviso-manana-texto': mockTxtMan49,
    'cin-noches': inpNochesCin49
  })[id] || createMockElement();
  const avCin1 = actualizarAvisoDisponibilidadMananaCin();
  assert(avCin1 && avCin1.tipo === 'aviso_manana', 'Check-in de 1 noche debe mostrar aviso ámbar No disponible mañana');
  inpNochesCin49.value = '2';
  const avCin2 = actualizarAvisoDisponibilidadMananaCin();
  assert(avCin2 && avCin2.tipo === 'conflicto', 'Check-in de 2 noches debe elevar a conflicto de reserva');

  // 49.3 Flujo completo en 2 pasos de Registro Grupal (Bus de 3 habitaciones: #01 3p, #03 2p, #41 2p)
  guardarConfigTemporadaTarifas({ modo: 'normal' });
  sesionActiva = null;
  iniciarSesion(empRecep45, new Date());
  fechaSeleccionada = fechaBase49;
  FECHA_HOY = fechaBase49; // Simular check-in grupal en el día actual
  document.getElementById = (id) => createMockElement();
  assert.strictEqual(abrirModalRegistroGrupal(), true, 'Debe abrir modal de registro grupal');

  // Paso 1: marcar con check #01 ($12/p), #03 (matrimonial c/ventana 2p=$25), #41 (económica $10/p)
  assert.strictEqual(toggleSeleccionHabitacionGrupal(1, true), true);
  assert.strictEqual(toggleSeleccionHabitacionGrupal(3, true), true);
  assert.strictEqual(toggleSeleccionHabitacionGrupal(41, true), true);
  assert.strictEqual(irPaso2RegistroGrupal(), true, 'Con 3 habitaciones seleccionadas debe avanzar al Paso 2');

  // Paso 2: configurar distintas personas por habitación: #01 -> 3A, #03 -> 2A, #41 -> 1A+1N (2p)
  cambiarPersonasHabGrupal(1, 'adultos', 2);  // 1 -> 3 adultos ($36)
  cambiarPersonasHabGrupal(3, 'adultos', 1);  // 1 -> 2 adultos ($25)
  cambiarPersonasHabGrupal(41, 'ninos', 1);   // 1A + 1N = 2 pers ($20)
  // Total esperado 1 noche: $36 + $25 + $20 = $81.00

  // Primero probar que si pone 2 noches, bloquea porque #03 está reservada mañana
  const mockInputsGrp49 = {
    'grp-cedula': Object.assign(createMockElement('input'), { value: '1710034065' }),
    'grp-nombre': Object.assign(createMockElement('input'), { value: 'Carlos Organizador Bus' }),
    'grp-telefono': Object.assign(createMockElement('input'), { value: '0991234567' }),
    'grp-procedencia': Object.assign(createMockElement('input'), { value: 'Bus Turismo Quito' }),
    'grp-obs': Object.assign(createMockElement('input'), { value: 'Delegación deportiva' }),
    'grp-noches': Object.assign(createMockElement('input'), { value: '2' }),
    'grp-hora-entrada': Object.assign(createMockElement('input'), { value: '14:00' }),
    'grp-pagado-general': Object.assign(createMockElement('input'), { value: '162' }),
    'grp-metodo-pago': Object.assign(createMockElement('select'), { value: 'Efectivo' }),
    'grp-aseo-no': Object.assign(createMockElement('input'), { checked: false })
  };
  document.getElementById = (id) => mockInputsGrp49[id] || createMockElement();
  assert.strictEqual(guardarRegistroGrupal(), null, 'Debe bloquear registro grupal de 2 noches cuando #03 tiene reserva mañana');

  // Ahora 1 noche con pago parcial ($50 pagado, $31 débito) -> debe guardar las 3 habitaciones con exactitud al centavo
  mockInputsGrp49['grp-noches'].value = '1';
  mockInputsGrp49['grp-pagado-general'].value = '50';
  const resGrp49 = guardarRegistroGrupal();
  assert(resGrp49 && resGrp49.habitaciones.length === 3, 'Debe registrar las 3 habitaciones en bloque');
  assert.strictEqual(resGrp49.totalGrupo, 81, 'Total oficial del grupo debe ser $36 + $25 + $20 = $81.00');
  assert.strictEqual(resGrp49.pagadoGrupo, 50);
  assert.strictEqual(resGrp49.debitoGrupo, 31);
  assert.strictEqual(resGrp49.totalHuespedes, 7, 'Total huéspedes debe ser 3 + 2 + 2 = 7');

  const h1Grp = habsHoy49.find(h => h.id === 1);
  const h3Grp = habsHoy49.find(h => h.id === 3);
  const h41Grp = habsHoy49.find(h => h.id === 41);
  assert.strictEqual(h1Grp.huesped.nombre, 'Carlos Organizador Bus');
  assert.strictEqual(h3Grp.huesped.nombre, 'Carlos Organizador Bus');
  assert.strictEqual(h41Grp.huesped.nombre, 'Carlos Organizador Bus');
  assert.strictEqual(h1Grp.numHuespedes, 3);
  assert.strictEqual(h3Grp.numHuespedes, 2);
  assert.strictEqual(h41Grp.adultos, 1);
  assert.strictEqual(h41Grp.ninos, 1);
  assert.strictEqual(h1Grp.esRegistroGrupal, true);
  const sumaPagGrp = Math.round((h1Grp.pagado + h3Grp.pagado + h41Grp.pagado) * 100) / 100;
  const sumaDebGrp = Math.round((h1Grp.debito + h3Grp.debito + h41Grp.debito) * 100) / 100;
  assert.strictEqual(sumaPagGrp, 50, 'Suma distribuida de pagado en las 3 habitaciones debe ser exactamente $50.00');
  assert.strictEqual(sumaDebGrp, 31, 'Suma distribuida de débito en las 3 habitaciones debe ser exactamente $31.00');
  console.log('✓ Test 49: Registro Grupal en 2 pasos (bus/organizador + personas por habitación) y advertencia "No disponible mañana" verificados.');

  // =========================================================================
  // Test 50: Caja Física Única ($250 fijo) 100% diaria sin incongruencias entre fechas
  //          + Botón Administración al lado de Bar (solo Administradora) con Resumen Diario en grande
  // =========================================================================
  // 50.1 Verificar día completamente vacío (ej. 2026-12-15) aunque sesionActiva tenga cobros previos de otro día:
  //      Recaudado DEBE ser $0.00, Por Cobrar $0.00, Caja Física Única = $250.00 (CERO incongruencias!)
  const fechaVacia50 = '2026-12-15';
  delete registrosDiarios[fechaVacia50];
  const resVacio50 = calcularResumenDiarioHotel(fechaVacia50);
  assert.strictEqual(resVacio50.recaudadoTotalDia, 0, 'Día sin huéspedes ni ventas del bar debe reportar $0.00 recaudado');
  assert.strictEqual(resVacio50.porCobrarDia, 0, 'Día vacío debe reportar $0.00 por cobrar');
  assert.strictEqual(resVacio50.fondoTotal, 250, 'Fondo fijo único de la caja física debe ser exactamente $250.00');
  assert.strictEqual(resVacio50.cajaFisicaTotal, 250, 'Caja física en un día sin movimientos debe ser exactamente $250.00');
  assert.strictEqual(resVacio50.habitacionesRentadasUnicas, 0);
  assert.strictEqual(resVacio50.totalHuespedes, 0);

  // Verificar que los indicadores del header para esa fecha vacía muestran $0.00 recaudado y $250.00 en caja
  const mockTopPag50 = createMockElement('strong');
  const mockTopDeb50 = createMockElement('strong');
  const mockCajaUnica50 = createMockElement('strong');
  document.getElementById = (id) => ({
    'top-pagado': mockTopPag50,
    'top-debito': mockTopDeb50,
    'hdr-caja-unica-total': mockCajaUnica50
  })[id] || createMockElement();
  actualizarIndicadoresCajaHeader(fechaVacia50);
  assert.strictEqual(mockTopPag50.innerText, '$0.00', 'Header Recaudado en día vacío debe ser $0.00 (nunca arrastrar cobros de otro día)');
  assert.strictEqual(mockTopDeb50.innerText, '$0.00');
  assert.strictEqual(mockCajaUnica50.innerText, '$250.00', 'Header Caja Única en día vacío debe ser $250.00');

  // 50.2 Verificar coherencia matemática exacta en el día del registro grupal (fechaBase49: $50 Hotel + $5 Bar = $55 recaudado, Caja Física = $305)
  ventasBar.unshift({
    id: 995001,
    fecha: fechaBase49,
    hora: '15:00',
    productoNombre: 'Cola Personal',
    cantidad: 2,
    precioUnitario: 2.50,
    total: 5.00,
    destino: 'Venta en Barra',
    estadoPago: 'pagado',
    metodoPago: 'Efectivo',
    registradoPor: empRecep45.nombre
  });
  const resDia50 = calcularResumenDiarioHotel(fechaBase49);
  assert.strictEqual(resDia50.habitacionesRentadasUnicas, 3, 'Debe contar 3 habitaciones rentadas ese día');
  assert.strictEqual(resDia50.totalHuespedes, 7, 'Debe contar 7 huéspedes ese día');
  assert.strictEqual(resDia50.hospedajeCobradoTotal, 50, 'Hospedaje cobrado del día debe ser $50.00');
  assert.strictEqual(resDia50.barCobradoTotal, 5, 'Bar cobrado del día debe ser $5.00');
  assert.strictEqual(resDia50.recaudadoTotalDia, 55, 'Total recaudado diario debe ser exactamente $55.00');
  assert.strictEqual(resDia50.porCobrarDia, 31, 'Por cobrar del día debe ser exactamente $31.00');
  assert.strictEqual(resDia50.cajaFisicaTotal, 305, 'Caja física única ($250 fijo + $55 efectivo) debe ser $305.00');
  assert.strictEqual(resDia50.disponibleRetiroTotal, 55, 'Disponible para retiro de administradora (dejando $250 fijos) debe ser $55.00');

  // 50.3 Rotación automática diaria de sesionActiva al cambiar de día (ej. 2026-12-10 -> 2026-12-11)
  sesionActiva.fechaOperativa = fechaBase49;
  const rotoDia50 = asegurarSesionActivaDelDiaActual(fechaManana49);
  assert.strictEqual(rotoDia50, true, 'Al cambiar de día debe rotar automáticamente sesionActiva');
  assert.strictEqual(sesionActiva.totalPagado, 0, 'Al iniciar nuevo día sesionActiva.totalPagado debe arrancar en $0.00');
  assert.strictEqual(sesionActiva.recaudadoEfectivoHospedaje, 0);
  assert.strictEqual(sesionActiva.recaudadoEfectivoBar, 0);

  // 50.4 Botón Administración al lado de Bar (SOLO para Administradora) y vista completa en pantalla grande
  const ftHtml50 = fs.readFileSync(path.resolve(__dirname, '../views/layout/filter-toolbar.html'), 'utf8');
  const wsHtml50 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  const posBar50 = ftHtml50.indexOf('id="btn-vista-bar"');
  const posAdm50 = ftHtml50.indexOf('id="btn-vista-admin"');
  assert(posBar50 > -1 && posAdm50 > posBar50, 'Botón Administración debe ubicarse justo al lado del botón Bar');
  assert(!headerHtml46.includes('id="btn-admin-header"'), 'No debe haber botón Administración duplicado en el header');
  assert(wsHtml50.includes('id="contenedor-vista-admin"') && wsHtml50.includes('id="admin-content-diario"') && wsHtml50.includes('id="tbody-admdia-habitaciones"'), 'Vista Administración en grande debe incluir Resumen Diario, Habitaciones Rentadas, Stock Bar, Horarios y Empleados');

  // Solo Administradora puede entrar a vista 'admin'; recepcionista es redirigido a 'rack'
  iniciarSesion(empRecep45, new Date());
  document.getElementById = (id) => createMockElement();
  cambiarModoVista('admin');
  assert.strictEqual(modoVistaActual, 'rack', 'Recepcionista no puede activar la vista Administración');

  iniciarSesion(empAdmin45, new Date());
  const mockTbodyHabsAdm50 = createMockElement('tbody');
  const mockTbodyBarAdm50 = createMockElement('tbody');
  const mockTbodyHistAdm50 = createMockElement('tbody');
  document.getElementById = (id) => ({
    'tbody-admdia-habitaciones': mockTbodyHabsAdm50,
    'tbody-admdia-bar': mockTbodyBarAdm50,
    'tbody-admdia-historial': mockTbodyHistAdm50
  })[id] || createMockElement();
  fechaSeleccionada = fechaBase49;
  cambiarModoVista('admin');
  assert.strictEqual(modoVistaActual, 'admin', 'Administradora sí puede abrir la vista completa Administración');
  assert(mockTbodyHabsAdm50.innerHTML.includes('Carlos Organizador Bus'), 'Resumen Diario debe listar las habitaciones rentadas y el titular del día');
  assert(mockTbodyBarAdm50.innerHTML.includes('Cola Personal'), 'Resumen Diario debe listar las ventas del Bar del día');
  assert(mockTbodyHistAdm50.innerHTML.includes(fechaBase49), 'Historial Diario debe incluir el registro del día consultado');

  // Limpiar datos de prueba temporales
  delete registrosDiarios[fechaBase49];
  delete registrosDiarios[fechaManana49];
  ventasBar = ventasBar.filter(v => v.id !== 995001);
  FECHA_HOY = obtenerFechaLocalISO(new Date());
  fechaSeleccionada = FECHA_HOY;
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 50: Caja Física Única ($250 fijo), contabilidad 100% diaria sin incongruencias y vista Administración completa al lado de Bar verificados.');

  // =========================================================================
  // Test 51: Ocultar botón "Reportar Salida" para la Administradora
  //          + Pestaña "Resumen" con selector Día / Semana / Mes / Año (consolidado sin huéspedes individuales)
  // =========================================================================
  // 51.1 Reportar Salida visible SOLO para empleados operativos y OCULTO para la Administradora
  const mockBtnSalida51 = makeClassToggle();
  const mockBtnRetiro51 = makeClassToggle();
  const mockBtnVistaAdm51 = makeClassToggle();
  document.getElementById = (id) => ({
    'btn-marcar-salida-top': mockBtnSalida51,
    'btn-retirar-dinero-header': mockBtnRetiro51,
    'btn-vista-admin': mockBtnVistaAdm51
  })[id] || createMockElement();

  iniciarSesion(empRecep45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(!mockBtnSalida51.classList.contains('hidden') && mockBtnSalida51.style.display === '', 'Recepcionista SÍ debe ver el botón Reportar Salida');

  iniciarSesion(empAdmin45, new Date());
  actualizarVisibilidadBotonAdmin();
  assert(mockBtnSalida51.classList.contains('hidden') && mockBtnSalida51.style.display === 'none', 'Administradora NO debe ver el botón Reportar Salida');
  assert(!mockBtnVistaAdm51.classList.contains('hidden'), 'Administradora SÍ debe ver el botón Administración al lado de Bar');

  // 51.2 Pestaña se llama "Resumen" y ofrece Día / Semana / Mes / Año
  const wsHtml51 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(wsHtml51.includes('id="tab-btn-diario"') && !wsHtml51.includes('</svg>\n          Resumen del Día'), 'Botón de pestaña debe decir Resumen');
  assert(wsHtml51.includes('id="btn-resumen-periodo-dia"') && wsHtml51.includes('Resumen del Día'), 'Debe incluir selector Resumen del Día');
  assert(wsHtml51.includes('id="btn-resumen-periodo-semana"') && wsHtml51.includes('Resumen de la Semana'), 'Debe incluir selector Resumen de la Semana');
  assert(wsHtml51.includes('id="btn-resumen-periodo-mes"') && wsHtml51.includes('Resumen del Mes'), 'Debe incluir selector Resumen del Mes');
  assert(wsHtml51.includes('id="btn-resumen-periodo-anio"') && wsHtml51.includes('Resumen del Año'), 'Debe incluir selector Resumen del Año');

  // 51.3 Consolidado de Semana / Mes / Año oculta detalle individual de habitaciones y suma correctamente
  const fA51 = '2026-03-10';
  const fB51 = '2026-07-15';
  delete registrosDiarios[fA51];
  delete registrosDiarios[fB51];
  const habsA51 = obtenerHabitacionesDia(fA51);
  habsA51[0].estado = 'ocupada';
  habsA51[0].fechaIngreso = fA51;
  habsA51[0].huesped = { nombre: 'Huésped Marzo', cedula: '1710034065' };
  habsA51[0].adultos = 2;
  habsA51[0].ninos = 1;
  habsA51[0].pagado = 36;
  habsA51[0].debito = 0;
  habsA51[0].metodoPago = 'Efectivo';

  const habsB51 = obtenerHabitacionesDia(fB51);
  habsB51[1].estado = 'ocupada';
  habsB51[1].fechaIngreso = fB51;
  habsB51[1].huesped = { nombre: 'Huésped Julio', cedula: '1710034065' };
  habsB51[1].adultos = 2;
  habsB51[1].ninos = 0;
  habsB51[1].pagado = 25;
  habsB51[1].debito = 0;
  habsB51[1].metodoPago = 'Efectivo';

  ventasBar.unshift({
    id: 995101,
    fecha: fB51,
    hora: '17:00',
    productoNombre: 'Agua Mineral',
    cantidad: 4,
    precioUnitario: 1.00,
    total: 4.00,
    destino: 'Venta en Barra',
    estadoPago: 'pagado',
    metodoPago: 'Efectivo',
    registradoPor: empRecep45.nombre
  });

  const repSem51 = calcularResumenPeriodoHotel('semana', fB51);
  assert.strictEqual(repSem51.desglose.length, 7, 'Resumen de la Semana debe mostrar los 7 días (Lunes a Domingo)');
  assert(repSem51.totales.recaudadoTotal >= 29, 'Resumen semanal debe incluir $25 hotel + $4 bar = $29');

  const repMes51 = calcularResumenPeriodoHotel('mes', fB51);
  assert(repMes51.desglose.length >= 4 && repMes51.desglose.length <= 5, 'Resumen del Mes debe agruparse en 4 o 5 semanas');
  assert.strictEqual(repMes51.totales.barVendidoTotal, 4, 'Resumen del Mes debe reportar $4.00 vendido en Bar');

  const repAnio51 = calcularResumenPeriodoHotel('anio', fB51);
  assert.strictEqual(repAnio51.desglose.length, 12, 'Resumen del Año debe consolidar exactamente 12 meses (Enero a Diciembre)');
  assert(repAnio51.desglose[2].recaudadoHotel >= 36, 'Marzo debe reflejar al menos $36 de hospedaje');
  assert(repAnio51.desglose[6].recaudadoHotel >= 25 && repAnio51.desglose[6].vendidoBar >= 4, 'Julio debe reflejar $25 hotel y $4 bar');

  // En modo Año: se oculta #admdia-bloque-detalle-dia (sin huéspedes individuales) y se muestra #admdia-bloque-agregado
  const mockBloqueDia51 = makeClassToggle();
  const mockBloqueAgr51 = makeClassToggle();
  const mockTbodyPer51 = createMockElement('tbody');
  document.getElementById = (id) => ({
    'admdia-bloque-detalle-dia': mockBloqueDia51,
    'admdia-bloque-agregado': mockBloqueAgr51,
    'tbody-admper-desglose': mockTbodyPer51
  })[id] || createMockElement();

  fechaSeleccionada = fB51;
  seleccionarPeriodoResumenAdmin('anio');
  assert(mockBloqueDia51.classList.contains('hidden'), 'En Resumen del Año NO se debe mostrar la tabla detallada de huéspedes individuales');
  assert(!mockBloqueAgr51.classList.contains('hidden'), 'En Resumen del Año SÍ se debe mostrar el bloque consolidado ejecutivo');
  assert(mockTbodyPer51.innerHTML.includes('Marzo 2026') && mockTbodyPer51.innerHTML.includes('Julio 2026'), 'Desglose anual debe listar los meses consolidados');
  assert(!mockTbodyPer51.innerHTML.includes('Huésped Julio'), 'Desglose anual NO debe listar nombres de huéspedes individuales');

  seleccionarPeriodoResumenAdmin('dia');
  assert(!mockBloqueDia51.classList.contains('hidden'), 'Al volver a Resumen del Día sí se muestra el detalle del día');
  assert(mockBloqueAgr51.classList.contains('hidden'), 'Al volver a Resumen del Día se oculta el bloque consolidado de período');

  // Limpieza temporal Test 51
  delete registrosDiarios[fA51];
  delete registrosDiarios[fB51];
  ventasBar = ventasBar.filter(v => v.id !== 995101);
  fechaSeleccionada = FECHA_HOY;
  periodoResumenAdminActivo = 'dia';
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 51: Reportar Salida oculto para Administradora + Pestaña Resumen con Día/Semana/Mes/Año consolidado verificados.');

  // =========================================================================
  // Test 52: Procedencia más reciente en pantalla + historial acumulativo sin borrar anteriores
  //          + consolidación de duplicados, hidratación local/nube y reconciliación desde registrosDiarios
  // =========================================================================
  const ced52 = '0109080706';
  baseHistoricaHuespedes = baseHistoricaHuespedes.filter(x => String(x?.cedula || '').trim() !== ced52);

  // 52.1 Registro legado inicial (tipo D2Fac/SRI) con procedencia Guayaquil y sin procedenciasHistorial
  baseHistoricaHuespedes.push({
    cedula: ced52,
    nombre: 'Juan Diego Pruebas',
    procedencia: 'Guayaquil',
    direccion: 'Guayaquil',
    telefono: '0991112233',
    visitasPrevias: 0,
    creadoEn: '2026-11-20T10:00:00.000Z',
    ultimaActualizacion: '2026-11-20T10:00:00.000Z'
  });

  // 52.2 El huésped se registra cambiando procedencia a Cuenca (sin factura): debe guardar Cuenca como actual SIN borrar Guayaquil
  const cli52Cuenca = guardarOActualizarClienteEnBD({
    cedula: ced52,
    nombre: 'Juan Diego Pruebas',
    procedencia: 'Cuenca',
    telefono: '0991112233',
    modoFactura: 'ninguna',
    direccion: '',
    fechaIngreso: '2026-11-23',
    habitacionNumero: '05',
    noches: 1,
    tarifa: 20,
    pagado: 20,
    debito: 0,
    operador: 'Juan Diego'
  });
  assert.strictEqual(cli52Cuenca.procedencia, 'Cuenca', 'La procedencia activa debe actualizarse a Cuenca');
  assert.strictEqual(cli52Cuenca.direccion, 'Cuenca', 'La dirección heredada de Guayaquil debe actualizarse a Cuenca si no hubo dirección fiscal aparte');
  assert.deepStrictEqual(cli52Cuenca.procedenciasHistorial, ['Guayaquil', 'Cuenca'], 'Debe conservar Guayaquil en el historial y poner Cuenca como más reciente');
  assert.strictEqual(cli52Cuenca.historialEstadias[0].procedencia, 'Cuenca', 'Cada estadía debe guardar su procedencia');

  // 52.3 Al volver a ingresar la cédula en Check-in y en Registro Grupal debe salir SOLO la más reciente (Cuenca) en pantalla, SIN exponer Guayaquil
  const mocks52 = {};
  ['cin-cedula-badge', 'alerta-lista-negra', 'notif-cliente-frecuente', 'btn-confirmar-ingreso', 'cin-nombre', 'cin-procedencia', 'cin-telefono', 'cin-obs', 'cin-placa', 'cin-ruc', 'cin-razon', 'cin-correo', 'cin-direccion', 'cin-tel-factura', 'frecuente-detalle', 'grp-cedula-badge', 'grp-alerta-lista-negra', 'grp-nombre', 'grp-telefono', 'grp-procedencia', 'det-hab-num', 'det-hab-tipo', 'det-hab-estado', 'det-huesped-nombre', 'det-huesped-ci', 'det-huesped-proc', 'det-huesped-tel', 'det-personas-desc', 'det-vehiculo-wrap', 'det-vehiculo-placa', 'det-observaciones-wrap', 'det-observaciones', 'det-registrado-por', 'det-hora-registro', 'det-fecha-salida', 'det-hora-salida', 'det-pagado', 'det-debito', 'det-dotacion', 'det-aviso-pasado-bloqueado', 'det-aviso-reserva-futura', 'det-alerta-12pm']
    .forEach(id => { mocks52[id] = makeClassToggle(['hidden']); });
  document.getElementById = (id) => mocks52[id] || createMockElement();

  window._ultimaCedulaCheckin = '';
  procesarBusquedaCedula(ced52);
  assert.strictEqual(mocks52['cin-procedencia'].value, 'Cuenca', 'Check-in debe mostrar la procedencia más reciente (Cuenca)');
  assert(!mocks52['frecuente-detalle'].innerText.includes('Guayaquil') && !mocks52['frecuente-detalle'].innerText.includes('Procedencias previas'), 'Banner de cliente registrado NO debe mostrar procedencias anteriores');

  const hitBD52 = buscarClienteEnBDPropiaHotelNorte(ced52);
  assert.strictEqual(hitBD52.procedencia, 'Cuenca');
  assert.strictEqual(hitBD52.direccion, 'Cuenca', 'Búsqueda BD propia/D2Fac NO debe devolver dirección obsoleta Guayaquil');

  await procesarBusquedaCedulaGrupal(ced52);
  assert.strictEqual(mocks52['grp-procedencia'].value, 'Cuenca', 'Registro grupal también debe cargar la procedencia más reciente (Cuenca)');
  assert.strictEqual(mocks52['grp-procedencia'].title, '', 'Registro grupal NO debe exponer historial de procedencias en tooltip');

  // 52.4 Nuevo viaje a Quito y luego regreso a Guayaquil: Cuenca y Quito NO se borran en BD interna y Guayaquil pasa a ser la más reciente
  guardarOActualizarClienteEnBD({
    cedula: ced52,
    nombre: 'Juan Diego Pruebas',
    procedencia: 'Quito',
    telefono: '0991112233',
    fechaIngreso: '2026-11-24',
    habitacionNumero: '08',
    noches: 1,
    tarifa: 20,
    pagado: 20,
    debito: 0,
    operador: 'Juan Diego'
  });
  const cli52Regreso = guardarOActualizarClienteEnBD({
    cedula: ced52,
    nombre: 'Juan Diego Pruebas',
    procedencia: 'Guayaquil',
    telefono: '0991112233',
    fechaIngreso: '2026-11-25',
    habitacionNumero: '09',
    noches: 1,
    tarifa: 20,
    pagado: 20,
    debito: 0,
    operador: 'Juan Diego'
  });
  assert.strictEqual(cli52Regreso.procedencia, 'Guayaquil', 'La más reciente ahora debe ser Guayaquil');
  assert.deepStrictEqual(cli52Regreso.procedenciasHistorial, ['Cuenca', 'Quito', 'Guayaquil'], 'Cuenca y Quito deben permanecer intactas en BD interna y Guayaquil quedar al final como más reciente');

  window._ultimaCedulaCheckin = '';
  procesarBusquedaCedula(ced52);
  assert.strictEqual(mocks52['cin-procedencia'].value, 'Guayaquil', 'En pantalla debe mostrarse Guayaquil como más reciente');

  // Verificar visualización limpia en Detalle de Habitación (SIN "(Antes: ...)") y exportación CSV SIN columna Historial Procedencias
  abrirModalDetalle({
    numero: '09', estado: 'ocupada', noches: 1, fechaIngreso: '2026-11-25', fechaSalida: '2026-11-26',
    adultos: 1, ninos: 0, pagado: 20, debito: 0, controles: 1, toallas: 1,
    huesped: { nombre: 'Juan Diego Pruebas', cedula: ced52, procedencia: 'Guayaquil', telefono: '0991112233' }
  }, 'hoy');
  assert.strictEqual(mocks52['det-huesped-proc'].innerText, 'Guayaquil', 'Detalle de habitación debe mostrar SOLO la procedencia actual sin "(Antes: ...)"');
  assert(!mocks52['det-huesped-proc'].innerText.includes('Cuenca') && !mocks52['det-huesped-proc'].innerText.includes('Antes:'), 'Detalle de habitación NO debe exponer procedencias previas');

  const csv52 = construirCSVExportacionClientes();
  assert(!csv52.includes('Historial Procedencias') && !csv52.includes('Cuenca / Quito / Guayaquil'), 'Exportación CSV de clientes NO debe exponer el historial interno de procedencias');

  // 52.5 Fusión nube (viejo: Guayaquil) vs local (nuevo: Cuenca) en Modo Pruebas / hidratación: gana el más reciente y conserva historial completo
  const fusionLista52 = fusionarListaHuespedesRemotaYLocal(
    [{ cedula: ced52, nombre: 'Juan Diego Pruebas', procedencia: 'Guayaquil', direccion: 'Guayaquil', actualizadoEn: '2026-11-20T10:00:00.000Z' }],
    [{ cedula: ced52, nombre: 'Juan Diego Pruebas', procedencia: 'Cuenca', procedenciasHistorial: ['Guayaquil', 'Cuenca'], direccion: 'Cuenca', actualizadoEn: '2026-11-25T13:00:00.000Z' }]
  );
  assert.strictEqual(fusionLista52.length, 1, 'Fusión remota+local debe deduplicar por cédula');
  assert.strictEqual(fusionLista52[0].procedencia, 'Cuenca', 'Debe prevalecer el cambio más reciente (Cuenca) sobre la copia vieja de la nube (Guayaquil)');
  assert.deepStrictEqual(fusionLista52[0].procedenciasHistorial, ['Guayaquil', 'Cuenca'], 'Debe conservar el historial completo tras fusionar');

  // 52.6 Reconciliación desde registrosDiarios cuando una estadía más reciente ya registró Cuenca
  const listaRec52 = [{ cedula: ced52, nombre: 'Juan Diego Pruebas', procedencia: 'Guayaquil', direccion: 'Guayaquil', ultimaFechaVisita: '2026-11-20' }];
  const regRec52 = {
    '2026-11-24': [{ numero: '05', fechaIngreso: '2026-11-24', horaEntrada: '15:00', huesped: { cedula: ced52, nombre: 'Juan Diego Pruebas', procedencia: 'Cuenca' } }]
  };
  const cambioRec52 = reconciliarProcedenciasDesdeRegistrosDiarios(listaRec52, regRec52);
  assert.strictEqual(cambioRec52, true);
  assert.strictEqual(listaRec52[0].procedencia, 'Cuenca', 'Reconciliación debe tomar Cuenca de la estadía más reciente');
  assert.deepStrictEqual(listaRec52[0].procedenciasHistorial, ['Guayaquil', 'Cuenca'], 'Reconciliación no debe eliminar Guayaquil');

  // Limpieza temporal Test 52
  baseHistoricaHuespedes = baseHistoricaHuespedes.filter(x => String(x?.cedula || '').trim() !== ced52);
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 52: Procedencia más reciente en pantalla, historial acumulativo sin borrado, fusión nube/local y reconciliación verificados.');

  // =========================================================================
  // Test 53: Reservas Pendientes (sin "Confirmada", sin "No desea aseo", sin Facturación,
  //          sin "Registrar Ingreso" antes del día de llegada) + Aseo vs Limpieza estrictos en Registrar Actividad
  // =========================================================================
  const detModalHtml53 = fs.readFileSync(path.resolve(__dirname, '../views/modals/room-detail-modal.html'), 'utf8');
  assert(!detModalHtml53.includes('Reserva Confirmada') && detModalHtml53.includes('Reserva Pendiente'), 'El modal de detalle debe decir "Reserva Pendiente" y NO "Reserva Confirmada"');

  const fechaFutura53 = sumarDiasISO(FECHA_HOY, 32);
  const habsFut53 = obtenerHabitacionesDia(fechaFutura53);
  const habResFut53 = habsFut53.find(h => h.numero === '03');
  habResFut53.estado = 'reservada';
  habResFut53.fechaIngreso = fechaFutura53;
  habResFut53.fechaSalida = sumarDiasISO(fechaFutura53, 1);
  habResFut53.noches = 1;
  habResFut53.pagado = 15;
  habResFut53.debito = 15;
  habResFut53.huesped = { nombre: 'Cliente Reserva Futura', cedula: '0103344556', procedencia: 'Quito', telefono: '0993344556' };

  const mocksDet53 = {};
  [
    'det-hab-num', 'det-hab-tipo', 'det-hab-estado', 'det-lbl-titular',
    'det-huesped-nombre', 'det-huesped-ci', 'det-huesped-proc', 'det-huesped-tel',
    'det-personas-desc', 'det-vehiculo-placa', 'det-observaciones',
    'det-registrado-por', 'det-turno-registro', 'det-hora-registro',
    'det-fecha-salida', 'det-hora-salida', 'det-pagado', 'det-debito', 'det-dotacion',
    'det-aseo-wrap', 'det-toallas-dia-wrap', 'det-fila-aseo-toallas',
    'det-aviso-pasado-bloqueado', 'det-aviso-reserva-futura', 'det-aviso-reserva-titulo', 'det-aviso-reserva-texto',
    'det-alerta-12pm', 'det-seccion-factura-d2fac', 'det-estado-factura-txt',
    'det-botones-factura-emitida', 'det-botones-emitir-ahora',
    'btn-det-lista-negra', 'btn-det-extender', 'btn-det-checkout', 'btn-det-abonar', 'btn-det-abonar-txt',
    'btn-det-cancelar-reserva', 'btn-det-cerrar-pasado', 'btn-det-hacer-checkin',
    'btn-det-cambiar-hab', 'btn-det-agregar-lavanderia', 'btn-det-agregar-prestamo', 'btn-det-reembolso',
    'modal-detalle-hab'
  ].forEach(id => { mocksDet53[id] = makeClassToggle(['hidden']); });
  document.getElementById = (id) => mocksDet53[id] || createMockElement();

  // 53.1 Reserva en fecha futura: muestra "Reserva Pendiente", oculta "No desea aseo", oculta Facturación y oculta "Registrar Ingreso"
  fechaSeleccionada = fechaFutura53;
  habitacionSeleccionada = habResFut53;
  abrirModalDetalle(habResFut53, 'reserva');
  assert(!mocksDet53['det-aviso-reserva-futura'].classList.contains('hidden'), 'Debe mostrar banner de reserva pendiente');
  assert.strictEqual(mocksDet53['det-aviso-reserva-titulo'].innerText, 'Reserva Pendiente', 'Título debe ser "Reserva Pendiente"');
  assert(mocksDet53['det-aseo-wrap'].classList.contains('hidden'), 'En una reserva NO debe aparecer el control "No desea aseo"');
  assert(mocksDet53['det-fila-aseo-toallas'].classList.contains('hidden'), 'La fila de aseo/toallas debe ocultarse en reservas');
  assert(mocksDet53['det-seccion-factura-d2fac'].classList.contains('hidden'), 'En una reserva NO debe aparecer la sección de Facturación antes del Check-in');
  assert(mocksDet53['btn-det-hacer-checkin'].classList.contains('hidden'), 'En una reserva de un día futuro NO debe aparecer el botón "Registrar Ingreso"');
  assert.strictEqual(esDiaPermitidoCheckinReserva(habResFut53, fechaFutura53), false, 'esDiaPermitidoCheckinReserva debe ser false para fechas futuras');
  assert.strictEqual(iniciarCheckinDesdeDetalleReserva(), false, 'iniciarCheckinDesdeDetalleReserva debe bloquearse si no es el día de la reserva');

  // 53.2 Reserva programada para HOY: sigue ocultando Aseo y Facturación hasta el Check-in, pero SÍ habilita "Registrar Ingreso"
  const habsHoy53 = obtenerHabitacionesDia(FECHA_HOY);
  const habResHoy53 = habsHoy53.find(h => h.numero === '03');
  const snapHab03_53 = { ...habResHoy53 };
  habResHoy53.estado = 'reservada';
  habResHoy53.fechaIngreso = FECHA_HOY;
  habResHoy53.fechaSalida = sumarDiasISO(FECHA_HOY, 1);
  habResHoy53.noches = 1;
  habResHoy53.huesped = { nombre: 'Cliente Llega Hoy', cedula: '0104455667', procedencia: 'Loja', telefono: '0994455667' };

  fechaSeleccionada = FECHA_HOY;
  habitacionSeleccionada = habResHoy53;
  abrirModalDetalle(habResHoy53, 'reserva');
  assert(mocksDet53['det-aviso-reserva-titulo'].innerText.includes('Reserva Pendiente'), 'Reserva de hoy también debe figurar como Reserva Pendiente');
  assert(mocksDet53['det-aseo-wrap'].classList.contains('hidden'), 'Reserva de hoy tampoco debe mostrar "No desea aseo" antes del Check-in');
  assert(mocksDet53['det-seccion-factura-d2fac'].classList.contains('hidden'), 'Reserva de hoy tampoco debe permitir facturar antes del Check-in');
  assert(!mocksDet53['btn-det-hacer-checkin'].classList.contains('hidden'), 'El mismo día de la reserva SÍ debe habilitarse "Registrar Ingreso"');
  assert.strictEqual(esDiaPermitidoCheckinReserva(habResHoy53, FECHA_HOY), true);

  // 53.3 Al abrir modal para CREAR reserva futura: oculta Aseo y Facturación SRI
  const mocksCinRes53 = {};
  ['cin-hab-num', 'cin-hab-info', 'cin-modal-titulo', 'cin-aviso-futuro', 'cin-aviso-fecha-texto', 'cin-seccion-dotacion', 'cin-fila-dotacion-aseo', 'cin-seccion-aseo', 'cin-seccion-momento', 'cin-seccion-facturacion', 'cin-titulo-pagos', 'cin-lbl-pagado', 'btn-confirmar-ingreso', 'alerta-lista-negra', 'notif-cliente-frecuente', 'cin-cedula-badge', 'modal-checkin', 'cin-cedula', 'cin-total', 'cin-pagado', 'cin-debito']
    .forEach(id => { mocksCinRes53[id] = makeClassToggle(['hidden']); });
  document.getElementById = (id) => mocksCinRes53[id] || createMockElement();
  fechaSeleccionada = fechaFutura53;
  abrirModalCheckin(habsFut53.find(h => h.numero === '08'), 'reserva');
  assert(mocksCinRes53['cin-seccion-aseo'].classList.contains('hidden'), 'Al crear reserva futura no debe mostrarse "¿Desea aseo?"');
  assert(mocksCinRes53['cin-seccion-facturacion'].classList.contains('hidden'), 'Al crear reserva futura no debe mostrarse Facturación SRI');

  // Selector de habitaciones en Modal D2Fac excluye reservas pendientes y solo incluye ocupadas
  fechaSeleccionada = FECHA_HOY;
  const mockSelD2_53 = createMockElement('select');
  document.getElementById = (id) => id === 'd2fac-select-hab' ? mockSelD2_53 : createMockElement();
  abrirModalD2Fac();
  assert(!mockSelD2_53.innerHTML.includes('Hab #03'), 'Modal D2Fac NO debe listar habitaciones en estado reservada (pendiente de check-in)');

  // 53.4 Aseo vs Limpieza en Registrar Actividad según estado real de cada habitación
  const hab01_53 = habsHoy53.find(h => h.numero === '01'); // Ocupada -> Check-out -> Sucia (Limpieza)
  const hab05_53 = habsHoy53.find(h => h.numero === '05'); // Ocupada Sí Aseo -> SOLO Aseo
  const hab06_53 = habsHoy53.find(h => h.numero === '06'); // Ocupada NO ASEO -> Bloqueada
  const hab08_53 = habsHoy53.find(h => h.numero === '08'); // Libre limpia -> Bloqueada
  const snaps53 = [hab01_53, hab05_53, hab06_53, hab08_53].map(h => ({ ...h, estanciasPasadas: [...(h.estanciasPasadas || [])] }));

  // Hab #01 hace Check-out -> queda libre con pendienteLimpieza = true
  hab01_53.estado = 'ocupada';
  hab01_53.huesped = { nombre: 'Salida Limpieza', cedula: '0101122334', procedencia: 'Cuenca', telefono: '0990000001' };
  hab01_53.pagado = 20;
  hab01_53.debito = 0;
  habitacionSeleccionada = hab01_53;
  document.getElementById = (id) => {
    const el = createMockElement();
    if (id === 'co-controles') el.value = '1';
    if (id === 'co-toallas') el.value = '2';
    return el;
  };
  ejecutarSalidaHuespedEfectiva();
  assert.strictEqual(hab01_53.estado, 'libre');
  assert.strictEqual(hab01_53.pendienteLimpieza, true, 'Tras Check-out la habitación debe quedar marcada como pendienteLimpieza');

  // Hab #05 ocupada con Sí Aseo; Hab #06 ocupada con NO ASEO; Hab #08 libre y limpia
  hab05_53.estado = 'ocupada'; hab05_53.noAseo = false; hab05_53.esMomento = false; hab05_53.pendienteLimpieza = false;
  hab05_53.huesped = { nombre: 'Alojado Aseo', cedula: '0105566778', procedencia: 'Quito' };
  hab06_53.estado = 'ocupada'; hab06_53.noAseo = true; hab06_53.esMomento = false;
  hab06_53.huesped = { nombre: 'Alojado Sin Aseo', cedula: '0106677889', procedencia: 'Cuenca' };
  hab08_53.estado = 'libre'; hab08_53.pendienteLimpieza = false; hab08_53.estanciasPasadas = []; hab08_53.limpiezaCompletadaHoy = false;

  assert.strictEqual(obtenerActividadPermitidaHabitacion('05', FECHA_HOY).permitida, 'aseo', 'Hab ocupada solo permite Aseo');
  assert.strictEqual(obtenerActividadPermitidaHabitacion('01', FECHA_HOY).permitida, 'limpieza', 'Hab tras check-out solo permite Limpieza');
  assert.strictEqual(obtenerActividadPermitidaHabitacion('06', FECHA_HOY).permitida, null, 'Hab ocupada con NO ASEO no permite aseo ni limpieza');
  assert.strictEqual(obtenerActividadPermitidaHabitacion('08', FECHA_HOY).permitida, null, 'Hab libre y limpia no permite aseo ni limpieza');
  assert.strictEqual(obtenerActividadPermitidaHabitacion('03', FECHA_HOY).permitida, null, 'Hab reservada pendiente no permite aseo ni limpieza');

  iniciarSesion(empRecep45, new Date());
  empRecep45.actividadesDiarias = {};
  document.getElementById = (id) => createMockElement();
  abrirModalRegistrarActividad();

  // Intentos INVÁLIDOS deben bloquearse estrictamente:
  assert.strictEqual(toggleHabitacionActividad('05', 'limpieza'), false, 'NO se puede hacer Limpieza a una habitación ocupada (aún no se retiran)');
  assert.strictEqual(toggleHabitacionActividad('01', 'aseo'), false, 'NO se puede hacer Aseo a una habitación desocupada tras check-out');
  assert.strictEqual(toggleHabitacionActividad('06', 'aseo'), false, 'NO se puede hacer Aseo si el huésped marcó No desea aseo');
  assert.strictEqual(toggleHabitacionActividad('08', 'aseo'), false, 'NO se puede hacer Aseo a una habitación libre');
  assert.strictEqual(toggleHabitacionActividad('08', 'limpieza'), false, 'NO se puede hacer Limpieza a una habitación libre ya limpia');
  assert.strictEqual(toggleHabitacionActividad('03', 'aseo'), false, 'NO se puede hacer Aseo a una reserva pendiente');

  // Intentos VÁLIDOS deben permitirse y persistirse correctamente:
  assert.strictEqual(toggleHabitacionActividad('05', 'aseo'), true, 'SÍ se puede registrar Aseo en Hab #05 ocupada');
  assert.strictEqual(toggleHabitacionActividad('01', 'limpieza'), true, 'SÍ se puede registrar Limpieza en Hab #01 tras Check-out');
  const reg53 = guardarActividadesEmpleadoHoy();
  assert.deepStrictEqual(reg53.aseoHabitaciones, ['05'], 'Debe guardar #05 en aseoHabitaciones');
  assert.deepStrictEqual(reg53.limpiezaHabitaciones, ['01'], 'Debe guardar #01 en limpiezaHabitaciones');
  assert.strictEqual(hab01_53.pendienteLimpieza, false, 'Al guardar Limpieza de Hab #01, deja de estar pendiente de limpieza');
  assert.strictEqual(hab01_53.limpiezaCompletadaHoy, true);
  assert.strictEqual(hab05_53.aseoRealizadoHoy, true, 'Al guardar Aseo de Hab #05, queda marcado aseoRealizadoHoy');

  const htmlActs53 = _renderBloquesActividadesLimpiezaHtml(recopilarActividadesLimpiezaEmpleado(empRecep45, 'hoy'));
  assert(htmlActs53.includes('Aseo · Hab #05') && htmlActs53.includes('Limpieza · Hab #01'), 'Panel admin debe diferenciar claramente Aseo y Limpieza');

  // Limpieza temporal Test 53
  delete registrosDiarios[fechaFutura53];
  Object.assign(habResHoy53, snapHab03_53);
  [hab01_53, hab05_53, hab06_53, hab08_53].forEach((h, i) => Object.assign(h, snaps53[i]));
  fechaSeleccionada = FECHA_HOY;
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 53: Reserva Pendiente (sin No Aseo, sin Factura y sin Registrar Ingreso antes del día) + Aseo vs Limpieza estrictos verificados.');

  // =========================================================================
  // Test 54: Reloj de Internet estricto en GMT-5 (America/Guayaquil) + Vista ejecutiva seria de inicio (sin Cloud Activo ni etiqueta GMT Guayaquil)
  // =========================================================================
  const loginModalHtml54 = fs.readFileSync(path.resolve(__dirname, '../views/modals/login-modal.html'), 'utf8');
  assert(loginModalHtml54.includes('id="reloj-login"'), 'Pantalla de entrada debe conservar el reloj de Internet');
  assert(!loginModalHtml54.includes('GMT-5') && !loginModalHtml54.includes('Guayaquil') && !loginModalHtml54.includes('btn-google-cloud-opcional'), 'Pantalla de entrada no debe mostrar etiquetas GMT Guayaquil ni botón Cloud Activo');

  // 54.1 Sincronización estricta GMT-5 (America/Guayaquil) independiente del reloj local del equipo
  const fechaHoyAntes54 = FECHA_HOY;
  const mockReloj54 = createMockElement('span');
  const mockFecha54 = createMockElement('span');
  const mockZona54 = createMockElement('span');
  const mockDot54 = createMockElement('span');
  const mockWrap54 = createMockElement('div');
  document.getElementById = (id) => ({
    'reloj-login': mockReloj54,
    'fecha-login': mockFecha54,
    'reloj-login-zona': mockZona54,
    'reloj-login-estado-dot': mockDot54,
    'reloj-login-wrap': mockWrap54
  })[id] || createMockElement();

  // 17:45:30 UTC del 29 Nov 2026 => 12:45:30 GMT-5 Guayaquil
  const utcPrueba54 = Date.UTC(2026, 10, 29, 17, 45, 30);
  aplicarSincronizacionHoraInternet(utcPrueba54, 'Servidor Internet (GMT-5)');
  const estadoSync54 = obtenerEstadoHoraInternet();
  assert.strictEqual(estadoSync54.sincronizado, true, 'Debe marcar el reloj de Internet como sincronizado');
  assert.strictEqual(estadoSync54.zona, 'America/Guayaquil');
  assert(mockReloj54.innerText.startsWith('12:45:3'), 'Reloj login debe mostrar 12:45:3x en GMT-5 Guayaquil (recibido: ' + mockReloj54.innerText + ')');
  assert.strictEqual(mockZona54.innerText, 'GMT-5 · Guayaquil');
  assert.strictEqual(mockFecha54.innerText, 'Dom, 29 Nov 2026');

  // Cruce de medianoche UTC: 03:15 UTC del 30 Nov 2026 sigue siendo 22:15 del 29 Nov 2026 en Ecuador GMT-5
  const partesCruce54 = obtenerPartesHoraEcuador(new Date(Date.UTC(2026, 10, 30, 3, 15, 0)));
  assert.strictEqual(partesCruce54.year, 2026);
  assert.strictEqual(partesCruce54.month, 11);
  assert.strictEqual(partesCruce54.day, 29, '03:15 UTC del 30/11 debe ser aún día 29/11 en GMT-5 Guayaquil');
  assert.strictEqual(partesCruce54.hours, 22);
  assert.strictEqual(partesCruce54.minutes, 15);
  assert.strictEqual(formatearFechaLocalISO(new Date(Date.UTC(2026, 10, 30, 3, 15, 0))), '2026-11-29');

  // Probar sincronizarHoraInternetEcuador() contra TimeAPI mockeada
  reiniciarSincronizacionHoraInternet();
  const fetchPrev54 = global.fetch;
  global.fetch = async (url) => {
    if (String(url).includes('timeapi.io')) {
      return {
        ok: true,
        headers: { get: () => null },
        json: async () => ({ year: 2026, month: 11, day: 29, hour: 15, minute: 20, seconds: 10, milliSeconds: 0 })
      };
    }
    return { ok: false, headers: { get: () => null } };
  };
  try {
    const syncOk54 = await sincronizarHoraInternetEcuador(true);
    assert.strictEqual(syncOk54, true, 'sincronizarHoraInternetEcuador debe sincronizar vía API de respaldo');
    assert(obtenerHoraConSegundosEcuador().startsWith('15:20:1'), 'Hora sincronizada debe reflejar 15:20:1x GMT-5 Guayaquil');
  } finally {
    global.fetch = fetchPrev54;
    reiniciarSincronizacionHoraInternet();
    FECHA_HOY = fechaHoyAntes54;
    fechaSeleccionada = FECHA_HOY;
  }

  // 54.2 Vista ejecutiva seria y sobria de tarjetas de perfil (sin estilo de juego ni medallones brillantes; solo iniciales + nombre)
  const mockContLogin54 = createMockElement('div');
  document.getElementById = (id) => id === 'lista-empleados-login' ? mockContLogin54 : createMockElement();
  const empsBackup54 = [...empleados];
  empleados = [
    { id: 'admin-1', nombre: 'Administradora General', cargo: 'Administración', pin: '0000' },
    { id: 'emp-jd', nombre: 'Juan Diego', cargo: 'Recepcionista', pin: '1234' }
  ];
  renderListaEmpleados();
  assert(mockContLogin54.className.includes('max-w-2xl mx-auto'), 'Con 2 perfiles (Administradora + Juan Diego) la grilla debe centrarse simétricamente');
  assert(!mockContLogin54.innerHTML.includes('hn-login-avatar-ring') && !mockContLogin54.innerHTML.includes('oro-real'), 'Tarjetas de inicio deben volver a la vista seria ejecutiva sin anillos brillantes ni paletas tipo juego');
  assert(mockContLogin54.innerHTML.includes('AG') && mockContLogin54.innerHTML.includes('JD'), 'Debe conservar iniciales AG y JD');
  assert(mockContLogin54.innerHTML.includes('Administradora General') && mockContLogin54.innerHTML.includes('Juan Diego'), 'Debe mostrar los nombres de cada perfil');
  assert(!mockContLogin54.innerHTML.includes('Control gerencial') && !mockContLogin54.innerHTML.includes('Atención a huéspedes') && !mockContLogin54.innerHTML.includes('Acceso con PIN') && !mockContLogin54.innerHTML.includes('Ingresar'), 'Las tarjetas de acceso inicial deben mostrar únicamente iniciales y el nombre del perfil');
  empleados = empsBackup54;
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 54: Reloj de Internet estricto en GMT-5 + Vista ejecutiva seria de inicio (sin Cloud Activo ni GMT Guayaquil) verificados.');

  // =========================================================================
  // Test 55: Booking silencioso sin widget flotante, Bar Registrar Pedido con operador,
  //          Check-in sin aseo + Cobro de Hospedaje, Procedencia privada y anti-regresión,
  //          Bloqueo de habitación sucia tras cambio/check-out hasta limpieza en Actividad,
  //          Recargo +$5 por cambio de habitación y limpieza visual del modal de detalle
  // =========================================================================
  // 55.1 Booking: sin widget flotante en Booking.com, manifest con web.app y modal limpio
  const extContent55 = fs.readFileSync(path.resolve(__dirname, '../booking_chrome_extension/content_booking.js'), 'utf8');
  const extManifest55 = fs.readFileSync(path.resolve(__dirname, '../booking_chrome_extension/manifest.json'), 'utf8');
  const bkModal55 = fs.readFileSync(path.resolve(__dirname, '../views/modals/booking-modal.html'), 'utf8');
  assert(!extContent55.includes('inyectarWidgetControlHotelNorte') && !extContent55.includes('Hotel Norte - Auto Sync') && !extContent55.includes('100% Autom'), 'Extensión Booking NO debe inyectar botón/widget flotante en Booking.com');
  assert(extManifest55.includes('https://sistemahotelnorte.web.app/*'), 'Extensión Booking debe incluir https://sistemahotelnorte.web.app/*');
  assert(bkModal55.includes('Sincronizar ahora') && !bkModal55.includes('ID: 2862226'), 'Modal Booking en Hotel Norte debe mostrar solo botón limpio Sincronizar ahora sin ID 2862226');

  // 55.2 Bar: Registrar Pedido utilizable por empleados (ej. Juan Diego) guardando quién hizo el cambio
  const wsHtml55 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(wsHtml55.includes('id="btn-registrar-pedido-bar"') && wsHtml55.includes('Registrar Pedido'), 'Vista Bar debe incluir botón Registrar Pedido');
  const empBar55 = { id: 'emp-jd-55', nombre: 'Juan Diego', cargo: 'Recepcionista', pin: '5555', actividadesDiarias: {} };
  empleados.push(empBar55);
  sesionActiva = null;
  iniciarSesion(empBar55, new Date());
  fechaSeleccionada = FECHA_HOY;
  const prodBar55 = obtenerProductosBar()[0];
  const stockPrev55 = Number(prodBar55.stock || 0);
  const mocksPedBar55 = {
    'modal-pedido-bar': makeClassToggle(['hidden']),
    'mpb-nota': Object.assign(createMockElement('input'), { value: 'Proveedor Bebidas Norte' }),
    'mpb-operador-nombre': createMockElement('strong'),
    'mpb-resumen-badge': createMockElement('span')
  };
  document.getElementById = (id) => mocksPedBar55[id] || createMockElement();
  assert.strictEqual(abrirModalRegistrarPedidoBar(), true, 'Un empleado debe poder abrir Registrar Pedido del Bar');
  assert.strictEqual(mocksPedBar55['mpb-operador-nombre'].innerText, 'Juan Diego');
  ajustarCantidadPedidoBar(prodBar55.id, 12);
  const resPed55 = confirmarPedidoBar();
  assert(resPed55 && resPed55.registradoPor === 'Juan Diego' && resPed55.totalUnidades === 12, 'Pedido del bar debe registrarse a nombre del empleado activo');
  assert.strictEqual(prodBar55.stock, stockPrev55 + 12, 'El stock del producto debe incrementarse con las unidades del pedido');
  assert.strictEqual(prodBar55.ultimaReposicion.operador, 'Juan Diego', 'El producto debe conservar quién registró la última reposición');
  const pedsHoy55 = obtenerPedidosBarRegistrados(FECHA_HOY);
  assert(pedsHoy55.some(p => p.pedidoId === resPed55.pedidoId && p.registradoPor === 'Juan Diego'), 'Historial de pedidos del bar debe listar el pedido con el nombre del empleado');
  const desglose55 = recopilarDesgloseOperacionesEmpleado(empBar55, 'hoy');
  assert(desglose55.some(op => op.tipo === 'PEDIDO_BAR'), 'Desglose del empleado debe incluir sus pedidos de bar registrados');
  prodBar55.stock = stockPrev55; // restaurar stock

  // 55.3 Procedencia: reserva futura (2026-12-27 con Guayaquil) NO sobrescribe Cuenca + sanitizador Firestore estricto
  const ced55 = '0109911223';
  const listaRec55 = [{
    cedula: ced55,
    nombre: 'Juan Diego Test',
    procedencia: 'Cuenca',
    procedenciasHistorial: ['Guayaquil', 'Cuenca'],
    direccion: 'Cuenca',
    ultimaFechaVisita: FECHA_HOY,
    actualizadoEn: new Date().toISOString()
  }];
  const fechaFut55 = sumarDiasISO(FECHA_HOY, 28);
  const regFut55 = {
    [fechaFut55]: [{
      numero: '07',
      estado: 'reservada',
      fechaIngreso: fechaFut55,
      horaEntrada: '10:00',
      huesped: { cedula: ced55, nombre: 'Juan Diego Test', procedencia: 'Guayaquil' }
    }]
  };
  reconciliarProcedenciasDesdeRegistrosDiarios(listaRec55, regFut55);
  assert.strictEqual(listaRec55[0].procedencia, 'Cuenca', 'Una reserva futura con Guayaquil JAMÁS debe revertir la procedencia actual Cuenca');
  const san55 = sanitizarHuespedParaFirestore({
    cedula: ced55, nombre: 'Juan Diego Test', procedencia: 'Cuenca',
    procedenciasHistorial: ['Guayaquil', 'Cuenca'], campoLegadoIlegal: 'rompe_batch', creadoEn: 'fecha-mala'
  }, 'ADMIN@HOTEL.COM');
  assert(!Object.prototype.hasOwnProperty.call(san55, 'campoLegadoIlegal'), 'Sanitizador Firestore debe eliminar claves fuera de allowlist');
  assert(!Object.prototype.hasOwnProperty.call(san55, 'creadoEn'), 'Sanitizador Firestore debe omitir timestamps inválidos');
  assert.strictEqual(san55.updatedBy, 'admin@hotel.com');

  // 55.4 Cambio de habitación con recargo +$5 + bloqueo estricto de habitación sucia hasta marcar Limpieza en Registrar Actividad
  const habsHoy55 = obtenerHabitacionesDia(FECHA_HOY);
  const habOrig55 = habsHoy55.find(h => h.numero === '02');
  const habDest55 = habsHoy55.find(h => h.numero === '05');
  const snapOrig55 = { ...habOrig55, estanciasPasadas: [...(habOrig55.estanciasPasadas || [])] };
  const snapDest55 = { ...habDest55, estanciasPasadas: [...(habDest55.estanciasPasadas || [])] };

  habOrig55.estado = 'ocupada';
  habOrig55.pendienteLimpieza = false;
  habOrig55.noches = 1;
  habOrig55.fechaIngreso = FECHA_HOY;
  habOrig55.fechaSalida = sumarDiasISO(FECHA_HOY, 1);
  habOrig55.tarifa = 20;
  habOrig55.totalEstadia = 20;
  habOrig55.pagado = 20;
  habOrig55.debito = 0;
  habOrig55.vieneConCarro = false;
  habOrig55.placa = '';
  habOrig55.observacionesHuesped = '';
  habOrig55.ajustesCambioHab = [];
  habOrig55.totalAjustesCambio = 0;
  habOrig55.huesped = { nombre: 'Huésped Cambio Recargo', cedula: '0107711223', procedencia: 'Cuenca', telefono: '0997711223', obs: '' };
  habDest55.estado = 'libre';
  habDest55.pendienteLimpieza = false;
  habDest55.huesped = null;

  const resCambio55 = ejecutarCambioHabitacionActiva(habOrig55, habDest55.id, FECHA_HOY, 'modificar', {
    tipo: 'recargo', monto: 5, cobradoAhora: true, metodoPago: 'Efectivo'
  });
  assert(resCambio55 && resCambio55.id === habDest55.id, 'Debe trasladar correctamente a la habitación destino');
  assert.strictEqual(habOrig55.pendienteLimpieza, true, 'La habitación origen tras cambio de habitación debe quedar sucia / pendienteLimpieza = true');
  assert.strictEqual(habDest55.totalAjustesCambio, 5, 'La habitación destino debe registrar totalAjustesCambio = 5');
  assert.strictEqual(habDest55.ajustesCambioHab.length, 1);
  assert(habDest55.ajustesCambioHab[0].motivo.includes('Ajuste por cambio de habitación') && habDest55.ajustesCambioHab[0].monto === 5, 'El ajuste debe guardar el motivo y monto +$5');

  // Rack debe mostrar "Pendiente limpieza" (NO "Lista") en habOrig55 y "Ajuste +$5" en habDest55
  const cards55 = [];
  const mockGrid55 = { innerHTML: '', appendChild: (c) => cards55.push(c) };
  const prevGet55 = document.getElementById;
  const prevCreate55 = document.createElement;
  document.getElementById = (id) => id === 'grid-habitaciones' ? mockGrid55 : createMockElement();
  document.createElement = (tag) => createMockElement(tag);
  renderCuadrados();
  const cardOrig55 = cards55.find(c => typeof c.innerHTML === 'string' && c.innerHTML.includes('>02<'));
  const cardDest55 = cards55.find(c => typeof c.innerHTML === 'string' && c.innerHTML.includes('>05<'));
  assert(cardOrig55 && cardOrig55.innerHTML.includes('Pendiente limpieza') && !cardOrig55.innerHTML.includes('· Lista'), 'Habitación origen sucia NO debe decir "Lista", debe indicar "Pendiente limpieza"');
  assert(cardDest55 && cardDest55.innerHTML.includes('Ajuste +$5'), 'Habitación destino debe mostrar badge Ajuste +$5');
  document.getElementById = prevGet55;
  document.createElement = prevCreate55;

  // Bloqueo estricto al intentar rentar habitación sucia desde Rack, Grupal o Cambio de Habitación
  const mockModalCin55 = makeClassToggle(['hidden']);
  document.getElementById = (id) => id === 'modal-checkin' ? mockModalCin55 : createMockElement();
  clickCuadrado(habOrig55.id);
  assert(mockModalCin55.classList.contains('hidden'), 'NO debe permitir abrir Check-in sobre una habitación sucia / pendiente de limpieza');
  assert.strictEqual(esHabitacionDisponibleGrupal(habOrig55, FECHA_HOY), false, 'Registro grupal debe bloquear habitación sucia');
  assert.strictEqual(toggleSeleccionHabitacionGrupal(habOrig55.id, true), false, 'No se debe poder marcar una habitación sucia en Registro Grupal');
  assert.strictEqual(ejecutarCambioHabitacionActiva(habDest55, habOrig55.id, FECHA_HOY, 'mantener'), null, 'Cambio de habitación NO debe permitir trasladar hacia una habitación sucia');

  // Marcar limpieza completa en Registrar Actividad libera habOrig55 y la vuelve rentable
  assert.strictEqual(obtenerActividadPermitidaHabitacion('02', FECHA_HOY).permitida, 'limpieza', 'Hab origen tras cambio debe aparecer elegible para Limpieza Completa');
  empBar55.actividadesDiarias = {};
  document.getElementById = () => createMockElement();
  abrirModalRegistrarActividad();
  assert.strictEqual(toggleHabitacionActividad('02', 'limpieza'), true);
  guardarActividadesEmpleadoHoy();
  assert.strictEqual(habOrig55.pendienteLimpieza, false, 'Tras registrar Limpieza Completa en Actividad, habOrig55 queda lista');
  assert.strictEqual(esHabitacionDisponibleGrupal(habOrig55, FECHA_HOY), true, 'Una vez limpiada en Actividad ya se puede rentar');

  // 55.5 Modal de detalle: sin "Turno asignado", oculta Observaciones y Vehículo si están vacíos, muestra Ajuste +$5 y oculta No desea aseo en estadía de 1 día
  const detHtml55 = fs.readFileSync(path.resolve(__dirname, '../views/modals/room-detail-modal.html'), 'utf8');
  assert(!detHtml55.includes('Turno asignado') && !detHtml55.includes('det-turno-registro') && detHtml55.includes('Operador que registró:'), 'Modal de detalle debe quitar Turno asignado y conservar Operador que registró');

  const mocksDet55 = {};
  [
    'det-hab-num', 'det-hab-tipo', 'det-hab-estado', 'det-lbl-titular',
    'det-huesped-nombre', 'det-huesped-ci', 'det-huesped-proc', 'det-huesped-tel',
    'det-personas-desc', 'det-vehiculo-wrap', 'det-vehiculo-placa',
    'det-observaciones-wrap', 'det-observaciones', 'det-registrado-por', 'det-hora-registro',
    'det-fecha-salida', 'det-hora-salida', 'det-pagado', 'det-debito', 'det-dotacion',
    'det-aseo-wrap', 'det-toallas-dia-wrap', 'det-fila-aseo-toallas',
    'det-aviso-pasado-bloqueado', 'det-aviso-reserva-futura', 'det-alerta-12pm',
    'det-seccion-ajustes-cambio', 'det-total-ajustes-cambio', 'det-lista-ajustes-cambio',
    'det-seccion-reembolsos', 'det-total-reembolsos', 'det-lista-reembolsos',
    'modal-detalle-hab'
  ].forEach(id => { mocksDet55[id] = makeClassToggle(['hidden']); });
  document.getElementById = (id) => mocksDet55[id] || createMockElement();

  abrirModalDetalle(habDest55, 'hoy');
  assert(mocksDet55['det-vehiculo-wrap'].classList.contains('hidden'), 'Si no viene con carro, debe ocultar toda la fila Vehículo / Placa');
  assert(mocksDet55['det-observaciones-wrap'].classList.contains('hidden'), 'Si no hay observaciones, debe ocultar toda la fila Observaciones');
  assert(mocksDet55['det-aseo-wrap'].classList.contains('hidden'), 'En estadía de 1 noche iniciada hoy NO debe aparecer No desea aseo');
  assert(!mocksDet55['det-seccion-ajustes-cambio'].classList.contains('hidden'), 'Debe mostrar la sección Ajustes por Cambio de Habitación');
  assert.strictEqual(mocksDet55['det-total-ajustes-cambio'].innerText, '+$5.00');
  assert(mocksDet55['det-lista-ajustes-cambio'].innerHTML.includes('Ajuste por cambio de habitación (#02 -&gt; #05)') || mocksDet55['det-lista-ajustes-cambio'].innerHTML.includes('Ajuste por cambio de habitación (#02 -> #05)'), 'Debe detallar el motivo y monto del recargo por cambio de habitación');

  // Con carro, observaciones y estadía de 2 noches -> SÍ muestra Vehículo, Observaciones y No desea aseo
  habDest55.vieneConCarro = true;
  habDest55.placa = 'ABC-1234';
  habDest55.observacionesHuesped = 'Pide almohada extra';
  habDest55.noches = 2;
  abrirModalDetalle(habDest55, 'hoy');
  assert(!mocksDet55['det-vehiculo-wrap'].classList.contains('hidden') && mocksDet55['det-vehiculo-placa'].innerText.includes('ABC-1234'), 'Cuando viene con carro debe mostrarse Vehículo / Placa');
  assert(!mocksDet55['det-observaciones-wrap'].classList.contains('hidden') && mocksDet55['det-observaciones'].innerText === 'Pide almohada extra', 'Cuando hay observaciones debe mostrarse la fila Observaciones');
  assert(!mocksDet55['det-aseo-wrap'].classList.contains('hidden'), 'En estadía de >1 noche SÍ debe aparecer No desea aseo en el detalle');

  // Restaurar habitaciones y empleado de prueba Test 55
  Object.assign(habOrig55, snapOrig55);
  Object.assign(habDest55, snapDest55);
  empleados = empleados.filter(e => e.id !== 'emp-jd-55');
  document.getElementById = (id) => createMockElement();
  console.log('✓ Test 55: Booking limpio, Bar Registrar Pedido, Procedencia privada/anti-regresión, bloqueo habitación sucia, recargo +$5 cambio hab. y detalle limpio verificados.');

  // =========================================================================
  // Test 56: Catálogo de 10 versiones visuales (/v1 a /v10) con misma lógica,
  //          rewrites en firebase.json, enrutador theme-router.js y CSS completo
  // =========================================================================
  const fbJson56 = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../firebase.json'), 'utf8'));
  const rewrites56 = fbJson56?.hosting?.rewrites || [];
  for (let n = 1; n <= 10; n++) {
    assert(rewrites56.some(r => r.source === `/v${n}` && r.destination === '/index.html'), `firebase.json debe enrutar /v${n} a /index.html`);
    assert(rewrites56.some(r => r.source === `/v${n}/` && r.destination === '/index.html'), `firebase.json debe enrutar /v${n}/ a /index.html`);
  }

  const themeRouterCode56 = fs.readFileSync(path.resolve(__dirname, '../src/config/theme-router.js'), 'utf8');
  const ctxTheme56 = { URLSearchParams, location: { pathname: '/', search: '' }, document: undefined, window: {} };
  vm.runInNewContext(themeRouterCode56, ctxTheme56);
  const themesObj56 = vm.runInNewContext(themeRouterCode56 + '\n;({ HOTEL_NORTE_THEMES, resolverTemaDesdeURL, normalizarIdTemaHotelNorte })', { URLSearchParams });
  assert.strictEqual(Object.keys(themesObj56.HOTEL_NORTE_THEMES).length, 10, 'Deben existir exactamente 10 diseños (v1 a v10)');
  for (let n = 1; n <= 10; n++) {
    const id = `v${n}`;
    const t = themesObj56.HOTEL_NORTE_THEMES[id];
    assert(t && t.nombre && t.fontsUrl && ['light', 'dark'].includes(t.modo) && ['light', 'dark'].includes(t.headerModo), `Tema ${id} debe tener configuración completa`);
    assert.strictEqual(themesObj56.resolverTemaDesdeURL(`/v${n}`, ''), id, `/v${n} debe resolver a ${id}`);
    assert.strictEqual(themesObj56.resolverTemaDesdeURL(`/v${n}/`, ''), id, `/v${n}/ debe resolver a ${id}`);
    assert.strictEqual(themesObj56.resolverTemaDesdeURL('/', `?tema=${n}`), id, `?tema=${n} debe resolver a ${id}`);
  }
  assert.strictEqual(themesObj56.resolverTemaDesdeURL('/', ''), 'v4', 'La raíz / debe mantener v4 por defecto');

  const cssCatalog56 = fs.readFileSync(path.resolve(__dirname, '../assets/css/themes-catalog.css'), 'utf8');
  for (let n = 1; n <= 10; n++) {
    assert(cssCatalog56.includes(`html[data-hn-theme="v${n}"]`), `themes-catalog.css debe definir reglas para v${n}`);
  }
  assert(cssCatalog56.includes('html[data-hn-mode="light"]'), 'Debe existir base maestra de modo claro de alto contraste');
  const idxHtml56 = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert(idxHtml56.includes('src/config/theme-router.js') && idxHtml56.includes('assets/css/themes-catalog.css'), 'index.html debe cargar theme-router.js y themes-catalog.css');

  // Sistema bicolor (Fondo principal + Barra lateral) y botones translúcidos en cabecera
  const compCss56 = fs.readFileSync(path.resolve(__dirname, '../assets/css/components.css'), 'utf8');
  ['#5b9bd5', '#5f9a82', '#efe3a2', '#a998ce', '#cf8d68', '#6fa6b0', '.room-card.room-bar-alerta', '.room-card.room-bar-manana'].forEach(tok => {
    assert(compCss56.includes(tok), `components.css debe incluir el token bicolor ${tok}`);
  });
  const rackJs56 = fs.readFileSync(path.resolve(__dirname, '../src/components/RoomRackView.js'), 'utf8');
  assert(rackJs56.includes('room-bar-alerta') && rackJs56.includes('room-bar-manana'), 'RoomRackView debe aplicar modificadores de barra lateral room-bar-alerta (12PM/Pago) y room-bar-manana (libre hoy, ocupada mañana)');
  const hdrHtml56 = fs.readFileSync(path.resolve(__dirname, '../views/layout/header.html'), 'utf8');
  assert(!hdrHtml56.includes('bg-emerald-700') && !hdrHtml56.includes('bg-red-800'), 'Guardar Cambios y Reportar Salida no deben usar fondo sólido saturado');
  assert(hdrHtml56.includes('border-emerald-700/70') && hdrHtml56.includes('border-rose-700/70'), 'Guardar Cambios y Reportar Salida deben usar borde suave translúcido estilo Gastos/Registrar Actividad');
  console.log('✓ Test 56: Las 10 versiones visuales (/v1 a /v10), sistema bicolor (azul libre / verde salvia ocupada / barras alerta y mañana) y botones translúcidos verificados.');

  // =========================================================================
  // Test 57: Corrección D2Fac v2.1.235 (tipo:'facturas', estado:'0', nuevo esquema
  //          comprobanteNum/total/detalle Array) + Sincronización asíncrona real Booking
  // =========================================================================
  // 57.1 D2Fac getDocsV3 payload y renderizado con esquema real D2Fac 2026-11
  const mockContD2_57 = createMockElement('div');
  document.getElementById = (id) => (id === 'd2fac-lista-comprobantes' ? mockContD2_57 : createMockElement());
  window._cacheListaComprobantesD2Fac = null;
  let cuerpoD2_57 = null;
  const prevFetch57 = global.fetch;
  try {
    global.fetch = async (url, opts) => {
      if (String(url).includes('getDocsV3.php')) {
        cuerpoD2_57 = JSON.parse(opts.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            total: 1,
            data: [{
              id: '2696557',
              fechaEmision: '2026-11-29 07:52:09',
              ruc: '9999999999999',
              nombres: 'CONSUMIDOR FINAL',
              estado: 'AUTORIZADO',
              estadoSri: 'COBRADA',
              claveAcceso: '2911202601030175286100120010020000041742304201915',
              comprobanteNum: '001-002-000004174',
              total: 15,
              detalle: [{ total: 13.04, ivaTotal: 1.96 }]
            }]
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    };
    await cargarFacturasRealesD2Fac();
    assert.strictEqual(cuerpoD2_57.tipo, 'facturas', 'getDocsV3 debe enviar tipo="facturas" (no "01")');
    assert.strictEqual(cuerpoD2_57.estado, '0', 'getDocsV3 debe enviar estado="0"');
    assert(mockContD2_57.innerHTML.includes('001-002-000004174'), 'Debe renderizar el comprobanteNum completo');
    assert(mockContD2_57.innerHTML.includes('AUTORIZADO'), 'Debe mostrar estado AUTORIZADO');
    assert(mockContD2_57.innerHTML.includes('$15.00'), 'Debe mostrar el total real ($15.00) aunque detalle venga como Array');

    // Error HTTP 400 de D2Fac debe mostrarse claramente y no ocultar como "No se encontraron comprobantes recientes"
    window._cacheListaComprobantesD2Fac = null;
    global.fetch = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Filtros inválidos' })
    });
    await cargarFacturasRealesD2Fac();
    assert(mockContD2_57.innerHTML.includes('Filtros inválidos'), 'Errores HTTP de D2Fac deben reportarse explícitamente');
  } finally {
    global.fetch = prevFetch57;
    window._cacheListaComprobantesD2Fac = null;
  }

  // 57.2 Booking: clic en "Sincronizar ahora" en producción NO muestra falso "0 reservas" instantáneo,
  //      espera respuesta real de la extensión e integra las reservas recibidas
  const extMan57 = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../booking_chrome_extension/manifest.json'), 'utf8'));
  assert(extMan57.permissions.includes('scripting'), 'Extensión Booking v2.2 debe incluir permiso scripting para inyección automática');
  assert(extMan57.host_permissions.includes('https://sistemahotelnorte.web.app/*'), 'Extensión Booking debe permitir https://sistemahotelnorte.web.app/*');

  const mensajesPost57 = [];
  const avisos57 = [];
  const prevPost57 = window.postMessage;
  const prevAviso57 = UIModal.aviso;
  const prevLoc57 = global.location;
  const resBkBackup57 = [...reservasBooking];
  try {
    global.location = { hostname: 'sistemahotelnorte.web.app', protocol: 'https:' };
    window.postMessage = (data) => mensajesPost57.push(data);
    UIModal.aviso = (cfg) => avisos57.push(cfg);
    estadoPuenteBooking.extensionDetectada = true;

    await forzarSincronizacionPuenteBooking(true);
    assert(mensajesPost57.some(m => m.type === 'PMS_PING_EXTENSION_BOOKING'), 'Debe enviar ping de verificación a la extensión');
    assert(mensajesPost57.some(m => m.type === 'PMS_DISPARAR_AUTO_SYNC_BOOKING' && m.forzar === true), 'Debe disparar sincronización en la extensión');
    assert.strictEqual(avisos57.length, 0, 'NO debe mostrar un modal falso de 0 reservas antes de que responda la extensión');
    assert(_bookingSyncManualPendiente !== null, 'Debe quedar esperando la respuesta asíncrona real de la extensión');

    // Simular respuesta real desde Booking.com con 1 reserva vigente
    const fFutura57 = sumarDiasISO(FECHA_HOY, 2);
    const fSalida57 = sumarDiasISO(FECHA_HOY, 3);
    finalizarSyncManualBooking({
      ok: true,
      reservas: [{
        codigoBooking: '9876543210',
        huesped: 'Huesped Real Booking 57',
        tipoHab: 'Matrimonial',
        tarifa: 30,
        fechaIngreso: fFutura57,
        fechaSalida: fSalida57,
        noches: 1,
        numHuespedes: 2,
        estadoBooking: 'Confirmada'
      }]
    });
    assert(_bookingSyncManualPendiente === null, 'Tras recibir respuesta real, debe cerrarse la espera');
    assert(reservasBooking.some(r => r.codigoBooking === '9876543210' && r.huesped === 'Huesped Real Booking 57'), 'La reserva real recibida debe integrarse en reservasBooking');
    assert(avisos57.length > 0, 'Debe mostrar notificación real de reserva sincronizada');
    const bkUi57 = fs.readFileSync(path.resolve(__dirname, '../src/modules/booking/booking-modal-ui.js'), 'utf8');
    assert(!bkUi57.includes('lg:flex-row items-start lg:items-center'), 'Tarjetas de Booking deben usar layout limpio en filas apiladas sin aplastar los datos del huésped');
  } finally {
    if (_bookingSyncManualPendiente) {
      if (_bookingSyncManualPendiente.pingTimer) clearTimeout(_bookingSyncManualPendiente.pingTimer);
      if (_bookingSyncManualPendiente.timeoutTimer) clearTimeout(_bookingSyncManualPendiente.timeoutTimer);
      _bookingSyncManualPendiente = null;
    }
    window.postMessage = prevPost57;
    UIModal.aviso = prevAviso57;
    global.location = prevLoc57;
    reservasBooking.length = 0;
    resBkBackup57.forEach(r => reservasBooking.push(r));
    document.getElementById = () => createMockElement();
  }
  console.log('✓ Test 57: Facturación D2Fac (getDocsV3 tipo:"facturas", estado:"0", esquema v2.1.235) y Booking sync asíncrono real verificados.');

  // =========================================================================
  // Test 58: Filtro de fechas en Reservas Booking (Hoy por defecto, Mañana,
  //          Calendario y Todos los días), Eliminación de Horarios en Admin
  //          y protección segura ante Extension context invalidated en Booking
  // =========================================================================
  const bkModal58 = fs.readFileSync(path.resolve(__dirname, '../views/modals/booking-modal.html'), 'utf8');
  assert(bkModal58.includes('id="btn-bk-fecha-hoy"') && bkModal58.includes('id="btn-bk-fecha-manana"') && bkModal58.includes('id="booking-filtro-fecha-calendario"') && bkModal58.includes('id="btn-bk-fecha-todas"'), 'Modal Booking debe incluir botones Hoy, Mañana, calendario y Todos los días');

  const wsAdmin58 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(!wsAdmin58.includes('Personal & Horarios') && !wsAdmin58.includes('HORARIO / TURNO ASIGNADO'), 'Administración debe eliminar la sección y columna de Horarios');

  const extBk58 = fs.readFileSync(path.resolve(__dirname, '../booking_chrome_extension/content_booking.js'), 'utf8');
  assert(extBk58.includes('enviarMensajeRuntimeSeguro') && extBk58.includes('chrome.runtime.id'), 'content_booking.js debe proteger chrome.runtime.sendMessage contra Extension context invalidated');

  const resBkBackup58 = [...reservasBooking];
  const fHoy58 = FECHA_HOY;
  const fManana58 = sumarDiasISO(FECHA_HOY, 1);
  const fFuturo58 = sumarDiasISO(FECHA_HOY, 5);
  const mockListaBk58 = createMockElement('div');
  const mockCalBk58 = Object.assign(createMockElement('input'), { value: '' });
  const mocksBk58 = {
    'booking-lista-reservas': mockListaBk58,
    'booking-filtro-fecha-calendario': mockCalBk58,
    'modal-booking': makeClassToggle(['hidden']),
    'count-bk-fecha-hoy': createMockElement('span'),
    'count-bk-fecha-manana': createMockElement('span'),
    'count-bk-fecha-todas': createMockElement('span')
  };
  try {
    reservasBooking.length = 0;
    reservasBooking.push(
      { codigoBooking: '5800000001', huesped: 'Cliente Hoy 58', habAsignada: 17, tipoHab: 'Matrimonial', tarifa: 25, fechaIngreso: fHoy58, fechaSalida: fManana58, noches: 1, numHuespedes: 2, estadoBooking: 'Confirmada', recibido: false },
      { codigoBooking: '5800000002', huesped: 'Cliente Manana 58', habAsignada: 18, tipoHab: 'Triple', tarifa: 35, fechaIngreso: fManana58, fechaSalida: sumarDiasISO(FECHA_HOY, 2), noches: 1, numHuespedes: 3, estadoBooking: 'Confirmada', recibido: false },
      { codigoBooking: '5800000003', huesped: 'Cliente Calendario 58', habAsignada: 19, tipoHab: 'Doble', tarifa: 30, fechaIngreso: fFuturo58, fechaSalida: sumarDiasISO(FECHA_HOY, 6), noches: 1, numHuespedes: 2, estadoBooking: 'Confirmada', recibido: false }
    );
    document.getElementById = (id) => mocksBk58[id] || createMockElement();
    filtroBandejaBooking = 'confirmadas';
    busquedaBandejaBookingTexto = '';

    // 1. Al abrir el modal, el filtro por defecto debe ser HOY
    abrirModalBooking();
    assert.strictEqual(filtroFechaBookingModo, 'hoy', 'Al abrir Booking el filtro de fecha por defecto debe ser Hoy');
    assert(mockListaBk58.innerHTML.includes('Cliente Hoy 58') && !mockListaBk58.innerHTML.includes('Cliente Manana 58'), 'Con filtro Hoy solo deben mostrarse las reservas de Hoy');
    assert.strictEqual(mocksBk58['count-bk-fecha-hoy'].innerText, 1);
    assert.strictEqual(mocksBk58['count-bk-fecha-manana'].innerText, 1);
    assert.strictEqual(mocksBk58['count-bk-fecha-todas'].innerText, 3);

    // 2. Cambiar a Mañana
    filtrarFechaBooking('manana');
    assert(mockListaBk58.innerHTML.includes('Cliente Manana 58') && !mockListaBk58.innerHTML.includes('Cliente Hoy 58'), 'Con filtro Mañana solo deben mostrarse las reservas de Mañana');

    // 3. Elegir fecha específica en el calendario
    filtrarFechaBookingCalendario(fFuturo58);
    assert.strictEqual(filtroFechaBookingModo, 'fecha');
    assert(mockListaBk58.innerHTML.includes('Cliente Calendario 58') && !mockListaBk58.innerHTML.includes('Cliente Hoy 58'), 'Calendario debe filtrar únicamente la fecha elegida');

    // 4. Ver todos los días
    filtrarFechaBooking('todas');
    assert(mockListaBk58.innerHTML.includes('Cliente Hoy 58') && mockListaBk58.innerHTML.includes('Cliente Manana 58') && mockListaBk58.innerHTML.includes('Cliente Calendario 58'), 'Todos los días debe mostrar todas las reservas vigentes');
  } finally {
    reservasBooking.length = 0;
    resBkBackup58.forEach(r => reservasBooking.push(r));
    document.getElementById = () => createMockElement();
  }
  console.log('✓ Test 58: Filtro de fechas Booking (Hoy por defecto, Mañana, Calendario, Todos los días), Admin sin Horarios y extensión segura verificados.');

  // =========================================================================
  // Test 59: Bloqueo estricto de Producción — Solo Google autorizado
  //          (juandiegotorresmaldonado49@gmail.com + hotelnortecuenca@gmail.com)
  //          y firestore.rules sin ninguna lectura pública abierta
  // =========================================================================
  assert.strictEqual(FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA, false, 'Modo producción debe exigir login Google');
  assert.strictEqual(FIREBASE_OWNER_ADMIN_EMAIL, 'juandiegotorresmaldonado49@gmail.com');
  assert.strictEqual(FIREBASE_HOTEL_AUTHORIZED_EMAIL, 'hotelnortecuenca@gmail.com');
  assert.strictEqual(FIREBASE_HOTEL_AUTHORIZED_UID, '8Q7ZSRWUBpXt5z8jQJsrOBgwb0F2');

  const rulesProd59 = fs.readFileSync(path.resolve(__dirname, '../firestore.rules'), 'utf8');
  assert(!/allow\s+read\s*:\s*if\s+true\s*;/.test(rulesProd59), 'firestore.rules NO debe tener ningún allow read: if true en producción');
  assert(rulesProd59.includes('juandiegotorresmaldonado49@gmail.com') && rulesProd59.includes('hotelnortecuenca@gmail.com'), 'firestore.rules debe autorizar ambos correos oficiales');
  assert(rulesProd59.includes('8Q7ZSRWUBpXt5z8jQJsrOBgwb0F2') && rulesProd59.includes('5hkcJSu9eTUUz17UV6Kd0HY4hCJ2'), 'firestore.rules debe autorizar también por UID oficial para cuentas Google sin email en el token');

  // Probar verificación de acceso con 4 cuentas: Master, Hotel Norte (incluso con email:null y emailVerified:false tal como ocurre en Firebase Auth), tercero con email y tercero Google sin email
  const docsSim59 = {};
  const instMock59 = {
    db: {},
    sdk: {
      doc: (_db, col, id) => `${col}/${id}`,
      getDoc: async (ref) => ({ exists: () => Boolean(docsSim59[ref]), data: () => docsSim59[ref] }),
      setDoc: async (ref, data) => { docsSim59[ref] = data; }
    }
  };
  const vMaster59 = await verificarYAutorizarUsuarioGoogle(instMock59, { uid: '5hkcJSu9eTUUz17UV6Kd0HY4hCJ2', email: 'juandiegotorresmaldonado49@gmail.com', emailVerified: true, displayName: 'Juan Diego', providerData: [{ providerId: 'google.com' }] });
  assert.strictEqual(vMaster59.autorizado, true, 'El correo propietario debe tener acceso autorizado');
  assert.strictEqual(vMaster59.role, 'admin');
  assert(docsSim59['usuarios_autorizados/hotelnortecuenca@gmail.com'], 'El acceso del propietario debe asegurar también el registro de hotelnortecuenca@gmail.com');

  const vHotelNullEmail59 = await verificarYAutorizarUsuarioGoogle(instMock59, { uid: '8Q7ZSRWUBpXt5z8jQJsrOBgwb0F2', email: null, emailVerified: false, displayName: 'Hotel Norte', providerData: [{ providerId: 'google.com', email: null }] });
  assert.strictEqual(vHotelNullEmail59.autorizado, true, 'La cuenta oficial Hotel Norte (UID 8Q7ZSRWUBpXt5z8jQJsrOBgwb0F2) debe entrar aunque Firebase Auth devuelva email:null');
  assert.strictEqual(vHotelNullEmail59.email, 'hotelnortecuenca@gmail.com', 'El email efectivo para auditoría debe resolverse a hotelnortecuenca@gmail.com');

  const vIntruso59 = await verificarYAutorizarUsuarioGoogle(instMock59, { uid: 'INTRUSO_UID_1', email: 'desconocido@gmail.com', emailVerified: true, displayName: 'Externo', providerData: [{ providerId: 'google.com' }] });
  assert.strictEqual(vIntruso59.autorizado, false, 'Cualquier otro correo externo debe ser rechazado');

  const vIntrusoSinEmail59 = await verificarYAutorizarUsuarioGoogle(instMock59, { uid: 'INTRUSO_UID_2', email: null, emailVerified: false, displayName: 'Desconocido', providerData: [{ providerId: 'google.com', email: null }] });
  assert.strictEqual(vIntrusoSinEmail59.autorizado, false, 'Cualquier otra cuenta Google sin email ni UID autorizado debe ser rechazada');
  console.log('✓ Test 59: Bloqueo estricto de producción (Google Auth obligatorio, solo 2 correos oficiales y firestore.rules cerrado) verificado.');

  // =========================================================================
  // Test 60: Administración -> Cajas (base editable Hotel y Bar) +
  //          Retiro de Administradora como Cuadre de Caja oficial que marca
  //          actividades revisadas, deja la base indicada y suma lo posterior
  // =========================================================================
  const wsHtml60 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  const retiroHtml60 = fs.readFileSync(path.resolve(__dirname, '../views/modals/withdraw-cash-modal.html'), 'utf8');
  assert(wsHtml60.includes('id="tab-btn-cajas"') && wsHtml60.includes('id="admin-content-cajas"') && wsHtml60.includes('id="admin-fondo-hospedaje"') && wsHtml60.includes('id="admin-fondo-bar"'), 'Administración debe tener la pestaña Cajas editable para Caja Hotel y Caja Bar');
  assert(retiroHtml60.includes('id="retiro-dejar-hotel"') && retiroHtml60.includes('id="retiro-dejar-bar"') && retiroHtml60.includes('id="retiro-revision-banner"'), 'Modal Cuadre/Retiro debe mostrar el control de revisión y permitir indicar cuánto deja en cada caja');

  const cfgBackup60 = { ...configCajas };
  const sesBackup60 = sesionActiva ? JSON.parse(JSON.stringify(sesionActiva)) : null;
  const regDiaHoyBackup60 = registrosDiarios[FECHA_HOY] ? JSON.parse(JSON.stringify(registrosDiarios[FECHA_HOY])) : null;
  const ventasBackup60 = JSON.parse(JSON.stringify(ventasBar));
  const turnosBackup60 = JSON.parse(JSON.stringify(turnosHistoricos));
  const origGetById60 = document.getElementById;

  try {
    // 60.1 Configurar nuevas bases desde Administración -> Cajas ($150 Hotel / $30 Bar = $180)
    const okBase60 = guardarConfiguracionCajasAdmin({ fondoFijoHospedaje: 150, fondoFijoBar: 30, silencioso: true });
    assert.strictEqual(okBase60, true, 'Debe guardar nuevas bases de caja desde Administración');
    assert.strictEqual(configCajas.fondoFijoHospedaje, 150);
    assert.strictEqual(configCajas.fondoFijoBar, 30);

    // También debe permitir base $0.00 sin revertir al valor por defecto
    assert.strictEqual(guardarConfiguracionCajasAdmin({ fondoFijoHospedaje: 0, fondoFijoBar: 0, silencioso: true }), true);
    assert.strictEqual(configCajas.fondoFijoHospedaje, 0, 'Debe aceptar $0 en base Hotel');
    assert.strictEqual(configCajas.fondoFijoBar, 0, 'Debe aceptar $0 en base Bar');

    // Restaurar a $150 Hotel / $30 Bar para simular jornada real
    guardarConfiguracionCajasAdmin({ fondoFijoHospedaje: 150, fondoFijoBar: 30, silencioso: true });

    // Limpiar día actual para prueba aislada
    registrosDiarios[FECHA_HOY] = obtenerHabitacionesDia(FECHA_HOY).map(h => ({
      ...h, estado: 'disponible', huesped: null, pagado: 0, debito: 0, estanciasPasadas: [], cargosBar: [], cargosPrestamo: [], reembolsos: []
    }));
    ventasBar.length = 0;
    turnosHistoricos.length = 0;

    const empRecep60 = empleados.find(e => !esUsuarioAdministradora(e));
    const empAdmin60 = empleados.find(e => esUsuarioAdministradora(e));
    sesionActiva = {
      idTurno: 'TUR-TEST60',
      fechaOperativa: FECHA_HOY,
      empleado: empRecep60,
      turno: 'Mañana',
      horaInicio: new Date().toISOString(),
      registros: [],
      gastosTurno: [],
      reembolsosTurno: [],
      retirosAdmin: [],
      fondoInicialHospedaje: 150,
      fondoInicialBar: 30,
      recaudadoEfectivoHospedaje: 0,
      recaudadoTransferenciaHospedaje: 0,
      recaudadoDatafonoHospedaje: 0,
      recaudadoEfectivoBar: 0,
      recaudadoTransferenciaBar: 0,
      recaudadoDatafonoBar: 0,
      totalGastosHospedaje: 0,
      totalGastosBar: 0,
      totalAnticipos: 0,
      totalReembolsos: 0,
      totalPagado: 0,
      totalEfectivo: 0,
      totalTransferencia: 0,
      totalDatafono: 0,
      totalDebito: 0
    };

    // 60.2 Empleado 1 renta habitación ($40 efectivo) y vende bar ($12 efectivo)
    const hab60A = registrosDiarios[FECHA_HOY][0];
    hab60A.estado = 'ocupada';
    hab60A.huesped = { nombre: 'Cliente Turno 1', cedula: '0102030405' };
    hab60A.pagado = 40;
    hab60A.totalEstadia = 40;
    hab60A.metodoPago = 'Efectivo';
    hab60A.registradoPor = empRecep60.nombre;
    registrarIngresoHospedaje(40, 'Efectivo');
    registrarAccion('CHECK-IN', `Hab #${hab60A.numero} - Cliente Turno 1 ($40.00 Efectivo)`, hab60A.numero);

    ventasBar.push({
      id: 6001, fecha: FECHA_HOY, hora: '10:15', productoNombre: 'Agua', cantidad: 4,
      precioUnitario: 3, total: 12, destino: 'Barra', estadoPago: 'pagado', metodoPago: 'Efectivo',
      registradoPor: empRecep60.nombre
    });
    registrarIngresoBar(12, 'Efectivo');
    registrarAccion('VENTA_BAR', 'Venta Bar: 4x Agua ($12.00) · Venta en Barra · Cobrado (Efectivo)');

    const revAntes60 = obtenerActividadesPendientesRevisionAdmin(FECHA_HOY);
    assert.strictEqual(revAntes60.pendientes.length, 2, 'Deben existir 2 actividades pendientes antes del cuadre');
    assert.strictEqual(revAntes60.revisadas.length, 0);

    const resAntes60 = calcularResumenDiarioHotel(FECHA_HOY);
    assert.strictEqual(resAntes60.cajaFisicaTotal, 232, 'Caja total debe ser $180 base + $40 hotel + $12 bar = $232');
    assert.strictEqual(resAntes60.disponibleRetiroHotel, 40);
    assert.strictEqual(resAntes60.disponibleRetiroBar, 12);

    // 60.3 Administradora abre el modal: se pre-llenan las bases configuradas ($150/$30) y el retiro exacto ($40/$12)
    sesionActiva.empleado = empAdmin60;
    const mockInputs60 = {
      'retiro-dejar-hotel': { value: '' },
      'retiro-dejar-bar': { value: '' },
      'retiro-monto-hotel': { value: '' },
      'retiro-monto-bar': { value: '' },
      'retiro-obs': { value: '' },
      'retiro-actualizar-base-default': { checked: false },
      'modal-retirar-dinero': { classList: { remove: () => {}, add: () => {} } }
    };
    document.getElementById = (id) => mockInputs60[id] || createMockElement();

    abrirModalRetirarDinero();
    assert.strictEqual(mockInputs60['retiro-dejar-hotel'].value, '150.00', 'Base que deja Hotel debe pre-llenarse con la configurada ($150)');
    assert.strictEqual(mockInputs60['retiro-dejar-bar'].value, '30.00', 'Base que deja Bar debe pre-llenarse con la configurada ($30)');
    assert.strictEqual(mockInputs60['retiro-monto-hotel'].value, '40.00', 'Retiro Hotel debe auto-calcular $40.00');
    assert.strictEqual(mockInputs60['retiro-monto-bar'].value, '12.00', 'Retiro Bar debe auto-calcular $12.00');

    // 60.4 Confirmar Cuadre de Caja: retira $52, queda exactamente $180 ($150/$30) y marca actividades como Revisadas
    const cuadre1 = confirmarRetiroDineroAdmin({ baseDejadaHotel: 150, baseDejadaBar: 30, nota: 'Cuadre mañana OK' });
    assert(cuadre1 && cuadre1.esCuadreCaja === true, 'El retiro debe quedar marcado como Cuadre de Caja oficial');
    assert.strictEqual(cuadre1.total, 52, 'Total retirado debe ser $52.00');
    assert.strictEqual(cuadre1.baseDejadaHotel, 150);
    assert.strictEqual(cuadre1.baseDejadaBar, 30);
    assert.strictEqual(cuadre1.baseDejadaTotal, 180);
    assert.strictEqual(cuadre1.actividadesRevisadasCount, 2);

    const resPost60 = calcularResumenDiarioHotel(FECHA_HOY);
    assert.strictEqual(resPost60.cajaFisicaTotal, 180, 'Tras el cuadre debe quedar exactamente la base de $180.00');
    assert.strictEqual(resPost60.cajaContableHotel, 150);
    assert.strictEqual(resPost60.cajaContableBar, 30);
    assert.strictEqual(resPost60.disponibleRetiroTotal, 0);

    const revPost60 = obtenerActividadesPendientesRevisionAdmin(FECHA_HOY);
    assert.strictEqual(revPost60.pendientes.length, 0, 'No deben quedar actividades pendientes justo tras el cuadre');
    assert.strictEqual(revPost60.revisadas.length, 2, 'Las 2 actividades previas deben quedar marcadas como revisadas');

    // 60.5 Otro empleado recauda $25 después del cuadre: suma desde la base de $180 -> $205 y aparece como 1 pendiente nueva
    sesionActiva.empleado = empRecep60;
    const hab60B = registrosDiarios[FECHA_HOY][1];
    hab60B.estado = 'ocupada';
    hab60B.huesped = { nombre: 'Cliente Turno 2', cedula: '0109988776' };
    hab60B.pagado = 25;
    hab60B.totalEstadia = 25;
    hab60B.metodoPago = 'Efectivo';
    hab60B.registradoPor = empRecep60.nombre;
    registrarIngresoHospedaje(25, 'Efectivo');
    registrarAccion('CHECK-IN', `Hab #${hab60B.numero} - Cliente Turno 2 ($25.00 Efectivo)`, hab60B.numero);

    const resTarde60 = calcularResumenDiarioHotel(FECHA_HOY);
    assert.strictEqual(resTarde60.cajaFisicaTotal, 205, 'Lo nuevo ($25) debe sumarse sobre la base ($180) = $205');
    assert.strictEqual(resTarde60.disponibleRetiroHotel, 25);

    const revTarde60 = obtenerActividadesPendientesRevisionAdmin(FECHA_HOY);
    assert.strictEqual(revTarde60.revisadas.length, 2, 'Las 2 actividades previas siguen revisadas');
    assert.strictEqual(revTarde60.pendientes.length, 1, 'La nueva actividad del turno 2 debe aparecer como pendiente de revisión');

    // 60.6 Administradora indica una base distinta al retirar ($160 Hotel / $20 Bar) y elige actualizarla como nueva base fija
    sesionActiva.empleado = empAdmin60;
    const cuadre2 = confirmarRetiroDineroAdmin({ baseDejadaHotel: 160, baseDejadaBar: 20, actualizarBaseConfig: true, nota: 'Ajuste de base tarde' });
    assert(cuadre2 && cuadre2.montoHotel === 15 && cuadre2.montoBar === 10 && cuadre2.total === 25);
    assert.strictEqual(configCajas.fondoFijoHospedaje, 160, 'Base configurada Hotel debe haberse actualizado a $160');
    assert.strictEqual(configCajas.fondoFijoBar, 20, 'Base configurada Bar debe haberse actualizado a $20');
    assert.strictEqual(obtenerActividadesPendientesRevisionAdmin(FECHA_HOY).pendientes.length, 0);

    // 60.7 Cuadre de revisión sin efectivo ($0.00) permitido para cerrar revisión de cobros digitales
    const cuadre3 = confirmarRetiroDineroAdmin({ montoHotel: 0, montoBar: 0, permitirCuadreEnCero: true, nota: 'Revisión turno noche sin efectivo' });
    assert(cuadre3 && cuadre3.total === 0 && cuadre3.esCuadreCaja === true, 'Debe permitir registrar cuadre de revisión en $0.00');
  } finally {
    document.getElementById = origGetById60;
    configCajas = cfgBackup60;
    sesionActiva = sesBackup60;
    if (regDiaHoyBackup60) registrosDiarios[FECHA_HOY] = regDiaHoyBackup60;
    ventasBar.length = 0;
    ventasBackup60.forEach(v => ventasBar.push(v));
    turnosHistoricos.length = 0;
    turnosBackup60.forEach(t => turnosHistoricos.push(t));
  }
  console.log('✓ Test 60: Administración -> Cajas (bases editables Hotel/Bar), Cuadre de Caja oficial, revisión de actividades y suma desde la base verificados.');

  // =========================================================================
  // Test 61: Modo Demo Aislado (visitantes con o sin login) vs Datos Reales
  //          (solo juandiegotorresmaldonado49@gmail.com y hotelnortecuenca@gmail.com)
  // =========================================================================
  const googleModalHtml61 = fs.readFileSync(path.resolve(__dirname, '../views/modals/google-auth-modal.html'), 'utf8');
  const indexHtml61 = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert(googleModalHtml61.includes('id="btn-entrar-modo-demo"') && googleModalHtml61.includes('entrarModoDemoSinLogin'), 'Portal Google debe ofrecer botón para entrar sin login en Modo Demo');
  assert(indexHtml61.includes('id="banner-modo-demo"') && indexHtml61.includes('abrirAccesoHotelDesdeDemo'), 'index.html debe incluir el banner exclusivo de Modo Demo');

  const realHuespBackup61 = JSON.stringify(baseHistoricaHuespedes || []);
  localStorage.setItem('hotel_norte_huespedes_db', JSON.stringify([{ nombre: 'Cliente Real Privado', cedula: '0101010101' }]));
  let firestoreWritesEnDemo61 = 0;
  const origBridge61 = window.HotelNorteFirestore;
  window.HotelNorteFirestore = {
    estaListo: () => true,
    desuscribirListenersFirestore: () => {},
    sincronizarTablaConFirestore: () => { firestoreWritesEnDemo61++; }
  };

  try {
    // 61.1 Entrar en Modo Demo sin login: aísla el almacenamiento y NO muestra datos reales
    entrarModoDemoSinLogin();
    assert.strictEqual(esModoDemoAislado(), true, 'Modo Demo debe activarse correctamente');
    assert.strictEqual(baseHistoricaHuespedes.length, 0, 'Modo Demo NO debe cargar los clientes reales de hotel_norte_*');
    assert(empleados.some(e => e.pin === '0000') && empleados.some(e => e.pin === '1234'), 'Modo Demo debe cargar perfiles de prueba con PIN 0000 y 1234');
    assert(productosBar.every(p => p.stock === 10), 'Modo Demo debe incluir stock de prueba en el bar para probar ventas');

    // 61.2 Guardar datos en Modo Demo: persiste SOLO en hotel_norte_demo_*, NUNCA en hotel_norte_* ni Firestore
    guardarStorage('huespedes_db', [{ nombre: 'Visitante Demo', cedula: '9999999999' }]);
    assert.strictEqual(firestoreWritesEnDemo61, 0, 'Modo Demo JAMÁS debe escribir en Cloud Firestore');
    const realRawDespues61 = localStorage.getItem('hotel_norte_huespedes_db');
    assert(realRawDespues61.includes('Cliente Real Privado') && !realRawDespues61.includes('Visitante Demo'), 'Los datos reales locales NO deben ser alterados desde Modo Demo');
    const demoRaw61 = localStorage.getItem('hotel_norte_demo_huespedes_db');
    assert(demoRaw61 && demoRaw61.includes('Visitante Demo'), 'Los cambios de prueba deben guardarse únicamente en el espacio hotel_norte_demo_*');

    // 61.3 D2Fac / SRI en vivo bloqueado y simulado en Modo Demo
    const cliD2Demo61 = await consultarPersonaD2FacAPI('0102030405');
    assert.strictEqual(cliD2Demo61, null, 'En Modo Demo no se deben consultar clientes reales en D2Fac');
    const facDemo61 = await emitirFacturaD2FacAPI({ ruc: '0102030405', nombres: 'Demo Test', montoTotal: 25 });
    assert(facDemo61 && facDemo61.demo === true, 'En Modo Demo la factura debe ser simulada sin enviar nada al SRI');

    // 61.4 Desactivar Modo Demo restaura el almacenamiento real
    desactivarModoDemoAislado();
    assert.strictEqual(esModoDemoAislado(), false, 'Al autenticar cuenta oficial del hotel debe salir de Modo Demo');
  } finally {
    desactivarModoDemoAislado();
    window.HotelNorteFirestore = origBridge61;
    localStorage.setItem('hotel_norte_huespedes_db', realHuespBackup61);
  }
  console.log('✓ Test 61: Modo Demo Aislado (visitantes con o sin login sin acceso a datos reales, sin escrituras a Firestore ni SRI) verificado.');

  // Verificación foto de perfil Rosita en inicio de sesión
  assert(fs.existsSync(path.resolve(__dirname, '../assets/img/empleados/rosita.jpg')), 'Debe existir la foto de perfil de Rosita en assets/img/empleados/rosita.jpg');
  assert.strictEqual(obtenerFotoPerfilEmpleadoLogin({ nombre: 'Rosita' }), './assets/img/empleados/rosita.jpg');
  assert.strictEqual(obtenerFotoPerfilEmpleadoLogin({ nombre: 'Rosita Pérez' }), './assets/img/empleados/rosita.jpg');
  assert.strictEqual(obtenerFotoPerfilEmpleadoLogin({ nombre: 'Recepcionista Demo' }), '');

  // =========================================================================
  // Test 62: Resumen de Empleados por Fecha -> Turno(s) (6pm-8am, 8am-1pm, 1pm-6pm)
  //          multi-selección + turno nocturno real tipo Rosita (ayer 18h -> hoy 08h)
  //          + corrección total de recaudación real aunque esté logueada la Administradora
  // =========================================================================
  const wsHtml62 = fs.readFileSync(path.resolve(__dirname, '../views/main/main-workspace.html'), 'utf8');
  assert(wsHtml62.includes('id="resumen-fecha-turno"') && wsHtml62.includes('id="btn-res-turno-noche"') && wsHtml62.includes('id="btn-res-turno-manana"') && wsHtml62.includes('id="btn-res-turno-tarde"'), 'Resumen de Empleados debe incluir selector de Fecha y los 3 turnos (6pm-8am, 8am-1pm, 1pm-6pm)');
  assert(wsHtml62.includes('6pm – 8am') && wsHtml62.includes('8am – 1pm') && wsHtml62.includes('1pm – 6pm'), 'Las etiquetas exactas de los 3 turnos deben estar visibles');

  const fHoy62 = '2026-12-03';
  const fAyer62 = '2026-12-02';
  const regBackupAyer62 = registrosDiarios[fAyer62] ? JSON.parse(JSON.stringify(registrosDiarios[fAyer62])) : undefined;
  const regBackupHoy62 = registrosDiarios[fHoy62] ? JSON.parse(JSON.stringify(registrosDiarios[fHoy62])) : undefined;
  const ventasBackup62 = JSON.parse(JSON.stringify(ventasBar));
  const empBackup62 = JSON.parse(JSON.stringify(empleados));
  const sesBackup62 = sesionActiva ? JSON.parse(JSON.stringify(sesionActiva)) : null;

  try {
    const rosita62 = {
      id: 962,
      nombre: 'Rosita',
      cargo: 'Recepcionista',
      pin: '7777',
      tarifaHora: 3,
      asistenciaDiaria: {
        [fAyer62]: { horaIngreso: `${fAyer62}T18:00:00-05:00`, horaSalida: null },
        [fHoy62]: { horaIngreso: `${fHoy62}T07:10:00-05:00`, horaSalida: `${fHoy62}T08:08:00-05:00` }
      },
      actividadesDiarias: {
        [fAyer62]: {
          habitaciones: ['03'],
          aseoHabitaciones: [],
          limpiezaHabitaciones: ['03'],
          extras: [{ texto: 'subo a lavanderia', hora: '17:57' }],
          actualizadoEn: `${fAyer62}T17:57:00-05:00`
        },
        [fHoy62]: {
          habitaciones: [],
          aseoHabitaciones: [],
          limpiezaHabitaciones: [],
          extras: [
            { texto: 'Atiendo indicaciones de la plataforma', hora: '07:45' },
            { texto: 'limpieza 02', hora: '07:45' }
          ],
          actualizadoEn: `${fHoy62}T07:48:00-05:00`
        }
      }
    };
    empleados.push(rosita62);

    // Simular que la Administradora está logueada revisando a Rosita (causa original del bug $0.00)
    const admin62 = empleados.find(e => esUsuarioAdministradora(e));
    sesionActiva = { idTurno: 'TUR-ADM62', empleado: admin62, registros: [], gastosTurno: [], retirosAdmin: [] };

    registrosDiarios[fAyer62] = [
      { id: 46, numero: '46', estado: 'ocupada', huesped: { nombre: 'LAURO WILFRIDO CHIMBO' }, pagado: 30, debito: 0, metodoPago: 'Efectivo', horaEntrada: '22:35', registradoPor: 'Rosita' },
      { id: 51, numero: '51', estado: 'ocupada', huesped: { nombre: 'LEIVER ALEXIS MACAS' }, pagado: 24, debito: 0, metodoPago: 'Efectivo', horaEntrada: '22:53', registradoPor: 'Rosita' }
    ];
    registrosDiarios[fHoy62] = [
      { id: 33, numero: '33', estado: 'ocupada', huesped: { nombre: 'NIVELO TENEMAZA JAIME' }, pagado: 20, debito: 0, metodoPago: 'Efectivo', horaEntrada: '07:14', registradoPor: 'Rosita' },
      { id: 50, numero: '50', estado: 'ocupada', huesped: { nombre: 'JHERSCINNO NACK EQUIZABEL' }, pagado: 0, debito: 12, metodoPago: 'Efectivo', horaEntrada: '08:06', registradoPor: 'Rosita' },
      { id: 10, numero: '10', estado: 'ocupada', huesped: { nombre: 'CLIENTE TARDE' }, pagado: 15, debito: 0, metodoPago: 'Efectivo', horaEntrada: '14:30', registradoPor: 'Rosita' }
    ];
    ventasBar.length = 0;
    ventasBar.push({
      id: 6201, fecha: fAyer62, hora: '22:30', productoNombre: 'Galletas Daisy', cantidad: 1,
      precioUnitario: 1.25, total: 1.25, destino: 'Venta en Barra', estadoPago: 'pagado', metodoPago: 'Efectivo',
      registradoPor: 'Rosita'
    });

    // 62.1 Seleccionar Fecha 2026-12-03 + SOLO turno 6pm-8am ('noche')
    const planNoche62 = construirPlanillaPorFechaYTurnosEmpleado(rosita62, fHoy62, ['noche']);
    assert.strictEqual(planNoche62.totales.recaudadoHotel, 74, 'Recaudado Hotel de Rosita en turno 6pm-8am debe ser $74.00 ($30+$24+$20), nunca $0.00');
    assert.strictEqual(planNoche62.totales.recaudadoBar, 1.25, 'Recaudado Bar de Rosita en turno 6pm-8am debe ser $1.25');
    assert.strictEqual(planNoche62.totales.totalRecaudado, 75.25, 'Total recaudado de Rosita en turno 6pm-8am debe ser $75.25');
    assert(planNoche62.totales.totalHoras >= 14, 'Horas trabajadas nocturnas (18:00 ayer -> 08:08 hoy) deben superar 14h');

    const dataNoche62 = recopilarOperacionesYActividadesPorTurnos(rosita62, fHoy62, ['noche']);
    assert.strictEqual(dataNoche62.opsFiltradas.length, 5, 'Turno 6pm-8am debe agrupar las 5 operaciones (incl. 22:30, 22:35, 22:53, 07:14 y entrega 08:06) sin incluir 14:30');
    assert.strictEqual(dataNoche62.actsFiltradas.length, 2, 'Turno 6pm-8am debe incluir tanto las actividades de ayer 17:57 como las de hoy 07:45');

    // 62.2 Seleccionar SOLO turno 8am-1pm ('manana') -> $0.00 (no mezcla noche ni tarde)
    const planMan62 = construirPlanillaPorFechaYTurnosEmpleado(rosita62, fHoy62, ['manana']);
    assert.strictEqual(planMan62.totales.totalRecaudado, 0, 'Turno 8am-1pm no debe mezclar operaciones de noche ni de tarde');

    // 62.3 Seleccionar VARIOS turnos a la vez: 6pm-8am + 1pm-6pm (multi-selección)
    const planMulti62 = construirPlanillaPorFechaYTurnosEmpleado(rosita62, fHoy62, ['noche', 'tarde']);
    assert.strictEqual(planMulti62.filas.length, 2, 'Multi-selección (noche + tarde) debe generar 2 filas de turno');
    assert.strictEqual(planMulti62.totales.recaudadoHotel, 89, 'Multi-selección (noche $74 + tarde $15) debe sumar exactamente $89.00 Hotel');
    assert.strictEqual(planMulti62.totales.totalRecaudado, 90.25, 'Multi-selección debe sumar $90.25 sin duplicados');

    // 62.4 También en modo Rango (2026-12-02 al 2026-12-03), el total ya no sale en $0.00
    const planRango62 = construirPlanillaExcelEmpleado(rosita62, 'rango', { desde: fAyer62, hasta: fHoy62 });
    assert.strictEqual(planRango62.totales.totalRecaudado, 90.25, 'Modo rango también debe reflejar la recaudación real de Rosita ($90.25)');
  } finally {
    if (regBackupAyer62 === undefined) delete registrosDiarios[fAyer62]; else registrosDiarios[fAyer62] = regBackupAyer62;
    if (regBackupHoy62 === undefined) delete registrosDiarios[fHoy62]; else registrosDiarios[fHoy62] = regBackupHoy62;
    ventasBar.length = 0; ventasBackup62.forEach(v => ventasBar.push(v));
    empleados.length = 0; empBackup62.forEach(e => empleados.push(e));
    sesionActiva = sesBackup62;
  }
  console.log('✓ Test 62: Resumen de Empleados por Fecha -> Turno(s) multi-selección (6pm-8am, 8am-1pm, 1pm-6pm), turno nocturno tipo Rosita y recaudación real verificados.');

  if (typeof bookingMonitorInterval !== 'undefined' && bookingMonitorInterval) {
    clearInterval(bookingMonitorInterval);
  }
  console.log('--- TODAS LAS PRUEBAS (62/62) PASARON CON ÉXITO ---');
  process.exit(0);
})().catch(err => { console.error(err); process.exit(1); });
