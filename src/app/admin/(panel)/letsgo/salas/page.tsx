import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { getLetsGoConfig } from "@/lib/letsgo-config-server";
import { CloseRoomButton, RoomDaysForm } from "./RoomsForms";
import styles from "../../../admin.module.css";

export const metadata = { title: "Lets Go · Salas de radio" };

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

const PLAN: Record<string, string> = {
  free: "Gratis", trial: "Prueba", premium_monthly: "Premium mensual", premium_yearly: "Premium anual",
  premium_lifetime: "Premium de por vida", developer: "Desarrollo",
};

type Room = { id: string; code: string; name: string; owner_id: string; created_at: string; expires_at: string };
type Member = { room_id: string; driver_id: string; role: string; joined_at: string };
type Driver = { id: string; nickname: string | null; avatar: string | null; plan: string | null; updated_at: string | null };

function daysLeft(expires: string) {
  return Math.ceil((new Date(expires).getTime() - Date.now()) / 86_400_000);
}

/**
 * Salas privadas de la Radio de conductores (empresas, flotas, grupos): cuántas hay, sus miembros,
 * el administrador que la creó y su licencia, y cuántos días duran antes de vencer.
 */
export default async function LetsGoRoomsPage() {
  const { supabase } = await requireStaff();
  const [{ data: rooms, error }, { data: members }, config] = await Promise.all([
    supabase.from("letsgo_radio_rooms").select("id, code, name, owner_id, created_at, expires_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("letsgo_radio_members").select("room_id, driver_id, role, joined_at").limit(20000),
    getLetsGoConfig(),
  ]);

  const roomList = (rooms ?? []) as Room[];
  const memberList = (members ?? []) as Member[];
  const ids = [...new Set([...roomList.map((r) => r.owner_id), ...memberList.map((m) => m.driver_id)])];
  const { data: drivers } = ids.length
    ? await supabase.from("letsgo_drivers").select("id, nickname, avatar, plan, updated_at").in("id", ids.slice(0, 1000))
    : { data: [] as Driver[] };
  const byId = new Map(((drivers ?? []) as Driver[]).map((d) => [d.id, d]));
  const membersOf = (room: string) => memberList.filter((m) => m.room_id === room);
  const roomDays = config.data.radio?.roomDays ?? 30;

  const active = roomList.filter((r) => daysLeft(r.expires_at) > 0);
  const expiringSoon = active.filter((r) => daysLeft(r.expires_at) <= 5);
  const totalMembers = memberList.length;

  return (
    <>
      <p className={styles.smallHint}><Link href="/admin/letsgo">← Lets Go MyCar</Link></p>
      <h1>Salas de radio</h1>
      <p className={styles.hint}>
        Salas privadas que crean los conductores (empresas de mensajería, flotas, grupos). Sus miembros se ven en el mapa
        en todo el país y hablan por radio entre todos. Cada conductor administra hasta 3 salas.
      </p>
      {error && <p className={styles.error}>No se pudieron cargar las salas. ¿Ya se aplicó la migración 0031_letsgo_radio_rooms.sql?</p>}

      <h2>Vencimiento</h2>
      <RoomDaysForm days={roomDays} />
      <p className={styles.smallHint}>
        Aplica a las salas nuevas y a las renovaciones. La app recuerda a los miembros 3 días y 1 día antes de que venza, y el administrador la puede renovar.
      </p>

      <h2>Resumen</h2>
      <div className={styles.cards}>
        <div className={styles.itemRow}>
          <div className={styles.itemHead}>
            <span className={styles.itemSummary}><b>{active.length}</b> salas vigentes · <b>{roomList.length - active.length}</b> vencidas</span>
            <span className={styles.badge}>{totalMembers} miembros · {expiringSoon.length} vencen en 5 días o menos</span>
          </div>
        </div>
      </div>

      <h2>Salas</h2>
      {!error && roomList.length === 0 && <p className={styles.ok}>Aún no hay salas privadas.</p>}
      <div className={styles.cards}>
        {roomList.map((room) => {
          const owner = byId.get(room.owner_id);
          const list = membersOf(room.id);
          const left = daysLeft(room.expires_at);
          return (
            <div key={room.id} className={styles.itemRow}>
              <div className={styles.itemHead}>
                <span className={styles.itemSummary}><b>{room.name}</b> · <code>{room.code}</code></span>
                <span className={styles.badge}>
                  {list.length} {list.length === 1 ? "miembro" : "miembros"} · {left > 0 ? `vence en ${left} ${left === 1 ? "día" : "días"}` : "vencida"}
                </span>
              </div>
              <p className={styles.smallHint}>
                Administrador: {owner?.avatar ?? ""} <b>{owner?.nickname ?? "Conductor"}</b> · Licencia: <b>{PLAN[owner?.plan ?? ""] ?? "Sin dato"}</b>
                {" "}· creada {dateFormat.format(new Date(room.created_at))} · vence {dateFormat.format(new Date(room.expires_at))}
              </p>
              <details className={styles.fold}>
                <summary>Ver miembros ({list.length})</summary>
                <ul>
                  {list.map((m) => {
                    const d = byId.get(m.driver_id);
                    return (
                      <li key={m.driver_id}>
                        {d?.avatar ?? ""} {d?.nickname ?? "Conductor"}{m.role === "owner" ? " (administrador)" : ""}
                        {" "}· licencia {PLAN[d?.plan ?? ""] ?? "sin dato"}
                        {" "}· {d?.updated_at ? `última ubicación ${dateFormat.format(new Date(d.updated_at))}` : "sin ubicación"}
                      </li>
                    );
                  })}
                </ul>
              </details>
              <CloseRoomButton room={room.id} name={room.name} />
            </div>
          );
        })}
      </div>
    </>
  );
}
