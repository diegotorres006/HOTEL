/* ==========================================================================
   HOTEL NORTE — AUTENTICACIÓN DE PERSONAL Y GESTIÓN DE PIN
   Archivo: src/modules/shifts/auth-login.js
   ========================================================================== */

function escLoginHtml(txt) {
  return String(txt || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function obtenerInicialesUsuarioLogin(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'US';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function obtenerUsuariosLoginDisponibles() {
  const lista = Array.isArray(empleados) ? [...empleados] : [];
  const tieneAdmin = lista.some(e => (typeof esUsuarioAdministradora === 'function' ? esUsuarioAdministradora(e) : String(e?.cargo || '').toLowerCase().includes('admin')));
  if (!tieneAdmin && Array.isArray(EMPLEADOS_DEFAULT)) {
    const adminDef = EMPLEADOS_DEFAULT.find(d => d.cargo === 'Administración');
    if (adminDef) lista.push({ ...adminDef });
  }
  return lista;
}

/**
 * Paleta ejecutiva curada por rol y colaborador para las tarjetas de acceso:
 * - Administración: Oro Champán & Amatista Real (corona dorada y acentos cálidos).
 * - Recepción / Personal: Joyas ejecutivas diferenciadas (Zafiro, Esmeralda, Índigo, Coral, Turquesa, Ámbar).
 */
function obtenerTemaVisualPerfilLogin(emp, indiceStaff = 0) {
  const esAdmin = typeof esUsuarioAdministradora === 'function'
    ? esUsuarioAdministradora(emp)
    : String(emp?.cargo || '').toLowerCase().includes('admin');

  if (esAdmin) {
    return {
      esAdmin: true,
      nombreTema: 'oro-real',
      ribbon: 'linear-gradient(90deg, #f8e7bc 0%, #d4b06a 50%, #c084fc 100%)',
      cardBg: 'linear-gradient(148deg, rgba(35, 22, 54, 0.88) 0%, rgba(16, 15, 34, 0.92) 56%, rgba(44, 30, 15, 0.86) 100%)',
      cardBorder: 'rgba(212, 176, 106, 0.48)',
      cardBorderHover: 'rgba(243, 223, 174, 0.92)',
      cardGlow: 'rgba(212, 176, 106, 0.34)',
      cardAura: 'rgba(212, 176, 106, 0.24)',
      ringGrad: 'linear-gradient(135deg, #fff1c9 0%, #d4b06a 48%, #a855f7 100%)',
      discGrad: 'linear-gradient(145deg, #f8e4b0 0%, #c9973e 55%, #7c5114 100%)',
      discTextCls: 'text-slate-950',
      avatarGlow: 'rgba(212, 176, 106, 0.52)',
      badgeCls: 'bg-amber-400/15 text-[#f8e7bc] border-[#d4b06a]/55',
      actionCls: 'bg-amber-400/15 text-[#f8e7bc] border-[#d4b06a]/45 group-hover:bg-[#d4b06a] group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-[#f8e7bc]',
      subtituloRol: 'Control gerencial y financiero',
      iconoBadge: '<svg class="w-3 h-3 text-[#f3dfae]" fill="currentColor" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>',
      iconoGema: '<svg class="w-2.5 h-2.5 text-slate-950" fill="currentColor" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5z"/></svg>',
      gemaBg: 'linear-gradient(135deg, #fef08a 0%, #d4b06a 100%)'
    };
  }

  const paletasStaff = [
    {
      nombreTema: 'zafiro-aurora',
      ribbon: 'linear-gradient(90deg, #38bdf8 0%, #3b82f6 55%, #818cf8 100%)',
      cardBg: 'linear-gradient(148deg, rgba(11, 29, 58, 0.88) 0%, rgba(10, 19, 39, 0.92) 58%, rgba(16, 40, 62, 0.86) 100%)',
      cardBorder: 'rgba(56, 189, 248, 0.42)',
      cardBorderHover: 'rgba(125, 211, 252, 0.90)',
      cardGlow: 'rgba(56, 189, 248, 0.30)',
      cardAura: 'rgba(56, 189, 248, 0.24)',
      ringGrad: 'linear-gradient(135deg, #7dd3fc 0%, #2563eb 55%, #2dd4bf 100%)',
      discGrad: 'linear-gradient(145deg, #0ea5e9 0%, #1d4ed8 60%, #172554 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(56, 189, 248, 0.48)',
      badgeCls: 'bg-sky-400/15 text-sky-200 border-sky-400/45',
      actionCls: 'bg-sky-500/15 text-sky-200 border-sky-400/40 group-hover:bg-sky-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-sky-200',
      gemaBg: 'linear-gradient(135deg, #7dd3fc 0%, #0284c7 100%)'
    },
    {
      nombreTema: 'esmeralda-jade',
      ribbon: 'linear-gradient(90deg, #34d399 0%, #10b981 55%, #2dd4bf 100%)',
      cardBg: 'linear-gradient(148deg, rgba(9, 40, 38, 0.88) 0%, rgba(10, 22, 34, 0.92) 58%, rgba(14, 46, 44, 0.86) 100%)',
      cardBorder: 'rgba(52, 211, 153, 0.42)',
      cardBorderHover: 'rgba(110, 231, 183, 0.90)',
      cardGlow: 'rgba(16, 185, 129, 0.30)',
      cardAura: 'rgba(52, 211, 153, 0.22)',
      ringGrad: 'linear-gradient(135deg, #6ee7b7 0%, #059669 55%, #2dd4bf 100%)',
      discGrad: 'linear-gradient(145deg, #10b981 0%, #047857 60%, #064e3b 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(52, 211, 153, 0.48)',
      badgeCls: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/45',
      actionCls: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/40 group-hover:bg-emerald-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-emerald-200',
      gemaBg: 'linear-gradient(135deg, #6ee7b7 0%, #059669 100%)'
    },
    {
      nombreTema: 'indigo-violeta',
      ribbon: 'linear-gradient(90deg, #a78bfa 0%, #7c3aed 55%, #38bdf8 100%)',
      cardBg: 'linear-gradient(148deg, rgba(26, 20, 58, 0.88) 0%, rgba(12, 17, 38, 0.92) 58%, rgba(34, 24, 64, 0.86) 100%)',
      cardBorder: 'rgba(167, 139, 250, 0.42)',
      cardBorderHover: 'rgba(196, 181, 253, 0.90)',
      cardGlow: 'rgba(139, 92, 246, 0.30)',
      cardAura: 'rgba(167, 139, 250, 0.22)',
      ringGrad: 'linear-gradient(135deg, #c4b5fd 0%, #7c3aed 55%, #38bdf8 100%)',
      discGrad: 'linear-gradient(145deg, #8b5cf6 0%, #5b21b6 60%, #2e1065 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(167, 139, 250, 0.48)',
      badgeCls: 'bg-violet-400/15 text-violet-200 border-violet-400/45',
      actionCls: 'bg-violet-500/15 text-violet-200 border-violet-400/40 group-hover:bg-violet-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-violet-200',
      gemaBg: 'linear-gradient(135deg, #c4b5fd 0%, #7c3aed 100%)'
    },
    {
      nombreTema: 'coral-rubi',
      ribbon: 'linear-gradient(90deg, #fb7185 0%, #e11d48 55%, #f59e0b 100%)',
      cardBg: 'linear-gradient(148deg, rgba(48, 17, 34, 0.88) 0%, rgba(16, 16, 34, 0.92) 58%, rgba(52, 22, 34, 0.86) 100%)',
      cardBorder: 'rgba(251, 113, 133, 0.42)',
      cardBorderHover: 'rgba(253, 164, 175, 0.90)',
      cardGlow: 'rgba(244, 63, 94, 0.30)',
      cardAura: 'rgba(251, 113, 133, 0.22)',
      ringGrad: 'linear-gradient(135deg, #fda4af 0%, #e11d48 55%, #fbbf24 100%)',
      discGrad: 'linear-gradient(145deg, #f43f5e 0%, #be123c 60%, #4c0519 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(251, 113, 133, 0.48)',
      badgeCls: 'bg-rose-400/15 text-rose-200 border-rose-400/45',
      actionCls: 'bg-rose-500/15 text-rose-200 border-rose-400/40 group-hover:bg-rose-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-rose-200',
      gemaBg: 'linear-gradient(135deg, #fda4af 0%, #e11d48 100%)'
    },
    {
      nombreTema: 'turquesa-oceano',
      ribbon: 'linear-gradient(90deg, #2dd4bf 0%, #06b6d4 55%, #3b82f6 100%)',
      cardBg: 'linear-gradient(148deg, rgba(10, 38, 48, 0.88) 0%, rgba(10, 20, 38, 0.92) 58%, rgba(12, 44, 52, 0.86) 100%)',
      cardBorder: 'rgba(45, 212, 191, 0.42)',
      cardBorderHover: 'rgba(153, 246, 228, 0.90)',
      cardGlow: 'rgba(20, 184, 166, 0.30)',
      cardAura: 'rgba(45, 212, 191, 0.22)',
      ringGrad: 'linear-gradient(135deg, #99f6e4 0%, #0891b2 55%, #38bdf8 100%)',
      discGrad: 'linear-gradient(145deg, #14b8a6 0%, #0e7490 60%, #083344 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(45, 212, 191, 0.48)',
      badgeCls: 'bg-teal-400/15 text-teal-200 border-teal-400/45',
      actionCls: 'bg-teal-500/15 text-teal-200 border-teal-400/40 group-hover:bg-teal-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-teal-200',
      gemaBg: 'linear-gradient(135deg, #99f6e4 0%, #0891b2 100%)'
    },
    {
      nombreTema: 'ambar-bronce',
      ribbon: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 55%, #fb7185 100%)',
      cardBg: 'linear-gradient(148deg, rgba(46, 30, 14, 0.88) 0%, rgba(18, 17, 32, 0.92) 58%, rgba(44, 26, 14, 0.86) 100%)',
      cardBorder: 'rgba(251, 191, 36, 0.42)',
      cardBorderHover: 'rgba(253, 224, 71, 0.90)',
      cardGlow: 'rgba(245, 158, 11, 0.30)',
      cardAura: 'rgba(251, 191, 36, 0.22)',
      ringGrad: 'linear-gradient(135deg, #fde68a 0%, #d97706 55%, #f43f5e 100%)',
      discGrad: 'linear-gradient(145deg, #f59e0b 0%, #b45309 60%, #451a03 100%)',
      discTextCls: 'text-white',
      avatarGlow: 'rgba(251, 191, 36, 0.48)',
      badgeCls: 'bg-amber-400/15 text-amber-200 border-amber-400/45',
      actionCls: 'bg-amber-500/15 text-amber-200 border-amber-400/40 group-hover:bg-amber-400 group-hover:text-slate-950',
      nameHoverCls: 'group-hover:text-amber-200',
      gemaBg: 'linear-gradient(135deg, #fde68a 0%, #d97706 100%)'
    }
  ];

  const base = paletasStaff[Math.abs(Number(indiceStaff || 0)) % paletasStaff.length];
  return {
    esAdmin: false,
    ...base,
    subtituloRol: 'Atención a huéspedes y caja',
    iconoBadge: '<svg class="w-3 h-3 opacity-85" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>',
    iconoGema: '<svg class="w-2.5 h-2.5 text-slate-950" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
  };
}

const FOTOS_PERFIL_EMPLEADOS_MAP = [
  { patron: /\brosita\b/i, ruta: './assets/img/empleados/rosita.jpg' },
  { patron: /\bdania\b/i, ruta: './assets/img/empleados/dania.jpg' },
  { patron: /\brosalia\b/i, ruta: './assets/img/empleados/rosalia.jpg' },
  { patron: /\bjose\b/i, ruta: './assets/img/empleados/jose.jpg' }
];

function obtenerFotoPerfilEmpleadoLogin(emp) {
  if (!emp) return '';
  if (emp.fotoUrl && typeof emp.fotoUrl === 'string') return emp.fotoUrl.trim();
  if (emp.foto && typeof emp.foto === 'string') return emp.foto.trim();
  const nombreNorm = String(emp.nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!nombreNorm) return '';
  const match = FOTOS_PERFIL_EMPLEADOS_MAP.find(item => item.patron.test(nombreNorm));
  return match ? match.ruta : '';
}

function renderListaEmpleados() {
  const cont = document.getElementById('lista-empleados-login');
  const usuarios = obtenerUsuariosLoginDisponibles();
  if (cont) {
    // Centrado simétrico sobrio según la cantidad de perfiles
    if (usuarios.length === 1) {
      cont.className = 'grid grid-cols-1 gap-4 max-w-md mx-auto w-full';
    } else if (usuarios.length === 2) {
      cont.className = 'grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto w-full';
    } else {
      cont.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full';
    }

    cont.innerHTML = usuarios.map((emp, idxEmp) => {
      const esAdmin = typeof esUsuarioAdministradora === 'function'
        ? esUsuarioAdministradora(emp)
        : String(emp.cargo || '').toLowerCase().includes('admin');
      const iniciales = obtenerInicialesUsuarioLogin(emp.nombre);
      const fotoUrl = obtenerFotoPerfilEmpleadoLogin(emp);
      const idSeg = String(emp.id ?? '').replace(/'/g, "\\'");
      const activoAhora = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && String(sesionActiva.empleado.id) === String(emp.id));
      const avatarCls = esAdmin
        ? 'bg-slate-800/90 border-[#d4b06a]/50 text-[#f3dfae]'
        : 'bg-slate-800/90 border-sky-400/40 text-slate-100';
      const avatarHtml = fotoUrl
        ? `<div class="w-14 h-14 rounded-xl border border-white/25 overflow-hidden bg-slate-900 shrink-0 shadow-md">
             <img src="${escLoginHtml(fotoUrl)}" alt="${escLoginHtml(emp.nombre)}" class="w-full h-full object-cover object-top" loading="eager"
               onerror="this.parentElement.innerHTML='${escLoginHtml(iniciales)}';this.parentElement.className='w-14 h-14 rounded-xl border ${avatarCls} flex items-center justify-center font-bold text-sm tracking-wider shrink-0';">
           </div>`
        : `<div class="w-14 h-14 rounded-xl border ${avatarCls} flex items-center justify-center font-bold text-sm tracking-wider shrink-0">
             ${escLoginHtml(iniciales)}
           </div>`;

      return `
        <button type="button" data-login-emp-id="${escLoginHtml(emp.id)}" onclick="seleccionarEmpleadoLogin('${idSeg}')"
          style="background: rgba(11, 19, 39, 0.82); backdrop-filter: blur(12px); --hn-delay: ${idxEmp * 60}ms;"
          class="text-left group rounded-2xl border ${activoAhora ? 'border-emerald-400/70 ring-1 ring-emerald-400/35' : 'border-white/15 hover:border-slate-400/60'} px-5 py-4 shadow-2xl transition flex items-center gap-4 cursor-pointer">
          ${avatarHtml}
          <div class="min-w-0 flex-1">
            <div class="font-bold text-white text-base leading-snug group-hover:text-sky-200 transition truncate">
              ${escLoginHtml(emp.nombre)}
            </div>
          </div>
        </button>
      `;
    }).join('');
  }
  actualizarHeaderOperadorUI();
}

function actualizarHeaderOperadorUI() {
  const tieneOp = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && sesionActiva.empleado.nombre);
  const nombre = tieneOp ? sesionActiva.empleado.nombre : 'Sin ingresar';

  const elOpReg = document.getElementById('hdr-operador-registrado');
  if (elOpReg) elOpReg.innerText = nombre;

  const elPinNombre = document.getElementById('pin-operador-nombre');
  if (elPinNombre) elPinNombre.innerText = nombre;
}

function seleccionarEmpleadoLogin(id) {
  const lista = obtenerUsuariosLoginDisponibles();
  empleadoLoginSeleccionado = lista.find(e => String(e.id) === String(id)) || null;
  if (!empleadoLoginSeleccionado) return;

  const esAdmin = typeof esUsuarioAdministradora === 'function'
    ? esUsuarioAdministradora(empleadoLoginSeleccionado)
    : String(empleadoLoginSeleccionado.cargo || '').toLowerCase().includes('admin');
  const fotoUrl = obtenerFotoPerfilEmpleadoLogin(empleadoLoginSeleccionado);
  const iniciales = obtenerInicialesUsuarioLogin(empleadoLoginSeleccionado.nombre);

  const elInic = document.getElementById('login-emp-iniciales');
  const elNom = document.getElementById('login-emp-nombre');
  const elCar = document.getElementById('login-emp-cargo');
  if (elInic) {
    if (fotoUrl) {
      elInic.className = 'w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border border-white/25 shadow-lg flex items-center justify-center';
      elInic.innerHTML = `<img src="${escLoginHtml(fotoUrl)}" alt="${escLoginHtml(empleadoLoginSeleccionado.nombre)}" class="w-full h-full object-cover object-top">`;
    } else {
      elInic.innerText = iniciales;
      elInic.className = esAdmin
        ? 'w-14 h-14 rounded-2xl bg-slate-800/90 border border-[#d4b06a]/50 flex items-center justify-center font-bold text-lg text-[#f3dfae] tracking-wider'
        : 'w-14 h-14 rounded-2xl bg-slate-800/90 border border-sky-400/40 flex items-center justify-center font-bold text-lg text-white tracking-wider';
    }
    if (elInic.style) elInic.style.background = '';
  }
  if (elNom) elNom.innerText = empleadoLoginSeleccionado.nombre || 'Usuario';
  if (elCar) {
    elCar.innerText = '';
    elCar.className = 'hidden';
  }

  const vistaGrid = document.getElementById('vista-seleccion-usuario-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (vistaGrid) vistaGrid.classList.add('hidden');
  if (seccionPin) seccionPin.classList.remove('hidden');

  pinLimpiar();
}

function pinLimpiar() {
  pinActual = '';
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.classList.add('hidden');
  actualizarPinDots();
}

function volverSeleccion() {
  empleadoLoginSeleccionado = null;
  pinLimpiar();
  const vistaGrid = document.getElementById('vista-seleccion-usuario-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (vistaGrid) vistaGrid.classList.remove('hidden');
  if (seccionPin) seccionPin.classList.add('hidden');
}

function pinPresionar(digito) {
  if (pinActual.length >= 4) return;
  pinActual += String(digito);
  actualizarPinDots();
  if (pinActual.length === 4) {
    setTimeout(verificarPin, 120);
  }
}

function pinBorrar() {
  pinActual = pinActual.slice(0, -1);
  actualizarPinDots();
  const errEl = document.getElementById('login-error');
  if (errEl) errEl.classList.add('hidden');
}

function actualizarPinDots() {
  for (let i = 0; i < 4; i++) {
    const dot = document.getElementById('dot-' + i);
    if (dot) {
      if (i < pinActual.length) dot.classList.add('filled');
      else dot.classList.remove('filled');
    }
  }
}

function verificarPin() {
  if (pinActual.length !== 4) return;
  const lista = obtenerUsuariosLoginDisponibles();
  let empleadoEncontrado = null;
  if (empleadoLoginSeleccionado) {
    if (String(empleadoLoginSeleccionado.pin) === String(pinActual)) {
      empleadoEncontrado = empleadoLoginSeleccionado;
    }
  } else {
    empleadoEncontrado = lista.find(e => String(e.pin) === String(pinActual)) || null;
  }

  if (empleadoEncontrado) {
    iniciarSesion(empleadoEncontrado);
  } else {
    const errEl = document.getElementById('login-error');
    if (errEl) {
      errEl.innerText = empleadoLoginSeleccionado
        ? `Contraseña PIN incorrecta para ${empleadoLoginSeleccionado.nombre}. Verifique e intente nuevamente.`
        : 'Clave PIN no reconocida. Verifique sus 4 dígitos e intente nuevamente.';
      errEl.classList.remove('hidden');
    }
    pinActual = '';
    actualizarPinDots();
  }
}

window.addEventListener('keydown', (e) => {
  const loginEl = document.getElementById('pantalla-login');
  const seccionPin = document.getElementById('seccion-pin');
  if (loginEl && !loginEl.classList.contains('hidden')) {
    const pinVisible = seccionPin && !seccionPin.classList.contains('hidden');
    if (pinVisible) {
      if (e.key >= '0' && e.key <= '9') pinPresionar(e.key);
      else if (e.key === 'Backspace') pinBorrar();
      else if (e.key === 'Escape') volverSeleccion();
    } else if (e.key === 'Escape') {
      if (sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga) {
        cerrarModalLoginEmpleado();
      }
    }
  }
});

function abrirModalLoginEmpleado() {
  renderListaEmpleados();
  volverSeleccion();
  const sesionValida = Boolean(typeof sesionActiva !== 'undefined' && sesionActiva && sesionActiva.empleado && window._pinValidadoEnEstaCarga);
  const btnCerrar = document.getElementById('btn-cerrar-login-modal');
  if (btnCerrar) btnCerrar.classList.toggle('hidden', !sesionValida);

  const bannerActual = document.getElementById('login-operador-actual-banner');
  const lblActual = document.getElementById('login-nombre-actual');
  if (bannerActual) {
    bannerActual.classList.toggle('hidden', !sesionValida);
    if (sesionValida && lblActual) lblActual.innerText = sesionActiva.empleado.nombre || '';
  }
  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.remove('hidden');
}

function cerrarModalLoginEmpleado() {
  if (!sesionActiva || !sesionActiva.empleado || !window._pinValidadoEnEstaCarga) return false;
  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.add('hidden');
  return true;
}

function iniciarSesion(empleado, fechaHoraOverride = null) {
  if (!empleado) return;
  const ahora = fechaHoraOverride instanceof Date
    ? fechaHoraOverride
    : (typeof obtenerAhoraInternet === 'function' ? obtenerAhoraInternet() : new Date());
  const fFijoHosp = Number(configCajas?.fondoFijoHospedaje ?? 30.00);
  const fFijoBar = Number(configCajas?.fondoFijoBar ?? 3.00);
  const empReal = (Array.isArray(empleados)
    ? empleados.find(e => e.id === empleado.id || (empleado.pin && e.pin === empleado.pin))
    : null) || empleado;

  empleadoLoginSeleccionado = null;
  pinActual = '';
  window._pinValidadoEnEstaCarga = true;

  let registroDia = null;
  if (typeof registrarIngresoPinDia === 'function') {
    registroDia = registrarIngresoPinDia(empReal, ahora);
  }

  const fechaHoyLogin = typeof obtenerFechaLocalISO === 'function' ? obtenerFechaLocalISO(ahora) : FECHA_HOY;
  if (typeof asegurarSesionActivaDelDiaActual === 'function') {
    asegurarSesionActivaDelDiaActual(fechaHoyLogin);
  }

  const yaHayCajaAbierta = Boolean(sesionActiva && sesionActiva.empleado);
  if (yaHayCajaAbierta) {
    sesionActiva.empleado = empReal;
    sesionActiva.turno = empReal.turno;
    sesionActiva.fechaOperativa = fechaHoyLogin;
    sesionActiva.ultimoCambioPinAt = ahora.toISOString();
    if (!Array.isArray(sesionActiva.operadoresParticipantes)) {
      sesionActiva.operadoresParticipantes = [];
    }
    if (!sesionActiva.operadoresParticipantes.includes(empReal.nombre)) {
      sesionActiva.operadoresParticipantes.push(empReal.nombre);
    }
  } else {
    sesionActiva = {
      idTurno: 'TUR-' + Date.now().toString().slice(-6),
      fechaOperativa: fechaHoyLogin,
      empleado: empReal,
      turno: empReal.turno,
      horaInicio: (registroDia && registroDia.horaIngreso) ? registroDia.horaIngreso : ahora.toISOString(),
      ultimoCambioPinAt: ahora.toISOString(),
      operadoresParticipantes: [empReal.nombre],
      registros: [],

      // Caja Física Única ($250.00 fijo) dividida contablemente en Hospedaje ($200) y Bar ($50)
      fondoInicialHospedaje: fFijoHosp,
      recaudadoEfectivoHospedaje: 0,
      recaudadoTransferenciaHospedaje: 0,
      recaudadoDatafonoHospedaje: 0,

      fondoInicialBar: fFijoBar,
      recaudadoEfectivoBar: 0,
      recaudadoTransferenciaBar: 0,
      recaudadoDatafonoBar: 0,

      // Gastos Operativos, Anticipos, Reembolsos y Retiros del Día
      gastosTurno: [],
      reembolsosTurno: [],
      retirosAdmin: [],
      totalGastosHospedaje: 0,
      totalGastosBar: 0,
      totalAnticipos: 0,
      totalReembolsos: 0,

      // Compatibilidad global
      totalPagado: 0,
      totalEfectivo: 0,
      totalTransferencia: 0,
      totalDatafono: 0,
      totalDebito: 0
    };
  }

  guardarStorage('sesion_activa', sesionActiva);
  const horaIngresoStr = registroDia && registroDia.horaIngreso ? formatHora(new Date(registroDia.horaIngreso)) : formatHora(ahora);
  const fondoUnicoTxt = (Number(sesionActiva.fondoInicialHospedaje || fFijoHosp) + Number(sesionActiva.fondoInicialBar || fFijoBar)).toFixed(2);
  registrarAccion(
    yaHayCajaAbierta ? 'CAMBIO DE OPERADOR (PIN)' : 'INGRESO POR PIN',
    empReal.nombre + ' validó PIN (Ingreso del día: ' + horaIngresoStr + ') · Caja Única Base: $' + fondoUnicoTxt
  );

  const elLogin = document.getElementById('pantalla-login');
  if (elLogin) elLogin.classList.add('hidden');
  const elApp = document.getElementById('app-principal');
  if (elApp) elApp.classList.remove('hidden');

  const elEmp = document.getElementById('hdr-empleado'); if (elEmp) elEmp.innerText = empReal.nombre;
  const elTurno = document.getElementById('hdr-turno'); if (elTurno) elTurno.innerText = empReal.turno;
  const elInicio = document.getElementById('hdr-hora-inicio'); if (elInicio) elInicio.innerText = horaIngresoStr;
  actualizarHeaderOperadorUI();

  if (typeof actualizarInterfazSegunFecha === 'function') actualizarInterfazSegunFecha();
  if (typeof actualizarVisibilidadBotonAdmin === 'function') {
    actualizarVisibilidadBotonAdmin();
  }
  if (typeof actualizarIndicadoresCajaHeader === 'function') actualizarIndicadoresCajaHeader();
  if (typeof renderCuadrados === 'function') renderCuadrados();
  if (typeof modoVistaActual !== 'undefined' && modoVistaActual === 'bar' && typeof renderVistaBar === 'function') {
    renderVistaBar();
  }
  if (typeof marcarCambiosOperativosPendientes === 'function') {
    marcarCambiosOperativosPendientes(false);
  }
  if (typeof tickReloj === 'function') tickReloj();
}
