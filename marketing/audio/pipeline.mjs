import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const lines = JSON.parse(readFileSync(join(here, "lines.json"), "utf8")).items || [];
const voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
const modelId = process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";

function ffmpeg(args) {
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
}

async function synthesize(text, target) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY belum diset");
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "content-type": "application/json",
      accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });
  if (!response.ok) throw new Error(`ElevenLabs HTTP ${response.status}: ${await response.text()}`);
  writeFileSync(target, Buffer.from(await response.arrayBuffer()));
}

function mix(voiceFile, output) {
  const bed = process.env.MUSIC_BED;
  if (!bed) {
    ffmpeg(["-y", "-i", voiceFile, "-c:a", "aac", "-b:a", "128k", output]);
    return;
  }
  ffmpeg([
    "-y",
    "-i", voiceFile,
    "-stream_loop", "-1", "-i", bed,
    "-filter_complex", "[1:a]volume=0.16[bed];[0:a][bed]amix=inputs=2:duration=first:dropout_transition=0",
    "-shortest",
    "-c:a", "aac",
    "-b:a", "128k",
    output,
  ]);
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const selected = process.env.AUDIO_SLOT
    ? lines.filter((item) => item.slot_id === process.env.AUDIO_SLOT)
    : lines;
  if (!selected.length) throw new Error("Tidak ada baris voiceover yang cocok");

  for (const item of selected) {
    const voiceFile = join(outDir, `${item.slot_id}-voice.mp3`);
    if (process.env.VOICE_INPUT) {
      copyFileSync(process.env.VOICE_INPUT, voiceFile);
    } else {
      await synthesize(item.text, voiceFile);
    }
    const output = join(outDir, `${item.slot_id}.m4a`);
    mix(voiceFile, output);
    console.log(`Audio siap: ${output}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
