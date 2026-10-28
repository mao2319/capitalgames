"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { signIn, type FormState } from "../actions";
import styles from "../admin.module.css";

const initial: FormState = { ok: false, message: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, initial);

  // Se envía con onSubmit (y no con action=) para que React no vacíe los campos tras un error.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className={styles.form}>
      <label>
        Correo
        <input name="email" type="email" autoComplete="username" required autoFocus />
      </label>
      <label>
        Clave
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.message && <p role="alert" className={styles.error}>{state.message}</p>}
      <button type="submit" className="btn btn-sun" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
