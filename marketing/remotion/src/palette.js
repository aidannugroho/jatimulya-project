export const palettes = {
  sand: { bg: "#f6eee2", ink: "#2e2a26", accent: "#a64b2a", soft: "#e2d2bd", glow: "#c89156" },
  clay: { bg: "#f3e1d5", ink: "#3a2a23", accent: "#8e3b20", soft: "#e9c4ad", glow: "#c27043" },
  green: { bg: "#e8efe6", ink: "#24342b", accent: "#2f6b4f", soft: "#cbdccd", glow: "#79a884" },
  night: { bg: "#202a2b", ink: "#f6f1e8", accent: "#d6a45b", soft: "#33403f", glow: "#6f8c86" },
};

export function getPalette(name) {
  return palettes[name] || palettes.sand;
}
