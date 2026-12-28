import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { consulta, duda, natural, portada, tratamientos, turno } from "@/contenido/textos";
import { LARGO } from "@/escena/guion";
import { Escena3D } from "./Escena3D";
import { FormularioTurno } from "./FormularioTurno";
import { Palabras } from "./Palabras";

/** Una hoja de la consulta: el texto y, al lado, su video. La versión fija muestra solo la foto. */
function Hoja({ imagen, video, children }: { imagen: string; video: string; children: ReactNode }) {
  return (
    <div className="hoja">
      <div className="paso">{children}</div>
      <div className="toma">
        <Image src={imagen} alt="" width={1600} height={900} unoptimized />
        <video data-video={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      </div>
    </div>
  );
}

/**
 * Las ocho escenas. En la versión animada van una sobre otra y el scroll trae la que toca
 * (escena/guion.ts); en la fija, una debajo de otra. Los `fondo` van aparte de los textos
 * porque el diente 3D pasa entre los dos.
 */
export function Historia() {
  return (
    <section id="inicio" className="historia" style={{ "--largo": LARGO } as CSSProperties}>
      <div className="marco">
        <Image
          className="fija-portada"
          src="/img/diente.webp"
          alt={portada.imagen}
          width={1600}
          height={1000}
          unoptimized
          loading="eager"
        />
        <Escena3D />

        {/* 1. la piedra */}
        <p className="frase">
          <Palabras>{portada.frase.texto}</Palabras>{" "}
          <em>
            <Palabras>{portada.frase.resalta}</Palabras>
          </em>
        </p>
        <p className="ayuda" aria-hidden="true">
          <svg viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 1 1 6l5 5M20 1l5 5-5 5M1 6h24" />
          </svg>
          {portada.ayuda}
        </p>

        {/* 2. la sonrisa */}
        <div className="portada">
          <h1>
            <Palabras>{portada.titulo.texto}</Palabras>{" "}
            <em>
              <Palabras>{portada.titulo.resalta}</Palabras>
            </em>
          </h1>
          <p>{portada.bajada}</p>
          <a className="boton" href="#turno">
            {portada.accion}
          </a>
        </div>
        <div className="foto">
          <div className="cuadro">
            <Image
              src="/img/sonrisa.webp"
              alt={natural.imagen}
              width={3200}
              height={1800}
              unoptimized
              fetchPriority="low"
            />
            <video
              data-video="/video/sonrisa.mp4"
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>
        </div>

        {/* 3. la duda */}
        <div className="fondo fondo-duda" />
        <div className="duda">
          <h2>
            <span className="renglon">
              <Palabras>{duda.pregunta.antes}</Palabras>{" "}
              <em>
                <Palabras>{duda.pregunta.resalta}</Palabras>
              </em>
            </span>{" "}
            <span className="renglon">
              <Palabras>{duda.pregunta.despues}</Palabras>
            </span>
          </h2>
        </div>

        {/* 4. la respuesta */}
        <div className="respuesta">
          {duda.respuestas.map((respuesta) => (
            <p className="grande" key={respuesta}>
              <Palabras>{respuesta}</Palabras>
            </p>
          ))}
          <p className="remate">{duda.remate}</p>
        </div>

        {/* 5. cuánto se lima */}
        <div className="fondo fondo-tratamientos">
          <i />
          <i />
          <i />
        </div>
        <div className="tratamientos">
          <p className="guia">
            <i />
            {tratamientos.guia}
          </p>
          {tratamientos.lista.map(({ imagen, nombre, respuesta, detalle }) => (
            <div className="paso" key={nombre}>
              <Image className="fija" src={imagen} alt="" width={760} height={670} unoptimized />
              <h2>{nombre}</h2>
              <b>
                <Palabras>{respuesta}</Palabras>
              </b>
              <p>{detalle}</p>
            </div>
          ))}
        </div>

        {/* 6. natural */}
        <div className="fondo fondo-natural" />
        <div className="natural">
          <h2>
            <Palabras>{natural.titulo.texto}</Palabras>{" "}
            <em>
              <Palabras>{natural.titulo.resalta}</Palabras>
            </em>
          </h2>
          {natural.detalles.map((detalle) => (
            <p key={detalle}>{detalle}</p>
          ))}
        </div>

        {/* 7. la consulta */}
        <div className="consulta">
          {consulta.pasos.map(({ imagen, video, titulo, detalle }) => (
            <Hoja imagen={imagen} video={video} key={titulo}>
              <p className="guia">{consulta.guia}</p>
              <h2>
                <em>{titulo}</em>
              </h2>
              <p>{detalle}</p>
            </Hoja>
          ))}
          <Hoja imagen={consulta.equipo.imagen} video={consulta.equipo.video}>
            <h2>{consulta.equipo.titulo}</h2>
            <ul className="equipo">
              {consulta.equipo.personas.map(({ nombre, detalle }) => (
                <li key={detalle}>
                  {nombre}
                  <span>{detalle}</span>
                </li>
              ))}
            </ul>
            <p className="nota">{consulta.equipo.nota}</p>
          </Hoja>
        </div>

        {/* 8. el turno */}
        <div className="fondo fondo-turno" />
        <div className="turno" id="turno">
          <div className="paso">
            <h2>
              <Palabras>{turno.titulo.texto}</Palabras>{" "}
              <em>
                <Palabras>{turno.titulo.resalta}</Palabras>
              </em>
            </h2>
            <FormularioTurno />
          </div>
        </div>
      </div>
    </section>
  );
}
