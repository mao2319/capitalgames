"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "./actions";

const initial: FormState = { ok: false, message: "" };

/**
 * Formulario del panel con una acción del servidor. Se envía con onSubmit (y no con action=) para que React
 * no vacíe los campos cuando el guardado falla.
 */
export function useAdminForm(action: (prev: FormState, data: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  };
  return { state, pending, onSubmit };
}

export const slugify = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
