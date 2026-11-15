/* ==========================================================================
   HOTEL NORTE — CONFIGURACIÓN GENERAL Y CONSTANTES DEL SISTEMA
   Archivo: src/config/constants.js
   Distribución Oficial según "DISPONIBILIDAD HN.pdf":
   - 61 Habitaciones Reales (35 base + 26 nuevas)
   - 4 Pisos (Planta Baja, 1° Piso Alto, 2° Piso Alto, 3° Piso Alto)
   - Capacidad Total: 155 Personas
   ========================================================================== */

const DISTRIBUCION_HOTEL_NORTE = [
  // PLANTA BAJA (6 habitaciones · Capacidad: 18 personas)
  {
    numero: '01',
    id: 1,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '02',
    id: 2,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '03',
    id: 3,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '08',
    id: 8,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS + 1 PLAZA Y MEDIA',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '09',
    id: 9,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 5,
    tipo: 'Familiar Quíntuple',
    categoriaFiltro: 'quintuple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 3 INDIVIDUALES',
    camas: 4,
    tarifa: 55
  },
  {
    numero: '10',
    id: 10,
    piso: 'PLANTA BAJA',
    pisoCorto: 'PB',
    pisoId: 'pb',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },

  // PRIMER PISO ALTO (15 habitaciones · Capacidad: 51 personas)
  {
    numero: '11',
    id: 11,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 5,
    tipo: 'Familiar Quíntuple',
    categoriaFiltro: 'quintuple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 3 INDIVIDUALES',
    camas: 4,
    tarifa: 55
  },
  {
    numero: '12',
    id: 12,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '13',
    id: 13,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '14',
    id: 14,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 4,
    tipo: 'Cuádruple',
    categoriaFiltro: 'cuadruple',
    descripcionCamas: '2 CAMAS DE 2 PLAZAS',
    camas: 2,
    tarifa: 45
  },
  {
    numero: '15',
    id: 15,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 5,
    tipo: 'Familiar Quíntuple (Litera)',
    categoriaFiltro: 'quintuple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS 1 INDIVIDUAL 1 LITERA',
    camas: 3,
    tarifa: 55
  },
  {
    numero: '16',
    id: 16,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 5,
    tipo: 'Familiar Quíntuple (Litera)',
    categoriaFiltro: 'quintuple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS 1 INDIVIDUAL Y 1LITERA',
    camas: 3,
    tarifa: 55
  },
  {
    numero: '37',
    id: 37,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 4,
    tipo: 'Cuádruple',
    categoriaFiltro: 'cuadruple',
    descripcionCamas: '2 CAMAS DE 2 PLAZAS',
    camas: 2,
    tarifa: 45
  },
  {
    numero: '51',
    id: 51,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '52',
    id: 52,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '53',
    id: 53,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 2,
    tipo: 'Doble Twin',
    categoriaFiltro: 'doble',
    descripcionCamas: '2 CAMAS INDIVIDUALES',
    camas: 2,
    tarifa: 30
  },
  {
    numero: '54',
    id: 54,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '55',
    id: 55,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '56',
    id: 56,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 1,
    tipo: 'Individual',
    categoriaFiltro: 'individual',
    descripcionCamas: '1 IDIVIDUAL',
    camas: 1,
    tarifa: 25
  },
  {
    numero: '57',
    id: 57,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '58',
    id: 58,
    piso: 'PRIMER PISO ALTO',
    pisoCorto: '1° Piso',
    pisoId: 'piso1',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },

  // SEGUNDO PISO ALTO (11 habitaciones · Capacidad: 23 personas)
  {
    numero: '17',
    id: 17,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '18',
    id: 18,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS + 1 PLAZA Y MEDIA',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '19',
    id: 19,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 4,
    tipo: 'Cuádruple',
    categoriaFiltro: 'cuadruple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 2 INDIVIDUALES',
    camas: 3,
    tarifa: 45
  },
  {
    numero: '59',
    id: 59,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '60',
    id: 60,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '61',
    id: 61,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '62',
    id: 62,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '63',
    id: 63,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '64',
    id: 64,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 5,
    tipo: 'Familiar Quíntuple',
    categoriaFiltro: 'quintuple',
    descripcionCamas: '2 CAMAS DE 2 PLAZAS Y 1 INDIVIDUAL',
    camas: 3,
    tarifa: 55
  },
  {
    numero: '65',
    id: 65,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 3,
    tipo: 'Triple',
    categoriaFiltro: 'triple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 1 INDUVIDUAL',
    camas: 2,
    tarifa: 35
  },
  {
    numero: '66',
    id: 66,
    piso: 'SEGUNDO PISO ALTO',
    pisoCorto: '2° Piso',
    pisoId: 'piso2',
    capacidad: 1,
    tipo: 'Individual',
    categoriaFiltro: 'individual',
    descripcionCamas: '1 CAMA INDIVIDUAL',
    camas: 1,
    tarifa: 25
  },

  // TERCER PISO ALTO (3 habitaciones · Capacidad: 8 personas)
  {
    numero: '20',
    id: 20,
    piso: 'TERCER PISO ALTO',
    pisoCorto: '3° Piso',
    pisoId: 'piso3',
    capacidad: 4,
    tipo: 'Cuádruple',
    categoriaFiltro: 'cuadruple',
    descripcionCamas: '1 CAMA DE 2 PLAZAS Y 2 INDIVIDUAL',
    camas: 3,
    tarifa: 45
  },
  {
    numero: '68',
    id: 68,
    piso: 'TERCER PISO ALTO',
    pisoCorto: '3° Piso',
    pisoId: 'piso3',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  },
  {
    numero: '69',
    id: 69,
    piso: 'TERCER PISO ALTO',
    pisoCorto: '3° Piso',
    pisoId: 'piso3',
    capacidad: 2,
    tipo: 'Matrimonial',
    categoriaFiltro: 'matrimonial',
    descripcionCamas: '1 CAMA DE 2 PLAZAS',
    camas: 1,
    tarifa: 30
  }
];

const CATALOGO_AUDIO_VERSION_2026 = '2026-11-audio-61h';

const PISOS_META_HOTEL_NORTE = {
  pb: { piso: 'PLANTA BAJA', pisoCorto: 'Planta Baja', pisoId: 'pb', orden: 1, nombre: 'Planta Baja' },
  piso1: { piso: 'PRIMER PISO ALTO', pisoCorto: '1° Piso', pisoId: 'piso1', orden: 2, nombre: 'Primer Piso Alto' },
  piso2: { piso: 'SEGUNDO PISO ALTO', pisoCorto: '2° Piso', pisoId: 'piso2', orden: 3, nombre: 'Segundo Piso Alto' },
  piso3: { piso: 'TERCER PISO ALTO', pisoCorto: '3° Piso', pisoId: 'piso3', orden: 4, nombre: 'Tercer Piso Alto' }
};

const TIPOS_META_CATALOGO = {
  individual: { capacidad: 1, tipo: 'Individual', categoriaFiltro: 'individual' },
  matrimonial: { capacidad: 2, tipo: 'Matrimonial', categoriaFiltro: 'matrimonial' },
  doble: { capacidad: 2, tipo: 'Doble Twin', categoriaFiltro: 'doble' },
  triple: { capacidad: 3, tipo: 'Triple', categoriaFiltro: 'triple' },
  cuadruple: { capacidad: 4, tipo: 'Cuádruple', categoriaFiltro: 'cuadruple' },
  quintuple: { capacidad: 5, tipo: 'Familiar Quíntuple', categoriaFiltro: 'quintuple' }
};

function crearHabitacionCatalogo(numero, pisoId, categoria, descripcionCamas, camas, tarifa, conBano) {
  const numStr = String(numero).padStart(2, '0');
  const pMeta = PISOS_META_HOTEL_NORTE[pisoId] || PISOS_META_HOTEL_NORTE.piso1;
  const tMeta = TIPOS_META_CATALOGO[categoria] || TIPOS_META_CATALOGO.matrimonial;
  return {
    numero: numStr,
    id: parseInt(numStr, 10),
    piso: pMeta.piso,
    pisoCorto: pMeta.pisoCorto,
    pisoId: pMeta.pisoId,
    capacidad: tMeta.capacidad,
    tipo: tMeta.tipo,
    categoriaFiltro: tMeta.categoriaFiltro,
    descripcionCamas,
    camas,
    tarifa,
    conBano: conBano !== false
  };
}

function ordenarListaHabitacionesCatalogo(lista) {
  if (!Array.isArray(lista)) return [];
  return [...lista].sort((a, b) => {
    const oa = PISOS_META_HOTEL_NORTE[a?.pisoId]?.orden || 99;
    const ob = PISOS_META_HOTEL_NORTE[b?.pisoId]?.orden || 99;
    if (oa !== ob) return oa - ob;
    const na = parseInt(a?.numero, 10) || Number(a?.id) || 0;
    const nb = parseInt(b?.numero, 10) || Number(b?.id) || 0;
    return na - nb;
  });
}

// Actualizar Hab #37 según relevamiento de audio (con baño, matrimonial + individual)
const _hab37Base = DISTRIBUCION_HOTEL_NORTE.find(x => x.id === 37);
if (_hab37Base) {
  Object.assign(_hab37Base, crearHabitacionCatalogo('37', 'piso1', 'triple', '1 CAMA MATRIMONIAL Y 1 INDIVIDUAL', 2, 35, true));
}

// Normalizar baño privado en base previa y anexar las 26 habitaciones nuevas relevadas
DISTRIBUCION_HOTEL_NORTE.forEach(h => {
  if (typeof h.conBano !== 'boolean') h.conBano = true;
});

[
  ['05', 'pb', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['06', 'pb', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['23', 'piso1', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 25, false],
  ['24', 'piso1', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 25, false],
  ['25', 'piso1', 'triple', '3 CAMAS INDIVIDUALES', 3, 30, false],
  ['26', 'piso1', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['27', 'piso1', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 25, false],
  ['28', 'piso1', 'triple', '1 CAMA MATRIMONIAL Y 1 INDIVIDUAL', 2, 35, true],
  ['29', 'piso1', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['30', 'piso1', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 25, false],
  ['31', 'piso1', 'doble', '2 CAMAS INDIVIDUALES', 2, 25, false],
  ['32', 'piso1', 'doble', '2 CAMAS INDIVIDUALES', 2, 25, false],
  ['33', 'piso1', 'doble', '2 CAMAS INDIVIDUALES', 2, 25, false],
  ['34', 'piso1', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['35', 'piso1', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false],
  ['36', 'piso1', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 25, false],
  ['41', 'piso2', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 30, true],
  ['42', 'piso2', 'doble', '2 CAMAS INDIVIDUALES', 2, 30, true],
  ['43', 'piso2', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 30, true],
  ['44', 'piso2', 'cuadruple', '1 CAMA MATRIMONIAL Y 2 INDIVIDUALES', 3, 45, true],
  ['45', 'piso2', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 30, true],
  ['46', 'piso2', 'matrimonial', '1 CAMA MATRIMONIAL', 1, 30, true],
  ['47', 'piso2', 'triple', '1 CAMA MATRIMONIAL Y 1 INDIVIDUAL', 2, 35, true],
  ['48', 'piso2', 'quintuple', '1 CAMA MATRIMONIAL Y 3 INDIVIDUALES', 4, 55, true],
  ['49', 'piso2', 'quintuple', '1 CAMA MATRIMONIAL Y 3 INDIVIDUALES', 4, 55, true],
  ['50', 'piso2', 'individual', '1 CAMA INDIVIDUAL', 1, 20, false]
].forEach(([num, pisoId, cat, desc, camas, tarifa, conBano]) => {
  const numId = parseInt(num, 10);
  if (!DISTRIBUCION_HOTEL_NORTE.some(x => x.id === numId)) {
    DISTRIBUCION_HOTEL_NORTE.push(crearHabitacionCatalogo(num, pisoId, cat, desc, camas, tarifa, conBano));
  }
});

DISTRIBUCION_HOTEL_NORTE.sort((a, b) => {
  const oa = PISOS_META_HOTEL_NORTE[a.pisoId]?.orden || 99;
  const ob = PISOS_META_HOTEL_NORTE[b.pisoId]?.orden || 99;
  return oa !== ob ? oa - ob : a.id - b.id;
});

function calcularResumenCatalogoHabitaciones(lista = DISTRIBUCION_HOTEL_NORTE) {
  const arr = Array.isArray(lista) ? lista : [];
  const capTotal = arr.reduce((s, h) => s + Number(h.capacidad || 0), 0);
  const pisos = {};
  ['pb', 'piso1', 'piso2', 'piso3'].forEach(pid => {
    const sub = arr.filter(h => h.pisoId === pid);
    pisos[pid] = {
      cantidadHabitaciones: sub.length,
      capacidadTotal: sub.reduce((s, h) => s + Number(h.capacidad || 0), 0)
    };
  });
  const tipos = { todos: arr.length };
  Object.keys(TIPOS_META_CATALOGO).forEach(tid => {
    tipos[tid] = arr.filter(h => h.categoriaFiltro === tid).length;
  });
  return { totalHabitaciones: arr.length, capacidadTotal: capTotal, pisos, tipos };
}

const _RESUMEN_CATALOGO_INICIAL = calcularResumenCatalogoHabitaciones(DISTRIBUCION_HOTEL_NORTE);

const PISOS_HOTEL_NORTE = [
  { id: 'todos', label: 'Todos', nombre: 'Todos los Pisos', cantidadHabitaciones: _RESUMEN_CATALOGO_INICIAL.totalHabitaciones, capacidadTotal: _RESUMEN_CATALOGO_INICIAL.capacidadTotal },
  { id: 'pb', label: 'Planta Baja', nombre: 'Planta Baja', ..._RESUMEN_CATALOGO_INICIAL.pisos.pb },
  { id: 'piso1', label: '1° Piso', nombre: 'Primer Piso Alto', ..._RESUMEN_CATALOGO_INICIAL.pisos.piso1 },
  { id: 'piso2', label: '2° Piso', nombre: 'Segundo Piso Alto', ..._RESUMEN_CATALOGO_INICIAL.pisos.piso2 },
  { id: 'piso3', label: '3° Piso', nombre: 'Tercer Piso Alto', ..._RESUMEN_CATALOGO_INICIAL.pisos.piso3 },
];

const TIPOS_HABITACION_HOTEL_NORTE = [
  { id: 'todos', label: `Todos (${_RESUMEN_CATALOGO_INICIAL.tipos.todos})`, personas: null },
  { id: 'individual', label: `Individual · 1 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.individual})`, personas: 1 },
  { id: 'matrimonial', label: `Matrimonial · 2 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.matrimonial})`, personas: 2 },
  { id: 'doble', label: `Doble Twin · 2 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.doble})`, personas: 2 },
  { id: 'triple', label: `Triple · 3 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.triple})`, personas: 3 },
  { id: 'cuadruple', label: `Cuádruple · 4 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.cuadruple})`, personas: 4 },
  { id: 'quintuple', label: `Quíntuple · 5 Pers. (${_RESUMEN_CATALOGO_INICIAL.tipos.quintuple})`, personas: 5 }
];

const TURNOS_HOTEL_NORTE = {
  MANANA: 'Mañana (08:00 – 13:00)',
  TARDE: 'Tarde (13:00 – 18:00)',
  NOCHE: 'Noche (18:00 – 08:00)',
  SUPERVISION: 'Supervisión General',
};

const MIGRACION_TURNOS_LEGACY = {
  'Mañana (08:00 – 17:00)': TURNOS_HOTEL_NORTE.MANANA,
  'Tarde (14:00 – 22:00)': TURNOS_HOTEL_NORTE.TARDE,
  'Noche (22:00 – 06:00)': TURNOS_HOTEL_NORTE.NOCHE,
};

const EMPLEADOS_DEFAULT = [
  { id: 1, nombre: 'Wilson Paredes',  cargo: 'Recepcionista',  pin: '1234', turno: TURNOS_HOTEL_NORTE.MANANA, color: 'bg-slate-800', tarifaHora: 0, asistenciaDiaria: {} },
  { id: 2, nombre: 'Denis Salazar',   cargo: 'Recepcionista',  pin: '5678', turno: TURNOS_HOTEL_NORTE.NOCHE,  color: 'bg-blue-800',  tarifaHora: 0, asistenciaDiaria: {} },
  { id: 3, nombre: 'Carmen Rojas',    cargo: 'Recepcionista',  pin: '9012', turno: TURNOS_HOTEL_NORTE.TARDE,  color: 'bg-teal-800',  tarifaHora: 0, asistenciaDiaria: {} },
  { id: 4, nombre: 'Administradora General', cargo: 'Administración', pin: '0000', turno: TURNOS_HOTEL_NORTE.SUPERVISION, color: 'bg-purple-900', tarifaHora: 0, asistenciaDiaria: {} },
];

const CATEGORIAS_BAR = [
  'Todos',
  'Bebidas Frías',
  'Cervezas y Licores',
  'Cafetería y Calientes',
  'Snacks y Golosinas'
];

const PRODUCTOS_BAR_DEFAULT = [
  { id: 1, codigo: 'BAR-001', nombre: 'Agua Sin Gas (500ml)', categoria: 'Bebidas Frías', precio: 1.00, stock: 40, icon: '💧' },
  { id: 2, codigo: 'BAR-002', nombre: 'Agua Güitig con Gas (500ml)', categoria: 'Bebidas Frías', precio: 1.50, stock: 35, icon: '🫧' },
  { id: 3, codigo: 'BAR-003', nombre: 'Coca Cola Regular (350ml)', categoria: 'Bebidas Frías', precio: 1.50, stock: 30, icon: '🥤' },
  { id: 4, codigo: 'BAR-004', nombre: 'Coca Cola Sin Azúcar (350ml)', categoria: 'Bebidas Frías', precio: 1.50, stock: 25, icon: '🥤' },
  { id: 5, codigo: 'BAR-005', nombre: 'Sprite / Fanta (350ml)', categoria: 'Bebidas Frías', precio: 1.50, stock: 20, icon: '🥤' },
  { id: 6, codigo: 'BAR-006', nombre: 'Cerveza Club Premium (330ml)', categoria: 'Cervezas y Licores', precio: 2.50, stock: 28, icon: '🍺' },
  { id: 7, codigo: 'BAR-007', nombre: 'Cerveza Pilsener (330ml)', categoria: 'Cervezas y Licores', precio: 2.25, stock: 32, icon: '🍺' },
  { id: 8, codigo: 'BAR-008', nombre: 'Cerveza Corona Extra (355ml)', categoria: 'Cervezas y Licores', precio: 3.50, stock: 18, icon: '🍻' },
  { id: 9, codigo: 'BAR-009', nombre: 'Gatorade Frutas / Mora (500ml)', categoria: 'Bebidas Frías', precio: 2.00, stock: 20, icon: '⚡' },
  { id: 10, codigo: 'BAR-010', nombre: 'Red Bull Energy Drink (250ml)', categoria: 'Bebidas Frías', precio: 3.50, stock: 15, icon: '⚡' },
  { id: 11, codigo: 'BAR-011', nombre: 'Café Americano Pasado', categoria: 'Cafetería y Calientes', precio: 1.50, stock: 50, icon: '☕' },
  { id: 12, codigo: 'BAR-012', nombre: 'Café con Leche / Capuchino', categoria: 'Cafetería y Calientes', precio: 2.00, stock: 40, icon: '☕' },
  { id: 13, codigo: 'BAR-013', nombre: 'Té Aromático / Manzanilla', categoria: 'Cafetería y Calientes', precio: 1.25, stock: 30, icon: '🫖' },
  { id: 14, codigo: 'BAR-014', nombre: 'Sandwich Mixto Caliente', categoria: 'Cafetería y Calientes', precio: 3.00, stock: 15, icon: '🥪' },
  { id: 15, codigo: 'BAR-015', nombre: 'Papas Ruffles / Lays', categoria: 'Snacks y Golosinas', precio: 1.25, stock: 25, icon: '🥔' },
  { id: 16, codigo: 'BAR-016', nombre: 'Doritos Queso Atrevido', categoria: 'Snacks y Golosinas', precio: 1.25, stock: 20, icon: '🧀' },
  { id: 17, codigo: 'BAR-017', nombre: 'Chocolates Manicho / Galak', categoria: 'Snacks y Golosinas', precio: 1.00, stock: 30, icon: '🍫' },
  { id: 18, codigo: 'BAR-018', nombre: 'Galletas Oreo Original', categoria: 'Snacks y Golosinas', precio: 1.00, stock: 25, icon: '🍪' }
];

// Sin datos ficticios ni huéspedes simulados
const TURNOS_HISTORICOS_DEFAULT = [];
const HUESPEDES_DEFAULT = [];

// Configuración de Fondo Fijo de Cajas Independientes (Hospedaje y Bar)
const CONFIG_CAJAS_DEFAULT = {
  fondoFijoHospedaje: 200.00,
  fondoFijoBar: 50.00
};

const D2FAC_CONFIG = {
  apiBase: 'https://www.vmredes.com/facturasApp/',
  rucUsuario: '0301752861001',
  passUsuario: '0301752861',
  razonSocialEmisor: 'TORRES ROBLES EDGAR ALFREDO',
  nombreComercial: 'HOTEL NORTE',
  establecimiento: '001-002',
  servicioHospedaje: {
    idPromocion: '23893',
    codigo: 'x001',
    codigoAuxiliar: '23893',
    titulo: 'SERVICIO DE HOSPEDAJE ',
    ivaPorcentaje: 15
  }
};
