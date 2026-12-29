'use strict';
{
const CLAVE = 'organizador-tareas';
const CATEGORIAS = [
  { id: 1, nombre: 'Urgente e importante', consejo: 'Hazlo primero' },
  { id: 2, nombre: 'Importante, no urgente', consejo: 'Resérvale un momento' },
  { id: 3, nombre: 'Urgente, no importante', consejo: 'Resuélvelo rápido o delégalo' },
  { id: 4, nombre: 'Ni urgente ni importante', consejo: 'Solo si sobra tiempo' },
];
// Pagos que trae el tablero la primera vez que se abre en un navegador.
// Después mandan los cambios de cada quien: editar esta lista no toca lo ya guardado.
const PAGOS_BASE = [
  { nombre: 'Itaú Tarjeta Crédito Master Card', dia: 1 },
  { nombre: 'Colsanitas Prepagada', dia: 5 },
  { nombre: 'Pago Liceo Boston', dia: 10 },
  { nombre: 'Administración Samanes', dia: 10 },
  { nombre: 'Pago agua Samanes', nota: 'Código ingeaguas', dia: 10 },
  { nombre: 'Pago Colegio Abraham Lincoln', dia: 13 },
  { nombre: 'Administración Mirador Club', dia: 15 },
  { nombre: 'Itaú Tarjeta Crédito Visa', dia: 15 },
  { nombre: 'Agua de Tocaima', dia: 15 },
  { nombre: 'Pago Mi Planilla', dia: 20 },
];
const $ = id => document.getElementById(id);

// --- Fechas: siempre en hora local, como texto AAAA-MM-DD ---
const aTexto = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const aFecha = t => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (t, n) => { const f = aFecha(t); f.setDate(f.getDate() + n); return aTexto(f); };
const hoy = () => aTexto(new Date());
const fechaLarga = t => aFecha(t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const fechaCorta = t => aFecha(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });

// --- Pagos mensuales: { id, nombre, nota, dia, proximo }. "proximo" es la fecha del primer pago sin marcar. ---
// --- Tareas: { id, texto, categoria, dia, fin, diaria, hechaEl, hechos }. Las diarias usan "hechos" (días en que se hicieron) y las demás "hechaEl". El orden de la lista es el orden en pantalla. ---
const esFecha = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && aTexto(aFecha(t)) === t;
const conDia = (anio, mes, dia) => aTexto(new Date(anio, mes, Math.min(dia, new Date(anio, mes + 1, 0).getDate())));
const pagoDelMes = (t, dia, masMeses = 0) => { const f = aFecha(t); return conDia(f.getFullYear(), f.getMonth() + masMeses, dia); };
const proximoPago = dia => { const este = pagoDelMes(hoy(), dia); return este >= hoy() ? este : pagoDelMes(hoy(), dia, 1); };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function validarLista(lista, convertir) {
  if (!Array.isArray(lista)) throw new Error('formato');
  const vistos = new Set();
  return lista.map(x => {
    const limpio = x && convertir(x);
    if (!limpio) throw new Error('formato');
    const id = typeof x.id === 'string' && !vistos.has(x.id) ? x.id : nuevoId();
    vistos.add(id);
    return { id, ...limpio };
  });
}
const validarTarea = t => typeof t.texto === 'string' && [1, 2, 3, 4].includes(t.categoria) && esFecha(t.dia)
  && { texto: t.texto, categoria: t.categoria, dia: t.dia,
    fin: esFecha(t.fin) ? t.fin : null, diaria: t.diaria === true,
    hechaEl: t.diaria !== true && esFecha(t.hechaEl) ? t.hechaEl : null,
    hechos: t.diaria === true && Array.isArray(t.hechos) ? t.hechos.filter(esFecha) : [] };
const validarPago = p => typeof p.nombre === 'string' && Number.isInteger(p.dia) && p.dia >= 1 && p.dia <= 31
  && { nombre: p.nombre, nota: typeof p.nota === 'string' ? p.nota : '', dia: p.dia, proximo: esFecha(p.proximo) ? p.proximo : proximoPago(p.dia) };
// Devuelve solo las partes que trae el archivo: uno que solo tenga pagos no toca las tareas.
function validar(datos) {
  if (!datos || !(datos.tareas || datos.pagos)) throw new Error('formato');
  const partes = {};
  if (datos.tareas) partes.tareas = validarLista(datos.tareas, validarTarea);
  if (datos.pagos) partes.pagos = validarLista(datos.pagos, validarPago);
  return partes;
}

function avisar(texto) { $('aviso').textContent = texto; $('aviso').hidden = !texto; if (texto) $('aviso').scrollIntoView({ block: 'nearest' }); }
// "base" en lo guardado indica que los pagos de base ya se agregaron, para que no reaparezcan al eliminarlos.
function conBase(datos, yaAgregados) {
  const { tareas = [], pagos = [] } = datos;
  const cargados = pagos.some(p => PAGOS_BASE.some(b => b.nombre === p.nombre));
  return { tareas, pagos: yaAgregados || cargados ? pagos : [...pagos, ...validarLista(PAGOS_BASE, validarPago)] };
}
function leer() {
  let crudo = null;
  try {
    crudo = localStorage.getItem(CLAVE);
    const datos = crudo ? JSON.parse(crudo) : null;
    return conBase(datos ? validar(datos) : {}, datos?.base);
  } catch {
    if (crudo) {
      try { localStorage.setItem(CLAVE + '-danado', crudo); } catch {}
      avisar('No se pudieron leer los datos guardados. Se conservó una copia de los datos en el navegador.');
    } else avisar('Este navegador no permite guardar datos. Lo que escribas se perderá al cerrar la página.');
    return conBase({});
  }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify({ version: 1, base: true, tareas, pagos })); }
  catch { avisar('No se pudo guardar el último cambio. Guarda una copia antes de cerrar la página.'); }
}

let { tareas, pagos } = leer();
let diaActual = hoy();
let vista = diaActual;
let editando = null;
let pagoEditado = null;
let arrastrando = false;

// --- Cambios, con opción de deshacer ---
let relojMensaje;
function cambiar(accion, mensaje) {
  const antes = structuredClone({ tareas, pagos });
  accion();
  guardar();
  pintar();
  clearTimeout(relojMensaje);
  $('mensaje').hidden = !mensaje;
  if (!mensaje) return;
  $('mensaje').firstElementChild.textContent = mensaje;
  $('mensaje').lastElementChild.onclick = () => { ({ tareas, pagos } = antes); guardar(); pintar(); $('mensaje').hidden = true; };
  relojMensaje = setTimeout(() => { $('mensaje').hidden = true; }, 7000);
}
const hechaEn = (t, d) => t.diaria ? t.hechos.includes(d) : t.hechaEl === d;
function pendienteEn(t, d) {
  if (t.diaria) return t.dia <= d && (!t.fin || d <= t.fin) && !t.hechos.includes(d);
  return !t.hechaEl && (d === hoy() ? t.dia <= d : t.dia === d);
}
function completar(t) {
  if (!t.diaria) t.hechaEl = hoy();
  else if (!t.hechos.includes(hoy())) t.hechos.push(hoy());
}
function reabrir(t) {
  if (t.diaria) { t.hechos = t.hechos.filter(d => d !== vista); return; }
  t.hechaEl = null;
  // Al volver a "por hacer" debe quedar visible en el día que se está mirando.
  if (vista > hoy()) t.dia = vista;
  else if (t.dia > hoy()) t.dia = hoy();
}

// --- Pantalla ---
const pendientesDe = d => tareas.filter(t => pendienteEn(t, d));
const pagosDe = d => pagos.filter(p => d >= p.proximo && pagoDelMes(d, p.dia) === d);
const hechasDe = d => tareas.filter(t => hechaEn(t, d));

function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
function tarjeta(t) {
  const hecha = hechaEn(t, vista);
  const li = crear('li', 'tarjeta' + (hecha ? ' hecha' : ''));
  li.dataset.id = t.id;
  const marca = crear('label');
  const casilla = crear('input');
  casilla.type = 'checkbox';
  casilla.checked = !!hecha;
  casilla.setAttribute('aria-label', (hecha ? 'Volver a por hacer: ' : 'Marcar como hecha: ') + t.texto);
  casilla.onchange = () => cambiar(() => hecha ? reabrir(t) : completar(t), !hecha ? (vista > hoy() ? 'Contada como hecha hoy' : 'Tarea hecha') : t.diaria && vista < hoy() ? 'Ya no cuenta como hecha ese día' : 'La tarea volvió a por hacer');
  marca.append(casilla);
  const boton = crear('button');
  boton.type = 'button';
  boton.append(crear('span', 'texto', t.texto));
  if (hecha) boton.append(crear('small', '', CATEGORIAS[t.categoria - 1].nombre));
  else if (!t.diaria && t.dia < hoy()) boton.append(crear('small', '', 'Pendiente desde el ' + fechaCorta(t.dia)));
  if (t.diaria) boton.append(crear('small', '', 'Todos los días' + (t.fin ? ' hasta el ' + fechaCorta(t.fin) : '')));
  else if (t.fin && !hecha) boton.append(crear('small', t.fin <= hoy() ? 'alerta' : '',
    t.fin < hoy() ? 'Venció el ' + fechaCorta(t.fin) : t.fin === hoy() ? 'Termina hoy' : 'Termina el ' + fechaCorta(t.fin)));
  boton.onclick = () => abrir(t);
  li.append(marca, boton);
  return li;
}
function panel({ clase, zona, nombre, consejo, lista, vacio }) {
  const s = crear('section', clase);
  const cabeza = crear('div');
  const textos = crear('div');
  const h = crear('h2', '', nombre);
  h.id = 'zona-' + zona;
  s.setAttribute('aria-labelledby', h.id);
  textos.append(h, crear('p', '', consejo));
  cabeza.append(textos);
  if (zona !== 'hechas') {
    const mas = crear('button', 'agregar', '+');
    mas.setAttribute('aria-label', 'Agregar en ' + nombre);
    mas.onclick = () => abrir(null, zona);
    cabeza.append(mas);
  }
  const ul = crear('ul');
  ul.dataset.zona = zona;
  ul.dataset.vacio = vacio;
  ul.append(...lista.map(tarjeta));
  s.append(cabeza, ul);
  return s;
}

let zonas = [];
function pintar() {
  const h = hoy();
  const pendientes = pendientesDe(vista);
  const hechas = hechasDe(vista);
  const pasado = vista < h;
  const nombre = { [sumarDias(h, -1)]: 'Ayer, ', [h]: 'Hoy, ', [sumarDias(h, 1)]: 'Mañana, ' }[vista] || '';
  $('titulo').textContent = nombre + fechaLarga(vista);
  const cuantasHechas = `${hechas.length} ${hechas.length === 1 ? 'hecha' : 'hechas'}`;
  $('resumen').textContent = pasado ? `${cuantasHechas}. Lo que quedó pendiente está en hoy.`
    : vista === h ? `${pendientes.length} por hacer, ${cuantasHechas}` : `${pendientes.length} por hacer`;
  const delDia = pasado ? [] : pagosDe(vista);
  if (delDia.length) $('resumen').textContent += `. ${delDia.length === 1 ? 'Pago' : 'Pagos'} de este día: ${delDia.map(p => p.nombre).join(', ')}`;
  $('hoy').toggleAttribute('aria-current', vista === h);
  $('ir').value = vista;
  pintarSemana();

  pintarPagos();
  zonas.forEach(z => z.destroy());
  const paneles = pasado ? [] : CATEGORIAS.map(c => panel({
    clase: 'q' + c.id, zona: c.id, nombre: c.nombre, consejo: c.consejo,
    lista: pendientes.filter(t => t.categoria === c.id), vacio: 'Sin tareas. Agrega una o arrástrala aquí.',
  }));
  paneles.push(panel({
    clase: 'hechas', zona: 'hechas', nombre: 'Hechas', lista: hechas,
    consejo: vista > h ? 'Lo que sueltes aquí cuenta como hecho hoy' : pasado ? 'Lo que terminaste este día' : 'Lo que terminaste hoy',
    vacio: pasado ? 'No hay tareas hechas este día.' : 'Arrastra aquí lo que termines.',
  }));
  $('tablero').classList.toggle('pasado', pasado);
  $('tablero').replaceChildren(...paneles);
  zonas = [...$('tablero').querySelectorAll('ul')].map(ul => new Sortable(ul, {
    group: 'tareas', animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150,
    forceFallback: true, fallbackOnBody: true, fallbackTolerance: 5,
    delay: 200, delayOnTouchOnly: true, touchStartThreshold: 5,
    filter: 'label', preventOnFilter: false, emptyInsertThreshold: 30,
    scrollSensitivity: 90, scrollSpeed: 14,
    ghostClass: 'hueco', fallbackClass: 'arrastrada',
    onStart: () => { arrastrando = true; },
    onEnd: soltar,
  }));
}
function pintarSemana() {
  const h = hoy();
  const lunes = sumarDias(vista, -((aFecha(vista).getDay() + 6) % 7));
  $('semana').replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const d = sumarDias(lunes, i);
    const pendientes = d < h ? [] : pendientesDe(d);
    const hechas = hechasDe(d).length;
    const cuantosPagos = d < h ? 0 : pagosDe(d).length;
    const b = crear('button', d === h ? 'es-hoy' : '');
    b.type = 'button';
    b.dataset.dia = d;
    if (d === vista) b.setAttribute('aria-current', 'date');
    b.setAttribute('aria-label', [(d === h ? 'Hoy, ' : '') + fechaLarga(d), d >= h && `${pendientes.length} por hacer`,
      hechas && `${hechas} ${hechas === 1 ? 'hecha' : 'hechas'}`, cuantosPagos && `${cuantosPagos} ${cuantosPagos === 1 ? 'pago' : 'pagos'}`].filter(Boolean).join(', '));
    // Un punto por cada categoría con tareas, $ si hay pagos y ✓ si ese día pasado tuvo tareas hechas.
    const marcas = crear('i');
    marcas.append(...CATEGORIAS.filter(c => pendientes.some(t => t.categoria === c.id)).map(c => crear('u', 'q' + c.id)));
    if (cuantosPagos) marcas.append('$');
    if (d < h && hechas) marcas.append('✓');
    b.append(crear('span', '', d === h ? 'hoy' : aFecha(d).toLocaleDateString('es', { weekday: 'short' })), crear('b', '', String(aFecha(d).getDate())), marcas);
    b.onclick = () => irConFoco(d);
    return b;
  }));
}
function pintarPagos() {
  const h = hoy();
  const lista = [...pagos].sort((a, b) => a.proximo.localeCompare(b.proximo) || a.nombre.localeCompare(b.nombre, 'es'));
  $('pagos-vacio').hidden = lista.length > 0;
  $('lista-pagos').hidden = !lista.length;
  $('lista-pagos').replaceChildren(...lista.map(p => {
    const dias = Math.round((aFecha(p.proximo) - aFecha(h)) / 864e5);
    const n = Math.abs(dias);
    const li = crear('li', dias < 0 ? 'vencido' : dias === 0 ? 'vence-hoy' : '');
    const fecha = crear('time');
    fecha.dateTime = p.proximo;
    fecha.append(crear('b', '', String(aFecha(p.proximo).getDate())), aFecha(p.proximo).toLocaleDateString('es', { month: 'short' }));
    const datos = crear('button', 'datos');
    datos.type = 'button';
    datos.append(crear('span', '', p.nombre));
    if (p.nota) datos.append(crear('small', '', p.nota));
    datos.append(crear('small', 'estado', dias < 0 ? `Venció hace ${n} ${n === 1 ? 'día' : 'días'}` : dias === 0 ? 'Vence hoy' : dias === 1 ? 'Vence mañana' : `En ${n} días`));
    datos.onclick = () => abrirPago(p);
    const listo = crear('button', '', 'Ya pagué');
    listo.type = 'button';
    listo.setAttribute('aria-label', 'Marcar como pagado: ' + p.nombre);
    listo.onclick = () => {
      const siguiente = pagoDelMes(p.proximo, p.dia, 1);
      cambiar(() => { p.proximo = siguiente; }, 'Pagado. El próximo es el ' + fechaCorta(siguiente));
    };
    li.append(fecha, datos, listo);
    return li;
  }));
}
function soltar(e) {
  arrastrando = false;
  if (e.from === e.to && e.oldIndex === e.newIndex) return pintar();
  const t = tareas.find(x => x.id === e.item.dataset.id);
  if (!t) return pintar();
  const zona = e.to.dataset.zona;
  const siguiente = e.item.nextElementSibling?.dataset.id;
  const otra = e.from !== e.to;
  cambiar(() => {
    tareas = tareas.filter(x => x !== t);
    const i = tareas.findIndex(x => x.id === siguiente);
    tareas.splice(i < 0 ? tareas.length : i, 0, t);
    if (!otra) return;
    if (zona === 'hechas') return completar(t);
    if (e.from.dataset.zona === 'hechas') reabrir(t);
    t.categoria = Number(zona);
  }, otra && (zona === 'hechas' ? (vista > hoy() ? 'Contada como hecha hoy' : 'Tarea hecha') : 'Movida a ' + CATEGORIAS[zona - 1].nombre.toLowerCase()));
}

// --- Crear y editar ---
$('opciones').append(...CATEGORIAS.map(c => {
  const l = crear('label', 'q' + c.id);
  const r = crear('input');
  r.type = 'radio'; r.name = 'categoria'; r.value = c.id; r.required = true; r.id = 'categoria-' + c.id;
  l.append(r, crear('span', '', c.nombre));
  return l;
}));
function ajustarFechas() {
  $('fin').min = $('dia').value;
  $('ayuda-fechas').textContent = $('diaria').checked
    ? 'Volverá a aparecer por hacer cada día, hasta la fecha de finalización si pones una.'
    : 'Se queda en el tablero hasta que la termines.';
}
$('dia').onchange = $('diaria').onchange = ajustarFechas;
function abrir(t, categoria = 1) {
  editando = t ? t.id : null;
  $('dialogo-titulo').textContent = t ? 'Editar tarea' : 'Nueva tarea';
  $('texto').value = t ? t.texto : '';
  $('categoria-' + (t ? t.categoria : categoria)).checked = true;
  $('dia').value = t ? t.dia : vista < hoy() ? hoy() : vista;
  $('fin').value = t?.fin || '';
  $('diaria').checked = !!t?.diaria;
  ajustarFechas();
  $('eliminar').hidden = !t;
  $('dialogo').showModal();
  if (!t) $('texto').focus();
}
$('formulario').onsubmit = e => {
  e.preventDefault();
  const texto = $('texto').value.trim();
  if (!texto) { $('texto').value = ''; $('texto').reportValidity(); return; }
  const cambios = { texto, categoria: Number(document.querySelector('[name=categoria]:checked').value), dia: $('dia').value, fin: $('fin').value || null, diaria: $('diaria').checked };
  const t = tareas.find(x => x.id === editando);
  $('dialogo').close();
  const tarea = t ? { ...t, ...cambios } : { id: nuevoId(), hechaEl: null, hechos: [], ...cambios };
  if (t && t.diaria !== tarea.diaria) {
    // Al cambiar de tipo, lo ya hecho sigue contando.
    const hecha = t.diaria ? (hechaEn(t, vista) ? vista : null) : t.hechaEl;
    tarea.hechaEl = tarea.diaria ? null : hecha;
    tarea.hechos = tarea.diaria && hecha ? [hecha] : [];
  }
  const visible = hechaEn(tarea, vista) || (vista >= hoy() && pendienteEn(tarea, vista));
  const mensaje = visible ? '' : tarea.diaria && tarea.fin && tarea.fin < hoy() ? 'Guardada. Terminó el ' + fechaCorta(tarea.fin)
    : 'Guardada para el ' + fechaCorta(tarea.dia < hoy() ? hoy() : tarea.dia);
  cambiar(() => { if (t) Object.assign(t, tarea); else tareas.push(tarea); }, mensaje);
};
$('eliminar').onclick = () => {
  $('dialogo').close();
  cambiar(() => { tareas = tareas.filter(t => t.id !== editando); }, 'Tarea eliminada');
};
$('cancelar').onclick = () => $('dialogo').close();
$('nueva').onclick = () => abrir(null);

// --- Crear y editar pagos ---
function abrirPago(p) {
  pagoEditado = p ? p.id : null;
  $('dialogo-pago-titulo').textContent = p ? 'Editar pago' : 'Nuevo pago';
  $('pago-nombre').value = p ? p.nombre : '';
  $('pago-nota').value = p ? p.nota : '';
  $('pago-dia').value = p ? p.dia : '';
  $('eliminar-pago').hidden = !p;
  $('dialogo-pago').showModal();
}
$('formulario-pago').onsubmit = e => {
  e.preventDefault();
  const nombre = $('pago-nombre').value.trim();
  if (!nombre) { $('pago-nombre').value = ''; $('pago-nombre').reportValidity(); return; }
  const cambios = { nombre, nota: $('pago-nota').value.trim(), dia: Number($('pago-dia').value) };
  const p = pagos.find(x => x.id === pagoEditado);
  $('dialogo-pago').close();
  cambiar(() => {
    if (!p) return pagos.push({ id: nuevoId(), ...cambios, proximo: proximoPago(cambios.dia) });
    if (p.dia !== cambios.dia) p.proximo = pagoDelMes(p.proximo, cambios.dia);
    Object.assign(p, cambios);
  });
};
$('eliminar-pago').onclick = () => {
  $('dialogo-pago').close();
  cambiar(() => { pagos = pagos.filter(p => p.id !== pagoEditado); }, 'Pago eliminado');
};
$('cancelar-pago').onclick = () => $('dialogo-pago').close();
$('nuevo-pago').onclick = () => abrirPago(null);

// --- Días ---
const irA = d => { vista = d; pintar(); };
$('anterior').onclick = () => irA(sumarDias(vista, -7));
$('siguiente').onclick = () => irA(sumarDias(vista, 7));
$('hoy').onclick = () => irA(hoy());
// La semana se vuelve a dibujar, así que el foco se pasa al día elegido.
const irConFoco = d => { irA(d); $('semana').querySelector('[aria-current]').focus(); };
$('semana').onkeydown = e => {
  const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!paso) return;
  e.preventDefault();
  irConFoco(sumarDias(vista, paso));
};
$('ir').onclick = e => { try { e.target.showPicker(); } catch {} };
$('ir').onchange = e => { if (e.target.value && e.target.checkValidity()) irA(e.target.value); };
function revisarDia() {
  if (arrastrando || hoy() === diaActual) return;
  if (vista === diaActual) vista = hoy();
  diaActual = hoy();
  pintar();
}
setInterval(revisarDia, 30000);
document.addEventListener('visibilitychange', revisarDia);
addEventListener('storage', e => {
  if (e.key !== CLAVE && e.key !== null) return;
  ({ tareas, pagos } = leer());
  $('mensaje').hidden = true;
  if (!arrastrando) pintar();
});

// --- Copias ---
$('exportar').onclick = () => {
  const a = crear('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, tareas, pagos }, null, 2)], { type: 'application/json' }));
  a.download = `tablero-${hoy()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('importar').onclick = () => $('archivo').click();
$('archivo').onchange = async e => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  try {
    const partes = validar(JSON.parse(await archivo.text()));
    const queCambio = partes.tareas && partes.pagos ? 'las tareas y los pagos' : partes.pagos ? 'los pagos' : 'las tareas';
    cambiar(() => { tareas = partes.tareas || tareas; pagos = partes.pagos || pagos; }, `El archivo reemplazó ${queCambio} de este navegador`);
    avisar('');
  } catch { avisar('Ese archivo no es una copia válida. Tus datos no cambiaron.'); }
  e.target.value = '';
};

guardar();
pintar();
}
