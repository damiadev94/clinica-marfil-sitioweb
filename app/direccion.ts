/** Dirección pública del sitio. En Vercel sale sola; con dominio propio, definir SITIO_URL. */
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const direccion =
  process.env.SITIO_URL ?? (dominio ? `https://${dominio}` : "http://localhost:3000");
