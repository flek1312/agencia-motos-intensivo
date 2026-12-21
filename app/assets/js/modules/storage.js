/**
 * Capa de persistencia mínima, sin dependencias.
 * Expone un contrato sync (getItem/setItem/removeItem) para que el repositorio
 * pueda cambiar de localStorage a otra implementación sin tocar la UI.
 */
export const memoryFallback = new Map();

export const storage = {
  getItem(key) {
    try {
      if (typeof localStorage !== 'undefined') return localStorage.getItem(key);
    } catch (error) {
      console.warn('[storage] localStorage no disponible, usando memoria', error);
    }
    return memoryFallback.has(key) ? memoryFallback.get(key) : null;
  },
  setItem(key, value) {
    const raw = String(value);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, raw);
        return;
      }
    } catch (error) {
      console.warn('[storage] localStorage lleno o bloqueado, usando memoria', error);
    }
    memoryFallback.set(key, raw);
  },
  removeItem(key) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    } catch (error) {
      console.warn('[storage] no se pudo borrar de localStorage', error);
    }
    memoryFallback.delete(key);
  },
};
