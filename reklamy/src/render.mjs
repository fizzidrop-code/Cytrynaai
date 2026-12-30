// node src/render.mjs 01                pełny film do out/YUZU_AD_01.mp4
// node src/render.mjs 01 --sheet 0:30:1  arkusz podglądowy (od:do:krok, w sekundach)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const [n, flag, arg] = process.argv.slice(2);
const sheet = flag === "--sheet", patch = flag === "--patch"; // --patch 9.6:10.1,12:13 liczy od nowa tylko te sekundy
const dir = path.join(root, "out", sheet ? "sheet" + n : "frames" + n);
if (!patch) fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const long = { "03": 32 }[n] ?? 30; // sekundy
let jobs = Array.from({ length: long * 30 }, (_, i) => i);
if (patch) {
  const spans = arg.split(",").map((s) => s.split(":").map(Number));
  jobs = jobs.filter((i) => spans.some(([a, b]) => i / 30 >= a && i / 30 <= b));
}
if (sheet) {
  const [a, b, s] = arg.split(":").map(Number);
  jobs = [];
  for (let t = a; t < b - 1e-6; t += s) jobs.push(t);
}
const total = jobs.length, start = Date.now();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const queue = jobs.map((v, i) => [v, patch ? v : i]);
const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
await Promise.all(
  Array.from({ length: Math.min(4, total) }, async (_, w) => {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("BŁĄD", e.message));
    page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 300)));
    await page.goto(`file://${root}/YUZU_AD_${n}.html?render`);
    await page.waitForFunction("window.ready", null, { timeout: 120000 });
    if (w === 0) fs.writeFileSync(path.join(root, "out", `audio${n}.wav`), Buffer.from(await page.evaluate("wav()"), "base64"));
    for (let j; (j = queue.shift()); ) {
      const data = await page.evaluate(sheet ? `quick(${j[0]})` : `frame(${j[0]})`);
      fs.writeFileSync(path.join(dir, String(j[1]).padStart(4, "0") + ".jpg"), Buffer.from(data, "base64"));
      if (!sheet && j[1] % 150 === 0) console.log(j[1], ((Date.now() - start) / 1000).toFixed(0) + " s");
    }
  }),
);
await browser.close();
if (sheet) {
  const cols = 4;
  ff("-i", path.join(dir, "%04d.jpg"), "-vf", `scale=640:-1,tile=${cols}x${Math.ceil(total / cols)}:padding=4`, "-frames:v", "1", "-q:v", "3", path.join(root, "out", `sheet${n}.jpg`));
} else {
  ff("-framerate", "30", "-i", path.join(dir, "%04d.jpg"), "-i", path.join(root, "out", `audio${n}.wav`), "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", path.join(root, "out", `YUZU_AD_${n}.mp4`));
}
console.log("gotowe", ((Date.now() - start) / 1000).toFixed(0) + " s");
