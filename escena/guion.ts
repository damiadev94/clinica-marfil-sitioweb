/**
 * Cuándo pasa cada cosa. Los momentos de la escena van de `INICIO` a `FIN`; el pulido
 * empieza antes del cero para no correr todo lo demás.
 */
export const INICIO = -0.6;
export const FIN = 26;

export type Tramo = [entra: number, sale: number];

/**
 * Cuántas pantallas de scroll se lleva cada parte: [hasta qué momento, pantallas].
 * La piedra se estira donde se mueve mucho. Después de la sonrisa, un momento es una pantalla.
 */
const LIBRE = 3.15;
const RECORRIDO: [hasta: number, pantallas: number][] = [
  [0.72, 1.35], // el pulido
  [1.4, 1], // la piedra se quiebra
  [1.82, 0.5],
  [2.34, 1.25], // el diente viaja a la sonrisa
  [2.54, 0.1],
  [LIBRE, 1.1],
  [FIN, FIN - LIBRE],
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

// ---------- 1. la piedra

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

// ---------- 2 a 8. cada escena entra de una forma distinta

/** El diente viaja a la foto, la foto se abre a pantalla completa y después deja lugar al título. */
export const SONRISA = {
  viaja: [1.85, 2.6] as Tramo,
  abre: [2.58, 3.2] as Tramo,
  /** Desde acá la foto tapa la pantalla y el 3D no se dibuja. */
  tapa: 2.66,
  aparta: [3.35, 4.1] as Tramo,
  titulo: [3.7, 5.55] as Tramo,
};

/** El fondo oscuro sube, el diente baja desde arriba y la cámara lo atraviesa. */
export const DUDA = {
  sube: [4.85, 5.75] as Tramo,
  baja: [5.3, 6.25] as Tramo,
  /** El diente gira y se va llenando de luz. */
  aclara: [5.6, 7.2] as Tramo,
  pregunta: [5.6, 7.35] as Tramo,
  atraviesa: [7.1, 8.05] as Tramo,
};

/** Se sale al blanco, y las dos respuestas llegan de lados opuestos. */
export const RESPUESTA = {
  blanco: [7.8, 8.02] as Tramo,
  textos: [7.85, 9.95] as Tramo,
};

/** Suben, y después pasan de costado. Cuanto más se toca el diente, más violeta es el fondo. */
export const TRATAMIENTOS = {
  sube: [9.45, 10.35] as Tramo,
  pasa: [
    [11.35, 12.15],
    [13.15, 13.95],
  ] as Tramo[],
  textos: [
    [9.95, 11.85],
    [11.75, 13.65],
    [13.55, 15.5],
  ] as Tramo[],
  resina: [11.85, 12.85] as Tramo,
  porcelana: [13.65, 14.75] as Tramo,
};

/** Baja desde arriba; la fila pasa de lado y al final la cámara se aleja para verla entera. */
export const NATURAL = {
  baja: [14.95, 15.85] as Tramo,
  pasa: [15.75, 17.3] as Tramo,
  aleja: [16.95, 17.85] as Tramo,
  textos: [15.6, 18.55] as Tramo,
};

/** Oscuro otra vez: las hojas suben una sobre otra. */
export const CONSULTA = {
  sube: [18.05, 18.95] as Tramo,
  /** Cuándo sube cada hoja; la primera viene con el fondo. */
  hojas: [
    [18.05, 18.95],
    [19.4, 20.2],
    [20.65, 21.45],
    [21.9, 22.7],
  ] as Tramo[],
};

/** Vuelve el blanco, y el diente baja y se apoya. */
export const TURNO = {
  sube: [23.3, 24.2] as Tramo,
  baja: [23.95, 24.75] as Tramo,
  textos: [24.1, Infinity] as Tramo,
  /** Adónde llevan los botones de «Pedir turno». */
  llegada: 25,
};

/** Cuándo la barra de arriba queda sobre un fondo oscuro. */
export const OSCUROS: Tramo[] = [
  [5.68, 7.6],
  [13.6, 15.25],
  [18.9, 24.1],
];
