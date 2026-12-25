"use client";
import { useState } from "react";
import { catalog, categories } from "./catalog";
import { library, at, schedule, times } from "./standing";
import "./orders.css";
import {Specimen} from "./live";
const types = [...new Set([...library.map((o) => o.type), ...categories])];
const presets = [
  ...library,
  ...catalog.filter(
    (c) => !library.some((x) => x.name === c.name && x.type === c.type),
  ),
];
const labels = {
  Monitoring: "MON",
  Medication: "RX",
  Nursing: "RN",
  Diet: "DIET",
  Respiratory: "RT",
  "Wound care": "WC",
  Safety: "SAFE",
  Activity: "ACT",
  Laboratory: "LAB",
  Consult: "MD",
  Imaging: "IMG",
  Procedure: "PROC",
};
const info = (o) =>
  [
    o.name,
    o.site,
    o.dressing,
    o.device,
    o.flow,
    o.goal,
    o.dose,
    o.route,
    o.frequency,
    o.frequency === "Before meals & bedtime"
      ? "07:00 / 11:00 / 17:00 / 21:00"
      : ["Continuous", "With meals"].includes(o.frequency)
        ? null
        : o.time,
    o.frequency === "PRN" &&
      o.prnHours &&
      "Minimum interval " + o.prnHours + " hours",
    o.contrast,
    o.laterality,
    o.details,
    o.instructions,
  ]
    .filter((x) => x && x !== "Not applicable")
    .join(" · ");
function Entry({ p, role, update, close }) {
  const [f, F] = useState(null),
    [category, K] = useState("Standing"),
    [query, Q] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const needle = query.toLowerCase().trim();
  const matches = presets.filter(
    (c) =>
      (category === "All" ||
        (category === "Standing" ? c.key || needle : c.type === category)) &&
      [c.name, c.type, ...(c.aliases || []), c.frequency, c.site]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
  function choose(c) {
    F({
      ...c,
      mode:
        role === "Instructor"
          ? "Direct provider entry"
          : "Telephone with read-back",
      priority: "Routine",
      time: c.time || "08:00",
      frequency: c.frequency || (c.type === "Diet" ? "With meals" : "Once"),
      contrast: c.type === "Imaging" ? "Not applicable" : "",
      laterality: c.type === "Imaging" ? "Not applicable" : "",
      route: "",
    });
    E("");
  }
  const set = (k, v) =>
    k === "type"
      ? choose({ name: "", type: v })
      : F((old) => ({
          ...old,
          [k]: v,
          ...(k === "confirmed" ? {} : { confirmed: false }),
        }));
  const field = (k, label, type = "text") => (
    <label>
      {label}
      <input
        type={type}
        required
        value={f[k] || ""}
        onChange={(e) => set(k, e.target.value)}
      />
    </label>
  );
  const select = (k, label, values) => (
    <label>
      {label}
      <select
        required
        value={f[k] || ""}
        onChange={(e) => set(k, e.target.value)}
      >
        <option value="" disabled>
          Select…
        </option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  if (!f)
    return (
      <div className="oxAdd">
        <div className="oxSearch">
          <input
            aria-label="Search catalog"
            placeholder="Search orders, tests or medications"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="Catalog category"
            value={category}
            onChange={(e) => K(e.target.value)}
          >
            {["Standing", "All", ...types].map((t) => (
              <option key={t} value={t}>
                {t === "Standing"
                  ? "Standing orders"
                  : t === "All"
                    ? "Full catalog"
                    : t}
              </option>
            ))}
          </select>
        </div>
        <div className="oxLibrary">
          {matches.map((c, i) => (
            <button key={i} onClick={() => choose(c)}>
              <b>{c.name}</b>
              <small>
                {c.type} {c.frequency && " · " + c.frequency}
              </small>
            </button>
          ))}
        </div>
        {!matches.length && <p>No matches in this category.</p>}
        <div className="oxActions">
          <button onClick={() => K("All")}>Browse full catalog</button>
          <button
            onClick={() =>
              choose({
                type: types.includes(category) ? category : "Nursing",
                name: query,
              })
            }
          >
            ＋ Custom order
          </button>
        </div>
      </div>
    );
  const readback = f.mode !== "Direct provider entry";
  const med = f.type === "Medication",
    slots = schedule(f);
  async function sign(e) {
    e.preventDefault();
    if (busy) return;
    if (
      ![f.provider, f.enteredBy, f.name].every((v) => v?.trim()) ||
      (readback && !f.confirmed)
    )
      return E("Complete all required fields and confirm read-back.");
    if (
      med &&
      (!f.dose?.trim() ||
        !f.barcode?.trim() ||
        !f.route ||
        (f.frequency === "PRN" &&
          (!f.instructions?.trim() || !(+f.prnHours > 0))))
    )
      return E("Check dose, route, barcode and PRN details.");
    if (
      f.type === "Wound care" &&
      ![f.site, f.dressing, f.instructions].every((x) => x?.trim())
    )
      return E("Enter the site, dressing and wound care instructions.");
    if (
      f.key &&
      p.orders.some(
        (o) =>
          o.key === f.key &&
          (o.site || "").trim().toLowerCase() ===
            (f.site || "").trim().toLowerCase(),
      )
    )
      return E(
        "This order already exists for this site. Review the existing order.",
      );
    if (
      f.type === "Diet" &&
      p.orders.some(
        (o) =>
          o.type === "Diet" &&
          !o.standing &&
          !["Fluid restriction", "Oral nutrition supplement"].includes(o.name),
      ) &&
      !["Fluid restriction", "Oral nutrition supplement"].includes(f.name)
    )
      return E(
        "A diet is already ordered. Clarify the active diet before adding another.",
      );
    const id = crypto.randomUUID(),
      text = info(f);
    const order = {
      ...f,
      prnHours: f.frequency === "PRN" ? f.prnHours : undefined,
      time: slots[0] || "",
      id,
      text,
      hours: slots.map((t) => Number(t.slice(0, 2))),
      schedule: slots,
      createdAt: new Date().toISOString(),
      readback: readback && f.confirmed,
      ack: false,
      signature: readback
        ? "Pending provider co-sign"
        : "Signed by simulated provider",
    };
    B(true);
    E("");
    try {
      const ok = await update(
        (x) => ({
          ...x,
          orders: [...(x.orders || []), order],
          meds: med
            ? [
                ...(x.meds || []),
                ...slots.map((t) => ({
                  orderId: id,
                  name: f.name,
                  dose: f.dose,
                  route: f.route,
                  time: t.replace(":", ""),
                  barcode: f.barcode.trim(),
                  status: "Due",
                  prn: f.frequency === "PRN",
                  indication: f.instructions || "",
                  intervalMinutes: Number(f.prnHours || 0) * 60,
                })),
              ]
            : x.meds,
          tasks: med
            ? x.tasks
            : [
                ...(x.tasks || []),
                ...slots.map((t) => ({
                  orderId: id,
                  name:
                    (f.type === "Laboratory" ? "Lab: " : f.type + ": ") +
                    f.name +
                    (f.site ? " · " + f.site : ""),
                  hour: +t.slice(0, 2),
                  time: t,
                  done: false,
                })),
              ],
        }),
        "Entered " + text,
      );
      if (!ok) throw Error();
      close(id);
    } catch {
      E("Save failed. The order is still here. Retry when connected.");
    } finally {
      B(false);
    }
  }
  return (
    <form className="oxForm" onSubmit={sign}>
      <fieldset disabled={busy}>
        <div className="oxActions">
          <button type="button" onClick={() => F(null)}>
            ‹ Catalog
          </button>
          <strong>
            {f.type} · {p.name}
          </strong>
        </div>
        <div className="oxFields">
          {select("type", "Order category", types)}
          {field("name", med ? "Medication name" : "Order name")}
          {select(
            "mode",
            "Order communication",
            role === "Instructor"
              ? [
                  "Direct provider entry",
                  "Telephone with read-back",
                  "Verbal with read-back",
                ]
              : ["Telephone with read-back", "Verbal with read-back"],
          )}
          {field("provider", "Ordering provider")}
          {field("enteredBy", "Entered by / signature")}
          {select("priority", "Priority", ["Routine", "Urgent", "STAT"])}
          {!med &&
            select("frequency", "Frequency", [
              "Once",
              ...Object.keys(times),
              "Continuous",
              "With meals",
            ])}
          {!["Continuous", "With meals", "Before meals & bedtime"].includes(
            f.frequency,
          ) && field("time", "First scheduled time", "time")}
          {f.type === "Medication" && (
            <>
              {field("dose", "Dose and units")}
              {select("route", "Route", [
                "PO",
                "IV",
                "IM",
                "SQ",
                "Inhalation",
                "Topical",
                "Sublingual",
                "Rectal",
                "Intranasal",
                "Ophthalmic",
                "Otic",
                "Enteral tube",
                "Transdermal",
                "Other",
              ])}
              {select("frequency", "Frequency", [
                "Once",
                "Daily",
                "Every 4 hours",
                "Every 6 hours",
                "Every 8 hours",
                "Every 12 hours",
                "PRN",
              ])}
              {f.frequency === "PRN" &&
                field("prnHours", "Minimum PRN interval (hours)", "number")}
              {field("barcode", "Simulation medication barcode")}
            </>
          )}
          {f.type === "Imaging" && (
            <>
              {select("contrast", "Contrast", [
                "Not applicable",
                "Without contrast",
                "With contrast",
                "With and without contrast",
              ])}
              {select("laterality", "Laterality", [
                "Not applicable",
                "Left",
                "Right",
                "Bilateral",
              ])}
            </>
          )}
          {f.type === "Wound care" && (
            <>
              {field("site", "Wound site and side")}
              {field("dressing", "Dressing / supplies")}
            </>
          )}
          {f.type === "Respiratory" &&
            (f.key === "oxygen" || /^oxygen/i.test(f.name)) && (
              <>
                {field("device", "Oxygen device")}
                {field("flow", "Flow or concentration with units")}
                {field("goal", "Ordered SpO₂ target / limits")}
              </>
            )}
          {!med && (
            <label>
              Additional details
              <input
                value={f.details || ""}
                onChange={(e) => set("details", e.target.value)}
              />
            </label>
          )}
        </div>
        <label>
          Instructions / indication
          <textarea
            rows={3}
            required={f.type === "Wound care"}
            value={f.instructions || ""}
            onChange={(e) => set("instructions", e.target.value)}
          />
        </label>
        <div className="oxSummary">
          <b>{readback ? "Read-back verification" : "Review order"}</b>
          <p>{info(f)}</p>
          {slots.length > 0 && <p>Scheduled · {slots.join(" · ")}</p>}
          {readback && (
            <label>
              <input
                type="checkbox"
                required
                checked={!!f.confirmed}
                onChange={(e) => set("confirmed", e.target.checked)}
              />{" "}
              I read the order back and the provider confirmed it. Co-sign
              pending.
            </label>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="oxActions">
          <button className="oxGold">Sign and place order</button>
          <button type="button" onClick={() => close()}>
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function Orders({ p, update, role, saving }) {
  const [adding, A] = useState(false),
    [type, T] = useState("All"),
    [query, Q] = useState(""),
    [state, S] = useState("All orders"),
    [selected, D] = useState(""),
    [error, E] = useState("");
  const orders = p.orders || [],
    pending = (o) => o.signature === "Pending provider co-sign";
  const states = {
    "All orders": () => true,
    Standing: (o) => o.standing || (o.frequency && o.frequency !== "Once"),
    "To acknowledge": (o) => !o.ack,
    "Pending co-sign": pending,
  };
  const visible = orders.filter(
    (o) =>
      states[state](o) &&
      (type === "All" || o.type === type) &&
      [
        o.text,
        o.site,
        o.type,
        o.frequency,
        o.instructions,
        o.provider,
        o.aliases?.join(" "),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const current = visible.find((o) => o.ref === selected) || visible[0];
  const reset = () => {
    S("All orders");
    T("All");
    Q("");
  };
  async function action(o, cosign = false) {
    E("");
    const patch = cosign
      ? {
          signature: "Co-signed by instructor",
          coSignedAt: new Date().toISOString(),
        }
      : { ack: true };
    const ok = await update(
      (x) =>
        o.sourceIndex != null
          ? {
              ...x,
              orders: x.orders.map((a, i) =>
                i === o.sourceIndex ? { ...a, ...patch } : a,
              ),
            }
          : {
              ...x,
              reviewedOrders: {
                ...x.reviewedOrders,
                [o.ref]: new Date().toISOString(),
              },
            },
      (cosign ? "Co-signed " : "Acknowledged ") + o.text,
    );
    if (!ok) E("Change not saved. Please retry.");
  }
  return (
    <div className="ox">
      <div className="oxHead">
        <strong>{adding ? "Enter order" : "Orders"}</strong>
        <span>
          {p.room}　·　{p.name}
        </span>
        <span className="oxAllergy">
          Allergies · {p.allergy || "Not recorded"}
        </span>
        <button className="oxGold" disabled={saving} onClick={() => A(!adding)}>
          {adding ? "Back to orders" : "＋ Add order"}
        </button>
      </div>
      {adding ? (
        <Entry
          p={p}
          update={update}
          role={role}
          close={(id) => {
            A(false);
            if (id) {
              reset();
              D(id);
            }
          }}
        />
      ) : (
        <>
          <div className="oxStats">
            {Object.entries(states).map(([k, v]) => (
              <button key={k} aria-pressed={k === state} onClick={() => S(k)}>
                {k}
                <b>{orders.filter(v).length}</b>
              </button>
            ))}
          </div>
          <div className="oxSearch">
            <input
              type="search"
              aria-label="Search active orders"
              placeholder="Search orders, site or provider"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <select
              aria-label="Order category"
              value={type}
              onChange={(e) => T(e.target.value)}
            >
              {["All", ...new Set(orders.map((o) => o.type))].map((t) => (
                <option value={t} key={t}>
                  {t === "All" ? "All categories" : t}
                </option>
              ))}
            </select>
            <button onClick={reset}>Reset filters</button>
          </div>
          {error && <p role="alert">{error}</p>}
          {current ? (
            <div className="oxGrid">
              <div className="oxList">
                {visible.map((o) => (
                  <button
                    key={o.ref}
                    className="oxRow"
                    data-type={o.type}
                    aria-pressed={current === o}
                    onClick={() => D(o.ref)}
                  >
                    <i>{labels[o.type] || "ORD"}</i>
                    <span>
                      <b>{o.name || o.text}</b>
                      <small>
                        {o.type}
                        {o.site ? " · " + o.site : ""}
                        {o.dose ? " · " + o.dose + " " + o.route : ""}
                      </small>
                    </span>
                    <span>
                      {o.frequency || o.priority || "Routine"}
                      <small>{o.time || ""}</small>
                    </span>
                    <em>{o.ack ? "✓ Seen" : "Review"}</em>
                  </button>
                ))}
              </div>
              <div className="oxDetail" key={current.ref}>
                <div className="oxMeta">
                  {current.type}　/　{current.priority || "Routine"}
                </div>
                <h2>{current.name || current.text}</h2>
                {current.site && (
                  <div className="oxSite">
                    <b>{current.site}</b>
                    <small>{current.dressing}</small>
                  </div>
                )}
                {current.frequency && (
                  <>
                    <h4>Frequency</h4>
                    <b>{current.frequency}</b>
                  </>
                )}
                {(current.hours?.length > 0 || current.time) && (
                  <div className="oxTimes">
                    {(
                      current.schedule ||
                      current.hours?.map(at) || [current.time]
                    ).map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                )}
                <h4>Order instructions</h4>
                <p>{current.standing ? current.instructions : current.text}</p>
                {current.document && (
                  <div className="oxDoc">
                    Document in <b>{current.document}</b>
                  </div>
                )}
                <div className="oxBy">
                  <b>{current.provider || "Simulation provider"}</b>
                  <small>
                    {current.mode ||
                      (current.standing
                        ? "Standing case order"
                        : "Existing order")}
                    {current.enteredBy && " · " + current.enteredBy}
                  </small>
                  <small>
                    {current.readback ? "Read-back confirmed · " : ""}
                    {current.signature}
                  </small>
                </div>
                <button
                  className="oxGold"
                  disabled={saving || current.ack}
                  onClick={() => action(current)}
                >
                  {current.ack ? "✓ Acknowledged" : "Acknowledge order"}
                </button>
                 {current.runId&&current.key==='lab'&&<Specimen key={current.id} order={current} p={p} update={update} saving={saving}/>}
                {role === "Instructor" &&
                  pending(current) &&
                  current.sourceIndex != null && (
                    <button onClick={() => action(current, true)}>
                      Co-sign
                    </button>
                  )}
              </div>
            </div>
          ) : (
            <p className="oxEmpty">No matching orders.</p>
          )}
        </>
      )}
      <div className="oxFoot">
        Educational simulation · One 24-hour cycle. Acknowledgment records
        review only. Document care separately.
      </div>
    </div>
  );
}
