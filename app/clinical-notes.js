"use client";
import { useState, useEffect } from "react";
import "./clinical-notes.css";
const types = [
  "Nursing progress note",
  "Admission note",
  "Shift summary",
  "Significant event",
  "Provider notification",
  "Transfer note",
  "Discharge note",
  "Rapid response",
  "Addendum",
];
const templates = {
  ".assessment":
    "Assessment findings:\nInterventions:\nPatient response:\nPlan: ",
  ".sbar": "Situation:\nBackground:\nAssessment:\nRecommendation: ",
  ".shift":
    "Shift events:\nAssessment changes:\nMedications/interventions:\nOutstanding tasks:\nHandoff: ",
};

Object.assign(templates, {
  ".imaging":
    "Study and result time: \nProvider notified and time: \nProvider response: \nPatient discussion and understanding: \nReassessment: ",
  ".disposition":
    "Anticipated destination: \nReadiness and barriers: \nMobility and support: \nMedication reconciliation: \nEducation and teach-back: \nFollow-up and pending results: ",
  ".progress":
    "Interval changes: \nFocused assessment: \nResults reviewed: \nProvider notified and time: \nProvider response and orders: \nInterventions and reassessment: \nPatient understanding: \nDisposition and barriers: \nNext shift priorities: ",
});
const fmt = (t) =>
  t && Number.isFinite(Date.parse(t))
    ? new Date(t).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
    : "Time unavailable";
function Report({ r }) {
  return (
    <details className="cnStudy">
      <summary>
        {r.exam || r.kind}{" "}
        <span>
          {r.status} · {fmt(r.time)}
        </span>
      </summary>
      <p>
        <b>Findings</b>　{r.findings || "Not supplied"}
      </p>
      <p>
        <b>Impression</b>　{r.impression || "Not supplied"}
      </p>
      {r.reader && <small>{r.reader}</small>}
    </details>
  );
}
function Document({ note: n }) {
  return (
    <div className="cnBody">
      {String(n.body || "")
        .split("\n")
        .map((line, i) => {
          const match = line.match(/^([A-Za-z][^:\n]{0,55}):(?:\s+|$)(.*)$/);
          const title = match?.[1],
            body = match ? match[2] : line;
          return (
            <div
              className={
                title === "Disposition plan"
                  ? "cnPlan"
                  : title === "Discussion with patient"
                    ? "cnTalk"
                    : ""
              }
              key={i}
            >
              {title && <h4>{title}</h4>}
              {title === "Imaging review" &&
                n.sample &&
                n.reports?.map((r) => <Report key={r.id} r={r} />)}
              {body && <p>{body}</p>}
            </div>
          );
        })}
    </div>
  );
}
export function Notes({ p, update, role, saving }) {
  const list = [
    ...(p.notes || []).map((n) => ({
      ...n,
      uid: "n-" + n.id,
      specialty: "Nursing",
    })),
    ...(p.providerNotes || []).map((n, i) => ({
      ...n,
      uid: "p-" + (n.id || n.time + "-" + i),
      provider: true,
      status: n.status || "Signed",
    })),
  ].sort((a, b) => (b.time || "").localeCompare(a.time || ""));
  const [id, S] = useState(null),
    [editing, E] = useState(null),
    [q, Q] = useState(""),
    [disc, D] = useState("All"),
    [msg, M] = useState(""),
    [pending, W] = useState(false),
    [compact, C] = useState(false);
  const reports = (p.results || []).filter(
    (r) =>
      r.status === "Final" &&
      (r.exam || r.kind) &&
      (r.findings || r.impression),
  );
  const options = [
    ...new Set([
      "All",
      "Nursing",
      ...list.map((n) => n.specialty).filter(Boolean),
    ]),
  ];
  const matches = list.filter(
    (n) =>
      (disc === "All" || n.specialty === disc) &&
      [
        n.kind,
        n.body,
        n.specialty,
        n.author,
        n.status,
        ...(n.sample ? n.reports || [] : []).map(
          (r) => r.exam + " " + r.impression,
        ),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  const current = matches.find((n) => n.uid === id) || matches[0];
  const dirty =
    editing &&
    (editing.body !== editing.original || editing.kind !== editing.start);
  const busy = pending || saving;
  useEffect(() => {
    if (!dirty) return;
    const guard = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const leave = (e) => {
      if (
        e.target.closest?.(
          ".rail button,.charttabs button,.clinical-header button,.patientbanner select,.clinical-header input",
        ) &&
        !confirm("Discard unsaved note edits?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", guard);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", guard);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);
  function change(patch) {
    E((old) => ({ ...old, ...patch }));
    M("");
  }
  function exit() {
    if (pending || (dirty && !confirm("Discard unsaved note edits?")))
      return false;
    E(null);
    M("");
    return true;
  }
  function compose(n, parent = null) {
    if (!exit()) return;
    const kind = parent ? "Addendum" : n?.kind || types[0],
      body = n?.body || "";
    E({
      id: n?.id,
      kind,
      body,
      parent: parent || n?.parent || null,
      original: body,
      start: kind,
    });
    C(true);
  }
  function append(content) {
    change({ body: editing.body + (editing.body ? "\n" : "") + content });
  }
  async function save(status) {
    if (!editing.body.trim() || busy) return;
    const key = editing.id || crypto.randomUUID();
    const n = {
      id: key,
      status,
      kind: editing.kind,
      body: editing.body,
      parent: editing.parent,
      time: new Date().toISOString(),
      author: role,
    };
    W(true);
    try {
      const ok = await update(
        (x) => ({
          ...x,
          notes: [n, ...(x.notes || []).filter((y) => y.id !== key)],
        }),
        (status === "Draft" ? "Saved draft " : "Signed ") + n.kind,
      );
      if (!ok) throw Error();
      S("n-" + key);
      D("All");
      Q("");
      E(null);
      M("");
    } catch {
      M("Could not save. Your text is still here. Try again.");
    } finally {
      W(false);
    }
  }
  return (
    <div className="cn" data-reader={compact}>
      <div className="cnBar">
        <strong>Clinical notes</strong>
        <span>
          {p.name}　·　{p.room}　·　SIM-{10024 + p.id}
        </span>
        <button className="cnGold" disabled={busy} onClick={() => compose()}>
          ＋ New nursing note
        </button>
      </div>
      <div className="cnGrid">
        <div className="cnNav">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Search author, result or note"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="Discipline"
            value={disc}
            onChange={(e) => D(e.target.value)}
          >
            {options.map((v) => (
              <option key={v} value={v}>
                {v === "All" ? "All disciplines" : v}
              </option>
            ))}
          </select>
          <div className="cnCount">
            {matches.length} {matches.length === 1 ? "note" : "notes"} · Newest
            first
          </div>
          {matches.map((n) => (
            <button
              className="cnItem"
              key={n.uid}
              aria-pressed={!editing && current?.uid === n.uid}
              onClick={() => {
                if (exit()) {
                  S(n.uid);
                  C(true);
                }
              }}
            >
              <span>
                {n.specialty}
                <small>{n.status}</small>
              </span>
              <b>{n.kind}</b>
              <small>{n.author}</small>
              <small>{fmt(n.time)}</small>
            </button>
          ))}
          {!matches.length && <p>No matching notes.</p>}
        </div>
        <div className="cnReader" key={editing ? "editor" : current?.uid || "empty"}>
          <button
            className="cnBack"
            onClick={() => {
              if (exit()) C(false);
            }}
          >
            ‹ All notes
          </button>
          {editing ? (
            <div className="cnEdit">
              <h3>{editing.parent ? "Addendum" : "Nursing documentation"}</h3>
              <label>
                Note type
                <select
                  value={editing.kind}
                  disabled={!!editing.parent || busy}
                  onChange={(e) => change({ kind: e.target.value })}
                >
                  {types
                    .filter(
                      (v) =>
                        v !== "Addendum" ||
                        editing.parent ||
                        editing.kind === "Addendum",
                    )
                    .map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                </select>
              </label>
              <div className="cnQuick">
                {Object.entries(templates).map(([key, v]) => (
                  <button key={key} disabled={busy} onClick={() => append(v)}>
                    {key}
                  </button>
                ))}
              </div>
              <label>
                Copy a final report into this draft
                <select
                  disabled={!reports.length || busy}
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const r = reports[Number(e.target.value)];
                    append(
                      [
                        ["Study", r.exam || r.kind],
                        ["Final report", fmt(r.time)],
                        ["Findings", r.findings],
                        ["Impression", r.impression],
                        ["Reader", r.reader],
                      ]
                        .filter((a) => a[1])
                        .map((a) => a.join(": "))
                        .join("\n"),
                    );
                  }}
                >
                  <option value="">
                    {reports.length
                      ? "Choose a study…"
                      : "No final reports available"}
                  </option>
                  {reports.map((r, i) => (
                    <option value={i} key={i}>
                      {r.exam || r.kind} · {fmt(r.time)}
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                disabled={busy}
                aria-label="Note text"
                placeholder="Document the assessment, actions, provider communication and follow-up…"
                value={editing.body}
                onChange={(e) => change({ body: e.target.value })}
              />
              <small>
                Verify copied findings. Document only communication that
                occurred in the simulation.
              </small>
              {msg && <p role="alert">{msg}</p>}
              <div className="cnActions">
                <button
                  disabled={busy}
                  onClick={() => {
                    if (exit() && !matches.length) C(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={busy || !editing.body.trim()}
                  onClick={() => save("Draft")}
                >
                  Save draft
                </button>
                <button
                  className="cnGold"
                  disabled={busy || !editing.body.trim()}
                  onClick={() => save("Signed")}
                >
                  Sign note
                </button>
              </div>
            </div>
          ) : current ? (
            <div key={current.uid}>
              <div className="cnMeta" data-status={current.status}>
                <small>
                  {current.specialty}　/　{fmt(current.time)}
                </small>
                <span>{current.status}</span>
              </div>
              <h2>{current.kind}</h2>
              <div className="cnBy">
                {current.author}　·　
                {current.sample ? "Simulated rounds" : "Educational simulation"}
              </div>
              {current.parent && (
                <p>
                  Addendum to{" "}
                  {list.find((n) => n.id === current.parent)?.kind ||
                    current.parent}
                </p>
              )}
              <Document note={current} />
              {!current.provider && (
                <div className="cnActions">
                  {current.status === "Draft" ? (
                    <button onClick={() => compose(current)}>
                      Resume draft
                    </button>
                  ) : (
                    <button onClick={() => compose(null, current.id)}>
                      Add addendum
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p>Select a note or start a new nursing note.</p>
          )}
        </div>
      </div>
    </div>
  );
}
