"use client";
import { useState } from "react";
import "./products.css";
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
function Featured({ product, selling }) {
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
        <div className="shop-kicker">DIGITAL LEARNING　 /　 {selling?"OPEN FOR ENROLLMENT":"FREE PREVIEW"}</div>
        <h1>{product.name}</h1>
        <p>{product.description}</p>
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
          <b>{usd(product.cents)}</b> for 12 months · One payment
        </div>
          {selling ? <><p>One payment plus applicable tax. Sign in to keep your course and progress together. No automatic renewal.</p>
          <a className="shop-button" href="/account#enroll">Enroll for $49 →</a></> :
          <><p>Full course opens after faculty review and checkout setup. No payment is due today.</p>
          <a className="shop-button" href="/challenge#signup">Get launch updates →</a></>}<br />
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
            <small>Sample complete</small><p><a className="shop-button" href="/challenge">Start the free 7-day challenge →</a></p>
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

function usd(cents) {
  return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:cents%100?2:0}).format(cents/100)
}
function inquiry(product) {
  const subject=product.id===1?"Notify me when NCLEX Prep opens":"Product inquiry · "+product.name
  return "mailto:jamie@nurseonyx.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(product.id===1?"Please email me when the full NCLEX-RN Prep course opens for enrollment.":"I’m interested in "+product.name+". Could you send availability and ordering details?")
}
export default function Products({ items, selling }) {
  const prep=items.find(p=>p.id===1)
  const kit=items.find(p=>p.id===3)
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
      (cat === "All products" || x.category === cat) &&
      [x.category,x.name,x.description].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <main className="nox-shop" style={{overflowWrap:"anywhere"}}>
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
      {prep && <Featured product={prep} selling={selling} />}
      {kit && <section className="shop-feature">
        <Art kind={kit.icon} />
        <div>
          <small>FEATURED COLLECTION · IN DEVELOPMENT</small>
          <h2>{kit.name}</h2>
          <p>{kit.description}</p>
          <strong>{usd(kit.cents)}</strong>
        </div>
      </section>}
      <section id="catalog" className="shop-catalog">
        <h2>Explore our products</h2>
        <p>
          Explore the collection. Contact us for availability before ordering.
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
          {filtered.map((product) => (
            <article key={product.id}>
              <div className="shop-art">
                <Art kind={product.icon} />
                <span>{product.id===1 ? (selling?"ENROLL NOW":"FREE PREVIEW") : product.id===13 ? "PILOT" : "INQUIRE"}</span>
              </div>
              <div className="shop-info">
                <small>{product.category}</small>
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <strong>{usd(product.cents)}{product.id===1?" / 12 months":product.category==="Software"?" / student / year":product.category==="Digital learning"?" / year":""}</strong>
                {product.id===1 ? (
                  <a className="shop-button" href={selling?"/account#enroll":"#quiz"}>{selling?"Enroll for $49 →":"Try 3 free questions →"}</a>
                ) : product.id===13 ? (
                  <a className="shop-button" href="/portal">Access portal</a>
                ) : (
                  <a className="shop-button" href={inquiry(product)}>Ask about availability →</a>
                )}
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && <p>No matching products.</p>}
      </section>
      <footer>
        Independent exam prep. Practice variants share
        scenarios. No NCSBN affiliation or endorsement.
        <br />© {new Date().getFullYear()} NurseOnyx Clinical Education Systems
        · Educational simulation only.
      </footer>
    </main>
  );
}

