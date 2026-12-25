export const limitar = (x: number) => Math.max(0, Math.min(1, x));

/** Avance de 0 a 1 de `valor` entre `desde` y `hasta`. */
export const tramo = (valor: number, desde: number, hasta: number) =>
  limitar((valor - desde) / (hasta - desde));

export const suave = (t: number) => t * t * (3 - 2 * t);

/** Igual que `tramo`, pero arranca y frena despacio. */
export const paso = (valor: number, desde: number, hasta: number) =>
  suave(tramo(valor, desde, hasta));

export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
