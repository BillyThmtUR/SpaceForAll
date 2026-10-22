import React, { useEffect, useRef, useState } from 'react';

// =====================================================================
// <model-viewer> (Google, licence Apache 2.0) servi en fichier statique
// (public/vendor) et chargé seulement quand on en a besoin. WebXR / Scene
// Viewer sur Android, Quick Look sur iPhone / iPad (USDZ généré à la volée).
// =====================================================================

const SCRIPT = `${process.env.PUBLIC_URL}/vendor/model-viewer-4.3.1.min.js`;
let loading = null;

export function loadModelViewer() {
  if (window.customElements?.get('model-viewer')) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = SCRIPT;
      script.onload = () => window.customElements.whenDefined('model-viewer').then(resolve);
      script.onerror = () => {
        loading = null;
        reject(new Error('Impossible de charger le module de réalité augmentée.'));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

export const isMobileDevice = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const arLabel = (planet) => (planet.name.toLowerCase().startsWith('l') ? planet.name.toLowerCase() : planet.name);

/** Aperçu 3D + bouton « Placer dans mon salon ». */
export default function ArViewer({ planet, minHeight = '60vh', onStatus }) {
  const viewer = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadModelViewer()
      .then(() => setReady(true))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const el = viewer.current;
    if (!ready || !el) return undefined;
    const onLoad = () => onStatus?.(el.canActivateAR ? 'ok' : 'unsupported');
    const onAr = (e) => e.detail?.status === 'failed' && onStatus?.('failed');
    el.addEventListener('load', onLoad);
    el.addEventListener('ar-status', onAr);
    return () => {
      el.removeEventListener('load', onLoad);
      el.removeEventListener('ar-status', onAr);
    };
  }, [ready, onStatus]);

  if (error) return <p className="p-6 text-[var(--hud-ko)]">{error}</p>;
  if (!ready) {
    return (
      <div className="flex items-center justify-center font-Orbitron text-[var(--hud)] tracking-[0.3em] animate-pulse" style={{ minHeight }}>
        CALIBRAGE DE LA RÉALITÉ AUGMENTÉE…
      </div>
    );
  }
  return (
    <model-viewer
      ref={viewer}
      src={`${process.env.PUBLIC_URL}/ar/${planet.id}.glb`}
      alt={`${planet.name} en 3D`}
      ar=""
      ar-modes="webxr scene-viewer quick-look"
      ar-scale="auto"
      ar-placement="floor"
      camera-controls=""
      auto-rotate=""
      rotation-per-second="12deg"
      shadow-intensity="1"
      exposure={planet.id === 'sun' ? '1.4' : '1.1'}
      environment-image="neutral"
      touch-action="pan-y"
      style={{ width: '100%', height: '100%', minHeight, background: 'transparent' }}
    >
      <button slot="ar-button" className="hud-btn hud-btn--gold whitespace-nowrap" style={{ position: 'absolute', left: '50%', bottom: 24, transform: 'translateX(-50%)' }}>
        📱 Placer dans mon salon
      </button>
    </model-viewer>
  );
}
