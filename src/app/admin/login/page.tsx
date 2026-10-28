import { LoginForm } from "./LoginForm";
import styles from "../admin.module.css";

export const metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        <h1>Administración</h1>
        <p>Capital Games Colombia</p>
        <LoginForm />
      </div>
    </main>
  );
}
