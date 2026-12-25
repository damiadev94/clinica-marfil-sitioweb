"use client";

import { CLAVE_MODO } from "@/app/modo";
import { animacion } from "@/contenido/textos";

/** Cambia entre la versión animada y la fija. El CSS muestra el texto que corresponde. */
export function BotonAnimacion({ className }: { className?: string }) {
  function cambiar() {
    const animada = document.documentElement.classList.contains("animada");
    try {
      localStorage.setItem(CLAVE_MODO, animada ? "no" : "si");
    } catch {
      // Sin almacenamiento no se puede recordar la elección; la página sigue como está.
    }
    scrollTo(0, 0);
    location.reload();
  }

  return (
    <button type="button" className={className} onClick={cambiar}>
      <span className="solo-animada">{animacion.quitar}</span>
      <span className="solo-fija">{animacion.poner}</span>
    </button>
  );
}
