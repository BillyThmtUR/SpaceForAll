import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import { ExhibitModel } from './models';
import { DetailContext } from './textures';

// =====================================================================
// Vue « Examiner » : l'objet seul, sous un éclairage de studio, textures
// en haute définition. À l'ouverture la caméra plonge vers l'objet ; on
// tourne autour et on zoome librement (molette, pincement, boutons).
// =====================================================================

const TARGET_SIZE = 3;

/** Ramène l'objet à ~3 unités, posé au sol et centré. */
function Normalized({ children, onReady }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const group = ref.current;
    group.scale.setScalar(1);
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    const k = TARGET_SIZE / Math.max(size.x, size.y, size.z, 0.001);
    const center = box.getCenter(new THREE.Vector3());
    group.scale.setScalar(k);
    group.position.set(-center.x * k, -box.min.y * k, -center.z * k);
    onReady?.({ height: size.y * k, width: Math.max(size.x, size.z) * k });
  }, [onReady]);
  return <group ref={ref}>{children}</group>;
}

/** Zoom d'entrée puis commandes de zoom externes. */
function CameraDirector({ frame, zoomRequest, controls }) {
  const { camera } = useThree();
  const start = useRef(performance.now());
  const done = useRef(false);
  useEffect(() => {
    start.current = performance.now();
    done.current = false;
    camera.position.set(9, 6, 14);
  }, [frame, camera]);

  useEffect(() => {
    if (!zoomRequest || !controls.current) return;
    const c = controls.current;
    const dir = camera.position.clone().sub(c.target);
    const factor = zoomRequest.dir > 0 ? 0.75 : 1.33;
    const length = THREE.MathUtils.clamp(dir.length() * factor, c.minDistance, c.maxDistance);
    camera.position.copy(c.target).add(dir.setLength(length));
    c.update();
  }, [zoomRequest, camera, controls]);

  useFrame(() => {
    if (done.current || !frame) return;
    const t = Math.min(1, (performance.now() - start.current) / 1600);
    const k = 1 - Math.pow(1 - t, 3);
    const target = new THREE.Vector3(0, frame.height * 0.5, 0);
    const distance = Math.max(frame.height, frame.width) * 1.35 + 1;
    const end = new THREE.Vector3(distance * 0.55, frame.height * 0.55, distance);
    camera.position.lerpVectors(new THREE.Vector3(9, 6, 14), end, k);
    if (controls.current) {
      controls.current.target.copy(target);
      controls.current.update();
    } else camera.lookAt(target);
    if (t >= 1) done.current = true;
  });
  return null;
}

export default function Inspector({ exhibit, onClose }) {
  const [frame, setFrame] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [spin, setSpin] = useState(true);
  const controls = useRef();
  const detail = useMemo(() => ({ ppm: exhibit.kind === 'rocket' ? 40 : 160, quality: 'inspect' }), [exhibit]);
  const plinth = frame ? THREE.MathUtils.clamp(frame.width * 0.75, 0.9, 2.6) : 1.6;
  const scale = exhibit.kind === 'rocket' ? 'Maquette 1/10' : exhibit.kind === 'suit' ? 'Taille réelle' : `Échelle 1/${exhibit.scale ?? 1}`;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom({ dir: 1, t: Date.now() });
      if (e.key === '-') setZoom({ dir: -1, t: Date.now() });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[1250] bg-[#06070a]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Examiner ${exhibit.name}`}
    >
      <Canvas
        className="!absolute inset-0"
        dpr={[1, 2]}
        shadows
        camera={{ fov: 40, near: 0.02, far: 200, position: [9, 6, 14] }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={['#0b0d11']} />
        <fog attach="fog" args={['#0b0d11', 18, 40]} />
        <ambientLight intensity={0.25} />
        <spotLight position={[6, 10, 6]} angle={0.45} penumbra={0.6} intensity={260} color="#fff1dc" castShadow />
        <directionalLight position={[-6, 4, -4]} intensity={1.2} color="#9fd8ff" />
        <directionalLight position={[0, 3, 8]} intensity={0.6} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={3} color="#fff4e6" position={[0, 6, 4]} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#9fd8ff" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 6, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[6, 6, 1]} />
          <Lightformer form="ring" intensity={2} color="#ffd7a1" position={[0, 4, -6]} scale={3} />
        </Environment>
        <DetailContext.Provider value={detail}>
          <Suspense fallback={null}>
            <Normalized onReady={setFrame}>
              <ExhibitModel exhibit={exhibit} display={false} />
            </Normalized>
          </Suspense>
        </DetailContext.Provider>
        {/* Socle tournant */}
        <mesh position={[0, -0.03, 0]} receiveShadow scale={[plinth, 1, plinth]}>
          <cylinderGeometry args={[1, 1.04, 0.06, 96]} />
          <meshStandardMaterial color="#15181d" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[plinth, plinth, 1]}>
          <ringGeometry args={[0.96, 0.985, 96]} />
          <meshBasicMaterial color={exhibit.wingColor} toneMapped={false} />
        </mesh>
        <ContactShadows position={[0, 0.005, 0]} scale={plinth * 2.6} blur={2.2} opacity={0.65} far={4} resolution={512} />
        <OrbitControls
          ref={controls}
          enableDamping
          dampingFactor={0.08}
          autoRotate={spin}
          autoRotateSpeed={0.8}
          minDistance={0.25}
          maxDistance={16}
          maxPolarAngle={Math.PI * 0.95}
          onStart={() => setSpin(false)}
        />
        <CameraDirector frame={frame} zoomRequest={zoom} controls={controls} />
      </Canvas>

      {/* Cartel et commandes */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-3 pointer-events-none">
        <div className="hud-panel pointer-events-auto max-w-md">
          <div className="hud-panel__head" style={{ color: exhibit.wingColor }}>
            <span>{exhibit.wingName} · {exhibit.year}</span>
            <span className="hud-panel__code">{scale}</span>
          </div>
          <div className="hud-panel__body !py-3">
            <h2 className="font-Orbitron text-2xl text-white leading-tight">{exhibit.name}</h2>
            <p className="text-sm text-[var(--hud)]">{exhibit.subtitle}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {exhibit.stats.slice(0, 3).map((s) => (
                <span key={s.label} className="hud-chip">
                  {s.label} : {s.value}
                </span>
              ))}
            </div>
          </div>
        </div>
        <button type="button" className="hud-btn pointer-events-auto" onClick={onClose}>
          ✕ Retour au musée
        </button>
      </div>
      <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2 pointer-events-none">
        <div className="pointer-events-auto flex gap-2 hud-panel px-2 py-2">
          <button type="button" className="hud-btn hud-btn--sm" onClick={() => setZoom({ dir: 1, t: Date.now() })} aria-label="Zoomer">
            🔍 +
          </button>
          <button type="button" className="hud-btn hud-btn--sm" onClick={() => setZoom({ dir: -1, t: Date.now() })} aria-label="Dézoomer">
            🔍 −
          </button>
          <button type="button" className={`hud-btn hud-btn--sm ${spin ? 'hud-btn--solid' : ''}`} onClick={() => setSpin((v) => !v)} aria-pressed={spin}>
            ⟳ Rotation
          </button>
          <button type="button" className="hud-btn hud-btn--sm" onClick={() => setFrame((f) => (f ? { ...f } : f))}>
            Recadrer
          </button>
        </div>
      </div>
      <p className="absolute bottom-20 inset-x-0 text-center text-xs text-white/50 pointer-events-none">
        Glisser pour tourner autour · molette ou pincement pour zoomer · clic droit pour déplacer
      </p>
    </motion.div>,
    document.body
  );
}
