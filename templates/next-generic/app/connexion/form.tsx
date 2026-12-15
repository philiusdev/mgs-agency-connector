"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { CodeOtpSegmente } from "@/components/connexion/code-otp-segmente";

type Etape = "email" | "code";

/**
 * L'envoi du lien magique, puis — dans le même écran — la saisie du code.
 * Patron porté de la vitrine (`components/magic-link-form.tsx`), réduit au
 * gabarit : FR-only, retour `/admin`, aucune configuration publique requise
 * côté navigateur.
 *
 * LE LIEN RESTE LE CONTRAT : la première étape poste `{ email }` sur
 * `/api/connexion`, qui appelle `POST /v1/auth/lien` côté centre. Le code
 * part dans le même envoi par le relais `/api/auth/*` déjà monté par ce site
 * (`send-verification-otp` type `sign-in`, puis `sign-in/email-otp`) ; le
 * relais recopie les cookies de session, et la navigation vers `/admin`
 * laisse la page valider la session comme après un retour de lien. Si
 * l'envoi du code échoue, l'écran le dit sans masquer le lien déjà parti.
 */
export function ConnexionForm() {
  const routeur = useRouter();
  const [email, setEmail] = useState("");
  const [erreurEmail, setErreurEmail] = useState<string | null>(null);
  const champEmailRef = useRef<HTMLInputElement>(null);
  const [etape, setEtape] = useState<Etape>("email");
  const [envoi, setEnvoi] = useState(false);
  const [code, setCode] = useState("");
  const [erreurCode, setErreurCode] = useState<string | null>(null);
  const [verificationEnCours, setVerificationEnCours] = useState(false);
  const [renvoiEnCours, setRenvoiEnCours] = useState(false);
  const [cleCode, setCleCode] = useState(0);
  const codeEnvoyeRef = useRef(false);
  const verificationRef = useRef(false);

  async function envoyerLien(adresse: string): Promise<boolean> {
    try {
      const response = await fetch("/api/connexion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adresse }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async function envoyerCode(adresse: string): Promise<boolean> {
    try {
      const reponse = await fetch("/api/auth/email-otp/send-verification-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adresse, type: "sign-in" }),
      });
      return reponse.ok;
    } catch {
      return false;
    }
  }

  function signalerCodeNonEnvoye() {
    setErreurCode(
      "Le code à 6 chiffres n’a pas pu être envoyé. Utilisez le lien reçu par e-mail pour vous connecter, ou renvoyez le lien pour réessayer.",
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setErreurEmail("Adresse e-mail invalide.");
      requestAnimationFrame(() => champEmailRef.current?.focus());
      return;
    }
    setErreurEmail(null);
    setEnvoi(true);

    try {
      const response = await fetch("/api/connexion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const result = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setErreurCode(result?.error ?? "Connexion impossible. Réessayez dans un instant.");
        return;
      }
      setEtape("code");
    } catch {
      setErreurCode("Connexion impossible. Vérifiez votre connexion internet.");
    } finally {
      setEnvoi(false);
    }
  }

  // Le code part dès l'arrivée sur l'écran « code » : sans cet envoi, les
  // cases ne serviraient à rien.
  useEffect(() => {
    if (etape !== "code" || codeEnvoyeRef.current) return;
    codeEnvoyeRef.current = true;
    void envoyerCode(email.trim()).then((ok) => {
      if (!ok) signalerCodeNonEnvoye();
    });
    // L'adresse est figée au moment de l'envoi réussi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etape]);

  function effacerCode() {
    setCode("");
    setErreurCode(null);
    setCleCode((cle) => cle + 1);
  }

  async function verifierCode(codeComplet: string) {
    if (verificationRef.current) return;
    verificationRef.current = true;
    setVerificationEnCours(true);
    setErreurCode(null);
    try {
      const response = await fetch("/api/auth/sign-in/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: codeComplet }),
      });
      if (!response.ok) {
        // Refus générique : il ne révèle ni si le compte existe, ni les essais restants.
        effacerCode();
        setErreurCode("Connexion impossible. Réessayez dans un instant.");
        return;
      }
      // Activité de connexion (ancien comportement du gabarit, conservé).
      void fetch("/api/client-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "connexion" }),
        credentials: "same-origin",
        keepalive: true,
      }).catch((erreur: unknown) => {
        console.warn("[mgs-activity] Relais de connexion indisponible.", erreur instanceof Error ? erreur.name : "Erreur inconnue");
      });
      routeur.push("/admin");
      routeur.refresh();
    } catch {
      effacerCode();
      setErreurCode("Connexion impossible. Vérifiez votre connexion internet.");
    } finally {
      verificationRef.current = false;
      setVerificationEnCours(false);
    }
  }

  function saisirCode(nouvelleValeur: string) {
    setCode(nouvelleValeur);
    if (erreurCode) setErreurCode(null);
    if (nouvelleValeur.length === 6) {
      void verifierCode(nouvelleValeur);
    }
  }

  async function renvoyer() {
    if (renvoiEnCours || verificationEnCours) return;
    setRenvoiEnCours(true);
    const adresse = email.trim();
    const lienOk = await envoyerLien(adresse);
    if (!lienOk) {
      setErreurCode("Connexion impossible. Réessayez dans un instant.");
      setRenvoiEnCours(false);
      return;
    }
    const codeOk = await envoyerCode(adresse);
    effacerCode();
    if (!codeOk) signalerCodeNonEnvoye();
    setRenvoiEnCours(false);
  }

  function utiliserAutreAdresse() {
    codeEnvoyeRef.current = false;
    verificationRef.current = false;
    setEtape("email");
    effacerCode();
  }

  if (etape === "code") {
    return (
      <div>
        <p className="site-message" role="status">
          Un lien de connexion et un code à 6 chiffres (valable 10 minutes) ont été envoyés à cette adresse e-mail.
        </p>
        <CodeOtpSegmente
          key={cleCode}
          valeur={code}
          onValeurChange={saisirCode}
          libelle="Ou saisissez le code reçu par e-mail"
          erreur={erreurCode}
          desactive={verificationEnCours || renvoiEnCours}
          autoFocus
        />
        <div className="site-auth-actions">
          <button type="button" onClick={() => void renvoyer()} disabled={renvoiEnCours || verificationEnCours}>
            {renvoiEnCours ? "Envoi en cours" : "Renvoyer le lien"}
          </button>
          <button type="button" onClick={utiliserAutreAdresse} disabled={verificationEnCours}>
            Utiliser une autre adresse
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <label htmlFor="admin-email">Adresse e-mail</label>
      <input
        id="admin-email"
        ref={champEmailRef}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        required
        aria-invalid={erreurEmail ? true : undefined}
        aria-describedby={erreurEmail ? "connexion-email-erreur" : undefined}
        value={email}
        onChange={(event) => {
          if (erreurEmail) setErreurEmail(null);
          setEmail(event.target.value);
        }}
        placeholder="vous@exemple.com"
      />
      {erreurEmail && (
        <p id="connexion-email-erreur" className="site-message" role="alert">
          {erreurEmail}
        </p>
      )}
      {erreurCode && (
        <p className="site-message" role="alert">
          {erreurCode}
        </p>
      )}
      <button type="submit" disabled={envoi}>
        {envoi ? "Envoi…" : "Recevoir mon lien"}
      </button>
    </form>
  );
}
