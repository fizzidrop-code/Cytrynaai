// Skleja każdy film w jeden samodzielny plik HTML.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : ["01", "02", "03", "04"]) {
  const r = await build({ entryPoints: [path.join(here, `film${n}.js`)], bundle: true, minify: true, format: "esm", write: false, target: "es2022", charset: "utf8", legalComments: "inline", loader: { ".woff2": "dataurl", ".webp": "dataurl", ".html": "text" } });
  const js = r.outputFiles[0].text.replaceAll("</script", "<\\/script");
  const out = path.join(here, "..", `YUZU_AD_${n}.html`);
  fs.writeFileSync(out, `<!DOCTYPE html>\n<html lang="pl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Yuzu</title>\n</head>\n<body>\n<script type="module">\n${js}\n</script>\n</body>\n</html>\n`);
  console.log(path.basename(out), (fs.statSync(out).size / 1e6).toFixed(2), "MB");
}
