import { i18n } from '../../../i18n/index.js';
import { ROLES } from './auth.js';

const ETIQUETAS_CAMPO = {
  modelo: 'moto.model',
  cilindrada: 'moto.cc',
  precio: 'moto.price',
  stock: 'moto.stock',
  estado: 'moto.status',
  nombre: 'forms.name',
  email: 'forms.email',
  mensaje: 'forms.message',
  telefono: 'forms.phone',
  fecha: 'forms.date',
  'turno-nombre': 'forms.name',
  usuario: 'auth.user',
  clave: 'auth.password',
};

let erroresActuales = [];

export function formatearPrecio(valor) {
  return new Intl.NumberFormat(i18n.locale === 'es' ? 'es-AR' : 'en-US', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);
}

export function etiquetaCampo(field) {
  return i18n.t(ETIQUETAS_CAMPO[field] || field);
}

export function mensajeError(error) {
  if (!error) return i18n.t('errors.generic');
  const key = error.messageKey || 'errors.generic';
  const params = { ...(error.params || {}) };
  if (key === 'validation.estadoInvalid' && !params.values) {
    params.values = 'disponible, reservada, vendida';
  }
  return i18n.t(key, params);
}

export function mostrarErrores(errores, { scope = document } = {}) {
  erroresActuales = Array.isArray(errores) ? errores : [errores];
  const panel = scope.querySelector('#error-panel');
  const lista = scope.querySelector('#error-list');

  scope.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
  scope.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));

  if (!panel || !lista) return;
  if (!erroresActuales.length) {
    panel.hidden = true;
    lista.innerHTML = '';
    return;
  }

  lista.innerHTML = '';
  erroresActuales.forEach((error) => {
    const li = document.createElement('li');
    li.textContent = `${etiquetaCampo(error.field)}: ${mensajeError(error)}`;
    lista.appendChild(li);

    const campo = error.field && error.field !== 'general'
      ? scope.querySelector(`[name="${CSS.escape(error.field)}"], #${CSS.escape(error.field)}`)
      : null;
    if (campo) {
      campo.setAttribute('aria-invalid', 'true');
      const contenedor = campo.closest('.field');
      const ayuda = contenedor?.querySelector('.field-error');
      if (ayuda) ayuda.textContent = mensajeError(error);
    }
  });
  panel.hidden = false;
}

export function limpiarErrores(scope = document) {
  mostrarErrores([], { scope });
}

export function volverATraducirErrores(scope = document) {
  if (erroresActuales.length) mostrarErrores(erroresActuales, { scope });
}

export function mostrarMensaje(id, key, params = {}, duracion = 3500) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = i18n.t(key, params);
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, duracion);
}

export function renderizarCatalogo(motos, { puedeEditar, puedeEliminar }) {
  const grid = document.getElementById('catalogo-grid');
  const vacio = document.getElementById('catalogo-vacio');
  if (!grid) return;
  grid.innerHTML = '';
  vacio.hidden = motos.length > 0;

  motos.forEach((moto) => {
    const card = document.createElement('article');
    card.className = 'moto-card';
    card.dataset.id = moto.id;

    const head = document.createElement('div');
    head.className = 'moto-card-head';
    const titulo = document.createElement('h3');
    titulo.textContent = moto.modelo;
    const badge = document.createElement('span');
    badge.className = `badge badge-${moto.estado}`;
    badge.textContent = i18n.t(`status.${moto.estado}`);
    head.append(titulo, badge);

    const body = document.createElement('div');
    body.className = 'moto-card-body';
    const precio = document.createElement('p');
    precio.className = 'moto-price';
    precio.textContent = formatearPrecio(moto.precio);

    const specs = document.createElement('dl');
    specs.className = 'moto-specs';
    [
      [i18n.t('moto.cc'), `${moto.cilindrada} cc`],
      [i18n.t('moto.stock'), String(moto.stock)],
    ].forEach(([label, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      specs.append(dt, dd);
    });
    body.append(precio, specs);

    const actions = document.createElement('div');
    actions.className = 'moto-card-actions';
    if (puedeEditar) {
      const btnEditar = document.createElement('button');
      btnEditar.type = 'button';
      btnEditar.className = 'btn btn-outline btn-sm';
      btnEditar.dataset.accion = 'editar';
      btnEditar.dataset.id = moto.id;
      btnEditar.textContent = i18n.t('actions.edit');
      actions.appendChild(btnEditar);
    }
    if (puedeEliminar) {
      const btnEliminar = document.createElement('button');
      btnEliminar.type = 'button';
      btnEliminar.className = 'btn btn-danger-outline btn-sm';
      btnEliminar.dataset.accion = 'eliminar';
      btnEliminar.dataset.id = moto.id;
      btnEliminar.textContent = i18n.t('actions.delete');
      actions.appendChild(btnEliminar);
    }

    card.append(head, body, actions);
    grid.appendChild(card);
  });
}

export function actualizarSesion(auth) {
  const roleEl = document.getElementById('session-role');
  const permisosEl = document.getElementById('session-permissions');
  const badge = document.getElementById('gestion-badge');
  const panelGestion = document.getElementById('panel-gestion');
  const adminActions = document.getElementById('admin-actions');
  const btnAuth = document.getElementById('btn-auth');
  const btnLogout = document.getElementById('btn-logout');

  if (roleEl) {
    roleEl.textContent = auth.estaAutenticado
      ? i18n.t('session.active', { nombre: auth.usuario.nombre, role: i18n.t(`roles.${auth.role}`) })
      : i18n.t('session.anonymous');
  }
  if (permisosEl) {
    const key = auth.role === ROLES.admin ? 'session.admin' : auth.role === ROLES.vendedor ? 'session.seller' : 'session.readOnly';
    permisosEl.textContent = i18n.t('session.permissions', { lista: i18n.t(key) });
  }
  if (badge) badge.textContent = i18n.t(`roles.${auth.role}`);
  if (panelGestion) panelGestion.hidden = !auth.puede('catalogo.crear');
  if (adminActions) adminActions.hidden = !auth.puede('catalogo.restaurar');
  if (btnAuth) btnAuth.textContent = auth.estaAutenticado ? i18n.t(`roles.${auth.role}`) : i18n.t('actions.loginTitle');
  if (btnLogout) btnLogout.hidden = !auth.estaAutenticado;
}

export function actualizarSelectModelos(motos) {
  const select = document.getElementById('turno-modelo');
  if (!select) return;
  const valorActual = select.value;
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.dataset.i18n = 'forms.selectModel';
  placeholder.textContent = i18n.t('forms.selectModel');
  select.innerHTML = '';
  select.appendChild(placeholder);
  motos.forEach((moto) => {
    const option = document.createElement('option');
    option.value = moto.modelo;
    option.textContent = moto.modelo;
    select.appendChild(option);
  });
  if (valorActual && [...select.options].some((o) => o.value === valorActual)) select.value = valorActual;
}

export function rellenarFormularioMoto(moto) {
  document.getElementById('moto-id').value = moto.id;
  document.getElementById('moto-modelo').value = moto.modelo;
  document.getElementById('moto-cilindrada').value = moto.cilindrada;
  document.getElementById('moto-precio').value = moto.precio;
  document.getElementById('moto-stock').value = moto.stock;
  document.getElementById('moto-estado').value = moto.estado;
  const titulo = document.getElementById('gestion-titulo');
  if (titulo) titulo.textContent = i18n.t('management.editing', { modelo: moto.modelo });
}

export function limpiarFormularioMoto() {
  document.getElementById('form-moto').reset();
  document.getElementById('moto-id').value = '';
  const titulo = document.getElementById('gestion-titulo');
  if (titulo) titulo.textContent = i18n.t('management.title');
  limpiarErrores(document.getElementById('form-moto'));
}
