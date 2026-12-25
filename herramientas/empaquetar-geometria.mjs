// Comprime recursos/geometria.json (1,4 MB) en escena/recursos/geometria.bin (0,4 MB).
// Correr con `npm run geometria` solo si cambian las formas.
//
// El archivo empieza con el largo del índice (uint32), sigue el índice en JSON
// y después los bloques comprimidos con meshopt, que se abren en el navegador.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";

await MeshoptEncoder.ready;

const BITS_NORMAL = { piedra: 12, diente: 14, vecino: 14 };
const origen = JSON.parse(readFileSync("recursos/geometria.json", "utf8"));
const bytes = (base64) => Uint8Array.from(Buffer.from(base64, "base64"));

const indice = {};
const bloques = [];
let desde = 0;
const guardar = (datos) => {
  const bloque = [desde, datos.length];
  bloques.push(datos);
  desde += datos.length;
  return bloque;
};

for (const [nombre, malla] of Object.entries(origen)) {
  const posicion = new Int16Array(bytes(malla.p).buffer);
  const normal = new Int16Array(bytes(malla.n).buffer);
  const caras = Uint32Array.from(new Uint16Array(bytes(malla.i).buffer));

  // Las mallas vienen de Blender con el orden de caras invertido.
  for (let i = 0; i < caras.length; i += 3) {
    [caras[i], caras[i + 1]] = [caras[i + 1], caras[i]];
  }

  // reorderMesh cambia `caras` en el lugar y devuelve dónde va cada vértice.
  const [destino, vertices] = MeshoptEncoder.reorderMesh(caras, true, true);
  const posiciones = new Int16Array(vertices * 4);
  const normales = new Float32Array(vertices * 4);
  destino.forEach((a, de) => {
    if (a === 0xffffffff) return;
    for (let eje = 0; eje < 3; eje++) {
      posiciones[a * 4 + eje] = posicion[de * 3 + eje];
      normales[a * 4 + eje] = normal[de * 3 + eje] / 32767;
    }
  });

  const octaedro = MeshoptEncoder.encodeFilterOct(normales, vertices, 8, BITS_NORMAL[nombre]);
  indice[nombre] = {
    vertices,
    indices: caras.length,
    posicion: guardar(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(posiciones.buffer), vertices, 8)),
    normal: guardar(MeshoptEncoder.encodeVertexBuffer(octaedro, vertices, 8)),
    caras: guardar(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(caras.buffer), caras.length, 4)),
  };
}

const cabecera = Buffer.from(JSON.stringify(indice));
const largo = Buffer.alloc(4);
largo.writeUInt32LE(cabecera.length);
const salida = Buffer.concat([largo, cabecera, ...bloques]);
writeFileSync("escena/recursos/geometria.bin", salida);
console.log(`geometria.bin: ${(salida.length / 1024).toFixed(0)} KB`);
