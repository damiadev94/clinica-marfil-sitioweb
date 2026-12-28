# Marfil

Sitio de demostración de una clínica ficticia de odontología estética en Buenos Aires. Es un relato en una página: un bloque de mármol se pule y se abre con el scroll, aparece un diente natural, el diente calza en una sonrisa y ocho escenas, cada una con su color y su forma de entrar, responden tres dudas: si me van a limar, si se va a notar y cuánto me va a salir.

Next.js, TypeScript y three.js. No usa base de datos ni variables obligatorias.

## Usarlo

Necesita Node 22 o más nuevo.

```bash
npm install
npm run dev       # http://localhost:3000
npm run lint
npm run tipos
npm run build && npm run prueba
```

La primera vez que se corren las pruebas: `npx playwright install chromium`.

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Textos | `contenido/textos.ts` |
| Letra caligráfica | `letras/index.ts`: se cambia en una línea |
| Estilos | `app/globals.css` |
| Cuándo entra y sale cada escena y cada texto | `escena/guion.ts` |
| Desde dónde llega cada texto y hacia dónde se va | `listaDeTextos`, en `escena/escena.ts` |
| Pieza en 3D: movimiento, materiales, luces | `escena/` |
| Marcado de las ocho escenas | `componentes/Historia.tsx` |

## Dos versiones de la misma página

El HTML llega en su **versión fija**, que se lee completa sin JavaScript. Antes de pintar, `app/modo.ts` la pasa a la **animada** si el navegador tiene WebGL 2 y la persona no pidió menos movimiento ni ahorro de datos. Si el 3D falla, vuelve a la fija. También se puede elegir a mano con el botón del pie, o con el teclado al principio de la página.

## Decisiones que conviene conocer

- **El 3D es three.js directo.** Hay una sola escena atada al scroll que cambia cada cuadro; React solo la monta y la desmonta.
- **Las formas van comprimidas** en `escena/recursos/geometria.bin`. El original está en `recursos/geometria.json`; si cambia, correr `npm run geometria`.
- **La piedra es maciza, no una cáscara.** `escena/recursos/campo.bin` guarda, para cada punto, cuándo se parte; el material busca ahí la cara de la rotura. La textura se hornea en Blender.
- **El scroll lo suaviza [Lenis](https://lenis.dev)**, con la rueda y el teclado; con el dedo queda el del teléfono. Avanza en el mismo cuadro que la escena, así que la página, el 3D y los textos van juntos. Cuánto suaviza está en `SUAVIDAD`, en `escena/ritmo.ts`.
- **Todo está atado al scroll.** La escena lo sigue casi pegada (`FIRMEZA`, en `escena/ritmo.ts`): si se le suma otro suavizado fuerte, se siente fuera de tiempo. `RECORRIDO`, en `escena/guion.ts`, reparte cuánto scroll se lleva cada parte: si se intensifica el ease (`CONTRASTE`, en `escena/utiles.ts`), hay que darle más scroll a los movimientos o la rueda los hace a tirones.
- **Los textos también van con el scroll** (`escena/textos.ts`): aparecen con un fade, derivan mientras se leen y se van con otro. Los títulos se mueven palabra por palabra (`componentes/Palabras.tsx`).
- **El diente pasa entre los fondos y los textos.** El lienzo del 3D es transparente después de la piedra y cambia de capa según la escena; el orden está al principio de la versión animada, en `app/globals.css`. Cuando dos tratamientos comparten la pantalla, el diente se dibuja dos veces, cada uno recortado a su fondo.
- **Cada sección tiene un color pleno, distinto del anterior** (variables al principio de `app/globals.css`; el coral está también en `escena/estudio.ts`). Las tres dudas del paciente van en oscuro, nunca en negro, y sus respuestas en claro. En los tratamientos, cuanto más se lima, más violeta es la pantalla.
- **Los datos de «Te lo llevás por escrito» son un ejemplo** (`escrito`, en `contenido/textos.ts`): visitas y precio los tiene que validar un odontólogo.
- **La piedra pesa.** En la portada la escena sigue al scroll con peso y tiembla mientras se le saca material (`TEMBLOR` y `SACUDON`, en `escena/escena.ts`), y las pasadas del pulido y los quiebres están en `escena/guion.ts`. La forma ya pulida se calcula de antemano con `herramientas/alisar.mjs` y viaja en `geometria.bin`.
- **El video y el diente 3D se alinean por medidas fijas** (`FOTO`, en `escena/escena.ts`). El diente entra sobre `sonrisa.webp`, que es el primer cuadro del video; si cambia uno, hay que rehacer el otro y medir de nuevo.
- **Los videos van mudos y en bucle, y cada uno corre solo mientras se ve.** Los archivos se arman con `herramientas/compilado.sh` a partir de los originales de Pexels.
- **El formulario no envía ni guarda nada.** Muestra una confirmación de ejemplo.
- **No hay datos estructurados de clínica** para buscadores, porque la clínica no existe.

## Publicar

En Vercel no hace falta configurar nada. Con un dominio propio, definir `SITIO_URL` (por ejemplo, `https://ejemplo.com`) para los enlaces de Google y de las vistas previas en redes.

Videos, con la [licencia de Pexels](https://www.pexels.com/license/): [la sonrisa](https://www.pexels.com/video/extreme-close-up-of-a-smiling-woman-3761533/), de Sound On; [la atención](https://www.pexels.com/video/woman-getting-dental-cleaning-4490544/), de Cedric Fauntleroy; [la elección del color](https://www.pexels.com/video/cosmetic-dentistry-5889028/), de Gustavo Fring.
