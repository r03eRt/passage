# passage

Router de navegador para aplicaciones que preparan o animan una vista en varias
etapas. Cada navegación entrega los segmentos de la ruta a una cadena de
controladores. Un controlador llama a `next()` cuando puede empezar el siguiente.

## Instalación

Con acceso al repositorio privado y GitHub configurado para SSH:

```sh
npm install git+ssh://git@github.com/r03eRt/passage.git
```

El paquete es un módulo ES para navegadores modernos. En una web sin bundler se
puede importar directamente `src/passage.js` desde un script de tipo `module`.

```js
import Passage from 'passage';

const router = new Passage({
  controllers: [
    (segments, next) => {
      console.log('Preparando', segments);
      next();
    },
    (segments) => {
      document.querySelector('main').textContent = segments.filter(Boolean).join(' / ');
    }
  ],
  titleBase: 'Mi web',
  titleSeparator: '·'
});

router.init();
router.go('/galeria/retratos?orden=fecha');
router.title('Retratos');
```

## Navegación

| Método | Efecto |
| --- | --- |
| `init(path?)` | Procesa la URL actual o la ruta indicada y actualiza la entrada actual. |
| `go(path)` | Añade una entrada al historial y ejecuta los controladores. |
| `redirect(path)` | Sustituye la entrada actual y ejecuta los controladores. |
| `replace(path)` | Actualiza la URL de la entrada actual. |
| `title(text)` | Actualiza el título del documento. |
| `destroy()` | Retira los listeners y cancela las continuaciones pendientes. |

`controllers` admite una función o un array de funciones. Los controladores
reciben el array de segmentos y `next`. La raíz se representa como `['']`.
La query y el fragmento permanecen en la URL. Cada llamada a `next` solo surte
efecto una vez y las continuaciones pendientes caducan al empezar otra ruta.

`base` permite alojar la aplicación en un subdirectorio. `context` define
el valor de `this` en los controladores. El router responde a atrás y adelante,
e intercepta enlaces internos en su base. Usa `clicks: false` para dejar todos los
clics al navegador. `allowNavigation: false` pausa la navegación gestionada por
la instancia y se puede cambiar durante una transición.

## Desarrollo

Ejecuta `npm test` con Node.js 22 o posterior. Sirve la carpeta por HTTP para
probar [el ejemplo de navegador](examples/index.html).

## Licencia

Copyright © 2026 Roberto Morgado Luengo. Todos los derechos reservados.
Consulta [LICENSE](LICENSE).
