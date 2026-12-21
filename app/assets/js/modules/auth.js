import { storage, } from './storage.js';
import { STORAGE_KEYS } from './catalog.js';

/**
 * RBAC simple para demo. En producción los roles vienen del token/backend:
 * nunca confiar en el rol guardado en localStorage como autorización real.
 */
export const ROLES = Object.freeze({
  visitante: 'visitante',
  vendedor: 'vendedor',
  admin: 'admin',
});

export const PERMISOS = Object.freeze({
  'catalogo.ver': ['visitante', 'vendedor', 'admin'],
  'catalogo.crear': ['vendedor', 'admin'],
  'catalogo.editar': ['vendedor', 'admin'],
  'catalogo.eliminar': ['admin'],
  'catalogo.restaurar': ['admin'],
  'formulario.enviar': ['visitante', 'vendedor', 'admin'],
});

const USUARIOS = Object.freeze([
  { usuario: 'visitante', clave: 'demo1234', role: ROLES.visitante, nombre: 'Cliente demo' },
  { usuario: 'vendedor', clave: 'demo1234', role: ROLES.vendedor, nombre: 'Vendedor demo' },
  { usuario: 'admin', clave: 'demo1234', role: ROLES.admin, nombre: 'Administrador demo' },
]);

export function validarCredenciales(usuario, clave) {
  const errores = [];
  const u = String(usuario ?? '').trim();
  const c = String(clave ?? '');
  if (!u) errores.push({ field: 'usuario', messageKey: 'validation.userRequired' });
  else if (!USUARIOS.some((item) => item.usuario === u)) errores.push({ field: 'usuario', messageKey: 'errors.userNotFound' });
  if (!c) errores.push({ field: 'clave', messageKey: 'validation.passwordRequired' });
  else if (u && USUARIOS.some((item) => item.usuario === u) && USUARIOS.find((item) => item.usuario === u).clave !== c) {
    errores.push({ field: 'clave', messageKey: 'errors.badPassword' });
  }
  return errores;
}

export class AuthService {
  constructor(storageAdapter = storage) {
    this.storage = storageAdapter;
    this.usuario = null;
    this._restaurarSesion();
  }

  _restaurarSesion() {
    try {
      const guardado = JSON.parse(this.storage.getItem(STORAGE_KEYS.sesion) || 'null');
      if (guardado && USUARIOS.some((u) => u.usuario === guardado.usuario)) {
        this.usuario = { ...guardado };
      }
    } catch {
      this.storage.removeItem(STORAGE_KEYS.sesion);
    }
  }

  get role() { return this.usuario ? this.usuario.role : ROLES.visitante; }
  get estaAutenticado() { return this.usuario !== null; }

  puede(permiso) {
    return (PERMISOS[permiso] || []).includes(this.role);
  }

  login(usuario, clave) {
    const errores = validarCredenciales(usuario, clave);
    if (errores.length) return { ok: false, errores };
    const found = USUARIOS.find((item) => item.usuario === usuario.trim());
    this.usuario = { usuario: found.usuario, nombre: found.nombre, role: found.role };
    this.storage.setItem(STORAGE_KEYS.sesion, JSON.stringify(this.usuario));
    return { ok: true, usuario: this.usuario };
  }

  logout() {
    this.usuario = null;
    this.storage.removeItem(STORAGE_KEYS.sesion);
  }
}
