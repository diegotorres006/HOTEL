/* ==========================================================================
   HOTEL NORTE — CONFIGURACIÓN DE FIREBASE WEB SDK & SEGURIDAD CLOUD
   Archivo: src/config/firebase-config.js
   Proyecto: echelonix-62abe | Sitio Hosting: sistemahotelnorte.web.app
   ========================================================================== */

const FIREBASE_CONFIG_HOTEL_NORTE = {
  apiKey: 'AIzaSyBM_L6RrWOp_h_jMhzy8qF9mEVNtOPzwoA',
  authDomain: 'echelonix-62abe.firebaseapp.com',
  projectId: 'echelonix-62abe',
  storageBucket: 'echelonix-62abe.firebasestorage.app',
  messagingSenderId: '661851901633',
  appId: '1:661851901633:web:7a678c547f8a0fef344e40'
};

const FIREBASE_OWNER_ADMIN_EMAIL = 'juandiegotorresmaldonado49@gmail.com';
const FIREBASE_HOSTING_URL = 'https://sistemahotelnorte.web.app';

// Fase de pruebas: acceso directo sin pantalla obligatoria de Google (lectura en vivo de Firebase;
// las escrituras en la nube siguen protegidas exclusivamente para cuentas Google autorizadas).
const FIREBASE_MODO_PRUEBAS_LECTURA_ABIERTA = true;
