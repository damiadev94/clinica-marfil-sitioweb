import { Fragment } from "react";
import { pie } from "@/contenido/textos";
import { BotonAnimacion } from "./BotonAnimacion";

export function Pie() {
  return (
    <footer className="pie">
      <span>{pie.aviso}</span>
      <BotonAnimacion className="enlace" />
      <span>
        {pie.video.texto}{" "}
        {pie.video.autores.map(({ nombre, enlace }, i) => (
          <Fragment key={nombre}>
            {i > 0 && ", "}
            <a href={enlace}>{nombre}</a>
          </Fragment>
        ))}
      </span>
    </footer>
  );
}
