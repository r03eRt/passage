<h1 align="center">passage</h1>
<p align="center"><strong>Router de navegador para transiciones entre vistas</strong></p>
<p align="center">
  <a href="#cómo-funciona">Flujo de navegación</a> ·
  <a href="#inicio-rápido">Inicio rápido</a> ·
  <a href="#referencia">Referencia</a> ·
  <a href="examples/index.html">Ejemplo</a>
</p>

Passage coordina lo que ocurre cuando cambia la URL. Convierte la ruta en un
array de segmentos y los entrega a una cadena de controladores. Cada
controlador decide cuándo pasar al siguiente con `next()`, por ejemplo, después
de cargar datos o de terminar una animación.

## Cómo funciona

```mermaid
flowchart TD
    init["Inicio · init() o redirect()"] --> replace["Sustituye la entrada actual"]
    click["Enlace interno o go()"] --> push["Añade una entrada al historial"]
    back["Atrás o adelante"] --> read["Lee la URL actual"]
    replace --> route["/galeria/retratos?orden=fecha#fotos<br/>→ [galeria, retratos]"]
    push --> route
    read --> route
    route --> prepare["1 · Preparar la vista"]
    prepare -->|"next()"| show["2 · Mostrar la vista"]
    show -->|"next()"| title["3 · Actualizar el título"]

    classDef trigger fill:#123344,color:#f1fbff,stroke:#39a6b0,stroke-width:2px
    classDef history fill:#e7f6f7,color:#103a40,stroke:#35929b
    classDef routeCard fill:#443368,color:#ffffff,stroke:#ac91e0,stroke-width:2px
    classDef controller fill:#fff0d6,color:#512e11,stroke:#c8873b
    class init,click,back trigger
    class replace,push,read history
    class route routeCard
    class prepare,show,title controller
```

La consulta `?orden=fecha` y el fragmento `#fotos` se conservan en la URL. Los
controladores reciben los segmentos de la ruta, en este caso
`["galeria", "retratos"]`. Pueden leer la consulta y el fragmento con
`window.location.search` y `window.location.hash`.

## Inicio rápido

Instala el módulo con una cuenta que tenga acceso al repositorio privado y GitHub
configurado para SSH.

```sh
npm install git+ssh://git@github.com/r03eRt/passage.git
```

Añade un contenedor `<main></main>` a tu página y ejecuta este código después de
que exista el contenedor. Cambia la ruta con `router.go()` o usa un enlace como
`<a href="/galeria/retratos">Retratos</a>`.

```js
import Passage from "passage";

const main = document.querySelector("main");
const router = new Passage({
  titleBase: "Mi galería",
  titleSeparator: "·",
  controllers: [prepararVista, mostrarVista, actualizarTitulo]
});

async function prepararVista(_segmentos, next) {
  const salida = main.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 150 });
  await salida.finished;
  next();
}

function mostrarVista(segmentos, next) {
  main.textContent = segmentos.filter(Boolean).join(" / ") || "Inicio";
  next();
}

function actualizarTitulo() {
  router.title(main.textContent);
}

router.init();
// router.go("/galeria/retratos?orden=fecha#fotos");
```

Cada controlador decide cuándo avanzar invocando su propia función `next()`,
incluso después de una operación asíncrona. Una llamada repetida solo cuenta
una vez. Una continuación pendiente caduca al empezar otra ruta o al destruir
la instancia.

Si sirves el proyecto directamente por HTTP, puedes usar un `<script type="module">`
e importar `Passage` desde `./src/passage.js` ajustando la ruta al HTML. Para
probarlo desde un clon, ejecuta `python3 -m http.server 8000` en la raíz y abre
[el ejemplo local](http://localhost:8000/examples/index.html).

## Referencia

### Métodos

| Método | Cuándo usarlo |
| --- | --- |
| `init(path?)` | Arranca el router con la URL actual o con la ruta indicada. Sustituye la entrada actual del historial. |
| `go(path)` | Navega a una ruta, añade una entrada al historial y ejecuta los controladores. |
| `redirect(path)` | Navega a una ruta, sustituye la entrada actual y ejecuta los controladores. |
| `replace(path)` | Actualiza únicamente la URL de la entrada actual. |
| `title(text)` | Compone el título del documento con el prefijo, el separador y el texto. |
| `destroy()` | Retira los listeners y cancela las continuaciones pendientes. |

### Opciones

| Opción | Valor inicial | Efecto |
| --- | --- | --- |
| `controllers` | Obligatoria | Función o array de funciones que reciben `(segmentos, next)`. En la raíz reciben `[""]`. |
| `base` | `""` | Ruta base de la aplicación. Con `base: "/app"`, `go("/galeria")` navega a `/app/galeria` y entrega `["galeria"]`. |
| `clicks` | `true` | Captura clics principales en enlaces del mismo origen dentro de la base. Usa `false` para dejar los clics al navegador. |
| `context` | `window` | Valor de `this` en controladores declarados con `function`. |
| `allowNavigation` | `true` | Con `false`, pausa la navegación gestionada por la instancia. Se puede cambiar en `router.allowNavigation`. |
| `titleBase` | `""` | Prefijo del título del documento. |
| `titleSeparator` | `""` | Texto entre el prefijo y el título de la vista. |

Los enlaces externos, las descargas, los enlaces con `target` y los saltos a
anclas de la página conservan el comportamiento del navegador. La navegación
por URL usa el History API. Para que las rutas internas se puedan abrir o
recargar directamente, configura el servidor para entregar la página de entrada
de la aplicación en esas rutas.

## Desarrollo

```sh
npm test
```

Las pruebas se ejecutan con Node.js 22 o posterior.

## Licencia

Copyright © 2026 Roberto Morgado Luengo. Todos los derechos reservados.
Consulta [LICENSE](LICENSE).
