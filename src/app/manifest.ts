import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name, short_name: "Capital Games", start_url: "/", display: "browser",
    background_color: "#070A1F", theme_color: "#070A1F",
    icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
  };
}
