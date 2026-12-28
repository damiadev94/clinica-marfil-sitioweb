import {
  Color,
  Group,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer,
  type Material,
} from "three";
import { CENTRO_FILA, crearVecinos } from "./dientes";
import { crearApoyo, crearFondo, crearLuces, crearReflejos } from "./estudio";
import { abrirGeometria } from "./geometria";
import { alLugar, alScroll, APERTURA, DERIVA, DUDA, FRASE, INICIO, LARGO, PASADAS, PASOS, PORTADA, QUIEBRES, REMATE, VIDEO } from "./guion";
import { crearMateriales } from "./materiales";
import type { Recursos } from "./recursos";
import { crearScroll, crearSeguidor } from "./ritmo";
import { crearTextos } from "./textos";
import { limitar, mezclar, moverse, paso, suave, tramo } from "./utiles";

const VERTICAL = "(max-width: 819px), (max-aspect-ratio: 1/1)";
/** Lo que ocupa la barra de arriba en celular: la foto empieza debajo. */
const ALTO_BARRA = 68;
const DISTANCIA_CAMARA = 11;
/** Alto del diente en la escena; con esto se pasa de píxeles a zoom. */
const ALTO_DIENTE = 2.55;

/**
 * Medidas de `sonrisa.webp`, el primer cuadro del video, en sus píxeles: el centro de la
 * boca y el diente que seguimos. Si cambia el video, hay que medirlas de nuevo.
 */
const FOTO = { ancho: 2592, alto: 2160, bocaX: 1376, bocaY: 1210, dienteX: 1254, dienteY: 1244, altoDiente: 296 };
/** Cuánto se inclina ese diente en la foto, en radianes. */
const INCLINACION = -0.01;

/**
 * Cuánto más cerca está la foto al abrirse, y cuánto se acerca al cerrarse. Son valores
 * chicos a propósito: más zoom estira la imagen por encima de su tamaño real.
 */
const ABRE = 1.25;
const CIERRA = 0.25;
/** El acercamiento lento mientras corre el video. */
const ACERCA = 0.05;

/** En una pantalla ancha, dónde empieza el video; a la izquierda queda el texto. */
const COLUMNA = 0.42;

const derivar = (y: number) => {
  const i = DERIVA.findIndex(([momento]) => y < momento);
  if (i <= 0) return 0;
  const [[desde, a], [hasta, b]] = [DERIVA[i - 1], DERIVA[i]];
  // Casi pareja, con las puntas apenas redondeadas.
  return mezclar(a, b, mezclar(tramo(y, desde, hasta), paso(y, desde, hasta), 0.35));
};

/** El resorte que devuelve la piedra a su lugar después de cada pasada. */
const RESORTE = { fuerza: 62, freno: 9.5 };
/** Cuánto tiembla la piedra mientras se le saca material: corrimiento y giro. */
const TEMBLOR = { corre: 0.045, gira: 0.026 };
/** El sacudón de cada quiebre: cuánto ladea la piedra y cuánto golpea el piso. */
const SACUDON = { ladea: 1.05, golpea: 2.2 };

/** Sacudida irregular entre -1 y 1: varias ondas que nunca coinciden. */
const sacudir = (tiempo: number, semilla: number) =>
  (Math.sin(tiempo * 67 + semilla) + Math.sin(tiempo * 89 + semilla * 2.3) + Math.sin(tiempo * 43 + semilla * 4.1)) / 3;

export type Escena = {
  /** Dibuja un cuadro en un punto fijo del recorrido. Solo para capturas y pruebas. */
  posar: (pantalla: number) => void;
  /** Salta a un lugar de la página, y corta el scroll suave si venía andando. */
  irA: (pixeles: number) => void;
  desmontar: () => void;
};

export async function montarEscena(
  seccion: HTMLElement,
  recursos: Recursos,
  { quieta = false, senal, alFallar }: { quieta?: boolean; senal: AbortSignal; alFallar: (motivo: unknown) => void },
): Promise<Escena> {
  const buscar = <T extends HTMLElement>(selector: string) => seccion.querySelector<T>(selector)!;
  const raiz = document.documentElement;
  const barra = document.querySelector<HTMLElement>(".barra")!;
  const marco = buscar(".marco");
  const portada = buscar(".portada");
  const frase = buscar(".frase");
  const ayuda = buscar(".ayuda");
  const duda = buscar(".duda");
  const tratamientos = buscar(".tratamientos");
  const natural = buscar(".natural");
  const consulta = buscar(".consulta");
  const turno = buscar(".turno");
  const foto = buscar(".foto");
  const cuadroFoto = buscar(".cuadro");
  const video = buscar<HTMLVideoElement>(".cuadro video");
  const cajas = Object.entries(PASOS).map(([nombre, tramos]) => {
    const caja = buscar(`.${nombre}`);
    const pasos = [...caja.querySelectorAll<HTMLElement>(".paso")];
    return { caja, pasos: pasos.map((elemento, i) => ({ elemento, tramo: tramos[i] })) };
  });

  const hijos = (elemento: HTMLElement) =>
    [...elemento.children].filter((hijo): hijo is HTMLElement => hijo instanceof HTMLElement && !hijo.matches(".fija"));
  const [pregunta, respuesta] = hijos(duda);
  const textos = crearTextos([
    { renglones: [frase], tramo: FRASE },
    { renglones: hijos(portada), tramo: [PORTADA.entra, PORTADA.sale], conHoja: true },
    { renglones: [pregunta], tramo: [DUDA.entra, DUDA.sale] },
    { renglones: [respuesta], tramo: [DUDA.responde, DUDA.sale] },
    ...cajas.flatMap(({ caja, pasos }) => [
      ...pasos.map(({ elemento, tramo }) => ({ renglones: hijos(elemento), tramo })),
      {
        renglones: [...caja.querySelectorAll<HTMLElement>(".guia")],
        tramo: [pasos[0].tramo[0], pasos[pasos.length - 1].tramo[1]] as [number, number],
      },
    ]),
  ]);

  const geometria = await abrirGeometria(recursos.geometria);
  senal.throwIfAborted();

  // ---- escena
  const render = new WebGLRenderer({
    canvas: buscar<HTMLCanvasElement>("canvas"),
    antialias: true,
    powerPreference: "high-performance",
  });
  // Si la placa de video no acepta un material, three.js sigue sin dibujarlo: hay que avisar.
  let materialRoto = false;
  render.debug.onShaderError = (gl, programa, vertices, fragmentos) => {
    materialRoto = true;
    console.warn(gl.getProgramInfoLog(programa), gl.getShaderInfoLog(vertices), gl.getShaderInfoLog(fragmentos));
  };
  render.toneMapping = NeutralToneMapping;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;

  const escena = new Scene();
  const vacio = new Color();
  escena.background = vacio;
  const reflejos = crearReflejos(render);
  escena.environment = reflejos.texture;
  const camara = new PerspectiveCamera(24, 1, 0.5, 80);

  const { uniformes, marmol, sombraMarmol, crearEsmalte, lamina } = crearMateriales(recursos);
  const piedra = new Mesh(geometria.piedra, marmol);
  piedra.customDepthMaterial = sombraMarmol;
  const diente = new Mesh(geometria.diente, crearEsmalte());
  piedra.castShadow = piedra.receiveShadow = true;
  diente.castShadow = diente.receiveShadow = true;
  const cubierta = new Mesh(geometria.diente, lamina);
  cubierta.visible = false;
  const pieza = new Group();
  pieza.add(piedra, diente, cubierta);

  const apoyo = crearApoyo();
  const vecinos = crearVecinos(geometria.vecino, crearEsmalte, apoyo);
  const fondo = crearFondo();
  fondo.material.transparent = false;
  const luces = crearLuces();
  escena.add(pieza, fondo, apoyo, ...vecinos.objetos, ...luces.objetos);

  // ---- medidas: se toman solo cuando algo cambia de tamaño
  const vertical = matchMedia(VERTICAL);
  const conCursor = matchMedia("(hover: hover)");
  const medidas = { ancho: 0, alto: 0, unidad: 1, portada: 0, tratamientos: 0, natural: 0, consulta: 0, turno: 0 };
  let densidad = 2;
  let hayQueMedir = true;
  let tamanoLienzo = "";

  function medir() {
    hayQueMedir = false;
    medidas.ancho = marco.clientWidth;
    medidas.alto = marco.clientHeight;
    // No se usa innerHeight: en el celular cambia cuando la barra del navegador se esconde.
    medidas.unidad = seccion.offsetHeight / LARGO;
    medidas.portada = portada.offsetTop;
    medidas.tratamientos = tratamientos.offsetTop;
    medidas.natural = natural.offsetTop;
    medidas.consulta = consulta.offsetTop;
    medidas.turno = turno.offsetTop;
    const pixeles = Math.min(devicePixelRatio || 1, densidad);
    const tamano = `${medidas.ancho}x${medidas.alto}@${pixeles}`;
    if (tamano === tamanoLienzo) return;
    tamanoLienzo = tamano;
    render.setPixelRatio(pixeles);
    render.setSize(medidas.ancho, medidas.alto, false);
  }
  const observador = new ResizeObserver(() => (hayQueMedir = true));
  for (const elemento of [seccion, marco, portada, tratamientos, natural, consulta, turno]) {
    observador.observe(elemento);
  }

  // ---- entrada: cursor y dedo
  const cursor = { x: 0, y: 0 };
  const cursorSuave = { x: 0, y: 0 };
  let arrastre: number | null = null;
  let velocidad = 0;
  let giroManual = 0;
  let yaGiro = false;
  const escuchar = { signal: senal, passive: true };
  addEventListener(
    "pointermove",
    (evento) => {
      if (evento.pointerType !== "touch") {
        cursor.x = (evento.clientX / innerWidth) * 2 - 1;
        cursor.y = (evento.clientY / innerHeight) * 2 - 1;
      }
      if (arrastre !== null) {
        velocidad += (evento.clientX - arrastre) * 0.0011;
        arrastre = evento.clientX;
      }
    },
    escuchar,
  );
  marco.addEventListener(
    "pointerdown",
    (evento) => {
      if (!(evento.target as Element).closest("a, form")) arrastre = evento.clientX;
    },
    escuchar,
  );
  for (const nombre of ["pointerup", "pointercancel"] as const) {
    addEventListener(nombre, () => (arrastre = null), escuchar);
  }
  raiz.addEventListener("pointerleave", () => (cursor.x = cursor.y = 0), escuchar);

  // ---- fluidez: si el equipo no llega a 38 cuadros por segundo, baja la definición
  let lentos = 0;
  let contados = 0;
  function cuidarFluidez(milisegundos: number) {
    if (milisegundos >= 400) return;
    if (milisegundos > 26) lentos++;
    if (++contados < 60) return;
    if (lentos > 24 && densidad > 1) {
      densidad = Math.max(1, densidad - 0.35);
      hayQueMedir = true;
    }
    lentos = contados = 0;
  }

  // ---- video: arranca en el mismo cuadro que la foto, y la foto vuelve antes de cerrarse.
  // Si el navegador no lo deja andar (por ejemplo, con batería baja), queda la foto.
  video.src = vertical.matches ? "/video/portada-celular.mp4" : "/video/portada.mp4";
  let andando = false;
  video.addEventListener("playing", () => foto.classList.toggle("anda", andando), escuchar);
  function correrVideo(debe: boolean) {
    if (debe === andando) return;
    andando = debe;
    if (debe) {
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      foto.classList.remove("anda");
      video.pause();
    }
  }

  const inicio = performance.now();
  let anterior = 0;
  // Lo que cede la piedra bajo el pulido, y el ritmo al que se la está puliendo.
  const cede = { lugar: 0, velocidad: 0 };
  let pulidoAnterior: number | null = null;
  let ritmo = 0;
  // El temblor, los quiebres de la apertura y el golpe que cada uno da contra el piso.
  let temblor = 0;
  let yAnterior: number | null = null;
  let sacado = 0;
  let quiebres: number | null = null;
  const golpe = { lugar: 0, velocidad: 0 };

  const scroll = quieta ? null : crearScroll();
  const seguirScroll = crearSeguidor();
  const tono = new Color();

  function dibujar(y: number, tiempo: number, dt: number) {
    const { ancho, alto } = medidas;
    const esVertical = vertical.matches;

    // ---- cuánto avanzó cada momento del recorrido
    // Cada pasada arranca trabada y se suelta; la primera es la que más cuesta.
    const pasadas = PASADAS.map(([desde, hasta], i) => suave(Math.pow(tramo(y, desde, hasta), 1.7 - i * 0.3)));
    const pulido = pasadas[0] + pasadas[1] + pasadas[2];
    const remate = paso(y, ...REMATE);
    // La piedra aguanta y se quiebra de golpe. El quiebre corre solo, sin esperar al scroll.
    const apertura = tramo(y, ...APERTURA);
    const saltaron = QUIEBRES.filter(([cuando]) => apertura >= cuando).length;
    const porSacar = saltaron ? QUIEBRES[saltaron - 1][1] : 0;
    sacado = dt > 0 ? porSacar + (sacado - porSacar) * Math.exp(-dt * 7) : porSacar;
    if (Math.abs(sacado - porSacar) < 0.004) sacado = porSacar;
    const abierto = Math.max(sacado, paso(y, 1.72, 1.92));
    // el diente viaja a la sonrisa, la foto se abre desde la boca y se cierra sobre él
    const haciaFoto = moverse(y, 1.85, 2.6);
    const abreFoto = moverse(y, 2.58, 3.2);
    const cierraFoto = moverse(y, 4.1, 4.45);
    const enFoto = haciaFoto * (1 - moverse(y, 4.42, 5.0));
    const seCierra = y > 3.6;
    // duda
    const vuelve = moverse(y, 6.8, 7.6);
    const cerca = moverse(y, 4.85, 5.6) * (1 - vuelve);
    const calma = mezclar(1, 0.55, haciaFoto) * (1 - cerca * 0.92);
    // tratamientos
    const z = Math.max(0, y - 7.6);
    const blanqueamiento = paso(z, 0, 0.55);
    const resina = moverse(z, 0.8, 1.4);
    const porcelana = moverse(z, 1.85, 2.5);
    // fila de dientes
    const saleLamina = paso(y, 10.35, 10.75);
    const enFila = moverse(y, 10.45, 11.35);
    const conVecinos = y > 10.3 && y < 14.6;
    // consulta y turno
    const enConsulta = y > 13.6;
    const dejaFila = moverse(y, 14.0, 14.75);
    const miramos = moverse(y, 14.1, 15.3);
    const probamos = moverse(y, 15.4, 15.95);
    const decidis = moverse(y, 16.4, 16.88);
    const enTurno = moverse(y, 18.0, 18.5);

    // ---- cursor y arrastre
    const seguir = 1 - Math.exp(-dt * 5);
    cursorSuave.x += (cursor.x - cursorSuave.x) * seguir;
    cursorSuave.y += (cursor.y - cursorSuave.y) * seguir;
    if (Math.abs(velocidad) > 0.02) yaGiro = true;
    velocidad *= Math.exp(-dt * 2.6);
    giroManual += velocidad * dt * 30;
    if (arrastre === null) giroManual *= Math.exp(-dt * 0.9);

    // ---- giro de la pieza
    let giro =
      mezclar(mezclar(mezclar(0.34, 0, moverse(y, 1.85, 2.5)), 0.3, vuelve), -0.62, porcelana) -
      resina * (1 - porcelana) * 0.95;
    if (enConsulta) {
      giro = mezclar(-Math.PI * 2, 0.3, miramos) + mezclar(0, -0.88, probamos) + mezclar(0, 0.92, decidis);
    } else if (y > 10.3) {
      giro = mezclar(giro, 0, enFila);
    }
    // Mientras se pule, la piedra casi no gira. Al abrirse toma envión de a poco.
    const alAbrirse =
      mezclar(-Math.PI, 0, moverse(y, APERTURA[0] - 0.02, 1.82)) -
      0.3 * (1 - tramo(y, INICIO, APERTURA[0]));

    // ---- lo que cede la piedra: la empuja la pasada y vuelve sola a su lugar
    const avancePulido = dt > 0 && pulidoAnterior !== null ? (pulido - pulidoAnterior) / dt : 0;
    pulidoAnterior = pulido;
    ritmo += (Math.max(-4, Math.min(4, avancePulido)) - ritmo) * (1 - Math.exp(-dt * 14));
    const activa = pasadas.findIndex((avance) => avance < 1);
    const sentido = activa === 1 ? -1 : 1;
    cede.velocidad += (sentido * ritmo * 0.9 - RESORTE.fuerza * cede.lugar - RESORTE.freno * cede.velocidad) * dt;
    cede.lugar += cede.velocidad * dt;

    // ---- temblor: fricción en lo áspero, tensión antes de cada quiebre y un sacudón al quebrarse
    const recorre = dt > 0 && yAnterior !== null ? limitar(Math.abs(y - yAnterior) / dt / 0.35) : 0;
    yAnterior = y;
    const aspereza = 1 - (0.7 * pulido) / PASADAS.length;
    const desde = saltaron ? QUIEBRES[saltaron - 1][0] : 0;
    const tension =
      apertura > 0 && saltaron < QUIEBRES.length ? tramo(apertura, desde, QUIEBRES[saltaron][0]) * recorre : 0;
    const friccion = limitar(Math.abs(ritmo) / 0.6) * aspereza;
    // La mano no aprieta parejo: por momentos muerde más.
    const muerde = 0.65 + 0.35 * Math.sin(pulido * 19 + Math.sin(pulido * 7) * 2);
    const debeTemblar = Math.max(friccion * muerde, tension * 0.6);
    temblor += (debeTemblar - temblor) * (1 - Math.exp(-dt * (debeTemblar > temblor ? 22 : 4.5)));
    if (dt > 0 && quiebres !== null && quiebres !== saltaron && y < 2) {
      cede.velocidad += SACUDON.ladea * (saltaron % 2 ? 1 : -1);
      golpe.velocidad -= SACUDON.golpea;
      temblor = 1;
    }
    quiebres = saltaron;
    golpe.velocidad += (-520 * golpe.lugar - 17 * golpe.velocidad) * Math.min(dt, 0.02);
    golpe.lugar += golpe.velocidad * Math.min(dt, 0.02);
    const tiembla = temblor * (1 - paso(y, 1.7, 1.95));
    const porMano =
      (giroManual * (1 - cerca) + cursorSuave.x * 0.62 * calma) *
      (1 - (conVecinos ? enFila * (1 - dejaFila) * 0.75 : 0)) *
      (1 - enFoto);
    const vaiven = Math.sin(tiempo * 0.55) * (conCursor.matches ? 0.07 : 0.2) * (1 - cerca) * (1 - enFoto);
    const alEntrar = -1.6 * Math.exp(-tiempo * 1.5);
    // Da una vuelta hacia adelante y queda con la encía arriba, como en la boca.
    const vuelta = Math.PI * (moverse(y, 1.85, 2.42) + moverse(y, 4.43, 5.05));
    pieza.rotation.set(
      cursorSuave.y * 0.1 * calma - cerca * 0.24 + vuelta + sacudir(tiempo, 1) * tiembla * TEMBLOR.gira,
      alAbrirse + giro + porMano + vaiven + alEntrar + cede.lugar * 2.2,
      Math.sin(tiempo * 0.43) * 0.012 - cede.lugar + sacudir(tiempo, 5) * tiembla * TEMBLOR.gira,
    );

    // ---- materiales: mármol que se abre, color de lo que se toca y lámina
    uniformes.abierto.value = mezclar(-0.28, 1.42, abierto);
    uniformes.pasadas.value.set(pasadas[0], pasadas[1], pasadas[2]);
    uniformes.remate.value = remate;
    uniformes.presion.value = 0.4 + 0.6 * limitar(Math.abs(ritmo) / 1.6);
    uniformes.cerca.value = cerca;
    uniformes.blanco.value = blanqueamiento * (1 - resina) * 0.9;
    uniformes.toca.value.set(resina * (1 - porcelana) * 0.34, porcelana * 0.9 * (1 - saleLamina));
    piedra.visible = abierto < 1;

    const esPorcelana = porcelana > 0.02;
    let laminaVisible = esPorcelana ? paso(z, 1.95, 2.3) : resina;
    let separada = esPorcelana ? mezclar(1.0, 0.42, moverse(z, 1.9, 2.7)) : mezclar(0.9, 0.36, moverse(z, 0.85, 1.5));
    if (enConsulta) {
      laminaVisible = probamos * (1 - paso(y, 16.6, 16.95));
      separada = mezclar(mezclar(1.1, 0.012, moverse(y, 15.6, 16.15)), 1.0, decidis);
    } else if (saleLamina > 0) {
      laminaVisible = 1 - saleLamina;
      separada = 0.42 + saleLamina * 0.7;
    }
    uniformes.toda.value = esPorcelana ? 1 : 0;
    uniformes.visible.value = laminaVisible;
    uniformes.separada.value = separada;
    cubierta.visible = laminaVisible > 0.01;

    // ---- la foto se ubica por la sonrisa
    const pisoFoto = esVertical ? medidas.portada - 10 : alto;
    const techoFoto = esVertical ? ALTO_BARRA : 0;
    const altoFoto = pisoFoto - techoFoto;
    const izquierdaFoto = esVertical ? 0 : Math.round(ancho * COLUMNA);
    const anchoFoto = ancho - izquierdaFoto;
    // La foto cubre su lugar, con la boca lo más al centro que se pueda.
    const px = Math.max(anchoFoto / FOTO.ancho, altoFoto / FOTO.alto);
    const correr = (lugar: number, tamano: number, centro: number) =>
      Math.min(0, Math.max(lugar - tamano * px, lugar / 2 - centro * px));
    const fotoX = correr(anchoFoto, FOTO.ancho, FOTO.bocaX);
    const fotoY = correr(altoFoto, FOTO.alto, FOTO.bocaY);
    // Crece y se achica desde el diente, así el 3D y el de la foto no se separan.
    const elegido = {
      x: izquierdaFoto + fotoX + FOTO.dienteX * px,
      y: techoFoto + fotoY + FOTO.dienteY * px,
    };
    const zoomFoto = mezclar(ABRE, 1, abreFoto) + tramo(y, 3.1, 4.3) * ACERCA + cierraFoto * CIERRA;
    const altoElegido = FOTO.altoDiente * px * zoomFoto;
    const lejos =
      Math.hypot(
        Math.max(elegido.x - izquierdaFoto, ancho - elegido.x),
        Math.max(elegido.y - techoFoto, pisoFoto - elegido.y),
      ) * 1.7;
    const radio = seCierra
      ? lejos * Math.pow((altoElegido * 0.54) / lejos, cierraFoto)
      : paso(y, 2.5, 2.64) * altoElegido * 0.9 + Math.pow(tramo(y, 2.62, 3.05), 1.6) * lejos;

    // El diente en 3D nunca convive con la cara: se va cuando solo se ve la boca
    // y vuelve cuando solo se ve un diente.
    const tapados = y > 2.65 && cierraFoto < 0.93;
    pieza.visible = !tapados;

    // ---- altura, apoyos y vecinos
    const salto = Math.sin(Math.PI * moverse(y, 1.42, 1.88)) * 0.2;
    // Se inclina sobre su borde de abajo, así no se hunde en el piso.
    pieza.position.x = cede.lugar * 1.2 + sacudir(tiempo, 9) * tiembla * TEMBLOR.corre;
    pieza.position.y = 1.22 + Math.abs(cede.lugar) * 0.7 +
      Math.abs(sacudir(tiempo, 13)) * tiembla * TEMBLOR.corre * 0.6 + salto + Math.sin(Math.PI * moverse(y, 1.85, 2.45)) * 0.25;
    // En el aire la sombra se agranda y se aclara; al apoyarse se junta y oscurece.
    const tamanoApoyo = mezclar(3.1, 2.1, abierto) * (1 + salto * 0.7);
    apoyo.scale.set(tamanoApoyo, tamanoApoyo * 0.8, 1);
    apoyo.material.opacity = (1 - salto * 1.7) * (1 - enFoto);
    vecinos.mover(y, { tiempo, cursor: cursorSuave.x });

    // ---- fondo: cada acto tiene su luz (perla, marfil, cielo claro y blanco)
    fondo.visible = enFoto < 0.995;
    if (fondo.material.transparent !== enFoto > 0) {
      fondo.material.transparent = enFoto > 0;
      fondo.material.needsUpdate = true;
    }
    fondo.material.opacity = 1 - enFoto;
    vacio.set("#e9ebef").lerp(tono.set("#fff"), enFoto);
    fondo.material.color
      .set("#e9ebef")
      .lerp(tono.set("#efebe2"), paso(y, 6.1, 7.4))
      .lerp(tono.set("#dbe7ef"), paso(y, 10.4, 11.3))
      .lerp(tono.set("#f0eeec"), paso(y, 14.2, 15.2))
      .lerp(tono.set("#f7f7f7"), paso(y, 17.9, 18.6));

    // ---- cámara
    const elevacion =
      mezclar(mezclar(0.05, 0.23, paso(y, 0, 2)), 0.02, enFoto) - cursorSuave.y * 0.05 * calma;
    // Una deriva leve que nunca para: hasta en las pausas, el scroll mueve la mirada.
    const deriva = derivar(y) * (1 - (conVecinos ? enFila * (1 - dejaFila) * 0.45 : 0));
    const azimut = cursorSuave.x * 0.12 * calma + deriva * 0.24;
    camara.position
      .set(
        Math.sin(azimut) * Math.cos(elevacion),
        Math.sin(elevacion),
        Math.cos(azimut) * Math.cos(elevacion),
      )
      .multiplyScalar(DISTANCIA_CAMARA);
    camara.position.y += 1.15;
    camara.lookAt(0, 1.2 + salto * 0.5, 0);
    // El golpe se siente en toda la escena: el piso también se sacude.
    camara.position.y -= golpe.lugar;
    // La derecha de la pantalla, vista desde la pieza: por ahí avanzan las pasadas.
    const angulo = azimut - pieza.rotation.y;
    uniformes.lado.value.set(Math.cos(angulo), 0, -Math.sin(angulo));
    camara.rotateZ(INCLINACION * enFoto);
    camara.aspect = ancho / alto;

    // ---- las tres luces se juntan en blanco cuando el diente queda a la vista
    const juntas = paso(y, 1.05, 2.1);
    luces.abarcar(conVecinos && y > 10.45 ? mezclar(2.6, 5.2, enFila * (1 - dejaFila)) : 2.6);
    luces.ubicar(
      (1.25 + Math.sin(tiempo * 0.4) * 0.08) * (1 - juntas),
      cursorSuave.x * 0.35 * (1 - cerca) + Math.sin(Math.min(1, y / 4) * 6) * 0.25,
      camara.up,
    );
    for (const { luz } of luces.luces) luz.shadow.intensity = 1 - enFoto;
    escena.environmentRotation.y =
      cursorSuave.x * -0.5 * (1 - cerca) +
      (Math.min(y, 2.6) - 2.6) * 0.75 +
      cerca * (0.95 - (y - 5.5) * 0.8);
    render.toneMappingExposure = mezclar(mezclar(1.12, 1.2, juntas), 0.93, cerca);

    // ---- encuadre: alto de la pieza y centro, en píxeles, según el lugar que deja el texto
    const techo = esVertical ? 82 : 74;
    const libre = alto - techo - 8;
    let altoPieza: number;
    let x: number;
    let yCentro: number;
    const fila = () => {
      const altoFila = esVertical
        ? Math.min(ancho * 0.56, (medidas.natural - 100) * 0.62)
        : Math.min(ancho * 0.3, alto * 0.44);
      return {
        alto: altoFila,
        x: ancho / 2 - (CENTRO_FILA * altoFila) / ALTO_DIENTE,
        y: esVertical ? (medidas.natural + 72) / 2 : alto * 0.9 - altoFila / 2,
      };
    };
    if (enConsulta) {
      altoPieza = esVertical
        ? mezclar(Math.max(100, (medidas.consulta - 84) * 0.88), Math.max(84, (medidas.turno - 78) * 0.86), enTurno)
        : mezclar(alto * 0.72, alto * 0.64, enTurno);
      x = ancho * (esVertical ? 0.56 : 0.73);
      yCentro = esVertical
        ? mezclar((medidas.consulta + 70) / 2, (medidas.turno + 68) / 2, enTurno)
        : alto / 2;
      if (dejaFila < 1) {
        const desde = fila();
        altoPieza = mezclar(desde.alto, altoPieza, dejaFila);
        x = mezclar(desde.x, x, dejaFila);
        yCentro = mezclar(desde.y, yCentro, dejaFila);
      }
    } else if (vuelve > 0) {
      altoPieza = esVertical ? Math.max(100, (medidas.tratamientos - 84) * 0.88) : alto * 0.7;
      x = ancho * (esVertical ? 0.56 : 0.73);
      yCentro = esVertical ? (medidas.tratamientos + 70) / 2 : alto / 2;
      if (y > 10.3) {
        const hasta = fila();
        altoPieza = mezclar(altoPieza, hasta.alto, enFila);
        x = mezclar(x, hasta.x, enFila);
        yCentro = mezclar(yCentro, hasta.y, enFila);
      }
    } else {
      altoPieza =
        Math.min(libre * (esVertical ? 0.86 : 0.9), esVertical ? (ancho - 24) * 1.02 : ancho * 0.58) *
        mezclar(esVertical ? 1 : 1.08, 1, paso(y, 0, 1.25));
      x = ancho / 2;
      yCentro = techo + libre * (esVertical ? 0.44 : 0.5);
    }
    // Sobre la foto, el diente ocupa el lugar y el tamaño del que está en la sonrisa.
    if (enFoto > 0) {
      x = mezclar(x, elegido.x, enFoto);
      yCentro = mezclar(yCentro, elegido.y, enFoto);
      altoPieza = Math.exp(mezclar(Math.log(altoPieza), Math.log(altoElegido), enFoto));
    }
    // De cerca, el esmalte llena la pantalla.
    const lleno = Math.max(ancho / 0.27, alto / 0.42);
    const altoFinal = altoPieza * Math.pow(lleno / altoPieza, cerca) * (1 + deriva * 0.06);
    const alCentro = Math.sqrt(tramo(altoFinal, altoPieza, lleno));
    x = mezclar(x, ancho / 2, alCentro);
    yCentro = mezclar(yCentro, alto / 2, alCentro);

    const altoReal =
      (ALTO_DIENTE / (2 * Math.tan((camara.fov * Math.PI) / 360) * DISTANCIA_CAMARA)) * alto;
    camara.zoom = altoFinal / altoReal;
    camara.setViewOffset(ancho, alto, ancho / 2 - x, alto / 2 - yCentro, ancho, alto);
    camara.updateProjectionMatrix();
    render.render(escena, camara);
    if (materialRoto) throw new Error("La placa de video no aceptó un material");

    // ---- textos
    // En vertical la hoja baja entera, cuando el final de la foto ya no se ve.
    const bajaHoja = esVertical ? paso(y, PORTADA.sale - 0.05, PORTADA.sale + 0.4) : 0;
    const portadaVisible = 1 - (esVertical ? bajaHoja : tramo(y, PORTADA.sale - 0.01, PORTADA.sale));
    portada.style.visibility = portadaVisible ? "visible" : "hidden";
    portada.style.transform = bajaHoja ? `translateY(${bajaHoja * (alto - medidas.portada + 30)}px)` : "";
    portada.classList.toggle("entra", y > PORTADA.entra);
    marco.style.setProperty("--franja", String(paso(y, 2.66, 3.1) - bajaHoja));
    portada.style.setProperty("--hoja", String(1 - paso(y, 2.66, 3.1)));
    ayuda.classList.toggle("entra", !yaGiro && tiempo > 1.6 && y < FRASE[1]);
    textos.mover(alScroll(y), esVertical);
    for (const { caja, pasos } of cajas) {
      let alguno = false;
      for (const { elemento, tramo: [entra, sale] } of pasos) {
        const activo = y >= entra && y < sale;
        elemento.classList.toggle("entra", activo);
        alguno ||= activo;
      }
      caja.classList.toggle("entra", alguno);
    }
    barra.classList.toggle("sin-boton", (y > PORTADA.entra - 0.05 && portadaVisible > 0) || y > 18.2);

    // ---- foto: sigue el mismo alejamiento, de los dientes a la cara
    const fotoVisible = y > 2.5 && y < 4.6 ? 1 - tramo(y, 4.43, 4.53) : 0;
    foto.style.visibility = fotoVisible > 0 ? "visible" : "hidden";
    if (fotoVisible > 0) {
      const cx = elegido.x - izquierdaFoto;
      const cy = elegido.y - techoFoto;
      const mascara = `radial-gradient(circle at ${cx}px ${cy}px,#000 ${radio * 0.62}px,transparent ${radio}px)`;
      foto.style.opacity = String(fotoVisible);
      foto.style.maskImage = mascara;
      foto.style.setProperty("-webkit-mask-image", mascara);
      foto.style.left = `${izquierdaFoto}px`;
      foto.style.top = `${techoFoto}px`;
      foto.style.width = `${anchoFoto}px`;
      foto.style.height = `${altoFoto}px`;
      cuadroFoto.style.width = `${FOTO.ancho * px}px`;
      cuadroFoto.style.height = `${FOTO.alto * px}px`;
      cuadroFoto.style.transform = `translate(${fotoX}px, ${fotoY}px) scale(${zoomFoto})`;
    }
    correrVideo(y > VIDEO.arranca && y < VIDEO.para);
    raiz.classList.add("lista");
  }

  function cuadro() {
    const ahora = performance.now();
    const pasaron = ahora - anterior;
    const dt = Math.min(0.05, pasaron / 1000);
    anterior = ahora;
    cuidarFluidez(pasaron);
    scroll?.raf(ahora);

    const { top, bottom } = seccion.getBoundingClientRect();
    if (bottom <= 0) {
      barra.classList.remove("sin-boton");
      return;
    }
    if (hayQueMedir) medir();
    const destino = Math.max(0, Math.min(LARGO, -top / medidas.unidad));
    dibujar(alLugar(seguirScroll(destino, dt)), (ahora - inicio) / 1000, dt);
  }

  if (!quieta) {
    render.setAnimationLoop(() => {
      try {
        cuadro();
      } catch (motivo) {
        alFallar(motivo);
      }
    });
  }

  return {
    posar(pantalla) {
      medir();
      dibujar(pantalla, 9, 0);
    },
    irA(pixeles) {
      if (scroll) scroll.scrollTo(pixeles, { immediate: true, force: true });
      else scrollTo({ top: pixeles, behavior: "instant" });
    },
    desmontar() {
      scroll?.destroy();
      textos.soltar();
      render.setAnimationLoop(null);
      observador.disconnect();
      correrVideo(false);
      video.removeAttribute("src");
      video.load();
      for (const elemento of [marco, portada, foto, cuadroFoto]) elemento.removeAttribute("style");
      barra.classList.remove("sin-boton");
      escena.traverse((objeto) => {
        if (!(objeto instanceof Mesh)) return;
        objeto.geometry.dispose();
        for (const material of [objeto.material].flat() as Material[]) {
          if ("map" in material && material.map instanceof Texture) material.map.dispose();
          material.dispose();
        }
      });
      for (const { luz } of luces.luces) luz.dispose();
      sombraMarmol.dispose();
      for (const { value } of Object.values(uniformes)) if (value instanceof Texture) value.dispose();
      reflejos.dispose();
      render.dispose();
    },
  };
}
