import { useCallback, useEffect, lazy, Suspense, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Volume2, VolumeX, Share2 } from "lucide-react";
import Confetti from "./components/Confetti";
import HeightComparison from "./components/HeightComparison";
import Hero from "./sections/Hero";
import CaseFile from "./sections/CaseFile";
import CakeSection from "./sections/CakeSection";
import LetterSection from "./sections/LetterSection";
import FinalSection from "./sections/FinalSection";
import { isSoundMuted, playClick, toggleSoundMuted } from "./utils/sound";
import { SCORE_KEYS, loadNumber } from "./utils/storage";
import { usePersistentState } from "./hooks/usePersistentState";

// The two games and the certificate are well below the fold and only needed
// once the reader gets there, so they ship as separate chunks. The skeleton
// reserves their space, which keeps the layout from jumping when they land.
const SkyRise = lazy(() => import("./components/SkyRise"));
const HeightGame = lazy(() => import("./components/HeightGame"));

const CONFETTI_DURATION_MS = 4500;

/** Placeholder shown while a game chunk loads; matches the arena's footprint. */
function ChunkSkeleton() {
  return <div className="chunk-skeleton" aria-busy="true" />;
}

/** Section IDs and their labels for the topbar navigation. */
const SECTIONS = [
  { id: "top", label: "Hero" },
  { id: "case-file", label: "Case File" },
  { id: "sky-rise", label: "Sky Rise" },
  { id: "cake", label: "Cake" },
  { id: "game-zone", label: "Play Zone" },
  { id: "height-comp", label: "Height" },
  { id: "letter", label: "Letter" },
  { id: "final", label: "Final" },
];

/** Which section the viewport is currently in — drives the active nav link. */
function useActiveSection() {
  const [activeId, setActiveId] = useState("top");
  const observerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            return;
          }
        }
      },
      { rootMargin: "-80px 0px -66% 0px" }
    );
    observerRef.current = observer;
    for (const { id } of SECTIONS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return activeId;
}

/** Adds .scrolled to the topbar once the page moves down, so the shadow appears. */
function useTopbarShadow(topbarRef) {
  useEffect(() => {
    const onScroll = () => {
      if (topbarRef.current) {
        topbarRef.current.classList.toggle("scrolled", window.scrollY > 10);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [topbarRef]);
}

/** Birthday countdown: "X days Y hours Z minutes until Jyoti's birthday!" */
function BirthdayCountdown() {
  const [timeLeft, setTimeLeft] = useState(() => {
    const now = new Date();
    const target = new Date(now.getFullYear(), 5, 19); // June 19
    if (target < now) target.setFullYear(target.getFullYear() + 1);
    return Math.max(0, target.getTime() - now.getTime());
  });

  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      const target = new Date(now.getFullYear(), 5, 19);
      if (target < now) target.setFullYear(target.getFullYear() + 1);
      const ms = Math.max(0, target.getTime() - now.getTime());
      setTimeLeft(ms);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (timeLeft === 0) return <span className="countdown birthday-today">🎂 IT'S JYOTI'S BIRTHDAY! 🎂</span>;

  const days = Math.floor(timeLeft / 86_400_000);
  const hours = Math.floor((timeLeft % 86_400_000) / 3_600_000);
  const minutes = Math.floor((timeLeft % 3_600_000) / 60_000);

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);

  return <span className="countdown">{parts.join(" ")} until Jyoti's birthday!</span>;
}

/**
 * App shell: the sticky-free topbar, reading progress, confetti layer and the
 * composition of every section.
 *
 * State lives here only when more than one section needs it (the results that
 * feed the certificate, the height both the comparison and the certificate
 * read, the sound toggle, and the shared confetti celebration). Everything
 * else — the roast counter, the cake, the letter — stays inside its section.
 */
export default function App() {
  const [confetti, setConfetti] = useState(false);
  // Start from the saved bests so the certificate is not blank after a reload.
  const [skyRiseResult, setSkyRiseResult] = useState(() => ({
    score: loadNumber(SCORE_KEYS.skyRiseScore),
    popped: loadNumber(SCORE_KEYS.skyRisePopped),
  }));
  const [jumpResult, setJumpResult] = useState(() => ({
    score: loadNumber(SCORE_KEYS.jumpScore),
    stars: loadNumber(SCORE_KEYS.jumpStars),
  }));
  // The certificate prints this as "Verified Height", so it must survive a
  // reload like every other stat.
  const [jyotiHeightCm, setJyotiHeightCm] = usePersistentState(SCORE_KEYS.heightCm, 150);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const confettiTimerRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
    };
  }, []);

  /**
   * Fire a confetti burst; repeated calls restart the timer, never stack.
   *
   * Memoised because every section that celebrates takes it as a prop — without
   * this, dragging the height slider would re-render the whole page (the slider
   * value lives here for the certificate).
   */
  const celebrate = useCallback(() => {
    setConfetti(true);
    if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
    confettiTimerRef.current = window.setTimeout(() => setConfetti(false), CONFETTI_DURATION_MS);
  }, []);

  // Stable so the memoised games below never re-render because of a parent
  // update they do not care about.
  const handleSkyRiseEnd = useCallback(
    (score, popped) => {
      setSkyRiseResult({ score, popped });
      if (score > 0) celebrate();
    },
    [celebrate]
  );

  const handleJumpComplete = useCallback(
    (score, stars) => {
      setJumpResult({ score, stars });
      if (score > 0) celebrate();
    },
    [celebrate]
  );

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMuted();
    setMuted(nextMuted);
    if (!nextMuted) playClick();
  };

  const topbarRef = useRef(null);
  useTopbarShadow(topbarRef);
  const activeSection = useActiveSection();

  return (
    <div className="site-shell">
      <motion.div className="reading-progress" style={{ width: progress }} aria-hidden="true" />
      <Confetti active={confetti} />

      {/* A banner landmark with section navigation. */}
      <header className="topbar" ref={topbarRef}>
        <a className="brand" href="#top">
          JYOTI<span>.EXE</span>
        </a>
        <nav className="topbar-nav" aria-label="Case file sections">
          {SECTIONS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className={activeSection === id ? "active" : ""}
              aria-current={activeSection === id ? "location" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          <span className="classified">
            <i /> CLASSIFIED BIRTHDAY FILE
          </span>
          <BirthdayCountdown />
          <button
            type="button"
            className={`sound-toggle ${muted ? "" : "sound-on"}`}
            onClick={handleToggleSound}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            title={muted ? "Sound muted (tap to unmute)" : "Sound on (tap to mute)"}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      <main>
        <Hero celebrate={celebrate} />

        {/* Decorative marquee: the same line four times over, and the page
            already opens with "HAPPY BIRTHDAY, JYOTI." — hidden from AT so it
            is not read out four times. */}
        <section className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i}>
                HAPPY BIRTHDAY JYOTI ✳ CERTIFIED DRAMA QUEEN ✳ SMALL PACKAGE, BIG PROBLEMS ✳ WE LOVE
                YOU ANYWAY ✳
              </span>
            ))}
          </div>
        </section>

        <CaseFile />

        <section className="game-section section-pad" id="sky-rise">
          <div className="section-kicker">02 / SKY RISE</div>
          <div className="section-heading-row">
            <h2>
              SKY RISE
              <br />
              <em>BALLOON BLITZ</em>
            </h2>
            <p>
              Birthday balloons escape the stratosphere once a year. Catch them. Smash your score.
            </p>
          </div>
          <Suspense fallback={<ChunkSkeleton />}>
            <SkyRise onGameEnd={handleSkyRiseEnd} />
          </Suspense>
        </section>

        <CakeSection celebrate={celebrate} />

        <section className="game-section section-pad" id="game-zone">
          <div className="section-kicker">04 / PLAY ZONE</div>
          <div className="section-heading-row">
            <h2>REACH THE TOP SHELF</h2>
            <p>Charge your jump and collect the stars, shorty.</p>
          </div>
          <Suspense fallback={<ChunkSkeleton />}>
            <HeightGame onComplete={handleJumpComplete} />
          </Suspense>
        </section>

        <section className="height-comparison section-pad" id="height-comp">
          <div className="section-kicker">05 / HEIGHT ANALYSIS</div>
          <div className="section-heading-row">
            <h2>HEIGHT COMPARISON</h2>
            <p>See how Jyoti measures up</p>
          </div>
          <HeightComparison heightCm={jyotiHeightCm} onHeightChange={setJyotiHeightCm} />
        </section>

        <LetterSection />

        <FinalSection
          celebrate={celebrate}
          skyRiseResult={skyRiseResult}
          jumpResult={jumpResult}
          heightCm={jyotiHeightCm}
        />
      </main>

      <footer>
        <span>JYOTI.EXE © BIRTHDAY EDITION</span>
        <span>NO HEIGHT WAS ADDED IN THE MAKING OF THIS WEBSITE.</span>
      </footer>
    </div>
  );
}
