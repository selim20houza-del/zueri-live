/** Foto oder Video? An den ersten Bytes erkannt (nicht dem Dateinamen oder Browser trauen) */
export function mediaKind(b: Uint8Array): "photo" | "video" | null {
  const text = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "photo"; // JPEG
  if (b[0] === 0x89 && text(1, 4) === "PNG") return "photo";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "photo";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video"; // WebM
  // MP4 und MOV (ältere MOV-Dateien beginnen ohne «ftyp»)
  if (["ftyp", "moov", "mdat", "wide", "free", "skip"].includes(text(4, 8))) return "video";
  return null;
}
