"use client";

import { useEffect, useRef } from "react";
import { alScroll, DUDA, LARGO, SONRISA, TURNO } from "@/escena/guion";
import { bajarRecursos } from "@/escena/recursos";
import type { Escena } from "@/escena/escena";

declare global {
  interface Window {
    /** Solo existe si se compila con NEXT_PUBLIC_PRUEBA=1. */
    posar?: Escena["posar"];
  }
}

/** Si las descargas del 3D tardan más que esto, se muestra la versión fija. */
const ESPERA_DESCARGA = 15_000;
/** Cuánto se espera a que el equipo devuelva la escena que descartó. */
const ESPERA_RESTAURAR = 4_000;

const vencer = (milisegundos: number) =>
  new Promise<never>((_, rechazar) =>
    setTimeout(() => rechazar(new Error("El 3D tardó demasiado en bajar")), milisegundos),
  );

const EN_PRUEBA = process.env.NEXT_PUBLIC_PRUEBA === "1";

export function Escena3D() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const raiz = document.documentElement;
    const canvas = lienzo.current;
    const seccion = canvas?.closest("section");
    if (!canvas || !seccion || !raiz.classList.contains("animada")) return;

    const desarmar = new AbortController();
    const { signal } = desarmar;
    let escena: Escena | undefined;

    // Las descargas del mármol y las formas arrancan a la par que el código 3D.
    async function montar() {
      const [recursos, { montarEscena }] = await Promise.race([
        Promise.all([bajarRecursos(), import("@/escena/escena")]),
        vencer(ESPERA_DESCARGA),
      ]);
      if (signal.aborted) return;
      escena = await montarEscena(seccion!, recursos, {
        quieta: EN_PRUEBA,
        senal: signal,
        alFallar: pasarAFija,
      });
      if (EN_PRUEBA) window.posar = escena.posar;
    }

    function pasarAFija(motivo: unknown) {
      if (signal.aborted) return;
      console.warn("Se muestra la versión fija:", motivo);
      desarmar.abort();
      escena?.desmontar();
      raiz.classList.remove("animada", "lista");
    }

    // ---- los enlaces y el teclado llevan al lugar del recorrido donde está cada cosa.
    // Con la escena andando, el salto lo hace ella: si no, el scroll suave seguiría a donde iba.
    const saltar = (pixeles: number) =>
      escena ? escena.irA(pixeles) : scrollTo({ top: pixeles, behavior: "instant" });
    const pantalla = () => seccion.offsetHeight / LARGO;
    const irA = (lugar: number) => saltar(seccion.offsetTop + alScroll(lugar) * pantalla());
    const irAlTurno = () => irA(TURNO.llegada);

    document.addEventListener(
      "click",
      (evento) => {
        const enlace = (evento.target as Element).closest?.('a[href="#turno"], a[href="#inicio"]');
        if (!enlace || !raiz.classList.contains("animada")) return;
        evento.preventDefault();
        const destino = enlace.getAttribute("href");
        history.replaceState(null, "", destino);
        if (destino === "#turno") irAlTurno();
        else saltar(0);
      },
      { signal },
    );
    seccion.addEventListener(
      "focusin",
      (evento) => {
        if (!raiz.classList.contains("animada")) return;
        const foco = evento.target as Element;
        if (foco.closest(".turno:not(.entra)")) irAlTurno();
        else if (foco.closest(".portada:not(.entra)")) irA((SONRISA.aparta[1] + DUDA.sube[0]) / 2);
      },
      { signal },
    );
    if (location.hash === "#turno") requestAnimationFrame(irAlTurno);

    // Si el teléfono descarta la escena para liberar memoria, se arma de nuevo al volver.
    // Si no la devuelve, queda la versión fija en lugar de un hueco.
    let restaurar: ReturnType<typeof setTimeout> | undefined;
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        restaurar = setTimeout(
          () => pasarAFija("se perdió la escena y no volvió"),
          ESPERA_RESTAURAR,
        );
      },
      { signal },
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        clearTimeout(restaurar);
        escena?.desmontar();
        montar().catch(pasarAFija);
      },
      { signal },
    );

    montar().catch(pasarAFija);
    return () => {
      clearTimeout(restaurar);
      desarmar.abort();
      escena?.desmontar();
    };
  }, []);

  return <canvas ref={lienzo} aria-hidden="true" />;
}
