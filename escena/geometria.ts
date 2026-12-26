import { BufferAttribute, BufferGeometry } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type Bloque = [desde: number, largo: number];
type Malla = {
  vertices: number;
  indices: number;
  posicion: Bloque;
  normal: Bloque;
  caras: Bloque;
  /** Solo en la piedra: su forma después de pulirla. */
  lisa?: Bloque;
  normalLisa?: Bloque;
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

  const armar = ({ vertices, indices, posicion, normal, caras, lisa, normalLisa }: Malla) => {
    const comoBytes = (datos: Int16Array | Uint16Array) => new Uint8Array(datos.buffer);
    /** Cada vértice viene con cuatro valores; el cuarto es relleno. */
    const abrir = (origen: Bloque, filtro?: string) => {
      const datos = new Int16Array(vertices * 4);
      MeshoptDecoder.decodeGltfBuffer(comoBytes(datos), vertices, 8, bloque(origen), "ATTRIBUTES", filtro);
      return datos;
    };
    const posiciones = (origen: Bloque) => {
      const datos = abrir(origen);
      const valores = Float32Array.from({ length: vertices * 3 }, (_, i) => datos[((i / 3) | 0) * 4 + (i % 3)] * ESCALA);
      return new BufferAttribute(valores, 3);
    };
    const normales = (origen: Bloque) => {
      const datos = abrir(origen, "OCTAHEDRAL");
      const valores = Int16Array.from({ length: vertices * 3 }, (_, i) => datos[((i / 3) | 0) * 4 + (i % 3)]);
      return new BufferAttribute(valores, 3, true);
    };
    const c = new Uint16Array(indices);
    MeshoptDecoder.decodeGltfBuffer(comoBytes(c), indices, 2, bloque(caras), "TRIANGLES");

    const geometria = new BufferGeometry();
    geometria.setAttribute("position", posiciones(posicion));
    geometria.setAttribute("normal", normales(normal));
    if (lisa) geometria.setAttribute("lisa", posiciones(lisa));
    if (normalLisa) geometria.setAttribute("normalLisa", normales(normalLisa));
    geometria.setIndex(new BufferAttribute(c, 1));
    return geometria;
  };

  return {
    piedra: armar(indice.piedra),
    diente: armar(indice.diente),
    vecino: armar(indice.vecino),
  };
}
