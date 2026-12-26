import { FIN, VIAJES } from "./guion";
import { mezclar } from "./utiles";

/** Con qué firmeza se sigue al destino: más bajo, más pesado se siente. */
const FIRMEZA = 8;
/** Suaviza el escalón de cada salto de la rueda antes de seguirlo. */
const AMORTIGUA = 14;
/** Pantallas por segundo fuera de los viajes: en el pulido, la piedra no se deja apurar. */
const RITMO = { pulido: 1, resto: 2.5 };
/** Cuántas pantallas de scroll hacen falta para que un viaje arranque o se desande. */
const ARRANCA = 0.2;
const DESANDA = 0.1;
/** Un salto de scroll más largo que esto no se recorre: la escena aparece directamente ahí. */
const SALTO = 2.6;

/**
 * Convierte el scroll en la posición de la escena.
 *
 * El pulido sigue al scroll. Los movimientos grandes (`VIAJES`) no: el scroll los dispara y
 * se completan solos, a su propio ritmo. Si dependieran de cada salto de la rueda, avanzarían
 * a tirones y quedarían congelados a mitad de camino. Volviendo para atrás, se desandan.
 * El scroll de la página nunca se toca.
 */
export function crearSeguidor() {
  const hecho = VIAJES.map(() => false);
  let scrollAnterior: number | null = null;
  let destino = 0;
  let posicion = 0;
  let velocidad = 0;
  let tope = RITMO.resto;

  function destinoDe(scroll: number) {
    let lugar = scroll;
    VIAJES.forEach(([desde, hasta], i) => {
      if (scroll >= hasta || scroll > desde + ARRANCA) hecho[i] = true;
      else if (scroll < desde + DESANDA) hecho[i] = false;
      if (scroll > desde && scroll < hasta) lugar = hecho[i] ? hasta : desde;
    });
    return Math.min(FIN, lugar);
  }

  return (scroll: number, dt: number) => {
    const lugar = destinoDe(scroll);
    if (scrollAnterior === null || Math.abs(scroll - scrollAnterior) > SALTO) {
      destino = posicion = lugar;
      velocidad = 0;
    }
    scrollAnterior = scroll;
    if (dt <= 0) return posicion;

    destino += (lugar - destino) * (1 - Math.exp(-AMORTIGUA * dt));
    if (Math.abs(lugar - destino) < 0.0005) destino = lugar;

    // Un resorte que no se pasa de largo: arranca de a poco y frena de a poco.
    const distancia = posicion - destino;
    const empuje = (velocidad + FIRMEZA * distancia) * dt;
    const queda = Math.exp(-FIRMEZA * dt);
    let avance = destino + (distancia + empuje) * queda - posicion;
    velocidad = (velocidad - FIRMEZA * empuje) * queda;

    // Cada tramo tiene su ritmo. Si el scroll ya se fue lejos, se apura para alcanzarlo.
    const viaje = VIAJES.find(([desde, hasta]) => posicion > desde - 0.01 && posicion < hasta);
    const propio = viaje ? viaje[2] : posicion < VIAJES[0][0] ? RITMO.pulido : RITMO.resto;
    const atraso = (scroll - posicion) * Math.sign(lugar - posicion);
    const ideal = propio + Math.max(0, atraso - 1.4) * 4;
    tope = mezclar(tope, ideal, 1 - Math.exp(-8 * dt));
    if (Math.abs(avance) > tope * dt) {
      avance = Math.sign(avance) * tope * dt;
      velocidad = Math.sign(avance) * tope;
    }
    posicion += avance;
    if (Math.abs(lugar - posicion) < 0.0005 && Math.abs(velocidad) < 0.005) {
      posicion = lugar;
      velocidad = 0;
    }
    return posicion;
  };
}
