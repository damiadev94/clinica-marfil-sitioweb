"use client";

import { useEffect, useRef } from "react";
import { LARGO, PORTADA, TURNO } from "@/escena/guion";
import { bajarRecursos } from "@/escena/recursos";
import type { Escena } from "@/escena/escena";

declare global {
  interface Window {
    /** Solo existe si se compila con NEXT_PUBLIC_PRUEBA=1. */
    posar?: Escena["posar"];
  }
}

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
      const [recursos, { montarEscena }] = await Promise.all([
        bajarRecursos(),
        import("@/escena/escena"),
      ]);
      if (signal.aborted) return;
      escena = await montarEscena(seccion!, recursos, { quieta: EN_PRUEBA, senal: signal });
      if (EN_PRUEBA) window.posar = escena.posar;
    }

    function pasarAFija(motivo: unknown) {
      if (signal.aborted) return;
      console.warn("Se muestra la versión fija:", motivo);
      raiz.classList.remove("animada", "lista");
    }

    // ---- «Pedir turno» y el teclado llevan al lugar del recorrido donde está cada cosa
    const pantalla = () => seccion.offsetHeight / LARGO;
    const irA = (lugar: number) =>
      scrollTo({ top: seccion.offsetTop + lugar * pantalla(), behavior: "instant" });
    const irAlTurno = () => irA(TURNO);

    document.addEventListener(
      "click",
      (evento) => {
        const enlace = (evento.target as Element).closest?.('a[href="#turno"]');
        if (!enlace || !raiz.classList.contains("animada")) return;
        evento.preventDefault();
        history.replaceState(null, "", "#turno");
        irAlTurno();
      },
      { signal },
    );
    seccion.addEventListener(
      "focusin",
      (evento) => {
        if (!raiz.classList.contains("animada")) return;
        const foco = evento.target as Element;
        if (foco.closest(".turno:not(.entra)")) irAlTurno();
        else if (foco.closest(".portada:not(.entra)")) irA(PORTADA * 0.8);
      },
      { signal },
    );
    if (location.hash === "#turno") requestAnimationFrame(irAlTurno);

    // Si el teléfono descarta la escena para liberar memoria, se arma de nuevo al volver.
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        escena?.desmontar();
        montar().catch(pasarAFija);
      },
      { signal },
    );

    montar().catch(pasarAFija);
    return () => {
      desarmar.abort();
      escena?.desmontar();
    };
  }, []);

  return <canvas ref={lienzo} aria-hidden="true" />;
}
