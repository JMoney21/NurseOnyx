"use client";
import { useState } from "react";
import "./products.css";
const items = [
  [
    "Digital learning",
    "NCLEX-RN® Prep + QBank",
    "Eight lessons, 2,000 practice questions with rationales, and an unfolding patient case.",
    49,
    "prep",
  ],
  [
    "Study materials",
    "PharmMaster",
    "200 medication study cards covering drug classes and nursing considerations.",
    49.99,
    "cards",
  ],
  [
    "Study materials",
    "Nursing School Survival Kit",
    "Study guides, reference cards and dosage practice in one bundle.",
    199.99,
    "kit",
  ],
  [
    "Study materials",
    "Clinical Cards",
    "Pocket-sized laminated clinical reference cards.",
    24.99,
    "cards",
  ],
  [
    "Study materials",
    "Dosage Mastery",
    "Practice calculations with worked explanations.",
    24.99,
    "book",
  ],
  [
    "Study materials",
    "Pocket RN",
    "Compact clinical reference guide.",
    29.99,
    "book",
  ],
  [
    "Simulation equipment",
    "OnyxMed",
    "Clearly labeled simulated medication packages and barcode labels.",
    149.99,
    "med",
  ],
  [
    "Simulation equipment",
    "OnyxScan",
    "Barcode scanner for simulation workflows.",
    89.99,
    "scan",
  ],
  [
    "Simulation equipment",
    "OnyxMonitor",
    "Dedicated simulation bedside display.",
    499.99,
    "monitor",
  ],
  [
    "Simulation equipment",
    "OnyxSkills",
    "At-home clinical skills practice supplies.",
    129.99,
    "kit",
  ],
  [
    "Simulation equipment",
    "OnyxID",
    "Simulation patient identification wristbands.",
    39.99,
    "scan",
  ],

  [
    "Digital learning",
    "ECG Learning Simulator",
    "Interactive rhythm recognition practice.",
    29,
    "monitor",
  ],
  [
    "Software",
    "NurseOnyx EHR",
    "Hospital-style clinical simulation for nursing programs.",
    50,
    "monitor",
  ],
];
const icons = {
  prep: "M4 5h26v21H4z M10 30h14 M17 26v4 M8 16l5 5 11-11",
  cards: "M8 5h16v23H8z M4 9v22h16 M12 12h8 M12 17h8 M12 22h5",
  kit: "M3 10l13-7 13 7v17l-13 5-13-5z M3 10l13 7 13-7 M16 17v15",
  book: "M4 4h10l2 3 2-3h10v24H18l-2 3-2-3H4z M16 7v24",
  med: "M11 3h10v6H11z M12 9v4l-4 4v13h16V17l-4-4V9 M8 20h16 M16 22v6 M13 25h6",
  scan: "M5 5v18 M9 5v18 M14 5v18 M20 5v18 M23 5v18 M28 5v18 M4 28h24",
  monitor: "M2 4h28v22H2z M6 16h5l3-7 4 13 3-6h5 M16 26v5 M10 31h12",
};
function Art({ kind }) {
  return (
    <svg
      viewBox="0 0 34 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[kind]} />
    </svg>
  );
}
const sample = [
  {
    id: 2,
    category: "Management of Care",
    topic: "Priorities & delegation",
    skill: "Core review",
    question: "Which patient should the RN assess first after report?",
    options: {
      A: "A patient requesting discharge paperwork",
      B: "A patient due for a routine weight",
      C: "A patient who suddenly cannot finish a sentence without gasping",
      D: "A stable patient requesting a blanket",
    },
    answers: ["C"],
    rationale:
      "A sudden breathing change can threaten oxygenation. Routine care and paperwork can wait while the nurse responds and calls for help.",
    review: "Draft for faculty review",
  },
  {
    id: 6,
    category: "Safety and Infection Prevention and Control",
    topic: "Preventing exposure",
    skill: "Core review",
    question:
      "Fluid is likely to splash onto the nurse’s face and clothing. Which barriers address these exposures?",
    options: {
      A: "Gloves",
      B: "A protective gown",
      C: "A mask with eye protection",
      D: "Shoe covers alone",
    },
    answers: ["A", "B", "C"],
    rationale:
      "Choose barriers to protect hands, skin, clothing and facial mucous membranes. Shoe covers alone leave the anticipated exposures unprotected.",
    review: "Draft for faculty review",
  },
  {
    id: 22,
    category: "Pharmacological and Parenteral Therapies",
    topic: "Safe medication administration",
    skill: "Core review",
    question:
      "A simulated order is for 375 mg. The liquid contains 250 mg per 5 mL. How many mL are needed?",
    options: { A: "7.5 mL", B: "1.5 mL", C: "5 mL", D: "12.5 mL" },
    answers: ["A"],
    rationale:
      "375 ÷ 250 × 5 = 7.5 mL. The ratio 1.5 represents the number of labeled portions, not the final volume.",
    review: "Draft for faculty review",
  },
];
function Featured() {
  const [i, I] = useState(0),
    [p, P] = useState([]),
    [feedback, F] = useState(false),
    [score, S] = useState(0);
  const item = sample[i],
    correct = item && item.answers.join() === p.join();
  function next() {
    I(item ? i + 1 : 0);
    if (!item) S(0);
    F(false);
    P([]);
    document.getElementById("quiz").focus();
  }
  function select(k) {
    P(
      item.answers.length === 1
        ? [k]
        : p.includes(k)
          ? p.filter((a) => a !== k)
          : [...p, k].sort(),
    );
  }
  return (
    <section id="prep" className="shop-hero nxPrep">
      <div>
        <div className="shop-kicker">DIGITAL LEARNING　 /　 COMING SOON</div>
        <h1>
          NCLEX-RN® Prep
          <br />
          <em>+ QBank</em>
        </h1>
        <p>
          Who needs care first? Which finding changes your plan? Practice those
          decisions and see the reasoning behind each answer.
        </p>
        <div className="nxSpecs">
          {[
            ["2,000", "Questions"],
            ["8", "Lessons"],
            ["306", "Multi-select items"],
          ].map(([n, t]) => (
            <div key={t}>
              <b>{n}</b>
              {t}
            </div>
          ))}
        </div>
        <p>
          Build quizzes by topic, review missed questions, and work through a
          six-part patient case.
        </p>
        <div className="nxPrice">
          <b>$49</b> / year　·　Planned price
        </div>
        <a className="nxAll" href="/account">My courses · Sign in or register</a><br />
        <a href="#catalog" className="nxAll">
          Browse all products ↓
        </a>
      </div>
      <article id="quiz" tabIndex={-1}>
        {item ? (
          <>
            <div className="nxQuizTop">
              <strong>Free sample</strong>
              <span>Question {i + 1} of 3</span>
            </div>
            <div className="nxBars">
              {sample.map((a, j) => (
                <i key={j} data-on={j <= i} />
              ))}
            </div>
            <small>{item.topic}</small>
            <h2>{item.question}</h2>
            <div className="nxHint">
              {item.answers.length > 1
                ? "Select all that apply."
                : "Choose one answer."}
            </div>
            {Object.entries(item.options).map(([k, v]) => (
              <button
                className="nxChoice"
                aria-pressed={p.includes(k)}
                data-state={
                  feedback && item.answers.includes(k)
                    ? "yes"
                    : feedback && p.includes(k)
                      ? "no"
                      : ""
                }
                disabled={feedback}
                key={k}
                onClick={() => select(k)}
              >
                <b>{k}</b>
                {v}
              </button>
            ))}
            {feedback && (
              <div role="status" className="nxFeedback">
                <b>
                  {correct
                    ? "Correct"
                    : "Correct answer · " + item.answers.join(", ")}
                </b>
                <div>{item.rationale}</div>
              </div>
            )}
            <button
              className="shop-button"
              disabled={!p.length}
              onClick={() => {
                if (feedback) next();
                else {
                  F(true);
                  if (correct) S(score + 1);
                }
              }}
            >
              {feedback
                ? i === 2
                  ? "See results →"
                  : "Next question →"
                : "Check answer"}
            </button>
          </>
        ) : (
          <>
            <small>Sample complete</small>
            <h2>{score} of 3 correct</h2>
            <p>
              Try the questions again or explore the rest of the NurseOnyx
              collection.
            </p>
            <button className="shop-button" onClick={next}>
              Try again
            </button>
          </>
        )}
      </article>
    </section>
  );
}

export default function Products() {
  const [cat, setCat] = useState("All products");
  const [q, setQ] = useState("");
  const categories = [
    "All products",
    "Study materials",
    "Simulation equipment",
    "Digital learning",
    "Software",
  ];
  const filtered = items.filter(
    (x) =>
      (cat === "All products" || x[0] === cat) &&
      x.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <main className="nox-shop">
      <header>
        <a href="/">
          <img src="/gold-brand.webp" alt="NurseOnyx" />
        </a>
        <nav>
          <a href="/">Home</a>
          <a href="/products" aria-current="page">
            Products
          </a>
          <a href="/account">My Account</a>
          <a href="/portal">Portal</a>
        </nav>
      </header>
      <Featured />
      <section className="shop-feature">
        <Art kind="kit" />
        <div>
          <small>FEATURED COLLECTION · IN DEVELOPMENT</small>
          <h2>Nursing School Survival Kit</h2>
          <p>
            Study smarter, prepare for clinicals and build confidence with one
            comprehensive bundle.
          </p>
          <strong>
            $199.99 <small>planned price</small>
          </strong>
        </div>
      </section>
      <section id="catalog" className="shop-catalog">
        <h2>Explore our products</h2>
        <p>
          Preview our planned collection. Physical products and digital
          resources are not yet available to order.
        </p>
        <div className="shop-filters">
          {categories.map((c) => (
            <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <input
          className="shop-search"
          aria-label="Search products"
          placeholder="Search products…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="shop-grid">
          {filtered.map(([category, name, desc, price, kind]) => (
            <article key={name}>
              <div className="shop-art">
                <Art kind={kind} />
                <span>{category === "Software" ? "PILOT" : "COMING SOON"}</span>
              </div>
              <div className="shop-info">
                <small>{category}</small>
                <h3>{name}</h3>
                <p>{desc}</p>
                <strong>
                  ${price.toFixed(2)}
                  {category === "Software"
                    ? "/student/year"
                    : category === "Digital learning"
                      ? "/year"
                      : ""}
                </strong>
                <small>
                  {category === "Software"
                    ? "Proposed annual licensing"
                    : "Planned price"}
                </small>
                {kind === "prep" ? (
                  <a className="shop-button" href="#quiz">
                    Try 3 free questions →
                  </a>
                ) : category === "Software" ? (
                  <a className="shop-button" href="/portal">
                    Access portal
                  </a>
                ) : (
                  <button disabled>Coming soon</button>
                )}
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && <p>No matching products.</p>}
      </section>
      <footer>
        Independent exam prep. Faculty review pending. Practice variants share
        scenarios. No NCSBN affiliation or endorsement.
        <br />© {new Date().getFullYear()} NurseOnyx Clinical Education Systems
        · Educational simulation only.
      </footer>
    </main>
  );
}

