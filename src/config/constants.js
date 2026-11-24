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

const CATALOGO_AUDIO_VERSION_2026 = '2026-11-audio-61h-tarifas';

const TARIFAS_MOMENTOS_HOTEL_NORTE = {
  unaHora: 12,
  dosATresHoras: 15,
  maxHorasRecomendadas: 3
};

const CONFIG_TEMPORADA_DEFAULT = {
  modo: 'normal', // 'normal' | 'fin_semana' | 'feriado'
  precioMatrimonialFinSemana: 25,
  recargoFeriadoPorPersona: 3,
  precioMatrimonialFeriado: 30,
  incluirEconomicasFeriado: true,
  etiquetaFeriado: 'Feriado'
};

/**
 * Reglas tarifarias oficiales por habitación dictadas por la gerencia (audios 23/11/2026):
 * - Baño compartido ($8/pers): 04, 05, 06, 23–27, 29–36
 * - Remodeladas Booking (~$19/2p): 21, 22
 * - Individuales cama pequeña ($10 fijo): 56, 66, 67
 * - Económicas con baño privado ($10/pers incluso 1 persona, no cambian en fin de semana salvo feriado): 41–50
 * - Estándar por persona ($10/pers): 11, 12, 15, 16, 20, 28, 37, 64, 65
 * - Interiores buenas con cama doble ($10/pers; 1 sola persona = $12; en fin de semana bueno matrimoniales suben a $25): 17, 55, 57, 58, 63, 68, 69
 * - Matrimoniales con ventana y Doble #53 ($25 pareja; 1 persona = $12): 03, 10, 51, 52, 53, 59, 60, 61, 62
 * - Multi-persona con ventana ($12/pers): 01, 02, 08, 13, 14, 18, 19, 54
 * - Familiar Especial #09: $50 entren 4 o 5 personas (1–3 pers a $12/pers)
 */
const REGLAS_TARIFA_HABITACIONES_OFICIAL = (() => {
  const m = {};
  const set = (ids, cfg) => ids.forEach(id => { m[id] = { ...cfg }; });

  // Baño compartido: $8 por persona
  set([4, 5, 6, 23, 24, 25, 26, 27, 29, 30, 31, 32, 33, 34, 35, 36], {
    reglaTarifa: 'por_persona',
    precioPorPersona: 8,
    precio1Persona: 8,
    precioPareja: null,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: true,
    aplicaFinDeSemana: false
  });

  // Remodeladas Booking (21, 22)
  set([21, 22], {
    reglaTarifa: 'remodelada_booking',
    precioPorPersona: 9.5,
    precio1Persona: 19,
    precioPareja: 19,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: false,
    aplicaFinDeSemana: false
  });

  // Las 3 individuales pequeñas de $10
  set([56, 66, 67], {
    reglaTarifa: 'individual_pequena',
    precioPorPersona: 10,
    precio1Persona: 10,
    precioPareja: 10,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: true,
    aplicaFinDeSemana: false
  });

  // Económicas 41–50: $10 por persona incluso si entra 1 sola persona (no cambian en fin de semana)
  set([41, 42, 43, 44, 45, 46, 47, 48, 49, 50], {
    reglaTarifa: 'economica_privada',
    precioPorPersona: 10,
    precio1Persona: 10,
    precioPareja: null,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: true,
    aplicaFinDeSemana: false
  });

  // Habitaciones de $10 por persona (multi-persona estándar)
  set([11, 12, 15, 16, 20, 28, 37, 64, 65], {
    reglaTarifa: 'por_persona',
    precioPorPersona: 10,
    precio1Persona: 10,
    precioPareja: null,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: false,
    aplicaFinDeSemana: false
  });

  // Interiores buenas matrimoniales sin ventana: 1p=$12, 2p=$20 (suben a $25 en Fin de Semana Bueno)
  set([17, 57, 58, 63, 68, 69], {
    reglaTarifa: 'matrimonial_interior',
    precioPorPersona: 10,
    precio1Persona: 12,
    precioPareja: 20,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: false,
    aplicaFinDeSemana: true
  });

  // Triple interior #55: $10/pers, si entra 1 solo = $12
  set([55], {
    reglaTarifa: 'interior_doble',
    precioPorPersona: 10,
    precio1Persona: 12,
    precioPareja: 20,
    precioGrupo45: null,
    conVentana: false,
    esEconomica: false,
    aplicaFinDeSemana: false
  });

  // Matrimoniales con ventana y Doble #53: $25 pareja (no $24), 1p=$12
  set([3, 10, 51, 52, 53, 59, 60, 61, 62], {
    reglaTarifa: 'matrimonial_ventana',
    precioPorPersona: 12,
    precio1Persona: 12,
    precioPareja: 25,
    precioGrupo45: null,
    conVentana: true,
    esEconomica: false,
    aplicaFinDeSemana: true
  });

  // Habitaciones multi-persona con ventana: $12 por persona
  set([1, 2, 8, 13, 14, 18, 19, 54], {
    reglaTarifa: 'por_persona_ventana',
    precioPorPersona: 12,
    precio1Persona: 12,
    precioPareja: null,
    precioGrupo45: null,
    conVentana: true,
    esEconomica: false,
    aplicaFinDeSemana: false
  });

  // Familiar Especial #09: $50 entren 4 o 5 personas
  set([9], {
    reglaTarifa: 'familiar_09',
    precioPorPersona: 12,
    precio1Persona: 12,
    precioPareja: null,
    precioGrupo45: 50,
    conVentana: true,
    esEconomica: false,
    aplicaFinDeSemana: false
  });

  return m;
})();

function obtenerTarifaReferenciaOficialHab(hab) {
  if (!hab) return 20;
  const r = REGLAS_TARIFA_HABITACIONES_OFICIAL[Number(hab.id)] || null;
  if (!r) return Number(hab.tarifa || 20);
  if (r.reglaTarifa === 'familiar_09') return 50;
  if (r.reglaTarifa === 'individual_pequena') return 10;
  if (r.reglaTarifa === 'remodelada_booking') return 19;
  if (r.reglaTarifa === 'matrimonial_ventana') return 25;
  if (r.reglaTarifa === 'matrimonial_interior') return 20;
  const cap = Math.max(1, Number(hab.capacidad || 1));
  return Math.round(r.precioPorPersona * cap * 100) / 100;
}

function aplicarReglaTarifaOficialAHabitacion(h) {
  if (!h) return h;
  const r = REGLAS_TARIFA_HABITACIONES_OFICIAL[Number(h.id)];
  if (!r) return h;
  Object.assign(h, {
    reglaTarifa: r.reglaTarifa,
    precioPorPersona: r.precioPorPersona,
    precio1Persona: r.precio1Persona,
    precioPareja: r.precioPareja,
    precioGrupo45: r.precioGrupo45,
    conVentana: r.conVentana,
    esEconomica: r.esEconomica,
    aplicaFinDeSemana: r.aplicaFinDeSemana,
    tarifa: obtenerTarifaReferenciaOficialHab(h)
  });
  return h;
}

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

DISTRIBUCION_HOTEL_NORTE.forEach(h => aplicarReglaTarifaOficialAHabitacion(h));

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

const CATALOGO_BAR_VERSION_2026 = '2026-11-bar-42p-s0';

const CATEGORIAS_BAR = [
  'Todos',
  'Bebidas',
  'Galletas',
  'Dulces',
  'Aseo'
];


const PRODUCTOS_BAR_DEFAULT = [
  // BEBIDAS (24)
  { id: 1,  codigo: 'BEB-01', nombre: 'Cola Coca Pequeña',      categoria: 'Bebidas',  precio: 0.75, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 2,  codigo: 'BEB-02', nombre: 'Cola Coca Litro',        categoria: 'Bebidas',  precio: 1.50, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 3,  codigo: 'BEB-03', nombre: 'Cola Sprite Pequeña',    categoria: 'Bebidas',  precio: 0.75, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 4,  codigo: 'BEB-04', nombre: 'Cola Sprite Litro',      categoria: 'Bebidas',  precio: 1.50, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 5,  codigo: 'BEB-05', nombre: 'Cola Fiora Pequeña',     categoria: 'Bebidas',  precio: 0.75, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 6,  codigo: 'BEB-06', nombre: 'Cola Fiora Litro',       categoria: 'Bebidas',  precio: 1.50, stock: 0, icon: '🥤', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 7,  codigo: 'BEB-07', nombre: 'Cola Fanta Pequeña',     categoria: 'Bebidas',  precio: 0.75, stock: 0, icon: '🍊', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 8,  codigo: 'BEB-08', nombre: 'Cola Fanta Litro',       categoria: 'Bebidas',  precio: 1.50, stock: 0, icon: '🍊', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 9,  codigo: 'BEB-09', nombre: 'Agua 1/2 Litro',         categoria: 'Bebidas',  precio: 0.75, stock: 0, icon: '💧', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 10, codigo: 'BEB-10', nombre: 'Agua Litro',             categoria: 'Bebidas',  precio: 1.00, stock: 0, icon: '💧', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 11, codigo: 'BEB-11', nombre: 'Agua Galón',             categoria: 'Bebidas',  precio: 2.00, stock: 0, icon: '🚰', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 12, codigo: 'BEB-12', nombre: 'Jugo Natura',            categoria: 'Bebidas',  precio: 1.00, stock: 0, icon: '🧃', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 13, codigo: 'BEB-13', nombre: 'Power Litro',            categoria: 'Bebidas',  precio: 1.50, stock: 0, icon: '⚡', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 14, codigo: 'BEB-14', nombre: 'Power Pequeño',          categoria: 'Bebidas',  precio: 1.00, stock: 0, icon: '⚡', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 15, codigo: 'BEB-15', nombre: 'Fuze Tea',               categoria: 'Bebidas',  precio: 1.00, stock: 0, icon: '🧋', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 16, codigo: 'BEB-16', nombre: 'Caffe Lato',             categoria: 'Bebidas',  precio: 2.00, stock: 0, icon: '☕', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 17, codigo: 'BEB-17', nombre: 'Cerveza Pilsener',       categoria: 'Bebidas',  precio: 2.00, stock: 0, icon: '🍺', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 18, codigo: 'BEB-18', nombre: 'Cerveza Corona',         categoria: 'Bebidas',  precio: 3.00, stock: 0, icon: '🍻', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 19, codigo: 'BEB-19', nombre: 'Monster',                categoria: 'Bebidas',  precio: 3.00, stock: 0, icon: '⚡', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 20, codigo: 'BEB-20', nombre: 'Cerveza Club',           categoria: 'Bebidas',  precio: 2.00, stock: 0, icon: '🍺', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 21, codigo: 'BEB-21', nombre: 'Leche Toni',             categoria: 'Bebidas',  precio: 1.25, stock: 0, icon: '🥛', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 22, codigo: 'BEB-22', nombre: 'Coca Lata',              categoria: 'Bebidas',  precio: 2.00, stock: 0, icon: '🥫', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 23, codigo: 'BEB-23', nombre: 'Toni Mix',               categoria: 'Bebidas',  precio: 1.25, stock: 0, icon: '🥛', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 24, codigo: 'BEB-24', nombre: 'Toni Bebible',           categoria: 'Bebidas',  precio: 1.25, stock: 0, icon: '🥛', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  // GALLETAS (7)
  { id: 25, codigo: 'GAL-01', nombre: 'Galletas Ricas',         categoria: 'Galletas', precio: 0.75, stock: 0, icon: '🍪', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 26, codigo: 'GAL-02', nombre: 'Galletas Daisy',         categoria: 'Galletas', precio: 1.25, stock: 0, icon: '🍪', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 27, codigo: 'GAL-03', nombre: 'Galletas Oreo',          categoria: 'Galletas', precio: 0.75, stock: 0, icon: '🍪', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 28, codigo: 'GAL-04', nombre: 'Galletas Amor',          categoria: 'Galletas', precio: 1.25, stock: 0, icon: '🍪', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 29, codigo: 'GAL-05', nombre: 'Taco Vainilla / Sal',    categoria: 'Galletas', precio: 1.00, stock: 0, icon: '🥨', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 30, codigo: 'GAL-06', nombre: 'Papa Grande',            categoria: 'Galletas', precio: 1.25, stock: 0, icon: '🥔', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 31, codigo: 'GAL-07', nombre: 'Papa Pequeña - Chifle',  categoria: 'Galletas', precio: 0.80, stock: 0, icon: '🥔', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  // DULCES (6)
  { id: 32, codigo: 'DUL-01', nombre: 'Manichos',               categoria: 'Dulces',   precio: 0.75, stock: 0, icon: '🍫', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 33, codigo: 'DUL-02', nombre: 'Galak',                  categoria: 'Dulces',   precio: 0.75, stock: 0, icon: '🍫', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 34, codigo: 'DUL-03', nombre: 'Chupetes',               categoria: 'Dulces',   precio: 0.25, stock: 0, icon: '🍭', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 35, codigo: 'DUL-04', nombre: 'Maní Dulce / Sal',       categoria: 'Dulces',   precio: 0.50, stock: 0, icon: '🥜', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 36, codigo: 'DUL-05', nombre: 'Chifle Sal',             categoria: 'Dulces',   precio: 0.50, stock: 0, icon: '🍌', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 37, codigo: 'DUL-06', nombre: 'Chifle Dulce',           categoria: 'Dulces',   precio: 0.50, stock: 0, icon: '🍌', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  // ASEO (5)
  { id: 38, codigo: 'ASE-01', nombre: 'Pasta Dental',           categoria: 'Aseo',     precio: 1.00, stock: 0, icon: '🪥', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 39, codigo: 'ASE-02', nombre: 'Cepillo Dental',         categoria: 'Aseo',     precio: 1.00, stock: 0, icon: '🪥', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 40, codigo: 'ASE-03', nombre: 'Desodorante Grande',     categoria: 'Aseo',     precio: 3.00, stock: 0, icon: '🧴', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 41, codigo: 'ASE-04', nombre: 'Rasuradora',             categoria: 'Aseo',     precio: 1.75, stock: 0, icon: '🪒', catalogoVersion: CATALOGO_BAR_VERSION_2026 },
  { id: 42, codigo: 'ASE-05', nombre: 'Naipe',                  categoria: 'Aseo',     precio: 1.50, stock: 0, icon: '🃏', catalogoVersion: CATALOGO_BAR_VERSION_2026 }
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
