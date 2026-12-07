import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import LiveTrip, { type SharedTrip } from "./LiveTrip";
import styles from "./trip.module.css";

// Título genérico a propósito: la vista previa del enlace (WhatsApp, iMessage) no revela el destino.
export const metadata: Metadata = {
  title: "Viaje en vivo",
  description: "Sigue el recorrido en tiempo real con Lets Go MyCar.",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Trip({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // siempre al momento: nunca se guarda en caché
  const { id } = await params;
  let trip: SharedTrip | null = null;
  if (UUID.test(id)) {
    const { data } = await createPublicClient().rpc("letsgo_shared_trip", { p_id: id });
    trip = (Array.isArray(data) ? data[0] : null) ?? null;
  }
  return <LiveTrip id={id} initial={trip} />;
}

export default function TripPage({ params }: PageProps<"/viaje/[id]">) {
  return (
    <Suspense fallback={<main className={styles.empty}><p>Cargando el viaje…</p></main>}>
      <Trip params={params} />
    </Suspense>
  );
}
