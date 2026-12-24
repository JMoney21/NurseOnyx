const patients = [
  ["James Miller", "CHF exacerbation"],
  ["Mary Carter", "Pneumonia"],
  ["Robert Hayes", "Postoperative care"],
  ["Linda Parks", "COPD exacerbation"],
  ["David Smith", "UTI / sepsis evaluation"],
];
export const times = {
  "Every 4 hours": [7, 11, 15, 19, 23, 3],
  "Every 6 hours": [6, 12, 18, 0],
  "Every 8 hours": [7, 15, 23],
  "Every 12 hours": [7, 19],
  "Before meals & bedtime": [7, 11, 17, 21],
  "Every shift": [7, 19],
  Daily: [9],
};
export const at = (h) => String(h).padStart(2, "0") + ":00";
function item(key, type, name, frequency, instructions, extras = {}) {
  const hours = times[frequency] || [];
  return {
    key,
    type,
    name,
    frequency,
    hours,
    time: hours.length ? at(hours[0]) : "",
    instructions,
    ...extras,
  };
}
export const library = [
  item(
    "incision",
    "Wound care",
    "Inspect surgical incision",
    "Every shift",
    "Inspect the abdominal dressing, surrounding skin and visible incision. Chart drainage amount and color, pain and any separation. Report new bleeding, spreading redness or separation to the simulated surgical team.",
    {
      site: "Abdominal incision",
      dressing: "Inspect in place",
      document: "Skin and wounds · LDA",
    },
  ),
  item(
    "dressing",
    "Wound care",
    "Change surgical dressing",
    "Daily",
    "Use aseptic non-touch technique. Apply a sterile dry dressing over the simulated closed incision. Replace sooner if wet, loose or soiled. Record appearance, drainage, dressing and tolerance. Report new bleeding or wound separation.",
    {
      site: "Abdominal incision",
      dressing: "Sterile dry dressing",
      document: "Skin and wounds · LDA",
    },
  ),
  item(
    "wound",
    "Wound care",
    "Wound dressing change",
    "Every shift",
    "Document wound measurements, drainage, surrounding skin, products used and patient tolerance. Report deterioration.",
    { site: "", dressing: "", document: "Skin and wounds · LDA" },
  ),
  item(
    "consult",
    "Consult",
    "Wound care consultation",
    "Once",
    "Specify the wound location, reason for consultation and current dressing.",
    { hours: [9], time: "09:00" },
  ),
  item(
    "skin",
    "Wound care",
    "Skin integrity check",
    "Every shift",
    "Inspect pressure areas and skin beneath devices. Document skin changes and notify the simulation provider of new breakdown.",
    {
      site: "Pressure areas and device sites",
      dressing: "Inspection only",
      document: "Skin and wounds",
    },
  ),
  item(
    "glucose",
    "Monitoring",
    "Bedside blood glucose",
    "Before meals & bedtime",
    "Record the glucose value and relationship to meals. Review the MAR for a separate insulin order. This check does not authorize insulin.",
    {
      document: "Glucose monitoring",
      aliases: ["ACHS", "AC HS", "fingerstick", "insulin checks", "POC"],
    },
  ),
  item(
    "vitals",
    "Monitoring",
    "Vital signs",
    "Every 4 hours",
    "Record BP, heart rate, respiratory rate, temperature and SpO₂ in Flowsheets. Report changes per simulation parameters.",
    { document: "Vital signs", aliases: ["q4", "vitals"] },
  ),
  item(
    "regular",
    "Diet",
    "Regular diet",
    "With meals",
    "Document meal intake and tolerance. Verify the current diet before providing a tray.",
  ),
  item(
    "cardiac",
    "Diet",
    "Cardiac diet",
    "With meals",
    "Provide the cardiac menu. Document intake and tolerance. Check for a separate fluid restriction.",
  ),
  item(
    "oxygen",
    "Respiratory",
    "Oxygen therapy",
    "Continuous",
    "Document device, flow, oxygen saturation and response. Notify the simulation provider if outside ordered parameters.",
    { device: "Nasal cannula", flow: "", goal: "", aliases: ["O2", "oxygen"] },
  ),
  item(
    "pulse",
    "Respiratory",
    "Pulse oximetry",
    "Continuous",
    "Review saturation with vital signs and with changes in breathing. Document oxygen device and flow.",
  ),
  item(
    "pain",
    "Nursing",
    "Pain review",
    "Every shift",
    "Record pain location, severity, interventions and response. Reassess after interventions per simulation protocol.",
  ),
  item(
    "falls",
    "Safety",
    "Fall precautions",
    "Continuous",
    "Keep call light in reach, review mobility support and assist with transfers per the case plan.",
  ),
  item(
    "io",
    "Nursing",
    "Strict intake and output",
    "Every 4 hours",
    "Measure intake and output by source. Review shift balance and document in I&O.",
  ),
  item(
    "weight",
    "Monitoring",
    "Daily weight",
    "Daily",
    "Weigh before breakfast using the same scale. Compare with the previous recorded weight.",
    { hours: [6], time: "06:00" },
  ),
  item(
    "tele",
    "Monitoring",
    "Telemetry",
    "Continuous",
    "Monitor rhythm and document changes. Communicate new rhythm concerns to the simulated provider.",
  ),
  item(
    "walk",
    "Activity",
    "Assisted ambulation",
    "Every shift",
    "Assist with ambulation using the documented level of support. Record distance, symptoms and tolerance.",
  ),
  item(
    "resp",
    "Respiratory",
    "Respiratory check",
    "Every 4 hours",
    "Document work of breathing, breath sounds, oxygen support and activity tolerance.",
  ),
  item(
    "iv",
    "Nursing",
    "Peripheral IV site check",
    "Every shift",
    "Check the simulated IV site and dressing. Document findings and patency in LDA.",
  ),
  item(
    "pt",
    "Consult",
    "Physical therapy evaluation",
    "Once",
    "Evaluate transfers, ambulation and equipment needs for discharge.",
    { hours: [10], time: "10:00" },
  ),
];
const defaults = [
  ["cardiac", "tele", "pulse", "io", "weight", "walk"],
  ["regular", "pulse", "resp", "walk"],
  ["incision", "dressing", "glucose", "regular", "io", "walk"],
  ["regular", "resp", "pulse", "walk"],
  ["regular", "io", "walk", "skin"],
];
const shared = ["vitals", "pain", "falls", "iv"];
const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const overlaps = (o, t) => {
  const s = norm(o.name || o.text);
  if (t.type === "Wound care" && t.site && norm(t.site) !== norm(o.site))
    return false;
  if (t.key === "glucose" && o.type === "Medication") return false;
  return (
    o.key === t.key ||
    s.startsWith(norm(t.name)) ||
    (t.type === "Diet" &&
      ((o.type === "Diet" &&
        !["Fluid restriction", "Oral nutrition supplement"].includes(o.name)) ||
        /diet|npo|clearliquid/.test(s))) ||
    (t.key === "vitals" && /vitals|vsq/.test(s)) ||
    (t.key === "glucose" && /glucose|fingerstick|accucheck/.test(s)) ||
    (t.key === "dressing" && /dressingchange/.test(s))
  );
};
export function orderView(p, live = []) {
  if (!p) return p;
  const orders = (p.orders || []).map((o, i) => ({
    ...o,
    sourceIndex: i,
    ref: o.id || "existing-" + i + "-" + o.text,
  }));
  for (const o of live || [])
    if (
      !orders.some((x) =>
        o.id ? x.id === o.id : norm(x.text) === norm(o.text),
      )
    )
      orders.push({ ...o, ref: "faculty-" + (o.id || o.text), faculty: true });
  const patient = patients[p.id - 1];
  if (patient && p.name === patient[0] && p.dx === patient[1]) {
    for (const key of [...defaults[p.id - 1], ...shared]) {
      const o = library.find((a) => a.key === key);
      if (orders.some((a) => overlaps(a, o))) continue;
      orders.push({
        ...o,
        ref: "case-" + p.id + "-" + key,
        standing: true,
        provider: "Jonathan Reed, MD (simulation)",
        signature: "Simulated provider order",
        priority: "Routine",
        text: [o.name, o.site, o.frequency].filter(Boolean).join(" · "),
      });
    }
  }
  return {
    ...p,
    orders: orders.map((o) => ({
      ...o,
      ...(o.text === "Oxygen 2 L/min nasal cannula" &&
      !o.id &&
      p.id === 1 &&
      p.dx === "CHF exacerbation"
        ? {
            type: "Respiratory",
            name: "Oxygen · Nasal cannula",
            frequency: "Continuous",
            aliases: ["O2", "O₂"],
            text: "Oxygen 2 L/min via nasal cannula. Document device, flow, SpO₂ and response. No titration order in this simulation.",
            document: "Vital signs",
          }
        : {}),
      ack: o.ack || !!p.reviewedOrders?.[o.ref],
    })),
  };
}
export function tasksFor(p, view) {
  const tasks = (p.tasks || []).filter(
    (t) => !t.caseRef || view.orders.some((o) => o.ref === t.caseRef),
  );
  for (const o of view.orders.filter((x) => x.standing)) {
    for (const hour of o.hours) {
      const name = o.name + (o.site ? " · " + o.site : "");
      if (!tasks.some((t) => t.name === name && t.hour === hour))
        tasks.push({ name, hour, done: false, caseRef: o.ref });
    }
  }
  return { ...p, tasks };
}
export function schedule(f) {
  if (f.frequency === "Before meals & bedtime")
    return times[f.frequency].map(at);
  if (["Continuous", "With meals"].includes(f.frequency)) return [];
  const n = {
    "Every 4 hours": 4,
    "Every 6 hours": 6,
    "Every 8 hours": 8,
    "Every 12 hours": 12,
    "Every shift": 12,
  }[f.frequency];
  const [h, m] = f.time.split(":");
  return n
    ? Array.from(
        { length: 24 / n },
        (_, i) => String((+h + i * n) % 24).padStart(2, "0") + ":" + m,
      )
    : [f.time];
}
