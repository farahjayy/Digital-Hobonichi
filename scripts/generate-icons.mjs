// Generates PNG app icons from public/icons/icon.svg using sharp.
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const iconsDir = path.join(root, "public", "icons");
const svg = await readFile(path.join(iconsDir, "icon.svg"));

await sharp(svg, { density: 300 })
  .resize(192, 192)
  .png()
  .toFile(path.join(iconsDir, "icon-192.png"));

await sharp(svg, { density: 300 })
  .resize(512, 512)
  .png()
  .toFile(path.join(iconsDir, "icon-512.png"));

// Maskable: pad the artwork into the 80% safe zone on a solid background.
const inner = await sharp(svg, { density: 300 }).resize(408, 408).png().toBuffer();
await sharp({
  create: { width: 512, height: 512, channels: 4, background: "#FAF6F0" },
})
  .composite([{ input: inner, left: 52, top: 52 }])
  .png()
  .toFile(path.join(iconsDir, "icon-maskable-512.png"));

console.log("Icons generated in public/icons");
