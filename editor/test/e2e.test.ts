import { describe, it, expect, beforeAll } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWatchFaceApk } from "../src/apk/index.js";

const BUILD_TOOLS = "/usr/lib/android-sdk/build-tools/33.0.1";
const FIXTURE_DIR = new URL("../../fixtures/helloworld", import.meta.url).pathname;

let TEST_PEM = "";
let OUT_APK_PATH = "";

beforeAll(() => {
  // Generate a test RSA-2048 self-signed cert + key as a combined PEM.
  const keyFile = join(tmpdir(), "wfpush-test-key.pem");
  const certFile = join(tmpdir(), "wfpush-test-cert.pem");
  execSync(`openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out ${keyFile} 2>/dev/null`);
  execSync(`openssl req -new -x509 -days 3650 -subj '/CN=wfpush-test' -key ${keyFile} -out ${certFile}`);
  TEST_PEM = readFileSync(certFile, "utf-8") + "\n" + readFileSync(keyFile, "utf-8");

  const outDir = join(tmpdir(), "wfpush-e2e");
  mkdirSync(outDir, { recursive: true });
  OUT_APK_PATH = join(outDir, "test.apk");
}, 30_000);

describe("buildWatchFaceApk e2e", () => {
  it("produces a verifiable, well-formed APK", async () => {
    const dialPng = readFileSync(join(FIXTURE_DIR, "res/drawable/dial.png"));
    const previewPng = readFileSync(join(FIXTURE_DIR, "res/drawable/preview.png"));
    const watchfaceXml = readFileSync(join(FIXTURE_DIR, "res/raw/watchface.xml"), "utf-8");

    const apkBytes = await buildWatchFaceApk({
      pkgName: "xyz.hiddencove.wfpush.face.test",
      label: "Test Face",
      drawables: new Map([
        ["dial", dialPng],
        ["preview", previewPng],
      ]),
      watchfaceXml,
      combinedPem: TEST_PEM,
    });

    expect(apkBytes.length).toBeGreaterThan(1000);
    writeFileSync(OUT_APK_PATH, apkBytes);

    // apksigner verify
    const verifyOut = execSync(`${BUILD_TOOLS}/apksigner verify --verbose ${OUT_APK_PATH}`, { encoding: "utf-8" });
    expect(verifyOut).toContain("Verifies");

    // aapt2 dump badging
    const badging = execSync(`${BUILD_TOOLS}/aapt2 dump badging ${OUT_APK_PATH}`, { encoding: "utf-8" });
    expect(badging).toContain("xyz.hiddencove.wfpush.face.test");
    expect(badging).toContain("application-label:'Test Face'");

    // aapt2 dump resources — verify all expected resource entries
    const resources = execSync(`${BUILD_TOOLS}/aapt2 dump resources ${OUT_APK_PATH}`, { encoding: "utf-8" });
    expect(resources).toContain("drawable/dial");
    expect(resources).toContain("drawable/preview");
    expect(resources).toContain("raw/watchface");
  }, 60_000);
});
