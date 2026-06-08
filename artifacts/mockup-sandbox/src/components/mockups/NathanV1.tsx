import { useEffect, useRef } from "react";
import { drawPortrait } from "../portraitDraw";

const CFG = {
  skinTone: 3,
  faceIdx: 5,
  hairIdx: 17,           // Short Fade
  hairColor: "#1a1612",
  eyeColor: "#4a2a10",
  eyebrowStyle: "thick",
  facialHair: "mustache",  // thick horseshoe sports mustache
  clothingColor: "#1e2e42",
};

export default function NathanV1() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPortrait(ctx, 0, 0, canvas.width, canvas.height, CFG);
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg,#0d1117 0%,#0f1a2a 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Courier New', monospace",
    }}>
      <div style={{
        background: "linear-gradient(180deg,#162338 0%,#0d1520 100%)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 8,
        padding: "20px 20px 16px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
        minWidth: 180,
      }}>
        {/* Team accent bar */}
        <div style={{
          width: "100%",
          height: 3,
          background: "linear-gradient(90deg,transparent,#c8a227,transparent)",
          borderRadius: 2,
          marginBottom: 4,
        }} />

        {/* Portrait canvas — 5× the 32×40 grid */}
        <canvas
          ref={ref}
          width={160}
          height={200}
          style={{
            imageRendering: "pixelated",
            borderRadius: 4,
          }}
        />

        {/* Player name */}
        <div style={{ textAlign: "center" }}>
          <div style={{
            color: "#ffffff",
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}>
            Nathan Brooks
          </div>
          <div style={{
            color: "#c8a227",
            fontSize: 10,
            letterSpacing: "0.10em",
            marginTop: 2,
          }}>
            WR · #18
          </div>
        </div>

        {/* Style tag */}
        <div style={{
          background: "rgba(200,162,39,0.14)",
          border: "1px solid rgba(200,162,39,0.35)",
          borderRadius: 4,
          padding: "3px 10px",
          color: "#c8a227",
          fontSize: 9,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          fontWeight: 700,
        }}>
          Short Fade · Horseshoe Stache
        </div>
      </div>
    </div>
  );
}
