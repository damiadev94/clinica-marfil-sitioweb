import { BufferAttribute, Group, Mesh, type BufferGeometry, type MeshPhysicalMaterial } from "three";
import type { crearApoyo } from "./estudio";
import { limitar } from "./utiles";

type Definicion = {
  /** Lugar en la fila. */
  x: number;
  espejado: boolean;
  ancho: number;
  alto: number;
  /** Cuánto termina en punta el borde (colmillo). */
  punta: number;
  tono: [number, number, number];
  inclinacion: number;
};

/** Centro de la fila: el diente principal queda corrido a la izquierda. */
export const CENTRO_FILA = 0.83;
/** Lo que mide la fila de punta a punta. */
export const ANCHO_FILA = 8.5;

// El mismo diente con otro ancho, borde, tono e inclinación. Salen en este orden.
const VECINOS: Definicion[] = [
  { x: 1.66, espejado: true, ancho: 1, alto: 0.985, punta: 0, tono: [1, 0.985, 0.955], inclinacion: 0.035 },
  { x: -1.47, espejado: false, ancho: 0.8, alto: 0.9, punta: 0.05, tono: [0.99, 0.985, 0.965], inclinacion: 0.05 },
  { x: 3.13, espejado: true, ancho: 0.78, alto: 0.885, punta: 0.02, tono: [0.975, 0.955, 0.915], inclinacion: -0.03 },
  { x: -2.8, espejado: false, ancho: 0.86, alto: 0.965, punta: 0.32, tono: [0.965, 0.905, 0.8], inclinacion: 0.035 },
  { x: 4.47, espejado: true, ancho: 0.88, alto: 0.95, punta: 0.3, tono: [0.975, 0.925, 0.835], inclinacion: -0.05 },
];

function deformar(base: BufferGeometry, { espejado, ancho, alto, punta }: Definicion, orden: number) {
  const geometria = base.clone();
  const posicion = geometria.attributes.position;
  const normal = geometria.attributes.normal;
  const normales = new Float32Array(posicion.count * 3);
  const lado = espejado ? -1 : 1;

  for (let i = 0; i < posicion.count; i++) {
    const x = posicion.getX(i);
    const y = posicion.getY(i);
    // El borde se afina hacia los costados; `peso` deja la raíz como está.
    const peso = limitar((y + 0.2) / 1.3);
    const recorte = punta * Math.abs(x - 0.06) * 1.25 + 0.02 * Math.sin(x * 7 + orden * 2);
    const pendiente = punta * 1.25 * Math.sign(x - 0.06);
    const dPeso = y > -0.2 && y < 1.1 ? 1 / 1.3 : 0;

    const ny = normal.getY(i) / Math.max(0.3, 1 - recorte * dPeso);
    const nx = normal.getX(i) + pendiente * peso * ny;
    const nz = normal.getZ(i);
    const largo = 1 / Math.hypot(nx / ancho, ny / alto, nz || 1e-6);
    normales[3 * i] = (nx / ancho) * largo * lado;
    normales[3 * i + 1] = (ny / alto) * largo;
    normales[3 * i + 2] = nz * largo;

    posicion.setX(i, x * ancho * lado);
    posicion.setY(i, (y - recorte * peso) * alto);
  }
  geometria.setAttribute("normal", new BufferAttribute(normales, 3));

  // Al espejar hay que dar vuelta cada cara para que siga mirando hacia afuera.
  if (espejado) {
    const caras = geometria.index!.array;
    for (let i = 0; i < caras.length; i += 3) {
      [caras[i], caras[i + 1]] = [caras[i + 1], caras[i]];
    }
  }
  return geometria;
}

export function crearVecinos(
  base: BufferGeometry,
  crearEsmalte: () => MeshPhysicalMaterial,
  apoyoBase: ReturnType<typeof crearApoyo>,
) {
  const vecinos = VECINOS.map((definicion, i) => {
    const orden = i + 1;
    const material = crearEsmalte();
    material.color.setRGB(...definicion.tono);
    const malla = new Mesh(deformar(base, definicion, orden), material);
    malla.castShadow = malla.receiveShadow = true;
    malla.rotation.z = definicion.inclinacion;

    const grupo = new Group();
    grupo.add(malla);
    grupo.visible = false;

    const apoyo = apoyoBase.clone();
    apoyo.material = apoyoBase.material.clone();
    apoyo.visible = false;

    const distancia = definicion.x - CENTRO_FILA;
    return {
      ...definicion,
      orden,
      malla,
      grupo,
      apoyo,
      distancia,
      // La fila hace una curva, como la de la boca.
      z: -0.055 * distancia ** 2 + 0.055 * CENTRO_FILA ** 2,
      giro: distancia * 0.115,
    };
  });

  return {
    objetos: vecinos.flatMap(({ grupo, apoyo }) => [grupo, apoyo]),

    /** La fila entera, a los costados del diente principal. */
    mover(visible: boolean, { tiempo, cursor }: { tiempo: number; cursor: number }) {
      for (const v of vecinos) {
        v.grupo.visible = v.apoyo.visible = visible;
        if (!visible) continue;
        const mirada = Math.max(-0.3, Math.min(0.3, (cursor * 4.2 - v.distancia) * 0.05));
        v.grupo.position.set(v.x, 1.215 * v.alto + 0.01, v.z);
        v.grupo.rotation.y = v.giro + mirada + Math.sin(tiempo * 0.5 + v.orden) * 0.02;
        v.apoyo.position.set(v.x, 0.004 - 0.0005 * v.orden, v.z);
        v.apoyo.scale.set(1.9 * v.ancho, 1.6, 1);
        v.apoyo.material.opacity = 0.8;
      }
    },
  };
}
