import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { deconnecterCentre } from "../lib/auth-centre";
import {
  chargerSessionCentre,
  effacerSessionCentre,
  sauverSessionCentre,
  type SessionCentre,
} from "../lib/session";

type AuthContextValue = {
  apiUrl: string;
  websiteUrl: string;
  session: SessionCentre | null;
  loading: boolean;
  connecter: (session: SessionCentre) => Promise<void>;
  deconnecter: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  apiUrl,
  websiteUrl,
  children,
}: {
  apiUrl: string;
  websiteUrl: string;
  children: ReactNode;
}) {
  const [session, setSession] = useState<SessionCentre | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void chargerSessionCentre()
      .then((saved) => {
        if (active) setSession(saved);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function connecter(next: SessionCentre) {
    await sauverSessionCentre(next);
    setSession(next);
  }

  async function deconnecter() {
    const current = session;
    setSession(null);
    if (current) await deconnecterCentre(apiUrl, current.token);
    await effacerSessionCentre().catch(() => undefined);
  }

  return (
    <AuthContext.Provider value={{ apiUrl, websiteUrl, session, loading, connecter, deconnecter }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Le contexte d’authentification mobile est absent.");
  return context;
}
