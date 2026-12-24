"use client";
import { useState, useEffect, useRef, useId } from "react";
import "./maps.css";
const asset = "/onyx-map.webp";
const center = (p, side) =>
  (p.sex === "Female" ? [624, 872] : [128, 375])[Number(side === "Back")];
export function Body({ p, side }) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <rect x="16" width="208" height="460" />
        </clipPath>
      </defs>
      <g clipPath={"url(#" + id + ")"}>
        <image
          href={asset}
          x={120 - center(p, side) * 0.88}
          y="10"
          width="880"
          height="440"
        />
      </g>
    </g>
  );
}
export function region(x, y, side) {
  const front = side === "Front",
    r = x < 120 === front ? "Right " : "Left ",
    a = Math.abs(x - 120);
  if (y < 63) return front ? "Face / head" : "Posterior head";
  if (y < 79 && a < 20) return front ? "Anterior neck" : "Posterior neck";
  if (y < 111 && a > 33) return r + "shoulder";
  if (y < 263 && a >= (y < 135 ? 41 : y < 165 ? 40 : y < 205 ? 45 : 53))
    return (
      r +
      (y < 145
        ? "upper arm"
        : y < 166
          ? front
            ? "antecubital area"
            : "elbow"
          : y < 207
            ? "forearm"
            : y < 220
              ? "wrist"
              : "hand")
    );
  if (a < 6 && y < 192)
    return front
      ? y < 142
        ? "Midline chest"
        : "Midline abdomen"
      : y < 142
        ? "Midline upper back"
        : "Midline lower back";
  if (y < 142) return r + (front ? "chest" : "upper back");
  if (y < 192)
    return (
      r + (front ? (y < 170 ? "upper abdomen" : "lower abdomen") : "lower back")
    );
  if (y < 232) return a > 28 ? r + "hip" : front ? "Pelvis" : "Sacrum";
  if (!front && y < 249) return r + "buttock";
  return (
    r +
    (y < 291
      ? "thigh"
      : y < 318
        ? front
          ? "knee"
          : "posterior knee"
        : y < 395
          ? front
            ? "lower leg"
            : "calf"
          : y < 415
            ? "ankle"
            : front
              ? "foot"
              : "heel")
  );
}
// Preserve stored legacy locations. Project old narrow legs onto the wider stance for display only.
function position(d, p) {
  const { x, y } = d;
  if (d.mapVersion === 2) return { x, y };
  const sign = x < 120 ? -1 : 1,
    a = Math.abs(x - 120);
  if (y < 73) return { x: 120 + (x - 120) * 0.64, y: 14 + y * 0.68 };
  if (y < 260 && a > 41)
    return {
      x:
        120 +
        sign *
          (Math.min(
            81,
            (p.sex === "Female" ? 41 : 47) + Math.max(0, y - 104) * 0.245,
          ) +
            (a - (49 + (y - 104) * 0.23)) * 0.48),
      y: y * 0.95 + 1,
    };
  if (y >= 260) {
    const t = Math.max(0, Math.min(1, (y - 260) / 155));
    return {
      x:
        120 +
        sign *
          ((p.sex === "Female" ? 22 : 24) +
            t * (p.sex === "Female" ? 10 : 12) +
            (a - 18) * 0.65),
      y: 244 + (y - 260) * 1.03,
    };
  }
  return { x, y: y * 0.92 + 1 };
}
const groups = {
  "Vascular access": "#135ed0",
  "Tubes & drains": "#007669",
  "Wounds & skin": "#913db0",
};
const group = (d) =>
  ["Surgical incision", "Wound", "Pressure injury"].includes(d.type)
    ? "Wounds & skin"
    : /IV|PICC|line/i.test(d.type)
      ? "Vascular access"
      : "Tubes & drains";
export const color = (d) => groups[group(d)];
export function Pin({ device: d, index, p, mini, selected, choose, zoom = 1 }) {
  const { x, y } = position(d, p),
    r = mini ? 13 : 10 / zoom;
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      style={{ cursor: "pointer" }}
      onClick={
        choose
          ? (e) => {
              e.stopPropagation();
              choose(d);
            }
          : undefined
      }
    >
      <title>{d.type + " · " + d.site}</title>
      <circle
        r={r + 4 / zoom}
        fill={selected ? "#ffbf19" : color(d)}
        opacity={selected ? 1 : 0.16}
      />
      <circle r={r} fill={color(d)} stroke="white" strokeWidth={2 / zoom} />
      <text
        textAnchor="middle"
        y={r * 0.38}
        fontWeight="bold"
        fontSize={r * 1.16}
        fill="white"
      >
        {index + 1}
      </text>
    </g>
  );
}
export function SiteList({ devices, selected, choose }) {
  const active = devices.filter((d) => !d.removed),
    past = devices.filter((d) => d.removed);
  return (
    <section>
      <h3>Lines, drains, airways & wounds</h3>
      {!active.length && (
        <p>No active sites. Select a location on the body map to start.</p>
      )}
      {active.map((d, i) => (
        <button
          className="siteRow"
          key={d.id}
          aria-pressed={selected === d.id}
          onClick={() => choose(d)}
        >
          <b style={{ background: color(d) }}>{i + 1}</b>
          <span>
            {d.type}
            <small>{d.site}</small>
          </span>
          <small>{d.side} ›</small>
        </button>
      ))}
      {!!past.length && (
        <details>
          <summary>Removed ({past.length})</summary>
          {past.map((d) => (
            <button key={d.id} onClick={() => choose(d)}>
              {d.type} · {d.site}
            </button>
          ))}
        </details>
      )}
    </section>
  );
}
export function BodyMap({ p, side, change, point, selected, choose, place }) {
  const [zoom, Z] = useState(1),
    [hint, H] = useState(""),
    [ready, R] = useState(false),
    mask = useRef(),
    box = useRef();
  const front = side === "Front",
    active = (p.lda || []).filter((d) => !d.removed);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 500;
      const c = canvas.getContext("2d");
      c.drawImage(img, 0, 0, 1000, 500);
      mask.current = c.getImageData(0, 0, 1000, 500).data;
      R(true);
    };
    img.onerror = () => H("Map unavailable. Reload to retry.");
    img.src = asset;
  }, []);
  useEffect(() => {
    const el = box.current;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = 0;
  }, [zoom, side]);
  function locate(e, save) {
    const svg = e.currentTarget;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    const col = Math.round((x - 120) / 0.88 + center(p, side)),
      row = Math.round((y - 10) / 0.88);
    if (
      !ready ||
      x < 16 ||
      x > 224 ||
      row < 0 ||
      row >= 500 ||
      mask.current[4 * (row * 1000 + col)] > 244
    ) {
      if (ready) H("");
      return;
    }
    const name = region(x, y, side);
    H(name);
    if (save) place({ x, y, side, mapVersion: 2 }, name);
  }
  return (
    <>
      <div className="mapHeading">
        <strong>Body map</strong>
        <span>{active.length} active</span>
      </div>
      <div className="orient">
        {["Front", "Back"].map((v) => (
          <button
            key={v}
            aria-pressed={v === side}
            onClick={() => {
              if (side !== v) {
                H("");
                change(v);
              }
            }}
          >
            {v} · {active.filter((d) => d.side === v).length}
          </button>
        ))}
      </div>
      <div className="mapPanel">
        <div className="mapWindow" ref={box}>
          <svg
            viewBox="0 0 240 460"
            style={{ height: zoom * 100 + "%", width: zoom * 100 + "%" }}
            aria-label={side + " body map"}
            onPointerMove={(e) => locate(e, false)}
            onPointerLeave={() => H("")}
            onClick={(e) => locate(e, true)}
          >
            <Body p={p} side={side} />
            {[front ? "R" : "L", front ? "L" : "R"].map((v, i) => (
              <text
                key={v}
                x={i ? 210 : 30}
                y="50"
                fill="#526480"
                fontSize="13"
                fontWeight="bold"
                textAnchor="middle"
              >
                {v}
              </text>
            ))}
            {active.map(
              (d, i) =>
                d.side === side && (
                  <Pin
                    key={d.id}
                    device={d}
                    index={i}
                    p={p}
                    selected={selected === d.id}
                    zoom={zoom}
                    choose={choose}
                  />
                ),
            )}
            {point && (
              <g
                transform={
                  "translate(" +
                  point.x +
                  " " +
                  point.y +
                  ") scale(" +
                  1 / zoom +
                  ")"
                }
                pointerEvents="none"
              >
                <circle r="9" fill="#ffc533" stroke="#182c42" />
                <path d="M-5 0H5M0 -5V5" stroke="#182c42" strokeWidth="2" />
              </g>
            )}
          </svg>
        </div>
        <div className="mapZoom">
          <button
            disabled={zoom === 1}
            aria-label="Zoom out"
            onClick={() => Z(zoom - 0.5)}
          >
            −
          </button>
          <button aria-label="Reset zoom" onClick={() => Z(1)}>
            {zoom * 100}%
          </button>
          <button
            disabled={zoom === 3}
            aria-label="Zoom in"
            onClick={() => Z(zoom + 0.5)}
          >
            +
          </button>
        </div>
      </div>
      <div className="mapHint">
        {hint ||
          (point
            ? region(point.x, point.y, side)
            : ready
              ? "Select a body site to add an LDA or wound"
              : "Loading map…")}
      </div>
      <div className="mapKey">
        {Object.entries(groups).map(([k, c]) => (
          <span key={k}>
            <i style={{ background: c }} />
            {k}
          </span>
        ))}
      </div>
    </>
  );
}
