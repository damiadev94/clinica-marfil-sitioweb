# Marfil

Sitio de demostración de una clínica ficticia de odontología estética en Buenos Aires. Es un relato en una página: un bloque de mármol se abre con el scroll, aparece un diente natural, el diente calza en la sonrisa de una persona y cada escena responde cuánto se toca en cada tratamiento.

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
- **La foto y el diente 3D se alinean por medidas fijas** (`FOTO`, en `escena/escena.ts`). Si se cambia la foto, hay que medir de nuevo.
- **El formulario no envía ni guarda nada.** Muestra una confirmación de ejemplo.
- **No hay datos estructurados de clínica** para buscadores, porque la clínica no existe.

## Publicar

En Vercel no hace falta configurar nada. Con un dominio propio, definir `SITIO_URL` (por ejemplo, `https://ejemplo.com`) para los enlaces de Google y de las vistas previas en redes.

Foto: [Jake Nackos, en Unsplash](https://unsplash.com/photos/woman-in-white-crew-neck-shirt-smiling-IF9TK5Uy-KI).
