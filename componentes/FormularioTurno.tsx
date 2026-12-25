"use client";

import { useState, type FormEvent } from "react";
import { turno } from "@/contenido/textos";

const campos = { motivo: turno.motivo, dia: turno.dia, horario: turno.horario };
type Campo = keyof typeof campos;

/** Demostración: muestra la confirmación, pero no envía ni guarda nada. */
export function FormularioTurno() {
  const [pedido, setPedido] = useState<Record<Campo, string>>({
    motivo: turno.motivo.opciones[0],
    dia: turno.dia.opciones[0],
    horario: turno.horario.opciones[0],
  });
  const [confirmado, setConfirmado] = useState(false);

  function confirmar(evento: FormEvent) {
    evento.preventDefault();
    setConfirmado(true);
  }

  return (
    <>
      {!confirmado && (
        <form onSubmit={confirmar}>
          {(Object.keys(campos) as Campo[]).map((campo) => (
            <label key={campo}>
              {campos[campo].etiqueta}
              <select
                value={pedido[campo]}
                onChange={(evento) => setPedido({ ...pedido, [campo]: evento.target.value })}
              >
                {campos[campo].opciones.map((opcion) => (
                  <option key={opcion}>{opcion}</option>
                ))}
              </select>
            </label>
          ))}
          <button className="boton">{turno.accion}</button>
        </form>
      )}
      <p className={confirmado ? "confirmacion" : "nota"} role="status">
        {confirmado ? turno.confirmacion(pedido.dia, pedido.horario) : turno.nota}
      </p>
    </>
  );
}
