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
  [1.82, 0.5],
  [2.34, 1.25], // el diente viaja a la sonrisa
  [2.54, 0.1],
  [3.15, 1.1],
  [3.8, 0.9], // el video
  [4.03, 0.35],
  [4.14, 0.06],
  [4.36, 0.7], // la foto se cierra sobre el diente
  [4.5, 0.1],
  [5.6, 1.5], // hacia el esmalte
  [6.8, 1.5], // la duda
  [7.7, 1.4],
  [8.4, 0.6], // blanqueamiento
  [9, 1], // resina
  [9.45, 0.35],
  [10.2, 1.25], // porcelana
  [10.35, 0.1],
  [11.5, 1.6], // se arma la fila
  [13.45, 1],
  [13.9, 0.3],
  [15.15, 1.7], // Miramos
  [15.4, 0.2],
  [16, 1.2], // Probamos
  [16.4, 0.3],
  [16.9, 1], // Decidís
  [17.95, 1.1], // quién atiende
  [18.5, 0.8], // turno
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
 * Una deriva leve y pareja de la mirada, para que las pausas no queden muertas:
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
