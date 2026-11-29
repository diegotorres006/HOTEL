/* ==========================================================================
   HOTEL NORTE — COMPONENTE REUTILIZABLE DE AVISOS EJECUTIVOS Y NOTIFICACIÓN SRI
   Archivo: src/components/UIModal.js
   ========================================================================== */

const UIModal = {
  _onCloseCallback: null,
  _onConfirmCallback: null,
  _onCancelCallback: null,

  /**
   * Muestra el aviso ejecutivo cuando una factura ha sido emitida y firmada en D2Fac (SRI)
   */
  mostrarExitoFactura(factura, urlTicket, urlPdf) {
    const modal = document.getElementById('modal-aviso-factura');
    if (!modal) return;

    const esEmpresa = factura.modo === 'empresa';
    document.getElementById('avfac-secuencial').innerText = factura.secuencial || '001-002-EMITIDA';
    document.getElementById('avfac-estado-sri').innerText = 'SRI: ' + (factura.estadoSri || 'FIRMADO / AUTORIZADO');

    const badgeModo = document.getElementById('avfac-modo-badge');
    if (badgeModo) {
      badgeModo.innerText = esEmpresa ? 'Con Datos de Empresa (RUC)' : 'Con Datos del Usuario';
      badgeModo.className = esEmpresa
        ? 'px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-indigo-950 text-indigo-300 border border-indigo-700'
        : 'px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-950 text-sky-300 border border-blue-700';
    }

    document.getElementById('avfac-cliente-nombre').innerText = factura.nombres || '—';
    document.getElementById('avfac-cliente-ruc').innerText = factura.ruc || '—';
    document.getElementById('avfac-cliente-dir').innerText = factura.direccion || 'CUENCA';
    document.getElementById('avfac-cliente-tel').innerText = factura.telefono || '—';
    document.getElementById('avfac-cliente-email').innerText = factura.email || '—';
    document.getElementById('avfac-fecha').innerText = factura.fecha || '—';

    document.getElementById('avfac-subtotal').innerText = '$' + Number(factura.subtotal || 0).toFixed(2);
    document.getElementById('avfac-iva').innerText = '$' + Number(factura.iva || 0).toFixed(2);
    document.getElementById('avfac-total').innerText = '$' + Number(factura.total || 0).toFixed(2);
    document.getElementById('avfac-clave-acceso').innerText = factura.claveAcceso || '—';

    const btnTicket = document.getElementById('avfac-btn-ticket');
    const btnPdf = document.getElementById('avfac-btn-pdf');
    if (btnTicket) btnTicket.href = urlTicket;
    if (btnPdf) btnPdf.href = urlPdf;

    modal.classList.remove('hidden');
  },

  cerrarExitoFactura() {
    const modal = document.getElementById('modal-aviso-factura');
    if (modal) modal.classList.add('hidden');
    const rucDir = document.getElementById('d2fac-dir-ruc');
    if (rucDir && !document.getElementById('modal-d2fac')?.classList.contains('hidden')) {
      setTimeout(() => rucDir.focus(), 80);
    }
  },

  copiarClaveAcceso() {
    const ca = document.getElementById('avfac-clave-acceso')?.innerText || '';
    if (!ca || ca === '—') return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(ca);
    }
    const btn = document.getElementById('avfac-btn-copiar-ca');
    if (btn) {
      const prev = btn.innerText;
      btn.innerText = '¡Copiada!';
      setTimeout(() => { btn.innerText = prev; }, 1600);
    }
  },

  /**
   * Muestra un modal corporativo reutilizable para avisos del sistema
   */
  aviso({ titulo = 'Notificación del Sistema', subtitulo = 'Hotel Norte · Gestión Administrativa', mensaje = '', detalles = [], tipo = 'info', onClose = null }) {
    const modal = document.getElementById('modal-sistema-dialogo');
    if (!modal) {
      alert(titulo + '\n\n' + mensaje);
      if (onClose) onClose();
      return;
    }

    this._onCloseCallback = onClose;
    this._onConfirmCallback = null;
    this._onCancelCallback = null;

    const subEl = document.getElementById('sysdlg-subtitulo');
    const msgEl = document.getElementById('sysdlg-mensaje');
    document.getElementById('sysdlg-titulo').innerText = titulo;
    if (subEl) {
      subEl.innerText = subtitulo || '';
      subEl.classList.toggle('hidden', !subtitulo);
    }
    if (msgEl) {
      msgEl.innerText = mensaje || '';
      msgEl.classList.toggle('hidden', !mensaje);
    }

    const btnCancel = document.getElementById('sysdlg-btn-cancelar');
    if (btnCancel) btnCancel.classList.add('hidden');

    const btnConf = document.getElementById('sysdlg-btn-confirmar');
    if (btnConf) {
      btnConf.innerText = 'Entendido';
      btnConf.className = 'bg-blue-700 hover:bg-blue-600 text-white font-semibold px-5 py-2 rounded-lg text-xs transition shadow-xs';
    }

    const iconWrap = document.getElementById('sysdlg-icon-wrap');
    if (iconWrap) {
      if (tipo === 'exito') {
        iconWrap.className = 'w-9 h-9 rounded-lg bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-300 shrink-0';
        iconWrap.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';
      } else if (tipo === 'alerta') {
        iconWrap.className = 'w-9 h-9 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-300 shrink-0';
        iconWrap.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>';
      } else {
        iconWrap.className = 'w-9 h-9 rounded-lg bg-blue-950 border border-blue-700 flex items-center justify-center text-sky-300 shrink-0';
        iconWrap.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
      }
    }

    const detCont = document.getElementById('sysdlg-detalles');
    if (detCont) {
      if (Array.isArray(detalles) && detalles.length > 0) {
        detCont.classList.remove('hidden');
        detCont.innerHTML = detalles.map(d => `
          <div class="flex items-center justify-between py-1 border-b border-slate-200 last:border-b-0">
            <span class="text-slate-400 font-medium">${d.etiqueta}:</span>
            <strong class="text-slate-900 font-mono">${d.valor}</strong>
          </div>
        `).join('');
      } else {
        detCont.classList.add('hidden');
        detCont.innerHTML = '';
      }
    }

    modal.classList.remove('hidden');
  },

  /**
   * Muestra un diálogo de confirmación corporativo in-page
   */
  confirmar({ titulo = 'Confirmación Requerida', subtitulo = 'Hotel Norte · Gestión Administrativa', mensaje = '', textoConfirmar = 'Confirmar', tipo = 'alerta', onConfirm = null, onCancel = null }) {
    const modal = document.getElementById('modal-sistema-dialogo');
    if (!modal) {
      if (confirm(titulo + '\n\n' + mensaje)) {
        if (onConfirm) onConfirm();
      } else {
        if (onCancel) onCancel();
      }
      return;
    }

    this._onConfirmCallback = onConfirm;
    this._onCancelCallback = onCancel;
    this._onCloseCallback = null;

    const subEl = document.getElementById('sysdlg-subtitulo');
    const msgEl = document.getElementById('sysdlg-mensaje');
    document.getElementById('sysdlg-titulo').innerText = titulo;
    if (subEl) {
      subEl.innerText = subtitulo || '';
      subEl.classList.toggle('hidden', !subtitulo);
    }
    if (msgEl) {
      msgEl.innerText = mensaje || '';
      msgEl.classList.toggle('hidden', !mensaje);
    }
    document.getElementById('sysdlg-detalles')?.classList.add('hidden');

    const iconWrap = document.getElementById('sysdlg-icon-wrap');
    if (iconWrap) {
      iconWrap.className = 'w-9 h-9 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-300 shrink-0';
      iconWrap.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>';
    }

    const btnCancel = document.getElementById('sysdlg-btn-cancelar');
    if (btnCancel) btnCancel.classList.remove('hidden');

    const btnConf = document.getElementById('sysdlg-btn-confirmar');
    if (btnConf) {
      btnConf.innerText = textoConfirmar;
      btnConf.className = 'bg-red-700 hover:bg-red-600 text-white font-semibold px-5 py-2 rounded-lg text-xs transition shadow-xs';
    }

    modal.classList.remove('hidden');
  },

  ejecutarConfirmar() {
    const modal = document.getElementById('modal-sistema-dialogo');
    if (modal) modal.classList.add('hidden');
    const cb = this._onConfirmCallback || this._onCloseCallback;
    this._onConfirmCallback = null;
    this._onCloseCallback = null;
    if (typeof cb === 'function') cb();
  },

  cancelarConfirm() {
    const modal = document.getElementById('modal-sistema-dialogo');
    if (modal) modal.classList.add('hidden');
    const cb = this._onCancelCallback;
    this._onConfirmCallback = null;
    this._onCancelCallback = null;
    this._onCloseCallback = null;
    if (typeof cb === 'function') cb();
  },

  cerrarAviso() {
    this.ejecutarConfirmar();
  },

  cerrarDesdeFondoModal(modalId) {
    const mapasCierre = {
      'modal-checkin': () => { if (typeof cerrarModalCheckin === 'function') cerrarModalCheckin(); },
      'modal-registro-grupal': () => { if (typeof cerrarModalRegistroGrupal === 'function') cerrarModalRegistroGrupal(); },
      'modal-detalle-hab': () => { if (typeof cerrarModalDetalle === 'function') cerrarModalDetalle(); },
      'modal-abono-reserva': () => { if (typeof cerrarModalAbonoReserva === 'function') cerrarModalAbonoReserva(); },
      'modal-cambiar-hab': () => { if (typeof cerrarModalCambiarHab === 'function') cerrarModalCambiarHab(); },
      'modal-renovar-estadia': () => { if (typeof cerrarModalRenovarEstadia === 'function') cerrarModalRenovarEstadia(); },
      'modal-checkout': () => { if (typeof cerrarModalCheckout === 'function') cerrarModalCheckout(); },
      'modal-cierre-sesion': () => document.getElementById('modal-cierre-sesion')?.classList.add('hidden'),
      'modal-venta-bar': () => { if (typeof cerrarModalVentaRapida === 'function') cerrarModalVentaRapida(); },
      'modal-pedido-bar': () => { if (typeof cerrarModalRegistrarPedidoBar === 'function') cerrarModalRegistrarPedidoBar(); },
      'modal-arqueo': () => { if (typeof cerrarModalArqueo === 'function') cerrarModalArqueo(); },
      'modal-d2fac': () => { if (typeof cerrarModalD2Fac === 'function') cerrarModalD2Fac(); },
      'modal-booking': () => { if (typeof cerrarModalBooking === 'function') cerrarModalBooking(); },
      'modal-admin-panel': () => { if (typeof cerrarModalAdmin === 'function') cerrarModalAdmin(); },
      'modal-admin-producto-form': () => { if (typeof cerrarModalProductoForm === 'function') cerrarModalProductoForm(); },
      'modal-admin-empleado-form': () => { if (typeof cerrarModalEmpleadoForm === 'function') cerrarModalEmpleadoForm(); },
      'modal-admin-hab-form': () => { if (typeof cerrarModalHabitacionForm === 'function') cerrarModalHabitacionForm(); },
      'modal-desglose-empleado': () => { if (typeof cerrarDesgloseRecaudacionEmpleado === 'function') cerrarDesgloseRecaudacionEmpleado(); },
      'modal-lavanderia': () => { if (typeof cerrarModalLavanderia === 'function') cerrarModalLavanderia(); },
      'modal-prestamo-hab': () => { if (typeof cerrarModalPrestamo === 'function') cerrarModalPrestamo(); },
      'modal-gastos': () => { if (typeof cerrarModalGastos === 'function') cerrarModalGastos(); },
      'modal-retirar-dinero': () => { if (typeof cerrarModalRetirarDinero === 'function') cerrarModalRetirarDinero(); },
      'modal-registrar-actividad': () => { if (typeof cerrarModalRegistrarActividad === 'function') cerrarModalRegistrarActividad(); },
      'modal-reembolso-hab': () => { if (typeof cerrarModalReembolso === 'function') cerrarModalReembolso(); },
      'modal-historial-turnos': () => { if (typeof cerrarModalHistorialTurnos === 'function') cerrarModalHistorialTurnos(); },
      'modal-detalle-turno-especifico': () => document.getElementById('modal-detalle-turno-especifico')?.classList.add('hidden'),
      'modal-aviso-factura': () => this.cerrarExitoFactura(),
      'modal-sistema-dialogo': () => {
        const btnCancel = document.getElementById('sysdlg-btn-cancelar');
        if (btnCancel && !btnCancel.classList.contains('hidden')) {
          this.cancelarConfirm();
        } else {
          this.cerrarAviso();
        }
      },
      'pantalla-login': () => {
        if (typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && typeof window !== 'undefined' && window._pinValidadoEnEstaCarga) {
          if (typeof cerrarModalLoginEmpleado === 'function') cerrarModalLoginEmpleado();
        }
      }
    };
    const fn = mapasCierre[modalId];
    if (typeof fn === 'function') {
      fn();
      return true;
    }
    return false;
  },

  cerrarModalesOperativos() {
    if (typeof document === 'undefined') return;
    [
      'modal-checkin', 'modal-registro-grupal', 'modal-detalle-hab', 'modal-abono-reserva',
      'modal-cambiar-hab', 'modal-renovar-estadia', 'modal-checkout', 'modal-cierre-sesion',
      'modal-venta-bar', 'modal-pedido-bar', 'modal-arqueo', 'modal-d2fac', 'modal-booking',
      'modal-admin-panel', 'modal-admin-producto-form',
      'modal-admin-empleado-form', 'modal-admin-hab-form', 'modal-desglose-empleado',
      'modal-lavanderia', 'modal-prestamo-hab', 'modal-gastos', 'modal-retirar-dinero',
      'modal-registrar-actividad',
      'modal-reembolso-hab', 'modal-historial-turnos',
      'modal-detalle-turno-especifico', 'modal-aviso-factura'
    ].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.dataset) el.dataset.hnInstantClose = '1';
      el.classList.add('hidden');
      if (el.dataset) delete el.dataset.hnInstantClose;
    });
  },

  inicializarCierreModalesPorFondo() {
    if (typeof document === 'undefined') return;

    if (!UIModal._mouseDownBound) {
      UIModal._mouseDownBound = true;
      UIModal._lastMouseDownTarget = null;
      document.addEventListener('mousedown', (ev) => {
        UIModal._lastMouseDownTarget = ev.target;
      }, true);
      document.addEventListener('click', () => {
        UIModal._lastMouseDownTarget = null;
      }, false);
    }

    const modalIds = [
      'modal-checkin',
      'modal-registro-grupal',
      'modal-detalle-hab',
      'modal-abono-reserva',
      'modal-cambiar-hab',
      'modal-renovar-estadia',
      'modal-checkout',
      'modal-cierre-sesion',
      'modal-venta-bar',
      'modal-pedido-bar',
      'modal-arqueo',
      'modal-d2fac',
      'modal-booking',
      'modal-admin-panel',
      'modal-admin-producto-form',
      'modal-admin-empleado-form',
      'modal-admin-hab-form',
      'modal-desglose-empleado',
      'modal-lavanderia',
      'modal-prestamo-hab',
      'modal-gastos',
      'modal-retirar-dinero',
      'modal-registrar-actividad',
      'modal-reembolso-hab',
      'modal-historial-turnos',
      'modal-detalle-turno-especifico',
      'modal-aviso-factura',
      'modal-sistema-dialogo',
      'pantalla-login'
    ];

    modalIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el || (el.dataset && el.dataset.backdropCloseBound === '1')) return;
      if (el.dataset) el.dataset.backdropCloseBound = '1';
      el.addEventListener('click', (ev) => {
        if (ev.target !== el) return;
        if (UIModal._lastMouseDownTarget && UIModal._lastMouseDownTarget !== el) return;
        ev.stopPropagation();
        UIModal.cerrarDesdeFondoModal(id);
      });
    });
  }
};
