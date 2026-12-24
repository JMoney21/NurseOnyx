"use client";
import "./score-guide.css";
const braden = {
  "Sensory perception": [
    "How well can the patient feel and signal discomfort?",
    [
      "Minimal response",
      "No response to painful input, or sensation absent over most of the body.",
    ],
    [
      "Marked limitation",
      "Only reacts to pain, or sensation is reduced across half the body.",
    ],
    [
      "Partial limitation",
      "Follows verbal cues but inconsistently reports discomfort, or has reduced sensation in one or two limbs.",
    ],
    ["Intact sensation", "Feels discomfort and can communicate it."],
  ],
  Moisture: [
    "How often does moisture reach the skin?",
    ["Nearly continuous", "Skin feels damp at every turn."],
    ["Frequent", "Dampness requires changing bedding at least once per shift."],
    ["Occasional", "Dampness requires about one extra change per day."],
    ["Infrequent", "Usual linen changes suffice."],
  ],
  Activity: [
    "How much does the patient walk?",
    ["Bed only", "Remains in bed."],
    [
      "Chair level",
      "Cannot walk effectively and needs help transferring or bearing weight.",
    ],
    [
      "Short walks",
      "Walks briefly, with or without help. Spends most of the shift seated or in bed.",
    ],
    [
      "Frequent walks",
      "Walks outside the room twice daily or more and inside every two waking hours or more often.",
    ],
  ],
  Mobility: [
    "How often does the patient reposition without help?",
    ["Needs help every time", "Cannot make even a small shift independently."],
    [
      "Occasional small shifts",
      "Sometimes moves a limb or shifts weight alone. Needs help for frequent or larger changes.",
    ],
    [
      "Frequent small shifts",
      "Regularly adjusts body or limb position independently, even if the movements are small.",
    ],
    [
      "Frequent large shifts",
      "Makes substantial position changes often and independently.",
    ],
  ],
  Nutrition: [
    "What is the usual intake pattern? Check the full criteria for feeding support and protein intake.",
    [
      "Minimal intake",
      "Usually eats a third or less, with poor fluid and protein intake.",
    ],
    [
      "Intake falls short",
      "Typically eats about half. Liquid or tube feeding may fall short of needs.",
    ],
    [
      "Generally adequate",
      "Usually eats over half with adequate protein, or receives support meeting most needs.",
    ],
    [
      "Consistently strong intake",
      "Finishes most meals, gets ample protein and needs no supplements.",
    ],
  ],
  "Friction and shear": [
    "Does the skin drag during movement? This item ends at 3.",
    [
      "Repeated dragging",
      "Needs substantial help moving, slides frequently or experiences persistent rubbing.",
    ],
    [
      "Some sliding risk",
      "May need a little help or slide occasionally during repositioning.",
    ],
    [
      "Independent lift",
      "Lifts clear of the surface and maintains position without sliding.",
    ],
  ],
};
const gcs = {
  "GCS eye": [
    "What prompted eye opening?",
    "Eyes already open before a cue.",
    "Opens eyes after a voice cue.",
    "Opens eyes only in response to pressure.",
    "No eye opening despite a testable response.",
    "A local factor prevents assessment, such as swollen eyelids.",
  ],
  "GCS verbal": [
    "What is the best verbal response?",
    "Correctly identifies self, location and date.",
    "Converses coherently but is disoriented.",
    "Uses recognizable words without sustained conversation.",
    "Makes sounds without recognizable words.",
    "No sound despite being able to respond.",
    "An obstacle such as an airway tube prevents speech assessment.",
  ],
  "GCS motor": [
    "What is the best observed motor response?",
    "Carries out a two-part command.",
    "Moves the hand above the collarbone toward a head or neck stimulus.",
    "Quickly bends the elbow and withdraws without a dominant abnormal pattern.",
    "Bends the elbow with a clearly abnormal pattern of posturing.",
    "Straightens the arm at the elbow in response.",
    "No limb movement and no barrier to testing.",
    "A limiting factor prevents motor assessment.",
  ],
};
const stool = [
  "Separate hard pellets",
  "Lumpy, formed log",
  "Formed log with surface cracks",
  "Smooth, soft and formed",
  "Soft pieces with distinct edges",
  "Mushy fragments with uneven edges",
  "Watery liquid without solids",
];
const edema = [
  ["None", "No swelling observed."],
  ["Trace", "Minimal swelling. Use your program’s definition of trace."],
  ["1+", "Shallow pit, approximately 2 mm."],
  ["2+", "Moderate pit, approximately 4 mm."],
  ["3+", "Deep pit, approximately 6 mm."],
  ["4+", "Very deep pit, approximately 8 mm."],
];
export function guideFor(group, key) {
  if (group === "Braden scale" && braden[key]) {
    const [question, ...options] = braden[key];
    return {
      question,
      options: options.map(([title, detail], i) => [
        String(i + 1),
        title,
        detail,
      ]),
      source: "Braden Scale · Original criteria",
      href: "https://www.in.gov/health/files/Braden_Scale.pdf",
      note: "Study examples only. Check the full criteria for other qualifying findings.",
    };
  }
  if (group === "Neurological" && gcs[key]) {
    const [question, ...options] = gcs[key];
    return {
      question,
      options: options.map((v, i) => [
        i === options.length - 1 ? "NT" : String(options.length - i - 1),
        "",
        v,
      ]),
      source: "Glasgow Coma Scale · Assessment aid",
      href: "https://www.glasgowcomascale.org/downloads/GCS-Assessment-Aid-English.pdf",
      note: "Use NT when a barrier prevents testing. A score of 1 requires a testable component.",
    };
  }
  if (group === "Intake and output" && key === "Bristol stool type")
    return {
      question: "Which description best matches the stool?",
      options: stool.map((v, i) => [String(i + 1), v, ""]),
      source: "NHS · Bristol stool chart",
      href: "https://www.nnuh.nhs.uk/wp-content/uploads/2024/10/Bristol-stool-chart-2.pdf",
    };
  if (group === "Cardiovascular" && key === "Edema")
    return {
      question: "How deep is the indentation?",
      options: edema.map(([v, d]) => [v, "", d]),
      source: "EBM Consult · Pitting edema assessment",
      href: "https://www.ebmconsult.com/app/article/file/100658",
      note: "Example pitting scale. Grading varies by facility. Describe nonpitting swelling separately in the comment.",
    };
  if (
    (group === "Vital signs" && key === "Pain") ||
    (group === "Pain assessment" && key === "Pain score")
  )
    return {
      question:
        "Ask the patient to rate pain from 0 (none) to 10 (worst imaginable). Record their number.",
      source: "NCI · Numeric pain rating",
      href: "https://www.cancer.gov/about-cancer/treatment/side-effects/pain/pain-hp-pdq",
    };
  if (
    group?.startsWith("Johns Hopkins") ||
    (group === "Mobility and safety" && key === "Fall risk")
  )
    return {
      question:
        "Use the score and risk category verified by faculty. These practice fields do not calculate a Johns Hopkins score.",
      source: "Johns Hopkins · Fall risk tool overview",
      href: "https://www.hopkinsmedicine.org/-/media/institute-nursing/jhfrat-summary-pdf/jhfrat-flyer-2023.pdf",
    };
  return null;
}
export function ScoreGuide({ guide, spec, value, choose }) {
  const values = spec.split("|");
  return (
    <div className="fsGuide">
      <div className="fsGuideTitle">Scoring guide</div>
      <div className="fsQuestion">{guide.question}</div>
      {guide.options?.map(([number, title, detail], i) => {
        const v = values[i],
          active = String(value) === v;
        const label = title || (number === "NT" ? v : v.replace(/^\d+ /, ""));
        return (
          <button
            key={v}
            type="button"
            className="fsOption"
            aria-pressed={active}
            onClick={() => choose(v)}
          >
            <b>{number}</b>
            <span>
              {label !== number && <strong>{label}</strong>}
              {detail && <span>{detail}</span>}
            </span>
            {active && <i aria-hidden="true">✓</i>}
          </button>
        );
      })}
      {guide.note && <div className="fsNote">{guide.note}</div>}
      <a target="_blank" rel="noopener noreferrer" href={guide.href}>
        {guide.source} ↗
      </a>
    </div>
  );
}
