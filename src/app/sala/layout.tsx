import type { Metadata, Viewport } from "next";
import "../globals.css";
import { inter } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Invitación a una sala", template: "%s | Let's Go MyCar" },
  // Enlaces de invitación: nunca en buscadores.
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#14161B" };

// Layout raíz propio: va fuera de /[lang], sin menú del sitio, pensado para abrirse desde un mensaje.
export default function RoomInviteLayout({ children }: LayoutProps<"/sala">) {
  return (
    <html lang="es" className={inter.variable}>
      <body style={{ margin: 0, background: "#14161B", color: "#F3EFE4" }}>{children}</body>
    </html>
  );
}
