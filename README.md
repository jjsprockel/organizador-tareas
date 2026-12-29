# Organizador de tareas

Tablero diario que reparte las tareas en tarjetas según su urgencia e importancia.

- Arrastra una tarjeta entre las cuatro categorías, o a **Hechas** y de vuelta. En el celular, mantenla presionada un momento antes de moverla.
- Toca una tarjeta para cambiar su texto, categoría o día, o para eliminarla.
- La semana aparece arriba: toca un día para verlo, usa ‹ y › para cambiar de semana, o elige cualquier fecha en el calendario. Los puntos de color indican en qué categorías hay tareas, **$** que vence un pago y **✓** que ese día terminaste algo.
- Lo que no termines pasa solo al día siguiente, con la fecha desde la que está pendiente.
- Cada tarea puede tener una fecha de finalización: la tarjeta la muestra y avisa cuando llega o se vence.
- Con **Repetir todos los días**, la tarea vuelve a aparecer por hacer cada día aunque la hayas hecho el anterior, hasta su fecha de finalización si tiene una.
- **Fechas de pago**, debajo del tablero, muestra tus pagos mensuales del más próximo al más lejano. Al marcar uno como pagado pasa al mes siguiente; si no lo marcas, queda como vencido. La lista inicial está en `PAGOS_BASE`, en `app.js`; lo que edites o elimines en el tablero se guarda solo en tu navegador.

## Dónde quedan los datos

Las tareas y los pagos se guardan solo en el navegador donde las escribes: no llegan a GitHub ni se comparten entre dispositivos. Si borras los datos del navegador, se pierden. Con **Guardar una copia** y **Abrir una copia** puedes respaldarlas o llevarlas a otro equipo; abrir una copia reemplaza lo que haya.

Este repositorio es público: no subas a él tus copias. También puedes cargar solo los pagos, sin tocar las tareas, con un archivo así:

```json
{ "pagos": [{ "nombre": "Arriendo", "nota": "Opcional", "dia": 5 }] }
```

## Publicar en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch**, elige la rama y la carpeta `/ (root)`, y guarda.

## Desarrollo

HTML, CSS y JavaScript sin compilación. Abre `index.html` o sirve la carpeta con `python3 -m http.server`. Incluye [SortableJS](https://github.com/SortableJS/Sortable) 1.15.6 (MIT) y la fuente Figtree (OFL) en `vendor/`.
