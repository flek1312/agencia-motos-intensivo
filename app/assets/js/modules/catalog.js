import { storage } from './storage.js';

const VERSION_SEMILLA = 'v2';

export const STORAGE_KEYS = {
  motos: `motosur:motos:${VERSION_SEMILLA}`,
  schema: `motosur:schema:${VERSION_SEMILLA}`,
  consultas: 'motosur:consultas:v1',
  turnos: 'motosur:turnos:v1',
  idioma: 'motosur:idioma:v1',
  sesion: 'motosur:sesion:v1',
};

/** Catálogo semilla: Monte Grande, Buenos Aires. Precio en ARS. */
export const CATALOGO_INICIAL = Object.freeze([
  { id: 'm-001', modelo: 'Yamaha YBR 125', cilindrada: 125, precio: 2350000, stock: 4, estado: 'disponible' },
  { id: 'm-002', modelo: 'Honda CG 150 Titan', cilindrada: 150, precio: 2790000, stock: 2, estado: 'disponible' },
  { id: 'm-003', modelo: 'Kawasaki Ninja 400', cilindrada: 400, precio: 7450000, stock: 1, estado: 'reservada' },
  { id: 'm-004', modelo: 'Suzuki GN 125', cilindrada: 125, precio: 2190000, stock: 0, estado: 'vendida' },
  { id: 'm-005', modelo: 'Vespa Primavera 150', cilindrada: 150, precio: 4980000, stock: 3, estado: 'disponible' },
]);

export const ESTADOS = Object.freeze(['disponible', 'reservada', 'vendida']);

export class ValidationError extends Error {
  constructor(field, messageKey, params = {}) {
    super(messageKey);
    this.name = 'ValidationError';
    this.field = field;
    this.messageKey = messageKey;
    this.params = params;
    this.errors = [{ field, messageKey, params }];
  }
}

export class AggregateValidationError extends Error {
  constructor(errors) {
    super('Errores de validación');
    this.name = 'AggregateValidationError';
    this.errors = errors;
  }
}

function cloneMoto(moto) {
  return { ...moto };
}

function normalize(moto) {
  return {
    id: String(moto.id ?? ''),
    modelo: String(moto.modelo ?? '').trim(),
    cilindrada: Number(moto.cilindrada),
    precio: Number(moto.precio),
    stock: Number(moto.stock),
    estado: String(moto.estado ?? ''),
  };
}

/**
 * Valida una moto. Devuelve array de errores con { field, messageKey, params }.
 * Los mensajes se resuelven en i18n; acá solo guardamos claves estables.
 */
export function validateMoto(input, { partial = false } = {}) {
  const errores = [];
  const moto = normalize(input);

  if (!partial || input.modelo !== undefined) {
    if (moto.modelo.length < 2 || moto.modelo.length > 60) {
      errores.push({ field: 'modelo', messageKey: 'validation.modeloLength' });
    }
  }
  if (!partial || input.cilindrada !== undefined) {
    if (!Number.isInteger(moto.cilindrada) || moto.cilindrada < 50 || moto.cilindrada > 1200) {
      errores.push({ field: 'cilindrada', messageKey: 'validation.cilindradaRange' });
    }
  }
  if (!partial || input.precio !== undefined) {
    if (!Number.isFinite(moto.precio) || moto.precio <= 0) {
      errores.push({ field: 'precio', messageKey: 'validation.precioPositive' });
    }
  }
  if (!partial || input.stock !== undefined) {
    if (!Number.isInteger(moto.stock) || moto.stock < 0) {
      errores.push({ field: 'stock', messageKey: 'validation.stockNatural' });
    }
  }
  if (!partial || input.estado !== undefined) {
    if (!ESTADOS.includes(moto.estado)) {
      errores.push({ field: 'estado', messageKey: 'validation.estadoInvalid', params: { values: ESTADOS.join(', ') } });
    }
  }
  if (moto.estado === 'vendida' && moto.stock > 0) {
    errores.push({ field: 'stock', messageKey: 'validation.vendidaSinStock' });
  }
  return errores;
}

export function validateConsulta(input) {
  const errores = [];
  const nombre = String(input.nombre ?? '').trim();
  const email = String(input.email ?? '').trim();
  const mensaje = String(input.mensaje ?? '').trim();
  if (nombre.length < 3 || nombre.length > 80) errores.push({ field: 'nombre', messageKey: 'validation.nombreLength' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errores.push({ field: 'email', messageKey: 'validation.emailInvalid' });
  if (mensaje.length < 10 || mensaje.length > 500) errores.push({ field: 'mensaje', messageKey: 'validation.mensajeLength' });
  return errores;
}

export function validateTurno(input) {
  const errores = [];
  const nombre = String(input.nombre ?? '').trim();
  const telefono = String(input.telefono ?? '').trim();
  const fecha = String(input.fecha ?? '').trim();
  if (nombre.length < 3 || nombre.length > 80) errores.push({ field: 'turno-nombre', messageKey: 'validation.nombreLength' });
  if (!/^[0-9+\s\-]{8,20}$/.test(telefono)) errores.push({ field: 'telefono', messageKey: 'validation.telefonoInvalid' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) {
    errores.push({ field: 'fecha', messageKey: 'validation.fechaInvalid' });
  } else if (fecha < new Date().toISOString().slice(0, 10)) {
    errores.push({ field: 'fecha', messageKey: 'validation.fechaPast' });
  }
  return errores;
}

// ---------------------------------------------------------------------------
// Contrato del repositorio. La UI solo conoce estos métodos.
// Para pasar a API/DB: crear un objeto con la misma firma usando fetch y
// cambiar la línea de export en createRepository().
// ---------------------------------------------------------------------------

export class LocalMotosRepository {
  constructor(storageAdapter = storage, seed = CATALOGO_INICIAL) {
    this.storage = storageAdapter;
    this.key = STORAGE_KEYS.motos;
    this.seed = seed.map(cloneMoto);
    this._asegurarEsquema();
  }

  _asegurarEsquema() {
    const actual = this.storage.getItem(STORAGE_KEYS.schema);
    if (actual !== VERSION_SEMILLA) {
      this.storage.setItem(this.key, JSON.stringify(this.seed.map(cloneMoto)));
      this.storage.setItem(STORAGE_KEYS.schema, VERSION_SEMILLA);
    }
  }

  _read() {
    const raw = this.storage.getItem(this.key);
    if (!raw) return this.seed.map(cloneMoto);
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('formato inválido');
      return parsed.map(normalize);
    } catch (error) {
      console.warn('[repository] datos corruptos, se restaura catálogo inicial', error);
      return this.seed.map(cloneMoto);
    }
  }

  _write(items) {
    this.storage.setItem(this.key, JSON.stringify(items));
    return items.map(cloneMoto);
  }

  async listar() { return this._read().map(cloneMoto); }

  async obtenerPorId(id) {
    const moto = this._read().find((item) => item.id === id);
    if (!moto) throw new ValidationError('id', 'errors.motoNotFound');
    return cloneMoto(moto);
  }

  async crear(data) {
    const errores = validateMoto(data);
    if (errores.length) throw new AggregateValidationError(errores);
    const items = this._read();
    const id = `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const moto = normalize({ ...data, id });
    this._write([...items, moto]);
    return cloneMoto(moto);
  }

  async actualizar(id, data) {
    const items = this._read();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) throw new ValidationError('id', 'errors.motoNotFound');
    const errores = validateMoto({ ...items[index], ...data });
    if (errores.length) throw new AggregateValidationError(errores);
    items[index] = normalize({ ...items[index], ...data, id });
    this._write(items);
    return cloneMoto(items[index]);
  }

  async eliminar(id) {
    const items = this._read();
    if (!items.some((item) => item.id === id)) throw new ValidationError('id', 'errors.motoNotFound');
    this._write(items.filter((item) => item.id !== id));
  }

  async restaurar() { return this._write(this.seed.map(cloneMoto)); }
}

/**
 * Adaptador HTTP de ejemplo: mismo contrato, listo para cuando exista backend.
 * No se usa por defecto. Cambiar `createRepository` para activarlo.
 */
export class ApiMotosRepository {
  constructor(baseUrl = '/api/motos', fetchImpl = fetch) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
  }

  async _request(path, options = {}) {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      if (Array.isArray(body.errors)) throw new AggregateValidationError(body.errors);
      throw new Error(body.message || `HTTP ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
  }

  listar() { return this._request(''); }
  obtenerPorId(id) { return this._request(`/${encodeURIComponent(id)}`); }
  crear(data) { return this._request('', { method: 'POST', body: JSON.stringify(data) }); }
  actualizar(id, data) { return this._request(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }); }
  eliminar(id) { return this._request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
  restaurar() { return this._request('/restaurar', { method: 'POST' }); }
}

export function createRepository(tipo = 'local') {
  if (tipo === 'api') return new ApiMotosRepository();
  return new LocalMotosRepository();
}

export const repo = createRepository('local');

export function guardarFormulario(tipo, data) {
  const key = tipo === 'consulta' ? STORAGE_KEYS.consultas : STORAGE_KEYS.turnos;
  let list = [];
  try { list = JSON.parse(storage.getItem(key) || '[]'); } catch { list = []; }
  const registro = { ...data, id: `${tipo}-${Date.now()}`, creadoEn: new Date().toISOString() };
  storage.setItem(key, JSON.stringify([...list, registro]));
  return registro;
}
