import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { BlockedWords, ModerationButton } from "./ModerationForms";
import styles from "../../../admin.module.css";

export const metadata = { title: "Lets Go Maps · Moderación" };

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

type Pin = {
  id: string; kind: string; body: string | null; incident: string | null; subtype: string | null;
  audio_path: string | null; author_id: string; author_name: string; author_avatar: string;
  hidden: boolean; created_at: string; expires_at: string;
};
type HelpMessage = { id: string; author_id: string; author_name: string; author_avatar: string; body: string | null; audio_path: string | null; reports: number; hidden: boolean; created_at: string };
type RadioReport = {
  id: string; author_id: string; author_name: string; author_avatar: string; city: string; category: string;
  duration: number; transcript: string | null; reports: number; confirmations: number; hidden: boolean; created_at: string;
};
type ChannelMessage = { id: string; channel: string; author_id: string; author_name: string; author_avatar: string; body: string; reports: number; hidden: boolean; created_at: string };
type DirectMessage = { id: string; from_id: string; body: string | null; audio_path?: string | null; reports: number; hidden: boolean; created_at: string };
const RADIO_CATEGORY: Record<string, string> = {
  traffic: "Tráfico", accident: "Accidente", hazard: "Peligro en la vía", blocked: "Vía bloqueada", closure: "Cierre vial", info: "Información",
};
type Report = { pin_id: string; reason: string; created_at: string; reviewed: boolean; letsgo_pins: Pin | null };

/**
 * Moderación de Lets Go Maps (requisito de Apple para contenido de usuarios): publicaciones reportadas,
 * expulsar conductores y palabras bloqueadas. Con 3 reportes una publicación se oculta sola hasta revisarla.
 */
export default async function LetsGoModerationPage() {
  const { supabase } = await requireStaff();
  const [{ data: reports, error }, { data: words }, { data: helpMessages }, { data: radioReports }, { data: directMessages }, { data: channelMessages }] = await Promise.all([
    supabase
      .from("letsgo_pin_reports")
      .select("pin_id, reason, created_at, reviewed, letsgo_pins(id, kind, body, incident, subtype, audio_path, author_id, author_name, author_avatar, hidden, created_at, expires_at)")
      .eq("reviewed", false)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("letsgo_blocked_words").select("word").order("word"),
    supabase
      .from("letsgo_help_messages")
      .select("id, author_id, author_name, author_avatar, body, audio_path, reports, hidden, created_at")
      .gt("reports", 0)
      .order("reports", { ascending: false })
      .limit(200),
    supabase
      .from("letsgo_radio_reports")
      .select("id, author_id, author_name, author_avatar, city, category, duration, transcript, reports, confirmations, hidden, created_at")
      .gt("reports", 0)
      .order("reports", { ascending: false })
      .limit(200),
    supabase
      .from("letsgo_direct_messages")
      .select("*")
      .gt("reports", 0)
      .order("created_at", { ascending: false })
      .limit(200),
    // Chat de las salas de la Radio (0033). Sin la migración la consulta falla y la sección queda vacía.
    supabase
      .from("letsgo_channel_messages")
      .select("id, channel, author_id, author_name, author_avatar, body, reports, hidden, created_at")
      .gt("reports", 0)
      .order("reports", { ascending: false })
      .limit(200),
  ]);

  // Un renglón por publicación, con su número de reportes.
  const byPin = new Map<string, { pin: Pin; count: number; last: string }>();
  for (const report of (reports ?? []) as unknown as Report[]) {
    if (!report.letsgo_pins) continue;
    const entry = byPin.get(report.pin_id) ?? { pin: report.letsgo_pins, count: 0, last: report.created_at };
    entry.count += 1;
    byPin.set(report.pin_id, entry);
  }
  const rows = [...byPin.values()].sort((a, b) => b.count - a.count);

  return (
    <>
      <p className={styles.smallHint}><Link href="/admin/letsgo">← Lets Go MyCar</Link></p>
      <h1>Lets Go Maps · Moderación</h1>
      <p className={styles.hint}>
        Publicaciones de la comunidad (mensajes, notas de voz y reportes en la vía) que los conductores reportaron.
        Apple exige revisarlas en menos de 24 horas. Con 3 reportes se ocultan solas hasta que decidas: <b>borrar</b>,
        <b> restaurar</b> o <b>expulsar al conductor</b>.
      </p>
      {error && <p className={styles.error}>No se pudieron cargar los reportes. ¿Ya se aplicó la migración 0018_letsgo_map.sql?</p>}
      {!error && rows.length === 0 && <p className={styles.ok}>No hay reportes pendientes. 🎉</p>}
      <div className={styles.cards}>
        {rows.map(({ pin, count, last }) => (
          <div key={pin.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}>
                <b>{pin.author_avatar} {pin.author_name}</b> · {pin.kind === "chat" ? "Mensaje" : pin.kind === "audio" ? "Nota de voz" : `Reporte: ${pin.incident} ${pin.subtype ?? ""}`}
              </span>
              <span className={styles.badge}>{count} {count === 1 ? "reporte" : "reportes"}{pin.hidden ? " · oculta" : ""}</span>
            </div>
            {pin.body && <p>{pin.body}</p>}
            {pin.audio_path && <p className={styles.smallHint}>Nota de voz: <code>{pin.audio_path}</code></p>}
            <p className={styles.smallHint}>Publicada {dateFormat.format(new Date(pin.created_at))} · último reporte {dateFormat.format(new Date(last))}</p>
            <div className={styles.rowActions}>
              <ModerationButton action="restore" field="pin" value={pin.id} label="Restaurar" />
              <ModerationButton action="delete" field="pin" value={pin.id} label="Borrar" danger confirmText="¿Borrar esta publicación?" />
              <ModerationButton action="ban" field="driver" value={pin.author_id} label="Expulsar conductor" danger
                confirmText={`¿Expulsar a ${pin.author_name}? No podrá volver a publicar y se borrarán sus publicaciones.`} />
            </div>
          </div>
        ))}
      </div>
      <h2>Respuestas y mensajes de ayuda reportados</h2>
      {(helpMessages ?? []).length === 0 && <p className={styles.ok}>No hay mensajes reportados.</p>}
      <div className={styles.cards}>
        {((helpMessages ?? []) as HelpMessage[]).map((m) => (
          <div key={m.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}><b>{m.author_avatar} {m.author_name}</b></span>
              <span className={styles.badge}>{m.reports} {m.reports === 1 ? "reporte" : "reportes"}{m.hidden ? " · oculto" : ""}</span>
            </div>
            {m.body && <p>{m.body}</p>}
            {m.audio_path && <p className={styles.smallHint}>Nota de voz: <code>{m.audio_path}</code></p>}
            <p className={styles.smallHint}>Enviado {dateFormat.format(new Date(m.created_at))}</p>
            <div className={styles.rowActions}>
              <ModerationButton action="restoreMessage" field="message" value={m.id} label="Restaurar" />
              <ModerationButton action="deleteMessage" field="message" value={m.id} label="Borrar" danger confirmText="¿Borrar este mensaje?" />
              <ModerationButton action="ban" field="driver" value={m.author_id} label="Expulsar conductor" danger
                confirmText={`¿Expulsar a ${m.author_name}? No podrá volver a publicar y se borrarán sus publicaciones.`} />
            </div>
          </div>
        ))}
      </div>
      <h2>Radioteléfono · reportes de voz denunciados</h2>
      <p className={styles.smallHint}>El audio no se guarda: se revisa la categoría, el autor y la transcripción si existe. Vencen a las 2 horas.</p>
      {(radioReports ?? []).length === 0 && <p className={styles.ok}>No hay reportes de voz denunciados.</p>}
      <div className={styles.cards}>
        {((radioReports ?? []) as RadioReport[]).map((r) => (
          <div key={r.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}>
                <b>{r.author_avatar.startsWith("f:") ? "🚗" : r.author_avatar} {r.author_name}</b> · {RADIO_CATEGORY[r.category] ?? r.category} · {r.city}
              </span>
              <span className={styles.badge}>{r.reports} {r.reports === 1 ? "denuncia" : "denuncias"}{r.hidden ? " · oculto" : ""}</span>
            </div>
            {r.transcript && <p>“{r.transcript}”</p>}
            <p className={styles.smallHint}>
              {dateFormat.format(new Date(r.created_at))} · {Math.round(r.duration)} s · {r.confirmations} confirmaciones
            </p>
            <div className={styles.rowActions}>
              <ModerationButton action="restoreRadio" field="radio" value={r.id} label="Restaurar" />
              <ModerationButton action="deleteRadio" field="radio" value={r.id} label="Borrar" danger confirmText="¿Borrar este reporte de voz?" />
              <ModerationButton action="ban" field="driver" value={r.author_id} label="Expulsar conductor" danger
                confirmText={`¿Expulsar a ${r.author_name}? No podrá volver a publicar ni hablar en la radio.`} />
            </div>
          </div>
        ))}
      </div>
      <h2>Mensajes privados denunciados</h2>
      <p className={styles.smallHint}>Solo se muestran los que el destinatario denunció (se ocultan al denunciarlos). Los demás chats son privados.</p>
      {(directMessages ?? []).length === 0 && <p className={styles.ok}>No hay mensajes privados denunciados.</p>}
      <div className={styles.cards}>
        {((directMessages ?? []) as DirectMessage[]).map((m) => (
          <div key={m.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}>Mensaje privado</span>
              <span className={styles.badge}>{m.reports} {m.reports === 1 ? "denuncia" : "denuncias"}{m.hidden ? " · oculto" : ""}</span>
            </div>
            {m.body && <p>“{m.body}”</p>}
            {m.audio_path && <p className={styles.smallHint}>Nota de voz: <code>{m.audio_path}</code></p>}
            <p className={styles.smallHint}>Enviado {dateFormat.format(new Date(m.created_at))}</p>
            <div className={styles.rowActions}>
              <ModerationButton action="restoreDm" field="dm" value={m.id} label="Restaurar" />
              <ModerationButton action="deleteDm" field="dm" value={m.id} label="Borrar" danger confirmText="¿Borrar este mensaje privado?" />
              <ModerationButton action="ban" field="driver" value={m.from_id} label="Expulsar remitente" danger
                confirmText="¿Expulsar a quien envió este mensaje? No podrá volver a publicar ni escribir." />
            </div>
          </div>
        ))}
      </div>
      <h2>Chat de las salas de la Radio · mensajes denunciados</h2>
      <p className={styles.smallHint}>Salas públicas por ciudad y salas privadas. Con 3 denuncias el mensaje se oculta hasta revisarlo.</p>
      {(channelMessages ?? []).length === 0 && <p className={styles.ok}>No hay mensajes del chat denunciados.</p>}
      <div className={styles.cards}>
        {((channelMessages ?? []) as ChannelMessage[]).map((m) => (
          <div key={m.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}>
                <b>{m.author_avatar.startsWith("f:") || !m.author_avatar ? "🚗" : m.author_avatar} {m.author_name}</b> ·{" "}
                {m.channel.startsWith("room-") ? "Sala privada" : `Sala pública · ${m.channel.slice(5)}`}
              </span>
              <span className={styles.badge}>{m.reports} {m.reports === 1 ? "denuncia" : "denuncias"}{m.hidden ? " · oculto" : ""}</span>
            </div>
            <p>“{m.body}”</p>
            <p className={styles.smallHint}>Enviado {dateFormat.format(new Date(m.created_at))}</p>
            <div className={styles.rowActions}>
              <ModerationButton action="restoreChat" field="chat" value={m.id} label="Restaurar" />
              <ModerationButton action="deleteChat" field="chat" value={m.id} label="Borrar" danger confirmText="¿Borrar este mensaje del chat?" />
              <ModerationButton action="ban" field="driver" value={m.author_id} label="Expulsar conductor" danger
                confirmText={`¿Expulsar a ${m.author_name}? No podrá volver a publicar ni escribir en las salas.`} />
            </div>
          </div>
        ))}
      </div>
      <h2>Palabras bloqueadas</h2>
      <p className={styles.smallHint}>Los mensajes con estas palabras se rechazan al publicar (sin tildes, una por una).</p>
      <BlockedWords words={(words ?? []).map((w) => w.word as string)} />
    </>
  );
}
