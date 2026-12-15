import * as SecureStore from "expo-secure-store";

export type UtilisateurCentre = {
  id: string;
  email: string;
  name: string;
};

export type SessionCentre = {
  token: string;
  user: UtilisateurCentre;
};

// Clés propres au centre : une ancienne session d'un autre fournisseur
// n'est jamais relue — la reconnexion par code e-mail est exigée.
const TOKEN_KEY = "mgs-centre-token";
const USER_KEY = "mgs-centre-user";

export async function chargerSessionCentre(): Promise<SessionCentre | null> {
  try {
    const [token, userRaw] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY),
    ]);
    if (!token || !userRaw) return null;
    const user = JSON.parse(userRaw) as Partial<UtilisateurCentre>;
    if (!user.id || !user.email) return null;
    return { token, user: { id: user.id, email: user.email, name: user.name ?? "" } };
  } catch {
    return null;
  }
}

export async function sauverSessionCentre(session: SessionCentre): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(TOKEN_KEY, session.token),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user)),
  ]);
}

export async function effacerSessionCentre(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}
