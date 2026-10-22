import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ROCKET_SCALE } from '../shared/museum';
import { fabricTextures, foilTextures, patchTexture, solarTextures, tileTextures, useDetail, useHull } from './textures';

// =====================================================================
// Maquettes procédurales des objets du musée (dimensions réelles en
// mètres). Géométries Three.js + textures procédurales (textures.js) :
// aucun fichier 3D à télécharger.
// =====================================================================

const COLORS = {
  white: '#f1f1ec',
  black: '#1b1c20',
  grey: '#6b7078',
  lightgrey: '#c9ccc6',
  orange: '#c96b26',
  silver: '#c7ccd2',
  red: '#c8302c',
  gold: '#c9a227',
};
export const tone = (c) => COLORS[c] ?? c;

function Mat({ color, metal = 0.15, rough = 0.55, ...rest }) {
  return <meshStandardMaterial color={tone(color)} metalness={metal} roughness={rough} {...rest} />;
}

const METAL = { color: '#c7ccd2', metal: 0.9, rough: 0.28 };
const DARK_METAL = { color: '#3a3d44', metal: 0.85, rough: 0.35 };

function FoilMat({ tint = 'gold' }) {
  const { ppm } = useDetail();
  const t = useMemo(() => foilTextures(ppm, tint), [ppm, tint]);
  return <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={0.6} metalness={tint === 'dark' ? 0.5 : 0.95} roughness={tint === 'dark' ? 0.5 : 0.3} />;
}

function SolarMat() {
  const { ppm } = useDetail();
  const t = useMemo(() => solarTextures(ppm), [ppm]);
  return <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={0.3} metalness={0.55} roughness={0.25} />;
}

function FabricMat({ color }) {
  const { ppm } = useDetail();
  const t = useMemo(() => fabricTextures(color, ppm), [color, ppm]);
  return <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={0.06} roughness={0.92} metalness={0} />;
}

/** Panneau solaire avec cadre et bras. */
function Panel({ w, h, position, rotation, arm = 0 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w, 0.04, h]} />
        <SolarMat />
      </mesh>
      <mesh>
        <boxGeometry args={[w + 0.06, 0.03, h + 0.06]} />
        <Mat {...METAL} />
      </mesh>
      {arm > 0 && (
        <mesh position={[0, 0, -h / 2 - arm / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, arm, 8]} />
          <Mat {...METAL} />
        </mesh>
      )}
    </group>
  );
}

/** Antenne parabolique : réflecteur, nervures, source. */
function Dish({ r, depth = 0.35, position, rotation, color = '#f2f2ee' }) {
  const geometry = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 20; i += 1) {
      const x = (i / 20) * r;
      pts.push(new THREE.Vector2(x, (x * x) / (r * r) * depth * r));
    }
    return new THREE.LatheGeometry(pts, 48);
  }, [r, depth]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 0.45, depth * r * 0.9, Math.sin(a) * r * 0.45]} rotation={[Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]}>
            <cylinderGeometry args={[r * 0.012, r * 0.012, depth * r * 2.1, 6]} />
            <Mat {...METAL} />
          </mesh>
        );
      })}
      <mesh position={[0, depth * r * 1.8, 0]}>
        <cylinderGeometry args={[r * 0.07, r * 0.1, r * 0.18, 16]} />
        <Mat {...DARK_METAL} />
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------- fusées
function Ogive({ r, h, y, color, blunt = 0.001 }) {
  const geometry = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 32; i += 1) {
      const t = i / 32;
      pts.push(new THREE.Vector2(Math.max(blunt, r * Math.sqrt(1 - t * t)), t * h));
    }
    return new THREE.LatheGeometry(pts, 64);
  }, [r, h, blunt]);
  return (
    <mesh position={[0, y, 0]} geometry={geometry}>
      <Mat color={color} rough={0.45} />
    </mesh>
  );
}

/** Tuyère en cloche (profil parabolique), intérieur sombre, col et cardan. */
function Bell({ r, h, y, x = 0, z = 0 }) {
  const geometry = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 24; i += 1) {
      const t = i / 24;
      pts.push(new THREE.Vector2(r * (0.32 + 0.68 * Math.pow(t, 0.62)), -t * h));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, [r, h]);
  return (
    <group position={[x, y, z]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#4a4d54" metalness={0.85} roughness={0.38} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={geometry} scale={[0.97, 1, 0.97]}>
        <meshStandardMaterial color="#1d1a18" metalness={0.4} roughness={0.7} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, -h * 0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.985, r * 0.035, 8, 40]} />
        <Mat {...DARK_METAL} />
      </mesh>
      <mesh position={[0, r * 0.25, 0]}>
        <cylinderGeometry args={[r * 0.28, r * 0.34, r * 0.5, 16]} />
        <Mat {...DARK_METAL} />
      </mesh>
    </group>
  );
}

function Fin({ angle, r, h, w, y = 0 }) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(w, -h * 0.08);
    s.lineTo(w * 0.9, h * 0.35);
    s.lineTo(0, h);
    s.lineTo(0, 0);
    return s;
  }, [h, w]);
  return (
    <group rotation={[0, angle, 0]} position={[0, y, 0]}>
      <mesh position={[r - 0.05, 0, -0.18]}>
        <extrudeGeometry args={[shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }]} />
        <Mat color="black" rough={0.5} />
      </mesh>
    </group>
  );
}

/** Segment de coque texturé (lignes de panneaux, inscriptions, drapeaux). */
function Hull({ seg, y }) {
  const spec = useMemo(
    () => ({
      h: seg.h,
      r: seg.r,
      rTop: seg.rTop ?? seg.r,
      color: tone(seg.color),
      checker: seg.checker,
      bands: seg.bands?.map(([a, b, c]) => [a, b, tone(c)]),
      foam: seg.foam,
      text: seg.text,
      flag: seg.flag,
    }),
    [seg]
  );
  const t = useHull(spec);
  return (
    <mesh position={[0, y + seg.h / 2, 0]}>
      <cylinderGeometry args={[seg.rTop ?? seg.r, seg.r, seg.h, 72, 1, true]} />
      <meshStandardMaterial map={t.map} bumpMap={t.bump} bumpScale={0.5} metalness={seg.foam ? 0 : 0.2} roughness={seg.foam ? 0.85 : 0.48} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Tour de sauvetage : treillis, moteur et ailerons canard. */
function EscapeTower({ h, r, y }) {
  return (
    <group position={[0, y, 0]}>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 1.4, h * 0.2, Math.sin(a) * r * 1.4]} rotation={[Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]}>
            <cylinderGeometry args={[r * 0.08, r * 0.08, h * 0.42, 6]} />
            <Mat color="red" />
          </mesh>
        );
      })}
      <mesh position={[0, h * 0.62, 0]}>
        <cylinderGeometry args={[r * 0.7, r * 0.9, h * 0.45, 24]} />
        <Mat color="white" />
      </mesh>
      <mesh position={[0, h * 0.92, 0]}>
        <coneGeometry args={[r * 0.7, h * 0.16, 24]} />
        <Mat color="red" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={`n${i}`} position={[Math.cos((i * Math.PI) / 2) * r * 0.9, h * 0.42, Math.sin((i * Math.PI) / 2) * r * 0.9]} rotation={[0, -(i * Math.PI) / 2, -0.5]}>
          <coneGeometry args={[r * 0.25, r * 0.6, 12]} />
          <Mat {...DARK_METAL} />
        </mesh>
      ))}
    </group>
  );
}

function Booster({ spec, angle, distance }) {
  const { h, r, rTop = r, color, nose = 'cone', bands = [], text, flag, segments = 0 } = spec;
  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;
  const noseH = nose === 'none' ? r * 0.6 : r * 2.4;
  const joints = useMemo(
    () => [...bands, ...Array.from({ length: segments }, (_, i) => [(i + 1) / (segments + 1) - 0.006, (i + 1) / (segments + 1) + 0.006, 'grey'])],
    [bands, segments]
  );
  const seg = useMemo(() => ({ h, r, rTop, color, bands: joints, text, flag: flag ? { ...flag, u: (flag.u ?? 0) } : undefined }), [h, r, rTop, color, joints, text, flag]);
  return (
    <group position={[x, 0, z]} rotation={[0, -angle + Math.PI / 2, 0]}>
      <Hull seg={seg} y={0} />
      {nose === 'cone' && <Cyl r={rTop} rTop={0.06} h={noseH} y={h} color={color} />}
      {nose === 'ogive' && <Ogive r={rTop} h={noseH} y={h} color={color} />}
      {nose === 'none' && <Cyl r={rTop} rTop={rTop * 0.3} h={noseH} y={h} color={color} />}
      {/* Jupe arrière évasée */}
      <Cyl r={r * 1.18} rTop={r} h={r * 0.7} y={-r * 0.05} color={color} />
      <Bell r={r * 0.62} h={r * 1.0} y={0} />
    </group>
  );
}

function Cyl({ r, rTop, h, y = 0, color, seg = 48, mat }) {
  return (
    <mesh position={[0, y + h / 2, 0]}>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      {mat ?? <Mat color={color} />}
    </mesh>
  );
}

/** Fusée générique (dimensions réelles). */
export function Rocket({ spec }) {
  let y = 0;
  const parts = [];
  spec.stack.forEach((seg, i) => {
    if (seg.ogive) parts.push(<Ogive key={i} r={seg.r} h={seg.h} y={y} color={seg.color} blunt={0.08} />);
    else {
      parts.push(<Hull key={i} seg={seg} y={y} />);
      // Anneau de jonction entre étages.
      parts.push(
        <mesh key={`ring-${i}`} position={[0, y + seg.h, 0]}>
          <torusGeometry args={[(seg.rTop ?? seg.r) + 0.02, 0.06, 8, 64]} />
          <Mat {...DARK_METAL} />
        </mesh>
      );
      if (seg.fins) {
        for (let f = 0; f < seg.fins; f += 1) {
          const a = (f * Math.PI * 2) / seg.fins + Math.PI / 4;
          parts.push(<Fin key={`fin-${f}`} angle={a} r={seg.r} h={seg.h * 0.2} w={seg.r * 0.55} y={0} />);
          // Carénage moteur au pied de l'aileron.
          parts.push(
            <mesh key={`fair-${f}`} position={[Math.cos(-a) * seg.r * 0.82, 1.2, Math.sin(-a) * seg.r * 0.82]}>
              <coneGeometry args={[seg.r * 0.24, 3.4, 20]} />
              <Mat color="black" />
            </mesh>
          );
        }
      }
    }
    y += seg.h;
  });
  const base = spec.stack[0];
  const engines = spec.engines;
  const bells = [];
  if (engines) {
    for (let i = 0; i < engines.count; i += 1) {
      const center = (engines.count === 5 && i === 4) || engines.count === 1;
      const ring = engines.count === 5 ? 4 : engines.count;
      const a = (i / ring) * Math.PI * 2 + Math.PI / 4;
      const d = center ? 0 : base.r * 0.55;
      bells.push(<Bell key={i} r={engines.r} h={engines.h} y={0} x={Math.cos(a) * d} z={Math.sin(a) * d} />);
    }
    bells.push(
      <mesh key="plate" position={[0, -0.05, 0]}>
        <cylinderGeometry args={[base.r, base.r, 0.25, 48]} />
        <Mat {...DARK_METAL} />
      </mesh>
    );
  }
  const boosters = [];
  if (spec.boosters) {
    const { count } = spec.boosters;
    for (let i = 0; i < count; i += 1) {
      const angle = count === 2 ? i * Math.PI + Math.PI / 2 : (i / count) * Math.PI * 2 + Math.PI / 4;
      boosters.push(<Booster key={i} spec={spec.boosters} angle={angle} distance={base.r + spec.boosters.r * 0.92} />);
    }
  }
  return (
    <group position={[0, engines ? engines.h : 0, 0]}>
      {parts}
      {bells}
      {boosters}
      {spec.tower && <EscapeTower h={spec.tower.h} r={spec.tower.r} y={y} />}
    </group>
  );
}

/** Navette spatiale : réservoir externe, deux boosters, orbiteur en tuiles. */
export function Shuttle() {
  const { ppm } = useDetail();
  const white = useMemo(() => tileTextures(ppm, false), [ppm]);
  const black = useMemo(() => tileTextures(ppm, true), [ppm]);
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(11.9, 0);
    s.lineTo(11.9, 2.5);
    s.lineTo(2.2, 17);
    s.lineTo(0.6, 22);
    s.lineTo(0, 22);
    return s;
  }, []);
  const tail = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(7.8, 0);
    s.lineTo(7.8, 3);
    s.lineTo(1.8, 8.5);
    s.lineTo(0, 8.5);
    return s;
  }, []);
  const etSeg = useMemo(() => ({ h: 40, r: 4.2, color: 'orange', foam: true, panel: false }), []);
  const srbSeg = useMemo(() => ({ h: 40, r: 1.85, color: 'white', bands: [[0.24, 0.25, 'grey'], [0.49, 0.5, 'grey'], [0.74, 0.75, 'grey']] }), []);
  const bodySeg = useMemo(() => ({ h: 30, r: 2.6, color: '#ecebe6', text: { value: 'UNITED STATES', at: [0.25, 0.75], u: 0.25, size: 1.1 }, flag: { code: 'us', at: 0.88, u: 0.25, w: 2.4 } }), []);
  return (
    <group position={[0, 2, 0]}>
      <Hull seg={etSeg} y={0} />
      <Ogive r={4.2} h={6.9} y={40} color="#c96b26" />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 6, 0, 0]}>
          <Hull seg={srbSeg} y={0} />
          <Cyl r={1.85} rTop={0.12} h={5.5} y={40} color="white" />
          <Cyl r={2.3} rTop={1.85} h={1.8} y={-0.1} color="white" />
          <Bell r={1.3} h={2} y={0} />
        </group>
      ))}
      {/* Orbiteur, ventre contre le réservoir */}
      <group position={[0, 2, 6.8]}>
        <Hull seg={bodySeg} y={2} />
        <Ogive r={2.6} h={5} y={32} color="#ecebe6" />
        <mesh position={[0, 17, -1.7]}>
          <boxGeometry args={[5.2, 30, 1.6]} />
          <meshStandardMaterial map={black.map} bumpMap={black.bump} bumpScale={0.4} roughness={0.8} />
        </mesh>
        {/* Hublots du cockpit */}
        {[-0.7, 0, 0.7].map((x) => (
          <mesh key={x} position={[x, 32.6, 1.85]} rotation={[-0.5, 0, 0]}>
            <planeGeometry args={[0.55, 0.45]} />
            <meshStandardMaterial color="#05070a" metalness={0.9} roughness={0.05} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 2, 2, -1.4]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <mesh>
              <extrudeGeometry args={[wing, { depth: 0.3, bevelEnabled: false }]} />
              <meshStandardMaterial map={white.map} bumpMap={white.bump} bumpScale={0.3} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0, -0.3]}>
              <extrudeGeometry args={[wing, { depth: 0.3, bevelEnabled: false }]} />
              <meshStandardMaterial map={black.map} bumpMap={black.bump} bumpScale={0.3} roughness={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.3, 1, 2.2]} rotation={[0, -Math.PI / 2, 0]}>
          <extrudeGeometry args={[tail, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1 }]} />
          <meshStandardMaterial map={white.map} bumpMap={white.bump} bumpScale={0.3} roughness={0.7} />
        </mesh>
        {/* Nacelles OMS */}
        {[-1, 1].map((s) => (
          <group key={`oms${s}`} position={[s * 1.9, 2.5, 1.4]}>
            <Cyl r={0.9} h={5} y={0} color="#ecebe6" />
            <Bell r={0.35} h={0.9} y={0} />
          </group>
        ))}
        {[-1, 0, 1].map((i) => (
          <Bell key={i} r={1.15} h={2.6} y={2} x={i * 1.35} z={i === 0 ? 0.9 : -0.2} />
        ))}
      </group>
    </group>
  );
}

// --------------------------------------------------------------- satellites
function Box({ args, position, rotation, tint = 'gold' }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={args} />
      <FoilMat tint={tint} />
    </mesh>
  );
}

function Rod({ from, to, r = 0.03, mat = METAL }) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[r, r, dir.length(), 8]} />
      <Mat {...mat} />
    </mesh>
  );
}

function Sputnik() {
  return (
    <group position={[0, 0.62, 0]} rotation={[0.25, 0, 0]}>
      <mesh>
        <sphereGeometry args={[0.29, 64, 64]} />
        <meshStandardMaterial color="#e9ecef" metalness={1} roughness={0.06} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.292, 0.006, 8, 64]} />
        <Mat {...DARK_METAL} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const length = i % 2 ? 2.4 : 2.9;
        const base = [Math.cos(a) * 0.18, 0.18, Math.sin(a) * 0.18];
        const tip = [Math.cos(a) * 0.7, 0.18 - length * 0.9, Math.sin(a) * 0.7];
        return <Rod key={i} from={base} to={tip} r={0.009} mat={{ color: '#b9bec4', metal: 1, rough: 0.2 }} />;
      })}
    </group>
  );
}

function Hubble() {
  return (
    <group position={[0, 2.7, 0]} rotation={[0, 0, Math.PI / 2]}>
      {/* Coque arrière (feuille argentée) et tube optique (isolant) */}
      <mesh position={[0, -3.4, 0]}>
        <cylinderGeometry args={[2.15, 2.15, 6.4, 48]} />
        <FoilMat tint="silver" />
      </mesh>
      <mesh position={[0, 3.0, 0]}>
        <cylinderGeometry args={[2.1, 2.1, 6.4, 48]} />
        <meshStandardMaterial color="#e3e5e8" metalness={0.7} roughness={0.35} />
      </mesh>
      {[-0.2, 6.2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[2.13, 0.05, 8, 48]} />
          <Mat {...DARK_METAL} />
        </mesh>
      ))}
      {/* Porte d'ouverture, entrouverte */}
      <group position={[0, 6.2, 2.1]} rotation={[-0.9, 0, 0]}>
        <mesh position={[0, 0, -2.1]}>
          <cylinderGeometry args={[2.1, 2.1, 0.12, 48]} />
          <Mat {...METAL} />
        </mesh>
      </group>
      {/* Panneaux solaires */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Rod from={[0, -1.5, s * 2.1]} to={[0, -1.5, s * 3]} r={0.06} />
          <Panel w={2.6} h={12} position={[0, -1.5, s * 9.2]} rotation={[0, 0, 0]} />
        </group>
      ))}
      {/* Antennes grand gain sur leurs mâts */}
      {[-1, 1].map((s) => (
        <group key={`hga${s}`}>
          <Rod from={[s * 2.1, -1.0, 0]} to={[s * 4.2, -1.0, 0]} r={0.05} />
          <Dish r={0.65} depth={0.3} position={[s * 4.4, -1.0, 0]} rotation={[0, 0, s * -Math.PI / 2]} />
        </group>
      ))}
    </group>
  );
}

/** Générateur thermoélectrique à radio-isotope (RTG) avec ailettes. */
function RTG({ position }) {
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 0.55, 16]} />
        <Mat color="#4a4d52" metal={0.6} rough={0.5} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 6, 0]}>
          <boxGeometry args={[0.62, 0.5, 0.02]} />
          <Mat color="#3b3e43" metal={0.6} rough={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Voyager() {
  return (
    <group position={[0, 2, 0]}>
      <Dish r={1.85} depth={0.18} position={[0, 0.35, 0]} />
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 0.47, 10]} />
        <FoilMat tint="dark" />
      </mesh>
      {/* Disque d'or */}
      <mesh position={[0.95, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.16, 0.02, 32]} />
        <meshStandardMaterial color="#d4af37" metalness={1} roughness={0.18} />
      </mesh>
      {/* Bras du magnétomètre (treillis) */}
      <Rod from={[0.6, -0.1, 0.6]} to={[7, -0.4, 6]} r={0.025} />
      {/* Bras des RTG */}
      <Rod from={[-0.6, -0.15, 0.4]} to={[-2.6, -0.3, 1.6]} r={0.05} />
      <RTG position={[-2.0, -0.3, 1.25]} />
      <RTG position={[-2.6, -0.3, 1.6]} />
      <RTG position={[-3.2, -0.3, 1.95]} />
      {/* Bras scientifique et plateforme des caméras */}
      <Rod from={[0.2, -0.15, -0.7]} to={[0.8, -0.4, -3]} r={0.05} />
      <mesh position={[0.85, -0.45, -3.1]}>
        <boxGeometry args={[0.5, 0.35, 0.35]} />
        <FoilMat tint="dark" />
      </mesh>
      <mesh position={[1.05, -0.45, -3.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.4, 16]} />
        <Mat color="#d8dadf" metal={0.6} rough={0.3} />
      </mesh>
    </group>
  );
}

function Module({ r, l, position, rotation, panels, tint = 'mli' }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <cylinderGeometry args={[r, r, l, 32]} />
        {tint === 'mli' ? <meshStandardMaterial color="#e6e7e9" roughness={0.6} metalness={0.1} /> : <FoilMat tint={tint} />}
      </mesh>
      {[-l / 2, l / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[r * 0.55, r * 0.9, 0.5, 24]} />
          <Mat {...METAL} />
        </mesh>
      ))}
      {panels &&
        [-1, 1].map((s) => (
          <Panel key={s} w={panels[0]} h={panels[1]} position={[s * (r + panels[1] / 2 + 0.3), 0, 0]} rotation={[0, Math.PI / 2, 0]} arm={0.6} />
        ))}
    </group>
  );
}

function Mir() {
  const H = Math.PI / 2;
  return (
    <group position={[0, 4, 0]}>
      <Module r={2.1} l={13} rotation={[0, 0, H]} panels={[3, 10]} />
      <Module r={2.1} l={12} position={[0, 0, 7.5]} rotation={[H, 0, 0]} panels={[2.5, 8]} />
      <Module r={2.1} l={12} position={[0, 0, -7.5]} rotation={[H, 0, 0]} panels={[2.5, 8]} />
      <Module r={2.1} l={10} position={[0, 6, 0]} tint="silver" />
      <Module r={2.1} l={6} position={[-9.5, 0, 0]} rotation={[0, 0, H]} />
      <Module r={2} l={6} position={[9.5, 0, 0]} rotation={[0, 0, H]} panels={[2, 7]} tint="silver" />
      <mesh>
        <sphereGeometry args={[2.3, 32, 32]} />
        <Mat {...METAL} />
      </mesh>
    </group>
  );
}

function Tiangong() {
  const H = Math.PI / 2;
  return (
    <group position={[0, 4, 0]}>
      <Module r={2.1} l={16.6} rotation={[0, 0, H]} />
      <Module r={2.1} l={17.9} position={[-8.3, 0, 9]} rotation={[H, 0, 0]} panels={[4, 20]} />
      <Module r={2.1} l={17.9} position={[-8.3, 0, -9]} rotation={[H, 0, 0]} panels={[4, 20]} />
      <mesh position={[-8.3, 0, 0]}>
        <sphereGeometry args={[2.4, 32, 32]} />
        <Mat {...METAL} />
      </mesh>
      <Panel w={3} h={10} position={[3, 3.4, 0]} rotation={[0, 0, H]} arm={0.6} />
    </group>
  );
}

/** Roue à rayons (rovers lunaires). */
function Wheel({ r, width, position }) {
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[r, r, width, 32, 1, true]} />
        <meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.45} side={THREE.DoubleSide} wireframe={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, (s * width) / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, r * 0.06, 8, 32]} />
          <Mat {...METAL} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 8, 0]}>
          <boxGeometry args={[r * 1.9, width * 0.5, r * 0.05]} />
          <Mat {...DARK_METAL} />
        </mesh>
      ))}
    </group>
  );
}

function Wheels({ count, x, z0, dz, r, width = 0.18 }) {
  return Array.from({ length: count }, (_, i) =>
    [-1, 1].map((s) => <Wheel key={`${i}${s}`} r={r} width={width} position={[s * x, r, z0 + i * dz]} />)
  );
}

function Lunokhod() {
  return (
    <group>
      <Wheels count={4} x={0.9} z0={-1.1} dz={0.73} r={0.26} />
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[1.0, 0.75, 0.75, 40]} />
        <FoilMat tint="silver" />
      </mesh>
      <group position={[0, 1.25, -0.85]} rotation={[-1.15, 0, 0]}>
        <mesh position={[0, 0, 0.95]}>
          <cylinderGeometry args={[1.0, 1.0, 0.06, 40]} />
          <SolarMat />
        </mesh>
      </group>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 1.1, 1.0]} rotation={[0.3, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.2, 16]} />
          <Mat {...DARK_METAL} />
        </mesh>
      ))}
      <Rod from={[0.5, 1.2, 0.2]} to={[0.6, 2.1, 0.3]} r={0.015} />
      <Dish r={0.2} depth={0.4} position={[-0.5, 1.25, 0.3]} rotation={[0.6, 0, 0]} />
    </group>
  );
}

function Yutu() {
  return (
    <group>
      <Wheels count={3} x={0.7} z0={-0.6} dz={0.6} r={0.15} width={0.14} />
      <Box args={[1.0, 0.45, 1.4]} position={[0, 0.6, 0]} />
      {[-1, 1].map((s) => (
        <Panel key={s} w={0.9} h={1.2} position={[s * 1.05, 0.95, 0]} rotation={[0, 0, s * 0.5]} />
      ))}
      <Rod from={[0, 0.8, 0.5]} to={[0, 1.5, 0.5]} r={0.03} />
      <mesh position={[0, 1.6, 0.55]}>
        <boxGeometry args={[0.45, 0.15, 0.18]} />
        <Mat color="#2b2b2b" metal={0.4} rough={0.4} />
      </mesh>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[x, 1.6, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.05, 16]} />
          <meshStandardMaterial color="#0b0d12" metalness={0.9} roughness={0.05} />
        </mesh>
      ))}
      {/* Atterrisseur Chang'e 4 en arrière-plan */}
      <group position={[-1.9, 0, -1.6]} scale={0.8}>
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 1.1, 8]} />
          <FoilMat />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i * Math.PI) / 2;
          return <Rod key={i} from={[Math.cos(a) * 0.9, 1, Math.sin(a) * 0.9]} to={[Math.cos(a) * 1.6, 0.05, Math.sin(a) * 1.6]} r={0.05} />;
        })}
        <Panel w={1.4} h={1.1} position={[0, 2.0, 0]} rotation={[0.3, 0, 0]} />
      </group>
    </group>
  );
}

function Aryabhata() {
  // 26 faces : 8 faces latérales, 2 × 8 faces inclinées, 2 faces octogonales.
  return (
    <group position={[0, 0.9, 0]}>
      <mesh>
        <cylinderGeometry args={[0.7, 0.7, 0.62, 8]} />
        <SolarMat />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 0.5, 0]}>
          <cylinderGeometry args={[s > 0 ? 0.36 : 0.7, s > 0 ? 0.7 : 0.36, 0.38, 8]} />
          <SolarMat />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`c${s}`} position={[0, s * 0.69, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.02, 8]} />
          <FoilMat tint="silver" />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2;
        return <Rod key={i} from={[Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3]} to={[Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5]} r={0.008} />;
      })}
    </group>
  );
}

function Mangalyaan() {
  return (
    <group position={[0, 1.6, 0]}>
      <Box args={[1.5, 1.5, 1.5]} />
      {[0, 1, 2].map((i) => (
        <Panel key={i} w={1.5} h={1.75} position={[0, 0, 1.8 + i * 1.82]} arm={i === 0 ? 0.3 : 0} />
      ))}
      <Dish r={1.1} depth={0.22} position={[0, 0.78, 0]} />
      <mesh position={[0, -0.95, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 0.4, 16]} />
        <Mat {...DARK_METAL} />
      </mesh>
    </group>
  );
}

function Vikram() {
  return (
    <group>
      <Box args={[2, 1.2, 2]} position={[0, 1.2, 0]} />
      {[0, 1, 2, 3].map((i) => (
        <Panel key={i} w={1.6} h={1.0} position={[Math.sin((i * Math.PI) / 2) * 1.02, 1.25, Math.cos((i * Math.PI) / 2) * 1.02]} rotation={[Math.PI / 2, (i * Math.PI) / 2, 0]} />
      ))}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <group key={`l${i}`}>
            <Rod from={[Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9]} to={[Math.cos(a) * 1.65, 0.08, Math.sin(a) * 1.65]} r={0.06} />
            <mesh position={[Math.cos(a) * 1.65, 0.04, Math.sin(a) * 1.65]}>
              <cylinderGeometry args={[0.22, 0.25, 0.06, 20]} />
              <Mat {...METAL} />
            </mesh>
          </group>
        );
      })}
      <Dish r={0.3} depth={0.3} position={[0.5, 1.82, -0.5]} />
      {/* Rampe et rover Pragyan */}
      <mesh position={[0, 0.6, 1.75]} rotation={[0.55, 0, 0]}>
        <boxGeometry args={[0.7, 0.03, 1.4]} />
        <Mat {...METAL} />
      </mesh>
      <group position={[0, 0, 2.7]} scale={0.6}>
        <Wheels count={3} x={0.55} z0={-0.4} dz={0.4} r={0.12} width={0.1} />
        <Box args={[0.8, 0.3, 0.9]} position={[0, 0.45, 0]} />
        <Panel w={0.9} h={0.8} position={[0, 0.75, -0.1]} rotation={[0.3, 0, 0]} />
      </group>
    </group>
  );
}

function Rosetta() {
  return (
    <group position={[0, 2.3, 0]}>
      <Box args={[2.8, 2.1, 2.0]} tint="dark" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Rod from={[s * 1.4, 0, 0]} to={[s * 2.2, 0, 0]} r={0.06} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Panel key={i} w={2.25} h={2.6} position={[s * (3.6 + i * 2.65), 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          ))}
        </group>
      ))}
      <Dish r={1.1} depth={0.22} position={[0, 0, 1.15]} rotation={[Math.PI / 2, 0, 0]} />
      {/* Philae */}
      <group position={[0, -1.6, -0.8]}>
        <mesh>
          <cylinderGeometry args={[0.6, 0.6, 0.8, 6]} />
          <SolarMat />
        </mesh>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return <Rod key={i} from={[Math.cos(a) * 0.4, -0.35, Math.sin(a) * 0.4]} to={[Math.cos(a) * 0.9, -1.0, Math.sin(a) * 0.9]} r={0.03} />;
        })}
      </group>
    </group>
  );
}

function Galileo() {
  return (
    <group position={[0, 1.6, 0]}>
      <Box args={[1.2, 1.1, 2.7]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Rod from={[s * 0.6, 0, 0]} to={[s * 1.1, 0, 0]} r={0.05} />
          <Panel w={1.1} h={2.4} position={[s * 2.4, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          <Panel w={1.1} h={2.4} position={[s * 4.9, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        </group>
      ))}
      {/* Antenne de navigation (réseau d'éléments) */}
      <mesh position={[0, -0.6, 0.6]}>
        <boxGeometry args={[1.0, 0.1, 1.0]} />
        <Mat color="#e8e8e4" rough={0.5} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[((i % 3) - 1) * 0.3, -0.7, 0.3 + Math.floor(i / 3) * 0.3]}>
          <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
          <Mat {...METAL} />
        </mesh>
      ))}
      {/* Radiateurs des horloges */}
      <mesh position={[0, 0.58, -0.6]}>
        <boxGeometry args={[1.1, 0.02, 1.2]} />
        <meshStandardMaterial color="#f4f4f4" metalness={0.9} roughness={0.12} />
      </mesh>
    </group>
  );
}

function Juice() {
  return (
    <group position={[0, 2.6, 0]}>
      <Box args={[2.5, 4, 2.5]} tint="dark" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Rod from={[s * 1.25, 0, 0]} to={[s * 2.0, 0, 0]} r={0.07} />
          {/* Aile en croix : 5 panneaux par aile */}
          {[0, 1, 2].map((i) => (
            <Panel key={i} w={2.5} h={3.4} position={[s * (3.8 + i * 3.45), 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          ))}
          {[-1, 1].map((k) => (
            <Panel key={`x${k}`} w={2.5} h={3.4} position={[s * 7.25, k * 2.95, 0]} rotation={[0, Math.PI / 2, Math.PI / 2]} />
          ))}
        </group>
      ))}
      <Dish r={1.25} depth={0.2} position={[0, 2.05, 0]} />
      <Rod from={[0, 0, 1.25]} to={[0, 0, 10.5]} r={0.04} />
      <Rod from={[0, -1.5, -1.25]} to={[0, -1.5, -8]} r={0.025} />
    </group>
  );
}

function Shenzhou() {
  const sm = useMemo(() => ({ h: 2.9, r: 1.4, color: '#e8e8e6', text: { value: '中国航天', at: [0.15, 0.85], u: 0, stack: true, size: 0.55, color: '#c8102e' } }), []);
  const om = useMemo(() => ({ h: 2.8, r: 1.1, color: '#e8e8e6', flag: { code: 'cn', at: 0.7, u: 0, w: 0.9 } }), []);
  return (
    <group position={[0, 0.5, 0]}>
      <Hull seg={sm} y={0} />
      <Bell r={0.45} h={0.6} y={0} />
      {[-1, 1].map((s) => (
        <Panel key={s} w={1.2} h={7.5} position={[s * 5.4, 1.5, 0]} rotation={[0, Math.PI / 2, 0]} arm={0.4} />
      ))}
      <mesh position={[0, 4.15, 0]}>
        <cylinderGeometry args={[0.85, 1.25, 2.5, 48]} />
        <meshStandardMaterial color="#9d9b95" metalness={0.3} roughness={0.75} />
      </mesh>
      <Hull seg={om} y={5.4} />
      <Ogive r={1.1} h={0.6} y={8.2} color="#e8e8e6" />
      {[-1, 1].map((s) => (
        <Panel key={`o${s}`} w={0.8} h={2.6} position={[s * 2.6, 6.8, 0]} rotation={[0, Math.PI / 2, 0]} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------- combinaisons
function Limb({ from, to, r, color, rings = 0 }) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <group position={mid} quaternion={quat}>
      <mesh>
        <capsuleGeometry args={[r, dir.length(), 8, 20]} />
        <FabricMat color={color} />
      </mesh>
      {/* Articulations en soufflet (convolutes) */}
      {Array.from({ length: rings }, (_, i) => (
        <mesh key={i} position={[0, (i - (rings - 1) / 2) * r * 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * 1.02, r * 0.12, 8, 24]} />
          <FabricMat color={color} />
        </mesh>
      ))}
    </group>
  );
}

function Patch({ texture, position, rotation, size = [0.1, 0.065] }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} roughness={0.8} />
    </mesh>
  );
}

export function Suit({ spec }) {
  const { body, accent, accent2, helmet = '#f4f4f0', visor = 'gold', backpack, flag, helmetText } = spec;
  const flagTex = useMemo(() => (flag ? patchTexture('flag', flag) : null), [flag]);
  const helmetTex = useMemo(() => (helmetText ? patchTexture('text', helmetText) : null), [helmetText]);
  return (
    <group>
      {/* Jambes, genoux articulés, bottes */}
      <Limb from={[-0.13, 0.14, 0]} to={[-0.15, 0.86, 0]} r={0.105} color={body} rings={3} />
      <Limb from={[0.13, 0.14, 0]} to={[0.15, 0.86, 0]} r={0.105} color={body} rings={3} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.13, 0.07, 0.04]}>
          <mesh>
            <boxGeometry args={[0.2, 0.13, 0.34]} />
            <FabricMat color={accent2 ? '#dcdcdc' : '#e4e4e0'} />
          </mesh>
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[0.21, 0.03, 0.35]} />
            <Mat color="#2b2b2b" rough={0.9} />
          </mesh>
        </group>
      ))}
      {/* Torse */}
      <mesh position={[0, 1.23, 0]}>
        <capsuleGeometry args={[0.24, 0.42, 8, 24]} />
        <FabricMat color={body} />
      </mesh>
      {/* Boîtier de commande sur la poitrine, raccords bleu / rouge */}
      <mesh position={[0, 1.22, 0.25]}>
        <boxGeometry args={[0.24, 0.16, 0.08]} />
        <Mat color={accent} rough={0.5} metal={0.2} />
      </mesh>
      {[-0.06, 0, 0.06].map((x, i) => (
        <mesh key={x} position={[x, 1.24, 0.295]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.02, 12]} />
          <Mat color={['#c8102e', '#e0e0e0', '#1f4fa3'][i]} metal={0.6} rough={0.3} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`c${s}`} position={[s * 0.11, 1.05, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.05, 16]} />
          <Mat color={s < 0 ? '#c8102e' : '#1f4fa3'} metal={0.7} rough={0.3} />
        </mesh>
      ))}
      {accent2 && (
        <mesh position={[0, 1.42, 0.235]}>
          <boxGeometry args={[0.44, 0.04, 0.02]} />
          <Mat color={accent2} />
        </mesh>
      )}
      {flagTex && <Patch texture={flagTex} position={[-0.27, 1.42, 0.09]} rotation={[0, -0.6, 0]} />}
      {/* Bras, coudes articulés, gants */}
      <Limb from={[-0.32, 1.48, 0]} to={[-0.42, 0.98, 0.08]} r={0.085} color={body} rings={3} />
      <Limb from={[0.32, 1.48, 0]} to={[0.42, 0.98, 0.08]} r={0.085} color={body} rings={3} />
      {[-1, 1].map((s) => (
        <group key={`g${s}`} position={[s * 0.44, 0.85, 0.1]}>
          <mesh>
            <sphereGeometry args={[0.075, 20, 20]} />
            <Mat color={spec.gloves ?? '#3b3b3b'} rough={0.75} />
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.07, 0.015, 8, 24]} />
            <Mat {...METAL} />
          </mesh>
        </group>
      ))}
      {/* Anneau de cou et casque */}
      <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.035, 12, 40]} />
        <Mat color={accent2 ?? '#5c7cba'} metal={0.8} rough={0.25} />
      </mesh>
      <mesh position={[0, 1.78, 0]}>
        <sphereGeometry args={[0.2, 48, 48]} />
        <meshPhysicalMaterial color={helmet} roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      {helmetTex && <Patch texture={helmetTex} position={[0, 1.93, 0.08]} rotation={[-0.9, 0, 0]} size={[0.16, 0.06]} />}
      <mesh position={[0, 1.78, 0.012]}>
        <sphereGeometry args={[0.207, 48, 48, Math.PI / 2 - Math.PI / 2.6, Math.PI / 1.3, Math.PI / 3.2, Math.PI / 2.4]} />
        <meshPhysicalMaterial
          color={visor === 'gold' ? '#d9a91a' : '#1b2a3a'}
          metalness={visor === 'gold' ? 1 : 0.3}
          roughness={0.04}
          clearcoat={1}
          transparent={visor !== 'gold'}
          opacity={visor === 'gold' ? 1 : 0.6}
        />
      </mesh>
      {backpack && (
        <group position={[0, 1.25, -0.34]}>
          <mesh>
            <boxGeometry args={[0.5, 0.66, 0.24]} />
            <FabricMat color={body} />
          </mesh>
          <mesh position={[0, 0.42, 0.02]}>
            <boxGeometry args={[0.44, 0.18, 0.2]} />
            <FabricMat color={body} />
          </mesh>
        </group>
      )}
    </group>
  );
}

const SATELLITES = {
  sputnik: Sputnik,
  hubble: Hubble,
  voyager: Voyager,
  mir: Mir,
  tiangong: Tiangong,
  lunokhod: Lunokhod,
  yutu: Yutu,
  aryabhata: Aryabhata,
  mangalyaan: Mangalyaan,
  vikram: Vikram,
  rosetta: Rosetta,
  galileo: Galileo,
  juice: Juice,
  shenzhou: Shenzhou,
};

/**
 * Modèle d'un objet. `scale` : échelle d'exposition (salle) ;
 * la vue « Examiner » passe `display={false}` et cadre elle-même l'objet.
 */
export function ExhibitModel({ exhibit, display = true }) {
  const { model } = exhibit;
  let content = null;
  let scale = 1;
  if (model.type === 'rocket') {
    content = <Rocket spec={model} />;
    scale = ROCKET_SCALE;
  } else if (model.type === 'shuttle') {
    content = <Shuttle />;
    scale = ROCKET_SCALE;
  } else if (model.type === 'suit') {
    content = <Suit spec={model} />;
  } else {
    const Component = SATELLITES[model.type];
    content = Component ? <Component /> : null;
    scale = 1 / (exhibit.scale || 1);
  }
  return <group scale={display ? scale : 1}>{content}</group>;
}

/** Hauteur approximative d'un objet exposé (pour la caméra et l'éclairage). */
export function exhibitHeight(exhibit) {
  const { model } = exhibit;
  if (model.type === 'rocket') {
    const h = model.stack.reduce((s, x) => s + x.h, 0) + (model.tower?.h ?? 0) + (model.engines?.h ?? 0);
    return h * ROCKET_SCALE;
  }
  if (model.type === 'shuttle') return 56 * ROCKET_SCALE;
  if (model.type === 'suit') return 2;
  return 2.6;
}
