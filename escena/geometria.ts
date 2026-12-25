import { BufferAttribute, BufferGeometry } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type Bloque = [desde: number, largo: number];
type Malla = {
  vertices: number;
  indices: number;
  posicion: Bloque;
  normal: Bloque;
  caras: Bloque;
};
export type Nombre = "piedra" | "diente" | "vecino";

/** Las posiciones se guardan como enteros de 16 bits que cubren de -1,5 a 1,5. */
const ESCALA = 1.5 / 32767;

/** Abre el archivo que arma herramientas/empaquetar-geometria.mjs. */
export async function abrirGeometria(archivo: ArrayBuffer) {
  await MeshoptDecoder.ready;

  const largo = new DataView(archivo).getUint32(0, true);
  const indice: Record<Nombre, Malla> = JSON.parse(
    new TextDecoder().decode(new Uint8Array(archivo, 4, largo)),
  );
  const bloque = ([desde, tamano]: Bloque) => new Uint8Array(archivo, 4 + largo + desde, tamano);

  const armar = ({ vertices, indices, posicion, normal, caras }: Malla) => {
    const p = new Int16Array(vertices * 4);
    const n = new Int16Array(vertices * 4);
    const c = new Uint16Array(indices);
    const comoBytes = (datos: Int16Array | Uint16Array) => new Uint8Array(datos.buffer);
    MeshoptDecoder.decodeGltfBuffer(comoBytes(p), vertices, 8, bloque(posicion), "ATTRIBUTES");
    MeshoptDecoder.decodeGltfBuffer(comoBytes(n), vertices, 8, bloque(normal), "ATTRIBUTES", "OCTAHEDRAL");
    MeshoptDecoder.decodeGltfBuffer(comoBytes(c), indices, 2, bloque(caras), "TRIANGLES");

    const posiciones = new Float32Array(vertices * 3);
    const normales = new Int16Array(vertices * 3);
    for (let i = 0; i < vertices; i++) {
      for (let eje = 0; eje < 3; eje++) {
        posiciones[i * 3 + eje] = p[i * 4 + eje] * ESCALA;
        normales[i * 3 + eje] = n[i * 4 + eje];
      }
    }

    const geometria = new BufferGeometry();
    geometria.setAttribute("position", new BufferAttribute(posiciones, 3));
    geometria.setAttribute("normal", new BufferAttribute(normales, 3, true));
    geometria.setIndex(new BufferAttribute(c, 1));
    return geometria;
  };

  return {
    piedra: armar(indice.piedra),
    diente: armar(indice.diente),
    vecino: armar(indice.vecino),
  };
}
