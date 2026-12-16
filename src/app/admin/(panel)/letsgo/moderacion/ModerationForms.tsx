"use client";

import { addBlockedWord, banMapDriver, deleteChannelMessage, deleteHelpMessage, deleteMapPin, deleteDirectMessage, deleteRadioReport, removeBlockedWord, restoreChannelMessage, restoreDirectMessage, restoreHelpMessage, restoreMapPin, restoreRadioReport } from "../../../letsgo-moderation-actions";
import { useAdminForm } from "../../../useAdminForm";
import styles from "../../../admin.module.css";

/** Botón de una acción de moderación con confirmación y mensaje de resultado. */
export function ModerationButton({
  action, field, value, label, confirmText, danger = false,
}: {
  action: "delete" | "restore" | "ban" | "deleteMessage" | "restoreMessage" | "deleteRadio" | "restoreRadio" | "deleteDm" | "restoreDm" | "deleteChat" | "restoreChat";
  field: "pin" | "driver" | "message" | "radio" | "dm" | "chat";
  value: string;
  label: string;
  confirmText?: string;
  danger?: boolean;
}) {
  const fn = { delete: deleteMapPin, restore: restoreMapPin, ban: banMapDriver, deleteMessage: deleteHelpMessage, restoreMessage: restoreHelpMessage,
    deleteRadio: deleteRadioReport, restoreRadio: restoreRadioReport, deleteDm: deleteDirectMessage, restoreDm: restoreDirectMessage,
    deleteChat: deleteChannelMessage, restoreChat: restoreChannelMessage }[action];
  const { state, pending, onSubmit } = useAdminForm(fn);
  return (
    <form
      onSubmit={(e) => {
        if (confirmText && !confirm(confirmText)) { e.preventDefault(); return; }
        onSubmit(e);
      }}
      className={styles.rowActions}
    >
      <input type="hidden" name={field} value={value} />
      <button type="submit" className={danger ? styles.btnDanger : styles.btnGhost} disabled={pending}>{pending ? "…" : label}</button>
      {state.message && <span role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</span>}
    </form>
  );
}

export function BlockedWords({ words }: { words: string[] }) {
  const add = useAdminForm(addBlockedWord);
  const remove = useAdminForm(removeBlockedWord);
  return (
    <div className={styles.cardForm}>
      <form onSubmit={add.onSubmit} className={styles.searchBar}>
        <input name="word" placeholder="Palabra a bloquear" aria-label="Palabra a bloquear" maxLength={40} />
        <button type="submit" className="btn btn-sun" disabled={add.pending}>Bloquear</button>
      </form>
      {add.state.message && <p role={add.state.ok ? "status" : "alert"} className={add.state.ok ? styles.ok : styles.error}>{add.state.message}</p>}
      <div className={styles.rowActions}>
        {words.map((word) => (
          <form key={word} onSubmit={remove.onSubmit}>
            <input type="hidden" name="word" value={word} />
            <button type="submit" className={styles.btnGhost} title="Quitar">{word} ✕</button>
          </form>
        ))}
      </div>
      {remove.state.message && <p role="status" className={styles.ok}>{remove.state.message}</p>}
    </div>
  );
}
