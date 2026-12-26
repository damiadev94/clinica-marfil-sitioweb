/**
 * Cuándo pasa cada cosa. Los momentos de la escena van de `INICIO` a `FIN`; el pulido
 * empieza antes del cero para no correr todo lo demás.
 */
export const INICIO = -0.6;
export const FIN = 20;

/**
 * Cuántas pantallas de scroll se lleva cada parte: [hasta qué momento, pantallas].
 * Lo que mueve mucho se estira y lo que está casi quieto se acorta, para que cada giro de
 * la rueda cambie algo parecido.
 */
const RECORRIDO: [hasta: number, pantallas: number][] = [
  [0.72, 1.35], // el pulido
  [1.4, 1], // la piedra se quiebra
  [1.82, 0.4],
  [2.6, 0.9], // el diente viaja a la sonrisa
  [3.15, 0.8],
  [3.8, 0.55], // el video
  [4.5, 0.8],
  [5.4, 1.1], // hacia el esmalte
  [6.8, 0.9], // la duda
  [7.7, 1.1],
  [8.4, 0.4], // blanqueamiento
  [9, 0.8], // resina
  [9.45, 0.3],
  [10.2, 0.95], // porcelana
  [10.35, 0.1],
  [11.5, 1.3], // se arma la fila
  [13.45, 0.8],
  [13.9, 0.3],
  [15.15, 1.4], // Miramos
  [15.4, 0.15],
  [16, 1], // Probamos
  [16.4, 0.25],
  [16.9, 0.8], // Decidís
  [17.95, 0.75], // quién atiende
  [18.5, 0.6], // turno
  [20, 1.3], // la última pantalla es la página que sigue de largo
];

/** Alto total del recorrido, en pantallas. */
export const LARGO = RECORRIDO.reduce((suma, [, pantallas]) => suma + pantallas, 0);

const recorrer = (valor: number, deScroll: boolean) => {
  let momento = INICIO;
  let scroll = 0;
  for (const [hasta, pantallas] of RECORRIDO) {
    const parte = deScroll ? (valor - scroll) / pantallas : (valor - momento) / (hasta - momento);
    if (parte <= 1) return deScroll ? momento + parte * (hasta - momento) : scroll + parte * pantallas;
    momento = hasta;
    scroll += pantallas;
  }
  return deScroll ? FIN : LARGO;
};
/** De pantallas de scroll a momento de la escena, y al revés. */
export const alLugar = (scroll: number) => recorrer(Math.max(0, scroll), true);
export const alScroll = (momento: number) => recorrer(Math.max(INICIO, momento), false);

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
 * Una deriva leve y pareja de la mirada, para que tampoco las pausas queden muertas:
 * [momento, hacia qué lado]. Cambia de sentido en medio de un movimiento, donde no se nota.
 */
export const DERIVA: [momento: number, lado: number][] = [
  [4.6, 0],
  [5.2, 1],
  [7.1, -1],
  [8.65, 1],
  [10.9, -1],
  [14.4, 1],
  [16.65, -1],
  [18.2, 1],
  [20, -1],
];

/**
 * Los movimientos que no pueden quedar por la mitad: si el scroll para ahí, se terminan
 * solos (escena/ritmo.ts).
 */
export const MOVIMIENTOS: Tramo[] = [
  [0.72, 1.82], // la piedra se quiebra y aparece el diente
  [1.85, 3.15], // el diente viaja a la sonrisa y se abre el video
  [3.75, 5.6], // el video se cierra sobre el diente y nos acercamos al esmalte
  [6.8, 8.1], // se aleja: blanqueamiento
  [8.4, 9.0], // resina
  [9.45, 10.2], // porcelana
  [10.35, 11.65], // se arma la fila
  [13.4, 15.3], // se guarda la fila y el diente da la vuelta: Miramos
  [15.4, 16.15], // Probamos
  [16.4, 16.9], // Decidís
  [18.0, 18.5], // turno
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
