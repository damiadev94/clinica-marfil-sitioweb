import { pie } from "@/contenido/textos";
import { BotonAnimacion } from "./BotonAnimacion";

export function Pie() {
  return (
    <footer className="pie">
      <span>{pie.aviso}</span>
      <BotonAnimacion className="enlace" />
      <span>
        {pie.foto.texto} <a href={pie.foto.enlace}>{pie.foto.autor}</a>
      </span>
    </footer>
  );
}
