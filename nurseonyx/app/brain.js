"use client";
import { useState, useRef, useEffect } from "react";
import "./brain.css";
const kinds = ["Meds", "Labs", "Assessments", "To do"];
const states = {
  grid: "All",
  late: "Overdue",
  now: "Due now",
  next: "Upcoming",
  done: "Complete",
  exception: "Exceptions",
};
const paths = {
  Meds: "M6 18a5 5 0 0 1 0-7l6-6a5 5 0 0 1 7 7l-6 6a5 5 0 0 1-7 0ZM9 8l7 7",
  Labs: "M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8",
  Assessments: "M2 12h5l3-8 4 16 3-8h5",
  "To do": "M8 5H5v16h14V5h-3M9 3h6v4H9zM9 14l2 2 4-5",
  done: "M4 12l5 5L20 6",
  exception: "M12 4 2 21h20L12 4ZM12 10v4m0 3v.2",
  late: "M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18ZM12 7v6m0 3v.2",
  now: "M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18ZM12 7v5l4 2",
  next: "M4 12h15m-6-6 6 6-6 6",
  grid: "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
};
function Icon({ name }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
const fmt = (h) => String(h).padStart(2, "0") + ":00";
function schedule(p) {
  const tasks = (p.tasks || []).map((t) => ({
    ...t,
    kind: /assessment|vital/i.test(t.name)
      ? "Assessments"
      : /lab/i.test(t.name)
        ? "Labs"
        : "To do",
    time: t.time || fmt(t.hour),
  }));
  for (const m of p.meds || []) {
    const match = String(m.time).match(/^(\d{1,2}):?([0-5]\d)$/);
    if (m.prn === true || !match) continue;
    const hour = Number(match[1]);
    tasks.push({
      hour,
      time: fmt(hour).slice(0, 3) + match[2],
      kind: "Meds",
      name: [m.name, m.dose, m.route].filter(Boolean).join(" "),
      status: m.status,
      done: m.status === "Given",
      exception: m.status !== "Due" && m.status !== "Given",
    });
  }
  return tasks;
}
export function Brain({ patients, shift, H, open, complete }) {
  const [hour, setHour] = useState(null),
    [filter, show] = useState(null),
    [kindsOn, setKinds] = useState(kinds),
    [cell, select] = useState(null);
  const grid = useRef(null),
    current = useRef(null);
  const hours = Array.from(
    { length: 12 },
    (_, i) => ((shift === "day" ? 7 : 19) + i) % 24,
  );
  const now = hours.includes(hour) ? hour : shift === "day" ? 11 : 19;
  function center() {
    const el = grid.current;
    if (el && current.current)
      el.scrollLeft =
        current.current.offsetLeft -
        (el.clientWidth +
          el.firstElementChild.offsetWidth -
          current.current.offsetWidth) /
          2;
  }
  useEffect(() => {
    center();
  }, [now, shift]);
  const rows = patients.map((p) => {
    const all = schedule(p);
    return {
      p,
      slots: hours.map((h, i) =>
        all
          .filter((t) => t.hour === h && kindsOn.includes(t.kind))
          .map((t) => ({
            ...t,
            p,
            state: t.exception
              ? "exception"
              : t.done
                ? "done"
                : h === now
                  ? "now"
                  : i < hours.indexOf(now)
                    ? "late"
                    : "next",
          })),
      ),
    };
  });
  const items = rows.flatMap((r) => r.slots.flat());
  const matches = (t) => !filter || filter === "grid" || t.state === filter;
  const focus = cell && patients.find((p) => p.id === cell.id);
  const list = items
    .filter(
      (t) => matches(t) && (!cell || (t.p.id === cell.id && t.hour === cell.h)),
    )
    .sort(
      (a, b) =>
        hours.indexOf(a.hour) - hours.indexOf(b.hour) ||
        a.time.localeCompare(b.time),
    );
  const visible = cell || filter ? list : list.filter((t) => t.state === "now");
  function reset() {
    show(null);
    select(null);
  }
  return (
    <div className="nxBrain">
      <div className="nbTop">
        <div>
          <strong>
            <Icon name="grid" />
            Brain
          </strong>
          <span>{patients.length} assigned · 12-hour shift</span>
        </div>
        <div className="nbControls">
          <select
            aria-label="Shift"
            value={shift}
            onChange={(e) => {
              H(e.target.value);
              setHour(null);
              reset();
            }}
          >
            <option value="day">Day · 07:00 – 19:00</option>
            <option value="night">Night · 19:00 – 07:00</option>
          </select>
          <label>
            Simulation hour
            <select
              value={now}
              onChange={(e) => {
                setHour(+e.target.value);
                reset();
              }}
            >
              {hours.map((h) => (
                <option key={h} value={h}>
                  {fmt(h)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="nbTotals">
        {Object.entries(states).map(([s, title]) => (
          <button
            key={s}
            data-tone={s}
            aria-pressed={filter === s}
            onClick={() => {
              select(null);
              show(filter === s ? null : s);
            }}
          >
            <Icon name={s} />
            {title}
            <b>
              {s === "grid"
                ? items.length
                : items.filter((t) => t.state === s).length}
            </b>
          </button>
        ))}
      </div>
      <div className="nbTools">
        {kinds.map((k) => (
          <button
            key={k}
            aria-pressed={kindsOn.includes(k)}
            onClick={() => {
              setKinds(
                kindsOn.includes(k)
                  ? kindsOn.filter((x) => x !== k)
                  : [...kindsOn, k],
              );
              select(null);
            }}
          >
            <Icon name={k} />
            {k}
          </button>
        ))}
        {(filter || kindsOn.length < 4) && (
          <button
            onClick={() => {
              reset();
              setKinds(kinds);
            }}
          >
            Clear filters
          </button>
        )}
        <button
          onClick={() => {
            reset();
            center();
          }}
        >
          Go to {fmt(now)}
        </button>
      </div>
      <div className="nbGrid" ref={grid}>
        <div className="nbCorner">Assigned patients</div>
        {hours.map((h) => (
          <div
            key={h}
            ref={h === now ? current : null}
            className="nbTime"
            data-now={h === now}
          >
            {fmt(h)}
          </div>
        ))}
        {rows.map(({ p, slots }) => (
          <div className="nbRow" key={p.id}>
            <button
              className="nbPerson"
              onClick={() => open(p.id, "Chart Review", now)}
            >
              <span>{p.room}</span>
              <b>{p.name}</b>
              <small>{p.dx}</small>
            </button>
            {slots.map((slot, i) => {
              const h = hours[i],
                ts = slot.filter(matches),
                pending = ts.filter((t) => !t.done && !t.exception),
                exceptions = ts.filter((t) => t.exception);
              const tone =
                pending[0]?.state || exceptions[0]?.state || ts[0]?.state;
              const selected = cell?.id === p.id && cell.h === h;
              const label =
                p.name +
                " " +
                fmt(h) +
                " · " +
                ts
                  .map(
                    (t) => t.name + " (" + (t.status || states[t.state]) + ")",
                  )
                  .join(", ");
              return (
                <div key={h} className="nbSlot" data-now={h === now}>
                  {ts.length ? (
                    <button
                      aria-label={label}
                      title={label}
                      aria-pressed={selected}
                      data-tone={tone}
                      onClick={() => select(selected ? null : { id: p.id, h })}
                    >
                      <b>
                        {tone === "done" ? (
                          <Icon name="done" />
                        ) : (
                          pending.length || exceptions.length
                        )}
                        {exceptions.length > 0 && <Icon name="exception" />}
                      </b>
                      <span>
                        {[
                          ...new Set(
                            (pending.length ? pending : ts).map((t) => t.kind),
                          ),
                        ].map((k) => (
                          <Icon key={k} name={k} />
                        ))}
                      </span>
                    </button>
                  ) : (
                    <span>·</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="nbQueue" aria-live="polite">
        <div className="nbTitle">
          <b>
            {focus
              ? focus.room + " · " + focus.name + " / " + fmt(cell.h)
              : filter
                ? states[filter] + " tasks"
                : "Due now · " + fmt(now)}
          </b>
          <span>
            {visible.length} {visible.length === 1 ? "item" : "items"}
          </span>
          {(cell || filter) && <button onClick={reset}>Back to due now</button>}
        </div>
        {!visible.length && (
          <div className="nbEmpty">
            {!patients.length
              ? "No patients assigned."
              : !kindsOn.length
                ? "Select a task category to show scheduled work."
                : !items.length
                  ? "No scheduled tasks for this selection."
                  : "No matching tasks. Select another hour or status."}
          </div>
        )}
        {visible.map((t, i) => {
          const target = t.destination || {
            Meds: "MAR",
            Assessments: "Flowsheets",
            Labs: "Results",
          }[t.kind];
          return (
            <div
              className="nbTask"
              key={[t.p.id, t.hour, t.name, i].join("-")}
              data-tone={t.state}
            >
              <span>
                <Icon name={t.kind} />
                {t.time}
              </span>
              <div>
                <b>{t.name}</b>
                <small>
                  {t.p.room} · {t.p.name}
                </small>
              </div>
              <em>
                {t.status && t.status !== "Due" ? t.status : states[t.state]}
              </em>
              <div className="nbActions">
                {!target &&
                  /wound|incision|dressing|blood glucose|respiratory check|skin integrity/i.test(
                    t.name,
                  ) && (
                    <button onClick={() => open(t.p.id, "Flowsheets", t.hour)}>
                      Open Flowsheets <Icon name="next" />
                    </button>
                  )}
                {target && (
                  <button onClick={() => open(t.p.id, target, t.hour)}>
                    Open {target} <Icon name="next" />
                  </button>
                )}
                {!t.done &&
                  !t.exception &&
                  (!target || t.name === "Assessment") && (
                    <button
                      onClick={() =>
                        complete(t.p.id, t.name, t.hour, t.orderId)
                      }
                    >
                      {target
                        ? "Attest assessment complete"
                        : "Document complete"}
                    </button>
                  )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
