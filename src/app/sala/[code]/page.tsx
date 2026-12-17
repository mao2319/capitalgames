import type { Metadata } from "next";
import { Suspense } from "react";

// Título genérico: la vista previa del enlace no revela el nombre de la sala.
export const metadata: Metadata = {
  title: "Invitación a una sala de radio",
  description: "Únete a una sala privada de la Radio de conductores de Let's Go MyCar.",
};

/** "lgm-7k4p", "LGM7K4P" o "7K4P" → "LGM-7K4P"; null si no tiene la forma de un código. */
function normalize(raw: string): string | null {
  const clean = decodeURIComponent(raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const tail = clean.startsWith("LGM") ? clean.slice(3) : clean;
  return /^[A-Z0-9]{4}$/.test(tail) ? `LGM-${tail}` : null;
}

const card: React.CSSProperties = {
  maxWidth: 420, margin: "0 auto", padding: "40px max(20px, env(safe-area-inset-left, 0px)) 48px",
  display: "grid", gap: 18, textAlign: "center", fontFamily: "var(--font-inter), system-ui, sans-serif",
};
const button: React.CSSProperties = {
  display: "block", padding: "14px 18px", borderRadius: 14, fontWeight: 800, textDecoration: "none",
  background: "#2FBF71", color: "#0B1A12",
};

/**
 * Enlace de invitación a una sala privada (lo comparte la app). Abre Let's Go MyCar con el código;
 * sin la app, muestra el código para escribirlo en Radio de conductores › Salas › Unirme con un código.
 */
export default function RoomInvitePage({ params }: PageProps<"/sala/[code]">) {
  // El código viene de la URL: se lee dentro de Suspense (la página no se puede prerenderizar entera).
  return (
    <Suspense fallback={<main style={card}><p style={{ margin: 0, opacity: 0.7 }}>Cargando la invitación…</p></main>}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalize(raw);

  return (
    <main style={card}>
      <div style={{ fontSize: 56 }} aria-hidden="true">📻</div>
      <h1 style={{ margin: 0, fontSize: "1.6rem", lineHeight: 1.2, textWrap: "balance" }}>Te invitaron a una sala de radio</h1>
      {code ? (
        <>
          <p style={{ margin: 0, opacity: 0.75 }}>
            En la sala, los miembros hablan por radio entre todos y se ven en el mapa en tiempo real.
          </p>
          <p
            style={{ margin: 0, fontSize: "2.4rem", fontWeight: 900, letterSpacing: "0.08em", fontFamily: "ui-monospace, monospace", userSelect: "all" }}
            aria-label={`Código ${code.split("").join(" ")}`}
          >
            {code}
          </p>
          <a href={`letsgomycar://sala/${code}`} style={button}>Abrir en Let’s Go MyCar</a>
          <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.7 }}>
            ¿No se abrió? Instala Let’s Go MyCar desde el App Store y escribe el código en
            <b> Radio de conductores › Salas › Unirme con un código</b>.
          </p>
          <p style={{ margin: 0, fontSize: "0.8rem", opacity: 0.55 }}>
            Al unirte, los miembros de la sala verán tu ubicación en tiempo real hasta que salgas.
          </p>
        </>
      ) : (
        <p style={{ margin: 0, opacity: 0.75 }}>Este enlace no tiene un código válido. Pide uno nuevo a quien te invitó.</p>
      )}
    </main>
  );
}
