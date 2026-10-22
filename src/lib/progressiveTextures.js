import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// =====================================================================
// Chargement progressif des textures planétaires.
//
// Chaque texture existe en 512 px, 2K, 4K et 8K (public/textures/, voir
// scripts/make-texture-lods.py). On affiche d'abord la version 512 px
// (quelques Ko : la planète apparaît tout de suite, un peu floue), puis
// on la remplace par les niveaux supérieurs au fil des téléchargements.
// La progression est mesurée en octets réellement reçus.
//
// La résolution maximale dépend de l'appareil : taille de texture GPU,
// mémoire, écran tactile, mode économie de données.
// =====================================================================

const BASE = `${process.env.PUBLIC_URL}/textures`;
let manifestPromise = null;

export function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE}/manifest.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

let budget = null;

/** Largeur maximale de texture adaptée à l'appareil (2048, 4096 ou 8192). */
export function deviceTextureBudget() {
  if (budget) return budget;
  let gpuMax = 4096;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) gpuMax = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Pas de WebGL : la scène ne s'affichera pas, la valeur importe peu.
  }
  const touch = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
  const connection = navigator.connection || {};
  const slow = connection.saveData || /(^|-)2g|3g/.test(connection.effectiveType || '');
  let max = Math.min(gpuMax, touch ? 4096 : 8192);
  if (navigator.deviceMemory && navigator.deviceMemory < 4) max = Math.min(max, 4096);
  if (slow) max = Math.min(max, 2048);
  budget = { max, gpuMax, reason: slow ? 'économie de données' : touch ? 'appareil mobile' : max < 8192 ? 'carte graphique' : null };
  return budget;
}

/** Télécharge un fichier en rapportant les octets reçus. */
async function fetchWithProgress(url, signal, onBytes) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status} pour ${url}`);
  if (!response.body?.getReader) {
    const blob = await response.blob();
    onBytes(blob.size);
    return blob;
  }
  const reader = response.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes(value.byteLength);
  }
  return new Blob(chunks, { type: response.headers.get('content-type') || 'image/jpeg' });
}

/** Décodage hors du fil principal quand le navigateur le permet. */
async function blobToTexture(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
      const texture = new THREE.Texture(bitmap);
      texture.flipY = false;
      texture.needsUpdate = true;
      return texture;
    } catch {
      // Repli sur <img> ci-dessous.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    const texture = new THREE.Texture(image);
    texture.needsUpdate = true;
    return texture;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function disposeTexture(texture) {
  if (!texture) return;
  texture.image?.close?.();
  texture.dispose();
}

/**
 * Charge un ensemble de textures nommées ({ map: 'mars', bump: 'mars-bump' })
 * niveau par niveau. Renvoie les textures courantes et l'état du chargement :
 *   { textures, tier, nextTier, tiers, progress (0–1), done, error }
 * `limits` permet de plafonner certaines textures (ex. relief en 4K).
 */
export function useProgressiveTextures(names, { max, limits = {} } = {}) {
  const key = JSON.stringify(names);
  const [state, setState] = useState({ textures: {}, tier: 0, nextTier: null, tiers: [], progress: 0, done: false, error: null });
  const live = useRef({});

  useEffect(() => {
    const entries = Object.entries(names).filter(([, name]) => name);
    const controller = new AbortController();
    let cancelled = false;
    const current = {};
    live.current = current;

    (async () => {
      const manifest = await loadManifest();
      const ceiling = max ?? deviceTextureBudget().max;
      const plans = entries.map(([slot, name]) => {
        const cap = Math.min(ceiling, limits[slot] ?? ceiling);
        const levels = (manifest[name] || []).filter((l) => l.w <= cap);
        if (!levels.length && manifest[name]?.length) levels.push(manifest[name][0]);
        return { slot, name, levels };
      });
      // Paliers d'affichage 512 / 2K / 4K / 8K ; une texture native de 5400 px
      // est rangée dans le palier 8K (plus petit palier qui la contient).
      const bucket = (w) => [512, 2048, 4096, 8192].find((s) => w <= s) ?? 8192;
      const steps = [...new Set(plans.flatMap((p) => p.levels.map((l) => bucket(l.w))))].sort((a, b) => a - b);
      const totalBytes = plans.reduce((s, p) => s + p.levels.reduce((t, l) => t + l.bytes, 0), 0) || 1;
      const counter = { received: 0 };

      const emit = (patch) => !cancelled && setState((s) => ({ ...s, ...patch }));
      emit({ tiers: steps, progress: 0, done: false, error: null });

      for (const step of steps) {
        // Pour chaque palier, chaque texture prend son meilleur niveau ≤ palier.
        const batch = plans
          .map((p) => ({ ...p, level: [...p.levels].reverse().find((l) => bucket(l.w) <= step) }))
          .filter((p) => p.level && p.level.w > (current[p.slot]?.userData.w ?? 0));
        if (!batch.length) continue;
        emit({ nextTier: step });
        const loaded = await Promise.all(
          batch.map(async (p) => {
            const blob = await fetchWithProgress(`${BASE}/${p.name}/${p.level.file}`, controller.signal, (bytes) => {
              counter.received += bytes;
              emit({ progress: Math.min(0.999, counter.received / totalBytes) });
            });
            const texture = await blobToTexture(blob);
            texture.userData.w = p.level.w;
            return [p.slot, texture];
          })
        );
        if (cancelled) {
          loaded.forEach(([, t]) => disposeTexture(t));
          return;
        }
        const previous = loaded.map(([slot]) => current[slot]);
        for (const [slot, texture] of loaded) current[slot] = texture;
        emit({ textures: { ...current }, tier: step });
        // L'ancienne version est libérée une fois la nouvelle affichée.
        setTimeout(() => previous.forEach(disposeTexture), 500);
      }
      emit({ progress: 1, done: true, nextTier: null });
    })().catch((error) => {
      if (!cancelled && error.name !== 'AbortError') setState((s) => ({ ...s, error: error.message, done: true }));
    });

    return () => {
      cancelled = true;
      controller.abort();
      setTimeout(() => Object.values(current).forEach(disposeTexture), 500);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, max]);

  return state;
}

export const tierLabel = (w) => (w >= 8192 ? '8K' : w >= 4096 ? '4K' : w >= 2048 ? '2K' : `${w || 512}px`);
