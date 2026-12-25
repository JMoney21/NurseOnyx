"use client";
import "./mar.css";
import { useState, useRef, useEffect } from "react";
const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
const localMinute = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
function useLiveMinute() {
  const [now, N] = useState(null);
  useEffect(() => {
    const tick = () => N(localMinute());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
const prn = (m) => m.prn === true;
const delta = (m, now) => {
  const t = String(m.time).replace(":", "");
  return (
    ((now - (Number(t.slice(0, 2)) * 60 + Number(t.slice(2))) + 2160) % 1440) -
    720
  );
};
export function timing(m, now) {
  if (prn(m)) {
    if (!m.intervalMinutes || !m.indication) return "PRN order incomplete";
    if (m.givenAt) {
      const elapsed = (Date.now() - Date.parse(m.givenAt)) / 60000;
      if (!Number.isFinite(elapsed) || elapsed < 0)
        return "PRN timestamp invalid";
      if (elapsed < m.intervalMinutes) return "PRN interval not met";
    } else if (m.lastGivenMinute != null) return "PRN timestamp invalid";
    return "PRN review";
  }
  const d = delta(m, now);
  return !Number.isFinite(d)
    ? "Invalid schedule"
    : d <= -120
      ? "Too early"
      : d >= 60
        ? "Overdue"
        : d < 0
          ? "Upcoming"
          : "Due now";
}
const blocked = (s) =>
  [
    "Too early",
    "Invalid schedule",
    "PRN order incomplete",
    "PRN interval not met",
    "PRN timestamp invalid",
  ].includes(s);
function Exception({ p, update, index }) {
  const [reason, B] = useState("");
  return (
    <>
      <label>
        Exception reason
        <input value={reason} onChange={(e) => B(e.target.value)} />
      </label>
      {["Held", "Refused", "Missed"].map((status) => (
        <button
          key={status}
          disabled={!reason.trim()}
          onClick={() =>
            update(
              (x) => ({
                ...x,
                meds: x.meds.map((m, i) =>
                  i === index && m.status === "Due"
                    ? { ...m, status, reason }
                    : m,
                ),
              }),
              status + " " + p.meds[index].name,
            )
          }
        >
          {status}
        </button>
      ))}
    </>
  );
}
export function Scan({ p, update, onScan, compact = false }) {
  const live = useLiveMinute();
  const now = live ?? 0;
  const [code, C] = useState(""),
    [verified, V] = useState(false),
    [queue, Q] = useState([]),
    [alert, A] = useState(null),
    [review, R] = useState(false),
    [details, D] = useState({});
  const ref = useRef(null);
  const mrn = "SIM-" + (10024 + p.id);
  const rows = p.meds.map((m, i) => ({ m, i, s: timing(m, now) }));
  const queued = rows.filter((r) => queue.includes(r.i));
  const pending = (r) => r.m.status === "Due";
  function warn(message) {
    A({ message, bad: true });
    update((x) => x, "BCMA warning: " + message);
  }
  function scan(e) {
    e.preventDefault();
    const value = code.trim();
    C("");
    R(false);
    ref.current?.focus();
    if (!value || live === null) return;
    if (
      value.startsWith("SIM-") &&
      !value.startsWith("SIM-MED-") &&
      /^SIM-\d+$/.test(value)
    ) {
      V(value === mrn);
      Q([]);
      D({});
      if (value !== mrn) {
        if (/^SIM-\d{1,12}$/.test(value)) onScan?.(p.id, "patient", value);
        warn("Wrong patient — scanning blocked");
      } else A({ message: "Patient verified — " + p.name });
      return;
    }
    if (!verified) {
      warn("Scan patient wristband first");
      return;
    }
    const freshRows = rows.map((r) => ({
      ...r,
      s: timing(r.m, localMinute()),
    }));
    const matches = freshRows.filter(
      (r) => r.m.barcode === value && pending(r),
    );
    if (!matches.length) {
      if (
        !rows.some((r) => r.m.barcode === value) &&
        /^(SIM-MED-[A-Za-z0-9_-]{1,48}|[0-9]{4,32})$/.test(value)
      ) {
        onScan?.(p.id, "medication", value);
        warn("Wrong medication — no matching order");
      } else warn("No active pending order matches this barcode");
      return;
    }
    const sorted = matches.sort(
      (a, b) => Math.abs(delta(a.m, now) || 0) - Math.abs(delta(b.m, now) || 0),
    );
    const r = sorted[0];
    if (p.sessionRef && p.orders.some(o=>o.runId===p.sessionRef && o.id===r.m.orderId && !o.ack)) {
      warn("Acknowledge this order in Orders before administering.");
      return;
    }
    if (
      sorted.length > 1 &&
      (prn(r.m) ||
        prn(sorted[1].m) ||
        Math.abs(delta(r.m, now)) === Math.abs(delta(sorted[1].m, now)))
    ) {
      warn("Ambiguous barcode — review active orders");
      return;
    }
    if (queue.includes(r.i)) {
      warn("Medication already scanned");
      return;
    }
    if (blocked(r.s)) {
      warn(
        r.m.name +
          " — " +
          r.s +
          (prn(r.m) ? "" : " (scheduled " + r.m.time + ")"),
      );
      return;
    }
    onScan?.(p.id, "matched", value);
    Q((q) => [...q, r.i]);
    A({
      message:
        r.m.name +
        " — " +
        (r.s === "Overdue"
          ? "Overdue: " + delta(r.m, now) + " minutes late; reason required"
          : "Medication matched"),
      bad: r.s === "Overdue",
    });
    if (r.s === "Overdue")
      update((x) => x, "Late medication scan: " + r.m.name);
  }
  const eligible =
    live !== null &&
    verified &&
    review &&
    queued.length > 0 &&
    queued.every(
      (r) =>
        pending(r) &&
        !blocked(r.s) &&
        (!(r.s === "Overdue" || prn(r.m)) || details[r.i]?.trim()),
    );
  function finish() {
    if (
      !eligible ||
      !queued.every((r) => {
        const s = timing(r.m, localMinute());
        return (
          !blocked(s) &&
          (!(s === "Overdue" || prn(r.m)) || details[r.i]?.trim())
        );
      })
    )
      return;
    update(
      (x) => ({
        ...x,
        meds: x.meds.map((m, i) =>
          queue.includes(i) && m.status === "Due"
            ? {
                ...m,
                status: prn(m) ? "Due" : "Given",
                givenAt: new Date().toISOString(),
                lastGivenMinute: localMinute(),
                reason: details[i] || "",
                history: [
                  ...(m.history || []),
                  {
                    minute: localMinute(),
                    reason: details[i] || "",
                    recordedAt: new Date().toISOString(),
                  },
                ],
              }
            : m,
        ),
      }),
      "Simulated administration: " + queued.map((r) => r.m.name).join(", "),
    );
    Q([]);
    D({});
    R(false);
    A({ message: "Administration documented" });
    ref.current?.focus();
  }
  if (compact)
    return (
      <div className="mxPass">
        <form onSubmit={scan}>
          <div className="mxScanTitle">
            <Glyph name="barcode" />
            <div>
              <b>{verified ? "Scan medication" : "Scan wristband"}</b>
              <small>
                {verified
                  ? "Verified · " + p.name
                  : "Patient verification required"}
              </small>
            </div>
          </div>
          <div className="mxEntry">
            <input
              ref={ref}
              aria-label="Barcode"
              autoComplete="off"
              placeholder={verified ? "Medication barcode" : "Patient barcode"}
              value={code}
              onChange={(e) => C(e.target.value)}
            />
            <button className="mxGold">Verify scan</button>
          </div>
          <span className="mxQueue">{queued.length} scanned</span>
          {(verified || alert) && (
            <button
              type="button"
              onClick={() => {
                V(false);
                Q([]);
                D({});
                R(false);
                C("");
                A(null);
                ref.current?.focus();
              }}
            >
              New pass
            </button>
          )}
        </form>
        {alert && (
          <div role="alert" className={alert.bad ? "mxBad" : "mxGood"}>
            {alert.message}
          </div>
        )}
        {!!queued.length && (
          <div className="mxReview">
            {queued.map(({ m, i, s }) => (
              <div className="bc-review" key={i}>
                <b>
                  {m.name} · {m.dose} · {m.route} — {s}
                </b>
                <button
                  onClick={() => {
                    Q((q) => q.filter((j) => j !== i));
                    R(false);
                  }}
                >
                  Remove
                </button>
                {(s === "Overdue" || prn(m)) && (
                  <label>
                    {prn(m)
                      ? "PRN indication / assessment: " + m.indication
                      : "Reason for delay"}
                    <input
                      value={details[i] || ""}
                      onChange={(e) => {
                        D((d) => ({ ...d, [i]: e.target.value }));
                        R(false);
                      }}
                    />
                  </label>
                )}
              </div>
            ))}
            <p className="allergy">Allergies: {p.allergy}</p>
            <label className="inline-check">
              <input
                type="checkbox"
                checked={review}
                onChange={(e) => R(e.target.checked)}
              />{" "}
              Reviewed patient, medication, dose, route, timing, allergies and
              required assessments
            </label>
            <button
              className="bc-confirm"
              disabled={!eligible}
              onClick={finish}
            >
              Review &amp; document administration
            </button>
          </div>
        )}
        {verified && (
          <details>
            <summary>Pending orders across both shifts</summary>
            {list(rows.filter(pending))}
          </details>
        )}
      </div>
    );
  function list(items) {
    return items.length ? (
      items.map(({ m, i, s }) => (
        <div className="bc-row" key={i}>
          <span>{queue.includes(i) ? "✓" : "○"}</span>
          <div>
            <b>{m.name}</b>
            <small>
              {m.dose} · {m.route} · {prn(m) ? "PRN" : m.time}
            </small>
          </div>
          <span className={queue.includes(i) ? "bc-good" : ""}>
            {queue.includes(i) ? "Scanned" : s}
          </span>
        </div>
      ))
    ) : (
      <p>No medications</p>
    );
  }
  return (
    <section className="bc-panel">
      <div className="bc-top">
        <h3>▥ Barcode Medication Administration</h3>
        <div className="bc-meta">
          <span className={verified ? "bc-good" : ""}>
            {verified
              ? "✓ Patient verified — " + p.name
              : "Scan patient wristband"}
          </span>
          <span>
            Local time <b>{live === null ? "--:--" : clock(now)}</b>
          </span>
          <button
            onClick={() => {
              V(false);
              Q([]);
              D({});
              R(false);
              C("");
              A(null);
              ref.current?.focus();
            }}
          >
            New pass
          </button>
        </div>
        <form className="bc-scan" onSubmit={scan}>
          <img
            className="bc-scanner-art"
            src="/scanner-onyx.svg"
            alt=""
            aria-hidden="true"
          />
          <b>
            {verified
              ? "Scan scheduled or PRN medication"
              : "Scan patient wristband"}
          </b>
          <label>
            Barcode
            <input
              ref={ref}
              autoFocus
              autoComplete="off"
              value={code}
              onChange={(e) => C(e.target.value)}
              placeholder="Scan or enter barcode"
            />
          </label>
          <button>Verify scan</button>
        </form>
        {alert && (
          <div
            role="alert"
            className={"bc-alert " + (alert.bad ? "bc-bad" : "bc-ok")}
          >
            {alert.message}
          </div>
        )}
      </div>
      <div className="bc-lists">
        <div>
          <h3>Due / upcoming medications</h3>
          {list(rows.filter((r) => pending(r) && !prn(r.m)))}
        </div>
        <div>
          <h3>PRN medications</h3>
          {list(rows.filter((r) => pending(r) && prn(r.m)))}
        </div>
      </div>
      <h3>Scanned queue ({queued.length})</h3>
      {queued.map(({ m, i, s }) => (
        <div className="bc-review" key={i}>
          <b>
            {m.name} · {m.dose} · {m.route} — {s}
          </b>
          <button
            onClick={() => {
              Q((q) => q.filter((j) => j !== i));
              R(false);
            }}
          >
            Remove
          </button>
          {(s === "Overdue" || prn(m)) && (
            <label>
              {prn(m)
                ? "PRN indication / assessment: " + m.indication
                : "Reason for delay"}
              <input
                value={details[i] || ""}
                onChange={(e) => {
                  D((d) => ({ ...d, [i]: e.target.value }));
                  R(false);
                }}
              />
            </label>
          )}
        </div>
      ))}
      <p className="allergy">Allergies: {p.allergy}</p>
      <label className="inline-check">
        <input
          type="checkbox"
          checked={review}
          onChange={(e) => R(e.target.checked)}
        />{" "}
        Reviewed patient, medication, dose, route, timing, allergies and
        required assessments
      </label>
      <button className="bc-confirm" disabled={!eligible} onClick={finish}>
        Review &amp; document administration
      </button>
      <small>
        Simulation only · HID scanner with Enter suffix · Two hours early
        blocks; one hour late requires a reason. Live local device clock ·
        Scheduled orders use a single 24-hour cycle.
      </small>
    </section>
  );
}

function Glyph({ name }) {
  const paths = {
    barcode: "M3 8V4h4M17 4h4v4M3 16v4h4M17 20h4v-4M7 8v8m3-8v8m4-8v8m3-8v8",
    pill: "M5 11l6-6a5.65 5.65 0 0 1 8 8l-6 6a5.65 5.65 0 0 1-8-8ZM8 8l8 8",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2",
    drop: "M12 3Q5 12 5 15a7 7 0 0 0 14 0Q19 12 12 3Z",
    expand: "M9 6l6 6-6 6",
    search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l6 6",
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
const fmt = (v) =>
  v && Number.isFinite(Date.parse(v))
    ? new Date(v).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
    : "Not recorded";
const tones = {
  "Due now": "gold",
  Overdue: "red",
  Given: "green",
  Held: "purple",
  Missed: "purple",
  Refused: "purple",
  Upcoming: "blue",
  "Too early": "blue",
};
const categories = [
  "All",
  "Overdue",
  "Due now",
  "Upcoming",
  "Given",
  "Exceptions",
  "PRN",
];
function dose(m, i, live) {
  const t = String(m.time || "").replace(":", "");
  const ok = /^([01]\d|2[0-3])[0-5]\d$/.test(t);
  const state =
    m.status !== "Due"
      ? m.status
      : live === null
        ? "Pending"
        : !prn(m) && !ok
          ? "Invalid schedule"
          : timing(m, live);
  const group = prn(m)
    ? "PRN"
    : state === "Too early"
      ? "Upcoming"
      : ["Held", "Refused", "Missed", "Invalid schedule"].includes(state)
        ? "Exceptions"
        : state;
  return {
    ...m,
    i,
    state,
    group,
    hour: ok ? +t.slice(0, 2) : null,
    when: prn(m)
      ? "PRN"
      : ok
        ? t.slice(0, 2) + ":" + t.slice(2)
        : "Unscheduled",
  };
}
function History({ orders, choose }) {
  return (
    <div className="mxHistory">
      <b>Dose history · Both shifts</b>
      {orders.map((m) => (
        <div key={m.i}>
          <button onClick={() => choose(m.i)}>
            {m.when} · {m.state}
          </button>
          <div>
            {m.history?.length
              ? m.history.map((h, i) => (
                  <div key={i}>
                    Recorded {fmt(h.recordedAt)} {h.reason && " · " + h.reason}
                  </div>
                ))
              : m.givenAt
                ? "Recorded " + fmt(m.givenAt)
                : "No administration recorded"}
            {m.reason && !m.history?.length && " · " + m.reason}
            {m.indication && <div>{m.indication}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
export function MAR({ p, update, shift, H, targetHour, onScan }) {
  const [filter, F] = useState("All"),
    [query, Q] = useState(""),
    [expanded, E] = useState(null),
    [selected, S] = useState(null);
  const grid = useRef(null),
    live = useLiveMinute();
  const hours = Array.from(
    { length: 12 },
    (_, i) => (i + (shift === "day" ? 7 : 19)) % 24,
  );
  const current = live === null ? -1 : Math.floor(live / 60);
  const focus = hours.includes(targetHour) ? targetHour : current;
  useEffect(() => {
    const el = grid.current,
      heading = el?.querySelector('[data-hour="' + focus + '"]');
    if (heading)
      el.scrollLeft =
        heading.offsetLeft -
        (el.clientWidth +
          el.firstElementChild.offsetWidth -
          heading.offsetWidth) /
          2;
  }, [shift, focus]);
  const all = p.meds.map((m, i) => dose(m, i, live));
  const rows = all.filter(
    (m) =>
      (prn(m) || m.hour === null || hours.includes(m.hour)) &&
      [m.name, m.dose, m.route]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const visible = rows.filter((m) => filter === "All" || m.group === filter);
  const key = (m) => JSON.stringify([m.name, m.dose, m.route, prn(m)]);
  const keys = [...new Set(visible.map(key))];
  const chosen = all[selected];
  function clear() {
    S(null);
    E(null);
  }
  function tile(m) {
    return (
      <button
        key={m.i}
        className="mxDose"
        data-color={
          m.state === "PRN review" ? "aqua" : tones[m.state] || "purple"
        }
        aria-label={[m.name, m.when, m.state].join(" ")}
        aria-pressed={m.i === selected}
        onClick={() => S(selected === m.i ? null : m.i)}
      >
        <b>{m.when}</b>
        <span>{m.state}</span>
      </button>
    );
  }
  return (
    <div className="mx">
      <div className="mxHead">
        <div>
          <Glyph name="pill" />
          <strong>Medication Administration Record</strong>
        </div>
        <div>
          <select
            aria-label="Shift"
            value={shift}
            onChange={(e) => {
              H(e.target.value);
              clear();
              F("All");
            }}
          >
            <option value="day">Day · 07:00 – 19:00</option>
            <option value="night">Night · 19:00 – 07:00</option>
          </select>
          <span>
            <Glyph name="clock" />
            Local <b>{live === null ? "--:--" : clock(live)}</b>
          </span>
        </div>
      </div>
      <div className="mxPatient">
        <b>{p.name}</b>
        <span>Room {p.room}</span>
        <span>SIM-{10024 + p.id}</span>
        <strong>Allergies · {p.allergy || "Not recorded"}</strong>
      </div>
      <Scan onScan={onScan} key={p.id} p={p} update={update} compact />
      <div className="mxFilters">
        {categories.map((c, i) => (
          <button
            key={c}
            data-color={
              ["neutral", "red", "gold", "blue", "green", "purple", "aqua"][i]
            }
            aria-pressed={filter === c}
            onClick={() => {
              F(filter === c ? "All" : c);
              clear();
            }}
          >
            {c}
            <b>{rows.filter((m) => c === "All" || m.group === c).length}</b>
          </button>
        ))}
      </div>
      <div className="mxBar">
        <div>
          <Glyph name="search" />
          <input
            type="search"
            aria-label="Search medications"
            value={query}
            placeholder="Find medication, dose or route"
            onChange={(e) => {
              Q(e.target.value);
              clear();
            }}
          />
        </div>
        <span>Choose a medication for history or a dose for details.</span>
      </div>
      {chosen && (
        <div className="mxDetail">
          <div>
            <b>
              {chosen.name} · {chosen.dose} · {chosen.route}
            </b>
            <span>
              {chosen.when} · {chosen.state}
            </span>
            {chosen.givenAt && <span>Recorded {fmt(chosen.givenAt)}</span>}
            {chosen.reason && <span>{chosen.reason}</span>}
            {chosen.indication && <span>{chosen.indication}</span>}
            <button onClick={() => S(null)}>Close</button>
          </div>
          {chosen.status === "Due" && (
            <details>
              <summary>Document an exception</summary>
              <div>
                <Exception
                  key={selected}
                  p={p}
                  update={update}
                  index={selected}
                />
              </div>
            </details>
          )}
        </div>
      )}
      {keys.length ? (
        <div className="mxGrid" ref={grid}>
          <div className="mxCorner">Medication · Dose · Route</div>
          {hours.map((h) => (
            <div
              className="mxTime"
              data-hour={h}
              data-now={current === h}
              key={h}
            >
              {clock(h * 60)}
            </div>
          ))}
          {keys.map((k) => {
            const ms = visible.filter((m) => key(m) === k),
              m = ms[0],
              unscheduled = prn(m) || ms.every((x) => x.hour === null);
            return (
              <div className="mxRow" key={k}>
                <button
                  className="mxDrug"
                  aria-expanded={expanded === k}
                  onClick={() => E(expanded === k ? null : k)}
                >
                  <Glyph name={/IV/i.test(m.route) ? "drop" : "pill"} />
                  <div>
                    <b>{m.name}</b>
                    <small>
                      {m.dose} · {m.route}
                      {prn(m) ? " · PRN" : ""}
                    </small>
                  </div>
                  <Glyph name="expand" />
                </button>
                {unscheduled ? (
                  <div className="mxFree">
                    {ms.map(tile)}
                    <span>{m.indication || "Review schedule"}</span>
                  </div>
                ) : (
                  hours.map((h) => (
                    <div className="mxSlot" key={h} data-now={h === current}>
                      {ms.filter((x) => x.hour === h).map(tile)}
                      {h === hours[0] &&
                        ms.filter((x) => x.hour === null).map(tile)}
                    </div>
                  ))
                )}
                {expanded === k && (
                  <History
                    orders={all.filter((x) => key(x) === k)}
                    choose={S}
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mxEmpty">No matching medications for this shift.</div>
      )}
      <div className="mxFoot">
        Simulation only · Scheduled doses use the local device clock and a
        single 24-hour cycle. PRN orders appear on both shifts.
      </div>
    </div>
  );
}
