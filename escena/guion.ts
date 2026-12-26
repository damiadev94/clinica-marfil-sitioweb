/**
 * Cuándo aparece cada texto. La unidad es una pantalla de scroll. El recorrido va de
 * `INICIO` a `FIN`; el pulido empieza antes del cero para no correr todo lo demás.
 * Si cambia el total, cambia también el alto de `.animada .historia` en globals.css.
 */
export const INICIO = -0.6;
export const FIN = 20;
export const LARGO = FIN - INICIO;

/** El pulido, en tres pasadas. Cada una pide menos scroll que la anterior: la piedra se va soltando. */
export const PASADAS: Tramo[] = [
  [-0.55, -0.08],
  [-0.1, 0.22],
  [0.2, 0.44],
];
/** El brillo que cruza la piedra ya lisa. Termina antes de la apertura: esa es la pausa. */
export const REMATE: Tramo = [0.42, 0.7];
export const APERTURA: Tramo = [0.74, 1.8];
/**
 * La piedra no se abre pareja: aguanta y se quiebra. Cada quiebre dice en qué parte de la
 * apertura salta y cuánto mármol queda sacado después.
 */
export const QUIEBRES: [cuando: number, sacado: number][] = [
  [0.04, 0.16],
  [0.28, 0.4],
  [0.54, 0.68],
  [0.8, 1],
];
/** La frase entra con la piedra ya abriéndose. */
export const FRASE: Tramo = [1.0, 1.95];

/**
 * Los movimientos grandes: el scroll los dispara y se completan solos (escena/ritmo.ts).
 * Van del momento en que todo está quieto al siguiente. El ritmo son pantallas por segundo.
 */
export const VIAJES: [desde: number, hasta: number, ritmo: number][] = [
  [0.72, 1.82, 0.5], // la piedra se quiebra y aparece el diente
  [1.85, 3.2, 0.6], // el diente viaja a la sonrisa y se abre el video
  [3.75, 5.65, 0.8], // el video se cierra sobre el diente y nos acercamos al esmalte
  [6.75, 8.15, 0.65], // se aleja: blanqueamiento
  [8.4, 9.1, 0.35], // resina
  [9.45, 10.3, 0.35], // porcelana
  [10.35, 11.75, 0.7], // se arma la fila
  [13.4, 15.3, 0.8], // se guarda la fila y el diente da la vuelta: Miramos
  [15.4, 16.15, 0.35], // Probamos
  [16.35, 16.95, 0.35], // Decidís
  [17.95, 18.6, 0.4], // turno
];

/** Cuándo está el título de la portada, junto al video. */
export const PORTADA = { entra: 2.95, sale: 4.0 };

/** Cuándo corre el video. Afuera de ese tramo se ve quieto su primer cuadro, con el diente en su lugar. */
export const VIDEO = { arranca: 2.85, para: 4.0 };

/** Adónde llevan los botones de «Pedir turno». */
export const TURNO = 18.7;

export const DUDA = { entra: 5.6, responde: 6.05, sale: 6.75 };

export type Tramo = [entra: number, sale: number];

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
