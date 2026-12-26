/**
 * Cuándo aparece cada texto. La unidad es una pantalla de scroll:
 * `LARGO` es el alto total del recorrido y coincide con `--largo` en globals.css.
 */
export const LARGO = 20;

/** Cuándo está el título de la portada, junto al video. */
export const PORTADA = { entra: 2.95, sale: 4.0 };

/** Cuándo corre el video. Afuera de ese tramo se ve quieto su primer cuadro, con el diente en su lugar. */
export const VIDEO = { arranca: 2.85, para: 4.0 };

/** Adónde llevan los botones de «Pedir turno». */
export const TURNO = 18.7;

export const DUDA = { entra: 5.6, responde: 6.05, sale: 6.75 };

type Tramo = [entra: number, sale: number];

/** Un tramo por cada paso, en el orden en que están en la página. */
export const PASOS: Record<string, Tramo[]> = {
  tratamientos: [
    [7.45, 8.5],
    [8.5, 9.5],
    [9.5, 10.42],
  ],
  natural: [
    [11.0, 13.5],
  ],
  consulta: [
    [14.52, 15.45],
    [15.45, 16.4],
    [16.4, 17.25],
    [17.25, 18.1],
  ],
  turno: [[18.3, Infinity]],
};
