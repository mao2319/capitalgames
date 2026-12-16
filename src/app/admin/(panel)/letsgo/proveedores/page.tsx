import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import { ProviderButton } from "./ProviderButton";
import styles from "../../../admin.module.css";

export const metadata = { title: "Lets Go Maps · Proveedores de servicio" };

const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

const SERVICE: Record<string, string> = {
  tow: "🛻 Grúa", ambulance: "🚑 Ambulancia", police: "🚓 Policía", mechanicCar: "🔧 Taller de carro", mechanicMoto: "🏍️ Taller de moto",
};

type Provider = {
  id: string; service: string; name: string; plate: string | null; phone: string;
  on_duty: boolean; revoked: boolean; created_at: string;
};
type Request = {
  id: string; service: string; subtype: string | null; author_name: string; author_avatar: string;
  provider_id: string | null; created_at: string; expires_at: string;
};

/**
 * Proveedores de servicios de ayuda (grúa, ambulancia, policía, talleres). El registro en la app es abierto;
 * aquí el equipo ve quién está registrado y en servicio, y da de baja a quien abuse.
 */
export default async function LetsGoProvidersPage() {
  const { supabase } = await requireStaff();
  const now = new Date().toISOString();
  const [{ data: providers, error }, { data: requests }] = await Promise.all([
    supabase
      .from("letsgo_providers")
      .select("id, service, name, plate, phone, on_duty, revoked, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("letsgo_pins")
      .select("id, service, subtype, author_name, author_avatar, provider_id, created_at, expires_at")
      .not("service", "is", null)
      .gt("expires_at", now)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const list = (providers ?? []) as Provider[];
  const names = new Map(list.map((p) => [p.id, p.name]));
  const counts = Object.keys(SERVICE).map((service) => ({
    service,
    total: list.filter((p) => p.service === service && !p.revoked).length,
    onDuty: list.filter((p) => p.service === service && p.on_duty && !p.revoked).length,
  }));

  return (
    <>
      <p className={styles.smallHint}><Link href="/admin/letsgo">← Lets Go MyCar</Link></p>
      <h1>Proveedores de servicio</h1>
      <p className={styles.hint}>
        Grúas, ambulancias, policía y talleres registrados en la app. El registro es abierto: quien se pone
        <b> En servicio</b> ve las solicitudes de ayuda de su tipo y puede tomarlas. Si alguien abusa, <b>dalo de baja</b>:
        deja de ver solicitudes y las que tenía tomadas quedan libres.
      </p>
      {error && <p className={styles.error}>No se pudieron cargar los proveedores. ¿Ya se aplicó la migración 0030_letsgo_help_services.sql?</p>}

      <h2>Resumen</h2>
      <div className={styles.cards}>
        {counts.map(({ service, total, onDuty }) => (
          <div key={service} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}><b>{SERVICE[service]}</b></span>
              <span className={styles.badge}>{total} registrados · {onDuty} en servicio</span>
            </div>
          </div>
        ))}
      </div>

      <h2>Solicitudes de servicio activas</h2>
      {(requests ?? []).length === 0 && <p className={styles.ok}>No hay solicitudes de servicio activas.</p>}
      <div className={styles.cards}>
        {((requests ?? []) as Request[]).map((r) => (
          <div key={r.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}><b>{r.author_avatar} {r.author_name}</b> · {SERVICE[r.service] ?? r.service}</span>
              <span className={styles.badge}>{r.provider_id ? `Tomada por ${names.get(r.provider_id) ?? "un proveedor"}` : "Sin tomar"}</span>
            </div>
            <p className={styles.smallHint}>Pedida {dateFormat.format(new Date(r.created_at))} · vence {dateFormat.format(new Date(r.expires_at))}</p>
          </div>
        ))}
      </div>

      <h2>Proveedores registrados</h2>
      {!error && list.length === 0 && <p className={styles.ok}>Aún no hay proveedores registrados.</p>}
      <div className={styles.cards}>
        {list.map((p) => (
          <div key={p.id} className={styles.itemRow}>
            <div className={styles.itemHead}>
              <span className={styles.itemSummary}><b>{p.name}</b> · {SERVICE[p.service] ?? p.service}</span>
              <span className={styles.badge}>{p.revoked ? "Dado de baja" : p.on_duty ? "En servicio" : "Fuera de servicio"}</span>
            </div>
            <p className={styles.smallHint}>
              {p.plate ? `Placa ${p.plate} · ` : ""}Tel. {p.phone} · registrado {dateFormat.format(new Date(p.created_at))}
            </p>
            <ProviderButton provider={p.id} revoked={p.revoked} name={p.name} />
          </div>
        ))}
      </div>
    </>
  );
}
