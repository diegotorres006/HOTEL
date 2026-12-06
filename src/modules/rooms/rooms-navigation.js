/* ==========================================================================
   HOTEL NORTE — NAVEGACIÓN Y FILTROS DE HABITACIONES
   Archivo: src/modules/rooms/rooms-navigation.js
   ========================================================================== */

function actualizarVisibilidadBarraFechasPorVista() {
  const barra = document.getElementById('barra-fechas');
  const btnAnt = document.getElementById('btn-dia-anterior');
  const btnSig = document.getElementById('btn-dia-siguiente');
  const btnGrupal = document.getElementById('btn-registro-grupal');
  const inputFecha = document.getElementById('input-fecha-selector');
  const esBar = typeof modoVistaActual !== 'undefined' && modoVistaActual === 'bar';
  const esAdminVista = typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin';
  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  const esFechaPasada = typeof fechaSeleccionada !== 'undefined' && typeof FECHA_HOY !== 'undefined' && fechaSeleccionada < FECHA_HOY;

  if (!esBar) {
    if (barra) {
      barra.classList.remove('hidden');
      if (barra.style) barra.style.display = '';
    }
    if (btnAnt) {
      btnAnt.classList.remove('hidden');
      if (btnAnt.style) btnAnt.style.display = '';
    }
    if (btnSig) {
      btnSig.classList.remove('hidden');
      if (btnSig.style) btnSig.style.display = '';
    }
    if (btnGrupal) {
      const ocultarGrupal = esAdminVista || esFechaPasada;
      btnGrupal.classList.toggle('hidden', ocultarGrupal);
      if (btnGrupal.style) btnGrupal.style.display = ocultarGrupal ? 'none' : '';
    }
    if (inputFecha && typeof inputFecha.removeAttribute === 'function') {
      inputFecha.removeAttribute('max');
    }
    return;
  }

  // En vista Bar: ocultar siempre "Registrar varias habitaciones"
  if (btnGrupal) {
    btnGrupal.classList.add('hidden');
    if (btnGrupal.style) btnGrupal.style.display = 'none';
  }

  // - Recepcionistas: se oculta la barra de fechas por completo (solo ventas del día actual)
  // - Administradora: se muestra solo navegación a días anteriores (nunca "Día Siguiente" hacia el futuro)
  if (!esAdmin) {
    if (barra) {
      barra.classList.add('hidden');
      if (barra.style) barra.style.display = 'none';
    }
    return;
  }

  if (barra) {
    barra.classList.remove('hidden');
    if (barra.style) barra.style.display = '';
  }
  if (btnAnt) {
    btnAnt.classList.remove('hidden');
    if (btnAnt.style) btnAnt.style.display = '';
  }
  if (btnSig) {
    const ocultarSiguiente = esBar && fechaSeleccionada >= FECHA_HOY;
    btnSig.classList.toggle('hidden', ocultarSiguiente);
    if (btnSig.style) btnSig.style.display = ocultarSiguiente ? 'none' : '';
  }
  if (inputFecha && typeof inputFecha.setAttribute === 'function') {
    if (esBar) inputFecha.setAttribute('max', FECHA_HOY);
    else if (typeof inputFecha.removeAttribute === 'function') inputFecha.removeAttribute('max');
  }
}

function navegarDia(delta) {
  if (typeof obtenerFechaLocalISO === 'function') {
    FECHA_HOY = obtenerFechaLocalISO();
  }
  const esBar = typeof modoVistaActual !== 'undefined' && modoVistaActual === 'bar';
  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  if (esBar && !esAdmin) {
    seleccionarFechaDirecta(FECHA_HOY);
    return;
  }
  let destino = sumarDiasISO(fechaSeleccionada, delta);
  if (esBar && destino > FECHA_HOY) {
    destino = FECHA_HOY;
  }
  seleccionarFechaDirecta(destino);
}

function irAHoy() {
  if (typeof obtenerFechaLocalISO === 'function') {
    FECHA_HOY = obtenerFechaLocalISO();
  } else if (typeof formatearFechaLocalISO === 'function') {
    FECHA_HOY = formatearFechaLocalISO();
  }
  seleccionarFechaDirecta(FECHA_HOY);
}

function seleccionarFechaDirecta(f) {
  if (typeof obtenerFechaLocalISO === 'function') {
    FECHA_HOY = obtenerFechaLocalISO();
  }
  const esBar = typeof modoVistaActual !== 'undefined' && modoVistaActual === 'bar';
  const esAdmin = typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora() : false;
  let fechaFinal = f || FECHA_HOY;
  if (esBar && (!esAdmin || fechaFinal > FECHA_HOY)) {
    fechaFinal = FECHA_HOY;
  }
  fechaSeleccionada = fechaFinal;
  // Cada fecha comienza sin filtros heredados del día anterior o siguiente.
  filtroActivo = 'todas';
  filtroPisoActivo = 'todos';
  filtroTipoActivo = 'todos';
  restablecerEstadoVisualFiltros();
  actualizarInterfazSegunFecha();
  if (typeof actualizarIndicadoresCajaHeader === 'function') {
    actualizarIndicadoresCajaHeader(fechaSeleccionada);
  }
  renderCuadrados();
  if (esBar && typeof renderVistaBar === 'function') {
    renderVistaBar();
  }
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'admin') {
    if (typeof renderAdminResumenDiario === 'function') renderAdminResumenDiario();
    if (typeof tabAdminActivo !== 'undefined' && tabAdminActivo === 'inventario' && typeof renderAdminInventario === 'function') {
      renderAdminInventario();
    }
  }
}

function restablecerEstadoVisualFiltros() {
  ['pendientes', 'ocupadas', 'reservadas', 'libres', 'debito', 'limpieza'].forEach(id => {
    const btn = document.getElementById('f-' + id);
    if (!btn) return;
    const tienePunto = id === 'pendientes' || id === 'debito' || id === 'limpieza';
    btn.className = 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium transition cursor-pointer' + (tienePunto ? ' flex items-center gap-1.5' : '');
  });
}

function actualizarInterfazSegunFecha() {
  const inputFecha = document.getElementById('input-fecha-selector');
  const lblDia = document.getElementById('label-dia-semana');
  if (inputFecha) inputFecha.value = fechaSeleccionada;
  if (lblDia) lblDia.innerText = formatearFechaLegible(fechaSeleccionada);

  const esHoy = fechaSeleccionada === FECHA_HOY;
  actualizarVisibilidadBotonesSoloHoy(esHoy);
  const btnIrHoy = document.getElementById('btn-ir-hoy');
  if (btnIrHoy) {
    btnIrHoy.classList.toggle('hidden', esHoy);
    if (btnIrHoy.style) btnIrHoy.style.display = esHoy ? 'none' : '';
  }

  actualizarVisibilidadBarraFechasPorVista();

  const btnReservadas = document.getElementById('f-reservadas');
  const btnOcupadas = document.getElementById('f-ocupadas');
  const btnLibres = document.getElementById('f-libres');
  const btnDebito = document.getElementById('f-debito');
  const btnLimpieza = document.getElementById('f-limpieza');
  const btnPendientes = document.getElementById('f-pendientes');
  const leyendaReserva = document.getElementById('leyenda-item-reservada');
  const leyenda12PM = document.getElementById('leyenda-item-12pm');

  if (fechaSeleccionada < FECHA_HOY) {
    [btnOcupadas, btnReservadas, btnLibres, btnLimpieza].forEach(btn => {
      if (btn) { btn.classList.add('hidden'); if (btn.style) btn.style.display = 'none'; }
    });
    if (btnDebito) { btnDebito.classList.remove('hidden'); if (btnDebito.style) btnDebito.style.display = ''; }
    if (btnReservadas) btnReservadas.classList.add('hidden');
    if (btnPendientes) { btnPendientes.classList.remove('hidden'); if (btnPendientes.style) btnPendientes.style.display = ''; }
    if (leyendaReserva) leyendaReserva.classList.add('hidden');
    if (leyenda12PM) leyenda12PM.classList.add('hidden');
  } else if (fechaSeleccionada > FECHA_HOY) {
    [btnOcupadas, btnLibres, btnDebito].forEach(btn => {
      if (btn) { btn.classList.remove('hidden'); if (btn.style) btn.style.display = ''; }
    });
    if (btnLimpieza) { btnLimpieza.classList.add('hidden'); if (btnLimpieza.style) btnLimpieza.style.display = 'none'; }
    if (btnReservadas) btnReservadas.classList.remove('hidden');
    if (btnPendientes) btnPendientes.classList.add('hidden');
    if (leyendaReserva) leyendaReserva.classList.remove('hidden');
    if (leyenda12PM) leyenda12PM.classList.add('hidden');
  } else {
    [btnOcupadas, btnLibres, btnDebito, btnLimpieza].forEach(btn => {
      if (btn) { btn.classList.remove('hidden'); if (btn.style) btn.style.display = ''; }
    });
    if (btnReservadas) btnReservadas.classList.remove('hidden');
    if (btnPendientes) btnPendientes.classList.remove('hidden');
    if (leyendaReserva) leyendaReserva.classList.remove('hidden');
    if (leyenda12PM) leyenda12PM.classList.remove('hidden');
  }
}

function actualizarVisibilidadBotonesSoloHoy(esHoy = (typeof fechaSeleccionada !== 'undefined' && fechaSeleccionada === FECHA_HOY)) {
  const ids = [
    'btn-booking-header', 'btn-facturacion-header', 'btn-gastos-header',
    'btn-registrar-actividad-header', 'btn-marcar-salida-top',
    'btn-listado-registro-header'
  ];
  const esAdmin = typeof esUsuarioAdministradora === 'function' && esUsuarioAdministradora();
  ids.forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const ocultar = !esHoy || (esAdmin && (id === 'btn-registrar-actividad-header' || id === 'btn-marcar-salida-top'));
    btn.classList.toggle('hidden', ocultar);
    if (btn.style) btn.style.display = ocultar ? 'none' : '';
  });
  if (typeof actualizarVisibilidadBotonGuardarCambios === 'function') {
    actualizarVisibilidadBotonGuardarCambios();
  }
}

function filtrar(f) {
  if (fechaSeleccionada < FECHA_HOY && !['pendientes', 'debito', 'ocupadas'].includes(f)) return;
  filtroActivo = (f !== 'todas' && filtroActivo === f) ? 'todas' : f;
  ['pendientes', 'ocupadas', 'reservadas', 'libres', 'debito', 'limpieza'].forEach(id => {
    const btn = document.getElementById('f-' + id);
    if (!btn) return;
    if (id === 'pendientes' && fechaSeleccionada !== FECHA_HOY) return;
    const tienePunto = (id === 'pendientes' || id === 'debito' || id === 'limpieza');
    const flexCls = tienePunto ? ' flex items-center gap-1.5' : '';
    btn.className = id === filtroActivo
      ? 'px-2.5 py-1 rounded-md bg-blue-800 text-white border border-blue-500 font-semibold transition cursor-pointer' + flexCls
      : 'px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-medium transition cursor-pointer' + flexCls;
  });
  renderCuadrados();
  if (modoVistaActual === 'hoja') renderTablaHojaRegistro();
}

function buscarHuespedActivo(texto) {
  busquedaActivosTexto = texto.trim().toLowerCase();
  const resultadoEl = document.getElementById('resultado-busqueda-activos');
  const habs = obtenerHabitacionesDia(fechaSeleccionada);
  if (!busquedaActivosTexto) {
    resultadoEl.classList.add('hidden');
    renderCuadrados();
    return;
  }

  const encontrados = habs.filter(h =>
    (h.estado === 'ocupada' || h.estado === 'reservada') && h.huesped && (
      h.huesped.nombre.toLowerCase().includes(busquedaActivosTexto) ||
      h.huesped.cedula.includes(busquedaActivosTexto) ||
      h.numero.includes(busquedaActivosTexto)
    )
  );

  if (encontrados.length > 0) {
    resultadoEl.classList.remove('hidden');
    const h = encontrados[0];
    resultadoEl.innerHTML = 'Localizado: <strong>' + h.huesped.nombre + '</strong> — Habitación <strong>#' + h.numero + '</strong> <span class="text-slate-400">(Operador: ' + (h.registradoPor || '—') + ')</span>';
  } else {
    resultadoEl.classList.remove('hidden');
    resultadoEl.innerHTML = 'Sin coincidencias en las habitaciones activas.';
  }
  renderCuadrados();
}
