import {
  CubeTexture,
  Data3DTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBADepthPacking,
  RGBAFormat,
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
varying vec3 vQ,vN;
uniform vec2 toca;
uniform float blanco,cerca,toda,visible,abierto,tiempo;
uniform highp sampler3D ruido;

float f3(vec3 q){return texture(ruido,q).r*.52+texture(ruido,q*2.03+.3).g*.27+texture(ruido,q*4.1+.7).b*.14+texture(ruido,q*8.3+.1).a*.07;}
float liso(vec3 q){return texture(ruido,q).r*.8+texture(ruido,q*2.03+.3).g*.2;}

// Cuándo se abre cada punto del mármol: primero por las vetas, de arriba hacia abajo.
float abre(vec3 q){
  float v=min(abs(liso(q*.02+.13)-.5)*7.,1.);
  return .62-q.y*.42-max(length(q.xz)-.85,0.)*.55*smoothstep(-1.,.4,q.y)
    +(v*.16+(liso(q*.026+.4)-.5)*.30)*mix(.12,1.,smoothstep(-1.15,-.2,q.y));
}

// Zonas que toca cada tratamiento: la cara del frente (porcelana) o una punta (resina).
float cara(){return smoothstep(.30,.42,vN.z)*smoothstep(-.92,-.86,vQ.y);}
float punta(){return (1.-smoothstep(.70,.73,length((vQ.xy-vec2(.72,1.18))*vec2(1.,.9))+.05*sin(vQ.x*9.+vQ.y*5.)))*smoothstep(-.1,.02,vN.z);}
vec3 arco(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}
`;

const MARMOL = {
  map_fragment: /* glsl */ `
float ap=abre(vQ)-abierto;
if(ap<0.)discard;
vec3 al=pow(texture(marmolColor,vQ).rgb,vec3(2.2));
float ve=smoothstep(.62,.16,al.g);
diffuseColor.rgb=al*1.04;`,
  normal_fragment_maps: /* glsl */ `
normal=normalize(vNormalMatrix*(texture(marmolRelieve,vQ).rgb*2.-1.));
if(!gl_FrontFacing)normal=-normal;`,
  // La luz que sale por el borde de lo que se abre y por las vetas.
  emissivemap_fragment: /* glsl */ `{
  float b=exp(-ap*ap*900.)+.42*exp(-ap*14.);
  b*=smoothstep(0.,.05,abierto);
  vec3 c=mix(vec3(1.),arco(ap*3.2+vQ.y*.35+tiempo*.05),.62);
  if(!gl_FrontFacing){
    totalEmissiveRadiance+=mix(vec3(1.),arco(vQ.x*.28+vQ.y*.32+tiempo*.04),.42)*1.05;
    diffuseColor.rgb*=.15;
  }else{
    float g=ve*exp(-ap*3.2)*smoothstep(0.,.05,abierto);
    totalEmissiveRadiance+=c*b*1.5+mix(vec3(1.),arco(vQ.y*.5+vQ.x*.3+tiempo*.08),.7)*g*1.7;
  }
}`,
};

const ESMALTE = {
  // Dentina cálida adentro, borde translúcido y, en violeta, lo que se toca.
  map_fragment: /* glsl */ `{
  vec3 nat=mix(vec3(.91,.835,.72),vec3(.945,.925,.885),smoothstep(-1.25,.1,vQ.y));
  float lob=.10*cos(vQ.x*11.5)+.05*(f3(vQ*.03)-.5);
  float bor=smoothstep(.45+lob,1.12+lob,vQ.y);
  float lat=smoothstep(.50,.80,abs(vQ.x)-.10*(vQ.y-.6))*smoothstep(-.6,.6,vQ.y);
  nat=mix(nat,vec3(.91,.87,.79),(1.-bor)*smoothstep(-.2,.62,vQ.y)*.38);
  nat=mix(nat,vec3(.60,.70,.80),max(bor*.62,lat*.42));
  nat=mix(nat,vec3(.97,.95,.92),smoothstep(1.10,1.19,vQ.y)*.55);
  nat*=1.+.05*(liso(vec3(vQ.x*.10,vQ.y*.02,vQ.z*.05))-.5);
  nat*=.985+.03*f3(vQ*.03);
  diffuseColor.rgb*=mix(nat,vec3(.97,.972,.968),blanco);
  float m=max(cara()*toca.y,punta()*toca.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.30,.93),m);
}`,
  // Relieve suave del esmalte: ondas verticales y, muy de cerca, su textura.
  normal_fragment_maps: /* glsl */ `{
  float h0=(.5+.5*cos(vQ.x*11.5))*smoothstep(-.7,.9,vQ.y)*.024+(f3(vQ*.06)-.5)*.012
    +sin(vQ.y*46.+sin(vQ.x*3.)*1.5)*.00012
    +cerca*(f3(vQ*.05)*.010+sin(vQ.y*70.+f3(vQ*.03)*9.)*.0004);
  vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
  float hx=dFdx(h0),hy=dFdy(h0);
  vec3 r1=cross(dy,normal),r2=cross(normal,dx);
  float de=dot(dx,r1);
  normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2));
  vec3 vv=normalize(vViewPosition);
  float nv=dot(normal,vv);
  normal=normalize(normal+vv*max(0.,.14-nv));
  nonPerturbedNormal=normal;
}`,
  emissivemap_fragment: /* glsl */ `{
  float a=abierto-abre(vQ);
  float b=exp(-a*a*60.)*step(0.,a)*(1.-smoothstep(1.2,1.5,abierto));
  totalEmissiveRadiance+=vec3(1.,.98,.95)*b*.5;
  float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);
  totalEmissiveRadiance+=vec3(.85,.92,1.)*fr*.05;
}`,
};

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

export function crearMateriales({ color, relieve }: Pick<Recursos, "color" | "relieve">) {
  /** Los comparten todos los materiales: se cambian una vez por cuadro. */
  const uniformes = {
    ruido: { value: crearRuido() },
    marmolColor: { value: crearCubo(color) },
    marmolRelieve: { value: crearCubo(relieve) },
    /** Cuánto se abrió el mármol. */
    abierto: { value: 0 },
    tiempo: { value: 0 },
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
      common: "varying vec3 vQ,vN;uniform float separada;",
      begin_vertex: "vQ=position;vN=normal;",
    });
    insertar(shader, "fragmentShader", { common: COMUN });
  };

  const marmol = new MeshStandardMaterial({
    color: "#f1f0ee",
    roughness: 0.62,
    envMapIntensity: 0.75,
    side: DoubleSide,
  });
  marmol.customProgramCacheKey = () => "marmol";
  marmol.onBeforeCompile = (shader) => {
    preparar(shader);
    insertar(shader, "vertexShader", {
      common: "varying mat3 vNormalMatrix;",
      begin_vertex: "vNormalMatrix=normalMatrix;",
    });
    insertar(shader, "fragmentShader", {
      common: "varying mat3 vNormalMatrix;uniform samplerCube marmolColor,marmolRelieve;",
    });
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
        lights_fragment_end: `${SIN_BRILLO_DIRECTO}{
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
