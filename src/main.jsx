import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import gsap from "gsap";
import { ArrowDown, ArrowUpRight, Heart, Volume2, VolumeX, Sparkles, X, PartyPopper } from "lucide-react";
import "./style.css";
import HeightGame from "./components/HeightGame";
import HeightComparison from "./components/HeightComparison";
import CertificateGenerator from "./components/CertificateGenerator";
import SkyRise from "./components/SkyRise";

// Simple audio manager for user gesture-bound sounds
// Uses preloaded Audio elements; gracefully falls back if sounds unavailable
const soundPool = {
  // Preloaded audio elements (created after first user gesture)
  elements: {},
  
  init: () => {
    // Create audio elements that can be played after user gesture
    const soundNames = ['jump', 'collect', 'success', 'cake', 'roast', 'button'];
    soundNames.forEach(name => {
      const audio = new Audio(`/sounds/${name}.wav`);
      audio.preload = 'auto';
      soundPool.elements[name] = audio;
    });
  },
  
  play: (name) => {
    const audio = soundPool.elements[name];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {}); // gracefully handle autoplay block
    }
  },
};

const floaties = ["✦", "♡", "✧", "★", "✿", "♥"];

function Confetti({ active }) {
  if (!active) return null;
  return <div className="confetti-layer" aria-hidden="true">
    {Array.from({ length: 75 }).map((_, i) => <i key={i} style={{
      left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * .8}s`,
      animationDuration: `${2.4 + Math.random() * 2}s`,
      background: ["#ff6b9a", "#ffd166", "#9b8cff", "#72d6c2", "#ff9f68"][i % 5],
      transform: `rotate(${Math.random() * 360}deg)`
    }} />)}
  </div>;
}

function App() {
  const [opened, setOpened] = useState(false);
  const [roastCount, setRoastCount] = useState(0);
  const [cakeLit, setCakeLit] = useState(true);
  const [letterOpen, setLetterOpen] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [skyRiseResult, setSkyRiseResult] = useState({ score: 0, popped: 0 });
  const [muted, setMuted] = useState(true);
  const heroRef = useRef(null);
  const titleRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useEffect(() => {
    if (opened && titleRef.current) {
      gsap.fromTo(titleRef.current, { y: 35, opacity: 0, rotate: -3 }, {
        y: 0, opacity: 1, rotate: 0, duration: 1, ease: "elastic.out(1, .65)"
      });
    }
  }, [opened]);

  const celebrate = () => {
    setConfetti(true);
    window.setTimeout(() => setConfetti(false), 4500);
  };

  const roasts = [
    "Height: pocket edition. Attitude: IMAX experience.",
    "She doesn't enter a room. Her drama arrives 10 minutes before her.",
    "If overthinking burned calories, she'd be a fitness icon.",
    "Small in height, unlimited in complaints. Truly premium packaging.",
    "Her mood has more plot twists than a thriller series.",
    "Can reach the stars emotionally. The top shelf? Negotiable."
  ];

  return <div className="site-shell">
    <motion.div className="reading-progress" style={{ width: progress }} />
    <Confetti active={confetti} />

    <nav className="topbar">
      <a className="brand" href="#top">JYOTI<span>.EXE</span></a>
      <div className="nav-right"><span className="classified"><i /> CLASSIFIED BIRTHDAY FILE</span>
        <button className="sound-toggle" onClick={() => setMuted(!muted)} aria-label="Toggle sound">{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>
      </div>
    </nav>

    <main>
      <section className="hero section-pad" id="top" ref={heroRef}>
        <div className="hero-grid">
          <div className="hero-copy">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="eyebrow"><span className="eyebrow-dot" /> AN OFFICIAL INVESTIGATION · EST. HER BIRTHDAY</motion.div>
            <h1 ref={titleRef}>HAPPY BIRTHDAY,<br/><em>JYOTI.</em></h1>
            <motion.p className="hero-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .65 }}>
              A tiny human. A gigantic personality. <strong>An unnecessarily dramatic amount of love.</strong>
            </motion.p>
            <div className="hero-actions">
              <button className="primary-btn" onClick={() => { setOpened(true); celebrate(); }}>
                {opened ? "THE CHAOS IS UNLOCKED" : "UNLOCK THE CHAOS"} <ArrowUpRight size={17}/>
              </button>
              <a href="#case-file" className="text-link">VIEW HER CASE FILE <ArrowDown size={14}/></a>
            </div>
            <div className="hero-footnote"><span>⚠</span> Warning: contains friendly insults and suspicious affection.</div>
          </div>
          <motion.div className="hero-art" initial={{ opacity: 0, scale: .88, rotate: 4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 90, delay: .25 }}>
            <div className="art-sticker sticker-top">100% DRAMA</div>
            <div className="portrait-frame">
              <div className="portrait-placeholder">
                <span className="portrait-emoji">🎀</span>
                <span className="portrait-big">J</span>
                <small>YOUR PHOTO GOES HERE</small>
              </div>
              <div className="portrait-caption">THE SUSPECT <span>♡</span></div>
            </div>
            <div className="art-sticker sticker-bottom">POCKET-SIZED<br/>MENACE™</div>
            <motion.div className="orbit orbit-one" animate={{ rotate: 360 }} transition={{ duration: 28, repeat: Infinity, ease: "linear" }}>✳</motion.div>
            <motion.div className="orbit orbit-two" animate={{ y: [0, -12, 0], rotate: [0, 12, 0] }} transition={{ duration: 4, repeat: Infinity }}>♡</motion.div>
          </motion.div>
        </div>
        <div className="scroll-cue"><span/> SCROLL TO INVESTIGATE</div>
        <AnimatePresence>{opened && <motion.div className="unlock-toast" initial={{ opacity: 0, y: 20, scale: .8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}><PartyPopper size={18}/> Access granted. Common sense revoked.</motion.div>}</AnimatePresence>
      </section>

      <section className="ticker" aria-label="Birthday ticker"><div className="ticker-track">{Array.from({length: 4}).map((_,i)=><span key={i}>HAPPY BIRTHDAY JYOTI ✳ CERTIFIED DRAMA QUEEN ✳ SMALL PACKAGE, BIG PROBLEMS ✳ WE LOVE YOU ANYWAY ✳</span>)}</div></section>

      <section className="case-section section-pad" id="case-file">
        <div className="section-kicker">01 / THE INVESTIGATION</div>
        <div className="section-heading-row"><h2>THE CASE<br/><em>AGAINST JYOTI.</em></h2><p>After extensive research (approximately 4 minutes), we have uncovered some deeply concerning behaviour.</p></div>
        <div className="stats-grid">
          <div className="stat-card stat-pink"><span className="stat-label">HEIGHT STATUS</span><strong>POCKET<br/>SIZE</strong><span className="stat-foot">Travel-friendly human.</span><span className="stat-doodle">↗</span></div>
          <div className="stat-card stat-yellow"><span className="stat-label">DRAMA LEVEL</span><strong>∞ / 10</strong><span className="stat-foot">No known upper limit.</span><span className="stat-doodle">✳</span></div>
          <div className="stat-card stat-lilac"><span className="stat-label">ATTITUDE</span><strong>PREMIUM</strong><span className="stat-foot">Free trial not available.</span><span className="stat-doodle">♡</span></div>
        </div>
        <div className="roast-box">
          <div className="roast-top"><span>LIVE ROAST GENERATOR</span><span>CASE NO. 0{roastCount + 1}</span></div>
          <div className="roast-content"><div className="roast-emoji">🧍🏻‍♀️</div><AnimatePresence mode="wait"><motion.p key={roastCount} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .25 }}>{roasts[roastCount % roasts.length]}</motion.p></AnimatePresence></div>
          <button className="roast-button" onClick={() => setRoastCount(v => v + 1)}>ROAST HER AGAIN <Sparkles size={15}/></button>
        </div>
      </section>

      <section className="game-section section-pad" id="sky-rise">
        <div className="section-kicker">02 / SKY RISE</div>
        <div className="section-heading-row"><h2>SKY RISE<br/><em>BALLOON BLITZ</em></h2><p>Birthday balloons escape the stratosphere once a year. Catch them. Smash your score.</p></div>
        <SkyRise onGameEnd={(score, popped) => setSkyRiseResult({ score, popped })} />
      </section>

      <section className="cake-section section-pad" id="cake">
        <div className="section-kicker">03 / THE BIRTHDAY CEREMONY</div>
        <div className="cake-card">
          <div className="cake-copy"><span className="mini-label">A VERY SERIOUS CEREMONY</span><h2>MAKE A WISH,<br/><em>SHORTY.</em></h2><p>We got you a cake. Reaching the candles is your own side quest.</p><button className="primary-btn dark-btn" onClick={() => { setCakeLit(!cakeLit); if (cakeLit) celebrate(); }}>{cakeLit ? "BLOW OUT THE CANDLES" : "RELIGHT THE CANDLES"} <Sparkles size={16}/></button></div>
          <div className="cake-visual" onClick={() => { setCakeLit(false); celebrate(); }} role="button" tabIndex="0" aria-label="Blow out the candles">
            <div className="cake-sparkle">✦</div><div className="flames">{[0,1,2].map(n=><span key={n} className={cakeLit ? "flame" : "flame off"} />)}</div>
            <div className="candles"><i/><i/><i/></div><div className="cake-top">HBD</div><div className="cake-body"><span>JYOTI</span></div><div className="cake-plate"/>
            <span className="cake-hint">{cakeLit ? "TAP THE CAKE TO BLOW" : "WISH ACCEPTED ✨"}</span>
          </div>
        </div>
      </section>

      <section className="game-section section-pad" id="game-zone">
        <div className="section-kicker">04 / PLAY ZONE</div>
        <div className="section-heading-row"><h2>REACH THE TOP SHELF</h2><p>Charge your jump and collect the stars, shorty.</p></div>
        <HeightGame onComplete={(score, collected) => {
          setConfetti(true);
          soundPool.play('success');
        }} />
      </section>

      <section className="height-comparison section-pad" id="height-comp">
        <div className="section-kicker">05 / HEIGHT ANALYSIS</div>
        <div className="section-heading-row"><h2>HEIGHT COMPARISON</h2><p>See how Jyoti measures up</p></div>
        <HeightComparison />
      </section>

      <section className="letter-section section-pad" id="letter">
        <div className="section-kicker">06 / A PLOT TWIST</div>
        <div className="letter-wrap">
          <div className="letter-stamp">TOP<br/>SECRET</div>
          <div className="letter-intro"><span className="mini-label">OKAY, JOKES APART...</span><h2>ONE THING<br/>I MEAN <em>FOR REAL.</em></h2><p>Behind every roast is a person who's genuinely glad you're around.</p></div>
          <motion.button className={`envelope ${letterOpen ? "opened" : ""}`} onClick={() => setLetterOpen(!letterOpen)} whileHover={{ y: -5 }} whileTap={{ scale: .98 }}>
            <div className="envelope-back"/><div className="letter-paper"><Heart size={20} fill="currentColor"/><strong>Dear Jyoti,</strong><span>Tap to {letterOpen ? "close" : "open"} your letter</span></div><div className="envelope-front"/><div className="envelope-flap"/><span className="envelope-seal">♡</span>
          </motion.button>
          <AnimatePresence>{letterOpen && <motion.div className="letter-message" initial={{ opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}><button className="close-letter" onClick={() => setLetterOpen(false)}><X size={16}/></button><span className="mini-label">A NOTE FROM YOUR FAVOURITE PERSON</span><h3>Dear Jyoti,</h3><p>I make fun of your height and your dramatic personality, but honestly, life would be a lot less entertaining without you. Thank you for being exactly the kind of person you are — chaotic, memorable, and genuinely special.</p><p>I hope this year brings you ridiculous amounts of happiness, new memories, and absolutely no need to reach the top shelf. Happy birthday. Stay the same (maybe grow a little, if possible).</p><strong>With lots of love, and slightly less respect for your height. ♡</strong></motion.div>}</AnimatePresence>
        </div>
      </section>

      <section className="final-section section-pad">
        <motion.div className="final-inner" initial={{ opacity: 0, y: 45 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <div className="final-stars">✦　♡　✧</div><span className="mini-label">END OF REPORT · BEGINNING OF ANOTHER YEAR</span>
          <h2>STAY SHORT.<br/><em>STAY EXTRA.</em><br/>STAY YOU.</h2>
          <p>Happy birthday, Jyoti. The world is lucky to have you. Even if the top shelf isn't.</p>
          <button className="final-button" onClick={celebrate}>ONE LAST CONFETTI ATTACK <PartyPopper size={17}/></button>
          <div className="final-signoff">MADE WITH 50% ROASTS & 100% AFFECTION <Heart size={13} fill="currentColor"/></div>
          <CertificateGenerator score={skyRiseResult.score} heightClass="pocket-sized" collectedStars={skyRiseResult.popped} />
        </motion.div>
      </section>
    </main>

    <footer><span>JYOTI.EXE © BIRTHDAY EDITION</span><span>NO HEIGHT WAS ADDED IN THE MAKING OF THIS WEBSITE.</span></footer>
  </div>;
}

soundPool.init();

createRoot(document.getElementById("root")).render(<App />);