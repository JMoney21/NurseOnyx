"use client";
import { useState } from "react";
import { BodyMap, SiteList } from "./avatar";
const types = [
  "Peripheral IV",
  "PICC",
  "Central line",
  "Arterial line",
  "Foley",
  "NG tube",
  "OG tube",
  "PEG",
  "Chest tube",
  "JP drain",
  "Hemovac",
  "Tracheostomy",
  "Wound",
  "Surgical incision",
  "Pressure injury",
  "Ostomy",
];
const categories = [
  "Oral",
  "IV fluids",
  "IV medications",
  "Blood products",
  "Tube feeding",
  "Flushes",
  "Urine",
  "Stool",
  "Emesis",
  "Drain",
];
const output = ["Urine", "Stool", "Emesis", "Drain"];
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
export function IO({ p, update }) {
  const [kind, K] = useState("Urine"),
    [vol, V] = useState(""),
    [count, C] = useState(""),
    [color, B] = useState(""),
    [cons, S] = useState(""),
    [method, M] = useState(""),
    [device, D] = useState(""),
    [hour, H] = useState("07:00");
  const rows = p.io || [];
  const total = (out) =>
    rows
      .filter((r) => output.includes(r.kind) === out)
      .reduce((s, r) => s + (r.volume ?? 0), 0);
  return (
    <>
      <section>
        <h3>Intake & output — simulation session totals</h3>
        <p>
          Intake {total(false)} mL · Output {total(true)} mL · Net{" "}
          {total(false) - total(true)} mL
        </p>
        <p>
          Urine occurrences:{" "}
          {rows
            .filter((r) => r.kind === "Urine")
            .reduce((s, r) => s + (r.count || 0), 0)}{" "}
          · Stool occurrences:{" "}
          {rows
            .filter((r) => r.kind === "Stool")
            .reduce((s, r) => s + (r.count || 0), 0)}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (vol === "" && count === "") return;
            const r = {
              id: uid(),
              kind,
              volume: vol === "" ? null : Number(vol),
              count: count === "" ? null : Number(count),
              color,
              cons,
              method,
              device: kind === "Drain" ? device : "",
              hour,
              time: now(),
            };
            update(
              (x) => ({ ...x, io: [...(x.io || []), r] }),
              "Charted " + kind,
            );
            V("");
            C("");
          }}
        >
          <label>
            Time
            <input
              type="time"
              required
              value={hour}
              onChange={(e) => H(e.target.value)}
            />
          </label>
          <label>
            Category
            <select
              value={kind}
              onChange={(e) => {
                K(e.target.value);
                C("");
                B("");
                S("");
                M("");
                D("");
              }}
            >
              {categories.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Measured volume (mL)
            <input
              type="number"
              min="0"
              value={vol}
              onChange={(e) => V(e.target.value)}
            />
          </label>
          {output.includes(kind) && (
            <>
              <label>
                Occurrences (unmeasured or measured)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={count}
                  onChange={(e) => C(e.target.value)}
                />
              </label>
              <label>
                Color / appearance
                <input value={color} onChange={(e) => B(e.target.value)} />
              </label>
              <label>
                Consistency / clarity
                <select value={cons} onChange={(e) => S(e.target.value)}>
                  <option value="">Select</option>
                  {(kind === "Stool"
                    ? [
                        "Bristol 1",
                        "Bristol 2",
                        "Bristol 3",
                        "Bristol 4",
                        "Bristol 5",
                        "Bristol 6",
                        "Bristol 7",
                      ]
                    : ["Clear", "Cloudy", "Bloody", "Other"]
                  ).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Method
                <input
                  value={method}
                  onChange={(e) => M(e.target.value)}
                  placeholder="Voided, catheter, bedpan…"
                />
              </label>
            </>
          )}
          {kind === "Drain" && (
            <label>
              Device
              <select
                required
                value={device}
                onChange={(e) => D(e.target.value)}
              >
                <option value="">Select device</option>
                {(p.lda || [])
                  .filter((d) => !d.removed)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.type} — {d.site}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <button>Sign I&O entry</button>
        </form>
      </section>
      <table>
        <thead>
          <tr>
            {[
              "Time",
              "Type",
              "mL",
              "Occurrences",
              "Appearance",
              "Consistency",
              "Method / device",
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((r) => (
            <tr key={r.id}>
              <td>{r.hour}</td>
              <td>{r.kind}</td>
              <td>{r.volume ?? "—"}</td>
              <td>{r.count ?? "—"}</td>
              <td>{r.color}</td>
              <td>{r.cons}</td>
              <td>
                {r.method} {(p.lda || []).find((d) => d.id === r.device)?.site}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
export function LDA({ p, update }) {
  const [side, S] = useState("Front"),
    [point, P] = useState(null),
    [type, T] = useState(types[0]),
    [site, L] = useState(""),
    [selected, D] = useState(""),
    [details, F] = useState({}),
    [view, W] = useState("Assessment");
  const devices = p.lda || [],
    d = devices.find((x) => x.id === selected);
  const field = (k, opts) => (
    <label key={k}>
      {k}
      {opts ? (
        <select
          value={details[k] || ""}
          onChange={(e) => F((o) => ({ ...o, [k]: e.target.value }))}
        >
          <option value="">Select</option>
          {opts.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      ) : (
        <input
          value={details[k] || ""}
          onChange={(e) => F((o) => ({ ...o, [k]: e.target.value }))}
        />
      )}
    </label>
  );
  function choose(x) {
    D(x.id);
    S(x.side || "Front");
    P(null);
    F({});
    W("Assessment");
  }
  function place(q, name) {
    if (!point) F({});
    D("");
    P(q);
    L(name);
  }
  return (
    <div className="ldaLayout onyxMap">
      <section>
        <BodyMap
          p={p}
          side={side}
          change={(v) => {
            S(v);
            P(null);
            D("");
            F({});
          }}
          point={point}
          selected={selected}
          choose={choose}
          place={place}
        />
      </section>
      <div>
        {point && (
          <section>
            <h3>New site · {side}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const item = {
                  ...point,
                  id: uid(),
                  type,
                  site,
                  inserted: details.inserted || now(),
                  specs: details,
                  history: [],
                };
                update(
                  (x) => ({ ...x, lda: [...(x.lda || []), item] }),
                  "Added " + type,
                );
                W("Assessment");
                D(item.id);
                P(null);
                L("");
                F({});
              }}
            >
              <label>
                Device type
                <select value={type} onChange={(e) => T(e.target.value)}>
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Anatomical location
                <input
                  required
                  value={site}
                  onChange={(e) => L(e.target.value)}
                />
              </label>
              {type === "Peripheral IV" &&
                field("Gauge", ["14G", "16G", "18G", "20G", "22G", "24G"])}
              {["Foley", "NG tube", "OG tube", "Chest tube"].includes(type) &&
                field("Size (Fr)")}
              {field("Dressing", [
                "Transparent",
                "Gauze",
                "Other",
                "Not applicable",
              ])}
              {field("Patency", ["Patent", "Occluded", "Not assessed"])}
              <label>
                Insertion time
                <input
                  type="datetime-local"
                  value={details.inserted || ""}
                  onChange={(e) =>
                    F((o) => ({ ...o, inserted: e.target.value }))
                  }
                />
              </label>
              <button disabled={type === "Peripheral IV" && !details.Gauge}>
                Add LDA
              </button>
              <button
                type="button"
                onClick={() => {
                  P(null);
                  F({});
                }}
              >
                Cancel
              </button>
            </form>
          </section>
        )}
        <SiteList devices={devices} selected={selected} choose={choose} />
        {d && (
          <section>
            <h3>
              {d.type} — {d.site}
            </h3>
            {Object.entries(d.specs || {}).map(([k, v]) => (
              <p key={k}>
                {k}: {v}
              </p>
            ))}
            <p>
              Added {new Date(d.inserted).toLocaleString()} ·{" "}
              {d.removed
                ? "Removed " + new Date(d.removed).toLocaleString()
                : "Active"}
            </p>
            {["Assessment", "Treatment", "Summary"].map((t) => (
              <button
                key={t}
                className={view === t ? "active" : ""}
                onClick={() => {
                  W(t);
                  F({});
                }}
              >
                {t}
              </button>
            ))}
            {view !== "Summary" && !d.removed && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  update(
                    (x) => ({
                      ...x,
                      lda: x.lda.map((a) =>
                        a.id === d.id
                          ? {
                              ...a,
                              history: [
                                ...a.history,
                                { time: now(), type: view, details },
                              ],
                            }
                          : a,
                      ),
                    }),
                    "Documented " + d.type + " " + view,
                  );
                  F({});
                }}
              >
                {view === "Assessment" ? (
                  <>
                    {field("Site condition", [
                      "Clean/dry/intact",
                      "Redness",
                      "Swelling",
                      "Drainage",
                      "Tenderness",
                      "Other",
                    ])}
                    {field("Patency", ["Patent", "Occluded", "Not applicable"])}
                    {field("Dressing", [
                      "Clean/dry/intact",
                      "Loose",
                      "Soiled",
                      "Not applicable",
                    ])}
                    {field("Drainage appearance")}
                    {field("Length (cm)")}
                    {field("Width (cm)")}
                    {field("Depth (cm)")}
                    {field("Comments")}
                  </>
                ) : (
                  <>
                    {field("Intervention", [
                      "Dressing change",
                      "Flush",
                      "Site care",
                      "Wound care",
                      "Other",
                    ])}
                    {field("Comments")}
                  </>
                )}
                <button>Sign {view.toLowerCase()}</button>
              </form>
            )}
            {!d.removed && (
              <button
                onClick={() => {
                  const reason = prompt("Removal reason");
                  if (reason?.trim())
                    update(
                      (x) => ({
                        ...x,
                        lda: x.lda.map((a) =>
                          a.id === d.id ? { ...a, removed: now(), reason } : a,
                        ),
                      }),
                      "Removed " + d.type,
                    );
                }}
              >
                Document removal
              </button>
            )}
            <h3>History</h3>
            {[...d.history].reverse().map((h, i) => (
              <div key={i}>
                <b>
                  {h.type} · {new Date(h.time).toLocaleString()}
                </b>
                {Object.entries(h.details).map(([k, v]) => (
                  <p key={k}>
                    {k}: {v}
                  </p>
                ))}
              </div>
            ))}
            <h3>Linked output</h3>
            {(p.io || [])
              .filter((r) => r.device === d.id)
              .map((r) => (
                <p key={r.id}>
                  {r.hour} · {r.volume ?? "Unmeasured"} mL · {r.color}
                </p>
              ))}
          </section>
        )}
      </div>
    </div>
  );
}
