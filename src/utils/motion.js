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

  window.HotelNorteMotion = {
    animarEntradaVista,
    animarPulsoValor,
    crearOndaTactil
  };
})();
