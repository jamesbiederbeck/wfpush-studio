import type { Project } from "../state/projects.js";
import { saveProject } from "../state/projects.js";
import type { Settings } from "../state/settings.js";
import { postApk } from "../../client/push.js";
import { loadOrCreateKeypair } from "../../apk/keystore.js";
import { buildWatchFaceApk } from "../../apk/index.js";

export function renderBuildPanel(container: HTMLElement, getProject: () => Project, getSettings: () => Settings): void {
  container.innerHTML = `
    <div class="build-panel">
      <button id="btn-build" class="btn-primary">Build &amp; Push</button>
      <div id="build-status" class="build-status"></div>
    </div>
  `;

  const statusEl = container.querySelector("#build-status") as HTMLElement;

  function setStatus(msg: string, isError = false) {
    statusEl.textContent = msg;
    statusEl.className = `build-status ${isError ? "error" : "info"}`;
  }

  container.querySelector("#btn-build")!.addEventListener("click", async () => {
    const project = getProject();
    const settings = getSettings();

    setStatus("Building APK…");

    try {
      const keypair = await loadOrCreateKeypair();

      // Collect drawables from project files
      const drawables = new Map<string, Uint8Array>();
      for (const file of project.files) {
        if (file.name.endsWith(".png")) {
          const name = file.name.replace(/\.png$/, "");
          drawables.set(name, new Uint8Array(await file.blob.arrayBuffer()));
        }
      }

      const fonts = new Map<string, Uint8Array>();
      for (const file of project.files) {
        if (file.name.endsWith(".ttf") || file.name.endsWith(".otf")) {
          const name = file.name.replace(/\.(ttf|otf)$/, "");
          fonts.set(name, new Uint8Array(await file.blob.arrayBuffer()));
        }
      }

      const apkBytes = await buildWatchFaceApk({
        pkgName: "xyz.hiddencove.wfpush.watchfacepush.user",
        label: project.label,
        drawables,
        fonts: fonts.size > 0 ? fonts : undefined,
        watchfaceXml: project.xml,
        combinedPem: keypair.combinedPem,
      });

      await saveProject({ ...project, lastBuilt: new Date() });
      setStatus(`Built ${(apkBytes.length / 1024).toFixed(1)} KB — pushing to watch…`);

      if (!settings.watchIp) {
        setStatus("No watch IP configured. Go to Settings.", true);
        return;
      }

      const result = await postApk(apkBytes, project.slug, settings);

      if (result.status === "ok") {
        await saveProject({ ...project, lastInstalled: new Date() });
        setStatus("Installed ✓");
      } else {
        const msg = result.failures?.join("\n") ?? result.error ?? "unknown error";
        setStatus(`Install failed:\n${msg}`, true);
      }
    } catch (err) {
      console.error(err);
      setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`, true);
    }
  });
}
