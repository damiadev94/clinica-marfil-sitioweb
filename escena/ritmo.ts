import { alLugar } from "./guion";

/**
 * Con qué firmeza se sigue al scroll. Es un suavizado corto, de una décima de segundo:
 * alcanza para tapar los saltos de la rueda sin que la escena se sienta atrasada.
 */
const FIRMEZA = 16;
/** Pantallas por segundo que admite la piedra, para que un scroll de golpe no se saltee el pulido. */
const TOPE_PIEDRA = 2;
/** Hasta dónde llega la piedra, en momentos de la escena. */
const FIN_PIEDRA = 1.8;
/** Un salto de scroll más largo que esto no se recorre: la escena aparece directamente ahí. */
const SALTO = 2.6;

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
