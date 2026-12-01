import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { getPalette } from "../palette.js";

export const BrandCarousel = ({ slides, headline, subline, cta, palette }) => {
  const frame = useCurrentFrame();
  const c = getPalette(palette);
  const items = slides && slides.length ? slides : [{ headline, subline }];
  const index = Math.min(items.length - 1, Math.floor(frame / 30));
  const slide = items[index] || {};
  const opacity = interpolate(frame % 30, [0, 6], [0.4, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: c.bg, color: c.ink }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 20% 20%, ${c.glow}44, transparent 45%), linear-gradient(145deg, ${c.bg} 0%, ${c.soft} 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          padding: "110px 84px 90px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 26, letterSpacing: 3 }}>Jatimulya Residence</span>
          <span style={{ fontSize: 24, color: c.accent }}>{index + 1}/{items.length}</span>
        </div>

        <div>
          <h1
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontWeight: 400,
              fontSize: index === 0 ? 86 : 96,
              lineHeight: 1.1,
              margin: "0 0 32px",
            }}
          >
            {slide.headline || headline}
          </h1>
          <div style={{ width: 130, height: 5, backgroundColor: c.accent, marginBottom: 28 }} />
          <p style={{ fontSize: 40, lineHeight: 1.4, margin: 0 }}>{slide.subline || subline}</p>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 20 }}>
          <span style={{ fontSize: 26 }}>{cta}</span>
          <span style={{ fontSize: 24, color: c.accent }}>Geser &rarr;</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
