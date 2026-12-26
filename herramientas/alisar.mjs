import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

/** Cuántas veces se suaviza: más, y la piedra queda más parecida a un canto rodado. */
const VUELTAS = 120;
/** Aire mínimo entre la piedra pulida y el diente que tiene adentro. */
const AIRE = 0.07;
/** Lado del campo, en puntos (LADO_CAMPO en escena/materiales.ts). */
const LADO = 64;

/** Distancia al diente en un punto: el tercer canal del campo, guardado como diferencias. */
function abrirDistancia() {
  const puntos = LADO ** 3;
  const valores = Uint8Array.from(gunzipSync(readFileSync("escena/recursos/campo.bin"))).subarray(2 * puntos, 3 * puntos);
  for (const salto of [1, LADO, LADO ** 2]) {
    for (let i = salto; i < puntos; i++) {
      if (i % (salto * LADO) >= salto) valores[i] += valores[i - salto];
    }
  }
  const celda = (valor) => Math.max(0, Math.min(LADO - 1, Math.round((valor / 3 + 0.5) * LADO - 0.5)));
  return (x, y, z) => (valores[celda(x) + LADO * (celda(y) + LADO * celda(z))] / 255 - 0.5) * 0.8;
}

/**
 * Cómo queda la piedra después de pulirla: posiciones y normales, tres por vértice.
 * Cada vuelta acerca los vértices al promedio de sus vecinos y después compensa, para que
 * se vayan las aristas sin que la piedra se achique (suavizado de Taubin).
 */
export function alisar(original, caras) {
  const distancia = abrirDistancia();
  const vecinos = new Uint16Array(original.length / 3);
  for (const i of caras) vecinos[i] += 2;

  const lisa = Float32Array.from(original);
  const suma = new Float32Array(lisa.length);
  const acercar = (cuanto) => {
    suma.fill(0);
    for (let c = 0; c < caras.length; c += 3) {
      for (let eje = 0; eje < 3; eje++) {
        const [a, b, d] = [caras[c] * 3 + eje, caras[c + 1] * 3 + eje, caras[c + 2] * 3 + eje];
        const triangulo = lisa[a] + lisa[b] + lisa[d];
        suma[a] += triangulo - lisa[a];
        suma[b] += triangulo - lisa[b];
        suma[d] += triangulo - lisa[d];
      }
    }
    for (let j = 0; j < lisa.length; j++) lisa[j] += (suma[j] / vecinos[(j / 3) | 0] - lisa[j]) * cuanto;
  };
  // Donde la forma lisa tocaría el diente, vuelve hacia la original. Se hace también en el
  // medio, para que el suavizado que sigue borre la marca.
  const separar = () => {
    for (let i = 0; i < lisa.length; i += 3) {
      for (let k = 0; k < 6 && distancia(lisa[i], lisa[i + 1], lisa[i + 2]) < AIRE; k++) {
        for (let j = i; j < i + 3; j++) lisa[j] += (original[j] - lisa[j]) * 0.4;
      }
    }
  };
  for (let vuelta = 0; vuelta < VUELTAS; vuelta++) {
    acercar(0.6);
    acercar(-0.6);
    if (vuelta % 10 === 5) separar();
  }
  separar();

  const normales = new Float32Array(lisa.length);
  for (let c = 0; c < caras.length; c += 3) {
    const [a, b, d] = [caras[c] * 3, caras[c + 1] * 3, caras[c + 2] * 3];
    const u = [0, 1, 2].map((eje) => lisa[b + eje] - lisa[a + eje]);
    const v = [0, 1, 2].map((eje) => lisa[d + eje] - lisa[a + eje]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, d]) for (let eje = 0; eje < 3; eje++) normales[i + eje] += n[eje];
  }
  for (let i = 0; i < normales.length; i += 3) {
    const largo = Math.hypot(normales[i], normales[i + 1], normales[i + 2]) || 1;
    for (let eje = 0; eje < 3; eje++) normales[i + eje] /= largo;
  }
  return { lisa, normales };
}
