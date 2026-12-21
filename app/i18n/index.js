import { es } from './es.js';
import { en } from './en.js';
import { storage, } from '../assets/js/modules/storage.js';
import { STORAGE_KEYS } from '../assets/js/modules/catalog.js';

export const DICCIONARIOS = Object.freeze({ es, en });
export const IDIOMA_POR_DEFECTO = 'es';

function getPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

export class I18n {
  constructor(idiomaInicial = IDIOMA_POR_DEFECTO, storageAdapter = storage) {
    this.storage = storageAdapter;
    this.listeners = new Set();
    const guardado = this.storage.getItem(STORAGE_KEYS.idioma);
    this.idioma = DICCIONARIOS[guardado] ? guardado : idiomaInicial;
  }

  get locale() { return this.idioma; }

  /** t('catalog.title') o t('session.active', { nombre: 'Fran' }) */
  t(key, params = {}) {
    const valor = getPath(DICCIONARIOS[this.idioma], key)
      ?? getPath(DICCIONARIOS[IDIOMA_POR_DEFECTO], key)
      ?? key;
    if (typeof valor !== 'string') return valor;
    return valor.replace(/\{\{(\w+)\}\}/g, (match, name) => (
      Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
    ));
  }

  setIdioma(idioma) {
    if (!DICCIONARIOS[idioma] || idioma === this.idioma) return;
    this.idioma = idioma;
    this.storage.setItem(STORAGE_KEYS.idioma, idioma);
    this._notificar();
  }

  toggle() { this.setIdioma(this.idioma === 'es' ? 'en' : 'es'); }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  _notificar() { this.listeners.forEach((cb) => cb(this.idioma)); }

  /** Traduce los elementos marcados con data-i18n / data-i18n-placeholder / data-i18n-aria. */
  aplicarAlDOM(root = document) {
    document.documentElement.lang = this.idioma;
    document.title = this.t('appTitle');

    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      const valor = this.t(key);
      if (typeof valor === 'string' && /<br\s*\/?>/i.test(valor)) {
        el.innerHTML = valor;
      } else {
        el.textContent = valor;
      }
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = this.t(el.dataset.i18nPlaceholder);
    });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', this.t(el.dataset.i18nAria));
    });

    root.querySelectorAll('[data-lang]').forEach((btn) => {
      const activo = btn.dataset.lang === this.idioma;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
    });
  }
}

export const i18n = new I18n();
