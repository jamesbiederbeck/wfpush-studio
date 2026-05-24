export interface WffManifestParams {
  pkgName: string;
  label: string;
  versionCode: number;
  versionName: string;
  wffVersion?: number; // default 2
  minSdk?: number;     // default 33 (Watch Face Push API requirement)
  targetSdk?: number;  // default 35
}

/** Returns a plain XML AndroidManifest.xml string for a WFF resource-only APK. */
export function buildManifestXml(p: WffManifestParams): string {
  const wffVer = p.wffVersion ?? 2;
  const minSdk = p.minSdk ?? 33;
  const targetSdk = p.targetSdk ?? 35;

  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${p.pkgName}"
    android:versionCode="${p.versionCode}"
    android:versionName="${p.versionName}">

    <uses-sdk
        android:minSdkVersion="${minSdk}"
        android:targetSdkVersion="${targetSdk}" />

    <uses-feature android:name="android.hardware.type.watch" />

    <application
        android:label="${escapeXml(p.label)}"
        android:hasCode="false">

        <property
            android:name="com.google.wear.watchface.format.version"
            android:value="${wffVer}" />
    </application>

</manifest>
`;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
