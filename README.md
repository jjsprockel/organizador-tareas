# Organizador de tareas

Tablero diario que reparte las tareas en tarjetas según su urgencia e importancia.

- Arrastra una tarjeta entre las cuatro categorías, o a **Hechas** y de vuelta. En el celular, mantenla presionada un momento antes de moverla.
- Toca una tarjeta para cambiar su texto, categoría o día, o para eliminarla.
- Usa las flechas para planear los días siguientes o ver lo que terminaste antes.
- Lo que no termines pasa solo al día siguiente, con la fecha desde la que está pendiente.

## Dónde quedan las tareas

Se guardan solo en el navegador donde las escribes: no llegan a GitHub ni se comparten entre dispositivos. Si borras los datos del navegador, se pierden. Con **Guardar una copia** y **Abrir una copia** puedes respaldarlas o llevarlas a otro equipo; abrir una copia reemplaza las tareas que haya.

## Publicar en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch**, elige la rama y la carpeta `/ (root)`, y guarda.

## Desarrollo

HTML, CSS y JavaScript sin compilación. Abre `index.html` o sirve la carpeta con `python3 -m http.server`. Incluye [SortableJS](https://github.com/SortableJS/Sortable) 1.15.6 (MIT) y la fuente Figtree (OFL) en `vendor/`.
