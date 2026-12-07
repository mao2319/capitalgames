import type { Metadata, Viewport } from "next";
import "../globals.css";
import { inter } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Viaje en vivo", template: "%s | Lets Go MyCar" },
  // Enlaces privados: nunca en buscadores ni en vistas previas indexables.
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B1220" };

// Layout raíz propio: va fuera de /[lang], sin menú del sitio, pensado para abrirse desde un mensaje.
export default function TripRootLayout({ children }: LayoutProps<"/viaje">) {
  return (
    <html lang="es" className={inter.variable}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
