"use client";

import { track } from "@vercel/analytics";
import { Analytics } from "@vercel/analytics/next";
import { useEffect } from "react";

/** Medición sin cookies. Se enciende con NEXT_PUBLIC_VERCEL_ANALYTICS=1 tras activar Web Analytics en Vercel. */
export function SiteAnalytics() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a")?.getAttribute("href") ?? "";
      if (href.startsWith("https://wa.me/")) track("whatsapp", { page: location.pathname });
      else if (href.startsWith("mailto:")) track("email", { page: location.pathname });
      else if (/^https?:\/\//.test(href)) track("outbound", { host: new URL(href).host });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return <Analytics />;
}
