import { useState, useRef, useEffect, useMemo } from "react";

// ── Design tokens (from Figma) ──
const BG         = "#040D05";
const GREEN      = "#35A13E";
const GREEN_LT   = "#6EB863";
const GREEN_LIME = "#A3E635";
const WHITE      = "#FFFFFF";
const GRAY_SUB   = "#838383";
const GRAY_BODY  = "#D1D1D1";
const RED_TEXT   = "#CE8686";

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

// ── Shared: full-page grid ──
function GridBg() {
  return (
    <div style={{
      position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0,
      backgroundImage: `
        linear-gradient(rgba(53,161,62,0.13) 1px, transparent 1px),
        linear-gradient(90deg, rgba(53,161,62,0.13) 1px, transparent 1px)`,
      backgroundSize: "64px 64px",
    }} />
  );
}

// ── Shared: radial green glow ──
function CenterGlow({ top = "45%", size = "85vmin", opacity = 0.22 }) {
  return (
    <div style={{
      position: "absolute", top, left: "50%",
      transform: "translate(-50%, -50%)",
      width: size, height: size, pointerEvents: "none", zIndex: 0,
      background: `radial-gradient(ellipse, rgba(53,161,62,${opacity}) 0%, transparent 65%)`,
    }} />
  );
}

// ── T2 Footer Badge — exact Figma SVG shape ──
// SVG viewBox: 0 0 1536 135. Arch peak at y=0, flat at y=49, base at y=135.
function T2Badge() {
  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0,
      height: "clamp(68px, 7.5vh, 135px)",
      zIndex: 10, pointerEvents: "none",
    }}>
      {/* SVG: xMidYMax slice keeps the arch centered and properly sized at any width */}
      <svg width="100%" height="100%" viewBox="0 0 1536 135"
        preserveAspectRatio="xMidYMax slice" style={{ display: "block", position: "absolute", inset: 0 }}>
        <path d="M858.5 0C875.564 0 890.588 8.72438 899.362 21.9541L923.801 49H1536V136H0V49H612.198L636.637 21.9541C645.411 8.72412 660.436 6.04293e-07 677.5 0H858.5Z" fill="#35A13E"/>
      </svg>
      {/* Logo — centered, moved up slightly, 10% smaller */}
      <div style={{
        position: "absolute", top: "5%", bottom: "8%", left: "50%",
        transform: "translateX(-50%)",
        display: "flex", alignItems: "center", justifyContent: "center",
        pointerEvents: "auto",
      }}>
        <img src="/assets/logo-t2.png" alt="T2 Business Simplified"
          style={{ height: "58%", objectFit: "contain" }} />
      </div>
    </div>
  );
}

// ── Draw / Retry / Success Screen ──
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
    ctx.beginPath();
    ctx.strokeStyle = GREEN_LT;
    ctx.lineWidth = Math.max(2, r.width * 0.005); // ~0.5% of canvas width
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = GREEN_LT; ctx.shadowBlur = 15;
    const p = getPos(e); pts.current.push(p); ctx.moveTo(p.x, p.y);
  };

  const onMove = (e) => {
    e.preventDefault();
    if (!drawing.current) return;
    const p = getPos(e); pts.current.push(p);
    canvasRef.current.getContext("2d").lineTo(p.x, p.y);
    canvasRef.current.getContext("2d").stroke();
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

  const isRetry   = phase === "retry";
  const isSuccess = phase === "success";

  const borderColor = isRetry   ? "rgba(184,99,99,0.85)"
                    : isSuccess ? "rgba(110,184,99,0.95)"
                    :             "rgba(110,184,99,0.5)";

  const canvasBg    = isRetry   ? "rgba(161,53,53,0.16)"
                    : isSuccess ? "rgba(53,161,62,0.13)"
                    :             "rgba(53,161,62,0.03)";

  return (
    <div style={{
      width: "100vw", height: "100vh", background: BG,
      display: "flex", flexDirection: "column", alignItems: "center",
      fontFamily: "'Play', sans-serif", color: WHITE,
      position: "relative", overflow: "hidden",
      padding: "0 3.5vw", boxSizing: "border-box",
    }}>
      <GridBg />
      <CenterGlow />

      {/* 5vh top gap */}
      <div style={{ height: "5vh", flexShrink: 0 }} />

      {/* Logo — 5vh */}
      <div style={{ height: "5vh", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", zIndex: 1 }}>
        <img src="/assets/logo-bv.png" alt="BetterVue"
          style={{ height: "100%", objectFit: "contain" }} />
      </div>

      {/* 2vh gap */}
      <div style={{ height: "2vh", flexShrink: 0 }} />

      {/* Hero text — 8vh */}
      <div style={{ height: "8vh", flexShrink: 0, textAlign: "center", position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <h1 style={{ fontSize: "3.8vw", fontWeight: 700, margin: "0 0 0.8vh", lineHeight: 1.1 }}>
          Great hires are <span style={{ color: GREEN }}>stars.</span>
        </h1>
        <p style={{ fontSize: "1.4vw", color: GRAY_SUB, margin: 0, lineHeight: 1.5, fontWeight: 400 }}>
          Draw a star as clearly as you can to find your perfect candidate.
        </p>
      </div>

      {/* 3vh gap */}
      <div style={{ height: "3vh", flexShrink: 0 }} />

      {/* Drawing canvas — 47vh (logo+gaps+text+canvas = 70vh total) */}
      <div style={{
        position: "relative", zIndex: 1,
        width: "min(860px, 86vw)",
        height: "47vh",
        flexShrink: 0,
        border: `1px dashed ${borderColor}`,
        borderRadius: 20, overflow: "hidden", cursor: "crosshair",
        transition: "border-color 0.3s",
        boxShadow: isSuccess ? `0 0 70px rgba(53,161,62,0.45), inset 0 0 50px rgba(53,161,62,0.12)` : "none",
        backgroundImage: `
          linear-gradient(rgba(53,161,62,0.07) 1px, transparent 1px),
          linear-gradient(90deg, rgba(53,161,62,0.07) 1px, transparent 1px)`,
        backgroundSize: "64px 64px",
        backgroundColor: canvasBg,
      }}>
        {/* Faint star guide — default state */}
        {phase === "draw" && (
          <svg width="100%" height="100%" viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.22 }}>
            <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35"
              fill="none" stroke={GREEN_LT} strokeWidth="2.5" />
          </svg>
        )}

        <canvas ref={canvasRef}
          style={{ width: "100%", height: "100%", display: "block", touchAction: "none", position: "relative", zIndex: 1 }}
          onMouseDown={onStart} onMouseMove={onMove} onMouseUp={onEnd} onMouseLeave={onEnd}
          onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}
        />

        {isRetry && (
          <div style={{
            position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between",
            padding: "clamp(18px,3vh,36px) 20px",
          }}>
            <span style={{ fontSize: "clamp(14px,2vw,40px)", fontWeight: 700, color: RED_TEXT }}>
              Not quiet a star try again
            </span>
            <span style={{ fontSize: "clamp(11px,1.1vw,24px)", color: RED_TEXT, opacity: 0.75 }}>
              5 points - one continuos stroke
            </span>
          </div>
        )}

        {isSuccess && (
          <div style={{
            position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start",
            padding: "clamp(18px,3vh,36px) 20px",
          }}>
            <span style={{ fontSize: "clamp(14px,2vw,40px)", fontWeight: 700, color: WHITE }}>
              Perfect! Revealing results...
            </span>
          </div>
        )}
      </div>

      {/* T2 Footer — real Figma asset */}
      <T2Badge />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Play:wght@400;700&display=swap');
      `}</style>
    </div>
  );
}

// ── Dot grid ──
function DotGrid({ total = 100, highlightIndices = [], glowCount = 0, visibleCount = 100 }) {
  const glowingSet = useMemo(() => new Set(highlightIndices.slice(0, glowCount)), [highlightIndices, glowCount]);
  const latestIdx = glowCount > 0 ? highlightIndices[glowCount - 1] : -1;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 5 }}>
      {Array.from({ length: total }).map((_, i) => {
        const visible = i < visibleCount;
        const hi = glowingSet.has(i);
        const isLatest = hi && i === latestIdx;
        return (
          <div key={i} style={{
            width: "0.5vw", height: "0.5vw", borderRadius: "50%",
            opacity: visible ? 1 : 0,
            transition: "opacity 0.04s ease",
            background: hi ? GREEN_LIME : "rgba(53,161,62,0.38)",
            boxShadow: hi ? `0 0 5px ${GREEN_LIME}` : "none",
            animation: isLatest ? "dotPulse 0.55s ease-out" : "none",
          }} />
        );
      })}
    </div>
  );
}

// ── Main / Diagram page ──
function DiagramScreen({ onReset }) {
  const [animStep, setAnimStep] = useState(0);
  const [leftDotCount, setLeftDotCount] = useState(0);
  const [rightDotCount, setRightDotCount] = useState(0);
  const [rightGlowCount, setRightGlowCount] = useState(0);
  const leftDotsStarted = useRef(false);
  const rightDotsStarted = useRef(false);
  const rightGlowStarted = useRef(false);
  const leftDotsIv = useRef(null);
  const rightDotsIv = useRef(null);
  const rightGlowIv = useRef(null);

  // Random indices for the 5 highlighted right-cluster dots
  const rightHighlightIndices = useMemo(() => {
    const idx = Array.from({ length: 100 }, (_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx.slice(0, 5);
  }, []);

  // Step sequence delays (ms between steps)
  // step 1=logo, 2=desc, 3=applicants, 4=leftDots, 5=arrowLeft,
  // 6=aiBox, 7-11=cards 0-4, 12=arrowRight, 13=rightDotsAppear,
  // 14=top5, 15=rightDotsGlow, 16=ranked, 17=interview, 18=bottomCards(all)
  useEffect(() => {
    const delays = [100,400,2000,800,800,1000,1800,1800,1800,1800,1800,800,1500,1500,1000,1200,2000,2500];
    let acc = 0;
    const timers = delays.map((d, i) => { acc += d; return setTimeout(() => setAnimStep(i + 1), acc); });
    return () => timers.forEach(clearTimeout);
  }, []);

  // Left dots: appear one by one
  useEffect(() => {
    if (animStep >= 4 && !leftDotsStarted.current) {
      leftDotsStarted.current = true;
      let count = 0;
      leftDotsIv.current = setInterval(() => {
        count++; setLeftDotCount(count);
        if (count >= 100) clearInterval(leftDotsIv.current);
      }, 15);
    }
  }, [animStep]);

  // Right dots: appear one by one
  useEffect(() => {
    if (animStep >= 13 && !rightDotsStarted.current) {
      rightDotsStarted.current = true;
      let count = 0;
      rightDotsIv.current = setInterval(() => {
        count++; setRightDotCount(count);
        if (count >= 100) clearInterval(rightDotsIv.current);
      }, 10);
    }
  }, [animStep]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (leftDotsIv.current) clearInterval(leftDotsIv.current);
      if (rightDotsIv.current) clearInterval(rightDotsIv.current);
      if (rightGlowIv.current) clearInterval(rightGlowIv.current);
    };
  }, []);

  // Right dots: glow one by one with pulse
  useEffect(() => {
    if (animStep >= 15 && !rightGlowStarted.current) {
      rightGlowStarted.current = true;
      let count = 0;
      rightGlowIv.current = setInterval(() => {
        count++; setRightGlowCount(count);
        if (count >= 5) clearInterval(rightGlowIv.current);
      }, 280);
    }
  }, [animStep]);

  const S = animStep;
  const BOUNCE = "cubic-bezier(0.34, 1.56, 0.64, 1)";
  const anim = (visible) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0) scale(1)" : "translateY(18px) scale(0.92)",
    transition: `opacity 0.55s ease, transform 0.6s ${BOUNCE}`,
  });
  const animPop = (visible) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "scale(1)" : "scale(0.65)",
    transition: `opacity 0.5s ease, transform 0.55s ${BOUNCE}`,
  });
  const animX = (visible) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateX(0)" : "translateX(-22px)",
    transition: `opacity 0.45s ease, transform 0.5s ${BOUNCE}`,
  });
  const animArrow = (visible) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateX(0) scaleX(1)" : "translateX(-40px) scaleX(0.3)",
    transition: `opacity 0.4s ease, transform 0.5s ${BOUNCE}`,
    transformOrigin: "left center",
  });

  const steps = [
    { img: "/assets/step-1.png", label: "AI writes Job Description",    sub: "Smart job description generated in seconds" },
    { img: "/assets/step-2.png", label: "Candidate gets interview link", sub: "Apply and start the interview immediately" },
    { img: "/assets/step-3.png", label: "CV Analysis",                   sub: "Every resume parsed, read and scored automatically" },
    { img: "/assets/step-4.png", label: "AI Interview",                  sub: "Text and voice input · Arabic and English · 24/7" },
    { img: "/assets/step-5.png", label: "Score, Rank & Report",          sub: "Objective ranking with zero human bias" },
  ];

  const Arrow = () => (
    <svg width={44} height={20} viewBox="0 0 44 20" style={{ flexShrink: 0 }}>
      <line x1="0" y1="10" x2="30" y2="10" stroke={GREEN_LT} strokeWidth="2.5" strokeDasharray="4,3" />
      <polygon points="30,4 44,10 30,16" fill={GREEN_LT} />
    </svg>
  );

  return (
    <div style={{
      width: "100vw", height: "100vh", background: BG,
      fontFamily: "'Play', sans-serif", color: WHITE,
      position: "relative", overflow: "hidden",
      display: "flex", flexDirection: "column",
      padding: "0 3.5vw", boxSizing: "border-box",
    }}>
      <GridBg />
      <CenterGlow top="45%" size="110vmin" opacity={0.15} />

      {/* 10vh top gap */}
      <div style={{ height: "10vh", flexShrink: 0 }} />

      {/* ── Header row — 10vh ── */}
      <div style={{ height: "10vh", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, position: "relative", zIndex: 1 }}>
        {/* Logo + headline */}
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div style={{ ...animPop(S >= 1), display: "flex", alignItems: "center", gap: "1.2vw", marginBottom: "0.6vh" }}>
            <img src="/assets/logo-bv.png" alt="BetterVue" style={{ height: "4vh", objectFit: "contain" }} />
            <span style={{ fontSize: "2.8vw", fontWeight: 700, color: WHITE, lineHeight: 1 }}>BetterVue</span>
          </div>
          <h2 style={{ ...animX(S >= 2), fontSize: "1.6vw", fontWeight: 700, margin: 0, lineHeight: 1.2 }}>
            From hundreds of applicants to your{" "}
            <span style={{ color: GREEN }}>perfect hire</span>{" "}
            — in minutes.
          </h2>
        </div>

        {/* Interview time badge */}
        <div style={{
          ...animPop(S >= 17),
          border: `1px solid rgba(53,161,62,0.5)`, borderRadius: 14,
          padding: "1vh 1.6vw", height: "100%", boxSizing: "border-box",
          background: "rgba(53,161,62,0.18)", flexShrink: 0,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          boxShadow: "0 0 24px rgba(53,161,62,0.18)",
        }}>
          <div style={{ fontSize: "1vw", color: GREEN_LT, letterSpacing: "0.28em", marginBottom: "0.5vh", textAlign: "center" }}>INTERVIEW TIME</div>
          <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2.2vw", fontWeight: 400, color: "#787878" }}>60 min</div>
              <div style={{ fontSize: "0.7vw", color: "#787878", letterSpacing: "0.28em" }}>BEFORE</div>
            </div>
            <div style={{ fontSize: "1.6vw", color: WHITE }}>→</div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2.6vw", fontWeight: 700, color: GREEN_LIME }}>20 min</div>
              <div style={{ fontSize: "0.7vw", color: GREEN, letterSpacing: "0.28em" }}>WITH BETTERVUE</div>
            </div>
          </div>
        </div>
      </div>

      {/* 5vh gap */}
      <div style={{ height: "5vh", flexShrink: 0 }} />

      {/* ── Main row — 30vh ── */}
      <div style={{ height: "30vh", flexShrink: 0, display: "flex", alignItems: "center", gap: "1.5vw", position: "relative", zIndex: 1 }}>

        {/* 100+ Applicants */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, height: "100%", justifyContent: "center", gap: "1vh" }}>
          <div style={{ ...anim(S >= 3), textAlign: "center" }}>
            <div style={{ fontSize: "3.2vw", fontWeight: 700 }}>100+</div>
            <div style={{ fontSize: "0.9vw", color: GRAY_BODY, letterSpacing: "0.3em", marginTop: 2 }}>APPLICANTS</div>
          </div>
          <div style={{ margin: "0 auto" }}><DotGrid total={100} visibleCount={leftDotCount} /></div>
        </div>

        <div style={{ ...animArrow(S >= 5), marginTop: "3vh" }}><Arrow /></div>

        {/* AI Engine box */}
        <div style={{
          ...anim(S >= 6),
          flex: 1, minWidth: 0, height: "100%",
          border: `1px solid rgba(53,161,62,0.4)`, borderRadius: 16,
          background: "rgba(3,14,4,0.96)",
          position: "relative", overflow: "hidden",
          boxShadow: `0 0 50px rgba(53,161,62,0.1), inset 0 1px 0 rgba(53,161,62,0.2)`,
          display: "flex", flexDirection: "column",
          padding: "1vh 1.4vw", boxSizing: "border-box", gap: "0.5vh",
        }}>
          <div style={{ position: "absolute", top: 0, left: "20%", right: "20%", height: 1, background: `linear-gradient(90deg, transparent, ${GREEN}, transparent)` }} />
          <div style={{ fontSize: "0.85vw", fontWeight: 700, color: GREEN_LT, letterSpacing: "0.28em", textAlign: "center", flexShrink: 0 }}>BETTERVUE AI AGENT</div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.4vh", flex: 1, minHeight: 0 }}>
            {steps.map((s, i) => (
              <div key={i} style={{
                ...animX(S >= 7 + i),
                position: "relative", flex: 1, minHeight: 0,
                border: `1px solid rgba(53,161,62,0.22)`,
                borderRadius: 8, overflow: "hidden",
              }}>
                <img src={s.img} alt="" style={{ position: "absolute", left: 0, top: 0, width: "30%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, rgba(4,13,5,0.1) 0%, rgba(4,13,5,0.85) 22%, rgba(4,13,5,0.97) 32%, rgba(4,13,5,0.97) 100%)", pointerEvents: "none" }} />
                <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", height: "100%", padding: "0.4vh 0.8vw" }}>
                  <div style={{ width: "28%", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "0.9vw", fontWeight: 700, color: GREEN_LT, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.label}</div>
                    <div style={{ fontSize: "0.78vw", color: GRAY_BODY, fontWeight: 700, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.sub}</div>
                  </div>
                  <div style={{ width: "2vw", height: "2vw", borderRadius: "50%", flexShrink: 0, marginLeft: "0.6vw", background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8vw", fontWeight: 700, color: WHITE }}>0{i + 1}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ ...animArrow(S >= 12), marginTop: "3vh" }}><Arrow /></div>

        {/* Top 5 */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, height: "100%", justifyContent: "center", gap: "1vh" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1vh", marginTop: "3vh" }}>
            <div style={{ ...animPop(S >= 14), textAlign: "center" }}>
              <div style={{ fontSize: "3.2vw", fontWeight: 700, color: GREEN_LIME }}>Top 5</div>
              <div style={{ fontSize: "0.9vw", color: GRAY_BODY, letterSpacing: "0.3em", marginTop: 2 }}>CANDIDATES</div>
            </div>
            <div style={{ margin: "0 auto" }}><DotGrid total={100} highlightIndices={rightHighlightIndices} glowCount={rightGlowCount} visibleCount={rightDotCount} /></div>
            <div style={{ ...anim(S >= 16), padding: "0.6vh 0.9vw", borderRadius: 8, textAlign: "center", background: "rgba(163,230,53,0.1)", border: `1px solid rgba(163,230,53,0.45)`, fontSize: "0.85vw", color: GREEN_LIME, fontWeight: 700 }}>
              ✓ RANKED SHORTLIST<br />+ FULL REPORT SENT
            </div>
          </div>
        </div>
      </div>

      {/* 5vh gap */}
      <div style={{ height: "5vh", flexShrink: 0 }} />

      {/* ── Stats row — 10vh ── */}
      <div style={{ height: "10vh", flexShrink: 0, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.9vw", position: "relative", zIndex: 1 }}>
        {[
          { v: "85%",   unit: "",    l: "COST REDUCTION" },
          { v: "1000+", unit: "hrs", l: "SAVED PER MONTH" },
          { v: "24/7",  unit: "",    l: "ALWAYS SCREENING" },
        ].map((s, i) => (
          <div key={i} style={{
            animation: S >= 18 ? `floatUp 0.65s cubic-bezier(0.34,1.56,0.64,1) ${i * 160}ms both` : "none",
            opacity: S >= 18 ? undefined : 0,
            textAlign: "center", background: "rgba(53,161,62,0.18)", borderRadius: 12,
            border: `1px solid rgba(53,161,62,0.5)`,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 24px rgba(53,161,62,0.18)",
          }}>
            <div><span style={{ fontSize: "3vw", fontWeight: 700, color: GREEN_LT }}>{s.v}</span>{s.unit && <span style={{ fontSize: "1.4vw", fontWeight: 700, color: GREEN_LT }}>{s.unit}</span>}</div>
            <div style={{ fontSize: "0.8vw", color: GRAY_BODY, letterSpacing: "0.28em", marginTop: 3 }}>{s.l}</div>
          </div>
        ))}
        {/* Interested card */}
        <div style={{
          animation: S >= 18
            ? `floatUp 0.65s cubic-bezier(0.34,1.56,0.64,1) 480ms both, interestedPulse 2.5s ease-in-out 1.2s infinite`
            : "none",
          opacity: S >= 18 ? undefined : 0,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: "0.6vh", background: "rgba(53,161,62,0.18)", borderRadius: 12,
          border: `1px solid rgba(163,230,53,0.7)`,
          boxShadow: "0 0 24px rgba(53,161,62,0.18)",
        }}>
          <img src="/assets/qr-code.png" alt="QR Code" style={{ width: "3.2vw", height: "3.2vw", objectFit: "contain", borderRadius: 4 }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.4vw", fontWeight: 700, color: WHITE }}>Interested?</div>
            <div style={{ fontSize: "0.75vw", color: GRAY_BODY, letterSpacing: "0.15em", fontWeight: 700, lineHeight: 1.4 }}>Scan and we'll get<br />you on board</div>
          </div>
        </div>
      </div>

      {/* Draw again — sits above footer */}
      <button onClick={onReset} style={{
        position: "absolute", bottom: "12vh", right: "3.5vw",
        background: "transparent", border: `1px solid rgba(53,161,62,0.4)`,
        color: "rgba(110,184,99,0.7)", borderRadius: 8, padding: "5px 14px",
        fontSize: 10, letterSpacing: 3, cursor: "pointer",
        fontFamily: "inherit", fontWeight: 600, zIndex: 10,
      }}>↩ DRAW AGAIN</button>

      <T2Badge />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Play:wght@400;700&display=swap');
        @keyframes dotPulse {
          0%   { transform: scale(1);   box-shadow: 0 0 5px rgba(163,230,53,0.8); }
          35%  { transform: scale(2.4); box-shadow: 0 0 10px 4px rgba(163,230,53,1), 0 0 22px 8px rgba(163,230,53,0.45); }
          100% { transform: scale(1);   box-shadow: 0 0 5px rgba(163,230,53,0.8); }
        }
        @keyframes floatUp {
          from { opacity: 0; transform: translateY(26px) scale(0.93); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes interestedPulse {
          0%, 100% { box-shadow: 0 0 18px rgba(163,230,53,0.12); border-color: rgba(163,230,53,0.55); }
          50%       { box-shadow: 0 0 32px rgba(163,230,53,0.38), 0 0 55px rgba(163,230,53,0.15); border-color: rgba(163,230,53,0.85); }
        }
      `}</style>
    </div>
  );
}
