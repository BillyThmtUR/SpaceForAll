import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { STAGES, THEMES } from '../shared/stages.mjs';
import { sfx } from './sounds';

// =====================================================================
// Carte de mission façon « chemin » : la fusée part de la base de
// lancement (en bas) et monte de palier en palier jusqu'à Mars (en haut).
// Le ciel s'assombrit avec l'altitude : nuages, couche d'ozone, étoiles
// filantes, aurores, courbure de la Terre, orbites, Lune, Mars.
// =====================================================================

const SPACING = 240;
const PAD_BOTTOM = 230;
const PAD_TOP = 260;
const OFFSETS = [0, -0.2, 0.17, -0.16, 0.2, -0.18, 0.15, -0.2, 0.18, 0];
const ICONS = `${process.env.PUBLIC_URL}/img/planetsIcon`;

export const WORLD_HEIGHT = PAD_BOTTOM + PAD_TOP + SPACING * (STAGES.length - 1);
const nodeY = (i) => WORLD_HEIGHT - PAD_BOTTOM - i * SPACING;

function Rocket({ flying }) {
  return (
    <svg viewBox="0 0 64 120" width="58" height="108" aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="hull" x1="0" x2="1">
          <stop offset="0" stopColor="#cfd8dc" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor="#9fb3bd" />
        </linearGradient>
        <radialGradient id="flame" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#fff7c2" />
          <stop offset="0.35" stopColor="#ffb300" />
          <stop offset="1" stopColor="#ff3d00" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className={flying ? 'rocket-flame rocket-flame--big' : 'rocket-flame'}>
        <ellipse cx="32" cy="98" rx={flying ? 12 : 8} ry={flying ? 34 : 14} fill="url(#flame)" />
      </g>
      <path d="M32 2 C46 18 50 40 48 78 L16 78 C14 40 18 18 32 2 Z" fill="url(#hull)" stroke="#1c3b49" strokeWidth="2" />
      <path d="M32 2 C40 11 44 20 46 30 L18 30 C20 20 24 11 32 2 Z" fill="#00d0e3" />
      <circle cx="32" cy="46" r="8" fill="#1c3b49" stroke="#00d0e3" strokeWidth="3" />
      <path d="M16 58 L4 82 L16 78 Z" fill="#ff5470" stroke="#1c3b49" strokeWidth="2" />
      <path d="M48 58 L60 82 L48 78 Z" fill="#ff5470" stroke="#1c3b49" strokeWidth="2" />
      <rect x="22" y="78" width="20" height="8" fill="#455a64" />
    </svg>
  );
}

function Stars({ count, from, to, width, seed = 1 }) {
  const stars = useMemo(() => {
    let s = seed;
    const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: count }, () => ({ x: rand(), y: from + rand() * (to - from), r: rand() * 1.6 + 0.4, d: rand() * 4 }));
  }, [count, from, to, seed]);
  return stars.map((st, i) => (
    <span
      key={i}
      className="map-star"
      style={{ left: st.x * width, top: st.y, width: st.r * 2, height: st.r * 2, animationDelay: `${st.d}s` }}
    />
  ));
}

/** Décor du ciel, positionné sur la hauteur des paliers. */
function Sky({ width }) {
  const y = (id) => nodeY(STAGES.findIndex((s) => s.id === id));
  const stop = (i) => `${(1 - nodeY(i) / WORLD_HEIGHT) * 100}%`;
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom,
            #010207 0%, #03040c ${stop(7)}, #05071a ${stop(5)}, #0b0a2a ${stop(4)},
            #1b1d55 ${stop(3)}, #1d3f8f ${stop(2)}, #2d7fd8 ${stop(1)}, #7cc8ff ${stop(0)}, #a7dcff 100%)`,
        }}
      />
      <Stars count={160} from={0} to={y('karman') + 120} width={width} seed={7} />
      <Stars count={40} from={y('karman')} to={y('mesosphere')} width={width} seed={3} />

      {/* Nuages de la troposphère */}
      {[0.12, 0.58, 0.82, 0.35].map((x, i) => (
        <div key={i} className="map-cloud" style={{ left: x * width - 80, top: y('troposphere') + (i % 2 ? -70 : 60), animationDelay: `${i * 3}s` }} />
      ))}
      {/* Couche d'ozone */}
      <div className="map-band" style={{ top: y('stratosphere') + 70, background: 'linear-gradient(90deg, transparent, rgba(255,170,90,0.35), rgba(130,200,255,0.35), transparent)' }}>
        <span>Couche d'ozone · 20-30 km</span>
      </div>
      {/* Étoiles filantes */}
      {[0.2, 0.7, 0.45].map((x, i) => (
        <div key={i} className="map-meteor" style={{ left: x * width, top: y('mesosphere') - 60 + i * 40, animationDelay: `${i * 1.7}s` }} />
      ))}
      {/* Aurores et ligne de Kármán */}
      <div className="map-aurora" style={{ top: y('karman') - 40 }} />
      <div className="map-line" style={{ top: y('karman') + 48 }}>
        <span>Ligne de Kármán · début de l'espace</span>
      </div>
      {/* Courbure de la Terre */}
      <div className="map-earth" style={{ top: y('karman') + 140, width: width * 2.4, left: -width * 0.7 }} />
      {/* Orbites */}
      {['iss', 'gps', 'geo'].map((id) => (
        <div key={id} className="map-orbit" style={{ top: y(id) + 6 }}>
          <span className="map-satellite" aria-hidden="true">🛰️</span>
        </div>
      ))}
      <img src={`${ICONS}/luneIcon.png`} alt="" className="map-body" style={{ top: y('moon') - 110, left: width * 0.72, width: 110 }} />
      <img src={`${ICONS}/terreIcon.png`} alt="" className="map-body opacity-70" style={{ top: y('moon') + 40, left: width * 0.08, width: 54 }} />
      <img src={`${ICONS}/marsIcon.png`} alt="" className="map-body" style={{ top: y('mars') - 190, left: width * 0.62, width: 150 }} />

      {/* Base de lancement */}
      <svg className="absolute left-0 bottom-0" width={width} height="200" viewBox={`0 0 ${width} 200`} preserveAspectRatio="none">
        <path d={`M0 120 Q ${width * 0.25} 95 ${width * 0.5} 118 T ${width} 110 V200 H0 Z`} fill="#0f3b2e" />
        <path d={`M0 150 Q ${width * 0.3} 135 ${width * 0.6} 152 T ${width} 145 V200 H0 Z`} fill="#0a2a21" />
        <rect x={width / 2 - 90} y="140" width="180" height="14" fill="#37474f" />
      </svg>
      <svg className="absolute bottom-[46px]" style={{ left: width / 2 + 46 }} width="40" height="190" viewBox="0 0 40 190">
        <g stroke="#90a4ae" strokeWidth="2" fill="none">
          <path d="M6 190 V10 M34 190 V10" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M6 ${20 + i * 19} L34 ${39 + i * 19} M34 ${20 + i * 19} L6 ${39 + i * 19}`} />
          ))}
        </g>
        <rect x="0" y="4" width="40" height="8" fill="#ff5470" />
      </svg>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 font-Orbitron text-[0.62rem] tracking-[0.3em] text-white/60">
        CENTRE SPATIAL GUYANAIS · KOUROU
      </div>
    </div>
  );
}

function StageNode({ stage, index, x, y, status, stars, onOpen, side }) {
  const locked = status === 'locked';
  const current = status === 'current';
  return (
    <div className="absolute" style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}>
      {current && (
        <motion.div
          className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap font-Orbitron text-xs px-3 py-1 bg-white text-[var(--hud-dark)] rounded-md shadow-lg"
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 1.6 }}
        >
          {stars > 0 ? 'REJOUER' : 'DÉCOLLAGE'}
          <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-white rotate-45" />
        </motion.div>
      )}
      <motion.button
        type="button"
        onClick={() => onOpen(stage)}
        disabled={locked}
        whileHover={locked ? undefined : { scale: 1.08 }}
        whileTap={locked ? undefined : { scale: 0.92, y: 4 }}
        aria-label={`${stage.name}, ${stage.altitudeLabel}${locked ? ', verrouillé' : `, ${stars} étoile${stars > 1 ? 's' : ''}`}`}
        className={`map-node ${locked ? 'map-node--locked' : stars > 0 ? 'map-node--done' : 'map-node--open'} ${current ? 'map-node--current' : ''}`}
      >
        <span className="text-3xl" aria-hidden="true">{locked ? '🔒' : stage.icon}</span>
      </motion.button>
      <div className="flex justify-center gap-0.5 mt-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`text-base ${i < stars ? 'text-[var(--hud-gold)] drop-shadow-[0_0_6px_rgba(237,195,20,0.9)]' : 'text-white/25'}`}>★</span>
        ))}
      </div>
      <div
        className={`map-card ${side === 'left' ? 'map-card--left' : 'map-card--right'} ${locked ? 'opacity-60' : ''}`}
        aria-hidden="true"
      >
        <div className="font-Orbitron text-[var(--hud)] text-lg leading-none">{stage.altitudeLabel}</div>
        <div className="font-Orbitron text-white text-sm mt-1">{stage.name}</div>
        <div className="text-[0.7rem] text-white/70 hidden sm:block">{stage.zone}</div>
        <span className="hud-chip !text-[0.55rem] !px-1.5 !py-0 mt-1 hidden sm:inline-flex" style={{ color: THEMES[stage.theme].color, borderColor: THEMES[stage.theme].color }}>
          {THEMES[stage.theme].label}
        </span>
      </div>
      <span className="sr-only">Palier {index + 1}</span>
    </div>
  );
}

/** Jauge d'altitude (échelle logarithmique) à gauche de l'écran. */
function AltitudeGauge({ fraction, label }) {
  return (
    <div className="map-gauge" aria-hidden="true">
      <div className="map-gauge__track">
        <motion.div className="map-gauge__fill" style={{ height: `${Math.max(3, fraction * 100)}%` }} />
        {STAGES.map((s, i) => (
          <span key={s.id} className="map-gauge__tick" style={{ bottom: `${(i / (STAGES.length - 1)) * 100}%` }} />
        ))}
      </div>
      <div className="map-gauge__label font-Orbitron">
        <div className="text-[0.55rem] tracking-[0.25em] text-[var(--hud)]">ALT</div>
        <div className="text-xs text-white whitespace-nowrap">{label}</div>
      </div>
    </div>
  );
}

const altitudeAt = (pos) => {
  // Interpolation logarithmique entre deux paliers, pour l'affichage pendant le vol.
  const i = Math.max(0, Math.min(STAGES.length - 1, Math.floor(pos)));
  const j = Math.min(STAGES.length - 1, i + 1);
  const t = pos - i;
  const a = Math.log10(STAGES[i].altitudeKm + 1);
  const b = Math.log10(STAGES[j].altitudeKm + 1);
  return Math.pow(10, a + (b - a) * t) - 1;
};

const formatKm = (km) =>
  km >= 1e6 ? `${(km / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} M km` : `${Math.round(km).toLocaleString('fr-FR')} km`;

export default function MissionMap({ player, onOpenStage, launchFrom, onLaunchDone }) {
  const scroller = useRef(null);
  const [width, setWidth] = useState(360);
  const [flying, setFlying] = useState(false);
  const reduce = useReducedMotion();
  const current = player.currentStage;
  const position = useMotionValue(launchFrom ?? current);
  const [altLabel, setAltLabel] = useState(STAGES[launchFrom ?? current].altitudeLabel);

  useLayoutEffect(() => {
    const el = scroller.current;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points = useMemo(
    () => STAGES.map((_, i) => ({ x: width / 2 + OFFSETS[i] * width, y: nodeY(i) })),
    [width]
  );

  const pathD = (upTo) => {
    let d = `M ${points[0].x} ${points[0].y + 90}`;
    d += ` L ${points[0].x} ${points[0].y}`;
    for (let i = 1; i <= upTo; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      d += ` C ${a.x} ${a.y - SPACING / 2}, ${b.x} ${b.y + SPACING / 2}, ${b.x} ${b.y}`;
    }
    return d;
  };

  // Position (x, y) de la fusée pour une position fractionnaire le long du chemin.
  // La largeur est une valeur animée elle aussi : un redimensionnement replace la fusée.
  const widthValue = useMotionValue(width);
  useEffect(() => {
    widthValue.set(width);
  }, [width, widthValue]);
  const segment = (p, w) => {
    const i = Math.max(0, Math.min(STAGES.length - 1, Math.floor(p)));
    const j = Math.min(i + 1, STAGES.length - 1);
    const at = (k) => ({ x: w / 2 + OFFSETS[k] * w, y: nodeY(k) });
    return { a: at(i), b: at(j), t: p - i };
  };
  const rocketX = useTransform([position, widthValue], ([p, w]) => {
    const { a, b, t } = segment(p, w);
    const k = t * t * (3 - 2 * t);
    return a.x + (b.x - a.x) * k - 78;
  });
  const rocketY = useTransform([position, widthValue], ([p, w]) => {
    const { a, b, t } = segment(p, w);
    return a.y + (b.y - a.y) * t - 40;
  });
  const rocketTilt = useTransform([position, widthValue], ([p, w]) => {
    const { a, b, t } = segment(p, w);
    if (t < 0.001) return 0;
    // Penche dans la direction du virage, redressée en fin de segment.
    return Math.max(-25, Math.min(25, (b.x - a.x) / 8)) * Math.sin(Math.PI * t);
  });

  const centerOn = (y, smooth) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: y - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' });
  };

  // Placement initial : la caméra se cale sur la fusée.
  useEffect(() => {
    centerOn(nodeY(launchFrom ?? current), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  // Décollage vers le palier débloqué, la caméra suit la fusée.
  useEffect(() => {
    if (launchFrom === null || launchFrom === undefined || launchFrom === current) {
      position.set(current);
      return undefined;
    }
    position.set(launchFrom);
    setFlying(true);
    sfx.launch();
    const controls = animate(position, current, {
      duration: reduce ? 0.01 : 2.6 + (current - launchFrom) * 0.4,
      delay: reduce ? 0 : 0.6,
      ease: [0.45, 0, 0.2, 1],
      onUpdate: (p) => {
        const el = scroller.current;
        if (el) el.scrollTop = nodeY(0) - (nodeY(0) - nodeY(1)) * p - el.clientHeight / 2;
        setAltLabel(formatKm(altitudeAt(p)));
      },
      onComplete: () => {
        setFlying(false);
        setAltLabel(STAGES[current].altitudeLabel);
        sfx.levelUp();
        onLaunchDone?.();
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchFrom, current]);

  const statusOf = (i) => {
    const stars = player.stages[STAGES[i].id]?.stars ?? 0;
    if (i === current) return 'current';
    if (i < current || stars > 0) return 'done';
    return 'locked';
  };

  const fraction = useTransform(position, (p) => p / (STAGES.length - 1));
  const [gaugeFraction, setGaugeFraction] = useState(fraction.get());
  useEffect(() => fraction.on('change', setGaugeFraction), [fraction]);

  return (
    <div className="relative h-full">
      <div ref={scroller} className="relative h-full overflow-y-auto overflow-x-hidden no-scrollbar" tabIndex={-1}>
        <div className="relative" style={{ height: WORLD_HEIGHT }}>
          <Sky width={width} />
          <svg className="absolute inset-0 pointer-events-none" width={width} height={WORLD_HEIGHT} aria-hidden="true">
            <path d={pathD(STAGES.length - 1)} fill="none" stroke="rgba(0,208,227,0.55)" strokeWidth="6" strokeDasharray="2 16" strokeLinecap="round" />
            <path d={pathD(current)} fill="none" stroke="#edc314" strokeWidth="7" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(237,195,20,0.8))' }} />
          </svg>
          {STAGES.map((stage, i) => (
            <StageNode
              key={stage.id}
              stage={stage}
              index={i}
              x={points[i].x}
              y={points[i].y}
              status={statusOf(i)}
              stars={player.stages[stage.id]?.stars ?? 0}
              side={OFFSETS[i] > 0 ? 'left' : 'right'}
              onOpen={(s) => {
                sfx.click();
                onOpenStage(s);
              }}
            />
          ))}
          <motion.div className="absolute z-20 pointer-events-none" style={{ x: rocketX, y: rocketY, rotate: rocketTilt, left: 0, top: 0 }}>
            <motion.div animate={flying ? { x: [0, -1.5, 1.5, 0] } : { y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: flying ? 0.12 : 2.2 }}>
              <Rocket flying={flying} />
            </motion.div>
            {flying && <div className="rocket-trail" />}
          </motion.div>
        </div>
      </div>
      <AltitudeGauge fraction={gaugeFraction} label={altLabel} />
    </div>
  );
}
