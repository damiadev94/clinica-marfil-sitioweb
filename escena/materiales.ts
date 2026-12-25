import {
  ClampToEdgeWrapping,
  CubeTexture,
  Data3DTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBADepthPacking,
  RGBAFormat,
  Texture,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from "three";
import type { Recursos } from "./recursos";

type Shader = WebGLProgramParametersWithUniforms;

const insertar = (shader: Shader, parte: "vertexShader" | "fragmentShader", cambios: Record<string, string>) => {
  for (const [marca, codigo] of Object.entries(cambios)) {
    const include = `#include <${marca}>`;
    shader[parte] = shader[parte].replace(include, () => `${include}\n${codigo}`);
  }
};

const reemplazar = (shader: Shader, cambios: Record<string, string>) => {
  for (const [marca, codigo] of Object.entries(cambios)) {
    shader.fragmentShader = shader.fragmentShader.replace(`#include <${marca}>`, () => codigo);
  }
};

/** Baja la luz pareja que llega de todos lados, para que se lean las sombras. */
export const atenuarAmbiente = (shader: Shader, cuanto: number) =>
  insertar(shader, "fragmentShader", { lights_fragment_maps: `irradiance*=${cuanto.toFixed(3)};` });

/** El brillo del esmalte sale del estudio reflejado, no de las luces de color. */
const SIN_BRILLO_DIRECTO = "reflectedLight.directSpecular=vec3(0.);clearcoatSpecularDirect=vec3(0.);";

const COMUN = /* glsl */ `
varying vec3 vQ,vN,vRayo;
varying mat3 vNormalMatrix;
uniform vec2 toca;
uniform float blanco,cerca,toda,visible,abierto;
uniform highp sampler3D campo,ruido;

// El campo guarda, en un cubo de 3 unidades: rotura, distancia a la piedra, distancia al diente y ruido suave.
vec4 en(vec3 q){return textureLod(campo,q/3.+.5,0.);}
float suave(vec3 q){return en(q).a*6.4-3.2;}

// Cuándo se parte cada punto de la piedra: de arriba hacia abajo, en planos angulosos.
float abre(vec3 q){return .62-q.y*.42+en(q).r*1.2-.6;}

// Zonas que toca cada tratamiento: la cara del frente (porcelana) o una punta (resina).
float cara(){return smoothstep(.30,.42,vN.z)*smoothstep(-.92,-.86,vQ.y);}
float punta(){return (1.-smoothstep(.70,.73,length((vQ.xy-vec2(.72,1.18))*vec2(1.,.9))+.05*sin(vQ.x*9.+vQ.y*5.)))*smoothstep(-.1,.02,vN.z);}
`;

/** Las tres luces de color tiñen el piso, pero la pieza se ve casi blanca. */
const LUZ_NEUTRA = /* glsl */ `{
  vec3 d=reflectedLight.directDiffuse;
  reflectedLight.directDiffuse=mix(vec3(dot(d,vec3(1./3.))),d,.14);
}`;

const MARMOL_COMUN = /* glsl */ `
uniform samplerCube marmolColor,marmolRelieve;
uniform sampler2D grano;

// Cristales del mármol, proyectados desde los tres ejes. Dan nitidez de cerca.
vec4 cristales(vec3 p,vec3 n){
  vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
  vec3 a=texture(grano,p.zy*1.15).rgb-.5,b=texture(grano,p.xz*1.15).rgb-.5,c=texture(grano,p.xy*1.15).rgb-.5;
  return vec4(w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y)+w.z*vec3(c.xy,0.),dot(w,vec3(a.b,b.b,c.b)));
}

// Donde la superficie ya no está, busca adentro de la piedra la cara de la rotura.
bool partida(inout vec3 p){
  vec3 rayo=normalize(vRayo);
  float antes=0.,va=0.;
  for(int i=0;i<44;i++){
    vec4 c=en(p+rayo*va);
    vec3 q=p+rayo*va;
    float falta=abierto-(.62-q.y*.42+c.r*1.2-.6);
    if(falta<=0.){
      if(va>.02&&c.g>.515)return false;
      for(int k=0;k<5;k++){
        float medio=(antes+va)*.5;
        if(abre(p+rayo*medio)>abierto)va=medio;else antes=medio;
      }
      p+=rayo*va;
      return true;
    }
    if(c.b<.5||(va>.05&&c.g>.56))return false;
    antes=va;
    va+=clamp(falta*.7,.018,.085);
  }
  return false;
}
`;

const MARMOL = {
  map_fragment: /* glsl */ `
vec3 p=vQ,nPieza=normalize(vN);
bool rota=abre(p)<abierto;
float tapada=1.,juntoAlDiente=0.;
if(rota){
  if(!partida(p))discard;
  vec2 e=vec2(.028,0.);
  vec3 g=vec3(abre(p+e.xyy)-abre(p-e.xyy),abre(p+e.yxy)-abre(p-e.yxy),abre(p+e.yyx)-abre(p-e.yyx))/(2.*e.x);
  float cuanto=length(g);
  nPieza=-g/max(cuanto,1e-4);
  // Los rincones y lo que queda pegado al diente reciben menos luz.
  tapada=mix(.5,1.,clamp((abierto-abre(p+nPieza*.14))/(.14*cuanto),0.,1.));
  float d=(en(p).b-.5)*.8;
  tapada*=mix(.55,1.,smoothstep(0.,.3,d));
  juntoAlDiente=exp(-max(d,0.)*16.);
}
vec4 cr=cristales(p,nPieza);
vec3 al=pow(texture(marmolColor,p).rgb,vec3(2.2));
if(rota)al=mix(al,vec3(.93,.925,.91),.35);
diffuseColor.rgb=al*(1.+cr.w*(rota?.34:.16));`,
  roughnessmap_fragment: /* glsl */ `float roughnessFactor=clamp(roughness-cr.w*.5,.3,1.);`,
  normal_fragment_maps: /* glsl */ `{
  vec3 n=rota?nPieza:normalize(texture(marmolRelieve,vQ).rgb*2.-1.);
  normal=normalize(vNormalMatrix*normalize(n+cr.xyz*(rota?.95:.45)));
}`,
  // Un resto de luz tibia entre la piedra y el diente.
  emissivemap_fragment: /* glsl */ `totalEmissiveRadiance+=vec3(1.,.93,.82)*juntoAlDiente*.16;`,
};

const ESMALTE = {
  // Dentina cálida adentro, borde translúcido y, en violeta, lo que se toca.
  map_fragment: /* glsl */ `{
  float s=suave(vQ);
  vec3 nat=mix(vec3(.91,.835,.72),vec3(.945,.925,.885),smoothstep(-1.25,.1,vQ.y));
  float lob=.10*cos(vQ.x*11.5)+.004*s;
  float bor=smoothstep(.45+lob,1.12+lob,vQ.y);
  float lat=smoothstep(.50,.80,abs(vQ.x)-.10*(vQ.y-.6))*smoothstep(-.6,.6,vQ.y);
  nat=mix(nat,vec3(.91,.87,.79),(1.-bor)*smoothstep(-.2,.62,vQ.y)*.38);
  nat=mix(nat,vec3(.60,.70,.80),max(bor*.62,lat*.42));
  nat=mix(nat,vec3(.97,.95,.92),smoothstep(1.10,1.19,vQ.y)*.55);
  nat*=1.+.006*s;
  diffuseColor.rgb*=mix(nat,vec3(.97,.972,.968),blanco);
  float m=max(cara()*toca.y,punta()*toca.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.30,.93),m);
}`,
  // Relieve suave del esmalte: ondas verticales y, muy de cerca, su textura.
  // La pendiente se calcula exacta: sacarla de los píxeles vecinos dejaba una trama.
  normal_fragment_maps: /* glsl */ `{
  float t=clamp((vQ.y+.7)/1.6,0.,1.),s=t*t*(3.-2.*t),ds=6.*t*(1.-t)/1.6;
  float fase=vQ.y*46.+sin(vQ.x*3.)*1.5;
  vec3 g=vec3(-.138*sin(vQ.x*11.5)*s,.012*(1.+cos(vQ.x*11.5))*ds+.0055*cos(fase),0.);
  if(cerca>.01){
    vec3 q=vQ*.4;
    vec2 e=vec2(.008,0.);
    float c=texture(ruido,q).r;
    g+=cerca*vec3(texture(ruido,q+e.xyy).r-c,texture(ruido,q+e.yxy).r-c+.35*cos(vQ.y*70.+suave(vQ)),texture(ruido,q+e.yyx).r-c)*.08;
  }
  vec3 n=normalize(vN);
  normal=normalize(normal-vNormalMatrix*(g-dot(g,n)*n));
  vec3 vv=normalize(vViewPosition);
  float nv=dot(normal,vv);
  normal=normalize(normal+vv*max(0.,.14-nv));
  nonPerturbedNormal=normal;
}`,
  emissivemap_fragment: /* glsl */ `{
  float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);
  totalEmissiveRadiance+=vec3(.85,.92,1.)*fr*.05;
}`,
};

/** Lado del campo de escena/recursos/campo.bin, en puntos. */
const LADO_CAMPO = 64;

/** Viene por canal y como diferencias con el vecino anterior en cada eje: acá se suman. */
function crearCampo(diferencias: Uint8Array<ArrayBuffer>) {
  const puntos = LADO_CAMPO ** 3;
  const datos = new Uint8Array(puntos * 4);
  for (let canal = 0; canal < 4; canal++) {
    const valores = diferencias.subarray(canal * puntos, (canal + 1) * puntos);
    for (const salto of [1, LADO_CAMPO, LADO_CAMPO ** 2]) {
      for (let i = salto; i < puntos; i++) {
        if (i % (salto * LADO_CAMPO) >= salto) valores[i] += valores[i - salto];
      }
    }
    for (let i = 0; i < puntos; i++) datos[i * 4 + canal] = valores[i];
  }
  const textura = new Data3DTexture(datos, LADO_CAMPO, LADO_CAMPO, LADO_CAMPO);
  textura.format = RGBAFormat;
  textura.minFilter = textura.magFilter = LinearFilter;
  textura.wrapS = textura.wrapT = textura.wrapR = ClampToEdgeWrapping;
  textura.needsUpdate = true;
  return textura;
}

function crearGrano(imagen: HTMLImageElement) {
  const textura = new Texture(imagen);
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

function crearRuido() {
  const lado = 48;
  const datos = new Uint8Array(lado ** 3 * 4);
  let semilla = 11;
  for (let i = 0; i < datos.length; i++) {
    semilla = (semilla * 1664525 + 1013904223) >>> 0;
    datos[i] = semilla >>> 24;
  }
  const textura = new Data3DTexture(datos, lado, lado, lado);
  textura.format = RGBAFormat;
  textura.minFilter = textura.magFilter = LinearFilter;
  textura.wrapS = textura.wrapT = textura.wrapR = RepeatWrapping;
  textura.unpackAlignment = 1;
  textura.needsUpdate = true;
  return textura;
}

function crearCubo(caras: HTMLImageElement[]) {
  const textura = new CubeTexture(caras);
  textura.generateMipmaps = true;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

export function crearMateriales({ color, relieve, campo, grano }: Omit<Recursos, "geometria">) {
  /** Los comparten todos los materiales: se cambian una vez por cuadro. */
  const uniformes = {
    campo: { value: crearCampo(campo) },
    grano: { value: crearGrano(grano) },
    ruido: { value: crearRuido() },
    marmolColor: { value: crearCubo(color) },
    marmolRelieve: { value: crearCubo(relieve) },
    /** Cuánto se abrió el mármol. */
    abierto: { value: 0 },
    /** Violeta: x es la punta (resina), y es la cara (porcelana). */
    toca: { value: new Vector2() },
    /** Blanqueamiento, de 0 a 1. */
    blanco: { value: 0 },
    /** La cámara está sobre el esmalte. */
    cerca: { value: 0 },
    /** La lámina: separación del diente, si cubre toda la cara y opacidad. */
    separada: { value: 0 },
    toda: { value: 0 },
    visible: { value: 0 },
  };

  const preparar = (shader: Shader) => {
    Object.assign(shader.uniforms, uniformes);
    insertar(shader, "vertexShader", {
      common: "varying vec3 vQ,vN,vRayo;varying mat3 vNormalMatrix;uniform float separada;",
      begin_vertex:
        "vQ=position;vN=normal;vNormalMatrix=normalMatrix;vRayo=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;",
    });
    insertar(shader, "fragmentShader", { common: COMUN });
  };

  const marmol = new MeshStandardMaterial({
    color: "#d2cfc9",
    roughness: 0.62,
    envMapIntensity: 0.75,
    side: FrontSide,
  });
  marmol.customProgramCacheKey = () => "marmol";
  marmol.onBeforeCompile = (shader) => {
    // Va antes de `preparar`, que pone sus funciones por encima de estas.
    insertar(shader, "fragmentShader", {
      common: MARMOL_COMUN,
      lights_fragment_end: `${LUZ_NEUTRA}reflectedLight.directSpecular=vec3(dot(reflectedLight.directSpecular,vec3(1./3.)));reflectedLight.indirectDiffuse*=tapada;reflectedLight.indirectSpecular*=tapada;reflectedLight.directDiffuse*=mix(1.,tapada,.5);`,
    });
    preparar(shader);
    atenuarAmbiente(shader, 0.36);
    reemplazar(shader, MARMOL);
  };

  /** La sombra del mármol también se abre. */
  const sombraMarmol = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  sombraMarmol.customProgramCacheKey = () => "sombra-marmol";
  sombraMarmol.onBeforeCompile = (shader) => {
    preparar(shader);
    reemplazar(shader, { map_fragment: "if(abre(vQ)<abierto)discard;" });
  };

  const crearEsmalte = () => {
    const esmalte = new MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.9,
      ior: 1.6,
    });
    esmalte.customProgramCacheKey = () => "esmalte";
    esmalte.onBeforeCompile = (shader) => {
      preparar(shader);
      atenuarAmbiente(shader, 0.3);
      insertar(shader, "fragmentShader", {
        // Sombra propia cálida, como la de un diente a contraluz.
        lights_fragment_end: `${SIN_BRILLO_DIRECTO}${LUZ_NEUTRA}{
          float l=dot(reflectedLight.directDiffuse,vec3(.33));
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.25,.18,.12)*smoothstep(.55,.0,l)*.7;
        }`,
      });
      reemplazar(shader, ESMALTE);
    };
    return esmalte;
  };

  /** Resina o porcelana que se apoya sobre el diente. */
  const lamina = new MeshPhysicalMaterial({
    color: "#fbfbfa",
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.9,
    side: DoubleSide,
    transparent: true,
  });
  lamina.customProgramCacheKey = () => "lamina";
  lamina.onBeforeCompile = (shader) => {
    preparar(shader);
    atenuarAmbiente(shader, 0.34);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      "transformed+=normal*.018+vec3(0.,0.,separada);\n#include <project_vertex>",
    );
    insertar(shader, "fragmentShader", { lights_fragment_end: SIN_BRILLO_DIRECTO });
    reemplazar(shader, {
      map_fragment: "if((toda>.5?cara():punta())<.5)discard;diffuseColor.a*=visible;",
    });
  };

  return { uniformes, marmol, sombraMarmol, crearEsmalte, lamina };
}
