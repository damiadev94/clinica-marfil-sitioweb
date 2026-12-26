import type { CSSProperties } from "react";
import Image from "next/image";
import { consulta, duda, natural, portada, tratamientos, turno } from "@/contenido/textos";
import { LARGO } from "@/escena/guion";
import { Escena3D } from "./Escena3D";
import { FormularioTurno } from "./FormularioTurno";

/**
 * Las seis escenas. En la versión animada van una sobre otra y el scroll muestra la que
 * toca (escena/guion.ts); en la fija, una debajo de otra.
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

        <p className="frase">
          {portada.frase.texto} <em>{portada.frase.resalta}</em>
        </p>
        <p className="ayuda" aria-hidden="true">
          <svg viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 1 1 6l5 5M20 1l5 5-5 5M1 6h24" />
          </svg>
          {portada.ayuda}
        </p>
        <div className="portada">
          <h1>
            {portada.titulo.texto} <em>{portada.titulo.resalta}</em>
          </h1>
          <p>{portada.bajada}</p>
          <a className="boton" href="#turno">
            {portada.accion}
          </a>
        </div>

        <div className="duda">
          <h2>
            {duda.pregunta.antes} <em>{duda.pregunta.resalta}</em> {duda.pregunta.despues}
          </h2>
          <p>{duda.respuesta}</p>
        </div>

        <div className="caja tratamientos">
          <p className="guia">
            <i />
            {tratamientos.guia}
          </p>
          {tratamientos.lista.map(({ imagen, nombre, respuesta, detalle }) => (
            <div className="paso" key={nombre}>
              <Image className="fija" src={imagen} alt="" width={760} height={670} unoptimized />
              <h2>{nombre}</h2>
              <b>{respuesta}</b>
              <p>{detalle}</p>
            </div>
          ))}
        </div>

        <div className="foto">
          <div className="cuadro">
            <Image
              src="/img/sonrisa.webp"
              alt={natural.imagen}
              width={2592}
              height={2160}
              unoptimized
              fetchPriority="low"
            />
            {/* La dirección la pone la escena: la versión fija no lo baja. */}
            <video muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
          </div>
        </div>
        <div className="caja natural">
          <div className="paso">
            <h2>
              {natural.titulo.texto} <em>{natural.titulo.resalta}</em>
            </h2>
            {natural.detalles.map((detalle) => (
              <p key={detalle}>{detalle}</p>
            ))}
          </div>
        </div>

        <div className="caja consulta">
          <p className="guia">{consulta.guia}</p>
          {consulta.pasos.map(({ titulo, detalle }) => (
            <div className="paso" key={titulo}>
              <h2>
                <em>{titulo}</em>
              </h2>
              <p>{detalle}</p>
            </div>
          ))}
          <div className="paso">
            <h2>{consulta.equipo.titulo}</h2>
            <ul className="equipo">
              {consulta.equipo.personas.map(({ nombre, detalle }) => (
                <li key={detalle}>
                  <i />
                  <div>
                    {nombre}
                    <span>{detalle}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="nota">{consulta.equipo.nota}</p>
          </div>
        </div>

        <div className="caja turno" id="turno">
          <div className="paso">
            <h2>
              {turno.titulo.texto} <em>{turno.titulo.resalta}</em>
            </h2>
            <FormularioTurno />
          </div>
        </div>
      </div>
    </section>
  );
}
