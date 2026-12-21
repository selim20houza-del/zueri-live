"use client";
import { useActionState } from "react";
import { connectIg } from "./actions";

/** Schlüssel aus dem Meta-Dashboard einfügen. Er wird geprüft und verschlüsselt gespeichert, nie angezeigt. */
export default function ConnectInstagram({ expired }: { expired: boolean }) {
  const [error, action, busy] = useActionState(connectIg, null);
  return (
    <form action={action} className="form">
      <p className="meta" style={{ margin: 0 }}>
        {expired ? "Der Schlüssel ist abgelaufen. " : ""}Füge den Zugriffsschlüssel für @placetobezh aus dem Meta-Dashboard ein.
      </p>
      <input type="password" name="token" required autoComplete="off" spellCheck={false} aria-label="Zugriffsschlüssel" placeholder="Zugriffsschlüssel" />
      {error && <p className="mpErr" role="alert" style={{ margin: 0 }}>{error}</p>}
      <button className="act pri" disabled={busy}>{busy ? "Wird geprüft …" : "Instagram verbinden"}</button>
    </form>
  );
}
