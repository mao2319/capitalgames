"use client";

import { closeRoomAsStaff, saveRoomDays } from "../../../letsgo-rooms-actions";
import { useAdminForm } from "../../../useAdminForm";
import styles from "../../../admin.module.css";

/** Días que dura una sala privada antes de vencer (30 por defecto). */
export function RoomDaysForm({ days }: { days: number }) {
  const { state, pending, onSubmit } = useAdminForm(saveRoomDays);
  return (
    <form onSubmit={onSubmit} className={styles.searchBar}>
      <label htmlFor="room-days">Las salas vencen a los</label>
      <input id="room-days" name="days" type="number" min={1} max={365} defaultValue={days} required style={{ width: "6rem" }} />
      <span>días</span>
      <button type="submit" className="btn btn-sun" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</button>
      {state.message && <span role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</span>}
    </form>
  );
}

/** Cierra una sala para todos (con confirmación). */
export function CloseRoomButton({ room, name }: { room: string; name: string }) {
  const { state, pending, onSubmit } = useAdminForm(closeRoomAsStaff);
  return (
    <form
      onSubmit={(e) => {
        if (!confirm(`¿Cerrar la sala «${name}»? Sus miembros quedarán fuera y el código dejará de funcionar.`)) { e.preventDefault(); return; }
        onSubmit(e);
      }}
      className={styles.rowActions}
    >
      <input type="hidden" name="room" value={room} />
      <button type="submit" className={styles.btnDanger} disabled={pending}>{pending ? "…" : "Cerrar sala"}</button>
      {state.message && <span role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</span>}
    </form>
  );
}
