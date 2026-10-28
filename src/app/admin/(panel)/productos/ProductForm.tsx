"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { SCREEN_TYPES } from "@/content/catalog";
import { parseFit } from "@/lib/fit";
import { createProduct, deleteProduct, updateProduct, type FormState } from "../../actions";
import { ImageField } from "../../ImageField";
import { slugify } from "../../useAdminForm";
import styles from "../../admin.module.css";

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  category_id: string | null;
  tagline_es: string | null;
  tagline_en: string | null;
  color: string | null;
  site_url: string | null;
  screen: string;
  banner_desktop: string | null;
  banner_mobile: string | null;
  banner_url: string | null;
  banner_desktop_fit: unknown;
  banner_mobile_fit: unknown;
  status: "draft" | "published";
  sort_order: number;
};

export type CategoryOption = { id: string; label: string };

const initial: FormState = { ok: false, message: "" };

type Props =
  | { mode: "edit"; product: ProductRow; categories: CategoryOption[] }
  | { mode: "create"; categories: CategoryOption[]; nextOrder: number };

export function ProductForm(props: Props) {
  const creating = props.mode === "create";
  const p = props.mode === "edit" ? props.product : null;
  const [state, action, pending] = useActionState(creating ? createProduct : updateProduct, initial);
  const [delState, delAction, deleting] = useActionState(deleteProduct, initial);
  const [confirming, setConfirming] = useState(false);
  const [draftFolder] = useState(() => crypto.randomUUID());
  const formRef = useRef<HTMLFormElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const slugTouched = useRef(false);
  const id = `p-${p?.slug ?? "nuevo"}`;
  const folder = p?.id ?? draftFolder;

  // Tras crear un producto, el formulario queda limpio (también las imágenes) para el siguiente.
  useEffect(() => {
    if (creating && state.ok) {
      formRef.current?.reset();
      slugTouched.current = false;
    }
  }, [creating, state]);

  // Se envía con onSubmit (y no con action=) para conservar lo escrito si el guardado falla.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  const onDelete = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => delAction(data));
  };

  return (
    <div className={styles.foldInner}>
      <form ref={formRef} onSubmit={onSubmit} className={creating ? styles.newForm : styles.cardForm} aria-labelledby={id}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <header>
          <h2 id={id}>{p ? p.name : "Nuevo producto"}</h2>
          {p && <small>/{p.slug}</small>}
        </header>

        <div className={styles.grid}>
          <label>
            Nombre
            <input
              name="name" defaultValue={p?.name ?? ""} required maxLength={120}
              onInput={(e) => {
                if (creating && !slugTouched.current && slugRef.current) slugRef.current.value = slugify(e.currentTarget.value);
              }}
            />
          </label>
          {creating && (
            <label>
              Identificador (para la dirección interna)
              <input ref={slugRef} name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Solo letras minúsculas, números y guiones" onInput={() => { slugTouched.current = true; }} />
            </label>
          )}
          <label>
            Categoría
            <select name="category_id" defaultValue={p?.category_id ?? ""} required>
              <option value="" disabled>Elige una categoría…</option>
              {props.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label>
            Enlace del producto
            <input name="site_url" type="url" defaultValue={p?.site_url ?? ""} placeholder="https://… (vacío = abrir WhatsApp)" />
          </label>
          <label>
            Descripción corta (español)
            <input name="tagline_es" defaultValue={p?.tagline_es ?? ""} maxLength={200} />
          </label>
          <label>
            Descripción corta (inglés)
            <input name="tagline_en" defaultValue={p?.tagline_en ?? ""} maxLength={200} />
          </label>
          <label>
            Pantalla de ejemplo (si no hay banner)
            <select name="screen" defaultValue={p?.screen ?? "store"}>
              {SCREEN_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <label>
            Color
            <input name="color" type="color" defaultValue={p?.color ?? "#19B5FF"} />
          </label>
          <label>
            Estado
            <select name="status" defaultValue={p?.status ?? "published"}>
              <option value="published">Publicado</option>
              <option value="draft">Borrador (oculto)</option>
            </select>
          </label>
          <label>
            Orden
            <input name="sort_order" type="number" min={0} max={9999}
              defaultValue={p?.sort_order ?? (props.mode === "create" ? props.nextOrder : 0)} />
          </label>
        </div>

        <label className={styles.stack}>
          Al hacer clic en el banner abre
          <input name="banner_url" defaultValue={p?.banner_url ?? ""} maxLength={500} placeholder="Vacío = el enlace del producto" />
          <span className={styles.smallHint}>Puede ser https://…, mailto:…, tel:… o #ancla. Si lo dejas vacío, el banner abre el enlace del producto.</span>
        </label>

        <div className={styles.images} key={state.nonce ?? 0}>
          <ImageField
            name="banner_desktop" label="Banner de escritorio" prefix={`products/${folder}`} ratio="16 / 10"
            fitName="banner_desktop_fit" initialFit={parseFit(p?.banner_desktop_fit)}
            initial={p?.banner_desktop ?? null} hint="Se ve en la pantalla del portátil. Recomendado 1600 × 1000 px (16:10). PNG, JPG, WebP o AVIF, máx. 5 MB."
          />
          <ImageField
            name="banner_mobile" label="Banner móvil" prefix={`products/${folder}`} ratio="9 / 18" maxWidth={260}
            fitName="banner_mobile_fit" initialFit={parseFit(p?.banner_mobile_fit)}
            initial={p?.banner_mobile ?? null} hint="Se ve en la pantalla del teléfono. Recomendado 540 × 1080 px (9:18). PNG, JPG, WebP o AVIF, máx. 5 MB."
          />
        </div>

        <footer>
          <button type="submit" className="btn btn-sun" disabled={pending}>
            {pending ? "Guardando…" : creating ? "Crear producto" : "Guardar"}
          </button>
          {state.message && (
            <p role={state.ok ? "status" : "alert"} className={state.ok ? styles.ok : styles.error}>{state.message}</p>
          )}
          {p?.site_url && (
            <a href={p.site_url} target="_blank" rel="noopener noreferrer" className={styles.link}>Probar enlace ↗</a>
          )}
        </footer>
      </form>

      {p && (
        <form onSubmit={onDelete} className={styles.danger}>
          <input type="hidden" name="id" value={p.id} />
          {confirming ? (
            <>
              <span>¿Eliminar «{p.name}»? No se puede deshacer.</span>
              <button type="submit" className={styles.btnDanger} disabled={deleting}>{deleting ? "Eliminando…" : "Sí, eliminar"}</button>
              <button type="button" className={styles.btnGhost} onClick={() => setConfirming(false)}>Cancelar</button>
            </>
          ) : (
            <button type="button" className={styles.btnGhost} onClick={() => setConfirming(true)}>Eliminar producto</button>
          )}
          {delState.message && !delState.ok && <p role="alert" className={styles.error}>{delState.message}</p>}
        </form>
      )}
    </div>
  );
}
