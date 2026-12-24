import { hydrateHistory } from "./history";
import { enrichHistory } from "./detailhistory";

// Read-only clinical teaching cases. Never append a fictional interpretation to a custom report.
const rounds = [
  [
    "James Miller",
    "CHF exacerbation",
    "He still needs to pause when walking because of breathlessness. At the bedside he asks why his legs swell when the problem is his heart.",
    "The chest film shows interstitial edema and small effusions. The echo estimates an ejection fraction of 35–40% with global hypokinesis. Together with orthopnea and dependent edema, these findings support congestion from impaired systolic function.",
    "I explained that his heart is pumping less effectively and fluid has accumulated in his lungs and legs. We discussed why I want to see how he breathes with activity before he goes home.",
    "Review urine output, daily weight and oxygen requirement against the previous shift. Recheck the renal and electrolyte trend with particular attention to the admission potassium of 3.4. Reconcile the medication plan with cardiology.",
    "Continue inpatient monitoring. Home remains a possibility once exertional symptoms improve and a safe oral regimen is established. PT documented 40 feet with a walker and contact guard. Confirm home support, equipment and cardiology follow-up before discharge.",
  ],
  [
    "Mary Carter",
    "Pneumonia",
    "She reports persistent cough and fatigue. She can walk briefly with supervision but has to stop to rest. Her main concern today is whether she can manage at home.",
    "The right lower lobe consolidation on CT corresponds to the opacity on the portable film. In the setting of fever, productive cough and right basilar crackles, pneumonia is the leading explanation. The CT describes no large effusion.",
    "I reviewed the CT with Ms. Carter. I explained that the lower part of her right lung has an area of infection that fits her cough and fever. She asked whether the scan means she can leave today. We discussed checking her breathing while walking and making sure she can take fluids and medication by mouth.",
    "Review the temperature trend, oxygen needs at rest and with activity, and available culture results. Reassess the antimicrobial plan when results return. Nursing will document activity tolerance and oral intake for the next review.",
    "Continue inpatient care today. Anticipate home if oxygen needs are stable and she can walk safely with available support. PT documented 60 feet with supervision. Confirm who can assist at home, reconcile medications and arrange primary care follow-up before discharge.",
  ],
  [
    "Robert Hayes",
    "Postoperative care",
    "Incisional discomfort increases with transfers. The dressing remains intact. Oral intake and return of bowel function are still under review.",
    "The CT shows expected postoperative changes without an organized fluid collection. The abdominal film shows a nonobstructive bowel gas pattern. I will follow the abdominal examination and recovery of bowel function alongside these images.",
    "I explained that the scan shows changes we expect after surgery and no fluid pocket described for drainage. He asked about going home. We discussed the importance of eating, moving and caring for the incision safely.",
    "Review pain with activity, diet tolerance, bowel function and the wound examination with surgery. Confirm activity restrictions and dressing instructions before teaching.",
    "Remain on the surgical unit pending surgical review and improved oral intake. PT documented minimal help for transfers and 30 feet with a walker. Confirm assistance at home, wound care teach-back and the surgical follow-up appointment.",
  ],
  [
    "Linda Parks",
    "COPD exacerbation",
    "She continues to wheeze with activity. Short walks require supervision and rest breaks. She asks whether the scan showed an infection.",
    "The chest CT describes emphysema without a focal airspace opacity. This fits the hyperinflation on the radiograph. Wheezing and increased exertional dyspnea remain consistent with the current COPD exacerbation.",
    "I explained that the scan shows chronic damage to the air spaces and does not describe a focal area of pneumonia. We discussed how her breathing during activity will help us plan a safe transition home.",
    "Compare respiratory effort and oxygen needs with baseline. Review response to ordered respiratory therapy and ask the patient to demonstrate inhaler technique.",
    "Continue inpatient reassessment. Before a return home, review activity tolerance, inhaler access and any oxygen equipment needs. PT documented 35 feet with pacing and supervision. Coordinate support and pulmonary follow-up.",
  ],
  [
    "David Smith",
    "UTI / sepsis evaluation",
    "Urinary discomfort and weakness persist. Transfers still require contact guard. He asks if a blocked kidney is causing his symptoms.",
    "The CT describes mild stranding around the bladder, which could reflect cystitis. No obstructing calculus is reported and ultrasound shows no hydronephrosis. Urine testing and the clinical course will help clarify the source.",
    "I explained that the scan shows possible irritation around the bladder. We discussed why the urine studies matter and why we are still monitoring his overall condition.",
    "Review urinalysis, cultures, renal function, urine output and hemodynamic trend. Reassess the antimicrobial plan when microbiology is available and verify the documented sulfa allergy.",
    "Continue inpatient monitoring while systemic infection is being evaluated. Reassess home versus additional rehabilitation support once stable. Confirm transfer safety, medication access and who will follow pending culture results.",
  ],
];
export function caseView(p) {
  const row = rounds[p.id - 1];
  if (!row || row[0] !== p.name || row[1] !== p.dx) return p;
  const base = enrichHistory(
    hydrateHistory({
      ...p,
      providerNotes: [],
      results: [],
      historyV17: false,
      historyV18: false,
    }),
  );
  const chart =
    p.historyV17 || p.results?.length || p.providerNotes?.length
      ? p
      : { ...p, providerNotes: base.providerNotes, results: base.results };
  if (
    !base.results.every((a) =>
      chart.results?.some(
        (b) =>
          a.id === b.id &&
          b.status === "Final" &&
          a.time === b.time &&
          a.exam === b.exam &&
          a.findings === b.findings &&
          a.impression === b.impression,
      ),
    ) ||
    !chart.providerNotes?.some((n) => n.id === "v17-" + p.id + "-daily")
  )
    return chart;
  const reports = [...base.results].sort(
    (a, b) => Number(b.kind === "CT") - Number(a.kind === "CT"),
  );
  const note = {
    id: "rounds-" + p.id,
    time: "2026-12-17T09:10",
    kind: "Hospitalist progress note",
    author: "Jonathan Reed, MD",
    specialty: "Hospitalist",
    sample: true,
    reports,
    body: [
      "Interval history: " + row[2],
      "Imaging review: " + row[3],
      "Discussion with patient: " + row[4],
      "Assessment and plan: " + row[5],
      "Disposition plan: " + row[6],
    ].join("\n"),
  };
  return { ...chart, providerNotes: [note, ...chart.providerNotes] };
}
