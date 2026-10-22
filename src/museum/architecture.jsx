import React, { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import { HALL } from '../shared/museum';
import { canvasTexture, seeded, SIGNATURE_FONT, wrapLines } from './canvas';

// =====================================================================
// Architecture du musée : dalles de pierre, murs enduits sur soubassement
// en bois, pilastres, moulures, plafond à poutres, portiques des salles,
// affiches encadrées, bancs, cordons de velours, et la signature
// « Musée Billy Thomont » (hall, portes, portiques, médaillon au sol).
// =====================================================================

const HALF = HALL.width / 2;
const GOLD = '#d8b25a';

// --------------------------------------------------------------- matières
function useStone() {
  return useMemo(
    () =>
      canvasTexture(
        1024,
        1024,
        (g, w, h) => {
          const rand = seeded(41);
          const n = 4;
          const s = w / n;
          for (let i = 0; i < n; i += 1) {
            for (let j = 0; j < n; j += 1) {
              const v = 34 + rand() * 10;
              g.fillStyle = `rgb(${v + 2},${v},${v - 2})`;
              g.fillRect(i * s, j * s, s, s);
              // Veines du marbre.
              g.strokeStyle = `rgba(200,195,185,${0.05 + rand() * 0.06})`;
              g.lineWidth = 1 + rand() * 2;
              for (let k = 0; k < 4; k += 1) {
                g.beginPath();
                let x = i * s + rand() * s;
                let y = j * s;
                g.moveTo(x, y);
                for (let t = 0; t < 8; t += 1) {
                  x += (rand() - 0.5) * s * 0.3;
                  y += s / 8;
                  g.lineTo(x, y);
                }
                g.stroke();
              }
            }
          }
          g.fillStyle = '#0d0e10';
          for (let i = 0; i <= n; i += 1) {
            g.fillRect(i * s - 2, 0, 4, h);
            g.fillRect(0, i * s - 2, w, 4);
          }
        },
        { repeat: [HALL.width / 6, 1] }
      ),
    []
  );
}

function usePlaster(color = '#4a4c51') {
  return useMemo(
    () =>
      canvasTexture(
        512,
        512,
        (g, w, h) => {
          g.fillStyle = color;
          g.fillRect(0, 0, w, h);
          const rand = seeded(13);
          for (let i = 0; i < 9000; i += 1) {
            const v = rand() > 0.5 ? 255 : 0;
            g.fillStyle = `rgba(${v},${v},${v},${rand() * 0.035})`;
            g.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 4);
          }
        },
        { repeat: [6, 2] }
      ),
    [color]
  );
}

function useWood() {
  return useMemo(
    () =>
      canvasTexture(
        1024,
        256,
        (g, w, h) => {
          const rand = seeded(77);
          g.fillStyle = '#3b2617';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 220; i += 1) {
            g.strokeStyle = `rgba(${rand() > 0.5 ? '120,80,45' : '25,15,8'},${0.12 + rand() * 0.15})`;
            g.lineWidth = 1 + rand() * 2;
            g.beginPath();
            const y = rand() * h;
            g.moveTo(0, y);
            g.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 20, w * 0.6, y + (rand() - 0.5) * 20, w, y + (rand() - 0.5) * 10);
            g.stroke();
          }
          // Joints des panneaux.
          g.fillStyle = 'rgba(0,0,0,0.6)';
          for (let x = 0; x < w; x += w / 4) g.fillRect(x, 0, 3, h);
          g.fillRect(0, 0, w, 4);
        },
        { repeat: [8, 1] }
      ),
    []
  );
}

// ------------------------------------------------------------- signature
function useSignaturePlate(lines) {
  return useMemo(
    () =>
      canvasTexture(1024, 512, (g, w, h) => {
        g.fillStyle = '#111317';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = GOLD;
        g.lineWidth = 6;
        g.strokeRect(18, 18, w - 36, h - 36);
        g.textAlign = 'center';
        g.fillStyle = GOLD;
        g.font = '600 46px Orbitron, sans-serif';
        g.fillText(lines.top, w / 2, 120);
        g.font = `160px ${SIGNATURE_FONT}`;
        g.fillStyle = '#f3dfa9';
        g.fillText(lines.signature, w / 2, 300);
        g.font = '400 34px Montserrat, sans-serif';
        g.fillStyle = 'rgba(243,223,169,0.75)';
        g.fillText(lines.bottom, w / 2, 420);
      }),
    [lines]
  );
}

function SignaturePlate({ lines, position, rotation, size = [4, 2] }) {
  const map = useSignaturePlate(lines);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[size[0] + 0.12, size[1] + 0.12, 0.05]} />
        <meshStandardMaterial color="#7a6230" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh>
        <planeGeometry args={size} />
        <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Medallion() {
  const map = useMemo(
    () =>
      canvasTexture(1024, 1024, (g, w) => {
        const c = w / 2;
        g.clearRect(0, 0, w, w);
        g.fillStyle = '#1b1d22';
        g.beginPath();
        g.arc(c, c, c - 4, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = GOLD;
        g.lineWidth = 10;
        [c - 20, c - 110].forEach((r) => {
          g.beginPath();
          g.arc(c, c, r, 0, Math.PI * 2);
          g.stroke();
        });
        // Rose des vents.
        g.fillStyle = 'rgba(216,178,90,0.25)';
        for (let i = 0; i < 8; i += 1) {
          g.save();
          g.translate(c, c);
          g.rotate((i * Math.PI) / 4);
          g.beginPath();
          g.moveTo(0, -(c - 130));
          g.lineTo(40, 0);
          g.lineTo(0, 0);
          g.closePath();
          g.fill();
          g.restore();
        }
        // Texte circulaire.
        g.fillStyle = GOLD;
        g.font = '700 58px Orbitron, sans-serif';
        const text = 'MUSÉE BILLY THOMONT · SPACEFORALL · ';
        [...text].forEach((ch, i) => {
          const a = (i / text.length) * Math.PI * 2 - Math.PI / 2;
          g.save();
          g.translate(c + Math.cos(a) * (c - 66), c + Math.sin(a) * (c - 66));
          g.rotate(a + Math.PI / 2);
          g.fillText(ch, -18, 20);
          g.restore();
        });
        g.textAlign = 'center';
        g.font = `300px ${SIGNATURE_FONT}`;
        g.fillStyle = '#f3dfa9';
        g.fillText('BT', c, c + 90);
      }),
    []
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -3]}>
      <circleGeometry args={[2.6, 96]} />
      <meshStandardMaterial map={map} metalness={0.4} roughness={0.35} transparent />
    </mesh>
  );
}

// ---------------------------------------------------------------- murs
/** Pan de mur : enduit, soubassement bois, plinthe, moulure, pilastres. */
function WallRun({ side, z0, z1, plaster, wood, color }) {
  const length = z0 - z1;
  const mid = (z0 + z1) / 2;
  const x = side * HALF;
  const ry = -side * (Math.PI / 2);
  const inset = (d) => x - side * d;
  const pilasters = [];
  for (let z = z0 - 4; z > z1 + 1; z -= 8) pilasters.push(z);
  return (
    <group>
      <mesh position={[x, HALL.height / 2, mid]} rotation={[0, ry, 0]}>
        <planeGeometry args={[length, HALL.height]} />
        <meshStandardMaterial map={plaster} roughness={0.92} />
      </mesh>
      {/* Soubassement en bois */}
      <mesh position={[inset(0.04), 0.6, mid]} rotation={[0, ry, 0]}>
        <boxGeometry args={[length, 1.2, 0.06]} />
        <meshStandardMaterial map={wood} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh position={[inset(0.07), 1.22, mid]} rotation={[0, ry, 0]}>
        <boxGeometry args={[length, 0.06, 0.12]} />
        <meshStandardMaterial color="#5a3c22" roughness={0.4} />
      </mesh>
      {/* Plinthe lumineuse aux couleurs de la salle */}
      {color && (
        <mesh position={[inset(0.08), 0.03, mid]} rotation={[0, ry, 0]}>
          <planeGeometry args={[length, 0.05]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      )}
      {/* Corniche */}
      <mesh position={[inset(0.15), HALL.height - 0.25, mid]} rotation={[0, ry, 0]}>
        <boxGeometry args={[length, 0.5, 0.3]} />
        <meshStandardMaterial color="#1a1c20" roughness={0.8} />
      </mesh>
      {pilasters.map((z) => (
        <mesh key={z} position={[inset(0.18), HALL.height / 2, z]}>
          <boxGeometry args={[0.36, HALL.height, 0.7]} />
          <meshStandardMaterial color="#25282e" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Bench({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.4, 0.08, 0.5]} />
        <meshStandardMaterial color="#6b4423" roughness={0.45} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.44, 0.44]} />
          <meshStandardMaterial color="#2c2f34" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** Poteaux et cordons de velours autour d'une fusée. */
export function Stanchions({ radius = 3.1, count = 6, start = 0.4 }) {
  const posts = useMemo(
    () => Array.from({ length: count }, (_, i) => {
      const a = start + (i / (count - 1)) * Math.PI * 1.6;
      return new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }),
    [radius, count, start]
  );
  const ropes = useMemo(
    () =>
      posts.slice(0, -1).map((p, i) => {
        const q = posts[i + 1];
        const mid = p.clone().add(q).multiplyScalar(0.5);
        mid.y = 0.72;
        const curve = new THREE.CatmullRomCurve3([p.clone().setY(0.92), mid, q.clone().setY(0.92)]);
        return new THREE.TubeGeometry(curve, 16, 0.025, 8, false);
      }),
    [posts]
  );
  return (
    <group>
      {posts.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.18, 0.2, 0.04, 24]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.92, 12]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.96, 0]}>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.2} />
          </mesh>
        </group>
      ))}
      {ropes.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color="#7a0f1d" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function ExitSign({ position, rotation }) {
  const map = useMemo(
    () =>
      canvasTexture(256, 96, (g, w, h) => {
        g.fillStyle = '#0b7a3b';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffffff';
        g.font = '700 44px Arial, sans-serif';
        g.fillText('🏃 SORTIE', 18, 64);
      }),
    []
  );
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[0.9, 0.34]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

// ------------------------------------------------------------- affiches
function usePosterTexture(exhibit) {
  return useMemo(
    () =>
      canvasTexture(768, 1024, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0b1020');
        grad.addColorStop(0.55, exhibit.wingColor);
        grad.addColorStop(1, '#0b0e13');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        const rand = seeded(exhibit.id.length * 97);
        for (let i = 0; i < 160; i += 1) {
          g.fillStyle = `rgba(255,255,255,${rand() * 0.8})`;
          g.fillRect(rand() * w, rand() * h * 0.5, 2, 2);
        }
        // Silhouette stylisée.
        g.fillStyle = 'rgba(255,255,255,0.9)';
        if (exhibit.kind === 'rocket') {
          g.beginPath();
          g.moveTo(w / 2, 170);
          g.quadraticCurveTo(w / 2 + 34, 240, w / 2 + 34, 300);
          g.lineTo(w / 2 + 34, 600);
          g.lineTo(w / 2 + 70, 660);
          g.lineTo(w / 2 - 70, 660);
          g.lineTo(w / 2 - 34, 600);
          g.lineTo(w / 2 - 34, 300);
          g.quadraticCurveTo(w / 2 - 34, 240, w / 2, 170);
          g.fill();
          g.fillStyle = 'rgba(255,190,90,0.85)';
          g.beginPath();
          g.moveTo(w / 2 - 40, 665);
          g.quadraticCurveTo(w / 2, 820, w / 2 + 40, 665);
          g.fill();
        } else {
          g.beginPath();
          g.arc(w / 2, 420, 150, 0, Math.PI * 2);
          g.strokeStyle = 'rgba(255,255,255,0.85)';
          g.lineWidth = 6;
          g.stroke();
          g.fillRect(w / 2 - 50, 380, 100, 80);
          g.fillRect(w / 2 - 260, 405, 190, 30);
          g.fillRect(w / 2 + 70, 405, 190, 30);
        }
        g.fillStyle = '#ffffff';
        g.font = '900 64px Orbitron, sans-serif';
        g.textAlign = 'center';
        wrapLines(g, exhibit.name.toUpperCase(), w - 80).slice(0, 2).forEach((l, i) => g.fillText(l, w / 2, 790 + i * 70));
        g.font = '500 34px Orbitron, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.8)';
        g.fillText(exhibit.year, w / 2, 930);
        g.font = `54px ${SIGNATURE_FONT}`;
        g.fillStyle = '#f3dfa9';
        g.fillText('Musée Billy Thomont', w / 2, 995);
      }),
    [exhibit]
  );
}

function Poster({ exhibit, side }) {
  const map = usePosterTexture(exhibit);
  const x = -side * (HALF - 0.06);
  const ry = side * (Math.PI / 2);
  return (
    <group position={[x, 4.2, exhibit.position[2]]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[2.55, 3.35, 0.06]} />
        <meshStandardMaterial color="#0f0f10" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <planeGeometry args={[2.25, 3.0]} />
        <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.35} toneMapped={false} />
      </mesh>
      {/* Éclairage de tableau */}
      <mesh position={[0, 1.85, 0.25]} rotation={[0.6, 0, 0]}>
        <boxGeometry args={[1.4, 0.06, 0.1]} />
        <meshStandardMaterial color="#222" emissive="#ffe2b5" emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 1.8, 0.12]}>
        <cylinderGeometry args={[0.015, 0.015, 0.3, 6]} />
        <meshStandardMaterial color="#888" metalness={0.8} />
      </mesh>
    </group>
  );
}

// --------------------------------------------------------- salles, hall
function useBannerTexture(wing) {
  return useMemo(
    () =>
      canvasTexture(1024, 1536, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, wing.color);
        grad.addColorStop(1, '#0b0e13');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 40; i += 1) g.fillRect(0, i * 40, w, 1);
        g.fillStyle = wing.accent;
        g.fillRect(80, 180, 160, 12);
        g.fillStyle = '#ffffff';
        g.font = '900 150px Orbitron, sans-serif';
        wrapLines(g, wing.name, w - 160).forEach((l, i) => g.fillText(l, 80, 380 + i * 160));
        g.font = '500 44px Montserrat, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.85)';
        wrapLines(g, wing.full, w - 160).forEach((l, i) => g.fillText(l, 80, 700 + i * 56));
        g.font = '600 40px Orbitron, sans-serif';
        g.fillStyle = wing.accent;
        g.fillText(`${wing.country} · depuis ${wing.founded}`, 80, 900);
        g.font = '400 38px Montserrat, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.8)';
        wrapLines(g, wing.intro, w - 160).forEach((l, i) => g.fillText(l, 80, 1020 + i * 52));
        g.font = `70px ${SIGNATURE_FONT}`;
        g.fillStyle = '#f3dfa9';
        g.fillText('Musée Billy Thomont', 80, h - 60);
      }),
    [wing]
  );
}

function useTitleTexture(wings) {
  return useMemo(
    () =>
      canvasTexture(2048, 1024, (g, w) => {
        g.fillStyle = '#0b0e13';
        g.fillRect(0, 0, w, 1024);
        g.textAlign = 'center';
        g.fillStyle = '#00d0e3';
        g.font = '600 56px Orbitron, sans-serif';
        g.fillText('SPACEFORALL PRÉSENTE', w / 2, 160);
        g.fillStyle = '#ffffff';
        g.font = '900 170px Orbitron, sans-serif';
        g.fillText("MUSÉE DE L'ESPACE", w / 2, 370);
        g.font = '400 52px Montserrat, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.fillText('Fusées, satellites et combinaisons des grandes agences spatiales', w / 2, 470);
        wings.forEach((wing, i) => {
          const x = 180 + i * ((w - 360) / (wings.length - 1));
          g.fillStyle = wing.color;
          g.fillRect(x - 150, 600, 300, 10);
          g.fillStyle = '#ffffff';
          g.font = '800 54px Orbitron, sans-serif';
          g.fillText(wing.name.split(' ')[0], x, 690);
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.font = '400 34px Montserrat, sans-serif';
          g.fillText(`Salle ${i + 1}`, x, 750);
        });
        g.font = `120px ${SIGNATURE_FONT}`;
        g.fillStyle = '#f3dfa9';
        g.fillText('Musée Billy Thomont', w / 2, 930);
      }),
    [wings]
  );
}

function Wing({ wing, index, quality, plaster, wood }) {
  const banner = useBannerTexture(wing);
  const plateLines = useMemo(() => ({ top: `SALLE ${index + 1} · ${wing.name.toUpperCase()}`, signature: 'Musée Billy Thomont', bottom: `${wing.country} · depuis ${wing.founded}` }), [wing, index]);
  return (
    <group>
      {[-1, 1].map((s) => (
        <WallRun key={s} side={s} z0={wing.start} z1={wing.end} plaster={plaster} wood={wood} color={wing.color} />
      ))}
      {/* Frise colorée */}
      {[-1, 1].map((s) => (
        <mesh key={`f${s}`} position={[s * (HALF - 0.02), HALL.height - 1.1, (wing.start + wing.end) / 2]} rotation={[0, -s * (Math.PI / 2), 0]}>
          <planeGeometry args={[wing.start - wing.end, 0.4]} />
          <meshStandardMaterial color={wing.color} emissive={wing.color} emissiveIntensity={0.3} />
        </mesh>
      ))}
      {/* Portique d'entrée avec plaque signée */}
      {[-1, 1].map((s) => (
        <mesh key={`p${s}`} position={[s * (HALF - 1.4), HALL.height / 2, wing.start - 0.4]}>
          <boxGeometry args={[2.8, HALL.height, 0.9]} />
          <meshStandardMaterial map={plaster} color="#9aa0a8" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, HALL.height - 1.6, wing.start - 0.4]}>
        <boxGeometry args={[HALL.width, 3.2, 0.9]} />
        <meshStandardMaterial map={plaster} color="#9aa0a8" roughness={0.85} />
      </mesh>
      <mesh position={[0, HALL.height - 3.22, wing.start + 0.06]}>
        <boxGeometry args={[HALL.width - 5.6, 0.06, 0.02]} />
        <meshBasicMaterial color={wing.color} toneMapped={false} />
      </mesh>
      <SignaturePlate lines={plateLines} position={[0, HALL.height - 1.6, wing.start + 0.07]} size={[3.6, 1.8]} />
      <ExitSign position={[-(HALF - 3.4), HALL.height - 3.6, wing.start - 0.86]} rotation={[0, Math.PI, 0]} />
      {/* Bannière suspendue à l'entrée de la salle */}
      <group position={[0, 7.4, wing.start - 4]}>
        <mesh>
          <planeGeometry args={[3.2, 4.8]} />
          <meshStandardMaterial map={banner} emissive="#ffffff" emissiveMap={banner} emissiveIntensity={0.45} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.5, 4.9, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 5, 4]} />
            <meshBasicMaterial color="#555" />
          </mesh>
        ))}
      </group>
      <Bench position={[0, 0, (wing.start + wing.end) / 2]} rotation={[0, Math.PI / 2, 0]} />
      {quality === 'high' && <pointLight position={[0, 9, wing.start - 6]} color={wing.color} intensity={8} distance={14} decay={2} />}
    </group>
  );
}

function EntranceDoors() {
  return (
    <group position={[0, 0, 6.9]} rotation={[0, Math.PI, 0]}>
      {/* Lumière du jour derrière les portes */}
      <mesh position={[0, 2.2, -0.08]}>
        <planeGeometry args={[4.6, 4.4]} />
        <meshBasicMaterial color="#cfe6ff" toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.1, 2.1, 0]}>
          <mesh>
            <boxGeometry args={[2.1, 4.2, 0.04]} />
            <meshPhysicalMaterial color="#d8ecf5" transparent opacity={0.25} roughness={0.05} metalness={0.1} />
          </mesh>
          <mesh position={[s * -0.85, 0, 0.05]}>
            <boxGeometry args={[0.05, 1.2, 0.06]} />
            <meshStandardMaterial color={GOLD} metalness={1} roughness={0.2} />
          </mesh>
        </group>
      ))}
      {[[-2.25, 2.2, 0.12, 4.6], [2.25, 2.2, 0.12, 4.6], [0, 4.45, 4.6, 0.12], [0, 2.1, 0.08, 4.3]].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.03]}>
          <boxGeometry args={[w, h, 0.12]} />
          <meshStandardMaterial color="#1b1c1f" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function Building({ layout, quality }) {
  const title = useTitleTexture(layout.wings);
  const stone = useStone();
  const plaster = usePlaster();
  const lobbyPlaster = usePlaster('#5a5b5f');
  const wood = useWood();
  const length = layout.length + 20;
  const centerZ = -length / 2 + 10;
  const floorMap = useMemo(() => {
    const t = stone.clone();
    t.repeat.set(HALL.width / 6, length / 6);
    t.needsUpdate = true;
    return t;
  }, [stone, length]);
  const lobbyLines = useMemo(() => ({ top: 'BIENVENUE AU', signature: 'Musée Billy Thomont', bottom: "L'espace accessible à tous · SpaceForAll" }), []);
  const doorLines = useMemo(() => ({ top: 'ENTRÉE', signature: 'Musée Billy Thomont', bottom: 'Ouvert à tous les curieux de l’espace' }), []);

  const beams = [];
  for (let z = 6; z > -layout.length; z -= 4) beams.push(z);

  return (
    <group>
      {/* Sol en dalles de pierre polie */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]}>
        <planeGeometry args={[HALL.width, length]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            map={floorMap}
            resolution={512}
            mirror={0.4}
            mixBlur={5}
            mixStrength={1.2}
            blur={[300, 100]}
            roughness={0.75}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            metalness={0.3}
          />
        ) : (
          <meshStandardMaterial map={floorMap} roughness={0.35} metalness={0.25} />
        )}
      </mesh>
      <Medallion />

      {/* Plafond à poutres et rails d'éclairage */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.height, centerZ]}>
        <planeGeometry args={[HALL.width, length]} />
        <meshStandardMaterial color="#0c0d10" roughness={1} />
      </mesh>
      {beams.map((z) => (
        <mesh key={z} position={[0, HALL.height - 0.3, z]}>
          <boxGeometry args={[HALL.width, 0.6, 0.35]} />
          <meshStandardMaterial color="#15171b" roughness={0.9} />
        </mesh>
      ))}
      {[-5.4, 5.4].map((x) => (
        <mesh key={x} position={[x, HALL.height - 0.65, centerZ]}>
          <boxGeometry args={[0.12, 0.06, length]} />
          <meshStandardMaterial color="#2b2e33" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      {/* Hall d'accueil */}
      {[-1, 1].map((s) => (
        <WallRun key={s} side={s} z0={7} z1={layout.wings[0].start} plaster={lobbyPlaster} wood={wood} />
      ))}
      <mesh position={[0, HALL.height / 2, 7]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL.width, HALL.height]} />
        <meshStandardMaterial map={lobbyPlaster} roughness={0.9} />
      </mesh>
      <EntranceDoors />
      <SignaturePlate lines={doorLines} position={[0, 5.6, 6.92]} rotation={[0, Math.PI, 0]} size={[4.2, 2.1]} />
      <SignaturePlate lines={lobbyLines} position={[-(HALF - 0.08), 4.2, -3]} rotation={[0, Math.PI / 2, 0]} size={[6, 3]} />
      <SignaturePlate lines={lobbyLines} position={[HALF - 0.08, 4.2, -3]} rotation={[0, -Math.PI / 2, 0]} size={[6, 3]} />
      {[-1, 1].map((s) => (
        <Bench key={s} position={[s * 5.5, 0, 1]} rotation={[0, Math.PI / 2, 0]} />
      ))}
      <group position={[0, 10.2, -11.5]} scale={0.85}>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[12.4, 6.4]} />
          <meshBasicMaterial color={GOLD} toneMapped={false} />
        </mesh>
        <mesh>
          <planeGeometry args={[12.2, 6.1]} />
          <meshStandardMaterial map={title} emissive="#ffffff" emissiveMap={title} emissiveIntensity={0.6} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Mur de fond */}
      <mesh position={[0, HALL.height / 2, -layout.length - 1]}>
        <planeGeometry args={[HALL.width, HALL.height]} />
        <meshStandardMaterial map={plaster} roughness={0.9} />
      </mesh>
      <SignaturePlate
        lines={{ top: 'FIN DE LA VISITE', signature: 'Merci ! Billy Thomont', bottom: 'Musée de l’espace · SpaceForAll' }}
        position={[0, 4.5, -layout.length - 0.95]}
        size={[5, 2.5]}
      />

      {layout.wings.map((wing, i) => (
        <Wing key={wing.id} wing={wing} index={i} quality={quality} plaster={plaster} wood={wood} />
      ))}
      {layout.exhibits.map((e) => (
        <Poster key={`poster-${e.id}`} exhibit={e} side={e.side} />
      ))}
    </group>
  );
}
