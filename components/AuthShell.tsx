import type { ReactNode } from "react";
import BerriWave from "./berripop/BerriWave";

/** Branded frame around Clerk's sign-in and sign-up forms. */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell">
      <div className="auth-brand">
        <BerriWave size={72} />
        <span>berripop</span>
      </div>
      {children}
    </main>
  );
}
