"use client";
import { useEffect, useState, useRef } from "react";
import { minute, clock, released, getCase, action, result } from "./sim-cases";
export const flowName = (o) => (o.key === "baseline" ? "Vital signs" : o.name);
export const names = ["BP", "HR", "RR", "SpO2"];
export function merge(p, r) {
  if (!r) return p;
  const now = r.now,
    c = getCase(r);
  if (r.chart) p = r.chart;
  else {
    const first = c.orders[1];
    const [BP, HR, RR, SpO2] = Object.values(c.orders[0].fields);
    p = {
      ...p,
      vitals: { ...p.vitals, BP, HR, RR, SpO2 },
      meds: p.meds.filter((m) => m.name !== first.name || m.status !== "Due"),
      orders: p.orders.filter((o) => !o.text?.startsWith(first.name) || o.id),
    };
  }
  const orders = [...p.orders],
    meds = [...p.meds],
    tasks = [...p.tasks],
    labs = [...p.labs];
  const live = released(r, now);
  for (const o of live) {
    const at = r.start + o.at * minute,
      time = clock(at).slice(0, 5),
      hour = new Date(at).getHours(),
      id = r.id + o.key;
    const dest = o.key === "lab" ? "Orders" : o.tab;
    if (!orders.some((a) => a.id === id)) {
      const text = [
        o.name,
        o.dose,
        o.route,
        "·",
        o.info
          .replace("Use the simulated observations. ", "")
          .replace("simulated bedside monitor", "bedside monitor")
          .replace(" Faculty reviews clinical reasoning.", "")
          .replace("Initial medication order. ", "")
          .replace("New simulated respiratory treatment order. ", ""),
      ]
        .filter(Boolean)
        .join(" ");
      orders.unshift({
        id,
        runId: r.id,
        key: o.key,
        name: o.name,
        dose: o.dose,
        route: o.route,
        type: o.dose
          ? "Medication"
          : o.key === "lab"
            ? "Laboratory"
            : "Nursing",
        time,
        priority: o.key === "lab" ? "STAT" : "Routine",
        frequency: o.key === "lab" ? "STAT" : "Once",
        text,
        document: dest,
        provider: "Jonathan Reed, MD",
        signature: "Signed",
        ack: false,
      });
      if (o.dose)
        meds.push({
          name: o.name,
          route: o.route,
          dose: o.dose,
          barcode: o.barcode,
          time: time.replace(":", ""),
          orderId: id,
          status: "Due",
        });
      else
        tasks.push({
          name: (o.key === "lab" ? "STAT lab · " : "") + o.name,
          time,
          hour,
          orderId: id,
          destination: dest,
          done: false,
        });
    }
  }
  const lab = result(r, now);
  if (lab?.ready && !labs.some((x) => x.runId === r.id))
    labs.unshift({
      runId: r.id,
      test: c.lab[0],
      value: c.lab[1],
      time: new Date(lab.at).toLocaleString(),
      flag: "Final",
    });
  return { ...p, sessionRef: r.id, orders, meds, tasks, labs };
}

export function changes(next, r, prev) {
  const events = [];
  const added = (next.flows || []).slice(
    0,
    Math.max(0, (next.flows?.length || 0) - (prev.flows?.length || 0)),
  );
  for (const o of released(r, r.now)) {
    const id = r.id + o.key,
      order = next.orders.find((x) => x.id === id);
    if (!order) continue;
    const has = (kind) => action(r, o, kind),
      add = (kind, data) =>
        !has(kind) && events.push({ key: o.key, kind, data: data || {} });
    if (order.ack) add("ack");
    if (has("done") || has("sent") || has("hold")) continue;
    if (o.dose) {
      const m = next.meds.find((x) => x.orderId === id);
      if (m?.status === "Given" && has("scan"))
        add("done", { barcode: m.barcode });
      else if (["Held", "Refused", "Missed"].includes(m?.status))
        add("hold", { reason: m.status + " · " + m.reason });
    } else if (o.key === "lab") {
      if (order.verified) add("wrist", { code: order.verified });
      if (order.collected) add("collected");
      if (order.sent) add("sent", { specimen: o.name });
    } else if (o.key === "sbar") {
      const e = next.entries[0];
      if (
        e?.type === "SBAR" &&
        e.time !== prev.entries?.[0]?.time &&
        Object.values(e.data).every((x) => x.trim())
      )
        add("done", e.data);
    } else if (added.some((f) => f.group === flowName(o))) {
      const values = {},
        fields = Object.keys(o.fields);
      for (const f of [...next.flows].reverse())
        if (
          f.group === flowName(o) &&
          Date.parse(f.signedAt) >= r.start + o.at * minute
        )
          Object.assign(values, f.data);
      const data = Object.fromEntries(
        fields.map((k, i) => [k, values[o.key === "baseline" ? names[i] : k]]),
      );
      if (Object.values(data).every((x) => String(x ?? "").trim()))
        add("done", data);
    }
    if (
      events.some((e) => e.key === o.key && ["done", "sent"].includes(e.kind))
    )
      next.tasks = next.tasks.map((t) =>
        t.orderId === id ? { ...t, done: true } : t,
      );
  }

  return events;
}
export function Specimen({ order: o, p, update, saving }) {
  const [code, V] = useState(""),
    [err, E] = useState(""),
    [label, L] = useState(false);
  function patch(data) {
    update((x) => ({
      ...x,
      orders: x.orders.map((y) => (y.id === o.id ? { ...y, ...data } : y)),
    }));
  }
  if (!o.ack) return null;
  if (o.sent) return <p>Specimen sent · {clock(o.sent)}</p>;
  if (!o.verified)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = code.trim();
          if (v === "SIM-" + (10024 + p.id)) patch({ verified: v });
          else {
            E("Wristband does not match");
            if (/^SIM-\d+$/.test(v)) p.recordScan?.(p.id, "patient", v);
            V("");
          }
        }}
      >
        <label>
          Patient wristband
          <input value={code} onChange={(e) => V(e.target.value)} required />
        </label>
        <button disabled={saving}>Verify wristband</button>
        <p>{err}</p>
      </form>
    );
  if (!o.collected)
    return (
      <button
        disabled={saving}
        onClick={() => patch({ collected: Date.now() })}
      >
        Collect specimen
      </button>
    );
  return (
    <div>
      <label>
        <input
          style={{ width: "auto" }}
          type="checkbox"
          checked={label}
          onChange={(e) => L(e.target.checked)}
        />{" "}
        Labeled at bedside with identifiers and collection time
      </label>
      <button
        disabled={!label || saving}
        onClick={() => patch({ sent: Date.now() })}
      >
        Send to lab
      </button>
    </div>
  );
}
// Serialize scanner callbacks and chart saves so a rapid scan/sign sequence cannot lose a deduction.
export function useScenario(session) {
  const [runs, R] = useState([]),
    [error, E] = useState(""),
    latest = useRef([]),
    chain = useRef(Promise.resolve()),
    polling = useRef(false);
  const enqueue = (fn) => {
    const job = chain.current.then(fn);
    chain.current = job.catch(() => {});
    return job;
  };
  async function request(cmd) {
    const res = await fetch(
      process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/nox_scenario_chart",
      {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
          Authorization: "Bearer " + session.token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_slug: session.school, cmd }),
        cache: "no-store",
      },
    );
    if (!res.ok)
      throw Error("Unable to sync patient orders. Refresh and retry.");
    const rows = await res.json();
    latest.current = rows;
    R(rows);
  }
  useEffect(() => {
    if (!session) return;
    const check = () => {
      if (polling.current) return;
      polling.current = true;
      enqueue(() => request({ op: "read" }))
        .then(() => E(""))
        .catch(() => E("Order updates unavailable. Reconnecting…"))
        .finally(() => (polling.current = false));
    };
    check();
    const id = setInterval(check, 3000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", check);
    };
  }, [session]);
  const get = (id) => runs.find((r) => r.pid === id);
  const send = (id, fn) =>
    enqueue(async () => {
      const r = latest.current.find((x) => x.id === id);
      if (!r) throw Error("The patient session has changed. Reopen the chart.");
      const body = fn(r);
      if (body) await request({ op: "save", run: id, rev: r.rev, ...body });
    });
  function scan(pid, type, code) {
    const row = get(pid);
    if (!row) return;
    send(row.id, (r) => {
      const meds = released(r, r.now).filter(
        (o) => o.dose && !action(r, o, "done") && !action(r, o, "hold"),
      );
      const matched = meds.find((x) => x.barcode === code);
      if (type === "matched" && !matched) return;
      return {
        events: [
          {
            key: (matched || meds[0])?.key || "first",
            kind:
              type === "patient"
                ? "wrongPatient"
                : type === "medication"
                  ? "wrongMed"
                  : "scan",
            data: { code },
          },
        ],
      };
    }).catch(() => E("Scan could not be recorded. Repeat the scan."));
  }
  return {
    scan,
    error,
    view: (p) => merge(p, get(p.id)),
    save: (next, original) =>
      send(next.sessionRef, (r) => {
        if ((r.chart?.revision || 0) !== (original.revision || 0))
          throw Error(
            "Another chart update was saved. Refresh before signing.",
          );
        const { sessionRef, ...chart } = next;
        chart.revision = (original.revision || 0) + 1;
        return { events: changes(chart, r, original), chart };
      }),
  };
}
