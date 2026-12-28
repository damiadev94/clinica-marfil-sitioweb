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
  Vector3,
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

/**
 * El pulido: tres pasadas que cruzan la piedra de lado a lado, de arriba hacia abajo.
 * Lo usan los vértices (la forma se alisa) y los píxeles (la superficie toma brillo).
 */
const PULIDO = /* glsl */ `
uniform vec3 pasadas,lado;
uniform float presion,remate;

// x: cuánto está pulido el punto. y: qué tan cerca está del borde que avanza.
vec2 pulir(vec3 q,float borde,float azar){
  float u=dot(q,lado),v=q.y+u*.16+azar*.5;
  float listo=0.,filo=0.;
  for(int i=0;i<3;i++){
    float s=pasadas[i],hacia=i==1?-1.:1.;
    float franja=smoothstep(-borde,borde,v-(i==0?.42:i==1?-.36:-9.));
    float falta=mix(-1.6,1.6,s)-u*hacia+azar;
    float hecho=franja*smoothstep(-borde,borde,falta);
    filo=max(filo,franja*(1.-listo)*exp(-falta*falta*22.));
    listo=max(listo,hecho);
  }
  return vec2(listo,filo);
}
`;

const MARMOL_COMUN = /* glsl */ `
varying vec3 vLisa;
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
vec2 pulida=vec2(0.);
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
if(!rota)pulida=pulir(vQ,.035,suave(vQ)*.05+cr.w*.12);
vec3 al=pow(texture(marmolColor,p).rgb,vec3(2.2));
if(rota)al=mix(al,vec3(.93,.925,.91),.35);
else{
  // Sin pulir, la piedra es opaca y polvorienta; pulida, las vetas se ven con toda su fuerza.
  vec3 aspera=mix(al,vec3(dot(al,vec3(1./3.))),.5)*.5+.27;
  al=mix(aspera*(1.+cr.w*.5),pow(al,vec3(1.5))*.86,pulida.x);
}
diffuseColor.rgb=al*(1.+cr.w*(rota?.34:.16*(1.-pulida.x)));`,
  roughnessmap_fragment: /* glsl */ `float roughnessFactor=rota?clamp(roughness-cr.w*.5,.3,1.):mix(.95,.14,pulida.x);`,
  normal_fragment_maps: /* glsl */ `{
  vec3 n=rota?nPieza:normalize(texture(marmolRelieve,vQ).rgb*2.-1.);
  if(!rota)n=normalize(mix(n,normalize(vLisa),pulida.x*.94));
  normal=normalize(vNormalMatrix*normalize(n+cr.xyz*(rota?.95:mix(1.5,.03,pulida.x))));
}`,
  // Un resto de luz tibia entre la piedra y el diente, el filo de cada pasada y el brillo final.
  emissivemap_fragment: /* glsl */ `totalEmissiveRadiance+=vec3(1.,.93,.82)*juntoAlDiente*.16;
if(!rota){
  float cruza=dot(vQ,lado)*.8+vQ.y*.5-mix(-2.6,2.6,remate);
  float brillo=exp(-cruza*cruza*16.)*pulida.x*step(.001,remate)*step(remate,.999);
  totalEmissiveRadiance+=vec3(1.,.985,.95)*(pulida.y*presion*.55+brillo*.6);
}`,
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
    /** Cuánto avanzó cada pasada del pulido, y hacia dónde queda la derecha de la pantalla. */
    pasadas: { value: new Vector3() },
    lado: { value: new Vector3(1, 0, 0) },
    /** Fuerza de la luz en el filo de la pasada, y avance del brillo final. */
    presion: { value: 0 },
    remate: { value: 0 },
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

  /** Donde ya pasó el pulido, la forma áspera pasa a la lisa (`lisa` y `normalLisa` salen de herramientas/alisar.mjs). */
  const alisar = (shader: Shader) => {
    insertar(shader, "vertexShader", {
      common: `attribute vec3 lisa,normalLisa;varying vec3 vLisa;${PULIDO}`,
      begin_vertex: `{
        float pulida=pulir(position,.12,0.).x;
        transformed=mix(position,lisa,pulida);
        vLisa=normalLisa;
        vRayo=transformed-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
      }`,
    });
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
      common: PULIDO + MARMOL_COMUN,
      lights_fragment_end: `${LUZ_NEUTRA}reflectedLight.directSpecular=vec3(dot(reflectedLight.directSpecular,vec3(1./3.)));reflectedLight.indirectDiffuse*=tapada;reflectedLight.indirectSpecular*=tapada;reflectedLight.directDiffuse*=mix(1.,tapada,.5);`,
    });
    alisar(shader);
    preparar(shader);
    atenuarAmbiente(shader, 0.36);
    reemplazar(shader, MARMOL);
  };

  /** La sombra del mármol también se abre. */
  const sombraMarmol = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  sombraMarmol.customProgramCacheKey = () => "sombra-marmol";
  sombraMarmol.onBeforeCompile = (shader) => {
    alisar(shader);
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
