const STORAGE_KEY = "wfpush-settings";

export interface Settings {
  watchIp: string;
  watchPort: number;
  psk: string;
}

const defaults: Settings = {
  watchIp: "",
  watchPort: 8080,
  psk: "",
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}
