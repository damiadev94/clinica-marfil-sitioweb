/**
 * Cuándo aparece cada texto. La unidad es una pantalla de scroll:
 * `LARGO` es el alto total del recorrido y coincide con `--largo` en globals.css.
 */
export const LARGO = 20;

/** Pantallas que ocupa la portada, desde el bloque de mármol hasta el título. */
export const PORTADA = 4.2;

/** Adónde llevan los botones de «Pedir turno». */
export const TURNO = 18.7;

export const DUDA = { entra: 4.62, responde: 5.25, sale: 6.22 };

type Tramo = [entra: number, sale: number];

/** Un tramo por cada paso, en el orden en que están en la página. */
export const PASOS: Record<string, Tramo[]> = {
  tratamientos: [
    [6.98, 8.35],
    [8.35, 9.5],
    [9.5, 10.42],
  ],
  natural: [
    [11.0, 12.42],
    [13.28, 14.0],
  ],
  consulta: [
    [14.52, 15.45],
    [15.45, 16.4],
    [16.4, 17.25],
    [17.25, 18.1],
  ],
  turno: [[18.3, Infinity]],
};
