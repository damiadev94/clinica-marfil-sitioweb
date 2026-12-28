import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { consulta, dudas, escrito, natural, portada, sonrisa, tratamientos, turno } from "@/contenido/textos";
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
          src="/img/portada.webp"
          alt={portada.imagen}
          width={2000}
          height={1250}
          unoptimized
          loading="eager"
        />
        <Escena3D />

        {/* 1. la promesa, junto a la piedra */}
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
        <p className="ayuda" aria-hidden="true">
          <svg viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 1 1 6l5 5M20 1l5 5-5 5M1 6h24" />
          </svg>
          {portada.ayuda}
        </p>

        {/* 2. la sonrisa */}
        <div className="foto">
          <div className="cuadro">
            <Image
              src="/img/sonrisa.webp"
              alt={sonrisa.imagen}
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
        <div className="frase">
          <h2>
            <Palabras>{sonrisa.frase.texto}</Palabras>{" "}
            <em>
              <Palabras>{sonrisa.frase.resalta}</Palabras>
            </em>
          </h2>
        </div>

        {/* 3. primera duda, y su respuesta */}
        <div className="fondo fondo-duda" />
        <div className="duda">
          <h2>
            <span className="renglon">
              <Palabras>{dudas.limar.pregunta.antes}</Palabras>{" "}
              <em>
                <Palabras>{dudas.limar.pregunta.resalta}</Palabras>
              </em>
            </span>{" "}
            <span className="renglon">
              <Palabras>{dudas.limar.pregunta.despues}</Palabras>
            </span>
          </h2>
        </div>
        <div className="respuesta">
          <p>
            {dudas.limar.respuesta.map((renglon) => (
              <span className="renglon" key={renglon}>
                <Palabras>{renglon}</Palabras>{" "}
              </span>
            ))}
          </p>
        </div>

        {/* 4. cuánto se lima */}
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

        {/* 5. segunda duda, y su respuesta */}
        <div className="notar">
          <h2>
            <span className="renglon">
              <Palabras>{dudas.notar.antes}</Palabras>
            </span>{" "}
            <span className="renglon">
              <em>
                <Palabras>{dudas.notar.resalta}</Palabras>
              </em>
            </span>
          </h2>
        </div>
        <div className="fondo fondo-natural" />
        <div className="natural">
          <h2>
            <Palabras>{natural.titulo.texto}</Palabras>{" "}
            <em>
              <Palabras>{natural.titulo.resalta}</Palabras>
            </em>
          </h2>
          <p>{natural.detalle}</p>
        </div>

        {/* 6. tercera duda, y la consulta */}
        <div className="consulta">
          <h2 className="precio">
            <span className="renglon">
              <Palabras>{dudas.precio.antes}</Palabras>
            </span>{" "}
            <span className="renglon">
              <Palabras>{dudas.precio.despues}</Palabras>{" "}
              <em>
                <Palabras>{dudas.precio.resalta}</Palabras>
              </em>
            </span>
          </h2>
          {consulta.map(({ imagen, video, titulo, detalle }) => (
            <Hoja imagen={imagen} video={video} key={titulo}>
              <h3>
                <em>{titulo}</em>
              </h3>
              <p>{detalle}</p>
            </Hoja>
          ))}
        </div>

        {/* 7. la hoja que te llevás */}
        <div className="escrito">
          <h2>
            <Palabras>{escrito.titulo.texto}</Palabras>{" "}
            <em>
              <Palabras>{escrito.titulo.resalta}</Palabras>
            </em>
          </h2>
          <div>
            <dl>
              {escrito.renglones.map(({ dato, valor }) => (
                <div key={dato}>
                  <dt>{dato}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
            <p className="nota">{escrito.nota}</p>
          </div>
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
