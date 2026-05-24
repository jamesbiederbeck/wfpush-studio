import { loadSettings, saveSettings, type Settings } from "../state/settings.js";

export function renderSettings(container: HTMLElement, onSave: (s: Settings) => void): void {
  const s = loadSettings();

  container.innerHTML = `
    <div class="settings-panel">
      <h3>Watch Connection</h3>
      <label>IP <input id="s-ip" type="text" value="${s.watchIp}" placeholder="192.168.x.x" /></label>
      <label>Port <input id="s-port" type="number" value="${s.watchPort}" /></label>
      <label>PSK <input id="s-psk" type="text" value="${s.psk}" placeholder="6-digit code from watch" /></label>
      <button id="s-save">Save</button>
      <button id="s-export-key">Export signing key (PEM)</button>
    </div>
  `;

  container.querySelector("#s-save")!.addEventListener("click", () => {
    const updated: Settings = {
      watchIp: (container.querySelector("#s-ip") as HTMLInputElement).value.trim(),
      watchPort: parseInt((container.querySelector("#s-port") as HTMLInputElement).value, 10) || 8080,
      psk: (container.querySelector("#s-psk") as HTMLInputElement).value.trim(),
    };
    saveSettings(updated);
    onSave(updated);
  });

  container.querySelector("#s-export-key")!.addEventListener("click", async () => {
    const { loadOrCreateKeypair, exportAsPemBlob } = await import("../../apk/keystore.js");
    const kp = await loadOrCreateKeypair();
    const blob = exportAsPemBlob(kp);
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: "wfpush-signing.pem" });
    a.click();
    URL.revokeObjectURL(url);
  });
}
