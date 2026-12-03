import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, "..", "..");
const outDir = join(here, "out");
const args = process.argv.slice(2);
const listOnly = args.includes("--list");
const slotArg = args.find((arg) => arg.startsWith("--slot="));
const slotFilter = slotArg ? slotArg.slice("--slot=".length) : "";

const calendar = JSON.parse(readFileSync(join(projectRoot, "marketing", "content", "calendar.json"), "utf8"));

async function fetchSlots() {
  const base = process.env.MARKETING_API_BASE;
  const secret = process.env.MARKETING_DISPATCH_SECRET;
  if (!base || !secret) return calendar.slots;
  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/api/marketing/render-props`, {
      headers: { "x-marketing-secret": secret, accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data.ok || !Array.isArray(data.slots) || !data.slots.length) throw new Error("Render props kosong");
    return data.slots.map((slot) => {
      const local = calendar.slots.find((item) => item.id === slot.slot_id) || {};
      return {
        ...local,
        ...slot,
        media_key: slot.media_key || local.media_key,
        props: slot.props || local.props || {},
      };
    });
  } catch (error) {
    console.warn(`Gagal mengambil props dari API, pakai calendar.json: ${error.message}`);
    return calendar.slots;
  }
}

async function main() {
  const slots = await fetchSlots();
  const selected = slotFilter ? slots.filter((slot) => slot.id === slotFilter || slot.slot_id === slotFilter) : slots;
  if (!selected.length) throw new Error(`Slot tidak ditemukan: ${slotFilter}`);

  if (listOnly) {
    console.log(JSON.stringify(selected.map((slot) => ({
      id: slot.id || slot.slot_id,
      composition: slot.composition,
      format: slot.format,
      media_key: slot.media_key,
    })), null, 2));
    return;
  }

  mkdirSync(outDir, { recursive: true });
  const serveUrl = await bundle({ entryPoint: join(here, "src", "index.js") });
  const manifest = [];

  for (const slot of selected) {
    const id = slot.id || slot.slot_id;
    const inputProps = slot.props || {};
    const composition = await selectComposition({ serveUrl, id: slot.composition, inputProps });

    if (slot.format === "carousel") {
      const frames = [15, 45, 75, 105, 135];
      const files = [];
      for (let i = 0; i < frames.length; i += 1) {
        const output = join(outDir, `${id}-${i + 1}.png`);
        await renderStill({ composition, serveUrl, output, frame: frames[i], inputProps });
        files.push(output);
      }
      const base = String(slot.media_key || "").replace(/\.(png|jpe?g|webp)$/i, "");
      const upload = files.map((file, i) => ({ key: `${base}-${i + 1}.png`, file }));
      manifest.push({ id, media_key: slot.media_key, files, upload });
      console.log(`Rendered carousel ${id}: ${files.length} slide`);
    } else {
      const output = join(outDir, `${id}.mp4`);
      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        outputLocation: output,
        inputProps,
      });
      manifest.push({ id, media_key: slot.media_key, files: [output], upload: [{ key: slot.media_key, file: output }] });
      console.log(`Rendered reels ${id}: ${output}`);
    }
  }

  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
