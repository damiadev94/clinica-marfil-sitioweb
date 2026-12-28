import Lenis from "lenis";
import { alLugar } from "./guion";

/**
 * Cuánto de lo que falta recorre Lenis en cada cuadro (a 60 por segundo) con la rueda y el
 * teclado. Más bajo se siente más pesado, pero la escena empieza a llegar tarde.
 */
const SUAVIDAD = 0.1;
/**
 * Con qué firmeza sigue la escena al scroll. El scroll ya llega suave, así que esto solo
 * redondea los arranques: dos suavizados fuertes, uno sobre otro, se sienten fuera de tiempo.
 */
const FIRMEZA = 40;
/** Pantallas por segundo que admite la piedra, para que un scroll de golpe no se saltee el pulido. */
const TOPE_PIEDRA = 2;
/** Hasta dónde llega la piedra, en momentos de la escena. */
const FIN_PIEDRA = 1.8;
/** Un salto de scroll más largo que esto no se recorre: la escena aparece directamente ahí. */
const SALTO = 2.6;

/**
 * El scroll suave de la página. No tiene reloj propio: avanza con el cuadro de la escena,
 * justo antes de que ella lea la posición. Con el dedo, el scroll es el del teléfono.
 */
export const crearScroll = () => new Lenis({ lerp: SUAVIDAD, smoothKeyboard: true });

/** Suaviza el scroll, en pantallas. El movimiento queda siempre atado a él: si para, la escena para. */
export function crearSeguidor() {
  let anterior: number | null = null;
  let posicion = 0;
  let velocidad = 0;

  return (scroll: number, dt: number) => {
    if (anterior === null || Math.abs(scroll - anterior) > SALTO) {
      posicion = scroll;
      velocidad = 0;
    }
    anterior = scroll;

    // Un resorte que no se pasa de largo. Da lo mismo a cualquier cantidad de cuadros por segundo.
    const distancia = posicion - scroll;
    const empuje = (velocidad + FIRMEZA * distancia) * dt;
    const queda = Math.exp(-FIRMEZA * dt);
    let avance = scroll + (distancia + empuje) * queda - posicion;
    velocidad = (velocidad - FIRMEZA * empuje) * queda;
    const tope = TOPE_PIEDRA + Math.max(0, Math.abs(distancia) - 1) * 10;
    if (alLugar(posicion) < FIN_PIEDRA && Math.abs(avance) > tope * dt) {
      avance = Math.sign(avance) * tope * dt;
      velocidad = Math.sign(avance) * tope;
    }
    posicion += avance;
    if (Math.abs(scroll - posicion) < 0.0005 && Math.abs(velocidad) < 0.005) {
      posicion = scroll;
      velocidad = 0;
    }
    return posicion;
  };
}
