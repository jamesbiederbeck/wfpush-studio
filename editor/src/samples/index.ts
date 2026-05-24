import watchfaceXml from "./watchface.xml";
import dialPng from "./dial.png";
import previewPng from "./preview.png";
import type { Project } from "../ui/state/projects.js";

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)![1];
  const bytes = atob(b64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export const SAMPLE_PROJECT: Project = {
  slug: "helloworld_sample",
  label: "Helloworld (sample)",
  xml: watchfaceXml as string,
  files: [
    { name: "dial.png",    blob: dataUrlToBlob(dialPng as string) },
    { name: "preview.png", blob: dataUrlToBlob(previewPng as string) },
  ],
};
