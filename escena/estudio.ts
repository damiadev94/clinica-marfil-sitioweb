import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from "three";
import { atenuarAmbiente } from "./materiales";

/** El estudio de fotos que se refleja en el esmalte: techo, piso, luces y paneles oscuros. */
export function crearReflejos(render: WebGLRenderer) {
  const estudio = new Scene();
  estudio.background = new Color("#c3cad4").multiplyScalar(0.5);

  type Panel = [ancho: number, alto: number, color: string, brillo: number, x: number, y: number, z: number];
  const paneles: Panel[] = [
    [30, 30, "#ffffff", 0.95, 0, 9, 0],
    [30, 30, "#f3f1ee", 0.75, 0, -4, 0],
    [2.1, 5.2, "#ffffff", 44, 3.2, 4.2, 5.6],
    [0.6, 6, "#e8f3ff", 34, -5.2, 2.4, 3.4],
    [1.4, 5, "#fff6ea", 26, -3.4, 3, -6],
    [1.2, 5, "#ffffff", 30, 5.5, 3, -4],
    [3.2, 7, "#5d6b80", 0.5, 1.2, 1.6, 7.5],
    [2.4, 7, "#64738a", 0.5, -7, 2, -1],
    [2.4, 7, "#66758c", 0.5, 7.5, 2, 0.4],
  ];
  const mallas = paneles.map(([ancho, alto, color, brillo, x, y, z]) => {
    const panel = new Mesh(
      new PlaneGeometry(ancho, alto),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brillo), side: DoubleSide }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0.6, 0);
    estudio.add(panel);
    return panel;
  });

  const generador = new PMREMGenerator(render);
  const reflejos = generador.fromScene(estudio, 0.012, 0.1, 50);
  generador.dispose();
  for (const panel of mallas) {
    panel.geometry.dispose();
    panel.material.dispose();
  }
  return reflejos;
}

/** Piso y pared unidos por una curva, como el fondo infinito de un estudio. */
export function crearFondo() {
  const perfil: [z: number, y: number][] = [
    [24, 0],
    [8, 0],
    [0, 0],
    [-4, 0],
  ];
  for (let i = 1; i <= 20; i++) {
    const angulo = ((i / 20) * Math.PI) / 2;
    perfil.push([-4 - 3 * Math.sin(angulo), 3 - 3 * Math.cos(angulo)]);
  }
  perfil.push([-7, 40]);

  const geometria = new BufferGeometry();
  geometria.setAttribute(
    "position",
    new Float32BufferAttribute(perfil.flatMap(([z, y]) => [-60, y, z, 60, y, z]), 3),
  );
  geometria.setIndex(
    perfil.slice(1).flatMap((_, i) => {
      const k = i * 2;
      return [k, k + 1, k + 2, k + 1, k + 3, k + 2];
    }),
  );
  geometria.computeVertexNormals();

  const material = new MeshStandardMaterial({
    color: "#e9ebef",
    roughness: 1,
    envMapIntensity: 0.6,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    atenuarAmbiente(shader, 0.3);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      reflectedLight.directSpecular=vec3(0.);reflectedLight.indirectSpecular=vec3(0.);`,
    );
  };
  material.customProgramCacheKey = () => "fondo";

  const fondo = new Mesh(geometria, material);
  fondo.receiveShadow = true;
  return fondo;
}

/** Mancha blanda que apoya cada pieza en el piso. */
export function crearApoyo() {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 128;
  const dibujo = lienzo.getContext("2d")!;
  const degrade = dibujo.createRadialGradient(64, 64, 6, 64, 64, 64);
  degrade.addColorStop(0, "rgba(92,80,78,.60)");
  degrade.addColorStop(0.45, "rgba(110,98,96,.20)");
  degrade.addColorStop(1, "rgba(110,98,96,0)");
  dibujo.fillStyle = degrade;
  dibujo.fillRect(0, 0, 128, 128);

  const apoyo = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: new CanvasTexture(lienzo), transparent: true, depthWrite: false }),
  );
  apoyo.rotation.x = -Math.PI / 2;
  apoyo.position.y = 0.004;
  return apoyo;
}

/** Tres luces de color que, juntas, dan luz blanca. */
export function crearLuces() {
  const definiciones: [color: string, x: number, y: number, z: number][] = [
    ["#ff1c1c", 5.6, 4.2, 3],
    ["#1cff24", 4.4, 4.6, 4.6],
    ["#1c28ff", 2.6, 4.4, 5.8],
  ];
  const luces = definiciones.map(([color, x, y, z]) => {
    const luz = new DirectionalLight(color, 2.7);
    luz.castShadow = true;
    luz.shadow.mapSize.set(512, 512);
    luz.shadow.camera.near = 1;
    luz.shadow.camera.far = 16;
    luz.shadow.bias = -0.0006;
    luz.shadow.normalBias = 0.02;
    luz.shadow.radius = 9;
    luz.target.position.set(0, 1.1, 0);
    return { luz, direccion: new Vector3(x, y, z).normalize() };
  });
  const centro = luces.reduce((suma, { direccion }) => suma.add(direccion), new Vector3()).normalize();

  let alcance = 0;
  return {
    luces,
    objetos: luces.flatMap(({ luz }) => [luz, luz.target]),
    /** Cuánto abarca la sombra: una pieza sola o la fila entera. */
    abarcar(nuevo: number) {
      if (nuevo === alcance) return;
      alcance = nuevo;
      for (const { luz } of luces) {
        const camara = luz.shadow.camera;
        camara.left = camara.bottom = -nuevo;
        camara.right = camara.top = nuevo;
        camara.updateProjectionMatrix();
      }
    },
    /** `apertura` 0 las deja juntas (blanco); más alto, las separa (sombras de color). */
    ubicar(apertura: number, giro: number, eje: Vector3) {
      for (const { luz, direccion } of luces) {
        luz.position
          .copy(direccion)
          .sub(centro)
          .multiplyScalar(apertura)
          .add(centro)
          .normalize()
          .applyAxisAngle(eje, giro)
          .multiplyScalar(8)
          .add(luz.target.position);
      }
    },
  };
}


/**
 * La pared de la foto, detrás de todo. Continúa la que rodea a la persona, con su
 * misma luz y su mismo grano, para que la foto no tenga borde. Se ubica en píxeles
 * de pantalla: `lugar` es izquierda, arriba, ancho y alto de la imagen.
 */
export function crearPared(imagen: HTMLImageElement) {
  const mapa = new Texture(imagen);
  mapa.generateMipmaps = false;
  mapa.minFilter = LinearFilter;
  mapa.needsUpdate = true;
  const uniformes = {
    mapa: { value: mapa },
    lugar: { value: new Vector4() },
    pantalla: { value: new Vector2(1, 1) },
    /** Punto de apoyo, en píxeles de pantalla, y ángulo en radianes. */
    giro: { value: new Vector3() },
    grano: { value: 0 },
  };
  const pared = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: uniformes,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 enPantalla;
        void main() {
          enPantalla = vec2(uv.x, 1.0 - uv.y);
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      // Los colores van tal como están en la imagen: tienen que coincidir con los de la foto.
      fragmentShader: `
        uniform sampler2D mapa;
        uniform vec4 lugar;
        uniform vec2 pantalla;
        uniform vec3 giro;
        uniform float grano;
        varying vec2 enPantalla;
        float azar(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }
        void main() {
          vec2 punto = enPantalla * pantalla - giro.xy;
          float c = cos(giro.z), s = sin(giro.z);
          punto = vec2(c * punto.x + s * punto.y, c * punto.y - s * punto.x) + giro.xy;
          vec2 donde = (punto - lugar.xy) / lugar.zw;
          vec3 color = texture2D(mapa, vec2(donde.x, 1.0 - donde.y)).rgb;
          float ruido = azar(gl_FragCoord.xy) + azar(gl_FragCoord.xy + 71.7) - 1.0;
          gl_FragColor = vec4(color + ruido * grano, 1.0);
        }`,
    }),
  );
  pared.renderOrder = -1;
  pared.frustumCulled = false;
  return Object.assign(pared, { uniformes });
}
