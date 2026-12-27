/**
 * Vereinfacht Text für die Suche: Gross/klein, Akzente, Umlaute, Bindestriche und Apostrophe sind egal.
 * «Zürich», «Zurich» und «Zuerich» sind gleich, ebenso «Hip-Hop» und «hiphop».
 */
export const fold = (s: string) =>
  s.toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([aou])e/g, "$1")
    .replace(/[-–'’.]/g, "");

/** Kommen alle gesuchten Wörter vor? Die Reihenfolge ist egal («techno kreis 5»). hay ist schon mit fold() vereinfacht. */
export const matches = (hay: string, words: string[]) => words.every((w) => hay.includes(w));
export const wordsOf = (q: string) => q.split(/\s+/).map(fold).filter(Boolean);
