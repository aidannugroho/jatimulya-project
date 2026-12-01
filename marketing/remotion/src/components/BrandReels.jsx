import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getPalette } from "../palette.js";

const type = {
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontWeight: 400,
};

export const BrandReels = ({ headline, subline, cta, palette }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const c = getPalette(palette);
  const enter = spring({ frame, fps, config: { damping: 18, mass: 0.9, stiffness: 110 } });
  const fade = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const out = interpolate(frame, [durationInFrames - 22, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shift = interpolate(enter, [0, 1], [110, 0]);
  const drift = interpolate(frame, [0, durationInFrames], [0, -90]);

  return (
    <AbsoluteFill style={{ backgroundColor: c.bg, color: c.ink, opacity: out }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 78% 18%, ${c.glow}55, transparent 42%), linear-gradient(160deg, ${c.bg} 0%, ${c.soft} 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 760,
          height: 760,
          borderRadius: "50%",
          border: `2px solid ${c.accent}44`,
          right: -180,
          top: 180 + drift,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 420,
          height: 420,
          borderRadius: "50%",
          backgroundColor: `${c.accent}18`,
          left: -120,
          bottom: 260 - drift / 2,
        }}
      />

      <AbsoluteFill
        style={{
          padding: "150px 96px 110px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: fade,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 54, height: 4, backgroundColor: c.accent }} />
          <span style={{ fontSize: 28, letterSpacing: 4, textTransform: "uppercase" }}>
            Jatimulya Residence
          </span>
        </div>

        <div style={{ transform: `translateY(${shift}px)` }}>
          <h1 style={{ ...type, fontSize: 104, lineHeight: 1.06, margin: "0 0 34px", maxWidth: 860 }}>
            {headline}
          </h1>
          <div style={{ width: 170, height: 6, backgroundColor: c.accent, marginBottom: 34 }} />
          <p style={{ fontSize: 44, lineHeight: 1.4, margin: 0, maxWidth: 830 }}>{subline}</p>
        </div>

        <div
          style={{
            alignSelf: "flex-start",
            backgroundColor: c.accent,
            color: "#fffdf8",
            padding: "22px 34px",
            borderRadius: 4,
            fontSize: 32,
          }}
        >
          {cta}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
