import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getPalette } from "../palette.js";

export const TrendReels = ({ headline, subline, cta, palette, mode }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const c = getPalette(palette);
  const pop = spring({ frame, fps, config: { damping: 16, mass: 0.85, stiffness: 120 } });
  const scale = interpolate(pop, [0, 1], [0.9, 1]);
  const out = interpolate(frame, [durationInFrames - 22, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const progress = interpolate(frame, [0, durationInFrames], [0, 100]);
  const label = mode === "format" ? "FORMAT TREN" : "HOOK TREN";

  return (
    <AbsoluteFill style={{ backgroundColor: c.bg, color: c.ink, opacity: out }}>
      <AbsoluteFill
        style={{
          background: `linear-gradient(135deg, ${c.bg} 0%, ${c.soft} 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `repeating-linear-gradient(90deg, ${c.glow}22 0 2px, transparent 2px 90px)`,
          opacity: 0.5,
        }}
      />

      <AbsoluteFill
        style={{
          padding: "150px 90px 110px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              backgroundColor: c.accent,
              color: "#fffdf8",
              padding: "14px 24px",
              borderRadius: 999,
              fontSize: 26,
              letterSpacing: 2,
            }}
          >
            Trend Radar
          </span>
          <span style={{ fontSize: 24, letterSpacing: 3 }}>{label}</span>
        </div>

        <div style={{ transform: `scale(${scale})`, transformOrigin: "left center" }}>
          <h1
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontWeight: 400,
              fontSize: 100,
              lineHeight: 1.08,
              margin: "0 0 36px",
              maxWidth: 880,
            }}
          >
            {headline}
          </h1>
          <p style={{ fontSize: 44, lineHeight: 1.4, margin: 0, maxWidth: 840 }}>{subline}</p>
        </div>

        <div>
          <div style={{ fontSize: 32, marginBottom: 18 }}>{cta}</div>
          <div style={{ height: 8, backgroundColor: `${c.ink}22`, borderRadius: 99 }}>
            <div style={{ width: `${progress}%`, height: "100%", backgroundColor: c.accent, borderRadius: 99 }} />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
