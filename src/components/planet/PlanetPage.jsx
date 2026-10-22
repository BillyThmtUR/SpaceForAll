import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import PlanetScene from './PlanetScene';
import ArButton from '../ar/ArButton';
import { CountUp, GlitchTitle, HudPanel, HudStat, MissionClock, ProgressBar, Reticle, Starfield, Ticker, Typewriter } from '../hud/Hud';
import { deviceTextureBudget, tierLabel, useProgressiveTextures } from '../../lib/progressiveTextures';
import { EARTH_LIGHTS, PLANETS } from '../../shared/planets';

const ICON = (file) => `${process.env.PUBLIC_URL}/img/planetsIcon/${file}`;

/** État du flux de textures : 512 px → 2K → 4K → 8K, avec progression réelle. */
function TextureStatus({ state, budget, onForce }) {
  const pct = Math.round(state.progress * 100);
  const canForce = budget.max < 8192 && budget.gpuMax >= 8192;
  // Une fois la meilleure résolution atteinte, le panneau se réduit à une pastille.
  if (state.done && !state.error) {
    return (
      <div className="absolute left-3 bottom-3 z-10 flex items-center gap-2" role="status">
        <span className="hud-chip !bg-[rgba(8,20,30,0.75)]">✓ Texture {tierLabel(state.tier)}</span>
        {canForce && (
          <button type="button" className="hud-btn hud-btn--sm" onClick={onForce} title={`Limité à ${tierLabel(budget.max)} (${budget.reason})`}>
            Charger la 8K
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="absolute left-3 bottom-3 right-3 sm:right-auto sm:w-80 z-10 hud-panel" role="status" aria-live="polite">
      <div className="hud-panel__body !p-3">
        <div className="flex items-center justify-between text-[0.65rem] tracking-[0.18em] uppercase text-[var(--hud)] font-Orbitron">
          <span>Transmission HD {state.nextTier ? `· ${tierLabel(state.nextTier)}` : ''}</span>
          <span className="tabular-nums">{pct}%</span>
        </div>
        <div className="flex gap-1 my-2">
          {state.tiers.map((t) => {
            const reached = state.tier >= t;
            const active = state.nextTier === t;
            return (
              <span
                key={t}
                className={`flex-1 text-center text-[0.62rem] py-1 font-Orbitron border transition-colors ${
                  reached
                    ? 'bg-[var(--hud)] text-[var(--hud-dark)] border-[var(--hud)]'
                    : active
                    ? 'border-[var(--hud)] text-[var(--hud)] animate-pulse'
                    : 'border-[var(--hud-line)] text-white/40'
                }`}
              >
                {tierLabel(t)}
              </span>
            );
          })}
        </div>
        <ProgressBar value={state.progress} label="Chargement des textures" />
        {state.error && <p className="text-xs text-[var(--hud-ko)] mt-1">Signal perdu : {state.error}</p>}
      </div>
    </div>
  );
}

function useNow(intervalMs) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Carte de jour 6 h – 18 h, carte de nuit sinon (heure locale du visiteur). */
function EarthClock({ now }) {
  const h = now.getHours();
  const isDay = h >= 6 && h < 18;
  const target = new Date(now);
  if (h < 6) target.setHours(6, 0, 0, 0);
  else if (h < 18) target.setHours(18, 0, 0, 0);
  else {
    target.setDate(target.getDate() + 1);
    target.setHours(6, 0, 0, 0);
  }
  const left = Math.max(0, target - now);
  const hh = Math.floor(left / 3600000);
  const mm = Math.floor((left % 3600000) / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  return (
    <div className="grid grid-cols-2 gap-3 font-Orbitron text-center">
      <div className="hud-stat">
        <div className="hud-stat__label">Heure locale</div>
        <div className="text-3xl text-white tabular-nums">
          {String(h).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
        </div>
      </div>
      <div className="hud-stat">
        <div className="hud-stat__label">
          <span className="bg-[var(--hud)] text-[var(--hud-dark)] px-1">carte de {isDay ? 'jour' : 'nuit'}</span>
        </div>
        <div className="text-sm text-white/80 mt-1">bascule dans</div>
        <div className="text-lg text-white tabular-nums">
          {hh}h {String(mm).padStart(2, '0')}m {String(ss).padStart(2, '0')}s
        </div>
      </div>
    </div>
  );
}

const SYNODIC = 29.530588853;
const PHASES = [
  'Nouvelle lune',
  'Premier croissant',
  'Premier quartier',
  'Gibbeuse croissante',
  'Pleine lune',
  'Gibbeuse décroissante',
  'Dernier quartier',
  'Dernier croissant',
];

/** Dessin d'une phase (0 = nouvelle lune, 0,5 = pleine lune). */
function PhaseIcon({ phase, size = 34 }) {
  const r = size / 2 - 1;
  const c = size / 2;
  const lit = Math.cos(phase * 2 * Math.PI); // 1 nouvelle, -1 pleine
  const waxing = phase < 0.5;
  const rx = Math.abs(lit) * r;
  const sweepOuter = waxing ? 1 : 0;
  const sweepInner = lit > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0;
  const d = `M ${c} ${c - r} A ${r} ${r} 0 0 ${sweepOuter} ${c} ${c + r} A ${rx} ${r} 0 0 ${sweepInner} ${c} ${c - r}`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={c} cy={c} r={r} fill="#1c2733" stroke="rgba(0,208,227,0.5)" />
      <path d={d} fill="#e8eef2" />
    </svg>
  );
}

function MoonPhases({ now }) {
  const reference = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((now.getTime() - reference) / 86400000) % SYNODIC + SYNODIC) % SYNODIC;
  const phase = age / SYNODIC;
  const index = Math.round(phase * 8) % 8;
  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <PhaseIcon phase={phase} size={64} />
        <div>
          <div className="hud-stat__label">Ce soir</div>
          <div className="font-Orbitron text-xl text-white">{PHASES[index]}</div>
          <div className="text-xs text-white/70">
            Âge de la lunaison : <CountUp value={age} decimals={1} /> jours · éclairée à {Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100)} %
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center">
        {PHASES.map((name, i) => (
          <div key={name} className={`flex flex-col items-center gap-1 p-1 ${i === index ? 'bg-[var(--hud-soft)] outline outline-1 outline-[var(--hud)]' : ''}`}>
            <PhaseIcon phase={i / 8} />
            <span className="text-[0.6rem] leading-tight text-white/80">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Comparateur de pesanteur : poids ressenti et hauteur de saut. */
function GravityLab({ planet }) {
  const [mass, setMass] = useState(45);
  const felt = (mass * planet.gravity) / 9.81;
  const jump = (0.5 * 9.81) / planet.gravity;
  return (
    <div>
      <label className="hud-label" htmlFor={`mass-${planet.id}`}>
        Ta masse : {mass} kg
      </label>
      <input
        id={`mass-${planet.id}`}
        type="range"
        min="20"
        max="100"
        value={mass}
        onChange={(e) => setMass(Number(e.target.value))}
        className="w-full accent-[#00d0e3]"
      />
      <div className="grid grid-cols-2 gap-3 mt-3">
        <div className="hud-stat">
          <div className="hud-stat__label">Tu te sentirais peser</div>
          <div className="hud-stat__value">
            {felt.toLocaleString('fr-FR', { maximumFractionDigits: felt < 10 ? 1 : 0 })}
            <span className="hud-stat__unit">kg</span>
          </div>
        </div>
        <div className="hud-stat">
          <div className="hud-stat__label">Un saut de 50 cm devient</div>
          <div className="hud-stat__value">
            {jump >= 1 ? jump.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : Math.round(jump * 100)}
            <span className="hud-stat__unit">{jump >= 1 ? 'm' : 'cm'}</span>
          </div>
        </div>
      </div>
      <p className="text-xs text-white/60 mt-2">Pesanteur : {planet.gravity.toLocaleString('fr-FR')} m/s² (Terre : 9,81 m/s²).</p>
    </div>
  );
}

function Facts({ facts }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % facts.length), 7000);
    return () => clearInterval(id);
  }, [facts.length]);
  return (
    <div className="relative min-h-[4.5rem]">
      <AnimatePresence mode="wait">
        <motion.p
          key={index}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="text-white/90 leading-relaxed"
        >
          {facts[index]}
        </motion.p>
      </AnimatePresence>
      <div className="flex gap-2 mt-3" role="tablist" aria-label="Le savais-tu ?">
        {facts.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Anecdote ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-1.5 flex-1 transition-colors ${i === index ? 'bg-[var(--hud)]' : 'bg-white/20 hover:bg-white/40'}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function PlanetPage({ planet }) {
  const now = useNow(1000);
  const isDay = now.getHours() >= 6 && now.getHours() < 18;
  const [enhanced, setEnhanced] = useState(false);
  const [sliderValue, setSliderValue] = useState(planet.slider?.initial ?? 1);
  const [force8k, setForce8k] = useState(false);
  const budget = useMemo(() => deviceTextureBudget(), []);
  const { scene } = planet;

  const names = useMemo(
    () => ({
      map: enhanced && planet.toggle ? planet.toggle.map : planet.dayNight && !isDay ? scene.nightMap : scene.map,
      bump: scene.bump,
      overlay: scene.overlay,
    }),
    [enhanced, planet, scene, isDay]
  );
  const textures = useProgressiveTextures(names, { max: force8k ? 8192 : undefined, limits: { bump: 4096, overlay: 4096 } });

  const index = PLANETS.findIndex((p) => p.id === planet.id);
  const prev = PLANETS[(index - 1 + PLANETS.length) % PLANETS.length];
  const next = PLANETS[(index + 1) % PLANETS.length];

  useEffect(() => {
    document.title = `${planet.name} · SpaceForAll`;
    window.scrollTo(0, 0);
  }, [planet]);

  const overlayOpacity = planet.slider ? sliderValue : planet.dayNight ? (isDay ? 0.5 : 0.3) : undefined;

  return (
    <main className="relative min-h-[calc(100vh-96px)] text-[#d8f8fb]">
      <Starfield />
      <div className="max-w-[1500px] mx-auto px-4 sm:px-8 pt-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-[0.68rem] font-Orbitron tracking-[0.2em] uppercase text-[var(--hud)]">
          <span className="flex items-center gap-2">
            <span className="hud-dot" /> Cible verrouillée · {planet.category}
          </span>
          <MissionClock />
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
          <div className="flex flex-col gap-5 order-2 lg:order-1">
            <HudPanel title="Fiche d'identification" code={`OBJ-${String(index + 1).padStart(2, '0')}`} scan>
              <div className="flex items-center gap-4 mb-3">
                <img src={ICON(planet.icon)} alt="" className="w-12 h-12" />
                <div>
                  <GlitchTitle text={planet.name} className="text-4xl sm:text-5xl" />
                  <div className="mt-1">
                    <span className="hud-chip" style={{ color: planet.accent, borderColor: planet.accent }}>
                      {planet.category}
                    </span>
                  </div>
                </div>
              </div>
              <Typewriter text={planet.tagline} className="font-Orbitron text-sm text-[var(--hud)] mb-4" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {planet.stats.map((s, i) => (
                  <HudStat key={s.label} {...s} delay={150 + i * 120} />
                ))}
              </div>
            </HudPanel>

            {planet.dayNight && (
              <HudPanel title="Cycle jour / nuit" code="EARTH-CLK" delay={0.1}>
                <EarthClock now={now} />
              </HudPanel>
            )}

            {planet.moonPhases && (
              <HudPanel title="Phases de la Lune" code="LUNA-PH" delay={0.1}>
                <MoonPhases now={now} />
              </HudPanel>
            )}

            {planet.toggle && (
              <HudPanel title={planet.toggle.label} code="NASA-MDIS" delay={0.1}>
                <p className="text-sm leading-relaxed mb-3">{planet.toggle.description}</p>
                <button type="button" className={`hud-btn ${enhanced ? 'hud-btn--solid' : ''}`} aria-pressed={enhanced} onClick={() => setEnhanced((v) => !v)}>
                  {enhanced ? 'Désactiver les fausses couleurs' : 'Activer les fausses couleurs'}
                </button>
              </HudPanel>
            )}

            {planet.slider && (
              <HudPanel title={planet.slider.label} code="ATM-CTRL" delay={0.1}>
                <label className="hud-label" htmlFor="slider">
                  Opacité des nuages : {Math.round(sliderValue * 100)} %
                </label>
                <input
                  id="slider"
                  type="range"
                  min={planet.slider.min}
                  max={planet.slider.max}
                  step={planet.slider.step}
                  value={sliderValue}
                  onChange={(e) => setSliderValue(Number(e.target.value))}
                  className="w-full accent-[#00d0e3]"
                />
                <p className="text-xs text-white/60 mt-2">Retire les nuages pour découvrir la surface volcanique cartographiée au radar par la sonde Magellan.</p>
              </HudPanel>
            )}

            <HudPanel title="Rapport d'analyse" code="DATA-LOG" delay={0.15}>
              <p className="leading-relaxed text-white/90">{planet.description}</p>
            </HudPanel>

            <div className="grid sm:grid-cols-2 gap-5">
              <HudPanel title="Le savais-tu ?" code="FACT" delay={0.2}>
                <Facts facts={planet.facts} />
              </HudPanel>
              <HudPanel title="Labo de gravité" code="GRAV" delay={0.25}>
                <GravityLab planet={planet} />
              </HudPanel>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:sticky lg:top-4">
            <div className="relative w-full max-w-[78vh] mx-auto" style={{ aspectRatio: "1 / 1" }}>
              <PlanetScene scene={scene} textures={textures.textures} lights={planet.dayNight ? EARTH_LIGHTS(isDay) : undefined} overlayOpacity={overlayOpacity} />
              <Reticle label={planet.name.toUpperCase()} sublabel={`TEXTURE ${tierLabel(textures.tier)} · ${planet.category.toUpperCase()}`} color={planet.accent} />
              <AnimatePresence>{textures.tier > 512 && <div key={textures.tier} className="hud-upgrade" aria-hidden="true" />}</AnimatePresence>
              {!textures.textures.map && (
                <div className="absolute inset-0 flex items-center justify-center font-Orbitron text-sm tracking-[0.3em] text-[var(--hud)] animate-pulse">
                  ACQUISITION DU SIGNAL…
                </div>
              )}
              <TextureStatus state={textures} budget={budget} onForce={() => setForce8k(true)} />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
              <span className="text-xs text-white/50">Fais glisser pour faire tourner {planet.name.toLowerCase().startsWith('l') ? planet.name.toLowerCase() : planet.name}.</span>
              <ArButton planet={planet} />
            </div>
          </div>
        </div>

        <div className="mt-8">
          <Ticker
            items={[
              `${planet.name.toUpperCase()} · ${planet.category.toUpperCase()}`,
              ...planet.stats.map((s) => `${s.label.toUpperCase()} ${s.text ?? `${s.value.toLocaleString('fr-FR')} ${s.unit}`}`),
              `PESANTEUR ${planet.gravity} M/S²`,
            ]}
          />
        </div>

        <nav className="flex flex-wrap items-center justify-between gap-3 mt-6" aria-label="Astres voisins">
          <Link to={prev.route} className="hud-btn">
            ← {prev.name}
          </Link>
          <Link to="/quiz" className="hud-btn hud-btn--gold">
            🚀 Teste tes connaissances
          </Link>
          <Link to={next.route} className="hud-btn">
            {next.name} →
          </Link>
        </nav>
      </div>
    </main>
  );
}
