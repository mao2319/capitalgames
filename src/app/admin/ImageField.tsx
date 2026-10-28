"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { DEFAULT_FIT, ZOOM_MAX, ZOOM_MIN, constrainFit, fitStyle, isDefaultFit, normalizeFit, wholeZoom, type Fit } from "@/lib/fit";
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
  /** Carpeta dentro del bucket, por ejemplo products/<id> o site/game. */
  prefix: string;
  /** Proporción del marco, por ejemplo "16 / 10". Es la misma que tiene en el sitio. */
  ratio: string;
  /** Ancho máximo del marco en px (para marcos altos como el del teléfono). */
  maxWidth?: number;
  /** Si se indica, la foto se puede encuadrar (mover y hacer zoom) y el ajuste viaja en este campo oculto. */
  fitName?: string;
  initialFit?: Fit | null;
};

const ratioOf = (r: string) => { const [w, h] = r.split("/").map((n) => parseFloat(n.trim())); return w / h; };

/**
 * Sube una imagen directamente a Supabase Storage con la sesión de quien administra. Si es ajustable, el marco
 * es interactivo: se arrastra la foto para moverla, se hace zoom con los botones, el control deslizante, la rueda
 * con Ctrl, el pellizco en pantallas táctiles o las teclas, y se ve exactamente como quedará en el sitio.
 */
export function ImageField({ name, label, hint, initial, prefix, ratio, maxWidth, fitName, initialFit }: Props) {
  const [path, setPath] = useState<string | null>(initial);
  const [fit, setFit] = useState<Fit>(initialFit ?? DEFAULT_FIT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; fit: Fit } | null>(null);
  const pinch = useRef<{ d: number; zoom: number } | null>(null);
  const adjustable = !!fitName;
  const frame = ratioOf(ratio);

  // Proporción de la foto original: con ella se sabe cuánto se puede mover sin dejar franjas vacías.
  useEffect(() => {
    if (!adjustable || !path) return;
    let alive = true;
    const probe = new window.Image();
    probe.onload = () => {
      if (alive && probe.naturalWidth && probe.naturalHeight) setFit((f) => constrainFit(normalizeFit({ ...f, ar: probe.naturalWidth / probe.naturalHeight }), frame));
    };
    probe.src = mediaUrl(path);
    return () => { alive = false; };
  }, [adjustable, path, frame]);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!TYPES[file.type]) return setError("Usa una imagen PNG, JPG, WebP o AVIF.");
    if (file.size > MAX_BYTES) return setError("La imagen pesa más de 5 MB. Reduce su tamaño.");

    setBusy(true);
    const key = `${prefix}/${name}-${Date.now()}.${TYPES[file.type]}`;
    const { error: uploadError } = await createClient().storage.from("media").upload(key, file, {
      contentType: file.type,
      cacheControl: "31536000",
    });
    setBusy(false);
    if (uploadError) return setError("No se pudo subir la imagen. Inténtalo de nuevo.");
    setPath(key);
    setFit(DEFAULT_FIT);      // una foto nueva empieza centrada y rellenando el marco
  }

  // La foto solo se mueve mientras le sobra imagen: constrainFit evita las franjas vacías.
  const update = (next: Partial<Fit>) => setFit((f) => constrainFit(normalizeFit({ ...f, ...next }), frame));
  const zoomBy = (factor: number) => update({ zoom: fit.zoom * factor });

  /** «Ver completa»: el zoom con el que la foto entera cabe en el marco (con bordes si las proporciones difieren). */
  const showWhole = () => update({ zoom: fit.ar ? wholeZoom(fit.ar, frame) : 1, x: 0, y: 0 });

  // ---------------------------------------------------------------- gestos
  const dist = () => { const [a, b] = [...pointers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!adjustable || !path) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) { drag.current = { x: e.clientX, y: e.clientY, fit }; pinch.current = null; }
    if (pointers.current.size === 2) { pinch.current = { d: dist() || 1, zoom: fit.zoom }; drag.current = null; }
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const box = frameRef.current!.getBoundingClientRect();
    if (pointers.current.size >= 2 && pinch.current) {
      update({ zoom: pinch.current.zoom * (dist() / pinch.current.d) });
    } else if (drag.current) {
      update({ x: drag.current.fit.x + (e.clientX - drag.current.x) / box.width, y: drag.current.fit.y + (e.clientY - drag.current.y) / box.height });
    }
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    pinch.current = null;
    const rest = [...pointers.current.values()][0];
    drag.current = rest ? { x: rest.x, y: rest.y, fit } : null;
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 0.02;
    const map: Record<string, () => void> = {
      ArrowLeft: () => update({ x: fit.x - step }), ArrowRight: () => update({ x: fit.x + step }),
      ArrowUp: () => update({ y: fit.y - step }), ArrowDown: () => update({ y: fit.y + step }),
      "+": () => zoomBy(1.1), "=": () => zoomBy(1.1), "-": () => zoomBy(1 / 1.1),
    };
    if (map[e.key]) { e.preventDefault(); map[e.key](); }
  };
  const wheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!adjustable || !path || !(e.ctrlKey || e.metaKey)) return;   // sin Ctrl, la rueda sigue desplazando la página
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.08 : 1 / 1.08);
  };

  return (
    <div className={styles.imageField} style={maxWidth ? { maxWidth } : undefined}>
      <span className={styles.imageLabel}>{label}</span>

      <div
        ref={frameRef}
        className={`${styles.preview} ${adjustable && path ? styles.previewAdjust : ""}`}
        style={{ aspectRatio: ratio }}
        {...(adjustable && path
          ? {
              tabIndex: 0, role: "group", "aria-label": `${label}: arrastra para mover; con las flechas mueves y con + y − haces zoom`,
              onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onKeyDown: key, onWheel: wheel,
            }
          : {})}
      >
        {path ? (
          <Image
            src={mediaUrl(path)} alt="" fill sizes="320px" unoptimized draggable={false}
            className={styles.previewImg} style={fitStyle(fit, frame)}
            onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setFit((f) => constrainFit(normalizeFit({ ...f, ar: w / h }), frame)); }}
          />
        ) : (
          <span>Sin imagen</span>
        )}
      </div>

      {adjustable && path && (
        <div className={styles.fitBar} role="group" aria-label={`Encuadre de ${label}`}>
          <button type="button" className={styles.btnGhost} onClick={() => zoomBy(1 / 1.15)} disabled={fit.zoom <= ZOOM_MIN} aria-label="Alejar (zoom −)">−</button>
          <input
            type="range" min={ZOOM_MIN * 100} max={ZOOM_MAX * 100} step={5} value={Math.round(fit.zoom * 100)}
            onChange={(e) => update({ zoom: Number(e.target.value) / 100 })} aria-label="Zoom" className={styles.zoomRange}
          />
          <button type="button" className={styles.btnGhost} onClick={() => zoomBy(1.15)} disabled={fit.zoom >= ZOOM_MAX} aria-label="Acercar (zoom +)">+</button>
          <output className={styles.zoomValue}>{Math.round(fit.zoom * 100)}%</output>
          <button type="button" className={styles.btnGhost} onClick={() => setFit((f) => ({ ...DEFAULT_FIT, ar: f.ar }))} disabled={isDefaultFit(fit)}>Rellenar y centrar</button>
          <button type="button" className={styles.btnGhost} onClick={showWhole}>Ver completa</button>
        </div>
      )}

      <input type="hidden" name={name} value={path ?? ""} />
      {fitName && <input type="hidden" name={fitName} value={path && !isDefaultFit(fit) ? JSON.stringify(fit) : ""} />}

      <div className={styles.imageActions}>
        <button type="button" className={styles.btnGhost} onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? "Subiendo…" : path ? "Cambiar imagen" : "Subir imagen"}
        </button>
        {path && !busy && (
          <button type="button" className={styles.btnGhost} onClick={() => { setPath(null); setFit(DEFAULT_FIT); }}>Quitar</button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={onFile} hidden aria-label={`Elegir archivo: ${label}`} />
      <p className={styles.smallHint}>
        {hint}
        {adjustable && path ? " Arrastra la foto para moverla y usa − / + o el control para el zoom (en pantallas táctiles, también pellizcar). Se ve tal como quedará en el sitio." : ""}
      </p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}
