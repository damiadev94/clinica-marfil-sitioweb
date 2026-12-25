import { Barra } from "@/componentes/Barra";
import { Historia } from "@/componentes/Historia";
import { Pie } from "@/componentes/Pie";

export default function Inicio() {
  return (
    <>
      <Barra />
      <main>
        <Historia />
      </main>
      <Pie />
    </>
  );
}
