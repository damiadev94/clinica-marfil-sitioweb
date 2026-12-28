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
import { ANCHO_FILA, CENTRO_FILA, crearVecinos } from "./dientes";
import { CORAL, crearApoyo, crearFondo, crearLuces, crearReflejos } from "./estudio";
import { abrirGeometria } from "./geometria";
import {
  alLugar,
  alScroll,
  APERTURA,
  CONSULTA,
  DUDA,
  ESCRITO,
  INICIO,
  LARGO,
  NATURAL,
  OSCUROS,
  PASADAS,
  PROMESA,
  QUIEBRES,
  REMATE,
  RESPUESTA,
  SONRISA,
  TRATAMIENTOS,
  TURNO,
  type Tramo,
} from "./guion";
import { crearMateriales } from "./materiales";
import type { Recursos } from "./recursos";
import { crearScroll, crearSeguidor } from "./ritmo";
import { crearTextos, type Texto } from "./textos";
import { limitar, mezclar, moverse, paso, suave, tramo } from "./utiles";

const VERTICAL = "(max-width: 819px) and (max-aspect-ratio: 5/4), (max-aspect-ratio: 1/1)";
/** Lo que ocupa la barra de arriba en celular: la foto empieza debajo. */
const ALTO_BARRA = 68;
const DISTANCIA_CAMARA = 11;
/** Fuerza de cada una de las tres luces. */
const LUZ_DIRECTA = 2.7;
/** Alto del diente en la escena; con esto se pasa de píxeles a zoom. */
const ALTO_DIENTE = 2.55;

/**
 * Medidas de `sonrisa.webp`, el primer cuadro del video, en píxeles del original en 4K: el
 * centro de la boca y el diente que seguimos. Si cambia el video, hay que medirlas de nuevo.
 */
const FOTO = { ancho: 3840, alto: 2160, bocaX: 2040, bocaY: 1210, dienteX: 1918, dienteY: 1244, altoDiente: 296 };
/** Cuánto se inclina ese diente en la foto, en radianes. */
const INCLINACION = -0.01;

/** Cuánto más cerca está la foto al abrirse. Es chico a propósito: más zoom estira la imagen. */
const ABRE = 1.25;
/** El acercamiento lento mientras corre el video. */
const ACERCA = 0.05;

/** En una pantalla ancha, dónde queda el video cuando deja lugar al título. */
const COLUMNA = 0.42;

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
  const respuesta = buscar(".respuesta");
  const notar = buscar(".notar");
  const escrito = buscar(".escrito");
  const tratamientos = buscar(".tratamientos");
  const natural = buscar(".natural");
  const consulta = buscar(".consulta");
  const turno = buscar(".turno");
  const foto = buscar(".foto");
  const cuadroFoto = buscar(".cuadro");
  const fondos = {
    duda: buscar(".fondo-duda"),
    tratamientos: buscar(".fondo-tratamientos"),
    natural: buscar(".fondo-natural"),
    turno: buscar(".fondo-turno"),
  };
  const paneles = [...fondos.tratamientos.children] as HTMLElement[];
  const todos = (raizDe: HTMLElement, selector: string) => [...raizDe.querySelectorAll<HTMLElement>(selector)];
  const pasos = todos(tratamientos, ".paso");
  const hojas = todos(consulta, ".hoja");
  const acercar = todos(consulta, ".toma");
  const renglones = todos(escrito, "dl > div");
  const pasoTurno = todos(turno, ".paso")[0];

  const hijos = (elemento: HTMLElement) =>
    [...elemento.children].filter((hijo): hijo is HTMLElement => hijo instanceof HTMLElement && !hijo.matches(".fija"));
  /** Un título entra palabra por palabra; lo que sigue, de a un bloque. */
  const titulo = (elemento: HTMLElement) => todos(elemento, ".palabra");
  const enRenglones = (elemento: HTMLElement) => todos(elemento, ".renglon").map(titulo);
  const [limarA, limarB] = enRenglones(duda);
  const [dependeA, dependeB] = enRenglones(respuesta);
  const [notarA, notarB] = enRenglones(notar);
  const [precioA, precioB] = enRenglones(todos(consulta, ".precio")[0]);
  const [tituloPortada, ...restoPortada] = hijos(portada);
  const [tituloNatural, ...restoNatural] = hijos(natural);
  const [tituloTurno, ...restoTurno] = hijos(pasoTurno);
  const despues = ([entra, sale]: Tramo, cuanto: number): Tramo => [entra + cuanto, sale];
  const listaDeTextos: Texto[] = [
    { piezas: titulo(tituloPortada), tramo: PROMESA.textos, va: { x: -0.12 }, escalon: 0.1 },
    { piezas: restoPortada, tramo: PROMESA.textos, va: { y: 70 }, escalon: 0.08 },
    { piezas: titulo(frase), tramo: SONRISA.textos, viene: { x: -0.1, y: 30 }, va: { y: -90 }, escalon: 0.07 },
    // Los dos renglones de la pregunta llegan de lados opuestos y se van con el acercamiento.
    { piezas: limarA, tramo: DUDA.pregunta, viene: { x: -0.3 }, va: { x: -0.14, y: 40 }, escalon: 0.05 },
    { piezas: limarB, tramo: despues(DUDA.pregunta, 0.12), viene: { x: 0.3 }, va: { x: 0.14, y: 40 }, escalon: 0.05 },
    { piezas: dependeA, tramo: RESPUESTA.textos, viene: { y: 110 }, va: { y: -90 }, escalon: 0.06 },
    { piezas: dependeB, tramo: despues(RESPUESTA.textos, 0.14), viene: { y: 110 }, va: { y: -90 }, escalon: 0.06 },
    { piezas: todos(tratamientos, ".guia"), tramo: [TRATAMIENTOS.textos[0][0] + 0.3, TRATAMIENTOS.textos[2][1]] },
    ...pasos.flatMap((elemento, i): Texto[] => {
      const [nombre, grande, detalle] = hijos(elemento);
      const entre = TRATAMIENTOS.textos[i];
      // El primero llega desde abajo, con el fondo; los otros, desde el costado.
      const viene = i ? { x: 0.16 } : { y: 90 };
      const va = i < 2 ? { x: -0.12 } : { y: 70 };
      return [
        { piezas: [nombre], tramo: entre, viene, va },
        { piezas: titulo(grande), tramo: despues(entre, 0.06), viene, va, escalon: 0.08 },
        { piezas: [detalle], tramo: despues(entre, 0.25), viene: { y: 50 }, va },
      ];
    }),
    // Cae con el fondo, palabra por palabra.
    { piezas: notarA, tramo: NATURAL.pregunta, viene: { y: -160 }, va: { x: -0.2 }, escalon: 0.07 },
    { piezas: notarB, tramo: despues(NATURAL.pregunta, 0.16), viene: { y: -160 }, va: { x: 0.2 } },
    { piezas: titulo(tituloNatural), tramo: NATURAL.textos, viene: { y: 80 }, va: { y: -70 }, escalon: 0.08 },
    { piezas: restoNatural, tramo: despues(NATURAL.textos, 0.4), viene: { y: 46 }, va: { y: -50 } },
    // Llega de costado, con el fondo.
    { piezas: precioA, tramo: CONSULTA.pregunta, viene: { x: 0.35 }, va: { y: -110 }, escalon: 0.05 },
    { piezas: precioB, tramo: despues(CONSULTA.pregunta, 0.1), viene: { x: 0.5 }, va: { y: -110 }, escalon: 0.05 },
    ...hojas.map((hoja, i): Texto => ({
      piezas: hijos(todos(hoja, ".paso")[0]),
      tramo: [CONSULTA.hojas[i][0] + 0.38, (CONSULTA.hojas[i + 1] ?? ESCRITO.sube)[0] + 0.55],
      viene: { x: i % 2 ? 0.07 : -0.07, y: 30 },
      va: { y: -50 },
      escalon: 0.09,
    })),
    { piezas: titulo(todos(escrito, "h2")[0]), tramo: ESCRITO.textos, viene: { y: 100 }, va: { y: -80 }, escalon: 0.06 },
    ...renglones.flatMap((renglon, i): Texto[] => {
      const entre: Tramo = [ESCRITO.renglones + i * ESCRITO.escalon, ESCRITO.textos[1]];
      const [dato, valor] = hijos(renglon);
      return [
        { piezas: [dato], tramo: entre, viene: { y: 24 }, va: { y: -40 } },
        { piezas: [valor], tramo: despues(entre, 0.08), viene: { x: 0.07 }, va: { y: -40 } },
      ];
    }),
    {
      piezas: todos(escrito, ".nota"),
      tramo: [ESCRITO.renglones + renglones.length * ESCRITO.escalon, ESCRITO.textos[1]],
      viene: { y: 24 },
      va: { y: -40 },
    },
    { piezas: titulo(tituloTurno), tramo: TURNO.textos, viene: { y: 80 }, escalon: 0.05 },
    { piezas: restoTurno, tramo: despues(TURNO.textos, 0.3), viene: { y: 60 }, escalon: 0.1 },
  ];
  const textos = crearTextos(listaDeTextos);

  const geometria = await abrirGeometria(recursos.geometria);
  senal.throwIfAborted();

  // ---- escena
  const canvas = buscar<HTMLCanvasElement>("canvas");
  const render = new WebGLRenderer({
    canvas,
    antialias: true,
    // Después de la piedra, el diente pasa por delante de los fondos de la página.
    alpha: true,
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
  const medidas = { ancho: 0, alto: 0, unidad: 1, portada: 0, frase: 0, turno: 0, pasos: [0, 0, 0], natural: 0 };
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
    medidas.frase = frase.offsetTop;
    medidas.turno = turno.offsetTop;
    // Dónde termina cada texto: en vertical, el diente va debajo.
    medidas.pasos = pasos.map((elemento) => elemento.offsetTop + elemento.offsetHeight);
    medidas.natural = natural.offsetTop + natural.offsetHeight;
    const pixeles = Math.min(devicePixelRatio || 1, densidad);
    const tamano = `${medidas.ancho}x${medidas.alto}@${pixeles}`;
    if (tamano === tamanoLienzo) return;
    tamanoLienzo = tamano;
    render.setPixelRatio(pixeles);
    render.setSize(medidas.ancho, medidas.alto, false);
  }
  const observador = new ResizeObserver(() => (hayQueMedir = true));
  for (const elemento of [seccion, marco, portada, frase, ...pasos, natural, turno]) {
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

  // ---- videos: cada uno corre solo mientras se ve, y se baja un poco antes. Si el navegador no
  // lo deja andar (por ejemplo, con batería baja), queda la foto.
  const videos = todos(marco, "video").map((elemento, i) => {
    const video = elemento as HTMLVideoElement;
    const caja = video.parentElement!;
    const [desde, hasta] =
      i === 0
        ? [SONRISA.abre[0] + 0.27, DUDA.sube[1]]
        : [CONSULTA.hojas[i - 1][0], (CONSULTA.hojas[i] ?? ESCRITO.sube)[1]];
    let andando = false;
    video.addEventListener("playing", () => caja.classList.toggle("anda", andando), escuchar);
    return {
      mover(y: number) {
        if (!video.src && y > desde - 5 && y < hasta + 5) video.src = video.dataset.video!;
        const debe = y > desde && y < hasta;
        if (debe === andando) return;
        andando = debe;
        if (debe) {
          video.currentTime = 0;
          video.play().catch(() => {});
        } else {
          caja.classList.remove("anda");
          video.pause();
        }
      },
      soltar() {
        andando = false;
        caja.classList.remove("anda");
        video.pause();
        video.removeAttribute("src");
        video.load();
      },
    };
  });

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

  /** Pone la cámara para que la pieza mida `altoPieza` píxeles, con el centro en (x, yCentro). */
  function encuadrar(x: number, yCentro: number, altoPieza: number, azimut: number, elevacion: number, mira = 1.2) {
    const { ancho, alto } = medidas;
    camara.position
      .set(
        Math.sin(azimut) * Math.cos(elevacion),
        Math.sin(elevacion),
        Math.cos(azimut) * Math.cos(elevacion),
      )
      .multiplyScalar(DISTANCIA_CAMARA);
    camara.position.y += 1.15;
    camara.lookAt(0, mira, 0);
    camara.aspect = ancho / alto;
    const altoReal = (ALTO_DIENTE / (2 * Math.tan((camara.fov * Math.PI) / 360) * DISTANCIA_CAMARA)) * alto;
    camara.zoom = altoPieza / altoReal;
    camara.setViewOffset(ancho, alto, ancho / 2 - x, alto / 2 - yCentro, ancho, alto);
    camara.updateProjectionMatrix();
  }

  function dibujar(y: number, tiempo: number, dt: number) {
    // ---- cursor y arrastre
    const seguir = 1 - Math.exp(-dt * 5);
    cursorSuave.x += (cursor.x - cursorSuave.x) * seguir;
    cursorSuave.y += (cursor.y - cursorSuave.y) * seguir;
    if (Math.abs(velocidad) > 0.02) yaGiro = true;
    velocidad *= Math.exp(-dt * 2.6);
    giroManual += velocidad * dt * 30;
    if (arrastre === null) giroManual *= Math.exp(-dt * 0.9);

    // ---- lienzo: opaco con la piedra, y después transparente, entre el fondo y el texto
    const capa =
      y < SONRISA.tapa ? 1 : y < TRATAMIENTOS.sube[0] ? 5 : y < NATURAL.baja[1] ? 8 : y < TURNO.baja[0] ? 11 : 15;
    canvas.style.zIndex = String(capa);
    if (y < 3.3 || (y > SONRISA.abre[0] && y < DUDA.sube[1])) dibujarFoto(y);
    foto.style.visibility = y > 2.5 && y < DUDA.sube[1] ? "visible" : "hidden";
    if (y < SONRISA.tapa) dibujarPiedra(y, tiempo, dt);
    else dibujarDiente(y, tiempo);

    moverFondos(y);
    moverPagina(y, tiempo);
    for (const video of videos) video.mover(y);
    raiz.classList.add("lista");
  }

  // ---------- 1 y 2. la piedra se pule, se abre, y el diente viaja a la sonrisa

  function dibujarPiedra(y: number, tiempo: number, dt: number) {
    const { ancho, alto } = medidas;
    const esVertical = vertical.matches;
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
    const haciaFoto = moverse(y, ...SONRISA.viaja);
    const calma = mezclar(1, 0.55, haciaFoto);

    // Mientras se pule, la piedra casi no gira. Al abrirse toma envión de a poco.
    const giro =
      mezclar(0.34, 0, moverse(y, 1.85, 2.5)) +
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
    const porMano = (giroManual + cursorSuave.x * 0.62 * calma) * (1 - haciaFoto);
    const vaiven = Math.sin(tiempo * 0.55) * (conCursor.matches ? 0.07 : 0.2) * (1 - haciaFoto);
    const alEntrar = -1.6 * Math.exp(-tiempo * 1.5);
    // Da una vuelta hacia adelante y queda con la encía arriba, como en la boca.
    const vuelta = Math.PI * moverse(y, 1.85, 2.42);
    pieza.rotation.set(
      cursorSuave.y * 0.1 * calma + vuelta + sacudir(tiempo, 1) * tiembla * TEMBLOR.gira,
      giro + porMano + vaiven + alEntrar + cede.lugar * 2.2,
      Math.sin(tiempo * 0.43) * 0.012 - cede.lugar + sacudir(tiempo, 5) * tiembla * TEMBLOR.gira,
    );

    // ---- materiales: el mármol que se abre
    uniformes.abierto.value = mezclar(-0.28, 1.42, abierto);
    uniformes.pasadas.value.set(pasadas[0], pasadas[1], pasadas[2]);
    uniformes.remate.value = remate;
    uniformes.presion.value = 0.4 + 0.6 * limitar(Math.abs(ritmo) / 1.6);
    uniformes.blanco.value = 0;
    uniformes.toca.value.set(0, 0);
    piedra.visible = abierto < 1;
    cubierta.visible = false;
    vecinos.mover(false, { tiempo, cursor: 0 });

    // ---- altura y apoyo
    const salto = Math.sin(Math.PI * moverse(y, 1.42, 1.88)) * 0.2;
    // Se inclina sobre su borde de abajo, así no se hunde en el piso.
    pieza.position.x = cede.lugar * 1.2 + sacudir(tiempo, 9) * tiembla * TEMBLOR.corre;
    pieza.position.y = 1.22 + Math.abs(cede.lugar) * 0.7 +
      Math.abs(sacudir(tiempo, 13)) * tiembla * TEMBLOR.corre * 0.6 + salto + Math.sin(Math.PI * moverse(y, 1.85, 2.45)) * 0.25;
    // En el aire la sombra se agranda y se aclara; al apoyarse se junta y oscurece.
    const tamanoApoyo = mezclar(3.1, 2.1, abierto) * (1 + salto * 0.7);
    apoyo.visible = true;
    apoyo.scale.set(tamanoApoyo, tamanoApoyo * 0.8, 1);
    apoyo.material.opacity = (1 - salto * 1.7) * (1 - haciaFoto);

    // ---- fondo: coral con luz, y coral pleno cuando llega a la foto
    escena.background = vacio;
    fondo.visible = haciaFoto < 0.995;
    if (fondo.material.transparent !== haciaFoto > 0) {
      fondo.material.transparent = haciaFoto > 0;
      fondo.material.needsUpdate = true;
    }
    fondo.material.opacity = 1 - haciaFoto;
    vacio.set(CORAL);

    // ---- encuadre: primero sola y grande; después, el lugar y el tamaño del diente de la sonrisa
    const techo = esVertical ? 82 : 74;
    // Al principio comparte la pantalla con el título; cuando se abre, pasa al centro y crece.
    const centra = moverse(y, ...PROMESA.centra);
    const libre = mezclar(esVertical ? medidas.portada : alto, alto, esVertical ? centra : 0) - techo - 8;
    const propio =
      Math.min(libre * (esVertical ? 0.88 : 0.9), esVertical ? (ancho - 24) * 1.02 : ancho * mezclar(0.44, 0.58, centra));
    const lugarX = ancho * (esVertical ? 0.5 : mezclar(0.74, 0.5, centra));
    const elevacion =
      mezclar(mezclar(0.05, 0.23, paso(y, 0, 2)), 0.02, haciaFoto) - cursorSuave.y * 0.05 * calma;
    const azimut = cursorSuave.x * 0.12 * calma;
    encuadrar(
      mezclar(lugarX, lugarFoto.x, haciaFoto),
      mezclar(techo + libre * (esVertical ? 0.44 : 0.5), lugarFoto.y, haciaFoto),
      Math.exp(mezclar(Math.log(propio), Math.log(lugarFoto.alto), haciaFoto)),
      azimut,
      elevacion,
      1.2 + salto * 0.5,
    );
    // El golpe se siente en toda la escena: el piso también se sacude.
    camara.position.y -= golpe.lugar;
    camara.rotateZ(INCLINACION * haciaFoto);
    // La derecha de la pantalla, vista desde la pieza: por ahí avanzan las pasadas.
    const angulo = azimut - pieza.rotation.y;
    uniformes.lado.value.set(Math.cos(angulo), 0, -Math.sin(angulo));

    // ---- las tres luces se juntan en blanco cuando el diente queda a la vista
    const juntas = paso(y, 1.05, 2.1);
    luces.abarcar(2.6);
    luces.ubicar(
      (1.25 + Math.sin(tiempo * 0.4) * 0.08) * (1 - juntas),
      cursorSuave.x * 0.35 + Math.sin(Math.min(1, y / 4) * 6) * 0.25,
      camara.up,
    );
    alumbrar(1, 1, 1 - haciaFoto);
    escena.environmentRotation.y = cursorSuave.x * -0.5 + (Math.min(y, 2.6) - 2.6) * 0.75;
    render.toneMappingExposure = mezclar(1.12, 1.2, juntas);
    pintar();
  }

  function alumbrar(ambiente: number, directa: number, sombra: number) {
    escena.environmentIntensity = ambiente;
    for (const { luz } of luces.luces) {
      luz.intensity = LUZ_DIRECTA * directa;
      luz.shadow.intensity = sombra;
    }
  }

  function pintar() {
    render.render(escena, camara);
    if (materialRoto) throw new Error("La placa de video no aceptó un material");
  }

  // ---------- 3 a 8. el diente, sobre los fondos de la página

  type Toma = {
    x: number;
    y: number;
    alto: number;
    giro: number;
    ladeo?: number;
    ambiente?: number;
    directa?: number;
    apoyo?: number;
    /** El pedazo de pantalla donde se ve: [desde, ancho]. */
    ventana?: [number, number];
  };

  function tomar({ x, y, alto, giro, ladeo = 0, ambiente = 1, directa = 1, apoyo: conApoyo = 0, ventana }: Toma, tiempo: number) {
    const porMano = giroManual + cursorSuave.x * 0.3;
    const vaiven = Math.sin(tiempo * 0.55) * (conCursor.matches ? 0.04 : 0.1);
    pieza.position.set(0, 1.22, 0);
    pieza.rotation.set(cursorSuave.y * 0.08, giro + porMano + vaiven, ladeo);
    apoyo.visible = conApoyo > 0;
    apoyo.scale.set(2.1, 1.7, 1);
    apoyo.material.opacity = conApoyo;
    encuadrar(x, y, alto, cursorSuave.x * 0.08, 0.1 - cursorSuave.y * 0.04);
    alumbrar(ambiente, directa, 1);
    if (ventana) render.setScissor(ventana[0], 0, Math.max(0, ventana[1]), medidas.alto);
    render.setScissorTest(!!ventana);
    pintar();
    render.setScissorTest(false);
  }

  let limpio = false;
  function dibujarDiente(y: number, tiempo: number) {
    const { ancho, alto } = medidas;
    const esVertical = vertical.matches;
    const enDuda = y > DUDA.baja[0] && y < RESPUESTA.blanco[1];
    const enTratamientos = y > TRATAMIENTOS.sube[0] && y < NATURAL.baja[1];
    const enNatural = y > NATURAL.pasa[0] && y < CONSULTA.entra[1];
    const enTurno = y > TURNO.baja[0];
    const hayAlgo = enDuda || enTratamientos || enNatural || enTurno;
    if (!hayAlgo && limpio) return;

    render.setScissorTest(false);
    render.setClearColor(0x000000, 0);
    render.clear();
    limpio = !hayAlgo;
    if (!hayAlgo) return;

    escena.background = null;
    fondo.visible = piedra.visible = cubierta.visible = false;
    vecinos.mover(enNatural && !enTratamientos, { tiempo, cursor: cursorSuave.x });
    uniformes.blanco.value = 0;
    uniformes.toca.value.set(0, 0);
    luces.abarcar(enNatural ? 5.2 : 2.6);
    luces.ubicar(0, cursorSuave.x * 0.35, camara.up);
    escena.environmentRotation.y = cursorSuave.x * -0.5;
    render.toneMappingExposure = 1.2;
    render.autoClear = false;

    if (enDuda) {
      const baja = moverse(y, ...DUDA.baja);
      const luz = paso(y, ...DUDA.aclara);
      // El acercamiento arranca despacio y se come la pantalla.
      const adentro = tramo(y, ...DUDA.atraviesa) ** 2.2;
      const altoPieza = alto * (esVertical ? 0.42 : 0.72);
      uniformes.cerca.value = adentro;
      const cae = -altoPieza * 0.6 + baja * (altoPieza * 0.6 + alto * (esVertical ? 0.335 : 0.13));
      tomar(
        {
          x: ancho / 2,
          y: mezclar(cae, alto / 2, adentro),
          alto: altoPieza * Math.exp(adentro * Math.log((Math.max(ancho * 2, alto) * 2.6) / altoPieza)),
          giro: mezclar(-1.15, 0, luz) + adentro * 0.12,
          ladeo: Math.PI,
          ambiente: mezclar(0.45, 1.05, luz),
          directa: mezclar(0.4, 1.1, luz),
        },
        tiempo,
      );
      uniformes.cerca.value = 0;
    }

    if (enTratamientos) {
      const sube = (1 - moverse(y, ...TRATAMIENTOS.sube)) * alto;
      const costado = correTratamientos(y);
      const vida = (i: number) => tramo(y, TRATAMIENTOS.textos[i][0] - 0.4, TRATAMIENTOS.textos[i][1] + 0.3);
      /** En vertical el diente va debajo de su texto y se sale por abajo de la pantalla. */
      const debajo = (i: number, altoPieza: number) => medidas.pasos[i] + 28 + altoPieza / 2;
      const ventana = (i: number): [number, number] => {
        const desde = Math.max(0, Math.round((i - costado) * ancho));
        return [desde, Math.min(ancho, Math.round((i + 1 - costado) * ancho)) - desde];
      };
      const seVe = (i: number) => Math.abs(i - costado) < 0.999;

      if (seVe(0)) {
        const altoPieza = alto * (esVertical ? 0.62 : 1.08);
        uniformes.blanco.value = paso(y, TRATAMIENTOS.sube[1] - 0.3, TRATAMIENTOS.sube[1] + 0.8) * 0.9;
        tomar(
          {
            x: ancho * ((esVertical ? 0.74 : 0.76) - costado),
            y: (esVertical ? debajo(0, altoPieza) : alto * 0.78) + sube + alto * mezclar(0.12, -0.08, vida(0)),
            alto: altoPieza,
            giro: 0.12,
            ladeo: mezclar(0.24, -0.14, vida(0)),
            ventana: ventana(0),
          },
          tiempo,
        );
        uniformes.blanco.value = 0;
      }
      if (seVe(1)) {
        const r = moverse(y, ...TRATAMIENTOS.resina);
        const altoPieza = alto * (esVertical ? 0.56 : 0.88);
        uniformes.toca.value.set(r * 0.34, 0);
        uniformes.toda.value = 0;
        uniformes.visible.value = paso(r, 0, 0.5);
        uniformes.separada.value = mezclar(0.9, 0.36, r);
        cubierta.visible = r > 0.01;
        tomar(
          {
            x: ancho * ((esVertical ? 0.4 : 0.25) + 1 - costado),
            y: (esVertical ? debajo(1, altoPieza) : alto * 0.53) + alto * mezclar(0.03, -0.03, vida(1)),
            alto: altoPieza,
            giro: mezclar(0.35, -0.65, r),
            ventana: ventana(1),
          },
          tiempo,
        );
      }
      if (seVe(2)) {
        const p = moverse(y, ...TRATAMIENTOS.porcelana);
        const altoPieza = Math.min(alto * (esVertical ? 0.62 : 0.56), ancho * 0.92) * mezclar(0.86, 1.08, vida(2));
        uniformes.toca.value.set(0, p * 0.9);
        uniformes.toda.value = 1;
        uniformes.visible.value = 1;
        uniformes.separada.value = mezclar(0.012, 0.6, p);
        cubierta.visible = true;
        tomar(
          {
            x: ancho * ((esVertical ? 0.52 : 0.47) + 2 - costado),
            y: esVertical ? debajo(2, altoPieza) : alto * 0.75,
            alto: altoPieza,
            giro: mezclar(0.2, -0.62, p),
            ventana: ventana(2),
          },
          tiempo,
        );
      }
    } else if (enNatural) {
      const pasa = tramo(y, ...NATURAL.pasa);
      const aleja = moverse(y, ...NATURAL.aleja);
      const cerca = alto * (esVertical ? 0.36 : 0.54);
      const entera = Math.min(cerca, (ancho * 0.92 * ALTO_DIENTE) / ANCHO_FILA);
      const altoPieza = mezclar(cerca, entera, aleja);
      const mitad = (cerca * ANCHO_FILA) / ALTO_DIENTE / 2;
      const centro = mezclar(mezclar(ancho + mitad, ancho / 2 - mitad * 0.45, pasa), ancho / 2, aleja);
      const abajo = esVertical ? mezclar((medidas.natural + alto) / 2, medidas.natural + (alto - medidas.natural) * 0.42, aleja) : alto * mezclar(0.72, 0.7, aleja);
      tomar(
        { x: centro - (CENTRO_FILA * altoPieza) / ALTO_DIENTE, y: abajo, alto: altoPieza, giro: 0, apoyo: 0.8 },
        tiempo,
      );
    } else if (enTurno) {
      const baja = moverse(y, ...TURNO.baja);
      const lugar = medidas.turno - 78;
      const altoPieza = Math.max(84, lugar * 0.86);
      tomar(
        {
          x: ancho / 2,
          y: mezclar(-altoPieza, 74 + lugar / 2, baja),
          alto: altoPieza,
          giro: mezclar(-2.6, 0.22, moverse(y, TURNO.baja[0], TURNO.baja[1] + 0.35)),
          apoyo: baja ** 4 * 0.9,
        },
        tiempo,
      );
    }
    render.autoClear = true;
  }

  // ---------- la foto de la sonrisa: se abre desde el diente a pantalla completa y se corre

  /** Dónde está, y cuánto mide, el diente que seguimos dentro de la foto. */
  const lugarFoto = { x: 0, y: 0, alto: 1 };

  function dibujarFoto(y: number) {
    const { ancho, alto } = medidas;
    const esVertical = vertical.matches;
    const abre = moverse(y, ...SONRISA.abre);
    const aparta = moverse(y, ...SONRISA.aparta);
    const izquierda = esVertical ? 0 : ancho * COLUMNA * aparta;
    const techo = esVertical ? ALTO_BARRA * aparta : 0;
    const anchoFoto = ancho - izquierda;
    const altoFoto = (esVertical ? mezclar(alto, medidas.frase - 18, aparta) : alto) - techo;
    // Cubre su lugar, con la boca lo más al centro que se pueda.
    const px = Math.max(anchoFoto / FOTO.ancho, altoFoto / FOTO.alto);
    const correr = (lugar: number, tamano: number, centro: number) =>
      Math.min(0, Math.max(lugar - tamano * px, lugar / 2 - centro * px));
    const fotoX = correr(anchoFoto, FOTO.ancho, FOTO.bocaX);
    const fotoY = correr(altoFoto, FOTO.alto, FOTO.bocaY);
    // Crece desde el diente, así el 3D y el de la foto no se separan.
    const zoom = mezclar(ABRE, 1, abre) + tramo(y, SONRISA.abre[1], DUDA.sube[1]) * ACERCA;
    lugarFoto.x = izquierda + fotoX + FOTO.dienteX * px;
    lugarFoto.y = techo + fotoY + FOTO.dienteY * px;
    lugarFoto.alto = FOTO.altoDiente * px * zoom;

    const lejos =
      Math.hypot(Math.max(lugarFoto.x, ancho - lugarFoto.x), Math.max(lugarFoto.y, alto - lugarFoto.y)) * 1.7;
    const radio =
      paso(y, 2.5, 2.64) * lugarFoto.alto * 0.9 + Math.pow(tramo(y, 2.62, 3.05), 1.6) * lejos;
    const mascara =
      radio < lejos
        ? `radial-gradient(circle at ${lugarFoto.x - izquierda}px ${lugarFoto.y - techo}px,#000 ${radio * 0.62}px,transparent ${radio}px)`
        : "none";
    foto.style.maskImage = mascara;
    foto.style.setProperty("-webkit-mask-image", mascara);
    // Cuando el fondo oscuro la tapa, sube más despacio que él.
    foto.style.transform = `translate(${izquierda}px, ${techo - moverse(y, ...DUDA.sube) * alto * 0.2}px)`;
    foto.style.width = `${anchoFoto}px`;
    foto.style.height = `${altoFoto}px`;
    cuadroFoto.style.width = `${FOTO.ancho * px}px`;
    cuadroFoto.style.height = `${FOTO.alto * px}px`;
    cuadroFoto.style.transform = `translate(${fotoX}px, ${fotoY}px) scale(${zoom})`;
  }

  // ---------- los fondos y las hojas, que suben, bajan y pasan de costado

  /** Qué tratamiento está en pantalla: 0, 1, 2 y todo lo del medio. */
  const correTratamientos = (y: number) =>
    TRATAMIENTOS.pasa.reduce((suma, entre) => suma + moverse(y, ...entre), 0);

  function mostrar(elemento: HTMLElement, visible: boolean) {
    elemento.style.visibility = visible ? "visible" : "hidden";
    return visible;
  }

  function moverFondos(y: number) {
    const { ancho, alto } = medidas;
    /** Sube desde abajo, con el borde curvo de un diente que se endereza al llegar. */
    const subir = (elemento: HTMLElement, entre: Tramo, hasta: number, curvo: boolean) => {
      if (!mostrar(elemento, y > entre[0] && y < hasta)) return;
      const llega = moverse(y, ...entre);
      elemento.style.transform = `translateY(${(1 - llega) * alto}px)`;
      if (curvo) elemento.style.borderRadius = llega < 1 ? `50% 50% 0 0 / ${alto * 0.1 * (1 - llega ** 6)}px` : "0";
    };
    subir(fondos.duda, DUDA.sube, RESPUESTA.blanco[1], true);
    if (mostrar(respuesta, y > RESPUESTA.blanco[0] && y < TRATAMIENTOS.sube[1])) {
      respuesta.style.opacity = String(tramo(y, ...RESPUESTA.blanco));
    }
    subir(fondos.tratamientos, TRATAMIENTOS.sube, NATURAL.baja[1], false);
    const costado = correTratamientos(y);
    paneles.forEach((panel, i) => {
      if (mostrar(panel, fondos.tratamientos.style.visibility === "visible" && Math.abs(i - costado) < 1)) {
        panel.style.transform = `translateX(${(i - costado) * ancho}px)`;
      }
    });
    pasos.forEach((elemento, i) => (elemento.style.transform = `translateX(${(i - costado) * ancho}px)`));
    tratamientos.classList.toggle("sobre-oscuro", costado > 1.5);

    if (mostrar(notar, y > NATURAL.baja[0] && y < NATURAL.abre[1])) {
      notar.style.transform = `translateY(${(moverse(y, ...NATURAL.baja) - 1) * alto}px)`;
    }
    if (mostrar(fondos.natural, y > NATURAL.abre[0] && y < CONSULTA.entra[1])) {
      const radio = moverse(y, ...NATURAL.abre) * Math.hypot(ancho, alto) * 0.51;
      fondos.natural.style.clipPath = `circle(${radio}px at 50% 50%)`;
    }

    if (mostrar(consulta, y > CONSULTA.entra[0] && y < ESCRITO.sube[1])) {
      consulta.style.transform = `translateX(${(1 - moverse(y, ...CONSULTA.entra)) * ancho}px)`;
    }
    hojas.forEach((hoja, i) => {
      const llega = moverse(y, ...CONSULTA.hojas[i]);
      // La que queda atrás se achica y asoma apenas por arriba de la nueva.
      const atras = i + 1 < hojas.length ? moverse(y, ...CONSULTA.hojas[i + 1]) : 0;
      if (!mostrar(hoja, consulta.style.visibility === "visible" && llega > 0)) return;
      hoja.style.transform = `translateY(${(1 - llega) * alto - atras * alto * 0.028}px) scale(${1 - atras * 0.05})`;
      const [entra] = CONSULTA.hojas[i];
      acercar[i].style.transform = `scale(${mezclar(1.16, 1, tramo(y, entra, entra + 2.2))})`;
    });

    subir(escrito, ESCRITO.sube, TURNO.sube[1], false);
    // La raya de cada renglón se traza con el scroll.
    renglones.forEach((renglon, i) => {
      const desde = ESCRITO.renglones + i * ESCRITO.escalon;
      renglon.style.setProperty("--raya", String(paso(y, desde - 0.1, desde + 0.35)));
    });

    subir(fondos.turno, TURNO.sube, Infinity, true);
  }

  // ---------- lo demás de la página: portada, barra, ayuda y textos

  function moverPagina(y: number, tiempo: number) {
    const { ancho, alto } = medidas;
    const enPortada = y < PROMESA.textos[1];
    mostrar(portada, enPortada);
    portada.classList.toggle("entra", enPortada);
    ayuda.classList.toggle("entra", !yaGiro && tiempo > 1.6 && y < 2);
    pasoTurno.classList.toggle("entra", y > TURNO.textos[0]);
    textos.mover(alScroll(y), ancho, vertical.matches);

    barra.classList.toggle("sin-boton", y < PROMESA.textos[1] - 0.2 || y > TURNO.textos[0]);
    // La duda sube desde abajo: la barra cambia cuando el fondo ya le llegó.
    barra.classList.toggle("sobre-oscuro", alto > 0 && OSCUROS.some(([entra, sale]) => y > entra && y < sale));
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
      barra.classList.remove("sin-boton", "sobre-oscuro");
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
      for (const video of videos) video.soltar();
      const movidos = [canvas, marco, portada, foto, cuadroFoto, respuesta, notar, consulta, escrito, ...renglones, ...Object.values(fondos), ...paneles, ...pasos, ...hojas, ...acercar];
      for (const elemento of movidos) elemento.removeAttribute("style");
      barra.classList.remove("sin-boton", "sobre-oscuro");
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
