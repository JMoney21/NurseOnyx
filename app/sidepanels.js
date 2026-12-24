"use client";
import { useState } from "react";
import { Body, Pin, color } from "./avatar";
export function AvatarMini({ p, go }) {
  const [side, S] = useState("Front");
  return (
    <div className="avatarmini">
      <div className="paneltitle">LDA / Avatar</div>
      <div className="switcher">
        {["Front", "Back"].map((x) => (
          <button
            key={x}
            className={side === x ? "active" : ""}
            onClick={() => S(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 240 460"
        onClick={() => go("LDA / Avatar")}
        role="img"
        aria-label="Patient body map"
      >
        <Body p={p} side={side} />
        {(p.lda || [])
          .filter((d) => !d.removed)
          .map(
            (d, i) =>
              d.side === side && (
                <Pin key={d.id} device={d} index={i} p={p} mini />
              ),
          )}
      </svg>
      <div className="paneltitle light">
        Active Devices ({(p.lda || []).filter((d) => !d.removed).length})
      </div>
      {(p.lda || [])
        .filter((d) => !d.removed)
        .map((d, i) => (
          <button key={d.id} onClick={() => go("LDA / Avatar")}>
            <b style={{ color: color(d) }}>{i + 1}.</b> {d.type} — {d.site} ›
          </button>
        ))}
      <button className="active" onClick={() => go("LDA / Avatar")}>
        + Add LDA / Wound
      </button>
    </div>
  );
}
export function Scan({ p, update }) {
  const [patient, P] = useState(""),
    [med, M] = useState(""),
    [status, S] = useState("");
  const verified = patient.trim() === "SIM-" + (10024 + p.id);
  const matches = p.meds.filter(
    (m) => m.barcode === med.trim() && m.status === "Due",
  );
  const match = matches.length === 1 ? matches[0] : null;
  return (
    <section className="scanpanel">
      <label>
        Step 1: Scan patient wristband
        <input
          value={patient}
          onChange={(e) => {
            P(e.target.value);
            M("");
            S("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter")
              e.currentTarget.parentElement.nextElementSibling
                .querySelector("input")
                .focus();
          }}
          placeholder="Scan patient barcode"
        />
      </label>
      <label>
        Step 2: Scan medication
        <input
          value={med}
          onChange={(e) => {
            M(e.target.value);
            S("");
          }}
          placeholder="Scan medication barcode"
        />
      </label>
      <p>
        {verified
          ? "✓ Patient verified"
          : patient
            ? "Patient mismatch"
            : "Awaiting wristband"}
      </p>
      {match && (
        <p>
          {match.name} · {match.dose} · {match.route} · {match.time}
        </p>
      )}
      {med && !match && (
        <p className="allergy">No unique due medication matches</p>
      )}
      <button
        className="active"
        disabled={!verified || !match}
        onClick={() => {
          update(
            (x) => ({
              ...x,
              meds: x.meds.map((m) =>
                m === match
                  ? { ...m, status: "Given", givenAt: new Date().toISOString() }
                  : m,
              ),
            }),
            "Simulated barcode administration " + match.name,
          );
          M("");
          S("Administration recorded");
        }}
      >
        Confirm simulated administration
      </button>
      <p>{status}</p>
      <small>
        USB HID scanner or typed code. Verify dose, route, time and allergies
        manually. Simulation only.
      </small>
    </section>
  );
}
