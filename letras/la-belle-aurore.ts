import { La_Belle_Aurore } from "next/font/google";

const fuente = La_Belle_Aurore({ weight: "400", subsets: ["latin"], variable: "--letra-familia" });

export const letra = { id: "la-belle-aurore", clase: fuente.variable };
