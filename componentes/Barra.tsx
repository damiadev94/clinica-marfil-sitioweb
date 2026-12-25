import { barra, sitio } from "@/contenido/textos";
import { BotonAnimacion } from "./BotonAnimacion";

export function Barra() {
  return (
    <header className="barra">
      <BotonAnimacion className="saltar" />
      <a className="marca" href="#inicio">
        {sitio.nombre}
        <small>{sitio.rubro}</small>
      </a>
      <a className="boton" href="#turno">
        {barra.accion}
      </a>
    </header>
  );
}
