/**
 * Cuándo pasa cada cosa. Los momentos de la escena van de `INICIO` a `FIN`; el pulido
 * empieza antes del cero para no correr todo lo demás.
 */
export const INICIO = -0.6;
export const FIN = 23.1;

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
/** El título está desde el inicio, junto a la piedra. Se va cuando ella se quiebra y pasa al centro. */
export const PROMESA = {
  textos: [-Infinity, 1.32] as Tramo,
  centra: [0.95, 1.7] as Tramo,
};

// ---------- 2 a 8. cada escena entra de una forma distinta

/** El diente viaja a la foto, la foto se abre a pantalla completa y después deja lugar a la frase. */
export const SONRISA = {
  viaja: [1.85, 2.6] as Tramo,
  abre: [2.58, 3.2] as Tramo,
  /** Desde acá la foto tapa la pantalla y el 3D no se dibuja. */
  tapa: 2.66,
  aparta: [3.15, 3.8] as Tramo,
  textos: [3.35, 4.85] as Tramo,
};

/** Primera duda. El fondo sube, el diente baja desde arriba y la cámara lo atraviesa. */
export const DUDA = {
  sube: [4.35, 5.1] as Tramo,
  baja: [4.78, 5.5] as Tramo,
  /** El diente gira y se va llenando de luz. */
  aclara: [4.9, 6.0] as Tramo,
  pregunta: [4.6, 6.15] as Tramo,
  atraviesa: [5.9, 6.7] as Tramo,
};

/** Del otro lado del diente está la respuesta, corta y sobre blanco. */
export const RESPUESTA = {
  blanco: [6.42, 6.6] as Tramo,
  textos: [6.38, 7.6] as Tramo,
};

/** Suben, y después pasan de costado. Cuanto más se toca el diente, más violeta es el fondo. */
export const TRATAMIENTOS = {
  sube: [7.1, 7.85] as Tramo,
  pasa: [
    [8.75, 9.45],
    [10.35, 11.05],
  ] as Tramo[],
  textos: [
    [7.35, 9.2],
    [8.95, 10.8],
    [10.55, 12.2],
  ] as Tramo[],
  resina: [9.2, 10.1] as Tramo,
  porcelana: [10.8, 11.7] as Tramo,
};

/**
 * Segunda duda. El fondo baja desde arriba; la respuesta se abre en un círculo desde el
 * centro, la fila pasa de lado y al final la cámara se aleja para verla entera.
 */
export const NATURAL = {
  baja: [11.85, 12.55] as Tramo,
  pregunta: [11.92, 13.35] as Tramo,
  abre: [12.95, 13.6] as Tramo,
  pasa: [13.35, 14.6] as Tramo,
  aleja: [14.3, 15.0] as Tramo,
  textos: [13.2, 15.55] as Tramo,
};

/** Tercera duda. El fondo llega de costado y las hojas suben una sobre otra. */
export const CONSULTA = {
  entra: [15.1, 15.8] as Tramo,
  pregunta: [15.26, 16.75] as Tramo,
  hojas: [
    [16.3, 17.0],
    [17.4, 18.1],
  ] as Tramo[],
};

/** La hoja que te llevás: sube a pantalla completa y se completa renglón por renglón. */
export const ESCRITO = {
  sube: [18.55, 19.3] as Tramo,
  textos: [18.66, 21.15] as Tramo,
  /** Cuándo se escribe el primer renglón y cuánto espera cada uno al anterior. */
  renglones: 19.2,
  escalon: 0.3,
};

/** Vuelve el color del principio, y el diente baja y se apoya. */
export const TURNO = {
  sube: [20.7, 21.4] as Tramo,
  baja: [21.05, 21.75] as Tramo,
  textos: [21.05, Infinity] as Tramo,
  /** Adónde llevan los botones de «Pedir turno». */
  llegada: 22.05,
};

/** Cuándo la barra de arriba queda sobre un fondo oscuro. */
export const OSCUROS: Tramo[] = [
  [4.98, 6.42],
  [10.8, 13.4],
  [15.55, 19.05],
];
