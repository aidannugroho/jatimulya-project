import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const calendar = JSON.parse(readFileSync(join(here, "calendar.json"), "utf8"));
const lines = [
  "-- Upgrade untuk database yang sudah dibuat sebelum kolom props_json ditambahkan.",
  "ALTER TABLE ig_posts ADD COLUMN props_json TEXT;",
  "",
];
for (const slot of calendar.slots) {
  const props = JSON.stringify({ ...slot.props, composition: slot.composition });
  lines.push(`UPDATE ig_posts SET props_json = '${props}' WHERE slot_id = '${slot.id}';`);
}
writeFileSync(join(root, "migrations", "marketing-props.sql"), `${lines.join("\n")}\n`, "utf8");
console.log(`migrations/marketing-props.sql ditulis: ${calendar.slots.length} update`);
