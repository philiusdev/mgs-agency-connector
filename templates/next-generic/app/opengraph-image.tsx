import { ImageResponse } from "next/og";

import { chargerModeleSite, normaliserNomSite } from "@/lib/site-starters";

export const alt = "Aperçu du site client";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function Image() {
  const modele = chargerModeleSite(process.env.MGS_SITE_TYPE);
  const nomSite = normaliserNomSite(process.env.MGS_SITE_NAME);
  const { fond, accent, texte } = modele.palette;
  const nomAffiche = nomSite.length > 56 ? `${nomSite.slice(0, 53)}…` : nomSite;
  const tailleNom = nomAffiche.length > 38 ? 40 : nomAffiche.length > 24 ? 54 : nomAffiche.length > 14 ? 68 : 84;
  const initiale = nomSite.trim().charAt(0).toUpperCase() || "✦";

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        padding: "54px",
        background: `linear-gradient(135deg, ${fond}, #fffefa)`,
        color: texte,
        fontFamily: "Arial, sans-serif",
      }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: -180,
          right: -120,
          width: 520,
          height: 520,
          borderRadius: 260,
          border: `2px solid ${accent}26`,
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: -220,
          left: -140,
          width: 460,
          height: 460,
          borderRadius: 230,
          background: `${accent}14`,
        }}
      />
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "40px",
          padding: "46px 56px",
          border: `1px solid ${accent}30`,
          borderRadius: "34px",
          background: "#fffefa",
        }}>
        <div
          style={{
            display: "flex",
            flex: 1,
            height: "100%",
            flexDirection: "column",
            justifyContent: "space-between",
            minWidth: 0,
          }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", color: accent, fontSize: 25, fontWeight: 700 }}>
            <div
              style={{
                display: "flex",
                width: 40,
                height: 40,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 20,
                background: accent,
                color: "#fffefa",
              }}>
              <div style={{ display: "flex", width: 14, height: 14, background: "#fffefa", transform: "rotate(45deg)" }} />
            </div>
            <div style={{ display: "flex", maxWidth: 440, overflow: "hidden", whiteSpace: "nowrap" }}>{nomAffiche}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", color: accent, fontSize: 20, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              <div style={{ display: "flex", width: 34, height: 3, background: accent }} />
              {modele.libelle}
            </div>
            <div
              style={{
                display: "flex",
                maxWidth: 650,
                fontFamily: "Georgia, serif",
                fontSize: tailleNom,
                lineHeight: 1.06,
                letterSpacing: "-0.035em",
                color: texte,
                overflowWrap: "break-word",
              }}>
              {nomAffiche}
            </div>
            <div style={{ display: "flex", maxWidth: 560, color: "#5f6a63", fontSize: 22, lineHeight: 1.4 }}>
              {modele.accroche}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px", color: accent, fontSize: 20 }}>
            <div style={{ display: "flex", width: 46, height: 3, background: accent }} />
            Découvrez notre univers
          </div>
        </div>

        <div
          style={{
            display: "flex",
            width: 270,
            height: 270,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 135,
            background: `linear-gradient(140deg, ${accent}26, ${accent}0d)`,
            border: `1px solid ${accent}33`,
          }}>
          <div
            style={{
              display: "flex",
              width: 196,
              height: 196,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 98,
              border: `1px solid ${accent}40`,
              color: accent,
              fontFamily: "Georgia, serif",
              fontSize: 108,
              lineHeight: 1,
            }}>
            {initiale}
          </div>
        </div>
      </div>
    </div>,
    size,
  );
}
