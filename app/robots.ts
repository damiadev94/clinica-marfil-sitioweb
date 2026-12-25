import type { MetadataRoute } from "next";
import { direccion } from "./direccion";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${direccion}/sitemap.xml` };
}
