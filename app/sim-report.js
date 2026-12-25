"use client";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getCase, score, clock, duration, minute } from "./sim-cases";
import "./timed.css";
export function Report({ r, student }) {
  const { rows, grade, total, penalties } = score(r);
  const sheet = (
    <div className="sxPaper">
      <div className="sxHead">
        <div>
          <b>NurseOnyx　/　Simulation report</b>
          <h2>{getCase(r).title}</h2>
          {student} · {getCase(r).name} · {new Date(r.start).toLocaleString()}
          <br />
          Ended {clock(r.end || r.start + duration)} ·{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </div>
        <strong>{grade}/100</strong>
      </div>
      <p>
        {total} earned · {penalties} deducted · Provisional grade for faculty
        review
      </p>
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Released</th>
            <th>Acknowledged</th>
            <th>Completed</th>
            <th>Review</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.key}>
              <td>{o.name}</td>
              <td>
                {r.end && r.end < r.start + o.at * minute
                  ? "Not reached"
                  : clock(r.start + o.at * minute)}
              </td>
              <td>
                {o.ack ? clock(o.ack.at) + (o.ackPoints ? "" : " (late)") : "—"}
              </td>
              <td>{o.done ? clock(o.done.at) : "—"}</td>
              <td>{o.status}</td>
              <td>
                {o.earned}/{o.points + 2}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Each acknowledgment within 2 minutes earns 2 points. Accurate work earns
        full credit by its deadline and half afterward. All required readings
        must match. SBAR earns submission credit only. Held doses require
        faculty review. Wrong wristband −10 · Wrong medication −5.
      </p>
      <h3>Debrief log</h3>
      {r.events.map((e, i) => {
        const o = rows.find((x) => x.key === e.key);
        return (
          <div className="sxLog" key={i}>
            <b>
              {clock(e.at)} · {o?.name} ·{" "}
              {
                {
                  ack: "Acknowledged",
                  wrist: "Wristband verified",
                  scan: "Medication matched",
                  collected: "Specimen collected",
                  sent: "Labeled and sent",
                  wrongPatient: "Wrong patient −10",
                  wrongMed: "Wrong medication −5",
                  hold: "Held",
                  done:
                    o?.tab === "MAR"
                      ? "Given · " + o.dose + " " + o.route
                      : "Signed",
                }[e.kind]
              }
            </b>
            {Object.entries(e.data || {}).map(([k, v]) => (
              <span key={k}>
                {k} · {String(v)}
                {typeof o?.fields?.[k] === "string" &&
                String(v).trim().toLowerCase() !== o.fields[k].toLowerCase()
                  ? " (expected " + o.fields[k] + ")"
                  : ""}
              </span>
            ))}
          </div>
        );
      })}
      <p>Faculty comments __________________________________________________</p>
      <p>
        Instructor signature ______________________________　Date
        _______________
      </p>
    </div>
  );
  return (
    <>
      <button className="sxGold" onClick={() => window.print()}>
        Print / Save PDF
      </button>
      <div className="sxPreview">{sheet}</div>
      {createPortal(<div className="sxPrint">{sheet}</div>, document.body)}
    </>
  );
}
export function FacultyRuns({ sid, rpc }) {
  const [runs, R] = useState([]),
    [picked, P] = useState(""),
    [info, I] = useState("Loading attempts…");
  async function load() {
    try {
      const data = await rpc("nox_scenario_faculty", {
        sid,
        patient: 0,
        op: "reports",
      });
      R(data);
      I(data.length ? "" : "No recorded attempts yet.");
    } catch {
      I("Could not load attempts. Check instructor access.");
    }
  }
  useEffect(() => {
    if (sid) load();
  }, [sid]);
  const r = runs.find((x) => x.id === picked) || runs[0];
  return (
    <div className="sx">
      <div className="sxBar">
        <h2>Timed simulations</h2>
        <button onClick={load}>Refresh</button>
      </div>
      {info}
      {r && (
        <>
          <select
            aria-label="Student attempt"
            value={r.id}
            onChange={(e) => P(e.target.value)}
          >
            {runs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.student} · {getCase(x).title} ·{" "}
                {new Date(x.start).toLocaleString()}
              </option>
            ))}
          </select>
          {r.end || r.now >= r.start + duration ? (
            <Report r={r} student={r.student} />
          ) : (
            <p>
              In progress · {r.events.length} recorded actions. Refresh after
              the attempt ends.
            </p>
          )}
        </>
      )}
    </div>
  );
}
export function ScenarioPanel({ sid, pid, rpc }) {
  const [state, set] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [ready, L] = useState(false);
  const seq = useRef(0);
  const c = getCase({ pid });
  async function sync(op) {
    const token = ++seq.current;
    try {
      const data = await rpc("nox_scenario_faculty", {
        sid,
        patient: pid,
        op,
        target: state?.id || null,
      });
      if (token === seq.current) {
        set(data);
        L(true);
        E("");
      }
    } catch (e) {
      if (token === seq.current)
        E(e.message || "Could not refresh patient session.");
    }
  }
  useEffect(() => {
    if (busy) return;
    sync("read");
    const id = setInterval(() => sync("read"), 4000);
    return () => clearInterval(id);
  }, [busy, sid, pid]);
  if (!c) return null;
  const running = state && !state.end,
    left = running
      ? Math.max(0, Math.ceil((state.start + duration - state.now) / 1000))
      : state
        ? 0
        : 1800;
  const button = async () => {
    if (running && !confirm("End this timed case for all assigned students?"))
      return;
    B(true);
    await sync(running ? "end" : "start");
    B(false);
  };
  return (
    <div
      className="sx"
      style={{
        background: "#0d1b2b",
        borderRadius: 12,
        padding: 18,
        marginBottom: 16,
      }}
    >
      <div className="sxBanner">
        <div>
          <small>
            PATIENT SCENARIOS　/　{c.room} · {c.name}
          </small>
          <h2>{c.title}</h2>
          {c.brief}
        </div>
        <div>
          <small>{running ? "Remaining" : state ? "Ended" : "Duration"}</small>
          <strong>
            {String(Math.floor(left / 60)).padStart(2, "0")}:
            {String(left % 60).padStart(2, "0")}
          </strong>
        </div>
        <button className="sxGold" disabled={busy || !ready} onClick={button}>
          {running
            ? "End & grade"
            : state
              ? "Start new simulation"
              : "Start simulation"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p>
        Choose a patient below. Starting sends orders to all students currently
        assigned to this patient. Their regular charts resume when the case
        ends. Reports are saved in Grading & Reports.
      </p>
      <details open>
        <summary>Provider orders and bedside findings</summary>
        <p>
          Wristband · {c.mrn}　/　Provide observations to learners as each order
          arrives.
        </p>
        {c.orders.map((o) => (
          <div className="sxData" key={o.key}>
            <div>
              <b>
                {state
                  ? clock(state.start + o.at * minute)
                  : "+" + o.at + " min"}
                　{o.key === "lab" ? "STAT · " : ""}
                {o.name} {o.dose} {o.route}
              </b>
              {state && (
                <span>
                  {(state.end || state.now) >= state.start + o.at * minute
                    ? "Released"
                    : running
                      ? "Scheduled"
                      : "Not reached"}
                </span>
              )}
            </div>
            {o.barcode ||
              (o.fields
                ? Object.entries(o.fields)
                    .map(([key, v]) => key + " " + v)
                    .join(" · ")
                : o.info)}
          </div>
        ))}
      </details>
      {state?.learners?.map((a, i) => (
        <div className="sxBar" key={i}>
          <b>{a.student}</b>
          <span>
            {a.events.filter((x) => x.kind === "ack").length}/7 acknowledged
          </span>
          <span>
            {a.events.filter((x) => ["done", "sent"].includes(x.kind)).length}/7
            completed
          </span>
        </div>
      ))}
    </div>
  );
}
