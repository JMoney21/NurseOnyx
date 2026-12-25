"use client";
import { useState, useEffect } from "react";
import { useRef } from "react";
import { AvatarMini } from "./sidepanels";
import { Messages } from "./messages";
import { Scan } from "./mar";
import "./shift-sheet.css";
import { guideFor, ScoreGuide } from "./score-guide";
import {presets} from "./sim-cases";
const baseGroups = {
  "Vital signs": {
    BP: "#",
    HR: "#",
    RR: "#",
    SpO2: "#",
    Temp: "#",
    Pain: "0|1|2|3|4|5|6|7|8|9|10",
    "Temperature route": "Oral|Axillary|Temporal|Rectal|Tympanic",
    "Oxygen device":
      "Room air|Nasal cannula|Simple mask|Venturi mask|Nonrebreather|High flow|BiPAP|CPAP",
    "Oxygen flow (L/min)": "#",
  },
  "Glucose monitoring": {
    "Bedside glucose (mg/dL)": "#",
    Timing: "Before breakfast|Before lunch|Before dinner|Bedtime|Other",
    "Follow-up / provider notification": "#",
  },
  Neurological: {
    "Level of consciousness": "Alert|Lethargic|Obtunded|Stuporous|Unresponsive",
    Orientation: "*Person|Place|Time|Situation|Unable to assess",
    Speech: "Clear|Slurred|Aphasic|Nonverbal",
    "Pupil left size (mm)": "#",
    "Pupil right size (mm)": "#",
    "Left pupil reaction": "Brisk|Sluggish|Nonreactive|Unable to assess",
    "Right pupil reaction": "Brisk|Sluggish|Nonreactive|Unable to assess",
    "Motor response":
      "Follows commands|Localizes pain|Withdraws|Abnormal flexion|Extension|None",
    Sensation: "Intact|Decreased|Absent|Tingling",
    "GCS eye": "4 Spontaneous|3 To sound|2 To pressure|1 None|Not testable",
    "GCS verbal": "5 Oriented|4 Confused|3 Words|2 Sounds|1 None|Not testable",
    "GCS motor":
      "6 Obeys|5 Localizes|4 Normal flexion|3 Abnormal flexion|2 Extension|1 None|Not testable",
  },
  Respiratory: {
    "Respiratory pattern": "Regular|Irregular|Shallow|Labored|Apneic",
    "Respiratory effort": "Unlabored|Accessory muscle use|Retractions|Dyspnea",
    "Right upper sounds": "*Clear|Diminished|Crackles|Wheezes|Rhonchi|Absent",
    "Right lower sounds": "*Clear|Diminished|Crackles|Wheezes|Rhonchi|Absent",
    "Left upper sounds": "*Clear|Diminished|Crackles|Wheezes|Rhonchi|Absent",
    "Left lower sounds": "*Clear|Diminished|Crackles|Wheezes|Rhonchi|Absent",
    Cough: "None|Dry|Productive|Weak",
    Sputum: "None|Clear|White|Yellow|Green|Bloody",
  },
  Cardiovascular: {
    "Heart rhythm": "Regular|Irregular|Paced",
    "Heart sounds": "*S1 S2|Murmur|S3|S4|Unable to assess",
    "Telemetry rhythm":
      "Sinus rhythm|Sinus tachycardia|Sinus bradycardia|Atrial fibrillation|Other",
    "Capillary refill": "≤2 seconds|>2 seconds",
    "Left radial pulse": "Absent|Weak|Normal|Bounding|Doppler",
    "Right radial pulse": "Absent|Weak|Normal|Bounding|Doppler",
    "Left pedal pulse": "Absent|Weak|Normal|Bounding|Doppler",
    "Right pedal pulse": "Absent|Weak|Normal|Bounding|Doppler",
    Edema: "None|Trace|1+|2+|3+|4+",
    "Edema location": "*Left arm|Right arm|Left leg|Right leg|Generalized",
  },
  Gastrointestinal: {
    Abdomen: "*Soft|Firm|Distended|Tender|Nontender",
    "Bowel sounds": "Active|Hypoactive|Hyperactive|Absent",
    "Diet tolerance": "Tolerating|Poor|NPO",
    Nausea: "None|Present",
    "Stool consistency": "Formed|Soft|Loose|Watery|Hard",
    "Last bowel movement": "#",
  },
  Genitourinary: {
    Voiding: "Spontaneous|Incontinent|Retention|Catheter",
    "Urine color": "Yellow|Amber|Clear|Pink|Red|Brown",
    "Urine appearance": "Clear|Cloudy|Sediment",
    "Urinary symptoms": "*None|Dysuria|Frequency|Urgency|Hematuria",
  },
  "Skin and wounds": {
    "Skin color": "Usual for patient|Pale|Flushed|Cyanotic|Jaundiced",
    "Skin temperature": "Warm|Cool|Hot",
    "Skin moisture": "Dry|Moist|Diaphoretic",
    "Skin integrity": "*Intact|Bruising|Abrasion|Tear|Pressure injury|Incision",
    "Wound location": "#",
    "Wound drainage": "None|Serous|Sanguineous|Serosanguineous|Purulent",
    Dressing: "Clean dry intact|Soiled|Loose|Changed",
    "Wound length (cm)": "#",
    "Wound width (cm)": "#",
  },
  "Mobility and safety": {
    Activity:
      "Independent|Standby assist|One person assist|Two person assist|Dependent",
    Gait: "Steady|Unsteady|Not assessed",
    "Assistive device": "None|Walker|Cane|Wheelchair",
    "Fall precautions":
      "*Bed low|Call light within reach|Alarm on|Nonskid footwear|Education",
    Position: "Supine|Left side|Right side|Chair|Fowlers",
    "Fall risk": "Low|Moderate|High",
  },
  "Lines and drains": {
    Device: "Peripheral IV|PICC|Central line|Foley|JP drain|Chest tube|Other",
    Location: "#",
    "Site assessment": "*Clean|Dry|Intact|Redness|Swelling|Pain|Drainage",
    Patency: "Patent|Occluded|Not assessed",
    "Dressing status": "Clean dry intact|Loose|Soiled|Changed",
    "Output (mL)": "#",
  },
  "Pain assessment": {
    "Pain location": "#",
    "Pain quality": "*Aching|Sharp|Burning|Throbbing|Pressure|Cramping",
    "Pain score": "0|1|2|3|4|5|6|7|8|9|10",
    Intervention: "*Reposition|Rest|Ice|Heat|Medication per MAR|Other",
    Response: "Improved|Unchanged|Worse|Not yet assessed",
  },
  "Braden scale": {
    "Sensory perception": "1|2|3|4",
    Moisture: "1|2|3|4",
    Activity: "1|2|3|4",
    Mobility: "1|2|3|4",
    Nutrition: "1|2|3|4",
    "Friction and shear": "1|2|3",
  },
  "Intake and output": {
    "Oral intake (mL)": "#",
    "IV intake (mL)": "#",
    "Enteral intake (mL)": "#",
    "Urine output (mL)": "#",
    "Drain output (mL)": "#",
    "Other output (mL)": "#",
  },
  "Education and psychosocial": {
    Mood: "Calm|Anxious|Agitated|Withdrawn",
    "Learning readiness": "Ready|Needs reinforcement|Unable to participate",
    "Teaching method": "*Verbal|Written|Demonstration|Teach back",
    Understanding:
      "Verbalizes understanding|Demonstrates understanding|Needs reinforcement",
    Topic: "#",
  },
};
Object.assign(baseGroups["Intake and output"], {
  "Urine occurrences": "#",
  "Stool occurrences": "#",
  "Stool color": "Brown|Green|Yellow|Black|Red|Clay",
  "Bristol stool type": "1|2|3|4|5|6|7",
  "Emesis occurrences": "#",
  "Emesis (mL)": "#",
});
baseGroups["Hourly rounding"] = {
  "Pain addressed": "Yes|No|Not applicable",
  "Position checked": "Yes|No",
  "Personal needs addressed": "Yes|No",
  "Possessions within reach": "Yes|No",
  "Safety check": "Complete|Needs intervention",
};
baseGroups["Johns Hopkins fall risk — educational fields"] = {
  "Age category": "Under 60|60–69|70–79|80 or older",
  "Fall history": "None reported|Reported|Unknown",
  Elimination: "No concern|Urgency|Frequency|Incontinence",
  "Medication risk": "None identified|Risk identified|Unknown",
  "Patient care equipment": "None|Present",
  Mobility: "Independent|Needs assistance|Impaired",
  Cognition: "No concern|Impaired|Unknown",
  "Faculty-verified score": "#",
  "Faculty-verified risk level": "Low|Moderate|High",
  "Prevention interventions":
    "*Call light|Bed low|Assist ambulation|Alarm per policy|Education",
};

const pad = (n) => String(n).padStart(2, "0"),
  time = (n) => pad(n) + ":00";
const local = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
function plus(date, n) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return local(d);
}
const night = (h) => h >= 19 || h < 7,
  idOf = (g, k, h) => JSON.stringify([g, k, h]),
  fmt = (v) => (Array.isArray(v) ? v.join(", ") : String(v ?? ""));
const units = { BP: "mmHg", HR: "bpm", RR: "/min", SpO2: "%", Pain: "/10" };
const labels = {
  BP: "Blood pressure",
  HR: "Heart rate",
  RR: "Respiratory rate",
  SpO2: "SpO₂",
  Temp: "Temperature",
  Pain: "Pain score",
};
const paths = {
  sheet: "M3 4h18v16H3zM3 9h18M3 14h18M10 4v16M16 4v16",
  LDA: "M9 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 14l5-3h6l5 3M9 12v4l-2 6m8-10v4l2 6",
  Messages: "M3 4h18v13H9l-6 4zM7 9h10m-10 4h6",
  Scanner: "M3 8V4h4M17 4h4v4M3 16v4h4M17 20h4v-4M7 8v8m3-8v8m4-8v8m3-8v8",
  Templates: "M8 6h12v15H8zM4 16V2h12",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l6 6",
  check: "M4 12l5 5 11-11",
  pulse: "M2 12h5l3-8 4 16 3-8h5",
};
function Icon({ name }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Trend({ values }) {
  const pts = values
    .map((v, i) => [i * 5, Number.parseFloat(v)])
    .filter(([, v]) => Number.isFinite(v));
  if (pts.length < 2) return null;
  const low = Math.min(...pts.map((p) => p[1])),
    span = Math.max(...pts.map((p) => p[1])) - low;
  const points = pts.map(([x, y]) => [
    x,
    span ? 16 - (13 * (y - low)) / span : 10,
  ]);
  return (
    <svg width="56" height="20" viewBox="-2 0 59 20" aria-hidden="true">
      <polyline
        points={points.join(" ")}
        stroke="#68c4f5"
        strokeWidth="1.6"
        fill="none"
      />
      {points.map(([x, y]) => (
        <circle cx={x} cy={y} key={x} r="1.6" fill="#82daff" />
      ))}
    </svg>
  );
}
export function Flows({ p, role, update, go, targetHour = 7, onScan, saving }) {
 const groups={...baseGroups};
 if(p.sessionRef)for(const o of presets[p.id-1].orders){
 if(o.fields&&o.key!=='baseline'&&p.orders.some(row=>row.id===p.sessionRef+o.key))groups[o.name]=Object.fromEntries(Object.keys(o.fields).map(k=>[k,'#']))
 }
  const [day, D] = useState(() =>
      plus(
        local(new Date()),
        targetHour < 7 && new Date().getHours() < 7 ? -1 : 0,
      ),
    ),
    [pm, J] = useState(night(targetHour)),
    [hour, H] = useState(targetHour);
  const [query, Q] = useState(""),
    [group, G] = useState("All systems"),
    [closed, K] = useState({}),
    [draft, V] = useState({}),
    [panel, P] = useState(""),
    [focus, S] = useState(null),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const [macros, MM] = useState({}),
    [name, N] = useState(""),
    [macro, MC] = useState("");
  const box = useRef(null),
    dialog = useRef(null),
    field = useRef(null);
  const storage = "nurseonyx-macros-" + role;
  useEffect(() => {
    try {
      MM(JSON.parse(localStorage.getItem(storage) || "{}"));
    } catch {}
  }, [storage]);
  const hours = Array.from({ length: 12 }, (_, i) => (i + (pm ? 19 : 7)) % 24);
  const stamp = (h) => (pm && h < 7 ? plus(day, 1) : day) + "T" + time(h);
  const records = p.flows || [],
    index = new Map();
  for (const r of records)
    for (const [k, v] of Object.entries(r.data || {})) {
      const id = JSON.stringify([r.group, k, r.time?.slice(0, 16)]);
      if (!index.has(id)) index.set(id, { v, note: r.comments?.[k] || "" });
    }
  const saved = (g, k, h) => index.get(JSON.stringify([g, k, stamp(h)]));
  const get = (g, k, h) =>
    draft[idOf(g, k, h)] || saved(g, k, h) || { v: "", note: "" };
  const entries = Object.entries(draft);
  useEffect(() => {
    if (!entries.length) return;
    const guard = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const leave = (e) => {
      if (
        e.target.closest?.(
          ".rail button,.charttabs button,.clinical-header button,.patientbanner select,.clinical-header input",
        ) &&
        !confirm("Leave and discard unsigned entries?")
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
  }, [entries.length]);
  const cats = Object.keys(groups),
    hits = cats
      .filter((g) => group === "All systems" || group === g)
      .map((g) => [
        g,
        Object.keys(groups[g]).filter((k) =>
          (g + " " + k + " " + (labels[k] || ""))
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
        ),
      ])
      .filter(([, ks]) => ks.length);
  const rows = hits.flatMap(([g, ks]) =>
    closed[g] ? [] : ks.map((k) => [g, k]),
  );
  const [g, k, h] = focus || [],
    cur = focus && get(g, k, h),
    spec = focus && groups[g][k],
    guide = focus && guideFor(g, k),
    sel = focus && idOf(g, k, h),
    row = rows.findIndex(([a, b]) => a === g && b === k);
  function edit(g, k, h) {
    H(h);
    S([g, k, h]);
    P("Finding");
    M("");
  }
  function set(change) {
    V((old) => ({ ...old, [sel]: { ...cur, ...change } }));
    M("");
  }
  function undo(id) {
    V((old) => {
      const x = { ...old };
      delete x[id];
      return x;
    });
    M("");
  }
  function close() {
    if (!busy) {
      P("");
      M("");
    }
  }
  useEffect(() => {
    if (panel) {
      if (!dialog.current.open) dialog.current.showModal();
      if (panel === "Finding") {
        dialog.current.scrollTop = 0;
        field.current?.focus();
        if (spec === "#") field.current?.select();
      }
    } else dialog.current.close();
  }, [panel, focus]);
  useEffect(() => {
    const el = box.current,
      head = el.querySelector('[data-hour="' + hour + '"]');
    if (head)
      el.scrollLeft =
        head.offsetLeft -
        (el.clientWidth +
          el.querySelector("th").offsetWidth -
          head.offsetWidth) /
          2;
  }, [hour, pm]);
  function change(d, n) {
    if (!d || !Number.isFinite(Date.parse(d))) return;
    if (entries.length && !confirm("Discard unsigned entries for this shift?"))
      return;
    D(d);
    J(n);
    V({});
    H(n ? 19 : 7);
    S(null);
    M("");
    box.current.scrollTop = 0;
  }
  const reusable = (g) =>
    !["Hourly rounding", "Intake and output", "Glucose monitoring"].includes(
      g,
    ) && !g.startsWith("Johns Hopkins");
  function store() {
    const x = {};
    for (const a of cats.filter(reusable))
      for (const b of Object.keys(groups[a])) {
        const { v } = get(a, b, hour);
        if (fmt(v).trim()) x[JSON.stringify([a, b])] = v;
      }
    if (!Object.keys(x).length) return M("No eligible findings at this hour.");
    if (
      Object.hasOwn(macros, name.trim()) &&
      !confirm("Replace this template?")
    )
      return;
    const next = { ...macros, [name.trim()]: x };
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      MM(next);
      MC(name.trim());
      N("");
      M("Template saved.");
    } catch {
      M("Template could not be saved.");
    }
  }
  function copy(prev) {
    const x = {};
    if (prev) {
      for (const r of records
        .filter((r) => r.time?.slice(0, 16) < stamp(hour))
        .sort((a, b) => b.time.localeCompare(a.time)))
        for (const [a, v] of Object.entries(r.data))
          x[JSON.stringify([r.group, a])] ??= v;
    }
    const next = {};
    for (const [id, v] of Object.entries(prev ? x : macros[macro] || {})) {
      const [a, b] = JSON.parse(id);
      if (
        groups[a]?.[b] &&
        reusable(a) &&
        fmt(v).trim() &&
        !fmt(get(a, b, hour).v)
      )
        next[idOf(a, b, hour)] = { v, note: "", copied: true };
    }
    if (!Object.keys(next).length)
      return M("No eligible empty rows for this hour.");
    V({ ...draft, ...next });
    M("");
    P("Review");
  }
  async function sign() {
    if (busy || saving || !entries.length) return;
    const batch = {};
    for (const [id, { v, note }] of entries) {
      if (!fmt(v).trim())
        return M("Enter a value or discard each blank draft before signing.");
      const [a, b, t] = JSON.parse(id),
        r = (batch[JSON.stringify([a, t])] ??= {
          group: a,
          hour: t,
          time: stamp(t),
          signedAt: new Date().toISOString(),
          data: {},
          comments: {},
        });
      r.data[b] = v;
      if (note.trim()) r.comments[b] = note.trim();
    }
    const rs = Object.values(batch).sort((a, b) =>
      b.time.localeCompare(a.time),
    );
    B(true);
    M("");
    try {
      const ok = await update((x) => {
        const flows = [...rs, ...(x.flows || [])],
          vitals = { ...x.vitals };
        for (const a of Object.keys(vitals)) {
          const newest = flows
            .filter(
              (r) => r.group === "Vital signs" && Object.hasOwn(r.data, a),
            )
            .sort((a, b) => b.time.localeCompare(a.time))[0];
          if (rs.includes(newest)) vitals[a] = newest.data[a];
        }
        const tasks = x.tasks.map((t) =>
          t.name === "Vital signs" &&
          rs.some((r) => r.group === "Vital signs" && r.hour === t.hour) &&
          ["BP", "HR", "RR", "SpO2", "Temp"].every((a) =>
            fmt(get("Vital signs", a, t.hour).v).trim(),
          )
            ? { ...t, done: true }
            : t,
        );
        return { ...x, flows, vitals, tasks };
      }, "Signed flowsheet entries");
      if (!ok) throw Error();
      V({});
      P("");
      M("Signed " + entries.length + " findings.");
    } catch {
      M("Save failed. Your draft is still here. Retry when connected.");
    } finally {
      B(false);
    }
  }
  const title =
    panel === "Finding"
      ? labels[k] || k
      : panel === "Review"
        ? "Review and sign"
        : panel;
  const step = () =>
    row >= 0 && row + 1 < rows.length ? edit(...rows[row + 1], h) : close();

  return (
    <div className="nxFS">
      <div className="fsTop">
        <strong>
          <Icon name="sheet" />
          Flowsheets
        </strong>
        <input
          type="date"
          aria-label="Shift start date"
          value={day}
          onChange={(e) => change(e.target.value, pm)}
        />
        <select
          aria-label="Shift"
          value={pm ? "Night" : "Day"}
          onChange={(e) => change(day, e.target.value === "Night")}
        >
          <option value="Day">Day · 07–19</option>
          <option value="Night">Night · 19–07</option>
        </select>
        <div className="fsTools">
          {["LDA", "Messages", "Scanner", "Templates"].map((t) => (
            <button
              key={t}
              onClick={() => {
                P(t);
                M("");
              }}
            >
              <Icon name={t} />
              {t}
              {t === "LDA" && (
                <b>{(p.lda || []).filter((x) => !x.removed).length}</b>
              )}
            </button>
          ))}
        </div>
        <button
          className="fsGold"
          disabled={!entries.length}
          onClick={() => {
            P("Review");
            M("");
          }}
        >
          <Icon name="check" />
          Review & sign ({entries.length})
        </button>
      </div>
      <div className="fsBar">
        <div className="fsSearch">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Find a row"
            placeholder="Find a row"
            value={query}
            onChange={(e) => {
              Q(e.target.value);
              K({});
              box.current.scrollTop = 0;
            }}
          />
        </div>
        <select
          aria-label="Assessment category"
          value={group}
          onChange={(e) => {
            G(e.target.value);
            K({});
            Q("");
            box.current.scrollTop = 0;
          }}
        >
          {["All systems", ...cats].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button
          onClick={() =>
            K(rows.length ? Object.fromEntries(cats.map((a) => [a, true])) : {})
          }
        >
          {rows.length ? "Collapse all" : "Expand all"}
        </button>
        <div className="fsLegend">
          <span>Signed</span>
          <span>Draft</span>
          <b>Selected · {time(hour)}</b>
        </div>
      </div>
      {!panel && msg && (
        <div role="status" className="fsMsg">
          {msg}
        </div>
      )}
      <div className="fsScroll" ref={box}>
        <table>
          <thead>
            <tr>
              <th>Assessment / observation</th>
              {hours.map((t) => (
                <th data-hour={t} key={t} data-chosen={t === hour}>
                  <button onClick={() => H(t)}>
                    {time(t)}
                    {t === 0 && <small>+1 day</small>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          {hits.map(([a, ks]) => (
            <tbody key={a}>
              <tr className="fsGroup">
                <th colSpan="13">
                  <button
                    aria-expanded={!closed[a]}
                    onClick={() => K({ ...closed, [a]: !closed[a] })}
                  >
                    {closed[a] ? "▸" : "▾"}　{a}
                    <span>{ks.length}</span>
                  </button>
                </th>
              </tr>
              {!closed[a] &&
                ks.map((b) => (
                  <tr key={b}>
                    <th scope="row">
                      <div>
                        {labels[b] || b} <small>{units[b]}</small>
                        {a === "Vital signs" &&
                          ["HR", "RR", "Temp", "SpO2", "Pain"].includes(b) && (
                            <Trend
                              values={hours.map((t) => saved(a, b, t)?.v)}
                            />
                          )}
                      </div>
                    </th>
                    {hours.map((t) => {
                      const id = idOf(a, b, t),
                        item = get(a, b, t),
                        str = fmt(item.v);
                      return (
                        <td key={t} data-chosen={t === hour}>
                          <button
                            className={
                              draft[id] ? "isDraft" : str ? "isSigned" : ""
                            }
                            title={[str, item.note].filter(Boolean).join(" · ")}
                            aria-label={
                              a +
                              " " +
                              b +
                              " " +
                              time(t) +
                              " " +
                              (str || "empty")
                            }
                            onClick={() => edit(a, b, t)}
                          >
                            {str || "·"}
                            {item.note && <sup>◆</sup>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
        {!hits.length && (
          <p>
            No matching rows.{" "}
            <button
              onClick={() => {
                Q("");
                G("All systems");
              }}
            >
              Clear filters
            </button>
          </p>
        )}
      </div>
      <div className="fsFoot">
        Select a cell to chart. Press Enter in a text field for the next row.{" "}
        {pm && "Hours after midnight belong to " + plus(day, 1) + ". "}Fall risk
        scores require faculty verification.
      </div>
      <dialog
        ref={dialog}
        aria-label={title || "Tools"}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="fsDialogBar">
          <div>
            <small>
              {p.room} · {p.name}
            </small>
            <strong>{title}</strong>
          </div>
          <button disabled={busy} aria-label="Close" onClick={close}>
            ×
          </button>
        </div>
        <div className="fsInner">
          {panel === "Finding" && focus && (
            <>
              <div className="fsWhen">
                {g} · {stamp(h).replace("T", " ")}{" "}
                {units[k] && " · " + units[k]}
              </div>
              {guide && (
                <ScoreGuide
                  guide={guide}
                  spec={spec}
                  value={cur.v}
                  choose={(v) => set({ v })}
                />
              )}
              {guide?.options ? null : spec === "#" ? (
                <input
                  aria-label="Finding"
                  ref={field}
                  value={cur.v}
                  placeholder="Enter finding"
                  onChange={(e) => set({ v: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      step();
                    }
                  }}
                />
              ) : (
                <div className="fsChoices">
                  {spec
                    .replace(/^\*/, "")
                    .split("|")
                    .map((v) => {
                      const many = spec.startsWith("*"),
                        values = Array.isArray(cur.v) ? cur.v : [],
                        on = many ? values.includes(v) : cur.v === v;
                      return (
                        <button
                          key={v}
                          aria-pressed={on}
                          onClick={() =>
                            set({
                              v: many
                                ? on
                                  ? values.filter((x) => x !== v)
                                  : [...values, v]
                                : v,
                            })
                          }
                        >
                          {v}
                        </button>
                      );
                    })}
                </div>
              )}
              <label>
                Comment
                <textarea
                  rows={2}
                  value={cur.note}
                  onChange={(e) => set({ note: e.target.value })}
                />
              </label>
              <div className="fsActions">
                <button disabled={!draft[sel]} onClick={() => undo(sel)}>
                  Undo draft
                </button>
                <button onClick={close}>Done</button>
                <button className="fsGold" onClick={step}>
                  {row < 0 || row === rows.length - 1 ? "Finish" : "Next row ↓"}
                </button>
              </div>
              <h4>Signed history</h4>
              {records
                .filter((r) => r.group === g && Object.hasOwn(r.data, k))
                .sort((a, b) => b.time.localeCompare(a.time))
                .slice(0, 8)
                .map((r, i) => (
                  <div className="fsReading" key={i}>
                    {r.time.replace("T", " ")} <b>{fmt(r.data[k])}</b>{" "}
                    {r.comments?.[k]}
                  </div>
                ))}
              {!records.some(
                (r) => r.group === g && Object.hasOwn(r.data, k),
              ) && "No signed readings yet."}
            </>
          )}
          {panel === "Templates" && (
            <>
              <p>
                Save findings from {time(hour)} or fill blank rows at that hour.
                Reassess copied findings before signing.
              </p>
              <label>
                Template name
                <input value={name} onChange={(e) => N(e.target.value)} />
              </label>
              <button disabled={!name.trim()} onClick={store}>
                Save hour as template
              </button>
              <label>
                Saved templates
                <select value={macro} onChange={(e) => MC(e.target.value)}>
                  <option value="">Choose a template</option>
                  {Object.keys(macros).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <div className="fsActions">
                <button disabled={!macro} onClick={() => copy(false)}>
                  Apply template
                </button>
                <button onClick={() => copy(true)}>
                  Copy previous findings
                </button>
              </div>
            </>
          )}
          {panel === "Review" && (
            <>
              <p>
                Verify each finding before signing. Copied values require
                reassessment.
              </p>
              {entries.map(([id, item]) => {
                const [a, b, t] = JSON.parse(id);
                return (
                  <div className="fsReview" key={id}>
                    <button disabled={busy} onClick={() => edit(a, b, t)}>
                      <small>
                        {a} · {stamp(t).replace("T", " ")}{" "}
                        {item.copied ? " · Copied" : ""}
                      </small>
                      {b} · {fmt(item.v) || "Blank"}
                      <small>{item.note}</small>
                    </button>
                    <button disabled={busy} onClick={() => undo(id)}>
                      Discard
                    </button>
                  </div>
                );
              })}
              <button
                className="fsGold"
                disabled={busy || saving || !entries.length}
                onClick={sign}
              >
                {busy ? "Saving…" : "Sign entries (" + entries.length + ")"}
              </button>
            </>
          )}
          <div hidden={panel !== "LDA"}>
            <AvatarMini
              p={p}
              go={(t) => {
                if (
                  !entries.length ||
                  confirm("Leave flowsheets and discard unsigned entries?")
                )
                  go(t);
              }}
            />
          </div>
          <div hidden={panel !== "Messages"}>
            <Messages p={p} update={update} role={role} />
          </div>
          <div className="mx" hidden={panel !== "Scanner"}>
            <Scan compact p={p} update={update} onScan={onScan} />
          </div>
          {panel && msg && (
            <div className="fsMsg" role="status">
              {msg}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
