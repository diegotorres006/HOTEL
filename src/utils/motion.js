/* ==========================================================================
   HOTEL NORTE — MOTOR LIGERO DE MICRO-INTERACCIONES Y MOVIMIENTO FLUIDO
   Archivo: src/utils/motion.js
   - Onda táctil dorada (Gold Ripple) al hacer clic en botones y tarjetas
   - Iluminación ambiental interactiva al puntero en tarjetas y botones del Bar
   - Transiciones suaves de vista y pulso visual al actualizar montos de caja
   ========================================================================== */

(function inicializarMotorMovimientoHotelNorte() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const prefiereReducido = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animarEntradaVista(elemento) {
    if (!elemento || !elemento.classList || prefiereReducido()) return;
    elemento.classList.remove('hn-view-enter');
    void elemento.offsetWidth;
    elemento.classList.add('hn-view-enter');
    if (typeof elemento.addEventListener === 'function') {
      elemento.addEventListener('animationend', () => {
        elemento.classList.remove('hn-view-enter');
      }, { once: true });
    }
  }

  function animarPulsoValor(elemento) {
    if (!elemento || !elemento.classList || prefiereReducido()) return;
    elemento.classList.remove('hn-value-pop');
    void elemento.offsetWidth;
    elemento.classList.add('hn-value-pop');
  }

  function crearOndaTactil(target, clientX, clientY) {
    if (!target || typeof target.getBoundingClientRect !== 'function' || prefiereReducido()) return;
    const rect = target.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const pos = typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle(target).position
      : 'relative';
    if (pos === 'static' && target.style) {
      target.style.position = 'relative';
    }

    const size = Math.max(rect.width, rect.height, 44);
    const wave = document.createElement('span');
    wave.className = 'hn-ripple-wave';
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${clientX - rect.left}px`;
    wave.style.top = `${clientY - rect.top}px`;

    target.appendChild(wave);
    const limpiar = () => {
      if (wave.parentNode) wave.parentNode.removeChild(wave);
    };
    wave.addEventListener('animationend', limpiar, { once: true });
    setTimeout(limpiar, 600);
  }

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('pointerdown', (e) => {
      if (!e || !e.target || typeof e.target.closest !== 'function') return;
      const target = e.target.closest('button:not(:disabled), .room-card, .bar-prod-btn');
      if (!target) return;
      crearOndaTactil(target, e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('pointermove', (e) => {
      if (!e || !e.target || typeof e.target.closest !== 'function' || prefiereReducido()) return;
      const card = e.target.closest('.room-card, .bar-prod-btn');
      if (!card || typeof card.getBoundingClientRect !== 'function' || !card.style || typeof card.style.setProperty !== 'function') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
    }, { passive: true });
  }

  const DURACION_SALIDA_MODAL_MS = 230;
  const _timersCierreModal = new WeakMap();

  function _esBackdropModalAnimable(el) {
    if (!el || !el.classList || typeof el.querySelector !== 'function') return false;
    return el.classList.contains('fixed') &&
      el.classList.contains('inset-0') &&
      Boolean(el.querySelector('.modal-animate-in'));
  }

  function _cancelarCierreModal(el, nativeRemove) {
    if (!el) return;
    const prevTimer = _timersCierreModal.get(el);
    if (prevTimer) {
      clearTimeout(prevTimer);
      _timersCierreModal.delete(el);
    }
    if (el.classList && el.classList.contains('hn-modal-closing')) {
      if (nativeRemove) nativeRemove.call(el.classList, 'hn-modal-closing');
      else el.classList.remove('hn-modal-closing');
    }
  }

  function cerrarModalSuave(elOrId, nativeAdd, nativeRemove) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || !el.classList) return;
    const addFn = nativeAdd ? (...c) => nativeAdd.apply(el.classList, c) : (...c) => el.classList.add(...c);
    const removeFn = nativeRemove ? (...c) => nativeRemove.apply(el.classList, c) : (...c) => el.classList.remove(...c);

    const instant = (el.dataset && el.dataset.hnInstantClose === '1') ||
      prefiereReducido() ||
      typeof requestAnimationFrame !== 'function' ||
      !_esBackdropModalAnimable(el);

    if (instant || el.classList.contains('hidden')) {
      _cancelarCierreModal(el, nativeRemove);
      addFn('hidden');
      return;
    }

    if (el.classList.contains('hn-modal-closing')) return;

    _cancelarCierreModal(el, nativeRemove);
    addFn('hn-modal-closing');

    const finalizar = () => {
      if (_timersCierreModal.get(el)) {
        clearTimeout(_timersCierreModal.get(el));
        _timersCierreModal.delete(el);
      }
      if (!el.classList.contains('hn-modal-closing')) return;
      removeFn('hn-modal-closing');
      addFn('hidden');
    };

    const timer = setTimeout(finalizar, DURACION_SALIDA_MODAL_MS + 20);
    _timersCierreModal.set(el, timer);
  }

  // Interceptor global ligero en navegador: otorga salida animada suave a TODOS los modales al cerrarse
  if (typeof DOMTokenList !== 'undefined' && typeof Element !== 'undefined' && typeof requestAnimationFrame === 'function' && !DOMTokenList.prototype._hnModalExitHooked) {
    DOMTokenList.prototype._hnModalExitHooked = true;
    const _origAdd = DOMTokenList.prototype.add;
    const _origRemove = DOMTokenList.prototype.remove;
    const _origToggle = DOMTokenList.prototype.toggle;
    const _ownerMap = new WeakMap();

    const _origClassListDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'classList');
    if (_origClassListDesc && typeof _origClassListDesc.get === 'function') {
      Object.defineProperty(Element.prototype, 'classList', {
        configurable: true,
        get() {
          const list = _origClassListDesc.get.call(this);
          if (list && !_ownerMap.has(list)) _ownerMap.set(list, this);
          return list;
        }
      });
    }

    DOMTokenList.prototype.add = function (...tokens) {
      const el = _ownerMap.get(this);
      if (el && tokens.includes('hidden') && _esBackdropModalAnimable(el) && !(el.dataset && el.dataset.hnInstantClose === '1') && !prefiereReducido()) {
        const otros = tokens.filter(t => t !== 'hidden');
        if (otros.length > 0) _origAdd.apply(this, otros);
        cerrarModalSuave(el, _origAdd, _origRemove);
        return;
      }
      return _origAdd.apply(this, tokens);
    };

    DOMTokenList.prototype.remove = function (...tokens) {
      const el = _ownerMap.get(this);
      if (el && tokens.includes('hidden')) {
        _cancelarCierreModal(el, _origRemove);
      }
      return _origRemove.apply(this, tokens);
    };

    DOMTokenList.prototype.toggle = function (token, force) {
      const el = _ownerMap.get(this);
      if (el && token === 'hidden' && _esBackdropModalAnimable(el)) {
        const currentlyHidden = this.contains('hidden') || this.contains('hn-modal-closing');
        const shouldHide = force === undefined ? !currentlyHidden : Boolean(force);
        if (shouldHide) {
          cerrarModalSuave(el, _origAdd, _origRemove);
          return true;
        }
        _cancelarCierreModal(el, _origRemove);
        _origRemove.call(this, 'hidden');
        return false;
      }
      return force === undefined ? _origToggle.call(this, token) : _origToggle.call(this, token, force);
    };
  }

  window.HotelNorteMotion = {
    animarEntradaVista,
    animarPulsoValor,
    crearOndaTactil,
    cerrarModalSuave
  };
})();
