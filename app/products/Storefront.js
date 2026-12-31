"use client";
import { useState } from "react";
import "./products.css";
import {annualPrice, pricingUnit} from "../site/info"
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
        <div className="shop-kicker">NURSEONYX　 /　 EXAM PREP</div>
        <h1>{product.name}</h1>
        <Course product={product} selling={selling}/>
        <p>Try three sample questions with explanations. No sign-in required.</p>
        <a className="nxAll" href="#quiz">Try the free questions →</a>
        <p><a className="nxAll" href="/challenge">Free 7-day challenge</a>　 ·　 <a className="nxAll" href="/resources">Study guides</a></p>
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
function Course({product,selling=false}){
  return <article className="courseInfo">
    <p>Build a quiz by topic, review missed questions and pick up where you left off.</p>
    <p><b>2,000 practice items</b> across eight lessons, including multi-select questions and variations on shared scenarios. Apply what you learn in a six-part case.</p>
    {selling ? <>
      <p>{usd(product.cents)} for 12 months, plus applicable tax. One payment with no automatic renewal.</p>
      <a className="shop-button" href="/account#enroll">Enroll for {usd(product.cents)} →</a>
    </> : <>
      <a className="shop-button" href="/account">Open my course →</a>
      <p>Existing learners and students with a school seat can sign in. New online purchases are currently unavailable.</p>
    </>}
  </article>
}

export default function Products({items,selling}){
  const catalog=items || []
  const prep=catalog.find(p=>p.id===1)
  const ehr=catalog.find(p=>p.id===13)
  const upcoming=catalog.filter(p=>p.id!==1 && p.id!==13)
  const [q,setQ]=useState("")
  const [cat,setCat]=useState("All")
  const filtered=upcoming.filter(p=>
    (cat==="All" || p.category===cat) &&
    [p.name,p.description,p.category].join(" ").toLowerCase().includes(q.trim().toLowerCase())
  )
  return (
    <main className="nox-shop">
      {prep ? <Featured product={prep} selling={selling}/> :
        <section className="shop-hero">
          <h1>Nursing study tools</h1>
          <p>Practice with a free study plan and printable worksheets.</p>
          <a className="shop-button" href="/resources">Open free guides →</a>
          {items===null && <p>We couldn’t load the catalog. <a className="nxAll" href="/products">Retry</a></p>}
        </section>}
      {ehr && <section className="shop-feature">
        <div><small>FOR NURSING PROGRAMS</small>
          <h2>{ehr.name}</h2>
          <p>Try a two-week pilot with one class. Faculty can assign patients and review how students chart care.</p>
          <strong>{annualPrice} {pricingUnit}</strong>
        </div>
        <a className="shop-button" href="/schools#pilot">Apply for a pilot →</a>
      </section>}
      {upcoming.length>0 && <section className="shop-catalog" id="catalog">
        <h2>Coming soon</h2>
        {upcoming.length>0 && <details>
          <summary>Preview {upcoming.length} products in development</summary>
          <p>Explore the upcoming study tools. Orders will open after review.</p>
          <div className="shop-filters">
            {["All",...new Set(upcoming.map(p=>p.category))].map(name=>
              <button key={name} aria-pressed={cat===name} onClick={()=>setCat(name)}>{name}</button>)}
          </div>
          <input className="shop-search" aria-label="Search upcoming products" placeholder="Search upcoming products…" value={q} onChange={e=>setQ(e.target.value)}/>
          <div className="shop-grid">
            {filtered.map(product=><article className="shop-info" key={product.id}>
              <small>{product.category}</small><h3>{product.name}</h3><p>{product.description}</p>
              {product.id===2 && product.name==="PharmMaster" && <p>Quiz yourself across 10 topics, save missed cards for review and check each medication in MedlinePlus. Study offline or print the double-sided deck.</p>}
              {product.id===3 && product.name==="Nursing School Survival Kit" && <p>Includes PharmMaster, 16 clinical lessons, 100 worked dosage problems, 16 Pocket RN guides, 8 badge cards and 6 printable worksheets.</p>}
            </article>)}
          </div>
          {!filtered.length && <p role="status">No matching products.</p>}
        </details>}
      </section>}
      <p className="shopNote">Independent exam preparation. No affiliation with or endorsement by NCSBN.</p>
    </main>
  )
}
