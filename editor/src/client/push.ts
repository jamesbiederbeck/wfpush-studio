import type { Settings } from "../ui/state/settings.js";

export interface InstallResult {
  status: "ok" | "error";
  error?: string;
  failures?: string[];
}

export async function postApk(apkBytes: Uint8Array, slug: string, settings: Settings): Promise<InstallResult> {
  const url = `http://${settings.watchIp}:${settings.watchPort}/install`;
  const form = new FormData();
  form.append("apk", new Blob([apkBytes], { type: "application/vnd.android.package-archive" }), `${slug}.apk`);
  form.append("slug", slug);

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${settings.psk}` },
    body: form,
  });

  return (await response.json()) as InstallResult;
}
