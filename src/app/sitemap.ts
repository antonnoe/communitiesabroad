import type { MetadataRoute } from "next";
import { getToolIndex } from "@/lib/toolkaart";

const BASIS = "https://communitiesabroad.com";

const PAGINAS = [
  "/",
  "/diensten",
  "/hoe-wij-werken",
  "/peil",
  "/peil/wijzigingen",
  "/zo-controleren-wij",
  "/manifest/tools",
  "/partners",
  "/over-ons",
  "/contact",
  "/privacyverklaring",
  "/algemene-voorwaarden",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const toolkaarten = getToolIndex().tools.map((t) => `/manifest/tool/${t.slug}`);
  return [...PAGINAS, ...toolkaarten].map((pad) => ({
    url: pad === "/" ? BASIS : `${BASIS}${pad}`,
  }));
}
