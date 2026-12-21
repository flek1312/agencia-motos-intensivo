import { i18n } from '../../i18n/index.js';
import { repo, guardarFormulario, validateMoto, validateConsulta, validateTurno, AggregateValidationError } from './modules/catalog.js';
import { AuthService } from './modules/auth.js';
import {
  mostrarErrores, limpiarErrores, volverATraducirErrores, mostrarMensaje,
  renderizarCatalogo, actualizarSesion, actualizarSelectModelos,
  rellenarFormularioMoto, limpiarFormularioMoto,
} from './modules/ui.js';

const auth = new AuthService();
const estado = { motos: [], busqueda: '', estadoFiltro: 'todos' };

const $ = (selector) => document.querySelector(selector);

function normalizarErrores(error) {
  if (error instanceof AggregateValidationError || Array.isArray(error?.errors)) return error.errors;
  if (error?.messageKey) return [error];
  return [{ field: 'general', messageKey: error?.messageKey || 'errors.generic' }];
}

function reaccionarError(error, scope) {
  console.error('[app] error controlado', error);
  mostrarErrores(normalizarErrores(error), { scope });
}

async function cargarCatalogo() {
  try {
    estado.motos = await repo.listar();
    return true;
  } catch (error) {
    reaccionarError(error, document);
    return false;
  }
}

function motosFiltradas() {
  const q = estado.busqueda.trim().toLocaleLowerCase();
  return estado.motos.filter((moto) => {
    const coincideTexto = !q || moto.modelo.toLocaleLowerCase().includes(q);
    const coincideEstado = estado.estadoFiltro === 'todos' || moto.estado === estado.estadoFiltro;
    return coincideTexto && coincideEstado;
  });
}

function pintar() {
  renderizarCatalogo(motosFiltradas(), {
    puedeEditar: auth.puede('catalogo.editar'),
    puedeEliminar: auth.puede('catalogo.eliminar'),
  });
  actualizarSesion(auth);
  actualizarSelectModelos(estado.motos);
}

async function refrescar() {
  const ok = await cargarCatalogo();
  if (ok) pintar();
}

function configurarI18n() {
  i18n.aplicarAlDOM(document);
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => i18n.setIdioma(btn.dataset.lang));
  });
  i18n.onChange(() => {
    i18n.aplicarAlDOM(document);
    pintar();
    volverATraducirErrores(document);
    const tituloGestion = $('#gestion-titulo');
    const idEdicion = $('#moto-id')?.value;
    const moto = estado.motos.find((m) => m.id === idEdicion);
    if (tituloGestion) {
      tituloGestion.textContent = moto
        ? i18n.t('management.editing', { modelo: moto.modelo })
        : i18n.t('management.title');
    }
  });
}

function configurarFiltros() {
  $('#filtro-busqueda').addEventListener('input', (event) => {
    estado.busqueda = event.target.value;
    pintar();
  });
  $('#filtro-estado').addEventListener('change', (event) => {
    estado.estadoFiltro = event.target.value;
    pintar();
  });
  $('#btn-recargar').addEventListener('click', refrescar);
}

function configurarAuth() {
  const dialog = $('#auth-dialog');
  const form = $('#form-auth');
  const abrir = () => {
    limpiarErrores(form);
    dialog.showModal();
    $('#auth-usuario').focus();
  };
  const cerrar = () => dialog.close();

  $('#btn-auth').addEventListener('click', abrir);
  $('#btn-cerrar-auth').addEventListener('click', cerrar);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) cerrar(); });

  $('#btn-logout').addEventListener('click', () => {
    auth.logout();
    limpiarFormularioMoto();
    cerrar();
    refrescar();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(form);
    const resultado = auth.login(datos.get('usuario'), datos.get('clave'));
    if (!resultado.ok) {
      reaccionarError({ errors: resultado.errores }, form);
      return;
    }
    limpiarErrores(form);
    form.reset();
    cerrar();
    refrescar();
  });
}

function configurarCatalogo() {
  const form = $('#form-moto');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!auth.puede('catalogo.crear')) {
      reaccionarError({ messageKey: 'errors.unauthorized' }, form);
      return;
    }
    const datos = Object.fromEntries(new FormData(form));
    const errores = validateMoto(datos);
    if (errores.length) {
      mostrarErrores(errores, { scope: form });
      return;
    }
    const id = String(datos.id || '');
    const payload = {
      modelo: datos.modelo, cilindrada: Number(datos.cilindrada),
      precio: Number(datos.precio), stock: Number(datos.stock), estado: datos.estado,
    };
    try {
      if (id) await repo.actualizar(id, payload);
      else await repo.crear(payload);
      limpiarErrores(form);
      limpiarFormularioMoto();
      mostrarMensaje('consulta-ok', id ? 'management.updated' : 'management.created');
      await refrescar();
    } catch (error) {
      reaccionarError(error, form);
    }
  });

  $('#btn-limpiar').addEventListener('click', limpiarFormularioMoto);

  $('#btn-restaurar').addEventListener('click', async () => {
    if (!auth.puede('catalogo.restaurar')) return;
    try {
      await repo.restaurar();
      limpiarFormularioMoto();
      limpiarErrores(document);
      mostrarMensaje('consulta-ok', 'management.restored');
      await refrescar();
    } catch (error) {
      reaccionarError(error, document);
    }
  });

  $('#catalogo-grid').addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-accion]');
    if (!btn) return;
    const { accion, id } = btn.dataset;
    const moto = estado.motos.find((m) => m.id === id);
    if (!moto) return;

    if (accion === 'editar') {
      if (!auth.puede('catalogo.editar')) return;
      rellenarFormularioMoto(moto);
      $('#panel-gestion').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (accion === 'eliminar') {
      if (!auth.puede('catalogo.eliminar')) return;
      if (!window.confirm(i18n.t('moto.deleteConfirm', { modelo: moto.modelo }))) return;
      try {
        await repo.eliminar(id);
        if ($('#moto-id').value === id) limpiarFormularioMoto();
        mostrarMensaje('consulta-ok', 'management.deleted');
        await refrescar();
      } catch (error) {
        reaccionarError(error, document);
      }
    }
  });

  $('#btn-cerrar-errores').addEventListener('click', () => limpiarErrores(document));
}

function configurarFormularios() {
  const consulta = $('#form-consulta');
  const turno = $('#form-turno');

  consulta.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(consulta);
    const errores = validateConsulta(Object.fromEntries(datos));
    if (errores.length) {
      mostrarErrores(errores, { scope: consulta });
      $('#consulta-ok').hidden = true;
      return;
    }
    guardarFormulario('consulta', Object.fromEntries(datos));
    limpiarErrores(consulta);
    consulta.reset();
    mostrarMensaje('consulta-ok', 'forms.contactSuccess');
  });

  turno.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(turno);
    const errores = validateTurno(Object.fromEntries(datos));
    if (errores.length) {
      mostrarErrores(errores, { scope: turno });
      $('#turno-ok').hidden = true;
      return;
    }
    guardarFormulario('turno', Object.fromEntries(datos));
    limpiarErrores(turno);
    turno.reset();
    mostrarMensaje('turno-ok', 'forms.appointmentSuccess');
  });
}

async function iniciar() {
  configurarI18n();
  configurarFiltros();
  configurarAuth();
  configurarCatalogo();
  configurarFormularios();
  await refrescar();
}

iniciar();
