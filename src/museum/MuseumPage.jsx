import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import MuseumScene, { buildStops } from './MuseumScene';
import { HALL, WINGS, layoutMuseum } from '../shared/museum';
import { GlitchTitle } from '../components/hud/Hud';
import Inspector from './Inspector';

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;

const KEYMAP = {
  ArrowUp: 'forward',
  KeyW: 'forward',
  KeyZ: 'forward',
  ArrowDown: 'back',
  KeyS: 'back',
  KeyA: 'left',
  KeyQ: 'left',
  KeyD: 'right',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Fiche détaillée de l'objet observé, comme un cartel de musée augmenté. */
function ExhibitCard({ exhibit, onClose, onInspect }) {
  const scale = exhibit.kind === 'rocket' ? 'Maquette 1/10' : exhibit.kind === 'suit' ? 'Taille réelle' : `Échelle 1/${exhibit.scale ?? 1}`;
  return (
    <motion.aside
      key={exhibit.id}
      className="hud-panel pointer-events-auto w-full sm:w-[380px] max-h-[48vh] sm:max-h-[calc(100%-2rem)] overflow-y-auto"
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0 } }}
      transition={{ type: 'spring', stiffness: 160, damping: 22 }}
      aria-live="polite"
    >
      <div className="hud-panel__head pr-10" style={{ color: exhibit.wingColor }}>
        <span>{exhibit.wingName} · {exhibit.year}</span>
        <span className="hud-panel__code">{scale}</span>
      </div>
      <button type="button" onClick={onClose} className="absolute right-3 top-1.5 text-xl text-white/60 hover:text-white" aria-label="Masquer la fiche">
        ✕
      </button>
      <div className="hud-panel__body">
        <h2 className="font-Orbitron text-2xl text-white leading-tight">{exhibit.name}</h2>
        <p className="text-sm text-[var(--hud)] mb-3">{exhibit.subtitle}</p>
        <button type="button" className="hud-btn hud-btn--gold hud-btn--sm w-full mb-3" onClick={onInspect}>
          🔍 Examiner la maquette de près
        </button>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {exhibit.stats.map((s) => (
            <div key={s.label} className="hud-stat !py-1.5">
              <div className="hud-stat__label">{s.label}</div>
              <div className="text-white text-sm font-semibold">{s.value}</div>
            </div>
          ))}
        </div>
        <p className="text-sm leading-relaxed text-white/90">{exhibit.description}</p>
        {exhibit.facts?.length > 0 && (
          <div className="mt-3 border-l-2 border-[var(--hud-gold)] pl-3 py-1 bg-[rgba(237,195,20,0.08)]">
            <div className="font-Orbitron text-[0.6rem] tracking-[0.2em] text-[var(--hud-gold)] uppercase mb-1">Le savais-tu ?</div>
            {exhibit.facts.map((f) => (
              <p key={f} className="text-xs text-white/85">{f}</p>
            ))}
          </div>
        )}
      </div>
    </motion.aside>
  );
}

function WingCard({ wing, count }) {
  return (
    <motion.aside
      key={wing.id}
      className="hud-panel pointer-events-auto w-full sm:w-[380px]"
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0 } }}
    >
      <div className="hud-panel__head" style={{ color: wing.color }}>
        <span>Salle · {wing.country}</span>
        <span className="hud-panel__code">{count} objets</span>
      </div>
      <div className="hud-panel__body">
        <h2 className="font-Orbitron text-3xl text-white">{wing.name}</h2>
        <p className="text-sm text-white/70 mb-2">{wing.full} · depuis {wing.founded}</p>
        <p className="text-sm leading-relaxed">{wing.intro}</p>
      </div>
    </motion.aside>
  );
}

/** Mini-plan : le musée vu de dessus, avec la position du visiteur. */
function MiniMap({ layout, pos, activeExhibit, onJump }) {
  const W = 260;
  const H = 44;
  const sx = (z) => ((-z + 4) / (layout.length + 4)) * W;
  const sy = (x) => ((x + HALL.width / 2) / HALL.width) * H;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="img" aria-label="Plan du musée">
      <rect x="0" y="0" width={W} height={H} fill="rgba(8,20,30,0.7)" stroke="rgba(0,208,227,0.5)" />
      {layout.wings.map((w, i) => (
        <g key={w.id} onClick={() => onJump(i)} style={{ cursor: 'pointer' }}>
          <rect x={sx(w.start)} y={0} width={sx(w.end) - sx(w.start)} height={H} fill={w.color} opacity="0.18" />
          <rect x={sx(w.start)} y={H - 3} width={sx(w.end) - sx(w.start)} height={3} fill={w.color} />
        </g>
      ))}
      {layout.exhibits.map((e, i) => (
        <circle key={e.id} cx={sx(e.position[2])} cy={sy(e.position[0])} r={i === activeExhibit ? 3.5 : 2} fill={i === activeExhibit ? '#edc314' : '#e6f6f8'} />
      ))}
      {pos && (
        <g transform={`translate(${sx(pos.z)} ${sy(pos.x)}) rotate(${(pos.heading * 180) / Math.PI + 90})`}>
          <path d="M -5 -4 L 6 0 L -5 4 Z" fill="#00d0e3" />
        </g>
      )}
    </svg>
  );
}

function HoldButton({ nav, action, label, children }) {
  const press = (on) => (e) => {
    e.preventDefault();
    if (on) nav.current.keys.add(action);
    else nav.current.keys.delete(action);
  };
  return (
    <button
      type="button"
      aria-label={label}
      className="hud-btn !p-0 w-14 h-14 text-xl select-none touch-none"
      onPointerDown={press(true)}
      onPointerUp={press(false)}
      onPointerLeave={press(false)}
      onPointerCancel={press(false)}
    >
      {children}
    </button>
  );
}

export default function MuseumPage() {
  const layout = useMemo(() => layoutMuseum(), []);
  const stops = useMemo(() => buildStops(layout), [layout]);
  const [stopIndex, setStopIndex] = useState(0);
  const [mode, setMode] = useState('guided');
  const [freeExhibit, setFreeExhibit] = useState(null);
  const [cardHidden, setCardHidden] = useState(false);
  const [pos, setPos] = useState(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [quality, setQuality] = useState(() => (isTouch() ? 'low' : 'high'));
  const [help, setHelp] = useState(true);
  const nav = useRef({ mode: 'guided', yaw: 0, pitch: 0, dragYaw: 0, dragPitch: 0, keys: new Set() });
  const freeRef = useRef(null);
  const [inspecting, setInspecting] = useState(null);
  const inspectingRef = useRef(null);
  inspectingRef.current = inspecting;

  useEffect(() => {
    document.title = "Musée de l'espace · SpaceForAll";
    // Les cartels sont dessinés avec les polices du site : on attend leur chargement.
    Promise.all([
      document.fonts?.load('800 64px Orbitron'),
      document.fonts?.load('400 34px Montserrat'),
      document.fonts?.load('80px "Mrs Saint Delafield"'),
    ])
      .catch(() => {})
      .finally(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    nav.current.mode = mode;
    nav.current.keys.clear();
  }, [mode]);

  const stop = stops[stopIndex];
  const activeExhibit = mode === 'guided' ? (stop.type === 'exhibit' ? stop.exhibit : null) : freeExhibit;
  const activeWing = mode === 'guided' && stop.type === 'wing' ? layout.wings[stop.wing] : null;
  const currentWing = stop.wing ?? null;

  const go = useCallback(
    (index) => {
      setMode('guided');
      setCardHidden(false);
      setStopIndex(Math.max(0, Math.min(stops.length - 1, index)));
    },
    [stops.length]
  );

  // Cliquer un objet : on s'en approche et on l'examine de près.
  const select = useCallback(
    (exhibitIndex) => {
      go(stops.findIndex((s) => s.type === 'exhibit' && s.exhibit === exhibitIndex));
      setInspecting(exhibitIndex);
    },
    [go, stops]
  );

  const jumpToWing = (w) => go(stops.findIndex((s) => s.type === 'wing' && s.wing === w));

  // Clavier : flèches en visite guidée, ZQSD / WASD en visite libre.
  useEffect(() => {
    const down = (e) => {
      if (e.target.tagName === 'INPUT' || inspectingRef.current !== null) return;
      setHelp(false);
      if (nav.current.mode === 'guided') {
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          setStopIndex((i) => Math.min(stops.length - 1, i + 1));
          setCardHidden(false);
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setStopIndex((i) => Math.max(0, i - 1));
          setCardHidden(false);
        }
        return;
      }
      const action = KEYMAP[e.code];
      if (action) {
        e.preventDefault();
        nav.current.keys.add(action);
      }
    };
    const up = (e) => {
      const action = KEYMAP[e.code];
      if (action) nav.current.keys.delete(action);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [stops.length]);

  // En visite libre, la fiche suit l'objet le plus proche devant le visiteur.
  const onMove = useCallback(
    (p) => {
      setPos(p);
      if (nav.current.mode !== 'free') return;
      let best = null;
      let bestD = 7.5;
      layout.exhibits.forEach((e, i) => {
        const d = Math.hypot(e.position[0] - p.x, e.position[2] - p.z);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== freeRef.current) {
        freeRef.current = best;
        setFreeExhibit(best);
        setCardHidden(false);
      }
    },
    [layout.exhibits]
  );

  const exhibitStops = stops.filter((s) => s.type === 'exhibit');
  const progress = stop.type === 'exhibit' ? exhibitStops.findIndex((s) => s === stop) + 1 : null;

  return (
    <main className="relative h-[calc(100vh-96px)] min-h-[520px] overflow-hidden bg-[#07080b] text-white select-none">
      {fontsReady && (
        <Canvas
          className="!absolute inset-0"
          dpr={[1, quality === 'high' ? 1.5 : 1]}
          frameloop={inspecting !== null ? 'never' : 'always'}
          camera={{ fov: 62, near: 0.1, far: 140, position: [0, 1.65, 4] }}
          gl={{ antialias: quality === 'high', powerPreference: 'high-performance' }}
          aria-label="Salle de musée en 3D"
        >
          <Suspense fallback={null}>
            <MuseumScene
              layout={layout}
              stops={stops}
              stopIndex={stopIndex}
              nav={nav}
              mode={mode}
              activeExhibit={activeExhibit}
              onSelect={select}
              onMove={onMove}
              quality={quality}
            />
          </Suspense>
        </Canvas>
      )}

      {/* Bandeau supérieur : salles par institution */}
      <div className="absolute top-0 inset-x-0 p-2 sm:p-3 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto hidden md:block mr-2">
          <GlitchTitle text="Musée de l'espace" as="h1" className="!text-lg" />
        </div>
        <nav className="pointer-events-auto flex flex-wrap gap-1" aria-label="Salles du musée">
          <button type="button" className={`hud-btn hud-btn--sm ${stopIndex === 0 && mode === 'guided' ? 'hud-btn--solid' : ''}`} onClick={() => go(0)}>
            Accueil
          </button>
          {WINGS.map((w, i) => (
            <button
              key={w.id}
              type="button"
              className="hud-btn hud-btn--sm"
              style={currentWing === i ? { background: w.color, borderColor: w.color, color: '#fff' } : { borderColor: w.color }}
              onClick={() => jumpToWing(i)}
            >
              {w.name.split(' ')[0]}
            </button>
          ))}
        </nav>
        <div className="pointer-events-auto ml-auto flex gap-1">
          <button type="button" className={`hud-btn hud-btn--sm ${mode === 'guided' ? 'hud-btn--solid' : ''}`} onClick={() => setMode('guided')} aria-pressed={mode === 'guided'}>
            Visite guidée
          </button>
          <button type="button" className={`hud-btn hud-btn--sm ${mode === 'free' ? 'hud-btn--solid' : ''}`} onClick={() => setMode('free')} aria-pressed={mode === 'free'}>
            Visite libre
          </button>
          <button
            type="button"
            className="hud-btn hud-btn--sm hud-btn--ghost"
            onClick={() => setQuality((q) => (q === 'high' ? 'low' : 'high'))}
            title="Qualité graphique (sol réfléchissant, nombre de spots)"
          >
            {quality === 'high' ? 'HD' : 'Éco'}
          </button>
        </div>
      </div>

      {/* Fiche de l'objet ou de la salle */}
      <div className="absolute right-0 bottom-24 sm:bottom-auto sm:top-16 left-0 sm:left-auto p-2 sm:p-4 pointer-events-none flex justify-end">
        <AnimatePresence initial={false}>
          {!cardHidden && activeExhibit !== null && <ExhibitCard key={layout.exhibits[activeExhibit].id} exhibit={layout.exhibits[activeExhibit]} onClose={() => setCardHidden(true)} onInspect={() => setInspecting(activeExhibit)} />}
          {!cardHidden && activeWing && <WingCard key={activeWing.id} wing={activeWing} count={activeWing.count} />}
        </AnimatePresence>
      </div>

      {/* Aide de départ */}
      <AnimatePresence>
        {help && stopIndex === 0 && (
          <motion.div
            key="help"
            className="absolute inset-0 flex items-center justify-center pointer-events-none p-4"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
          <div className="hud-panel max-w-md w-full pointer-events-auto">
            <div className="hud-panel__head">Bienvenue au musée</div>
            <div className="hud-panel__body text-sm space-y-2">
              <p>{WINGS.length} salles, une par agence spatiale : fusées en maquettes au 1/10, satellites, sondes, rovers et combinaisons.</p>
              <p><strong>Visite guidée</strong> : « Suivant » ou flèche → pour avancer d'objet en objet. Faites glisser pour regarder autour.</p>
              <p><strong>Visite libre</strong> : ZQSD / WASD ou les flèches pour marcher (Maj pour courir), glisser pour tourner la tête. Sur téléphone, utilisez les boutons.</p>
              <p>Cliquez sur un objet (ou « Examiner ») pour zoomer dessus et voir la maquette en détail.</p>
              <button type="button" className="hud-btn hud-btn--solid w-full mt-2" onClick={() => { setHelp(false); go(1); }}>
                Commencer la visite →
              </button>
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bas d'écran : plan, navigation */}
      <div className="absolute bottom-0 inset-x-0 p-2 sm:p-3 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto hidden sm:block">
          <MiniMap layout={layout} pos={pos} activeExhibit={activeExhibit} onJump={jumpToWing} />
        </div>
        {mode === 'guided' ? (
          <div className="pointer-events-auto flex items-center gap-2 mx-auto sm:mx-0">
            <button type="button" className="hud-btn" onClick={() => go(stopIndex - 1)} disabled={stopIndex === 0} aria-label="Arrêt précédent">
              ◀
            </button>
            <div className="hud-panel px-3 py-2 min-w-[180px] text-center">
              <div className="text-[0.6rem] font-Orbitron tracking-[0.2em] text-[var(--hud)] uppercase">
                {stop.type === 'exhibit' ? `Objet ${progress} / ${exhibitStops.length}` : stop.type === 'wing' ? 'Entrée de salle' : 'Accueil'}
              </div>
              <div className="text-sm truncate max-w-[220px]">{stop.label}</div>
            </div>
            <button type="button" className="hud-btn hud-btn--solid" onClick={() => go(stopIndex + 1)} disabled={stopIndex === stops.length - 1} aria-label="Arrêt suivant">
              Suivant ▶
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto grid grid-cols-3 gap-1 mx-auto sm:mx-0" aria-label="Commandes de déplacement">
            <span />
            <HoldButton nav={nav} action="forward" label="Avancer">▲</HoldButton>
            <span />
            <HoldButton nav={nav} action="turnLeft" label="Tourner à gauche">↺</HoldButton>
            <HoldButton nav={nav} action="back" label="Reculer">▼</HoldButton>
            <HoldButton nav={nav} action="turnRight" label="Tourner à droite">↻</HoldButton>
          </div>
        )}
      </div>

      <AnimatePresence>
        {inspecting !== null && <Inspector key={layout.exhibits[inspecting].id} exhibit={layout.exhibits[inspecting]} onClose={() => setInspecting(null)} />}
      </AnimatePresence>

      {!fontsReady && (
        <div className="absolute inset-0 flex items-center justify-center font-Orbitron tracking-[0.3em] text-[var(--hud)] animate-pulse">
          OUVERTURE DES PORTES DU MUSÉE…
        </div>
      )}
    </main>
  );
}
