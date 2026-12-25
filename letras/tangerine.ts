import { Tangerine } from "next/font/google";

const fuente = Tangerine({ weight: "700", subsets: ["latin"], variable: "--letra-familia" });

export const letra = { id: "tangerine", clase: fuente.variable };
