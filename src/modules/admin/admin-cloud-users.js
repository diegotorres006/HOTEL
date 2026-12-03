/* ==========================================================================
   HOTEL NORTE — GESTIÓN DE CUENTAS GOOGLE AUTORIZADAS EN LA NUBE
   Archivo: src/modules/admin/admin-cloud-users.js
   Permite al Administrador autorizar o revocar correos Google en Firestore.
   ========================================================================== */

function asegurarContenedorUsuariosGoogleAdmin() {
  const host = document.getElementById('admin-content-empleados');
  if (!host) return null;

  let box = document.getElementById('panel-usuarios-google-admin');
  if (!box) {
    box = document.createElement('div');
    box.id = 'panel-usuarios-google-admin';
    box.className = 'bg-slate-800/70 border border-slate-700 rounded-xl p-4 space-y-3 mt-4';
    host.appendChild(box);
  }
  return box;
}

async function renderAdminUsuariosGoogle() {
  const box = asegurarContenedorUsuariosGoogleAdmin();
  if (!box || typeof window === 'undefined' || !window.HotelNorteAuthGoogle) return;

  const bridge = window.HotelNorteFirestore;
  const inst = bridge && typeof bridge.asegurarInstanciasFirebase === 'function' ? bridge.asegurarInstanciasFirebase() : null;
  const correoSesion = inst && inst.auth && inst.auth.currentUser && typeof obtenerEmailEfectivoUsuarioGoogle === 'function'
    ? obtenerEmailEfectivoUsuarioGoogle(inst.auth.currentUser)
    : (inst?.auth?.currentUser?.email || '');
  const rol = bridge ? bridge.obtenerRolGoogle() : 'recepcion';
  const esAdminCloud = rol === 'admin';

  if (!esAdminCloud) {
    box.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-xs font-bold text-white uppercase tracking-wide">Cuenta Google Conectada</h4>
          <p class="text-[11px] text-slate-400">Sesión activa: <strong class="font-mono text-emerald-300">${correoSesion || 'Hotel Norte'}</strong></p>
        </div>
        <button type="button" onclick="HotelNorteAuthGoogle.cerrarSesionGoogle()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer transition">
          Cambiar cuenta Google
        </button>
      </div>`;
    return;
  }

  const lista = await window.HotelNorteAuthGoogle.cargarUsuariosGoogleAutorizados();
  const filasHtml = lista.map(u => {
    const email = normalizarEmailFirestore(u.email || u.id);
    const esMaster = email === normalizarEmailFirestore(FIREBASE_OWNER_ADMIN_EMAIL);
    const badgeRol = u.role === 'admin'
      ? '<span class="px-2 py-0.5 rounded bg-purple-900/70 text-purple-200 border border-purple-700 text-[10px] font-bold">Admin Cloud</span>'
      : '<span class="px-2 py-0.5 rounded bg-sky-900/60 text-sky-200 border border-sky-700 text-[10px] font-bold">Recepción</span>';
    const badgeEstado = u.activo !== false
      ? '<span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-bold">Activo</span>'
      : '<span class="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-700 text-[10px] font-bold">Inactivo</span>';

    return `
      <tr class="border-b border-slate-700/60 text-xs text-slate-200">
        <td class="py-2 px-3 font-mono">${email}</td>
        <td class="py-2 px-3">${u.nombre || '—'}</td>
        <td class="py-2 px-3 text-center">${badgeRol}</td>
        <td class="py-2 px-3 text-center">${badgeEstado}</td>
        <td class="py-2 px-3 text-right space-x-1">
          ${esMaster ? '<span class="text-[10px] text-slate-400 italic">Propietario Principal</span>' : `
            <button onclick="accionAlternarUsuarioGoogle('${email}', ${u.activo === false})" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-slate-200">
              ${u.activo === false ? 'Reactivar' : 'Suspender'}
            </button>
            <button onclick="accionEliminarUsuarioGoogle('${email}')" class="px-2 py-1 rounded bg-red-950 hover:bg-red-900 border border-red-800 text-[11px] text-red-300">
              Revocar
            </button>
          `}
        </td>
      </tr>`;
  }).join('');

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-wide">Accesos Google Cloud Autorizados (sistemahotelnorte.web.app)</h4>
        <p class="text-[11px] text-slate-400">Sesión actual: <strong class="font-mono text-emerald-300">${correoSesion || FIREBASE_OWNER_ADMIN_EMAIL}</strong>. Agregue correos Gmail autorizados o cambie de cuenta Google en esta PC.</p>
      </div>
      <button type="button" onclick="HotelNorteAuthGoogle.cerrarSesionGoogle()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 text-xs font-semibold text-amber-200 cursor-pointer transition">
        Cambiar cuenta Google
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-4 gap-2 pt-1">
      <input type="email" id="cloud-auth-email" placeholder="correo@gmail.com" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500">
      <input type="text" id="cloud-auth-nombre" placeholder="Nombre o PC (Ej. Recepción Noche)" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500">
      <select id="cloud-auth-rol" class="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500">
        <option value="recepcion">Rol: Recepción</option>
        <option value="admin">Rol: Admin Cloud</option>
      </select>
      <button onclick="accionAgregarUsuarioGoogle()" class="bg-purple-800 hover:bg-purple-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition">
        + Autorizar Gmail
      </button>
    </div>
    <div class="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="bg-slate-950 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-800">
            <th class="py-2 px-3">CORREO GOOGLE</th>
            <th class="py-2 px-3">DESCRIPCIÓN</th>
            <th class="py-2 px-3 text-center">ROL CLOUD</th>
            <th class="py-2 px-3 text-center">ESTADO</th>
            <th class="py-2 px-3 text-right">ACCIONES</th>
          </tr>
        </thead>
        <tbody>${filasHtml || '<tr><td colspan="5" class="py-3 text-center text-xs text-slate-500">Sin cuentas adicionales configuradas.</td></tr>'}</tbody>
      </table>
    </div>`;
}

async function accionAgregarUsuarioGoogle() {
  const email = document.getElementById('cloud-auth-email')?.value || '';
  const nombre = document.getElementById('cloud-auth-nombre')?.value || '';
  const rol = document.getElementById('cloud-auth-rol')?.value || 'recepcion';
  try {
    await window.HotelNorteAuthGoogle.agregarUsuarioGoogleAutorizado(email, nombre, rol);
    await renderAdminUsuariosGoogle();
    UIModal.aviso({ titulo: 'Cuenta Autorizada', mensaje: `${normalizarEmailFirestore(email)} ya puede acceder al sistema con Google.`, tipo: 'exito' });
  } catch (err) {
    UIModal.aviso({ titulo: 'No se pudo autorizar', mensaje: err.message, tipo: 'alerta' });
  }
}

async function accionAlternarUsuarioGoogle(email, nuevoActivo) {
  try {
    await window.HotelNorteAuthGoogle.alternarActivoUsuarioGoogle(email, nuevoActivo);
    await renderAdminUsuariosGoogle();
  } catch (err) {
    UIModal.aviso({ titulo: 'Error', mensaje: err.message, tipo: 'alerta' });
  }
}

async function accionEliminarUsuarioGoogle(email) {
  UIModal.confirmar({
    titulo: 'Revocar Acceso Google',
    mensaje: `¿Desea revocar el acceso en la nube para "${email}"?`,
    textoConfirmar: 'Sí, Revocar',
    tipo: 'peligro',
    onConfirm: async () => {
      try {
        await window.HotelNorteAuthGoogle.eliminarUsuarioGoogleAutorizado(email);
        await renderAdminUsuariosGoogle();
      } catch (err) {
        UIModal.aviso({ titulo: 'Error', mensaje: err.message, tipo: 'alerta' });
      }
    }
  });
}
