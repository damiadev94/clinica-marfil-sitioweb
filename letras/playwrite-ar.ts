import { Playwrite_AR } from "next/font/google";

const fuente = Playwrite_AR({ weight: "400", variable: "--letra-familia" });

export const letra = { id: "playwrite-ar", clase: fuente.variable };
