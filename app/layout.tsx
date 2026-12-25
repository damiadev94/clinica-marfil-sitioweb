import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { sitio } from "@/contenido/textos";
import { letra } from "@/letras";
import { direccion } from "./direccion";
import { ELEGIR_MODO } from "./modo";
import "@/letras/letras.css";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--texto-familia",
});

export const metadata: Metadata = {
  metadataBase: new URL(direccion),
  title: sitio.titulo,
  description: sitio.descripcion,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: sitio.nombre,
    title: sitio.titulo,
    description: sitio.descripcion,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#eef1f4", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-AR"
      className={`${interTight.variable} ${letra.clase}`}
      data-letra={letra.id}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: ELEGIR_MODO }} />
        {children}
      </body>
    </html>
  );
}
