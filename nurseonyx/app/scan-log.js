"use client";
import { useEffect, useRef, useState } from "react";
export function useScanLog(session, identity) {
  const [state, setState] = useState(""),
    pending = useRef(new Map());
  const key =
    session && identity
      ? "nox-scan-retry:" + session.school + ":" + identity.username
      : null;
  function persist() {
    try {
      if (pending.current.size)
        sessionStorage.setItem(
          key,
          JSON.stringify([...pending.current.values()]),
        );
      else sessionStorage.removeItem(key);
    } catch {
      setState("Keep this tab open until scan records are saved.");
    }
  }
  async function send(item) {
    try {
      const response = await fetch(
        process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/nox_log_scan",
        {
          method: "POST",
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
            Authorization: "Bearer " + session.token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(item),
          keepalive: true,
        },
      );
      if (!response.ok) throw Error();
      pending.current.delete(item.event_key);
      persist();
      if (!pending.current.size) setState("");
    } catch {
      if (pending.current.has(item.event_key))
        setState("Scan records pending. Retry before signing out.");
    }
  }
  function retry() {
    for (const item of pending.current.values()) send(item);
  }
  useEffect(() => {
    if (!key) return;
    try {
      for (const row of JSON.parse(sessionStorage.getItem(key) || "[]"))
        pending.current.set(row.event_key, row);
    } catch {
      setState("Cannot load pending scan records.");
    }
    retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [key]);
  function record(pid, result, code) {
    const item = {
      p_slug: session.school,
      event_key: crypto.randomUUID(),
      pid: String(pid),
      result,
      code: result === "matched" ? "matched" : code,
    };
    pending.current.set(item.event_key, item);
    persist();
    send(item);
  }
  return {
    record,
    warning: state && (
      <div role="alert" className="notice">
        {state} <button onClick={retry}>Retry scan sync</button>
      </div>
    ),
  };
}
