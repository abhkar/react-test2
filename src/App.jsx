import { useState, useEffect, useRef, useCallback } from "react";
import { getTodayStory, getNextMidnight } from "./stories";
import "./App.css";

const STORAGE_KEY = "daily-story-read-date";

function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState({});

  useEffect(() => {
    function calc() {
      const diff = targetDate - Date.now();
      if (diff <= 0) return { h: 0, m: 0, s: 0, total: 0 };
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      return { h, m, s, total: diff };
    }
    setTimeLeft(calc());
    const id = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  return timeLeft;
}

function AnimatedText({ text, active, onComplete }) {
  const [visibleWords, setVisibleWords] = useState(0);
  const words = text.split(" ");
  const timerRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    setVisibleWords(0);
    let i = 0;
    function step() {
      i++;
      setVisibleWords(i);
      if (i < words.length) {
        const delay = Math.random() * 30 + 18;
        timerRef.current = setTimeout(step, delay);
      } else {
        onComplete?.();
      }
    }
    timerRef.current = setTimeout(step, 120);
    return () => clearTimeout(timerRef.current);
  }, [active, text]);

  return (
    <span className="animated-text">
      {words.map((word, i) => (
        <span key={i} className={`word ${i < visibleWords ? "visible" : "hidden"}`}>
          {word}{" "}
        </span>
      ))}
    </span>
  );
}

function ProgressRing({ progress, size = 200, stroke = 10, color }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * Math.min(1, Math.max(0, progress));
  return (
    <svg width={size} height={size} className="progress-ring">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color || "currentColor"} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dasharray 0.8s ease" }}
      />
    </svg>
  );
}

function CountdownTimer({ nextMidnight }) {
  const { h, m, s, total } = useCountdown(nextMidnight);
  const progress = 1 - (total || 0) / 86400000;
  const pad = (n) => String(n ?? 0).padStart(2, "0");

  return (
    <div className="countdown-section">
      <div className="countdown-ring-wrap">
        <ProgressRing progress={progress} size={200} stroke={10} color="var(--accent)" />
        <div className="countdown-inner">
          <span className="countdown-label">next story</span>
          <div className="countdown-digits">
            <span className="digit-block">
              <span className="digit">{pad(h)}</span>
              <span className="digit-unit">h</span>
            </span>
            <span className="digit-sep">:</span>
            <span className="digit-block">
              <span className="digit">{pad(m)}</span>
              <span className="digit-unit">m</span>
            </span>
            <span className="digit-sep">:</span>
            <span className="digit-block">
              <span className="digit">{pad(s)}</span>
              <span className="digit-unit">s</span>
            </span>
          </div>
        </div>
      </div>
      <p className="countdown-msg">Come back tomorrow for a new story ✦</p>
    </div>
  );
}

function ParticleCanvas({ mood }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  const moodColors = {
    eerie: ["#4a90d9", "#7b68ee", "#20b2aa"],
    tense: ["#ff6b6b", "#ffa07a", "#ff4500"],
    wistful: ["#98d8c8", "#b8e0d2", "#7fb3a0"],
    tender: ["#ffb3ba", "#ffcdd2", "#f8bbd0"],
    hopeful: ["#a8e6cf", "#dcedc1", "#80cbc4"],
    quiet: ["#d4a574", "#c9a96e", "#b8860b"],
    triumphant: ["#4ecdc4", "#26c6da", "#00acc1"],
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const colors = moodColors[mood] || moodColors.quiet;

    const setSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setSize();

    const particles = Array.from({ length: 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 2.5 + 0.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.4 + 0.08,
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.round(p.alpha * 255).toString(16).padStart(2, "0");
        ctx.fill();
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      });
      animRef.current = requestAnimationFrame(draw);
    }
    draw();

    window.addEventListener("resize", setSize);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", setSize);
    };
  }, [mood]);

  return <canvas ref={canvasRef} className="particle-canvas" />;
}

function ReadingProgress({ total, current }) {
  return (
    <div className="reading-progress-dots">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`dot ${i < current ? "done" : ""} ${i === current ? "active" : ""}`} />
      ))}
    </div>
  );
}

function RippleButton({ onClick, className, style, children, disabled }) {
  const [ripples, setRipples] = useState([]);
  const idRef = useRef(0);

  const handleClick = (e) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = idRef.current++;
    setRipples((r) => [...r, { id, x, y }]);
    setTimeout(() => setRipples((r) => r.filter((rr) => rr.id !== id)), 700);
    onClick?.(e);
  };

  return (
    <button className={className} style={style} onClick={handleClick} disabled={disabled}>
      {ripples.map((r) => (
        <span key={r.id} className="ripple" style={{ left: r.x, top: r.y }} />
      ))}
      {children}
    </button>
  );
}

export default function App() {
  const story = getTodayStory();
  const nextMidnight = getNextMidnight();
  const paragraphs = story.text.trim().split(/\n\n+/);

  const todayStr = new Date().toDateString();
  const alreadyRead = localStorage.getItem(STORAGE_KEY) === todayStr;

  const [phase, setPhase] = useState(alreadyRead ? "done" : "landing");
  const [currentPara, setCurrentPara] = useState(0);
  const [paraAnimating, setParaAnimating] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const accentColors = {
    eerie: "#7b68ee", tense: "#ff6b6b", wistful: "#5bc8b8",
    tender: "#f4a7b9", hopeful: "#6ecf9e", quiet: "#c9956c", triumphant: "#4ecdc4",
  };
  const bgGradients = {
    eerie: "linear-gradient(135deg, #0d1b2a 0%, #1b263b 60%, #0a0e1a 100%)",
    tense: "linear-gradient(135deg, #1a0808 0%, #2d1010 60%, #0a0404 100%)",
    wistful: "linear-gradient(135deg, #071812 0%, #0f2b1e 60%, #030e09 100%)",
    tender: "linear-gradient(135deg, #1a0c10 0%, #2a1220 60%, #0d0608 100%)",
    hopeful: "linear-gradient(135deg, #071a0a 0%, #0d2b14 60%, #030e05 100%)",
    quiet: "linear-gradient(135deg, #1a1205 0%, #291e07 60%, #0d0a02 100%)",
    triumphant: "linear-gradient(135deg, #041418 0%, #072432 60%, #020a0e 100%)",
  };

  const accent = accentColors[story.mood] || "#7b68ee";
  const bg = bgGradients[story.mood] || bgGradients.quiet;

  function startReading() {
    setPhase("reading");
    setCurrentPara(0);
    setParaAnimating(true);
    setShowControls(false);
  }

  function handleParaComplete() {
    setParaAnimating(false);
    setShowControls(true);
  }

  function nextParagraph() {
    if (currentPara + 1 < paragraphs.length) {
      setShowControls(false);
      setCurrentPara((p) => p + 1);
      setParaAnimating(true);
    } else {
      localStorage.setItem(STORAGE_KEY, todayStr);
      setPhase("done");
    }
  }

  const wordCount = story.text.split(" ").length;
  const readMin = Math.ceil(wordCount / 200);
  const dateStr = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  return (
    <div className="app" style={{ background: bg, "--accent": accent }}>
      <ParticleCanvas mood={story.mood} />

      <div className="content">
        {phase === "landing" && (
          <div className="landing fade-in">
            <div className="day-badge">
              <span className="badge-dot" style={{ background: accent }} />
              Daily Story
              <span className="badge-sep">·</span>
              {dateStr}
            </div>

            <div className="story-cover">
              <div className="cover-glow" style={{ background: accent }} />
              <div className="cover-emoji" style={{ filter: `drop-shadow(0 0 24px ${accent}88)` }}>
                {story.emoji}
              </div>
              <div className="genre-pill" style={{ borderColor: `${accent}55`, color: accent }}>
                {story.genre}
              </div>
              <h1 className="story-title">{story.title}</h1>
              <p className="word-count-label">{wordCount} words · {readMin} min read</p>
            </div>

            <RippleButton className="start-btn" onClick={startReading} style={{ "--btn-accent": accent }}>
              <span className="btn-text">Begin Reading</span>
              <span className="btn-arrow">→</span>
            </RippleButton>

            <p className="landing-sub">A new story refreshes every day at midnight</p>
          </div>
        )}

        {phase === "reading" && (
          <div className="reading-view fade-in">
            <div className="reading-header">
              <div className="reading-title-small">
                <span>{story.emoji}</span>
                <span>{story.title}</span>
              </div>
              <ReadingProgress total={paragraphs.length} current={currentPara} />
              <div className="para-count" style={{ color: accent }}>
                {currentPara + 1} / {paragraphs.length}
              </div>
            </div>

            <div className="story-card" style={{ "--card-accent": accent }}>
              <div className="card-accent-bar" style={{ background: accent }} />
              <div className="story-text">
                <AnimatedText
                  key={currentPara}
                  text={paragraphs[currentPara]}
                  active={paraAnimating}
                  onComplete={handleParaComplete}
                />
              </div>
            </div>

            <div className={`reading-controls ${showControls ? "visible" : ""}`}>
              <button
                className="icon-btn"
                onClick={() => setBookmarked((b) => !b)}
                title={bookmarked ? "Remove bookmark" : "Bookmark"}
                style={{ color: bookmarked ? accent : undefined }}
              >
                {bookmarked ? "★" : "☆"}
              </button>

              <RippleButton
                className="next-btn"
                onClick={nextParagraph}
                disabled={!showControls}
                style={{ "--btn-accent": accent }}
              >
                <span className="btn-text">
                  {currentPara + 1 < paragraphs.length ? "Continue" : "Finish Story"}
                </span>
                <span className="btn-arrow">→</span>
              </RippleButton>

              <button className="icon-btn" title="Font size" style={{ opacity: 0.4, cursor: "default" }}>
                Aa
              </button>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="done-view fade-in">
            <div className="done-header">
              <div className="done-emoji" style={{ filter: `drop-shadow(0 0 40px ${accent}99)` }}>
                {story.emoji}
              </div>
              <div className="done-badge" style={{ color: accent, borderColor: `${accent}55` }}>
                ✓ Story Complete
              </div>
              <h2 className="done-story-name">"{story.title}"</h2>
            </div>

            <div className="reflection-card" style={{ "--card-accent": accent }}>
              <div className="card-accent-bar" style={{ background: accent }} />
              <p className="reflection-label">✦ Take a moment</p>
              <p className="reflection-text">
                What stayed with you? A word, an image, a feeling?
                Good stories don't end when you stop reading.
              </p>
            </div>

            <CountdownTimer nextMidnight={nextMidnight} />

            <div className="streak-row">
              <div className="streak-item" style={{ borderColor: `${accent}33` }}>
                <span className="streak-emoji">📖</span>
                <span className="streak-label">Read today</span>
              </div>
              <div className="streak-item" style={{ borderColor: `${accent}33` }}>
                <span className="streak-emoji">✦</span>
                <span className="streak-label">{story.genre}</span>
              </div>
              <div className="streak-item" style={{ borderColor: `${accent}33` }}>
                <span className="streak-emoji">⏱</span>
                <span className="streak-label">{readMin} min</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
