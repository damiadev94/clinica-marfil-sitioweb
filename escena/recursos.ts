import colorAbajo from "./recursos/marmol/color-abajo.webp";
import colorArriba from "./recursos/marmol/color-arriba.webp";
import colorAtras from "./recursos/marmol/color-atras.webp";
import colorDerecha from "./recursos/marmol/color-derecha.webp";
import colorFrente from "./recursos/marmol/color-frente.webp";
import colorIzquierda from "./recursos/marmol/color-izquierda.webp";
import relieveAbajo from "./recursos/marmol/relieve-abajo.webp";
import relieveArriba from "./recursos/marmol/relieve-arriba.webp";
import relieveAtras from "./recursos/marmol/relieve-atras.webp";
import relieveDerecha from "./recursos/marmol/relieve-derecha.webp";
import relieveFrente from "./recursos/marmol/relieve-frente.webp";
import relieveIzquierda from "./recursos/marmol/relieve-izquierda.webp";

// Orden que espera un mapa cúbico: +x, -x, +y, -y, +z, -z.
const COLOR = [colorDerecha, colorIzquierda, colorArriba, colorAbajo, colorFrente, colorAtras];
const RELIEVE = [
  relieveDerecha,
  relieveIzquierda,
  relieveArriba,
  relieveAbajo,
  relieveFrente,
  relieveAtras,
];

export type Recursos = {
  geometria: ArrayBuffer;
  color: HTMLImageElement[];
  relieve: HTMLImageElement[];
};

async function bajarGeometria() {
  const respuesta = await fetch(new URL("./recursos/geometria.bin", import.meta.url));
  if (!respuesta.ok) throw new Error(`No se pudo bajar la geometría (${respuesta.status})`);
  return respuesta.arrayBuffer();
}

async function bajarImagen({ src }: { src: string }) {
  const imagen = new Image();
  imagen.src = src;
  await imagen.decode();
  return imagen;
}

/** No depende de three.js, así las descargas arrancan a la par que el código 3D. */
export async function bajarRecursos(): Promise<Recursos> {
  const [geometria, color, relieve] = await Promise.all([
    bajarGeometria(),
    Promise.all(COLOR.map(bajarImagen)),
    Promise.all(RELIEVE.map(bajarImagen)),
  ]);
  return { geometria, color, relieve };
}
