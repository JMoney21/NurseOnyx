"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import "./scan-grades.css";
const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const fmt = (d) =>
  new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
const labels = {
  patient: "Wrong patient",
  medication: "Wrong medication",
  matched: "Medication matched",
};
export function grade(log) {
  let score = 100;
  const errors = [];
  for (const event of log) {
    if (event.kind === "matched") continue;
    const lost = Math.min(score, event.kind === "patient" ? 10 : 5);
    score -= lost;
    errors.push({ ...event, lost, score });
  }
  return {
    errors,
    score: log.length ? score : null,
    patient: errors.filter((x) => x.kind === "patient").length,
    medication: errors.filter((x) => x.kind === "medication").length,
    matched: log.length - errors.length,
  };
}
function Sheet({ school, s, period, asOf, sample }) {
  const { score, errors, patient, medication, matched } = s;
  return (
    <div className="sgSheet">
      <div className="sgBrand">
        <b>
          Nurse<span>Onyx</span>
        </b>
        <strong>{sample ? "SAMPLE  /  " : ""}CLINICAL SIMULATION</strong>
      </div>
      <div className="sgHero">
        <div>
          <h2>Medication scan safety</h2>
          {school} · {period}
        </div>
        <div>
          <b>{score ?? "—"}</b>
          {score === null ? "Not graded" : " / 100"}
        </div>
      </div>
      <div className="sgIdentity">
        <div>
          <small>Student</small>
          <b>{s.name}</b> · {s.username}
        </div>
        <div>
          <small>Course / cohort</small>
          {s.course}
        </div>
      </div>
      <div className="sgNumbers">
        {[
          [patient, "Wrong patient"],
          [medication, "Wrong medication"],
          [matched, "Matched scans"],
          [score === null ? "—" : 100 - score, "Points deducted"],
        ].map(([v, t]) => (
          <div key={t}>
            <b>{v}</b>
            {t}
          </div>
        ))}
      </div>
      <h3>Scan deductions</h3>
      {errors.length ? (
        <table>
          <thead>
            <tr>
              {[
                "Time",
                "Chart MRN",
                "Scan result",
                "Scanned code",
                "Lost",
                "Score",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {errors.map((e, i) => (
              <tr key={i}>
                <td>{fmt(e.at).split(", ").pop()}</td>
                <td>SIM-{10024 + Number(e.patient)}</td>
                <td>{labels[e.kind]}</td>
                <td>{e.code}</td>
                <td>{e.lost ? "−" + e.lost : "0"}</td>
                <td>{e.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>
          {score === null
            ? "No qualifying scans recorded."
            : "No scan errors recorded."}
        </p>
      )}
      <p>
        Start at 100. Deduct 10 points for each wrong wristband and 5 for each
        wrong medication after patient verification. The score stops at zero.
        Matched scans do not restore points.
      </p>
      <p>
        Blocked scans do not indicate an administration. This score covers scan
        safety only.
      </p>
      <div className="sgSign">
        <h3>Instructor feedback</h3>
        <div />
        <div />
        <div className="sgLine">
          <span>Instructor signature</span>
          <span>Date</span>
        </div>
      </div>
      <div className="sgEnd">
        Records loaded {fmt(asOf)} ·{" "}
        {Intl.DateTimeFormat().resolvedOptions().timeZone} · Educational
        simulation
      </div>
    </div>
  );
}
export default function ScanGrades({
  sid,
  school,
  rpc,
  sample = false,
  revision = 0,
}) {
  const [day, D] = useState(() => dateKey(new Date())),
    [selected, S] = useState(""),
    [data, A] = useState(null),
    [error, E] = useState(""),
    [refresh, R] = useState(0);
  useEffect(() => {
    if (!sid || !day) return;
    let active = true;
    const start = new Date(day + "T00:00:00"),
      end = new Date(start);
    end.setDate(end.getDate() + 1);
    A(null);
    E("");
    Promise.all([
      rpc("nox_v31", { sid, action: "list" }),
      rpc("nox_scan_report", {
        sid,
        since_time: start.toISOString(),
        until_time: end.toISOString(),
      }),
    ])
      .then(([roster, events]) => {
        if (!active) return;
        if (!Array.isArray(events) || !Array.isArray(roster?.students))
          throw Error();
        const students = roster.students.map((s) => {
          const cohort = roster.cohorts?.find((c) => c.id === s.cohort_id);
          return {
            ...s,
            name: s.first_name + " " + s.last_name,
            course:
              [cohort?.course, cohort?.name].filter(Boolean).join(" · ") ||
              "Unassigned",
            ...grade(
              events.filter(
                (e) => s.auth_user_id && e.student === s.auth_user_id,
              ),
            ),
          };
        });
        A({
          students,
          day,
          time: new Date(),
          missing: events.some(
            (e) => !students.some((s) => s.auth_user_id === e.student),
          ),
        });
      })
      .catch(() => {
        if (active)
          E(
            "Unable to load scan grades. Check your instructor access and refresh.",
          );
      });
    return () => {
      active = false;
    };
  }, [sid, day, refresh, revision]);
  const ready = day && data?.day === day;
  const s =
    ready && (data.students.find((x) => x.id === selected) || data.students[0]);
  const props = { school, s, period: day, asOf: data?.time, sample };
  return (
    <div className="sgBoard">
      <div className="sgTools">
        <strong>Scan safety grades</strong>
        <label>
          Simulation date
          <input type="date" value={day} onChange={(e) => D(e.target.value)} />
        </label>
        <button onClick={() => R(refresh + 1)}>Refresh</button>
        <button
          className="sgPrint"
          disabled={!s}
          onClick={() => window.print()}
        >
          Print / Save PDF
        </button>
      </div>
      {!day
        ? "Select a date."
        : error ||
          (!ready ? (
            "Loading scan records…"
          ) : !s ? (
            "No students enrolled."
          ) : (
            <>
              {data.missing && (
                <p role="alert">
                  Some scan records could not be linked to the current roster.
                  Check enrollment before grading.
                </p>
              )}
              <div className="sgLayout">
                <div className="sgRoster">
                  <strong>Students · {data.students.length}</strong>
                  {data.students.map((x) => (
                    <button
                      key={x.id}
                      aria-pressed={x.id === s.id}
                      onClick={() => S(x.id)}
                    >
                      <span>
                        {x.name}
                        <small>{x.username}</small>
                      </span>
                      <b>{x.score === null ? "Not graded" : x.score + "%"}</b>
                    </button>
                  ))}
                </div>
                <Sheet {...props} />
              </div>
              {createPortal(
                <div className="sgPaper">
                  <Sheet {...props} />
                </div>,
                document.body,
              )}
            </>
          ))}
    </div>
  );
}
