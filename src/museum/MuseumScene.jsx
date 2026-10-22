import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { HALL } from '../shared/museum';
import { ExhibitModel, exhibitHeight } from './models';
import { Building, Stanchions } from './architecture';
import { canvasTexture, wrapLines } from './canvas';

// =====================================================================
// Salle du musée : hall d'accueil puis une aile par institution.
// Éclairage muséographique : pénombre générale, douches de lumière chaude
// sur chaque objet (cônes visibles + flaques au sol), un groupe de spots
// réels qui suit le visiteur, bandeaux LED aux couleurs de chaque aile.
// =====================================================================

const WARM = '#ffd7a1';
// Grands satellites et stations : suspendus au plafond, comme dans les musées.
const HANGING = new Set(['hubble', 'voyager', 'rosetta', 'galileo', 'juice', 'mir', 'tiangong', 'mangalyaan']);
const VITRINE = new Set(['suit', 'sputnik', 'aryabhata']);
const HANG_Y = 3.4;
const EYE = 1.65;

// ------------------------------------------------------------- textures texte
/** Cartel de l'objet, posé sur un pupitre. */
function usePlaqueTexture(exhibit) {
  return useMemo(
    () =>
      canvasTexture(1024, 640, (g, w, h) => {
        g.fillStyle = '#101418';
        g.fillRect(0, 0, w, h);
        g.fillStyle = exhibit.wingColor;
        g.fillRect(0, 0, 14, h);
        g.fillStyle = exhibit.wingColor;
        g.font = '600 34px Orbitron, sans-serif';
        g.fillText(`${exhibit.wingName.toUpperCase()} · ${exhibit.year}`, 60, 80);
        g.fillStyle = '#ffffff';
        g.font = '800 64px Orbitron, sans-serif';
        wrapLines(g, exhibit.name, w - 120).slice(0, 2).forEach((l, i) => g.fillText(l, 60, 170 + i * 72));
        g.fillStyle = '#b8c4cc';
        g.font = '400 34px Montserrat, sans-serif';
        wrapLines(g, exhibit.subtitle, w - 120).slice(0, 2).forEach((l, i) => g.fillText(l, 60, 330 + i * 44));
        g.fillStyle = '#7f8b94';
        g.font = '400 28px Montserrat, sans-serif';
        const scale = exhibit.kind === 'rocket' ? 'Maquette au 1/10' : exhibit.kind === 'suit' ? 'Taille réelle' : `Échelle 1/${exhibit.scale ?? 1}`;
        g.fillText(`${scale}  ·  ${exhibit.stats[0].label} : ${exhibit.stats[0].value}`, 60, 560);
      }),
    [exhibit]
  );
}

/** Dégradé radial pour les flaques de lumière au sol. */
function useGlowTexture() {
  return useMemo(
    () =>
      canvasTexture(256, 256, (g, w) => {
        const grad = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        grad.addColorStop(0, 'rgba(255,225,180,0.9)');
        grad.addColorStop(0.45, 'rgba(255,210,150,0.35)');
        grad.addColorStop(1, 'rgba(255,200,140,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, w);
      }),
    []
  );
}

/** Dégradé vertical pour les cônes de lumière. */
function useConeTexture() {
  return useMemo(
    () =>
      canvasTexture(4, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(255,220,170,0.0)');
        grad.addColorStop(0.15, 'rgba(255,220,170,0.55)');
        grad.addColorStop(1, 'rgba(255,220,170,0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      }),
    []
  );
}

// ----------------------------------------------------------------- objets
function Exhibit({ exhibit, index, active, onSelect, glow, cone }) {
  const plaque = usePlaqueTexture(exhibit);
  const [x, , z] = exhibit.position;
  const isRocket = exhibit.kind === 'rocket';
  const hang = HANGING.has(exhibit.model.type);
  const plinthH = isRocket ? 0.35 : exhibit.kind === 'suit' ? 0.25 : hang ? 0.3 : 1.0;
  const objectY = hang ? HANG_Y : plinthH;
  const vitrine = VITRINE.has(exhibit.model.type);
  const facing = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const coneHeight = HALL.height - 0.6 - plinthH;
  const coneRadius = isRocket ? 2.4 : 1.6;

  return (
    <group position={[x, 0, z]}>
      {/* Socle */}
      {isRocket ? (
        <mesh position={[0, plinthH / 2, 0]} receiveShadow>
          <cylinderGeometry args={[2.3, 2.45, plinthH, 64]} />
          <meshStandardMaterial color="#1c1f24" metalness={0.4} roughness={0.35} />
        </mesh>
      ) : (
        <mesh position={[0, plinthH / 2, 0]}>
          <boxGeometry args={[2.2, plinthH, 2.2]} />
          <meshStandardMaterial color="#e9e6df" roughness={0.6} />
        </mesh>
      )}
      {/* Cordons de velours, ouverts côté mur */}
      {isRocket && <Stanchions radius={3.2} count={7} start={(exhibit.side > 0 ? 0 : Math.PI) + Math.PI * 0.2} />}
      <mesh position={[0, plinthH + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[isRocket ? 2.2 : 1.0, isRocket ? 2.26 : 1.04, 64]} />
        <meshBasicMaterial color={exhibit.wingColor} toneMapped={false} />
      </mesh>

      {/* Câbles de suspension */}
      {hang &&
        [-0.6, 0.6].map((dx) => (
          <mesh key={dx} position={[dx, (HANG_Y + 1.2 + HALL.height) / 2, 0]}>
            <cylinderGeometry args={[0.006, 0.006, HALL.height - HANG_Y - 1.2, 4]} />
            <meshBasicMaterial color="#8a8f96" />
          </mesh>
        ))}

      {/* Objet, cliquable */}
      <group
        position={[0, objectY, 0]}
        rotation={[0, exhibit.kind === 'suit' ? facing : facing * 0.4, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(index);
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <ExhibitModel exhibit={exhibit} />
      </group>

      {/* Vitrine de verre */}
      {vitrine && (
        <group position={[0, plinthH, 0]}>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[2.1, 2.3, 2.1]} />
            <meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.08} roughness={0.02} metalness={0} clearcoat={1} depthWrite={false} />
          </mesh>
          <lineSegments position={[0, 1.15, 0]}>
            <edgesGeometry args={[new THREE.BoxGeometry(2.1, 2.3, 2.1)]} />
            <lineBasicMaterial color="#9fb4c0" transparent opacity={0.5} />
          </lineSegments>
        </group>
      )}

      {/* Douche de lumière : cône visible + flaque au sol */}
      <mesh position={[0, plinthH + coneHeight / 2, 0]}>
        <cylinderGeometry args={[0.25, coneRadius, coneHeight, 32, 1, true]} />
        <meshBasicMaterial map={cone} transparent opacity={active ? 0.16 : 0.08} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[coneRadius * 3.2, coneRadius * 3.2]} />
        <meshBasicMaterial map={glow} transparent opacity={active ? 0.75 : 0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Lampe au plafond */}
      <mesh position={[0, HALL.height - 0.35, 0]}>
        <cylinderGeometry args={[0.18, 0.25, 0.5, 16]} />
        <meshStandardMaterial color="#111" emissive={WARM} emissiveIntensity={active ? 2 : 0.8} />
      </mesh>

      {/* Pupitre et cartel, côté allée */}
      <group position={[-exhibit.side * (isRocket ? 3.0 : 2.0), 0, isRocket ? 2.6 : 1.6]} rotation={[0, -exhibit.side * 0.5, 0]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.12, 1.0, 0.12]} />
          <meshStandardMaterial color="#2a2e34" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.08, 0.05]} rotation={[-0.6, 0, 0]}>
          <boxGeometry args={[1.1, 0.7, 0.04]} />
          <meshStandardMaterial color="#14181d" />
        </mesh>
        <mesh position={[0, 1.095, 0.073]} rotation={[-0.6, 0, 0]}>
          <planeGeometry args={[1.02, 0.64]} />
          <meshStandardMaterial map={plaque} emissive="#ffffff" emissiveMap={plaque} emissiveIntensity={0.55} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------- spots réels
/** Un nombre fixe de spots (pas de recompilation des shaders) déplacés vers les objets les plus proches. */
function FollowSpots({ exhibits, count }) {
  const lights = useRef([]);
  const { camera } = useThree();
  const tops = useMemo(
    () =>
      exhibits.map((e) => {
        const h = exhibitHeight(e);
        const ty = e.kind === 'rocket' ? h * 0.45 : HANGING.has(e.model.type) ? HANG_Y + 0.3 : e.kind === 'suit' ? 1.2 : 1.6;
        return { x: e.position[0], z: e.position[2], h, ty };
      }),
    [exhibits]
  );

  useFrame(() => {
    const p = camera.position;
    const nearest = tops
      .map((t, i) => ({ i, d: (t.x - p.x) ** 2 + (t.z - p.z) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, count);
    nearest.forEach(({ i }, k) => {
      const light = lights.current[k];
      if (!light) return;
      const t = tops[i];
      const rocket = t.h > 3;
      light.position.set(t.x * 0.55, HALL.height - 0.5, t.z + 3);
      light.target.position.set(t.x, t.ty, t.z);
      light.target.updateMatrixWorld();
      light.angle = rocket ? 0.42 : 0.26;
    });
  });

  return Array.from({ length: count }, (_, k) => (
    <spotLight
      key={k}
      ref={(el) => (lights.current[k] = el)}
      color={WARM}
      intensity={420}
      distance={40}
      angle={0.3}
      penumbra={0.65}
      decay={2}
    />
  ));
}

// ------------------------------------------------------------- caméra
/**
 * Visite guidée : la caméra glisse d'un arrêt à l'autre (position + point visé),
 * on peut regarder autour en faisant glisser. Visite libre : déplacement au
 * clavier (ZQSD / flèches) ou avec les boutons tactiles, regard à la souris/au doigt.
 */
function CameraRig({ nav, mode, stops, stopIndex, bounds, onMove }) {
  const { camera, gl } = useThree();
  const look = useRef(new THREE.Vector3(0, 8.6, -11.5));
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const lastReport = useRef(0);

  useEffect(() => {
    camera.position.set(0, EYE, 4);
    camera.lookAt(look.current);
  }, [camera]);

  // Glisser pour regarder.
  useEffect(() => {
    const el = gl.domElement;
    let dragging = null;
    const down = (e) => {
      dragging = { x: e.clientX, y: e.clientY, moved: 0 };
      nav.current.pointerDown = true;
    };
    const move = (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragging.x;
      const dy = e.clientY - dragging.y;
      dragging.x = e.clientX;
      dragging.y = e.clientY;
      dragging.moved += Math.abs(dx) + Math.abs(dy);
      const n = nav.current;
      if (n.mode === 'free') {
        n.yaw -= dx * 0.004;
        n.pitch = THREE.MathUtils.clamp(n.pitch - dy * 0.004, -1.2, 1.2);
      } else {
        n.dragYaw = THREE.MathUtils.clamp(n.dragYaw - dx * 0.004, -1.4, 1.4);
        n.dragPitch = THREE.MathUtils.clamp(n.dragPitch - dy * 0.004, -0.9, 0.9);
      }
    };
    const up = () => {
      dragging = null;
      nav.current.pointerDown = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [gl, nav]);

  // Passage en visite libre : on repart de l'orientation actuelle.
  useEffect(() => {
    const n = nav.current;
    if (n.mode === 'free') {
      euler.current.setFromQuaternion(camera.quaternion);
      n.yaw = euler.current.y;
      n.pitch = euler.current.x;
    } else {
      n.dragYaw = 0;
      n.dragPitch = 0;
    }
  }, [nav, camera, stopIndex, mode]);

  useFrame((_, dt) => {
    const n = nav.current;
    const delta = Math.min(dt, 0.1);
    if (n.mode === 'guided') {
      const stop = stops[stopIndex];
      const k = 1 - Math.exp(-delta * 1.8);
      camera.position.lerp(new THREE.Vector3(...stop.position), k);
      look.current.lerp(new THREE.Vector3(...stop.target), k);
      camera.lookAt(look.current);
      // Regard libre autour du point visé, qui revient doucement au centre.
      camera.rotateY(n.dragYaw);
      camera.rotateX(n.dragPitch);
      if (!n.pointerDown) {
        n.dragYaw *= 1 - delta * 0.6;
        n.dragPitch *= 1 - delta * 0.6;
      }
    } else {
      const speed = (n.keys.has('run') ? 7 : 3.4) * delta;
      const forward = (n.keys.has('forward') ? 1 : 0) - (n.keys.has('back') ? 1 : 0);
      const strafe = (n.keys.has('right') ? 1 : 0) - (n.keys.has('left') ? 1 : 0);
      if (n.keys.has('turnLeft')) n.yaw += delta * 1.6;
      if (n.keys.has('turnRight')) n.yaw -= delta * 1.6;
      const sin = Math.sin(n.yaw);
      const cos = Math.cos(n.yaw);
      camera.position.x += (-sin * forward + cos * strafe) * speed;
      camera.position.z += (-cos * forward - sin * strafe) * speed;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -bounds.x, bounds.x);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, bounds.zMin, bounds.zMax);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, EYE, 1 - Math.exp(-delta * 3));
      euler.current.set(n.pitch, n.yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler.current);
      look.current.copy(camera.position).add(new THREE.Vector3(0, 0, -4).applyQuaternion(camera.quaternion));
    }
    const now = performance.now();
    if (now - lastReport.current > 150) {
      lastReport.current = now;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      onMove({ x: camera.position.x, z: camera.position.z, heading: Math.atan2(dir.x, -dir.z) });
    }
  });
  return null;
}

export default function MuseumScene({ layout, stops, stopIndex, nav, mode, activeExhibit, onSelect, onMove, quality }) {
  const glow = useGlowTexture();
  const cone = useConeTexture();
  const bounds = useMemo(() => ({ x: HALL.width / 2 - 1, zMin: -layout.length + 2, zMax: 5 }), [layout.length]);
  const { camera } = useThree();

  // On ne dessine en détail que les objets proches (le brouillard masque le reste).
  const groups = useRef([]);
  useFrame(() => {
    layout.exhibits.forEach((e, i) => {
      const g = groups.current[i];
      if (g) g.visible = Math.abs(e.position[2] - camera.position.z) < 60;
    });
  });

  return (
    <>
      <color attach="background" args={['#07080b']} />
      <fog attach="fog" args={['#0b0c10', 24, 70]} />
      <hemisphereLight args={['#dfe6ff', '#2a2016', 0.9]} />
      <ambientLight intensity={0.3} />
      {/* Éclairage d'ambiance le long de l'allée (lumière rasante sur les murs) */}

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} color={WARM} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 40, 1]} />
        <Lightformer form="rect" intensity={1} color="#9fd8ff" position={[-6, 3, 0]} rotation-y={Math.PI / 2} scale={[30, 2, 1]} />
        <Lightformer form="rect" intensity={1} color="#ffffff" position={[6, 3, 0]} rotation-y={-Math.PI / 2} scale={[30, 2, 1]} />
      </Environment>
      <Building layout={layout} quality={quality} />
      {layout.exhibits.map((exhibit, i) => (
        <group key={exhibit.id} ref={(el) => (groups.current[i] = el)}>
          <Exhibit exhibit={exhibit} index={i} active={activeExhibit === i} onSelect={onSelect} glow={glow} cone={cone} />
        </group>
      ))}
      <FollowSpots exhibits={layout.exhibits} count={quality === 'high' ? 6 : 3} />
      <CameraRig nav={nav} mode={mode} stops={stops} stopIndex={stopIndex} bounds={bounds} onMove={onMove} />
    </>
  );
}

/** Arrêts de la visite guidée : accueil, entrée de chaque aile, chaque objet. */
export function buildStops(layout) {
  const stops = [{ type: 'lobby', label: "Hall d'accueil", position: [0, EYE, 4], target: [0, 8.6, -11.5] }];
  layout.wings.forEach((wing, w) => {
    stops.push({ type: 'wing', wing: w, label: wing.name, position: [0, EYE, wing.start + 3.5], target: [0, 4.6, wing.start - 6] });
    layout.exhibits.forEach((e, i) => {
      if (e.wing !== wing.id) return;
      const [x, , z] = e.position;
      const h = exhibitHeight(e);
      const hang = HANGING.has(e.model.type);
      const plinth = e.kind === 'rocket' ? 0.35 : e.kind === 'suit' ? 0.25 : hang ? HANG_Y - 1 : 1;
      const centerY = plinth + h / 2;
      const distance = Math.max(3.4, h * 0.95);
      const camX = THREE.MathUtils.clamp(x - e.side * distance, -HALL.width / 2 + 1.5, HALL.width / 2 - 1.5);
      const dx = Math.abs(camX - x);
      const dz = Math.sqrt(Math.max(0, distance * distance - dx * dx));
      stops.push({
        type: 'exhibit',
        wing: w,
        exhibit: i,
        label: e.name,
        position: [camX, EYE + Math.min(1.2, h * 0.08), z + Math.max(1.2, dz)],
        target: [x, Math.min(centerY, EYE + h * 0.35), z],
      });
    });
  });
  return stops;
}
