export const limitar = (x: number) => Math.max(0, Math.min(1, x));

/** Avance de 0 a 1 de `valor` entre `desde` y `hasta`. */
export const tramo = (valor: number, desde: number, hasta: number) =>
  limitar((valor - desde) / (hasta - desde));

export const suave = (t: number) => t * t * (3 - 2 * t);

/** Igual que `tramo`, pero arranca y frena despacio. */
export const paso = (valor: number, desde: number, hasta: number) =>
  suave(tramo(valor, desde, hasta));

/** Cuánto se marca el arranque y el freno en `moverse`: 1 es parejo; más alto, más contraste. */
const CONTRASTE = 3.2;

/**
 * Para lo que se traslada o gira: arranca muy despacio, toma velocidad y se asienta.
 * `paso` queda para lo que solo aparece o cambia de color.
 */
export const moverse = (valor: number, desde: number, hasta: number) => {
  const ida = tramo(valor, desde, hasta) ** CONTRASTE;
  return ida / (ida + (1 - tramo(valor, desde, hasta)) ** CONTRASTE);
};

export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
