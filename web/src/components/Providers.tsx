"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { dict, type Dict } from "@/lib/i18n";
import { pushDisable, pushEnable, pushInit, pushRemindSync, pushSync, type PushState } from "@/lib/push";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Category, Lang } from "@/lib/types";

/** age: Alter, mit dem gerechnet wird (aus der Altersgruppe beim Onboarding) */
export type Prefs = { cats: Category[]; genres: string[]; age?: number | null };

type Ctx = {
  lang: Lang;
  t: Dict;
  userId: string | null;
  isAdmin: boolean;
  favs: Set<string>;
  going: Set<string>;
  follows: Set<string>;
  prefs: Prefs | null;
  ready: boolean;
  push: PushState;
  /** Welche Freunde zu welchem Event gehen (nur mit Login, Migration 0016) */
  friendsGoing: Map<string, string[]>;
  refreshFriends: () => void;
  setPush: (on: boolean) => Promise<void>;
  toggleFav: (id: string) => void;
  toggleGoing: (id: string) => void;
  toggleFollow: (target: string) => void;
  savePrefs: (p: Prefs) => void;
  toast: (msg: string) => void;
};

const C = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(C);
  if (!c) throw new Error("Providers fehlt");
  return c;
};

const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const store = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

/**
 * Hält Merkliste, "Ich gehe hin", Folgen und Interessen.
 * Ohne Login: im Browser gespeichert. Mit Login: in der Datenbank.
 */
export function Providers({ lang, userId, isAdmin, children }: { lang: Lang; userId: string | null; isAdmin: boolean; children: React.ReactNode }) {
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [going, setGoing] = useState<Set<string>>(new Set());
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [push, setPushState] = useState<PushState>("unsupported");
  const [friendsGoing, setFriendsGoing] = useState<Map<string, string[]>>(new Map());
  const [friendsRev, setFriendsRev] = useState(0);
  const sb = supabaseBrowser();
  const followsRef = useRef(follows);
  useEffect(() => {
    followsRef.current = follows;
  }, [follows]);

  // Service Worker anmelden und schauen, ob Benachrichtigungen schon an sind
  useEffect(() => {
    if (!sb) return;
    pushInit().then(setPushState);
  }, [sb]);

  // Folgen-Liste und Sprache beim Server aktuell halten, solange Benachrichtigungen an sind
  useEffect(() => {
    if (!sb || !ready || push !== "on") return;
    pushSync(sb, [...follows], lang).catch(() => {});
  }, [sb, ready, push, follows, lang]);

  // Welche Freunde gehen wohin? (fehlt die Migration noch, bleibt die Liste leer)
  useEffect(() => {
    if (!sb || !userId) return;
    let alive = true;
    sb.rpc("friends_going").then(({ data, error }: { data: unknown; error: unknown }) => {
      if (!alive || error) return;
      setFriendsGoing(new Map(((data ?? []) as { event_id: string; names: string[] }[]).map((r) => [r.event_id, r.names])));
    });
    return () => {
      alive = false;
    };
  }, [sb, userId, friendsRev]);

  // Gemerkte Events und Zusagen melden: am Morgen des Event-Tags kommt eine Erinnerung
  useEffect(() => {
    if (!sb || !ready || push !== "on") return;
    pushRemindSync(sb, [...new Set([...going, ...favs])]).catch(() => {});
  }, [sb, ready, push, going, favs]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const localPrefs = load<Prefs | null>("ze-prefs", null);
      if (sb && userId) {
        const [f, g, fo, p] = await Promise.all([
          sb.from("favorites").select("event_id"),
          sb.from("attendances").select("event_id"),
          sb.from("follows").select("target"),
          sb.from("profiles").select("prefs").eq("id", userId).maybeSingle(),
        ]);
        if (!alive) return;
        setFavs(new Set((f.data ?? []).map((r: { event_id: string }) => r.event_id)));
        setGoing(new Set((g.data ?? []).map((r: { event_id: string }) => r.event_id)));
        setFollows(new Set((fo.data ?? []).map((r: { target: string }) => r.target)));
        setPrefs((p.data?.prefs as Prefs | null) ?? localPrefs);
      } else {
        setFavs(new Set(load<string[]>("ze-favs", [])));
        setGoing(new Set(load<string[]>("ze-going", [])));
        setFollows(new Set(load<string[]>("ze-follows", [])));
        setPrefs(localPrefs);
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [sb, userId]);

  const toast = useCallback((m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg((cur) => (cur === m ? null : cur)), 2600);
  }, []);

  const flip = useCallback(
    (set: Set<string>, setter: (s: Set<string>) => void, key: string, table: string, col: string, value: string) => {
      const next = new Set(set);
      const on = !next.has(value);
      if (on) next.add(value);
      else next.delete(value);
      setter(next);
      if (sb && userId) {
        const q = sb.from(table);
        const p = on ? q.insert({ [col]: value }) : q.delete().eq(col, value).eq("user_id", userId);
        p.then(({ error }: { error: unknown }) => {
          if (error) toast("Fehler beim Speichern / Error saving");
        });
      } else store(key, [...next]);
      return on;
    },
    [sb, userId, toast],
  );

  const t = dict(lang);

  const setPush = useCallback(
    async (on: boolean) => {
      if (!sb) return;
      if (push === "ios") return toast(t.pushIos);
      if (push === "denied") return toast(t.pushDenied);
      if (push === "unsupported") return;
      try {
        const next = on ? await pushEnable(sb, [...followsRef.current], lang) : await pushDisable(sb);
        setPushState(next);
        toast(next === "on" ? t.pushOnT : next === "denied" ? t.pushDenied : t.pushOffT);
      } catch {
        toast(t.pushErr);
      }
    },
    [sb, push, lang, t, toast],
  );

  const value = useMemo<Ctx>(
    () => ({
      lang, t, userId, isAdmin, favs, going, follows, prefs, ready, toast, push, setPush,
      friendsGoing, refreshFriends: () => setFriendsRev((r) => r + 1),
      toggleFav: (id) => {
        flip(favs, setFavs, "ze-favs", "favorites", "event_id", id);
      },
      toggleGoing: (id) => {
        const on = flip(going, setGoing, "ze-going", "attendances", "event_id", id);
        if (on && !favs.has(id)) flip(favs, setFavs, "ze-favs", "favorites", "event_id", id);
        // Beim ersten «Ich gehe hin» einmal fragen, ob wir am Event-Tag erinnern dürfen
        if (on && push === "off" && !load<boolean>("ze-remind-asked", false)) {
          store("ze-remind-asked", true);
          setPush(true);
          return;
        }
        toast(on ? (lang === "de" ? "Super, viel Spass!" : "Great, have fun!") : lang === "de" ? "Nicht mehr dabei" : "No longer going");
      },
      toggleFollow: (target) => {
        const on = flip(follows, setFollows, "ze-follows", "follows", "target", target);
        // Beim ersten Folgen gleich fragen, ob Benachrichtigungen erwünscht sind (direkt aus dem Klick heraus)
        if (on && push === "off") {
          followsRef.current = new Set([...follows, target]);
          setPush(true);
        } else if (on && push === "on") toast(lang === "de" ? "Du wirst über neue Events informiert" : "You’ll hear about new events");
        else toast(on ? (lang === "de" ? "Du folgst jetzt" : "Now following") : lang === "de" ? "Nicht mehr gefolgt" : "Unfollowed");
      },
      savePrefs: (p) => {
        setPrefs(p);
        store("ze-prefs", p);
        if (sb && userId) sb.from("profiles").update({ prefs: p }).eq("id", userId).then(() => {});
      },
    }),
    [lang, t, userId, isAdmin, favs, going, follows, prefs, ready, toast, flip, sb, push, setPush, friendsGoing],
  );

  return (
    <C.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="toast" data-show={msg ? "1" : "0"}>
        {msg}
      </div>
    </C.Provider>
  );
}
