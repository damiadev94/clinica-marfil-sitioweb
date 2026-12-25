import type { MetadataRoute } from "next";
import { direccion } from "./direccion";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: direccion }];
}
