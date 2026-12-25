/**
 * Merkt sich, welche Seiten man in der App gerade offen hatte. So weiss der Zurück-Knopf, ob es in der App
 * etwas zum Zurückgehen gibt oder ob jemand direkt über einen Link (z. B. Instagram) gekommen ist.
 */
const stack: string[] = [];

export function visited(path: string) {
  if (stack.at(-1) === path) return;
  if (stack.at(-2) === path) stack.pop();
  else stack.push(path);
}
export const canGoBack = () => stack.length > 1;

/**
 * Filter und Position der Liste, wenn man ein Event öffnet. Beim Zurückgehen geht es genau dort weiter.
 * Gilt nur direkt nach «Zurück», nicht wenn man die Liste neu öffnet (und nie beim ersten Laden, dort passt sonst
 * das Server-HTML nicht).
 */
let saved: unknown = null;
let poppedAt = 0;
export const markPop = () => { poppedAt = Date.now(); };
export const saveList = (state: unknown) => { saved = state; };
export const savedList = <T,>(): T | null => (Date.now() - poppedAt < 5000 ? (saved as T | null) : null);
