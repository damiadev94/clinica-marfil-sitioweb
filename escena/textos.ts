import { alScroll, type Tramo } from "./guion";
import { mezclar, paso, tramo } from "./utiles";

/** En pantallas de scroll: cuánto tarda cada pieza en aparecer y en irse. */
const ENTRA = 0.36;
const SALE = 0.3;
/** Cuánto deriva un texto mientras se lee, en partes de lo que recorrió al entrar. */
const DERIVA = 0.12;
/** Tope de esa deriva hacia los costados, en partes del ancho: el texto no se sale de su margen. */
const DERIVA_LADO = 0.01;

/** Hacia dónde se corre un texto: `x` en partes del ancho de la pantalla, `y` en píxeles. */
export type Rumbo = { x?: number; y?: number };

export type Texto = {
  /** Lo que se anima de a una pieza: palabras, renglones o bloques. */
  piezas: HTMLElement[];
  /** Momentos de la escena. */
  tramo: Tramo;
  /** Desde dónde llega y hacia dónde se va. */
  viene?: Rumbo;
  va?: Rumbo;
  /** Cuánto espera cada pieza a la anterior. */
  escalon?: number;
};

/**
 * Los textos no tienen reloj propio: el scroll los trae con un fade, los mueve apenas
 * mientras se leen y se los lleva con otro.
 */
export function crearTextos(textos: Texto[]) {
  const lista = textos.map(({ piezas, tramo: [entra, sale], viene = { y: 56 }, va = { y: -44 }, escalon = 0.05 }) => ({
    piezas,
    viene,
    va,
    escalon,
    desde: entra === -Infinity ? -Infinity : alScroll(entra),
    hasta: sale === Infinity ? Infinity : alScroll(sale),
  }));

  return {
    mover(scroll: number, ancho: number, esVertical: boolean) {
      const alto = esVertical ? 0.7 : 1;
      for (const { piezas, viene, va, escalon, desde, hasta } of lista) {
        // Se van en el mismo orden en que llegaron, pero más juntas.
        const salida = escalon * 0.4 * (piezas.length - 1);
        piezas.forEach((pieza, orden) => {
          // Si llegan desde la izquierda, la última va adelante: así no se pisan en el camino.
          const i = (viene.x ?? 0) < 0 ? piezas.length - 1 - orden : orden;
          const inicio = desde + i * escalon;
          const final = hasta - salida + i * escalon * 0.4;
          const llega = desde === -Infinity ? 1 : paso(scroll, inicio, inicio + ENTRA);
          const seVa = hasta === Infinity ? 0 : paso(scroll, final - SALE, final);
          const opacidad = llega * (1 - seVa);
          pieza.style.opacity = opacidad.toFixed(3);
          if (!opacidad) return;
          const resta = hasta === Infinity || desde === -Infinity ? 0 : mezclar(DERIVA, 0, tramo(scroll, inicio, final));
          const falta = 1 - llega + resta * llega;
          const lado = viene.x ?? 0;
          const faltaLado = (1 - llega) * lado + Math.sign(lado) * Math.min(Math.abs(lado) * resta, DERIVA_LADO * resta / DERIVA) * llega;
          const x = (faltaLado + (va.x ?? 0) * seVa) * ancho;
          const y = ((viene.y ?? 0) * falta + (va.y ?? 0) * seVa) * alto;
          pieza.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        });
      }
    },
    soltar() {
      for (const { piezas } of lista) for (const pieza of piezas) pieza.removeAttribute("style");
    },
  };
}
