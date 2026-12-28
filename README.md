# Marfil

Sitio de demostración de una clínica ficticia de odontología estética en Buenos Aires. Es un relato en una página: un bloque de mármol se pule y se abre con el scroll, aparece un diente natural, el diente calza en una sonrisa, corre un video de la clínica y cada escena responde cuánto se toca en cada tratamiento.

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
| Cuándo aparece cada escena | `escena/guion.ts` |
| Pieza en 3D: movimiento, materiales, luces | `escena/` |
| Marcado de las seis escenas | `componentes/Historia.tsx` |

## Dos versiones de la misma página

El HTML llega en su **versión fija**, que se lee completa sin JavaScript. Antes de pintar, `app/modo.ts` la pasa a la **animada** si el navegador tiene WebGL 2 y la persona no pidió menos movimiento ni ahorro de datos. Si el 3D falla, vuelve a la fija. También se puede elegir a mano con el botón del pie, o con el teclado al principio de la página.

## Decisiones que conviene conocer

- **El 3D es three.js directo.** Hay una sola escena atada al scroll que cambia cada cuadro; React solo la monta y la desmonta.
- **Las formas van comprimidas** en `escena/recursos/geometria.bin`. El original está en `recursos/geometria.json`; si cambia, correr `npm run geometria`.
- **La piedra es maciza, no una cáscara.** `escena/recursos/campo.bin` guarda, para cada punto, cuándo se parte; el material busca ahí la cara de la rotura. La textura se hornea en Blender.
- **El scroll lo suaviza [Lenis](https://lenis.dev)**, con la rueda y el teclado; con el dedo queda el del teléfono. Avanza en el mismo cuadro que la escena, así que la página, el 3D y los textos van juntos. Cuánto suaviza está en `SUAVIDAD`, en `escena/ritmo.ts`.
- **Todo está atado al scroll.** La escena lo sigue casi pegada (`FIRMEZA`, en `escena/ritmo.ts`): si se le suma otro suavizado fuerte, se siente fuera de tiempo. `RECORRIDO`, en `escena/guion.ts`, reparte cuánto scroll se lleva cada parte: si se intensifica el ease (`CONTRASTE`, en `escena/utiles.ts`), hay que darle más scroll a los movimientos o la rueda los hace a tirones.
- **Los textos también van con el scroll** (`escena/textos.ts`): aparecen, derivan mientras se leen y se van.
- **La piedra pesa.** En la portada la escena sigue al scroll con peso y tiembla mientras se le saca material (`TEMBLOR` y `SACUDON`, en `escena/escena.ts`), y las pasadas del pulido y los quiebres están en `escena/guion.ts`. La forma ya pulida se calcula de antemano con `herramientas/alisar.mjs` y viaja en `geometria.bin`.
- **El video y el diente 3D se alinean por medidas fijas** (`FOTO`, en `escena/escena.ts`). El diente entra sobre `sonrisa.webp`, que es el primer cuadro del video; si cambia uno, hay que rehacer el otro y medir de nuevo.
- **El video va mudo y en bucle, y solo corre mientras se ve la portada.** Los archivos se arman con `herramientas/compilado.sh` a partir de los originales de Pexels.
- **El formulario no envía ni guarda nada.** Muestra una confirmación de ejemplo.
- **No hay datos estructurados de clínica** para buscadores, porque la clínica no existe.

## Publicar

En Vercel no hace falta configurar nada. Con un dominio propio, definir `SITIO_URL` (por ejemplo, `https://ejemplo.com`) para los enlaces de Google y de las vistas previas en redes.

Videos, con la [licencia de Pexels](https://www.pexels.com/license/): [la sonrisa](https://www.pexels.com/video/extreme-close-up-of-a-smiling-woman-3761533/), de Sound On; [la atención](https://www.pexels.com/video/woman-getting-dental-cleaning-4490544/), [la explicación](https://www.pexels.com/video/dentist-explaining-the-dentures-4488805/) y [el detalle](https://www.pexels.com/video/cleaning-patients-teeth-4490552/), de Cedric Fauntleroy; [la elección del color](https://www.pexels.com/video/cosmetic-dentistry-5889028/), de Gustavo Fring; [el cierre](https://www.pexels.com/video/woman-with-pink-lipstick-3762907/), de Shiny Diamond.
