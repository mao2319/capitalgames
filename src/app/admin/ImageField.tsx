"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { mediaUrl } from "@/lib/media";
import { createClient } from "@/lib/supabase/client";
import styles from "./admin.module.css";

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  /** Nombre del campo oculto que viaja con el formulario (la ruta de la imagen en Storage). */
  name: string;
  label: string;
  hint: string;
  initial: string | null;
  /** Carpeta dentro de products/ (el id del producto, o uno aleatorio si aún no existe). */
  folder: string;
  /** Proporción de la vista previa, p. ej. "16 / 10". */
  ratio: string;
};

/** Sube una imagen directamente a Supabase Storage con la sesión de quien administra y guarda su ruta. */
export function ImageField({ name, label, hint, initial, folder, ratio }: Props) {
  const [path, setPath] = useState<string | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!TYPES[file.type]) return setError("Usa una imagen PNG, JPG, WebP o AVIF.");
    if (file.size > MAX_BYTES) return setError("La imagen pesa más de 5 MB. Reduce su tamaño.");

    setBusy(true);
    const key = `products/${folder}/${name}-${Date.now()}.${TYPES[file.type]}`;
    const { error: uploadError } = await createClient().storage.from("media").upload(key, file, {
      contentType: file.type,
      cacheControl: "31536000",
    });
    setBusy(false);
    if (uploadError) return setError("No se pudo subir la imagen. Inténtalo de nuevo.");
    setPath(key);
  }

  return (
    <div className={styles.imageField}>
      <span className={styles.imageLabel}>{label}</span>
      <div className={styles.preview} style={{ aspectRatio: ratio }}>
        {path ? (
          <Image src={mediaUrl(path)} alt="" fill sizes="260px" unoptimized className={styles.previewImg} />
        ) : (
          <span>Sin imagen</span>
        )}
      </div>
      <input type="hidden" name={name} value={path ?? ""} />
      <div className={styles.imageActions}>
        <button type="button" className={styles.btnGhost} onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? "Subiendo…" : path ? "Cambiar imagen" : "Subir imagen"}
        </button>
        {path && !busy && (
          <button type="button" className={styles.btnGhost} onClick={() => setPath(null)}>Quitar</button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={onFile} hidden aria-label={`Elegir archivo: ${label}`} />
      <p className={styles.smallHint}>{hint}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}
