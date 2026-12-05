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
  if (typeof renderHistorialPedidosBar === 'function') renderHistorialPedidosBar();
}

/**
 * Métricas financieras superiores del Bar
 */
function actualizarResumenMetricasBar() {
  const ventasHoy = ventasBar.filter(v => v && String(v.fecha || '').slice(0, 10) === fechaSeleccionada);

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

  const ventas = ventasBar
    .filter(v => v && String(v.fecha || '').slice(0, 10) === fechaSeleccionada)
    .slice()
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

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

/* ==========================================================================
   REGISTRO DE PEDIDOS DEL BAR (EMPLEADOS Y ADMINISTRADORA CON AUDITORÍA)
   ========================================================================== */

let _pedidoBarCantidades = {};

function _escaparHtmlBarPedido(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function obtenerPedidosBarRegistrados(fechaFiltro = null) {
  const mapa = new Map();
  const hoyRef = typeof FECHA_HOY !== 'undefined' ? FECHA_HOY : '';

  const extraerFechaReg = (r, fallback) => {
    if (r?.fecha && /^\d{4}-\d{2}-\d{2}$/.test(String(r.fecha))) return String(r.fecha);
    if (r?.hora) {
      const d = new Date(r.hora);
      if (!Number.isNaN(d.getTime())) {
        if (typeof formatearFechaLocal === 'function') return formatearFechaLocal(d);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
    }
    return fallback || hoyRef;
  };

  const extraerHoraReg = (r) => {
    if (r?.horaLocal) return String(r.horaLocal);
    if (r?.hora) {
      const d = new Date(r.hora);
      if (!Number.isNaN(d.getTime()) && typeof formatHora === 'function') return formatHora(d);
      return String(r.hora).slice(0, 5);
    }
    return '—';
  };

  const ingerirRegistros = (regs, empFallback, fechaFallback) => {
    if (!Array.isArray(regs)) return;
    regs.forEach(r => {
      if (!r || String(r.tipo || '').toUpperCase() !== 'PEDIDO_BAR') return;
      const fecha = extraerFechaReg(r, fechaFallback);
      if (fechaFiltro && fecha !== fechaFiltro) return;
      const horaTxt = extraerHoraReg(r);
      const operador = String(r.registradoPor || r.empleado || empFallback || 'Operador').trim();
      const clave = r.pedidoId || `${fecha}|${horaTxt}|${operador}|${String(r.descripcion || '').slice(0, 80)}`;
      if (mapa.has(clave)) return;
      mapa.set(clave, {
        pedidoId: r.pedidoId || clave,
        fecha,
        hora: horaTxt,
        ts: r.hora ? (Date.parse(r.hora) || 0) : 0,
        registradoPor: operador,
        nota: String(r.nota || '').trim(),
        itemsPedido: Array.isArray(r.itemsPedido) ? r.itemsPedido : [],
        totalUnidades: Number(r.totalUnidades || 0),
        descripcion: String(r.descripcion || '')
      });
    });
  };

  if (typeof sesionActiva !== 'undefined' && sesionActiva && Array.isArray(sesionActiva.registros)) {
    ingerirRegistros(sesionActiva.registros, sesionActiva.empleado?.nombre, hoyRef);
  }
  if (typeof turnosHistoricos !== 'undefined' && Array.isArray(turnosHistoricos)) {
    turnosHistoricos.forEach(t => {
      const empNom = typeof t?.empleado === 'string' ? t.empleado : (t?.empleado?.nombre || '');
      const fTurn = String(t?.fechaApertura || t?.fecha || '').slice(0, 10) || hoyRef;
      ingerirRegistros(t?.registros, empNom, fTurn);
    });
  }

  return Array.from(mapa.values()).sort((a, b) => {
    const fCmp = String(b.fecha || '').localeCompare(String(a.fecha || ''));
    if (fCmp !== 0) return fCmp;
    if (b.ts !== a.ts) return b.ts - a.ts;
    return String(b.hora || '').localeCompare(String(a.hora || ''));
  });
}

function abrirModalRegistrarPedidoBar() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Autenticación Requerida',
      mensaje: 'Seleccione su usuario e ingrese su PIN antes de registrar un pedido del bar.',
      tipo: 'alerta',
      onClose: () => { if (typeof abrirModalLoginEmpleado === 'function') abrirModalLoginEmpleado(); }
    });
    return false;
  }

  if (fechaSeleccionada < FECHA_HOY) {
    UIModal.aviso({
      titulo: 'Fecha Histórica — Solo Consulta',
      mensaje: 'Los pedidos del bar solo se pueden registrar en la fecha actual.',
      tipo: 'alerta'
    });
    return false;
  }

  if (typeof obtenerProductosBar === 'function') obtenerProductosBar();
  _pedidoBarCantidades = {};

  const inpBuscar = document.getElementById('mpb-buscar');
  const inpNota = document.getElementById('mpb-nota');
  if (inpBuscar) inpBuscar.value = '';
  if (inpNota) inpNota.value = '';

  const operador = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva.empleado.nombre || 'Operador');
  const horaActual = typeof obtenerHoraLocalActual === 'function'
    ? obtenerHoraLocalActual()
    : (typeof formatHora === 'function' ? formatHora(new Date()) : '');
  const fechaLeg = typeof formatearFechaCortaDMY === 'function' ? formatearFechaCortaDMY(FECHA_HOY) : FECHA_HOY;

  const elOp = document.getElementById('mpb-operador-nombre');
  const elFH = document.getElementById('mpb-fecha-hora');
  if (elOp) elOp.innerText = operador;
  if (elFH) elFH.innerText = `· ${fechaLeg} ${horaActual}`;

  renderListaProductosPedidoBar();
  actualizarResumenPedidoBar();
  renderHistorialPedidosEnModalBar();

  document.getElementById('modal-pedido-bar')?.classList.remove('hidden');
  return true;
}

function cerrarModalRegistrarPedidoBar() {
  document.getElementById('modal-pedido-bar')?.classList.add('hidden');
}

function limpiarCantidadesPedidoBar() {
  _pedidoBarCantidades = {};
  const inpNota = document.getElementById('mpb-nota');
  if (inpNota) inpNota.value = '';
  renderListaProductosPedidoBar();
  actualizarResumenPedidoBar();
}

function ajustarCantidadPedidoBar(prodId, delta) {
  const idNum = Number(prodId);
  const actual = Math.max(0, parseInt(_pedidoBarCantidades[idNum], 10) || 0);
  const nuevo = Math.max(0, Math.min(5000, actual + Number(delta || 0)));
  if (nuevo > 0) _pedidoBarCantidades[idNum] = nuevo;
  else delete _pedidoBarCantidades[idNum];

  const inp = document.getElementById(`mpb-cant-${idNum}`);
  if (inp) inp.value = String(nuevo);
  _actualizarFilaPreviewPedidoBar(idNum, nuevo);
  actualizarResumenPedidoBar();
  return nuevo;
}

function establecerCantidadPedidoBar(prodId, valorRaw) {
  const idNum = Number(prodId);
  const parsed = parseInt(valorRaw, 10);
  const nuevo = Math.max(0, Math.min(5000, Number.isNaN(parsed) ? 0 : parsed));
  if (nuevo > 0) _pedidoBarCantidades[idNum] = nuevo;
  else delete _pedidoBarCantidades[idNum];

  _actualizarFilaPreviewPedidoBar(idNum, nuevo);
  actualizarResumenPedidoBar();
  return nuevo;
}

function _actualizarFilaPreviewPedidoBar(prodId, cantAgregar) {
  const lista = typeof obtenerProductosBar === 'function' ? obtenerProductosBar() : productosBar;
  const prod = lista.find(p => Number(p.id) === Number(prodId));
  if (!prod) return;
  const stockAct = Math.max(0, parseInt(prod.stock, 10) || 0);
  const preview = document.getElementById(`mpb-preview-${prodId}`);
  const row = document.getElementById(`mpb-row-${prodId}`);
  if (preview) {
    preview.innerHTML = cantAgregar > 0
      ? `<span class="text-slate-400">${stockAct}</span> <span class="text-emerald-400 font-bold">→ ${stockAct + cantAgregar}</span>`
      : `<span class="text-slate-400">Stock: ${stockAct}</span>`;
  }
  if (row) {
    row.className = cantAgregar > 0
      ? 'flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-950/35 border border-emerald-500/60 transition'
      : 'flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 transition';
  }
}

function actualizarResumenPedidoBar() {
  let cantProds = 0;
  let totalUds = 0;
  Object.values(_pedidoBarCantidades).forEach(v => {
    const n = parseInt(v, 10) || 0;
    if (n > 0) {
      cantProds++;
      totalUds += n;
    }
  });
  const badge = document.getElementById('mpb-resumen-badge');
  if (badge) {
    badge.innerText = `${cantProds} producto${cantProds === 1 ? '' : 's'} · +${totalUds} ud${totalUds === 1 ? '' : 's'}.`;
  }
  return { cantProds, totalUds };
}

function renderListaProductosPedidoBar() {
  const cont = document.getElementById('mpb-lista-productos');
  if (!cont) return;

  const lista = typeof obtenerProductosBar === 'function' ? obtenerProductosBar() : productosBar;
  const q = (document.getElementById('mpb-buscar')?.value || '').trim().toLowerCase();
  const filtrados = lista.filter(p => {
    if (!q) return true;
    return String(p.nombre || '').toLowerCase().includes(q) || String(p.categoria || '').toLowerCase().includes(q);
  });

  if (filtrados.length === 0) {
    cont.innerHTML = '<div class="py-6 text-center text-slate-400 text-xs italic">No se encontraron productos con ese filtro.</div>';
    return;
  }

  const ordenCat = ['Galletas', 'Bebidas', 'Dulces', 'Aseo'];
  const categorias = [
    ...ordenCat.filter(c => filtrados.some(p => p.categoria === c)),
    ...[...new Set(filtrados.map(p => p.categoria))].filter(c => !ordenCat.includes(c))
  ];

  cont.innerHTML = categorias.map(cat => {
    const prodsCat = filtrados.filter(p => p.categoria === cat);
    const filasHtml = prodsCat.map(p => {
      const stockAct = Math.max(0, parseInt(p.stock, 10) || 0);
      const cantAdd = Math.max(0, parseInt(_pedidoBarCantidades[p.id], 10) || 0);
      const rowCls = cantAdd > 0
        ? 'flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-950/35 border border-emerald-500/60 transition'
        : 'flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 transition';
      const prevHtml = cantAdd > 0
        ? `<span class="text-slate-400">${stockAct}</span> <span class="text-emerald-400 font-bold">→ ${stockAct + cantAdd}</span>`
        : `<span class="text-slate-400">Stock: ${stockAct}</span>`;

      return `
        <div id="mpb-row-${p.id}" class="${rowCls}">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <span class="text-base leading-none shrink-0">${p.icon || '📦'}</span>
            <div class="min-w-0">
              <div class="font-bold text-slate-900 text-xs truncate">${_escaparHtmlBarPedido(p.nombre)}</div>
              <div id="mpb-preview-${p.id}" class="text-[10.5px] font-mono">${prevHtml}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="ajustarCantidadPedidoBar(${p.id}, -1)" class="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm flex items-center justify-center transition cursor-pointer">−</button>
            <input type="number" id="mpb-cant-${p.id}" min="0" max="5000" value="${cantAdd}" oninput="establecerCantidadPedidoBar(${p.id}, this.value)"
              class="no-number-spinner w-12 h-7 rounded-md bg-white border border-slate-300 text-center font-mono font-bold text-xs text-slate-900 focus:outline-none focus:border-emerald-500">
            <button type="button" onclick="ajustarCantidadPedidoBar(${p.id}, 1)" class="w-7 h-7 rounded-md bg-emerald-800 hover:bg-emerald-700 border border-emerald-500/80 text-white font-bold text-sm flex items-center justify-center transition cursor-pointer">+</button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="space-y-1.5">
        <div class="text-[10px] font-bold uppercase tracking-widest text-[#f3dfae] px-1">${_escaparHtmlBarPedido(cat)}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${filasHtml}</div>
      </div>
    `;
  }).join('');
}

function renderHistorialPedidosEnModalBar() {
  const wrap = document.getElementById('mpb-historial-reciente-wrap');
  const listaEl = document.getElementById('mpb-historial-reciente-lista');
  const cntEl = document.getElementById('mpb-historial-count');
  if (!wrap || !listaEl) return;

  const pedidos = obtenerPedidosBarRegistrados().slice(0, 8);
  if (pedidos.length === 0) {
    wrap.classList.add('hidden');
    listaEl.innerHTML = '';
    if (cntEl) cntEl.innerText = '';
    return;
  }

  wrap.classList.remove('hidden');
  if (cntEl) cntEl.innerText = `${pedidos.length} reciente${pedidos.length === 1 ? '' : 's'}`;
  listaEl.innerHTML = pedidos.map(ped => {
    const detalleProds = ped.itemsPedido.length > 0
      ? ped.itemsPedido.map(i => `+${i.cantidad} ${i.nombre}`).join(', ')
      : ped.descripcion;
    const notaTxt = ped.nota ? ` · <span class="text-slate-400">${_escaparHtmlBarPedido(ped.nota)}</span>` : '';
    return `
      <div class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
        <div class="min-w-0">
          <div class="font-semibold text-slate-800 truncate">${_escaparHtmlBarPedido(detalleProds)}${notaTxt}</div>
          <div class="text-[10px] text-slate-500">Registrado por: <strong class="text-emerald-400">${_escaparHtmlBarPedido(ped.registradoPor)}</strong> · ${ped.fecha} ${ped.hora}</div>
        </div>
        <span class="font-mono font-bold text-emerald-400 shrink-0">+${ped.totalUnidades || 0}</span>
      </div>
    `;
  }).join('');
}

function renderHistorialPedidosBar() {
  const wrap = document.getElementById('bar-pedidos-wrap');
  const tbody = document.getElementById('tbody-pedidos-bar');
  const cntEl = document.getElementById('bar-pedidos-count');
  if (!wrap || !tbody) return;

  const pedidosDia = obtenerPedidosBarRegistrados(fechaSeleccionada);
  if (pedidosDia.length === 0) {
    wrap.classList.add('hidden');
    tbody.innerHTML = '';
    if (cntEl) cntEl.innerText = '';
    return;
  }

  wrap.classList.remove('hidden');
  if (cntEl) cntEl.innerText = `${pedidosDia.length} pedido${pedidosDia.length === 1 ? '' : 's'} registrado${pedidosDia.length === 1 ? '' : 's'}`;
  tbody.innerHTML = pedidosDia.map(ped => {
    const prodsTxt = ped.itemsPedido.length > 0
      ? ped.itemsPedido.map(i => `<span class="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-700/60 font-mono text-[10px]">+${i.cantidad} ${_escaparHtmlBarPedido(i.nombre)}</span>`).join('')
      : _escaparHtmlBarPedido(ped.descripcion);
    return `
      <tr class="border-b border-slate-200 hover:bg-slate-50 text-xs text-slate-700">
        <td class="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">${_escaparHtmlBarPedido(ped.hora)}</td>
        <td class="py-2 px-3">${prodsTxt}</td>
        <td class="py-2 px-3 text-center font-mono font-bold text-emerald-400">+${Number(ped.totalUnidades || 0)}</td>
        <td class="py-2 px-3 text-slate-600">${_escaparHtmlBarPedido(ped.nota || '—')}</td>
        <td class="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">${_escaparHtmlBarPedido(ped.registradoPor)}</td>
      </tr>
    `;
  }).join('');
}

function confirmarPedidoBar() {
  if (!sesionActiva || !sesionActiva.empleado) {
    UIModal.aviso({
      titulo: 'Autenticación Requerida',
      mensaje: 'Debe iniciar turno con su PIN para registrar un pedido del bar.',
      tipo: 'alerta'
    });
    return null;
  }

  if (fechaSeleccionada < FECHA_HOY) {
    UIModal.aviso({
      titulo: 'Fecha Histórica Bloqueada',
      mensaje: 'No se pueden registrar pedidos del bar en días anteriores.',
      tipo: 'alerta'
    });
    return null;
  }

  const lista = typeof obtenerProductosBar === 'function' ? obtenerProductosBar() : productosBar;
  const itemsPedido = [];
  let totalUnidades = 0;

  Object.entries(_pedidoBarCantidades).forEach(([idKey, cantVal]) => {
    const cant = parseInt(cantVal, 10) || 0;
    if (cant <= 0) return;
    const prod = lista.find(p => Number(p.id) === Number(idKey));
    if (!prod) return;
    const stockAnterior = Math.max(0, parseInt(prod.stock, 10) || 0);
    itemsPedido.push({
      productoId: prod.id,
      nombre: prod.nombre,
      categoria: prod.categoria || '',
      cantidad: cant,
      stockAnterior,
      stockNuevo: stockAnterior + cant
    });
    totalUnidades += cant;
  });

  if (itemsPedido.length === 0) {
    UIModal.aviso({
      titulo: 'Sin Productos en el Pedido',
      mensaje: 'Agregue al menos 1 unidad a uno o más productos del bar antes de guardar el pedido.',
      tipo: 'alerta'
    });
    return null;
  }

  const operador = typeof obtenerOperadorActivoNombre === 'function'
    ? obtenerOperadorActivoNombre()
    : (sesionActiva.empleado.nombre || 'Operador');
  const horaLocal = typeof obtenerHoraLocalActual === 'function'
    ? obtenerHoraLocalActual()
    : (typeof formatHora === 'function' ? formatHora(new Date()) : '');
  const nota = String(document.getElementById('mpb-nota')?.value || '').trim().slice(0, 140);
  const pedidoId = 'PEDBAR-' + Date.now().toString(36);

  itemsPedido.forEach(item => {
    const prod = lista.find(p => Number(p.id) === Number(item.productoId));
    if (!prod) return;
    prod.stock = item.stockNuevo;
    prod.ultimaReposicion = {
      pedidoId,
      fecha: FECHA_HOY,
      hora: horaLocal,
      cantidad: item.cantidad,
      stockAnterior: item.stockAnterior,
      stockNuevo: item.stockNuevo,
      operador,
      nota
    };
  });

  const resumenItems = itemsPedido.map(i => `+${i.cantidad} ${i.nombre}`).join(', ');
  const descPedido = `Pedido Bar (+${totalUnidades} uds.): ${resumenItems}${nota ? ' · ' + nota : ''} · Por: ${operador}`;

  guardarStorage('productos_bar', lista, true);
  if (typeof registrarAccion === 'function') {
    registrarAccion('PEDIDO_BAR', descPedido, 'BAR', {
      pedidoId,
      fecha: FECHA_HOY,
      horaLocal,
      registradoPor: operador,
      nota,
      itemsPedido,
      totalUnidades
    });
  }

  _pedidoBarCantidades = {};
  cerrarModalRegistrarPedidoBar();
  renderVistaBar();
  if (typeof renderAdminInventario === 'function') renderAdminInventario();

  UIModal.aviso({
    titulo: 'Pedido del Bar Registrado',
    subtitulo: `Registrado por ${operador} · ${horaLocal}`,
    mensaje: `Se actualizó el stock de ${itemsPedido.length} producto(s) (+${totalUnidades} unidades en total).`,
    tipo: 'exito',
    detalles: [
      { etiqueta: 'Registrado por', valor: operador },
      { etiqueta: 'Total Unidades', valor: `+${totalUnidades} uds.` },
      { etiqueta: 'Detalle', valor: resumenItems.slice(0, 120) },
      ...(nota ? [{ etiqueta: 'Proveedor / Nota', valor: nota }] : [])
    ]
  });

  return { pedidoId, fecha: FECHA_HOY, hora: horaLocal, registradoPor: operador, nota, itemsPedido, totalUnidades };
}
