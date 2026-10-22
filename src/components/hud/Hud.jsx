import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import './hud.css';

/** Panneau HUD : apparition par balayage, coins coupés, en-tête codé. */
export function HudPanel({ title, code, children, className = '', delay = 0, scan = false, bodyClassName = '' }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      className={`hud-panel ${className}`}
      initial={reduce ? false : { opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {scan && <div className="hud-scan" aria-hidden="true" />}
      {title && (
        <header className="hud-panel__head">
          <span className="flex items-center gap-2">
            <span className="hud-dot" aria-hidden="true" /> {title}
          </span>
          {code && <span className="hud-panel__code">{code}</span>}
        </header>
      )}
      <div className={`hud-panel__body ${bodyClassName}`}>{children}</div>
    </motion.section>
  );
}

/** Titre avec effet glitch périodique. */
export function GlitchTitle({ text, as: Tag = 'h1', className = '' }) {
  return (
    <Tag className={`hud-glitch ${className}`} data-text={text}>
      {text}
    </Tag>
  );
}

/** Nombre qui défile jusqu'à sa valeur (télémétrie). */
export function CountUp({ value, decimals = 0, duration = 1200, delay = 0 }) {
  const [display, setDisplay] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || typeof value !== 'number') {
      setDisplay(value);
      return undefined;
    }
    let frame;
    let start;
    const tick = (t) => {
      if (start === undefined) start = t + delay;
      const k = Math.min(1, Math.max(0, (t - start) / duration));
      setDisplay(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, delay, reduce]);
  if (typeof value !== 'number') return <>{value}</>;
  return <>{display.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>;
}

export function HudStat({ label, value, unit, text, decimals = 0, delay = 0 }) {
  return (
    <motion.div
      className="hud-stat"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: delay / 1000, duration: 0.4 }}
    >
      <div className="hud-stat__label">{label}</div>
      <div className="hud-stat__value">
        {text ?? <CountUp value={value} decimals={decimals} delay={delay} />}
        {unit && !text && <span className="hud-stat__unit">{unit}</span>}
      </div>
    </motion.div>
  );
}

/** Texte tapé caractère par caractère. */
export function Typewriter({ text, speed = 14, className = '' }) {
  const [count, setCount] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      setCount(text.length);
      return undefined;
    }
    setCount(0);
    let shown = 0;
    const id = setInterval(() => {
      shown = Math.min(text.length, shown + 2);
      setCount(shown);
      if (shown >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, reduce]);
  return (
    <p className={className}>
      {text.slice(0, count)}
      {count < text.length && <span className="text-[var(--hud)]">▌</span>}
    </p>
  );
}

/** Réticule de visée animé, superposé à la scène 3D. */
export function Reticle({ label, sublabel, color = 'var(--hud)' }) {
  return (
    <div className="hud-reticle" aria-hidden="true">
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet">
        <g className="hud-spin" style={{ color }}>
          <circle cx="200" cy="200" r="182" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="2 10" />
          {[0, 90, 180, 270].map((a) => (
            <rect key={a} x="198" y="10" width="4" height="16" fill="currentColor" transform={`rotate(${a} 200 200)`} />
          ))}
        </g>
        <g className="hud-spin hud-spin--rev" style={{ color }}>
          <circle cx="200" cy="200" r="194" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeDasharray="60 24 6 24" />
        </g>
        <g stroke={color} strokeOpacity="0.8" fill="none" strokeWidth="2">
          <path d="M40 70 V40 H70" />
          <path d="M330 40 H360 V70" />
          <path d="M360 330 V360 H330" />
          <path d="M70 360 H40 V330" />
        </g>
        {label && (
          <text x="372" y="34" textAnchor="end" fill={color} fontFamily="Orbitron" fontSize="11" letterSpacing="3">
            {label}
          </text>
        )}
        {sublabel && (
          <text x="28" y="378" fill={color} fontFamily="Orbitron" fontSize="10" letterSpacing="2" opacity="0.75">
            {sublabel}
          </text>
        )}
      </svg>
    </div>
  );
}

/** Bandeau de télémétrie défilant. */
export function Ticker({ items }) {
  const line = items.join('   ◆   ');
  return (
    <div className="hud-ticker" aria-hidden="true">
      <span className="hud-ticker__track">{line}   ◆   {line}</span>
    </div>
  );
}

export function ProgressBar({ value, className = '', label }) {
  return (
    <div className={className}>
      <div
        className="hud-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-label={label}
      >
        <div className="hud-progress__bar" style={{ width: `${Math.max(2, value * 100)}%` }} />
      </div>
    </div>
  );
}

/** Horloge UTC façon centre de contrôle. */
export function MissionClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="font-Orbitron tabular-nums">{now.toISOString().slice(11, 19)} UTC</span>;
}

/** Fond étoilé 2D (canvas) : léger, sans second contexte WebGL. */
export function Starfield({ density = 0.00018, speed = 0.02, className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let frame;
    let stars = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(canvas.clientWidth * canvas.clientHeight * density);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.clientWidth,
        y: Math.random() * canvas.clientHeight,
        z: Math.random() * 0.8 + 0.2,
        t: Math.random() * Math.PI * 2,
      }));
    };
    const draw = (time) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!reduce) {
          s.x -= speed * s.z;
          if (s.x < 0) s.x = w;
        }
        const twinkle = reduce ? 1 : 0.55 + 0.45 * Math.sin(time * 0.002 * s.z + s.t);
        ctx.globalAlpha = 0.35 + 0.65 * s.z * twinkle;
        ctx.fillStyle = s.z > 0.92 ? '#b5fbff' : '#ffffff';
        ctx.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6);
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [density, speed, reduce]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`fixed inset-0 w-screen h-screen -z-10 ${className}`}
      style={{ background: 'radial-gradient(ellipse at 70% 20%, #1b2a3d 0%, #121620 45%, #0a0d14 100%)' }}
    />
  );
}
