// Fictional training data, never used to prescribe or update a live chart.
const cases = [
  [
    "James Miller",
    "401-A",
    "Fluid balance",
    "Heart failure",
    "Penicillin",
    "Dyspnea on exertion and leg swelling. Review fluid balance and the response to the prescribed diuretic.",
    ["148/86", "104", "20", "95"],
    ["Furosemide", "40 mg", "IV"],
    ["Potassium", "4.0 mmol/L"],
    ["126/76", "90", "118/72", "98", "120/74", "96", "None"],
    ["Fluid balance", "Urine output (mL)", "420", "Intake (mL)", "240"],
    ["Acetaminophen", "650 mg", "PO"],
    "Reports a mild headache.",
  ],
  [
    "Mary Carter",
    "402-B",
    "Breathing & infection",
    "Pneumonia",
    "None known",
    "Productive cough, fatigue and right basilar crackles. Track breathing and report the new lab result.",
    ["126/72", "94", "22", "94"],
    ["Ceftriaxone", "1 g", "IV"],
    ["Complete blood count", "WBC 14.2 × 10⁹/L"],
    ["124/72", "94", "118/70", "98", "120/72", "98", "None"],
    ["Respiratory reassessment", "SpO₂ (%)", "95", "Respirations (/min)", "20"],
    ["Acetaminophen", "650 mg", "PO"],
    "Reports generalized aches.",
  ],
  [
    "Robert Hayes",
    "403-A",
    "Postoperative dizziness",
    "Postoperative care",
    "None known",
    "After abdominal surgery, Robert reports incisional pain. He needs assistance with transfers. A simulated staff member is available for positioning.",
    ["128/76", "86", "18", "97"],
    ["Acetaminophen", "650 mg", "PO"],
    ["Hemoglobin & hematocrit", "Hgb 10.2 g/dL · Hct 31%"],
    ["128/76", "86", "112/68", "100", "114/70", "98", "Lightheaded"],
    ["Incision check", "Site", "Abdomen", "Drainage", "Scant serous"],
    ["Ondansetron", "4 mg", "IV"],
    "Reports nausea.",
  ],
  [
    "Linda Parks",
    "403-B",
    "Respiratory reassessment",
    "COPD exacerbation",
    "None known",
    "Exertional wheezing and limited walking tolerance. Monitor breathing and communicate reassessment findings.",
    ["132/78", "96", "22", "93"],
    ["Albuterol", "2.5 mg", "Nebulized"],
    ["Basic metabolic panel", "Potassium 4.1 mmol/L"],
    ["132/78", "96", "126/74", "102", "128/74", "100", "None"],
    ["Respiratory reassessment", "SpO₂ (%)", "94", "Respirations (/min)", "20"],
    ["Prednisone", "40 mg", "PO"],
    "New simulated respiratory treatment order.",
  ],
  [
    "David Smith",
    "404-A",
    "Urinary infection",
    "UTI evaluation",
    "Sulfa",
    "Dysuria, malaise and weakness. Track urine output and communicate the updated findings.",
    ["122/74", "98", "20", "96"],
    ["Ceftriaxone", "1 g", "IV"],
    ["Serum creatinine", "1.3 mg/dL"],
    ["122/74", "98", "116/68", "104", "118/70", "102", "None"],
    [
      "Urinary reassessment",
      "Urine output (mL)",
      "180",
      "Appearance",
      "Cloudy",
    ],
    ["Acetaminophen", "650 mg", "PO"],
    "Reports discomfort.",
  ],
];
export const duration = 1800000,
  minute = 60000;
export const presets = cases.map(
  (
    [
      name,
      room,
      title,
      dx,
      allergy,
      brief,
      vitals,
      med1,
      lab,
      ortho,
      focus,
      med2,
      update,
    ],
    i,
  ) => {
    const id = i + 1,
      mrn = "SIM-" + (10024 + id);
    const order = (key, at, window, points, name, tab, info, fields) => ({
      key,
      at,
      due: at + window,
      points,
      name,
      tab,
      info,
      fields,
    });
    function med(key, at, m, n, reason) {
      return {
        ...order(
          key,
          at,
          8,
          14,
          m[0],
          "MAR",
          reason +
            " Verify the patient, dose, route and order before documenting.",
        ),
        dose: m[1],
        route: m[2],
        barcode: "SIM-MED-" + String(id * 100 + n),
      };
    }
    return {
      id,
      name,
      room,
      title,
      dx,
      brief,
      allergy,
      mrn,
      lab,
      orders: [
        order(
          "baseline",
          0,
          6,
          10,
          "Baseline vital signs",
          "Flowsheets",
          "Chart the readings from the simulated bedside monitor.",
          Object.fromEntries(
            ["BP (mmHg)", "Heart rate", "Respirations", "SpO₂ (%)"].map(
              (k, j) => [k, vitals[j]],
            ),
          ),
        ),
        med("first", 0, med1, 1, "Initial medication order."),
        order(
          "lab",
          4,
          5,
          14,
          lab[0],
          "Lab draw",
          "STAT venous blood draw. Verify the wristband, collect and label the specimen, then send it to the lab.",
        ),
        order(
          "ortho",
          9,
          10,
          16,
          "Orthostatic vital signs",
          "Flowsheets",
          "Use the simulated observations. Record BP and pulse after five minutes supine, then at one and three minutes standing. Document reported symptoms.",
          Object.fromEntries(
            [
              "Supine BP",
              "Supine pulse",
              "Standing 1 min BP",
              "Standing 1 min pulse",
              "Standing 3 min BP",
              "Standing 3 min pulse",
              "Symptoms",
            ].map((k, j) => [k, ortho[j]]),
          ),
        ),
        order(
          "focus",
          15,
          7,
          10,
          focus[0],
          "Flowsheets",
          "Chart the new bedside findings.",
          { [focus[1]]: focus[2], [focus[3]]: focus[4] },
        ),
        med("second", 19, med2, 2, update),
        order(
          "sbar",
          24,
          6,
          8,
          "Update the provider",
          "SBAR",
          "Include the position changes, symptoms, latest lab or pending status, interventions and your request. Faculty reviews clinical reasoning.",
        ),
      ],
    };
  },
);
export const clock = (ms) =>
  new Date(ms).toLocaleTimeString("en-US", {
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
export const getCase = (r) => presets.find((x) => x.id === r.pid);
export const action = (r, o, kind) =>
  r.events.find((e) => e.key === o.key && e.kind === kind);
export const released = (r, now) =>
  getCase(r).orders.filter((o) => r.start + o.at * minute <= now);
export function result(r, now) {
  const t = r.events.find((e) => e.kind === "sent");
  return !t
    ? null
    : {
        at: t.at + 2 * minute,
        ready: t.at + 2 * minute <= Math.min(now, r.start + duration),
      };
}
export function score(r) {
  const rows = getCase(r).orders.map((o) => {
    const ack = action(r, o, "ack"),
      done = action(r, o, "done") || action(r, o, "sent"),
      held = action(r, o, "hold");
    const onTime = done && done.at <= r.start + o.due * minute;
    const timelyAck = ack && ack.at <= r.start + (o.at + 2) * minute;
    const accurate =
      !o.fields ||
      Object.entries(o.fields).every(
        ([k, v]) =>
          String(done?.data?.[k] || "")
            .trim()
            .toLowerCase() === v.toLowerCase(),
      );
    const work =
      !done || !accurate ? 0 : onTime ? o.points : Math.floor(o.points / 2);
    return {
      ...o,
      ack,
      done,
      held,
      accurate,
      work,
      ackPoints: timelyAck ? 2 : 0,
      earned: work + (timelyAck ? 2 : 0),
      status: held
        ? "Held · faculty review"
        : !done
          ? "Incomplete"
          : !accurate
            ? "Check values"
            : !onTime
              ? "Late"
              : o.key === "sbar"
                ? "Submitted · review"
                : "Complete",
    };
  });
  const penalties = r.events
    .filter((e) => ["wrongPatient", "wrongMed"].includes(e.kind))
    .reduce((v, e) => v + (e.kind === "wrongPatient" ? 10 : 5), 0);
  const total = rows.reduce((v, x) => v + x.earned, 0);
  return { rows, total, penalties, grade: Math.max(0, total - penalties) };
}
