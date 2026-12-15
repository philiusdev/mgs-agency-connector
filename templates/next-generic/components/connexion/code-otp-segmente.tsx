"use client";

import { useId, useRef } from "react";

/**
 * La saisie du code de connexion à 6 chiffres, en cases segmentées.
 * Patron porté de la vitrine (`components/espace-client/code-otp-segmente.tsx`),
 * réduit au gabarit FR-only : le composant est contrôlé par le parent, il ne
 * connaît ni l'adresse e-mail ni l'endpoint — il rend des chiffres, le parent
 * les vérifie. L'erreur garde sa hauteur réservée pour ne pas décaler l'écran.
 */

export const CODE_OTP_LONGUEUR = 6;

function chiffresSeulement(texte: string): string {
  return texte.replace(/\D/g, "");
}

export function CodeOtpSegmente({
  valeur,
  onValeurChange,
  libelle,
  erreur = null,
  desactive = false,
  autoFocus = false,
}: {
  valeur: string;
  onValeurChange: (nouvelleValeur: string) => void;
  libelle: string;
  erreur?: string | null;
  desactive?: boolean;
  autoFocus?: boolean;
}) {
  const idLibelle = useId().replace(/:/g, "");
  const references = useRef<Array<HTMLInputElement | null>>([]);

  const cases = Array.from(
    { length: CODE_OTP_LONGUEUR },
    (_, index) => valeur[index] ?? "",
  );

  function concentrer(index: number) {
    const borne = Math.max(0, Math.min(CODE_OTP_LONGUEUR - 1, index));
    references.current[borne]?.focus();
  }

  function appliquer(nouveau: string, indexFocus?: number) {
    onValeurChange(chiffresSeulement(nouveau).slice(0, CODE_OTP_LONGUEUR));
    if (indexFocus !== undefined) concentrer(indexFocus);
  }

  // Écrit à partir de `index` : un chiffre avance d'une case, un collage (ou
  // une saisie rapide groupée par le clavier) remplit les suivantes.
  function ecrireDepuis(index: number, texte: string) {
    const chiffres = chiffresSeulement(texte);
    if (!chiffres) {
      appliquer(valeur.slice(0, index) + valeur.slice(index + 1), index);
      return;
    }
    const nouveau = (
      valeur.slice(0, index) + chiffres + valeur.slice(index + chiffres.length)
    ).slice(0, CODE_OTP_LONGUEUR);
    appliquer(nouveau, Math.min(index + chiffres.length, CODE_OTP_LONGUEUR - 1));
  }

  return (
    <div className="site-code">
      <span className="site-code-libelle" id={idLibelle}>
        {libelle}
      </span>
      <div className="site-code-cases" role="group" aria-labelledby={idLibelle}>
        {cases.map((chiffre, index) => (
          <input
            key={index}
            ref={(element) => {
              references.current[index] = element;
            }}
            className={chiffre ? "site-code-case site-code-case-remplie" : "site-code-case"}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Chiffre du code ${index + 1}`}
            aria-invalid={erreur ? true : undefined}
            disabled={desactive}
            autoFocus={autoFocus && index === 0}
            value={chiffre}
            onChange={(event) => ecrireDepuis(index, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && !chiffre && index > 0) {
                event.preventDefault();
                appliquer(valeur.slice(0, index - 1) + valeur.slice(index), index - 1);
              } else if (event.key === "ArrowLeft" && index > 0) {
                event.preventDefault();
                concentrer(index - 1);
              } else if (event.key === "ArrowRight" && index < CODE_OTP_LONGUEUR - 1) {
                event.preventDefault();
                concentrer(index + 1);
              } else if (event.key === "Delete" && chiffre) {
                event.preventDefault();
                appliquer(valeur.slice(0, index) + valeur.slice(index + 1), index);
              }
            }}
            onPaste={(event) => {
              event.preventDefault();
              ecrireDepuis(index, event.clipboardData.getData("text"));
            }}
            onFocus={(event) => event.target.select()}
          />
        ))}
      </div>
      <div className="site-code-erreur">
        {erreur ? (
          <p className="site-code-erreur-texte" role="alert">
            {erreur}
          </p>
        ) : null}
      </div>
    </div>
  );
}
