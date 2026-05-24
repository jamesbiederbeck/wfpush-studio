import init from "../../vendor/pack-wasm/pack_wasm.js";
import { build } from "../../vendor/pack-wasm/pack_wasm.js";
import { buildManifestXml, type WffManifestParams } from "./manifest.js";

let initialized = false;

async function ensureInit() {
  if (!initialized) {
    // In a browser context, pack_wasm_bg.wasm is fetched by URL.
    // In vitest (Node), we pass the WASM bytes directly.
    if (typeof document !== "undefined") {
      await init(new URL("pack_wasm_bg.wasm", import.meta.url));
    } else {
      const { readFileSync } = await import("node:fs");
      const { fileURLToPath } = await import("node:url");
      const wasmPath = fileURLToPath(new URL("../../vendor/pack-wasm/pack_wasm_bg.wasm", import.meta.url));
      const wasmBytes = readFileSync(wasmPath);
      await init({ module_or_path: wasmBytes });
    }
    initialized = true;
  }
}

export interface BuildWatchFaceApkParams extends Omit<WffManifestParams, "versionCode" | "versionName"> {
  versionCode?: number;
  versionName?: string;
  /** PNG files: name → bytes (without extension, e.g. "dial" not "dial.png") */
  drawables: Map<string, Uint8Array>;
  /** TTF/OTF files: name → bytes */
  fonts?: Map<string, Uint8Array>;
  /** Raw watchface XML content (will be stored as res/raw/watchface.xml) */
  watchfaceXml: string;
  /** Optional: watch_face_info.xml content; generated if omitted */
  watchFaceInfoXml?: string;
  /** Combined PEM string (cert + private key) for pack-wasm signing */
  combinedPem: string;
}

/** Builds a signed WFF watch face APK and returns the raw bytes. */
export async function buildWatchFaceApk(p: BuildWatchFaceApkParams): Promise<Uint8Array> {
  await ensureInit();

  const manifestXml = buildManifestXml({
    pkgName: p.pkgName,
    label: p.label,
    versionCode: p.versionCode ?? 1,
    versionName: p.versionName ?? "1.0",
    wffVersion: p.wffVersion,
    minSdk: p.minSdk,
    targetSdk: p.targetSdk,
  });

  const resources: PackResource[] = [];

  // drawables
  for (const [name, bytes] of p.drawables) {
    resources.push({ subdirectory: "drawable", name: `${name}.png`, contents_b64: toBase64(bytes) });
  }

  // fonts
  if (p.fonts) {
    for (const [name, bytes] of p.fonts) {
      resources.push({ subdirectory: "font", name: `${name}.ttf`, contents_b64: toBase64(bytes) });
    }
  }

  // watchface.xml
  resources.push({
    subdirectory: "raw",
    name: "watchface.xml",
    contents_b64: toBase64(new TextEncoder().encode(p.watchfaceXml)),
  });

  // watch_face_info.xml
  const infoXml = p.watchFaceInfoXml ?? defaultWatchFaceInfoXml(p.drawables.has("preview") ? "@drawable/preview" : "");
  resources.push({
    subdirectory: "xml",
    name: "watch_face_info.xml",
    contents_b64: toBase64(new TextEncoder().encode(infoXml)),
  });

  // strings.xml
  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${escapeXml(p.label)}</string>\n</resources>\n`;
  resources.push({
    subdirectory: "values",
    name: "strings.xml",
    contents_b64: toBase64(new TextEncoder().encode(stringsXml)),
  });

  const result_b64: string = build({
    manifest_b64: toBase64(new TextEncoder().encode(manifestXml)),
    resources,
    combined_pem_string: p.combinedPem,
    generate_aab: false,
  });

  return fromBase64(result_b64);
}

interface PackResource {
  subdirectory: string;
  name: string;
  contents_b64: string;
}

function defaultWatchFaceInfoXml(previewRef: string): string {
  const preview = previewRef ? `\n    <Preview value="${previewRef}" />` : "";
  return `<?xml version="1.0" encoding="utf-8"?>
<WatchFaceInfo>${preview}
    <Category value="CATEGORY_EMPTY" />
    <AvailableInRetail value="false" />
    <MultipleInstancesAllowed value="false" />
    <Editable value="false" />
</WatchFaceInfo>
`;
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
