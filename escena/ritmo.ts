import { alLugar, INICIO, FIN, LARGO, MOVIMIENTOS } from "./guion";
import { limitar, mezclar } from "./utiles";

/** Con qué firmeza se sigue al scroll: más bajo, más pesado se siente. */
const FIRMEZA = 6.5;
/** Suaviza el escalón de cada salto de la rueda antes de seguirlo. */
const AMORTIGUA = 12;
/** Velocidad máxima: en el pulido la piedra no se deja apurar. */
const TOPE = { pulido: 1, resto: 2.2 };
/** Segundos sin scroll para que un movimiento a medio hacer se termine solo. */
const ESPERA = 0.25;
/** Con menos avance que esto no se termina solo: todavía no se nota que empezó. */
const EMPEZADO = 0.12;
/** Hasta cuánto puede adelantarse la escena al scroll por terminar movimientos sola. */
const VENTAJA = 1.4;
/** Lo que se adelantó solo se devuelve de a poco: el scroll sigue moviendo todo, más o menos rápido. */
const GANANCIA = { adelantado: 0.45, atrasado: 1.5 };
/** Un salto de scroll más largo que esto no se recorre: la escena aparece directamente ahí. */
const SALTO = 2.6;

/**
 * Convierte el scroll (de 0 a `LARGO`, en pantallas) en el lugar de la escena.
 *
 * Todo responde siempre al scroll. La suavidad no sale de curvas empinadas sino de la
 * inercia: la escena lo sigue como un cuerpo con masa, que arranca y frena de a poco. Si el
 * scroll para en medio de un movimiento, se termina solo en el sentido en que venía.
 * El scroll de la página nunca se toca.
 */
export function crearSeguidor() {
  let anterior: number | null = null;
  let quieto = 0;
  let sentido = 1;
  /** Cuánto se adelantó (o atrasó) la escena por terminar un movimiento sola. */
  let ventaja = 0;
  let destino = 0;
  let posicion = 0;
  let velocidad = 0;
  let tope = TOPE.resto;

  function destinoDe(scroll: number, dt: number) {
    const lugar = alLugar(scroll);
    const movido = anterior === null ? 0 : lugar - alLugar(anterior);
    if (movido) {
      quieto = 0;
      sentido = Math.sign(movido);
      if (ventaja) {
        const cambio = movido * ((ventaja > 0 === movido > 0 ? GANANCIA.adelantado : GANANCIA.atrasado) - 1);
        const queda = ventaja + cambio;
        ventaja = queda > 0 === ventaja > 0 ? queda : 0;
      }
    } else if ((quieto += dt) > ESPERA) {
      const aca = lugar + ventaja;
      const movimiento = MOVIMIENTOS.find(([desde, hasta]) => aca > desde && aca < hasta);
      if (movimiento) {
        const [desde, hasta] = movimiento;
        const avance = (aca - desde) / (hasta - desde);
        const falta = (sentido > 0 ? hasta : desde) - lugar;
        if ((sentido > 0 ? avance : 1 - avance) > EMPEZADO && Math.abs(falta) < VENTAJA) ventaja = falta;
      }
    }
    // En las puntas de la página, la escena también está en su punta.
    ventaja = Math.max(INICIO - lugar, Math.min(FIN - lugar, ventaja));
    if (scroll <= 0 || scroll >= LARGO) ventaja = 0;
    return lugar + ventaja;
  }

  return (scroll: number, dt: number) => {
    const salto = anterior === null || Math.abs(scroll - anterior) > SALTO;
    if (salto) {
      anterior = scroll;
      ventaja = 0;
    }
    const lugar = destinoDe(scroll, dt);
    anterior = scroll;
    if (salto) {
      destino = posicion = lugar;
      velocidad = 0;
    }
    if (dt <= 0) return posicion;

    destino += (lugar - destino) * (1 - Math.exp(-AMORTIGUA * dt));
    if (Math.abs(lugar - destino) < 0.0005) destino = lugar;

    // Un resorte que no se pasa de largo. Da lo mismo a cualquier cantidad de cuadros por segundo.
    const distancia = posicion - destino;
    const empuje = (velocidad + FIRMEZA * distancia) * dt;
    const queda = Math.exp(-FIRMEZA * dt);
    let avance = destino + (distancia + empuje) * queda - posicion;
    velocidad = (velocidad - FIRMEZA * empuje) * queda;

    // Si el scroll ya se fue lejos, la escena se apura para alcanzarlo.
    const propio = mezclar(TOPE.pulido, TOPE.resto, limitar((posicion - 0.7) / 0.4));
    const ideal = propio + Math.max(0, Math.abs(lugar - posicion) - 1.3) * 4;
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
