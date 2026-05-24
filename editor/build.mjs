import * as esbuild from "esbuild";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const outdir = "../watchapp/src/main/assets/editor";

import { copyFileSync } from "node:fs";

mkdirSync(outdir, { recursive: true });
copyFileSync("vendor/pack-wasm/pack_wasm_bg.wasm", `${outdir}/pack_wasm_bg.wasm`);

await esbuild.build({
  entryPoints: ["src/ui/app.ts"],
  bundle: true,
  outfile: `${outdir}/bundle.js`,
  format: "esm",
  platform: "browser",
  target: ["chrome112"],  // Wear OS 4+ WebView
  sourcemap: true,
  minify: process.env.NODE_ENV === "production",
  external: ["node:fs", "node:url"],
  loader: {
    ".wasm": "binary",
    ".png": "dataurl",
    ".xml": "text",
  },
});

// Minimal HTML shell
writeFileSync(
  `${outdir}/index.html`,
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WF Push Editor</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; font-family: system-ui, sans-serif; background: #1a1a1a; color: #e0e0e0; }
    #app { display: flex; height: 100%; }
  </style>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="assets/bundle.js"></script>
</body>
</html>
`,
);

console.log("Build complete →", outdir);
