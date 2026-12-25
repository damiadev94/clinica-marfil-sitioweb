import colorAbajo from "./recursos/marmol/color-abajo.webp";
import colorArriba from "./recursos/marmol/color-arriba.webp";
import colorAtras from "./recursos/marmol/color-atras.webp";
import colorDerecha from "./recursos/marmol/color-derecha.webp";
import colorFrente from "./recursos/marmol/color-frente.webp";
import colorIzquierda from "./recursos/marmol/color-izquierda.webp";
import grano from "./recursos/marmol/grano.webp";
import relieveAbajo from "./recursos/marmol/relieve-abajo.webp";
import relieveArriba from "./recursos/marmol/relieve-arriba.webp";
import relieveAtras from "./recursos/marmol/relieve-atras.webp";
import relieveDerecha from "./recursos/marmol/relieve-derecha.webp";
import relieveFrente from "./recursos/marmol/relieve-frente.webp";
import relieveIzquierda from "./recursos/marmol/relieve-izquierda.webp";
import pared from "./recursos/pared.webp";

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
  /** Cómo se parte la piedra, punto por punto (ver LADO_CAMPO). */
  campo: Uint8Array<ArrayBuffer>;
  grano: HTMLImageElement;
  color: HTMLImageElement[];
  relieve: HTMLImageElement[];
  /** La pared de la foto, sin la persona y continuada hacia los costados. */
  pared: HTMLImageElement;
};

async function bajarArchivo(direccion: URL) {
  const respuesta = await fetch(direccion);
  if (!respuesta.ok) throw new Error(`No se pudo bajar ${direccion.pathname} (${respuesta.status})`);
  return respuesta;
}

const bajarGeometria = async () =>
  (await bajarArchivo(new URL("./recursos/geometria.bin", import.meta.url))).arrayBuffer();

async function bajarCampo() {
  const { body } = await bajarArchivo(new URL("./recursos/campo.bin", import.meta.url));
  const abierto = body!.pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(abierto).arrayBuffer());
}

async function bajarImagen({ src }: { src: string }) {
  const imagen = new Image();
  imagen.src = src;
  await imagen.decode();
  return imagen;
}

/** No depende de three.js, así las descargas arrancan a la par que el código 3D. */
export async function bajarRecursos(): Promise<Recursos> {
  const [geometria, campo, imagenGrano, color, relieve, imagenPared] = await Promise.all([
    bajarGeometria(),
    bajarCampo(),
    bajarImagen(grano),
    Promise.all(COLOR.map(bajarImagen)),
    Promise.all(RELIEVE.map(bajarImagen)),
    bajarImagen(pared),
  ]);
  return { geometria, campo, grano: imagenGrano, color, relieve, pared: imagenPared };
}
