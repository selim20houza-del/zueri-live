import type { Lang } from "./types";

/** «Lena geht hin», «Lena und Tim gehen hin», «Lena und 3 Freunde gehen hin» */
export function friendLine(names: string[], lang: Lang): string {
  const de = lang === "de";
  if (names.length === 1) return de ? `${names[0]} geht hin` : `${names[0]} is going`;
  if (names.length === 2) return de ? `${names[0]} und ${names[1]} gehen hin` : `${names[0]} and ${names[1]} are going`;
  const rest = names.length - 1;
  return de ? `${names[0]} und ${rest} Freunde gehen hin` : `${names[0]} and ${rest} friends are going`;
}
