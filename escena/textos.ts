import { alScroll } from "./guion";
import { mezclar, paso, tramo } from "./utiles";

/** En pantallas de scroll: cuánto tarda un texto en aparecer y en irse, y cuánto espera cada renglón al anterior. */
const ENTRA = 0.32;
const SALE = 0.28;
const ESCALON = 0.07;

/** En píxeles: lo que recorre al entrar, al irse y mientras se lee. */
const ANCHA = { entra: 48, sale: 14, deriva: 32 };
/** Termina en su lugar exacto, así nunca pisa lo que tiene arriba. En vertical se mueve menos. */
const VERTICAL = { entra: 40, sale: 10, deriva: 12 };

export type Texto = {
  renglones: HTMLElement[];
  /** Momentos de la escena. */
  tramo: [entra: number, sale: number];
  /** En vertical no se desvanece: se va con la hoja que lo lleva. */
  conHoja?: boolean;
};

/** Los textos no tienen reloj propio: el scroll los trae, los mueve mientras se leen y se los lleva. */
export function crearTextos(textos: Texto[]) {
  const lista = textos.map(({ renglones, tramo: [entra, sale], conHoja }) => ({
    renglones,
    conHoja,
    desde: alScroll(entra),
    hasta: sale === Infinity ? Infinity : alScroll(sale),
  }));

  return {
    mover(scroll: number, esVertical: boolean) {
      const recorre = esVertical ? VERTICAL : ANCHA;
      for (const { renglones, conHoja, desde, hasta } of lista) {
        const seVa = conHoja && esVertical ? 0 : paso(scroll, hasta - SALE, hasta);
        renglones.forEach((renglon, i) => {
          const inicio = desde + i * ESCALON;
          const llega = paso(scroll, inicio, inicio + ENTRA);
          const opacidad = llega * (1 - seVa);
          renglon.style.opacity = opacidad.toFixed(3);
          if (!opacidad) return;
          // Cada renglón deriva a su propia velocidad, así el bloque nunca queda duro.
          const vida = hasta === Infinity ? 0.5 : tramo(scroll, inicio, hasta);
          const deriva = mezclar(recorre.deriva, 0, vida) * (1 - i * 0.25);
          const y = (1 - llega) * recorre.entra - seVa * recorre.sale + (hasta === Infinity ? 0 : deriva);
          renglon.style.transform = `translateY(${y.toFixed(2)}px)`;
        });
      }
    },
    soltar() {
      for (const { renglones } of lista) for (const renglon of renglones) renglon.removeAttribute("style");
    },
  };
}
