import { useState, useRef, useEffect } from "react";

const GREEN = "#559e4a";
const GREEN_LIGHT = "#6db862";
const GREEN_DIM = "rgba(85,158,74,0.18)";
const BLACK = "#050d05";
const WHITE = "#f4f4f4";
const HIGHLIGHT = "#a3e635"; // yellow-green for top 5

// ── Star detection ──
function detectStar(pts) {
  if (pts.length < 30) return false;
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const w = Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x));
  const h = Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y));
  if (w < 40 || h < 40) return false;
  const dists = pts.map(p => Math.hypot(p.x - cx, p.y - cy));
  const sw = Math.max(4, Math.floor(dists.length / 16));
  const smooth = dists.map((_, i) => {
    let s = 0, c = 0;
    for (let j = Math.max(0, i - sw); j <= Math.min(dists.length - 1, i + sw); j++) { s += dists[j]; c++; }
    return s / c;
  });
  const mn = Math.min(...smooth), mx = Math.max(...smooth);
  if (mx - mn < 12) return false;
  const thr = mn + (mx - mn) * 0.38;
  let peaks = 0, prev = smooth[0] > thr;
  for (let i = 1; i < smooth.length; i++) {
    const cur = smooth[i] > thr; if (cur && !prev) peaks++; prev = cur;
  }
  return peaks >= 3 && peaks <= 10;
}

// ── Dot Grid ──
function DotGrid({ total = 100, highlightCount = 0, highlightColor = HIGHLIGHT }) {
  const cols = 10;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 5, width: "100%" }}>
      {Array.from({ length: total }).map((_, i) => {
        const isTop = highlightCount > 0 && i < highlightCount;
        return (
          <div key={i} style={{
            width: 9, height: 9, borderRadius: "50%",
            background: isTop ? highlightColor : `rgba(85,158,74,0.45)`,
            boxShadow: isTop ? `0 0 6px ${highlightColor}` : "none",
            transition: "background 0.4s, box-shadow 0.4s",
          }} />
        );
      })}
    </div>
  );
}

// ── CTA Block with QR ──
function CtaBlock() {
  const [pulsing, setPulsing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPulsing(true), 10000);
    return () => clearTimeout(t);
  }, []);

  // QR code as SVG data matrix pattern (generic placeholder that looks like a QR)
  const qrSize = 72;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      background: `linear-gradient(135deg, ${GREEN}18, ${GREEN}08)`,
      border: `1.5px solid ${GREEN}${pulsing ? "cc" : "55"}`,
      borderRadius: 14, padding: "12px 16px",
      animation: pulsing ? "ctaPulse 2.2s ease-in-out infinite" : "none",
      transition: "border-color 0.4s",
      position: "relative", overflow: "hidden",
      gridColumn: "span 1",
    }}>
      {pulsing && (
        <>
          <div style={{
            position: "absolute", inset: -1, borderRadius: 18,
            border: `2px solid ${GREEN}`, animation: "ringPulse 2.2s ease-out infinite",
            pointerEvents: "none",
          }} />
          <div style={{
            position: "absolute", inset: -1, borderRadius: 18,
            border: `2px solid ${GREEN}`, animation: "ringPulse 2.2s ease-out 1.1s infinite",
            pointerEvents: "none",
          }} />
        </>
      )}
      {/* QR Code SVG */}
      <div style={{
        width: qrSize, height: qrSize, flexShrink: 0,
        background: WHITE, borderRadius: 8, padding: 6,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <svg width={qrSize - 12} height={qrSize - 12} viewBox="0 0 37 37" style={{ display: "block" }}>
          {/* Top-left finder */}
          <rect x="1" y="1" width="10" height="10" fill="#111" rx="1"/>
          <rect x="2.5" y="2.5" width="7" height="7" fill={WHITE} rx="0.5"/>
          <rect x="4" y="4" width="4" height="4" fill="#111"/>
          {/* Top-right finder */}
          <rect x="26" y="1" width="10" height="10" fill="#111" rx="1"/>
          <rect x="27.5" y="2.5" width="7" height="7" fill={WHITE} rx="0.5"/>
          <rect x="29" y="4" width="4" height="4" fill="#111"/>
          {/* Bottom-left finder */}
          <rect x="1" y="26" width="10" height="10" fill="#111" rx="1"/>
          <rect x="2.5" y="27.5" width="7" height="7" fill={WHITE} rx="0.5"/>
          <rect x="4" y="29" width="4" height="4" fill="#111"/>
          {/* Data dots - scattered pattern */}
          {[
            [13,1],[15,1],[17,1],[19,1],[21,1],
            [13,3],[17,3],[21,3],
            [13,5],[15,5],[19,5],[21,5],
            [13,7],[17,7],[19,7],
            [13,9],[15,9],[17,9],[21,9],
            [1,13],[3,13],[7,13],[9,13],[11,13],[13,13],[15,13],[17,13],[19,13],[21,13],[23,13],[25,13],[27,13],[31,13],[33,13],[35,13],
            [1,15],[5,15],[9,15],[13,15],[17,15],[21,15],[25,15],[29,15],[33,15],
            [1,17],[3,17],[7,17],[11,17],[15,17],[19,17],[23,17],[27,17],[31,17],[35,17],
            [1,19],[5,19],[9,19],[13,19],[17,19],[21,19],[25,19],[29,19],[33,19],
            [1,21],[3,21],[5,21],[9,21],[13,21],[17,21],[21,21],[23,21],[27,21],[31,21],[35,21],
            [13,23],[15,23],[19,23],[23,23],[27,23],[31,23],
            [13,25],[17,25],[21,25],[25,25],[29,25],[33,25],[35,25],
            [13,27],[15,27],[19,27],[23,27],[27,27],[31,27],
            [13,29],[17,29],[21,29],[25,29],[29,29],[33,29],
            [13,31],[15,31],[19,31],[23,31],[25,31],[31,31],[35,31],
            [13,33],[17,33],[19,33],[23,33],[27,33],[31,33],
            [13,35],[15,35],[21,35],[25,35],[29,35],[33,35],
          ].map(([x, y], i) => <rect key={i} x={x} y={y} width="2" height="2" fill="#111" />)}
        </svg>
      </div>
      {/* Text */}
      <div>
        <div style={{ fontSize: "clamp(13px, 1.2vw, 17px)", fontWeight: 700, color: WHITE, marginBottom: 3 }}>
          Interested?
        </div>
        <div style={{ fontSize: "clamp(11px, 0.95vw, 14px)", color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>
          Scan & we'll get<br />you on board.
        </div>
      </div>
    </div>
  );
}

// ── Diagram ──
function DiagramScreen({ onReset }) {
  const [vis, setVis] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVis(true), 100); return () => clearTimeout(t); }, []);

  const fade = (delay) => ({
    opacity: vis ? 1 : 0,
    transform: vis ? "translateY(0)" : "translateY(22px)",
    transition: `opacity 0.65s ease ${delay}s, transform 0.65s cubic-bezier(0.34,1.2,0.64,1) ${delay}s`,
  });

  const steps = [
    { icon: "📝", label: "AI writes Job Description", sub: "Smart job description generated in seconds" },
    { icon: "🔗", label: "Candidate gets interview link", sub: "Apply and start the interview immediately" },
    { icon: "📄", label: "CV Analysis", sub: "Every resume parsed, read and scored automatically" },
    { icon: "🎤", label: "AI Interview", sub: "Text and voice input · Arabic and English · 24/7" },
    { icon: "📊", label: "Score, Rank & Report", sub: "Objective ranking with zero human bias" },
  ];

  return (
    <div style={{
      width: "100vw", height: "100vh", background: BLACK,
      color: WHITE, fontFamily: "'Play', sans-serif",
      display: "flex", flexDirection: "column",
      padding: "36px 60px 32px", boxSizing: "border-box",
      overflow: "hidden", position: "relative",
    }}>
      {/* Subtle grid */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        backgroundImage: `linear-gradient(${GREEN}10 1px, transparent 1px), linear-gradient(90deg, ${GREEN}10 1px, transparent 1px)`,
        backgroundSize: "56px 56px",
      }} />
      {/* Green glow */}
      <div style={{
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
        width: "1100px", height: "700px", pointerEvents: "none",
        background: `radial-gradient(ellipse, ${GREEN}12 0%, transparent 65%)`,
      }} />

      {/* Header */}
      <div style={{ ...fade(0), display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "30px" }}>
        <div>
          <div style={{ fontSize: 13, letterSpacing: 7, color: GREEN, fontWeight: 700, marginBottom: 8 }}>BETTER VUE</div>
          <div style={{ fontSize: "clamp(24px, 2.8vw, 40px)", fontWeight: 800, lineHeight: 1.15 }}>
            From 100 applicants to your<br />
            <span style={{ color: GREEN }}>perfect hire</span> — in hours, not weeks.
          </div>
        </div>
        {/* Time saved badge */}
        <div style={{
          background: GREEN_DIM, border: `2px solid ${GREEN}`,
          borderRadius: 18, padding: "16px 32px", textAlign: "center",
          flexShrink: 0,
        }}>
          <div style={{ fontSize: 13, color: GREEN, fontWeight: 700, letterSpacing: 3, marginBottom: 6 }}>INTERVIEW TIME</div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "clamp(22px, 2.4vw, 34px)", fontWeight: 800, color: "rgba(255,255,255,0.38)", textDecoration: "line-through" }}>60 min</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>BEFORE</div>
            </div>
            <div style={{ fontSize: 28, color: GREEN }}>→</div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "clamp(26px, 2.8vw, 40px)", fontWeight: 800, color: GREEN_LIGHT }}>20 min</div>
              <div style={{ fontSize: 11, color: GREEN, letterSpacing: 2 }}>WITH BETTERVUE</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main flow */}
      <div style={{ display: "flex", alignItems: "stretch", flex: 1, gap: 20, minHeight: 0 }}>

        {/* LEFT: All candidates */}
        <div style={{ ...fade(0.2), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minWidth: "clamp(140px, 14vw, 190px)" }}>
          <DotGrid total={100} highlightCount={0} />
          <div style={{ marginTop: 14, textAlign: "center" }}>
            <div style={{ fontSize: "clamp(32px, 3.5vw, 50px)", fontWeight: 800, lineHeight: 1 }}>100+</div>
            <div style={{ fontSize: 13, letterSpacing: 3, color: "rgba(255,255,255,0.42)", marginTop: 6 }}>APPLICANTS</div>
          </div>
        </div>

        {/* Arrow */}
        <div style={{ ...fade(0.3), display: "flex", alignItems: "center", flexShrink: 0 }}>
          <svg width={52} height={28} viewBox="0 0 52 28">
            <line x1="0" y1="14" x2="36" y2="14" stroke={GREEN} strokeWidth="2.5" strokeDasharray="6,4" opacity={0.7} />
            <polygon points="36,7 50,14 36,21" fill={GREEN} />
          </svg>
        </div>

        {/* CENTER: AI Engine */}
        <div style={{
          ...fade(0.38),
          flex: 1,
          background: "linear-gradient(150deg, #091509, #040c04)",
          border: `2px solid ${GREEN}55`,
          borderRadius: 24, padding: "24px 28px",
          position: "relative", overflow: "hidden",
          boxShadow: `0 0 50px ${GREEN}15, inset 0 1px 0 ${GREEN}30`,
          display: "flex", flexDirection: "column", justifyContent: "space-between",
        }}>
          {/* top accent */}
          <div style={{
            position: "absolute", top: 0, left: "10%", right: "10%", height: 2,
            background: `linear-gradient(90deg, transparent, ${GREEN}, transparent)`,
          }} />

          <div style={{ fontSize: 13, letterSpacing: 5, color: GREEN, fontWeight: 700, textAlign: "center", marginBottom: 18 }}>
            AI ENGINE
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
            {steps.map((s, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 16,
                background: "rgba(85,158,74,0.07)", borderRadius: 14,
                padding: "14px 20px", border: `1px solid ${GREEN}25`,
                opacity: vis ? 1 : 0,
                transform: vis ? "translateX(0)" : "translateX(-20px)",
                transition: `opacity 0.55s ease ${0.55 + i * 0.12}s, transform 0.55s cubic-bezier(0.34,1.2,0.64,1) ${0.55 + i * 0.12}s`,
              }}>
                <div style={{ fontSize: "clamp(20px, 1.8vw, 28px)", lineHeight: 1, flexShrink: 0 }}>{s.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: "clamp(14px, 1.3vw, 18px)" }}>{s.label}</div>
                  <div style={{ fontSize: "clamp(13px, 1.1vw, 16px)", color: "rgba(255,255,255,0.55)", marginTop: 4, fontWeight: 400 }}>{s.sub}</div>
                </div>
                <div style={{
                  width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                  background: GREEN_DIM, border: `1px solid ${GREEN}60`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 700, color: GREEN,
                }}>0{i + 1}</div>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: 14, padding: "10px 16px", borderRadius: 10,
            background: `${GREEN}12`, border: `1px solid ${GREEN}30`,
            fontSize: "clamp(12px, 1vw, 15px)", color: "rgba(255,255,255,0.45)", textAlign: "center",
            opacity: vis ? 1 : 0, transition: `opacity 0.6s ease 1.2s`,
          }}>
            Runs <strong style={{ color: GREEN }}>24/7</strong> — screens every candidate while your team focuses on top picks
          </div>
        </div>

        {/* Arrow */}
        <div style={{ ...fade(0.9), display: "flex", alignItems: "center", flexShrink: 0 }}>
          <svg width={52} height={28} viewBox="0 0 52 28">
            <line x1="0" y1="14" x2="36" y2="14" stroke={GREEN} strokeWidth="2.5" strokeDasharray="6,4" opacity={0.7} />
            <polygon points="36,7 50,14 36,21" fill={GREEN} />
          </svg>
        </div>

        {/* RIGHT: Top 5 highlighted */}
        <div style={{ ...fade(1.0), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minWidth: "clamp(140px, 14vw, 190px)" }}>
          <DotGrid total={100} highlightCount={5} highlightColor={HIGHLIGHT} />
          <div style={{ marginTop: 14, textAlign: "center" }}>
            <div style={{ fontSize: "clamp(32px, 3.5vw, 50px)", fontWeight: 800, lineHeight: 1, color: HIGHLIGHT }}>Top 5</div>
            <div style={{ fontSize: 13, letterSpacing: 3, color: "rgba(255,255,255,0.42)", marginTop: 6 }}>BEST CANDIDATES</div>
          </div>
          <div style={{
            marginTop: 14, padding: "10px 14px", borderRadius: 10,
            background: `${HIGHLIGHT}15`, border: `1px solid ${HIGHLIGHT}50`,
            fontSize: "clamp(12px, 1vw, 14px)", color: HIGHLIGHT, textAlign: "center",
            fontWeight: 600,
          }}>
            ✓ Ranked shortlist<br />+ full report sent
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        ...fade(1.3),
        display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginTop: 22,
      }}>
        {[
          { v: "60→20", unit: "min", l: "Interview Time" },
          { v: "1000+", unit: "hrs", l: "Saved Per Month" },
          { v: "85%", unit: "", l: "Cost Reduction" },
          { v: "24/7", unit: "", l: "Always Screening" },
        ].map((s, i) => (
          <div key={i} style={{
            textAlign: "center", padding: "16px 10px",
            background: GREEN_DIM, borderRadius: 14,
            border: `1px solid ${GREEN}40`,
          }}>
            <div style={{ lineHeight: 1 }}>
              <span style={{ fontSize: "clamp(22px, 2.4vw, 34px)", fontWeight: 800, color: GREEN_LIGHT }}>{s.v}</span>
              {s.unit && <span style={{ fontSize: "clamp(13px, 1.2vw, 18px)", fontWeight: 700, color: GREEN, marginLeft: 3 }}>{s.unit}</span>}
            </div>
            <div style={{ fontSize: "clamp(13px, 1.2vw, 16px)", letterSpacing: 1, color: "rgba(255,255,255,0.6)", marginTop: 8, fontWeight: 400 }}>{s.l}</div>
          </div>
        ))}
        {/* CTA as 5th footer cell */}
        <CtaBlock />
      </div>

      {/* Reset button */}
      <button onClick={onReset} style={{
        position: "absolute", bottom: 28, right: 48,
        background: "transparent", border: `1px solid ${GREEN}55`,
        color: `${GREEN}80`, borderRadius: 10, padding: "8px 20px",
        fontSize: 12, letterSpacing: 3, cursor: "pointer", fontFamily: "inherit", fontWeight: 600,
      }}>↩ DRAW AGAIN</button>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Play:wght@400;700&display=swap');
        @keyframes starPop {
          from { transform: scale(0) rotate(-30deg); opacity: 0; }
          to   { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes ctaPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(85,158,74,0.0), 0 0 20px rgba(85,158,74,0.15); transform: scale(1); }
          50% { box-shadow: 0 0 0 14px rgba(85,158,74,0.0), 0 0 40px rgba(85,158,74,0.35); transform: scale(1.02); }
        }
        @keyframes ringPulse {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

// ── Doodle star SVG ──
function DoodleStar({ size = 220, color = GREEN, opacity = 0.12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ opacity, pointerEvents: "none" }}>
      <g fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Rough hand-drawn star path */}
        <path d="M100,18 C102,16 104,17 103,20 L115,62 C116,65 119,64 121,62 L158,38
                 C160,36 163,37 162,40 C161,42 159,45 157,47 L128,78
                 C126,80 127,83 130,83 L174,84
                 C177,84 178,87 176,89 L149,111
                 C147,113 147,116 149,118 L164,158
                 C165,161 163,163 161,162 L121,140
                 C119,139 117,140 116,143 L101,184
                 C100,187 98,187 97,184 L82,143
                 C81,140 79,139 77,140 L37,162
                 C35,163 33,161 34,158 L49,118
                 C51,116 51,113 49,111 L22,89
                 C20,87 21,84 24,84 L68,83
                 C71,83 72,80 70,78 L41,47
                 C39,45 37,42 36,40 C35,37 38,36 40,38 L77,62
                 C79,64 82,65 83,62 L95,20 C94,17 96,16 100,18 Z"
          strokeDasharray="5,3" />
        {/* Extra rough detail lines */}
        <path d="M100,22 L112,60 M100,22 L88,60" strokeWidth="1.5" opacity="0.5" />
        <path d="M159,38 L130,76 M159,38 L155,45" strokeWidth="1.5" opacity="0.5" />
        <path d="M174,84 L132,84 M174,84 L168,88" strokeWidth="1.5" opacity="0.5" />
        <path d="M163,160 L123,140 M163,160 L158,153" strokeWidth="1.5" opacity="0.5" />
        <path d="M35,160 L75,140 M35,160 L42,153" strokeWidth="1.5" opacity="0.5" />
        <path d="M24,84 L68,84 M24,84 L30,88" strokeWidth="1.5" opacity="0.5" />
        <path d="M39,38 L68,76 M39,38 L44,45" strokeWidth="1.5" opacity="0.5" />
        {/* Stars inside - small sparkle marks */}
        <circle cx="100" cy="100" r="2" fill={color} opacity="0.5" />
        <line x1="94" y1="100" x2="106" y2="100" strokeWidth="1" opacity="0.4" />
        <line x1="100" y1="94" x2="100" y2="106" strokeWidth="1" opacity="0.4" />
      </g>
    </svg>
  );
}

// ── Draw screen ──
export default function BetterVue() {
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState("draw");
  const drawing = useRef(false);
  const pts = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      canvas.width = r.width * dpr; canvas.height = r.height * dpr;
      canvas.getContext("2d").scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const getPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const src = e.touches?.[0] || e;
    return { x: src.clientX - r.left, y: src.clientY - r.top };
  };

  const onStart = (e) => {
    e.preventDefault();
    drawing.current = true; pts.current = [];
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width * 2, r.height * 2);
    ctx.beginPath(); ctx.strokeStyle = GREEN; ctx.lineWidth = 5;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = GREEN_LIGHT; ctx.shadowBlur = 22;
    const p = getPos(e); pts.current.push(p); ctx.moveTo(p.x, p.y);
  };

  const onMove = (e) => {
    e.preventDefault();
    if (!drawing.current) return;
    const p = getPos(e); pts.current.push(p);
    const ctx = canvasRef.current.getContext("2d");
    ctx.lineTo(p.x, p.y); ctx.stroke();
  };

  const onEnd = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (detectStar(pts.current)) {
      setPhase("success");
      setTimeout(() => setPhase("diagram"), 1800);
    } else {
      setPhase("retry");
      setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const r = canvas.getBoundingClientRect();
          canvas.getContext("2d").clearRect(0, 0, r.width * 2, r.height * 2);
        }
        setPhase("draw");
      }, 2400);
    }
  };

  const handleReset = () => {
    setPhase("draw");
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        const r = canvas.getBoundingClientRect();
        canvas.getContext("2d").clearRect(0, 0, r.width * 2, r.height * 2);
      }
    }, 50);
  };

  if (phase === "diagram") return <DiagramScreen onReset={handleReset} />;

  const borderCol = phase === "retry" ? "rgba(255,80,80,0.6)" : phase === "success" ? `${GREEN}cc` : `${GREEN}55`;

  return (
    <div style={{
      width: "100vw", height: "100vh", background: BLACK,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      fontFamily: "'Play', sans-serif", color: WHITE,
      position: "relative", overflow: "hidden",
    }}>
      {/* Grid */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        backgroundImage: `linear-gradient(${GREEN}12 1px, transparent 1px), linear-gradient(90deg, ${GREEN}12 1px, transparent 1px)`,
        backgroundSize: "56px 56px",
      }} />
      {/* Glow */}
      <div style={{
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
        width: "900px", height: "900px", pointerEvents: "none",
        background: `radial-gradient(circle, ${GREEN}18 0%, transparent 60%)`,
      }} />

      {/* Decorative doodle stars in corners */}
      <div style={{ position: "absolute", top: 20, left: 20 }}><DoodleStar size={180} opacity={0.1} /></div>
      <div style={{ position: "absolute", bottom: 20, right: 20 }}><DoodleStar size={140} opacity={0.08} /></div>

      {/* Logo */}
      <div style={{ fontSize: 13, letterSpacing: 8, color: GREEN, fontWeight: 700, marginBottom: 44, position: "relative" }}>
        BETTER VUE
      </div>

      {/* Headline */}
      <div style={{ textAlign: "center", marginBottom: 44, position: "relative" }}>
        <h1 style={{ fontSize: "clamp(36px, 5.5vw, 72px)", fontWeight: 800, margin: "0 0 16px", lineHeight: 1.05 }}>
          Great hires are <span style={{ color: GREEN }}>stars.</span>
        </h1>
        <p style={{ fontSize: "clamp(18px, 2vw, 26px)", color: "rgba(255,255,255,0.48)", margin: 0, lineHeight: 1.6 }}>
          Draw a star as clearly as you can<br />to find your perfect candidate.
        </p>
      </div>

      {/* Canvas */}
      <div style={{
        position: "relative",
        width: "min(560px, 80vw)", height: "min(400px, 42vh)",
        border: `2px dashed ${borderCol}`,
        borderRadius: 28, overflow: "hidden", cursor: "crosshair",
        transition: "border-color 0.35s, box-shadow 0.35s",
        background: "rgba(85,158,74,0.03)",
        boxShadow: phase === "success" ? `0 0 50px ${GREEN}30` : "none",
      }}>
        {/* Simple polygon star guide */}
        {phase === "draw" && (
          <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.28, pointerEvents: "none" }}
            viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
            <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35"
              fill="none" stroke={GREEN} strokeWidth="2.5" />
          </svg>
        )}

        <canvas ref={canvasRef}
          style={{ width: "100%", height: "100%", touchAction: "none", display: "block" }}
          onMouseDown={onStart} onMouseMove={onMove} onMouseUp={onEnd} onMouseLeave={onEnd}
          onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}
        />

        {phase === "success" && (
          <div style={{
            position: "absolute", inset: 0, background: `${GREEN}12`,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16,
          }}>
            <svg width={110} height={110} viewBox="0 0 100 100">
              <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35"
                fill="none" stroke="#6db862" strokeWidth="3" />
            </svg>
            <span style={{ fontSize: "clamp(18px, 2vw, 26px)", fontWeight: 700, color: WHITE }}>
              Perfect! Revealing results...
            </span>
          </div>
        )}

        {phase === "retry" && (
          <div style={{
            position: "absolute", inset: 0, background: "rgba(255,60,60,0.05)",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, textAlign: "center",
          }}>
            <span style={{ fontSize: 48 }}>✏️</span>
            <span style={{ fontSize: "clamp(16px, 1.8vw, 22px)", fontWeight: 700, color: "#ff9999" }}>
              Not quite a star — try again!
            </span>
            <span style={{ fontSize: "clamp(13px, 1.1vw, 16px)", color: "rgba(255,160,160,0.5)" }}>
              5 points · one continuous stroke
            </span>
          </div>
        )}
      </div>


      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Play:wght@400;700&display=swap');
        @keyframes starPop {
          from { transform: scale(0) rotate(-30deg); opacity: 0; }
          to   { transform: scale(1) rotate(0deg); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
