/* ==========================================================================
   HOTEL NORTE — CATÁLOGO, MÉTRICAS E HISTORIAL DE VENTAS DEL BAR
   Archivo: src/modules/bar/bar-catalog.js
   ========================================================================== */

let categoriaBarActiva = 'Todos';
let busquedaBarTexto = '';

/**
 * Renderiza la vista principal del módulo de Bar
 */
function renderVistaBar() {
  const contenedor = document.getElementById('contenedor-vista-bar');
  if (!contenedor) return;

  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  if (fechaSeleccionada > FECHA_HOY || (!esAdmin && fechaSeleccionada !== FECHA_HOY)) {
    fechaSeleccionada = FECHA_HOY;
    if (typeof actualizarInterfazSegunFecha === 'function') actualizarInterfazSegunFecha();
  } else if (typeof actualizarVisibilidadBarraFechasPorVista === 'function') {
    actualizarVisibilidadBarraFechasPorVista();
  }

  const esDiaPasado = fechaSeleccionada < FECHA_HOY;
  const gridCatalogo = document.getElementById('grid-productos-bar');
  const wrapBusqueda = document.getElementById('bar-busqueda-wrap');
  const gridMetricas = document.getElementById('bar-metricas-grid');
  const bannerHist = document.getElementById('bar-banner-historico');
  const bannerFecha = document.getElementById('bar-banner-historico-fecha');
  const lblTotal = document.getElementById('bar-lbl-total-dia');
  const tituloTabla = document.getElementById('bar-titulo-tabla-ventas');
  const fechaLegible = typeof formatearFechaLegible === 'function' ? formatearFechaLegible(fechaSeleccionada) : fechaSeleccionada;

  if (bannerHist) {
    bannerHist.classList.toggle('hidden', !esDiaPasado);
    if (bannerHist.style) bannerHist.style.display = esDiaPasado ? '' : 'none';
  }
  if (bannerFecha && esDiaPasado) {
    bannerFecha.innerText = `Ventas registradas el ${fechaLegible} · Solo consulta histórica (no se permite vender en fechas pasadas)`;
  }
  if (lblTotal) lblTotal.innerText = esDiaPasado ? 'Total del Día' : 'Total Hoy';
  if (tituloTabla) {
    tituloTabla.innerText = esDiaPasado
      ? `Registro de Ventas del Bar — ${fechaLegible}`
      : 'Registro de Ventas del Día';
  }
  if (wrapBusqueda) {
    wrapBusqueda.classList.toggle('hidden', esDiaPasado);
    if (wrapBusqueda.style) wrapBusqueda.style.display = esDiaPasado ? 'none' : '';
  }
  if (gridMetricas) {
    gridMetricas.classList.toggle('lg:grid-cols-3', esDiaPasado);
    gridMetricas.classList.toggle('lg:grid-cols-4', !esDiaPasado);
  }
  if (gridCatalogo) {
    gridCatalogo.classList.toggle('hidden', esDiaPasado);
    if (gridCatalogo.style) gridCatalogo.style.display = esDiaPasado ? 'none' : '';
  }

  if (typeof obtenerProductosBar === 'function') obtenerProductosBar();
  actualizarResumenMetricasBar();
  renderFiltrosCategoriasBar();
  if (esDiaPasado) {
    if (gridCatalogo) gridCatalogo.innerHTML = '';
  } else {
    renderCatalogoProductosBar();
  }
  renderHistorialVentasBar();
}

/**
 * Métricas financieras superiores del Bar
 */
function actualizarResumenMetricasBar() {
  const ventasHoy = ventasBar.filter(v => v.fecha === fechaSeleccionada);

  let totalRecaudadoCaja = 0;
  let totalCargadoHabitaciones = 0;
  let totalVentasMonto = 0;

  ventasHoy.forEach(v => {
    totalVentasMonto += (v.total || 0);
    if (v.estadoPago === 'pagado') {
      totalRecaudadoCaja += (v.total || 0);
    } else {
      totalCargadoHabitaciones += (v.total || 0);
    }
  });

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setT('bar-stat-total-hoy', '$' + totalVentasMonto.toFixed(2));
  setT('bar-stat-cobrado-caja', '$' + totalRecaudadoCaja.toFixed(2));
  setT('bar-stat-por-cobrar', '$' + totalCargadoHabitaciones.toFixed(2));
}

function renderFiltrosCategoriasBar() {
  categoriaBarActiva = 'Todos';
  const cont = document.getElementById('bar-filtros-categorias');
  if (cont) cont.innerHTML = '';
}

function filtrarCategoriaBar(cat) {
  categoriaBarActiva = cat;
  renderFiltrosCategoriasBar();
  renderCatalogoProductosBar();
}

function buscarProductoBar(texto) {
  busquedaBarTexto = (texto || '').trim().toLowerCase();
  const btnLimpiar = document.getElementById('btn-limpiar-busqueda-bar');
  if (btnLimpiar) {
    const tieneTexto = Boolean(texto && String(texto).length > 0);
    btnLimpiar.classList.toggle('hidden', !tieneTexto);
    if (btnLimpiar.style) btnLimpiar.style.display = tieneTexto ? 'flex' : 'none';
  }
  renderCatalogoProductosBar();
}

function limpiarBusquedaBar() {
  const inp = document.getElementById('input-busqueda-bar');
  if (inp) {
    inp.value = '';
    if (typeof inp.focus === 'function') inp.focus();
  }
  buscarProductoBar('');
}

/**
 * Renderizado horizontal en cuadros grandes por categoría:
 * Galletas (izquierda) | Bebidas (centro) | Dulces (derecha) | Aseo (extremo derecho)
 * Con botones verticales compactos (ícono, nombre y precio) sin códigos, stock ni etiquetas repetidas.
 */
function renderCatalogoProductosBar() {
  const grid = document.getElementById('grid-productos-bar');
  if (!grid) return;
  grid.innerHTML = '';

  const listaBar = typeof obtenerProductosBar === 'function' ? obtenerProductosBar() : productosBar;
  const prods = listaBar.filter(p => {
    if (categoriaBarActiva !== 'Todos' && p.categoria !== categoriaBarActiva) return false;
    if (
      busquedaBarTexto &&
      !String(p.nombre || '').toLowerCase().includes(busquedaBarTexto) &&
      !String(p.categoria || '').toLowerCase().includes(busquedaBarTexto)
    ) {
      return false;
    }
    return true;
  });

  if (prods.length === 0) {
    grid.innerHTML = `
      <div class="w-full py-10 text-center bg-slate-50 border border-slate-300 rounded-xl text-slate-500 text-xs">
        No se encontraron productos que coincidan con la búsqueda ingresada.
      </div>
    `;
    return;
  }

  // Orden horizontal solicitado: Galletas a la izquierda, Bebidas al medio, Dulces y Aseo a la derecha
  const ordenHorizontal = ['Galletas', 'Bebidas', 'Dulces', 'Aseo'];
  const categoriasPresentes = [
    ...ordenHorizontal.filter(cat => prods.some(p => p.categoria === cat)),
    ...[...new Set(prods.map(p => p.categoria))].filter(cat => !ordenHorizontal.includes(cat))
  ];

  // Proporciones de columnas internas: 3 + 8 + 2 + 2 = 15 en xl (3 filas exactas por cuadro) y 2 + 6 + 2 + 2 = 12 en lg
  const colsPorCategoria = {
    Galletas: { lg: 2, xl: 3 },
    Bebidas:  { lg: 6, xl: 8 },
    Dulces:   { lg: 2, xl: 2 },
    Aseo:     { lg: 2, xl: 2 }
  };
  const estaFiltrado = Boolean(busquedaBarTexto) || categoriasPresentes.length === 1;

  categoriasPresentes.forEach((cat, idxCat) => {
    const prodsCat = prods.filter(p => p.categoria === cat);
    if (prodsCat.length === 0) return;

    const cfg = colsPorCategoria[cat] || { lg: 2, xl: 2 };
    const panel = document.createElement('section');
    panel.className = 'bar-category-panel';
    panel.setAttribute('data-categoria', cat);
    if (panel.style && typeof panel.style.setProperty === 'function') {
      panel.style.setProperty('--bar-cols-lg', String(cfg.lg));
      panel.style.setProperty('--bar-cols-xl', String(cfg.xl));
      panel.style.setProperty('--hn-delay', `${idxCat * 55}ms`);
    }

    const headerCat = document.createElement('div');
    headerCat.className = 'hn-floor-banner bar-category-header';
    headerCat.innerHTML = `
      <span class="w-2 h-2 rounded-full bg-[#d4b06a] shadow-xs shrink-0"></span>
      <span class="text-[11px] font-bold uppercase tracking-widest text-[#f3dfae] hn-font-serif truncate">${cat}</span>
    `;
    panel.appendChild(headerCat);

    const gridCat = document.createElement('div');
    gridCat.className = estaFiltrado ? 'bar-category-grid bar-category-grid-filtered' : 'bar-category-grid';

    prodsCat.forEach(p => {
      const stockDisp = Math.max(0, parseInt(p.stock, 10) || 0);
      const sinStock = stockDisp <= 0;
      const btn = document.createElement('button');
      btn.type = 'button';

      if (sinStock) {
        btn.disabled = true;
        btn.setAttribute('disabled', 'disabled');
        btn.setAttribute('aria-disabled', 'true');
        btn.title = `${p.nombre} — No disponible (stock en 0)`;
        btn.className = 'bar-prod-btn bar-prod-agotado';
      } else {
        btn.setAttribute('onclick', `abrirModalVentaRapida(${p.id})`);
        btn.title = `${p.nombre} — $${Number(p.precio).toFixed(2)} (${stockDisp} disponibles)`;
        btn.className = 'bar-prod-btn group';
      }

      const precioCls = sinStock
        ? 'font-mono text-[11px] font-bold text-slate-500 line-through'
        : 'font-mono text-[11px] font-extrabold text-emerald-400 group-hover:text-[#f3dfae] transition';

      btn.innerHTML = `
        <span class="text-lg leading-none select-none">${p.icon || '📦'}</span>
        <span class="bar-prod-name">${p.nombre}</span>
        <strong class="${precioCls}">$${Number(p.precio).toFixed(2)}</strong>
      `;

      gridCat.appendChild(btn);
    });

    panel.appendChild(gridCat);
    grid.appendChild(panel);
  });
}

/**
 * Tabla de ventas recientes del día / turno
 */
function renderHistorialVentasBar() {
  const tbody = document.getElementById('tbody-ventas-bar');
  if (!tbody) return;
  tbody.innerHTML = '';

  const ventas = ventasBar.filter(v => v.fecha === fechaSeleccionada);

  if (ventas.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center py-6 text-slate-500 text-xs">
          No se registran ventas de bar en la fecha seleccionada.
        </td>
      </tr>
    `;
    return;
  }

  ventas.forEach(v => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-200 hover:bg-slate-50 text-xs text-slate-700';

    const estadoBadge = v.estadoPago === 'pagado'
      ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800">Pagado (${v.metodoPago || 'Efectivo'})</span>`
      : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800">A Cuenta (Debe)</span>`;

    tr.innerHTML = `
      <td class="py-2 px-3 font-mono font-semibold text-slate-900">${v.hora}</td>
      <td class="py-2 px-3 font-bold text-slate-900">${v.productoNombre}</td>
      <td class="py-2 px-3 text-center font-mono font-semibold">${v.cantidad}</td>
      <td class="py-2 px-3 text-right font-mono text-slate-600">$${Number(v.precioUnitario).toFixed(2)}</td>
      <td class="py-2 px-3 text-right font-mono font-bold text-emerald-400">$${Number(v.total).toFixed(2)}</td>
      <td class="py-2 px-3 font-semibold text-slate-800">
        ${v.destino} ${v.huespedNombre ? `<span class="text-[11px] text-slate-500 block">${v.huespedNombre}</span>` : ''}
      </td>
      <td class="py-2 px-3 text-center">${estadoBadge}</td>
      <td class="py-2 px-3 text-slate-600 font-medium">${v.registradoPor}</td>
    `;

    tbody.appendChild(tr);
  });
}
