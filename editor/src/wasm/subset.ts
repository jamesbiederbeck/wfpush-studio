let hb: Awaited<ReturnType<typeof import("harfbuzzjs")["default"]>> | null = null;

async function getHb() {
  if (!hb) {
    const { default: init } = await import("harfbuzzjs");
    hb = await init();
  }
  return hb;
}

/** Extract all characters from <Text>...</Text> content in WFF XML. */
export function extractGlyphsFromXml(xml: string): Set<string> {
  const glyphs = new Set<string>();
  const templateRe = /<Template[^>]*>([\s\S]*?)<\/Template>/g;
  let m: RegExpExecArray | null;
  while ((m = templateRe.exec(xml)) !== null) {
    for (const ch of m[1]!.replace(/<[^>]+>/g, "")) {
      if (ch.trim()) glyphs.add(ch);
    }
  }
  return glyphs;
}

/**
 * Subset a TTF/OTF font to only include glyphs for the given character set.
 * Returns the subsetted font bytes.
 */
export async function subsetFont(ttf: Uint8Array, glyphs: Set<string>): Promise<Uint8Array> {
  const instance = await getHb();

  // harfbuzzjs subset API: create a face, subset it
  const blob = instance.createBlob(ttf);
  const face = instance.createFace(blob, 0);

  const input = instance.createSubsetInput();
  const unicodes = input.unicodes;

  for (const ch of glyphs) {
    unicodes.add(ch.codePointAt(0)!);
  }

  const subset = instance.hbSubset(face, input);
  const result = new Uint8Array(subset.data);

  subset.destroy();
  face.destroy();
  blob.destroy();
  input.destroy();

  return result;
}
