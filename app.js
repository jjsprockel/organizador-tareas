'use strict';
{
const CLAVE = 'organizador-tareas';
const CATEGORIAS = [
  { id: 1, nombre: 'Urgente e importante', consejo: 'Hazlo primero' },
  { id: 2, nombre: 'Importante, no urgente', consejo: 'Resérvale un momento' },
  { id: 3, nombre: 'Urgente, no importante', consejo: 'Resuélvelo rápido o delégalo' },
  { id: 4, nombre: 'Ni urgente ni importante', consejo: 'Solo si sobra tiempo' },
];
const $ = id => document.getElementById(id);

// --- Fechas: siempre en hora local, como texto AAAA-MM-DD ---
const aTexto = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const aFecha = t => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (t, n) => { const f = aFecha(t); f.setDate(f.getDate() + n); return aTexto(f); };
const hoy = () => aTexto(new Date());
const fechaLarga = t => aFecha(t).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const fechaCorta = t => aFecha(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });

// --- Datos: { id, texto, categoria, dia, hechaEl }. El orden de la lista es el orden en pantalla. ---
const esFecha = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && aTexto(aFecha(t)) === t;
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function validar(datos) {
  if (!datos || !Array.isArray(datos.tareas)) throw new Error('formato');
  const vistos = new Set();
  return datos.tareas.map(t => {
    if (!t || typeof t.texto !== 'string' || ![1, 2, 3, 4].includes(t.categoria) || !esFecha(t.dia)) throw new Error('formato');
    const id = typeof t.id === 'string' && !vistos.has(t.id) ? t.id : nuevoId();
    vistos.add(id);
    return { id, texto: t.texto, categoria: t.categoria, dia: t.dia, hechaEl: esFecha(t.hechaEl) ? t.hechaEl : null };
  });
}

function avisar(texto) { $('aviso').textContent = texto; $('aviso').hidden = !texto; }
function leer() {
  let crudo = null;
  try {
    crudo = localStorage.getItem(CLAVE);
    return crudo ? validar(JSON.parse(crudo)) : [];
  } catch {
    if (crudo) {
      try { localStorage.setItem(CLAVE + '-danado', crudo); } catch {}
      avisar('No se pudieron leer las tareas guardadas. Se conservó una copia de los datos en el navegador.');
    } else avisar('Este navegador no permite guardar datos. Las tareas se perderán al cerrar la página.');
    return [];
  }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify({ version: 1, tareas })); }
  catch { avisar('No se pudo guardar el último cambio. Guarda una copia antes de cerrar la página.'); }
}

let tareas = leer();
let diaActual = hoy();
let vista = diaActual;
let editando = null;
let arrastrando = false;

// --- Cambios, con opción de deshacer ---
let relojMensaje;
function cambiar(accion, mensaje) {
  const antes = structuredClone(tareas);
  accion();
  guardar();
  pintar();
  clearTimeout(relojMensaje);
  $('mensaje').hidden = !mensaje;
  if (!mensaje) return;
  $('mensaje').firstElementChild.textContent = mensaje;
  $('mensaje').lastElementChild.onclick = () => { tareas = antes; guardar(); pintar(); $('mensaje').hidden = true; };
  relojMensaje = setTimeout(() => { $('mensaje').hidden = true; }, 7000);
}
function completar(t) { t.hechaEl = hoy(); }
function reabrir(t) {
  t.hechaEl = null;
  // Al volver a "por hacer" debe quedar visible en el día que se está mirando.
  if (vista > hoy()) t.dia = vista;
  else if (t.dia > hoy()) t.dia = hoy();
}

// --- Pantalla ---
const pendientesDe = d => tareas.filter(t => !t.hechaEl && (d === hoy() ? t.dia <= d : t.dia === d));
const hechasDe = d => tareas.filter(t => t.hechaEl === d);

function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
function tarjeta(t) {
  const li = crear('li', 'tarjeta' + (t.hechaEl ? ' hecha' : ''));
  li.dataset.id = t.id;
  const marca = crear('label');
  const casilla = crear('input');
  casilla.type = 'checkbox';
  casilla.checked = !!t.hechaEl;
  casilla.setAttribute('aria-label', (t.hechaEl ? 'Volver a por hacer: ' : 'Marcar como hecha: ') + t.texto);
  casilla.onchange = () => cambiar(() => t.hechaEl ? reabrir(t) : completar(t), t.hechaEl ? 'La tarea volvió a por hacer' : 'Tarea hecha');
  marca.append(casilla);
  const boton = crear('button');
  boton.type = 'button';
  boton.append(crear('span', 'texto', t.texto));
  if (t.hechaEl) boton.append(crear('small', '', CATEGORIAS[t.categoria - 1].nombre));
  else if (t.dia < hoy()) boton.append(crear('small', '', 'Pendiente desde el ' + fechaCorta(t.dia)));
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
  $('hoy').toggleAttribute('aria-current', vista === h);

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
    if (t.hechaEl) reabrir(t);
    t.categoria = Number(zona);
  }, otra && (zona === 'hechas' ? 'Tarea hecha' : 'Movida a ' + CATEGORIAS[zona - 1].nombre.toLowerCase()));
}

// --- Crear y editar ---
$('opciones').append(...CATEGORIAS.map(c => {
  const l = crear('label', 'q' + c.id);
  const r = crear('input');
  r.type = 'radio'; r.name = 'categoria'; r.value = c.id; r.required = true; r.id = 'categoria-' + c.id;
  l.append(r, crear('span', '', c.nombre));
  return l;
}));
function abrir(t, categoria = 1) {
  editando = t ? t.id : null;
  $('dialogo-titulo').textContent = t ? 'Editar tarea' : 'Nueva tarea';
  $('texto').value = t ? t.texto : '';
  $('categoria-' + (t ? t.categoria : categoria)).checked = true;
  $('dia').value = t ? t.dia : vista < hoy() ? hoy() : vista;
  $('eliminar').hidden = !t;
  $('dialogo').showModal();
  if (!t) $('texto').focus();
}
$('formulario').onsubmit = e => {
  e.preventDefault();
  const texto = $('texto').value.trim();
  if (!texto) { $('texto').value = ''; $('texto').reportValidity(); return; }
  const cambios = { texto, categoria: Number(document.querySelector('[name=categoria]:checked').value), dia: $('dia').value };
  const t = tareas.find(x => x.id === editando);
  $('dialogo').close();
  const visible = cambios.dia === vista || (vista === hoy() && cambios.dia < vista) || t?.hechaEl;
  cambiar(() => {
    if (t) Object.assign(t, cambios);
    else tareas.push({ id: nuevoId(), ...cambios, hechaEl: null });
  }, visible ? '' : 'Guardada para el ' + fechaCorta(cambios.dia < hoy() ? hoy() : cambios.dia));
};
$('eliminar').onclick = () => {
  $('dialogo').close();
  cambiar(() => { tareas = tareas.filter(t => t.id !== editando); }, 'Tarea eliminada');
};
$('cancelar').onclick = () => $('dialogo').close();
$('nueva').onclick = () => abrir(null);

// --- Días ---
const irA = d => { vista = d; pintar(); };
$('anterior').onclick = () => irA(sumarDias(vista, -1));
$('siguiente').onclick = () => irA(sumarDias(vista, 1));
$('hoy').onclick = () => irA(hoy());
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
  tareas = leer();
  $('mensaje').hidden = true;
  if (!arrastrando) pintar();
});

// --- Copias ---
$('exportar').onclick = () => {
  const a = crear('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, tareas }, null, 2)], { type: 'application/json' }));
  a.download = `tareas-${hoy()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('importar').onclick = () => $('archivo').click();
$('archivo').onchange = async e => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  try {
    const nuevas = validar(JSON.parse(await archivo.text()));
    cambiar(() => { tareas = nuevas; }, 'La copia reemplazó las tareas de este navegador');
    avisar('');
  } catch { avisar('Ese archivo no es una copia válida. Tus tareas no cambiaron.'); }
  e.target.value = '';
};

pintar();
}
