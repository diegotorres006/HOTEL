/* ==========================================================================
   HOTEL NORTE — ENRUTADOR DE 10 VERSIONES VISUALES (/v1 a /v10)
   Archivo: src/config/theme-router.js
   Misma lógica, mismos paneles y botones; cambia únicamente la apariencia.
   ========================================================================== */

const HOTEL_NORTE_THEMES = {
  v1: {
    id: 'v1',
    numero: 1,
    nombre: 'Elegancia Neutra & Pastel',
    subtitulo: 'Formalidad Suave',
    modo: 'light',
    headerModo: 'light',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v2: {
    id: 'v2',
    numero: 2,
    nombre: 'Corporativo Bancario Suizo',
    subtitulo: 'Claridad Ejecutiva',
    modo: 'light',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600;700&display=swap'
  },
  v3: {
    id: 'v3',
    numero: 3,
    nombre: 'Hotel Boutique Champán & Piedra',
    subtitulo: 'Hospitalidad 5 Estrellas',
    modo: 'light',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v4: {
    id: 'v4',
    numero: 4,
    nombre: 'Obsidiana & Oro Real',
    subtitulo: 'Ejecutivo Oscuro Refinado',
    modo: 'dark',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v5: {
    id: 'v5',
    numero: 5,
    nombre: 'Minimalismo Nórdico Escandinavo',
    subtitulo: 'Pureza & Velocidad',
    modo: 'light',
    headerModo: 'light',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v6: {
    id: 'v6',
    numero: 6,
    nombre: 'Esmeralda & Grafito Gerencial',
    subtitulo: 'Tesorería & Control',
    modo: 'light',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600;700&display=swap'
  },
  v7: {
    id: 'v7',
    numero: 7,
    nombre: 'Azul Noche & Titanio',
    subtitulo: 'Centro de Control Tecnológico',
    modo: 'dark',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v8: {
    id: 'v8',
    numero: 8,
    nombre: 'Terracota Andina & Piedra Clara',
    subtitulo: 'Identidad Local Empresarial',
    modo: 'light',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Source+Sans+3:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v9: {
    id: 'v9',
    numero: 9,
    nombre: 'Monocromo Editorial & Acento Zafiro',
    subtitulo: 'Alta Gerencia Ultra Formal',
    modo: 'light',
    headerModo: 'dark',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap'
  },
  v10: {
    id: 'v10',
    numero: 10,
    nombre: 'Cristal Claro & Azul Cielo Ejecutivo',
    subtitulo: 'Moderno Luminoso',
    modo: 'light',
    headerModo: 'light',
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap'
  }
};

function normalizarIdTemaHotelNorte(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  if (Object.prototype.hasOwnProperty.call(HOTEL_NORTE_THEMES, s)) return s;
  const numMatch = s.match(/^v?(10|[1-9])$/);
  if (numMatch) {
    const id = 'v' + numMatch[1];
    if (Object.prototype.hasOwnProperty.call(HOTEL_NORTE_THEMES, id)) return id;
  }
  return null;
}

function resolverTemaDesdeURL(pathname, search) {
  const pathStr = String(pathname || '');
  const mPath = pathStr.match(/\/v(10|[1-9])(?:\/|$)/i);
  if (mPath) {
    return 'v' + mPath[1];
  }

  const queryStr = String(search || '');
  if (queryStr) {
    try {
      const params = new URLSearchParams(queryStr);
      const qTema = params.get('tema') || params.get('theme') || params.get('diseno') || params.get('version');
      const norm = normalizarIdTemaHotelNorte(qTema);
      if (norm) return norm;
    } catch (e) {}
  }

  return 'v4';
}

function aplicarTemaHotelNorte(temaIdOverride = null) {
  const pathActual = typeof location !== 'undefined' ? location.pathname : '';
  const searchActual = typeof location !== 'undefined' ? location.search : '';
  const idResuelto = normalizarIdTemaHotelNorte(temaIdOverride) || resolverTemaDesdeURL(pathActual, searchActual);
  const cfg = HOTEL_NORTE_THEMES[idResuelto] || HOTEL_NORTE_THEMES.v4;

  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-hn-theme', cfg.id);
    document.documentElement.setAttribute('data-hn-mode', cfg.modo);
    document.documentElement.setAttribute('data-hn-header', cfg.headerModo);

    if (cfg.fontsUrl && document.head) {
      const existing = document.getElementById('hn-theme-font-link');
      if (existing) {
        if (existing.getAttribute('href') !== cfg.fontsUrl) {
          existing.setAttribute('href', cfg.fontsUrl);
        }
      } else {
        const link = document.createElement('link');
        link.id = 'hn-theme-font-link';
        link.rel = 'stylesheet';
        link.href = cfg.fontsUrl;
        document.head.appendChild(link);
      }
    }

    if (typeof document.title === 'string' && /^\/v(10|[1-9])(?:\/|$)/i.test(pathActual)) {
      document.title = `Hotel Norte — ${cfg.nombre}`;
    }
  }

  if (typeof window !== 'undefined') {
    window.HOTEL_NORTE_TEMA_ACTIVO = cfg;
  }
  return cfg;
}

if (typeof document !== 'undefined' && typeof location !== 'undefined') {
  aplicarTemaHotelNorte();
}
