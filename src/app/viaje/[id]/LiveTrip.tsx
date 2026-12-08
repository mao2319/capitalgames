"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import styles from "./trip.module.css";

export type SharedTrip = {
  name: string;
  avatar: string;
  dest_name: string | null;
  dest_lat: number | null;
  dest_lng: number | null;
  lat: number | null;
  lng: number | null;
  heading: number | null;
  speed: number | null;
  eta: string | null;
  remaining_m: number | null;
  route: [number, number][] | null;
  status: "active" | "arrived" | "ended";
  updated_at: string;
  expires_at: string;
};

const POLL_MS = 5000;

function km(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} km` : `${Math.round(meters)} m`;
}

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 10) return "ahora";
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `hace ${m} min` : `hace ${Math.round(m / 60)} h`;
}

/** Los avatares 3D de la app no existen en la web: se usa un emoji equivalente. */
function avatarEmoji(avatar: string) {
  if (!avatar || avatar.startsWith("f:")) return "🚗";
  return avatar;
}

export default function LiveTrip({ id, initial }: { id: string; initial: SharedTrip | null }) {
  const [trip, setTrip] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const [follow, setFollow] = useState(true);
  const mapBox = useRef<HTMLDivElement>(null);
  const map = useRef<{ L: typeof Leaflet; map: Leaflet.Map; car?: Leaflet.Marker; dest?: Leaflet.Marker; line?: Leaflet.Polyline } | null>(null);
  const followRef = useRef(follow);
  useEffect(() => { followRef.current = follow; }, [follow]);

  // Consulta la posición cada 5 s mientras la página esté visible y el viaje siga activo.
  useEffect(() => {
    if (!initial) return;
    const client = createPublicClient();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        const { data } = await client.rpc("letsgo_shared_trip", { p_id: id });
        if (stopped) return;
        const next = (Array.isArray(data) ? data[0] : null) as SharedTrip | null;
        setTrip((prev) => next ?? (prev ? { ...prev, status: prev.status === "active" ? "ended" : prev.status } : prev));
        if (!next || next.status !== "active") return;
      }
      timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") { clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", onVisible);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); document.removeEventListener("visibilitychange", onVisible); };
  }, [id, initial]);

  // Mapa (Leaflet se carga solo en el navegador).
  useEffect(() => {
    if (!mapBox.current || map.current || !initial) return;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !mapBox.current) return;
      const m = L.map(mapBox.current, { zoomControl: false, attributionControl: true }).setView([initial.lat ?? 4.65, initial.lng ?? -74.08], 15);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      L.control.zoom({ position: "topright" }).addTo(m);
      m.on("dragstart", () => setFollow(false));
      map.current = { L, map: m };
      setTrip((t) => (t ? { ...t } : t)); // dibuja con los datos actuales
    });
    return () => { cancelled = true; };
  }, [initial]);

  // Dibuja ruta, destino y carro cada vez que llegan datos.
  useEffect(() => {
    const ctx = map.current;
    if (!ctx || !trip) return;
    const { L, map: m } = ctx;
    if (trip.route?.length) {
      if (ctx.line) ctx.line.setLatLngs(trip.route);
      else ctx.line = L.polyline(trip.route, { color: "#1A5CFF", weight: 7, opacity: 0.85 }).addTo(m);
    }
    if (trip.dest_lat != null && trip.dest_lng != null && !ctx.dest) {
      ctx.dest = L.marker([trip.dest_lat, trip.dest_lng], {
        icon: L.divIcon({ className: styles.destPin, html: "🏁", iconSize: [34, 34], iconAnchor: [17, 30] }),
        title: trip.dest_name ?? "Destino",
      }).addTo(m);
    }
    if (trip.lat != null && trip.lng != null) {
      const html = `<div class="${styles.car}" style="transform: rotate(${trip.heading ?? 0}deg)"><span>➤</span></div>`;
      const icon = L.divIcon({ className: styles.carWrap, html, iconSize: [44, 44], iconAnchor: [22, 22] });
      if (ctx.car) ctx.car.setLatLng([trip.lat, trip.lng]).setIcon(icon);
      else ctx.car = L.marker([trip.lat, trip.lng], { icon, zIndexOffset: 1000 }).addTo(m);
      if (followRef.current) m.panTo([trip.lat, trip.lng], { animate: true });
    }
  }, [trip]);

  function recenter() {
    setFollow(true);
    const ctx = map.current;
    if (ctx && trip?.lat != null && trip.lng != null) ctx.map.setView([trip.lat, trip.lng], Math.max(ctx.map.getZoom(), 15));
  }

  function showAll() {
    const ctx = map.current;
    if (!ctx || !trip) return;
    const points: [number, number][] = [...(trip.route ?? [])];
    if (trip.lat != null && trip.lng != null) points.push([trip.lat, trip.lng]);
    if (trip.dest_lat != null && trip.dest_lng != null) points.push([trip.dest_lat, trip.dest_lng]);
    if (points.length > 1) { setFollow(false); ctx.map.fitBounds(ctx.L.latLngBounds(points), { padding: [40, 40] }); }
  }

  if (!trip) {
    return (
      <main className={styles.empty}>
        <div className={styles.emptyCard}>
          <div className={styles.emptyIcon}>🗺️</div>
          <h1>Este viaje ya no está disponible</h1>
          <p>El conductor terminó de compartirlo o el enlace venció. Los enlaces duran solo mientras dura el viaje.</p>
        </div>
      </main>
    );
  }

  const who = trip.name || "El conductor";
  const stale = trip.status === "active" && now - new Date(trip.updated_at).getTime() > 2 * 60_000;
  const eta = trip.eta ? new Date(trip.eta) : null;
  const minutes = eta ? Math.max(0, Math.round((eta.getTime() - now) / 60_000)) : null;
  const status =
    trip.status === "arrived" ? { text: "Llegó al destino", tone: styles.ok }
    : trip.status === "ended" ? { text: "Viaje terminado", tone: styles.off }
    : stale ? { text: "Sin señal reciente", tone: styles.warn }
    : { text: trip.dest_name ? "En camino · en vivo" : "En vivo", tone: styles.live };
  const destLink = trip.dest_lat != null && trip.dest_lng != null
    ? `https://maps.apple.com/?daddr=${trip.dest_lat.toFixed(6)},${trip.dest_lng.toFixed(6)}&q=${encodeURIComponent(trip.dest_name ?? "Destino")}`
    : null;

  return (
    <main className={styles.page}>
      <div ref={mapBox} className={styles.map} aria-label="Mapa del recorrido" />
      <div className={styles.tools}>
        <button type="button" onClick={recenter} className={follow ? styles.toolOn : undefined}>Seguir</button>
        <button type="button" onClick={showAll}>Ver todo</button>
      </div>
      <section className={styles.card}>
        <div className={styles.row}>
          <div className={styles.avatar} aria-hidden>{avatarEmoji(trip.avatar)}</div>
          <div className={styles.who}>
            <strong>{trip.dest_name ? `${who} va a ${trip.dest_name}` : `Ubicación en vivo de ${who}`}</strong>
            <span className={`${styles.badge} ${status.tone}`}>{status.text}</span>
          </div>
        </div>
        {trip.status === "active" && (
          <div className={styles.stats}>
            {eta && (
              <div>
                <b>{eta.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}</b>
                <span>llegada{minutes != null ? ` · ${minutes} min` : ""}</span>
              </div>
            )}
            {trip.remaining_m != null && (<div><b>{km(trip.remaining_m)}</b><span>por recorrer</span></div>)}
            {trip.speed != null && trip.speed >= 0 && (<div><b>{Math.round(trip.speed * 3.6)} km/h</b><span>velocidad</span></div>)}
          </div>
        )}
        <div className={styles.foot}>
          <span>Actualizado {ago(trip.updated_at, now)}</span>
          {destLink && <a href={destLink} target="_blank" rel="noopener noreferrer">Abrir destino en Mapas</a>}
        </div>
      </section>
    </main>
  );
}
