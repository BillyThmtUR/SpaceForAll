import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';

const RING_URL = `${process.env.PUBLIC_URL}/data/textures/saturnRing.glb`;

function Lights({ lights }) {
  return lights.map((l, i) =>
    l.type === 'point' ? (
      <pointLight key={i} color={l.color} position={l.position} intensity={l.intensity} />
    ) : (
      <directionalLight key={i} color={l.color} position={l.position} intensity={l.intensity} />
    )
  );
}

/** Netteté maximale sous les angles rasants. */
function useAnisotropy(textures) {
  const { gl } = useThree();
  useEffect(() => {
    const max = gl.capabilities.getMaxAnisotropy();
    for (const texture of Object.values(textures)) {
      if (texture && texture.anisotropy !== max) {
        texture.anisotropy = max;
        texture.needsUpdate = true;
      }
    }
  }, [gl, textures]);
}

function Rings() {
  const { nodes, materials } = useGLTF(RING_URL);
  return (
    <mesh
      rotation={[Math.PI / 0.99, 0, 0]}
      scale={[0.0045, 0.0045, 0.0045]}
      geometry={nodes.RingsTop.geometry}
      material={materials.SaturnRings}
    />
  );
}

/** Éruptions de particules autour du Soleil. */
function SolarFlares({ count = 30, radius = 3.7 }) {
  const ref = useRef();
  const data = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const velocities = [];
    const lifetimes = [];
    const spawn = (i) => {
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.random() * Math.PI;
      const r = radius + Math.random() * 0.2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(theta);
      lifetimes[i] = 50 + Math.floor(Math.random() * 100);
    };
    for (let i = 0; i < count; i += 1) {
      spawn(i);
      velocities.push(
        new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1)
          .normalize()
          .multiplyScalar(0.005 + Math.random() * 0.007)
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry, positions, velocities, lifetimes, spawn };
  }, [count, radius]);

  useEffect(() => () => data.geometry.dispose(), [data]);

  useFrame(() => {
    const { positions, velocities, lifetimes, spawn, geometry } = data;
    for (let i = 0; i < count; i += 1) {
      lifetimes[i] -= 1;
      positions[i * 3] += velocities[i].x;
      positions[i * 3 + 1] += velocities[i].y;
      positions[i * 3 + 2] += velocities[i].z;
      const d = Math.hypot(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      if (d > radius + 0.8 || lifetimes[i] <= 0) spawn(i);
    }
    geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={data.geometry}>
      <pointsMaterial color="#ffbf51" size={0.06} transparent opacity={0.5} />
    </points>
  );
}

function Body({ scene, textures, overlayOpacity }) {
  const surface = useRef();
  const overlay = useRef();
  useAnisotropy(textures);

  useFrame(() => {
    const axis = scene.spinAxis || 'y';
    if (surface.current) surface.current.rotation[axis] += scene.spin;
    if (overlay.current) overlay.current.rotation.y += scene.overlaySpin ?? scene.spin;
  });

  const tilt = scene.tilt ? [0, 0, THREE.MathUtils.degToRad(scene.tilt)] : [0, 0, 0];

  return (
    <group>
      <mesh ref={surface} rotation={tilt}>
        <sphereGeometry args={[scene.radius, 96, 96]} />
        <meshPhongMaterial map={textures.map} bumpMap={textures.bump ?? null} bumpScale={scene.bumpScale ?? 0} />
      </mesh>
      {textures.overlay && (
        <mesh ref={overlay}>
          <sphereGeometry args={[scene.radius * (scene.overlayScale ?? 1.03), 96, 96]} />
          <meshPhongMaterial
            map={textures.overlay}
            transparent
            opacity={overlayOpacity ?? scene.overlayOpacity ?? 0.5}
            depthWrite={false}
            alphaTest={0.01}
          />
        </mesh>
      )}
      {scene.rings && (
        <Suspense fallback={null}>
          <Rings />
        </Suspense>
      )}
      {scene.flares && <SolarFlares radius={scene.radius} />}
    </group>
  );
}

/**
 * Scène 3D d'un astre. Les textures (progressives) sont fournies par le
 * parent ; la sphère n'apparaît qu'une fois la première version reçue.
 */
export default function PlanetScene({ scene, textures, lights, overlayOpacity }) {
  return (
    <Canvas
      camera={{ position: [0, 0, scene.cameraZ ?? 10], fov: 50 }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      aria-label="Modèle 3D interactif : faites glisser pour tourner l'astre"
    >
      <Lights lights={lights ?? scene.lights} />
      {textures.map && <Body scene={scene} textures={textures} overlayOpacity={overlayOpacity} />}
      <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.6} />
      {scene.bloom && (
        <EffectComposer>
          <Bloom luminanceThreshold={scene.bloom.threshold} luminanceSmoothing={scene.bloom.smoothing} intensity={scene.bloom.intensity} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
