import { createContext, useContext, useMemo } from 'react';
import * as THREE from 'three';

// =====================================================================
// Textures procédurales des maquettes (canvas) : coques de fusées avec
// lignes de panneaux, rivets, inscriptions et drapeaux ; feuille d'or
// froissée ; cellules solaires ; isolant orange ; tissu de combinaison.
// Chaque texture a son relief (bump map). La finesse dépend du contexte :
// basse dans la salle (beaucoup d'objets), haute dans la vue « Examiner ».
// =====================================================================

/** Pixels de texture par mètre réel. */
export const DetailContext = createContext({ ppm: 14, quality: 'museum' });
export const useDetail = () => useContext(DetailContext);

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(w));
  c.height = Math.max(4, Math.round(h));
  return c;
}

function toTexture(canvas, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

function cached(key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

// Bruit déterministe (même rendu à chaque chargement).
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function noise(g, w, h, amount, seed = 7, size = 1) {
  const rand = rng(seed);
  const count = Math.round((w * h) / (size * size * 6));
  for (let i = 0; i < count; i += 1) {
    const v = Math.round(rand() * 255);
    g.fillStyle = `rgba(${v},${v},${v},${amount * rand()})`;
    g.fillRect(rand() * w, rand() * h, size, size);
  }
}

// ---------------------------------------------------------------- drapeaux
export function drawFlag(g, code, x, y, w, h) {
  g.save();
  g.translate(x, y);
  const fill = (c, ...r) => {
    g.fillStyle = c;
    g.fillRect(...r);
  };
  if (code === 'us') {
    for (let i = 0; i < 13; i += 1) fill(i % 2 ? '#ffffff' : '#b22234', 0, (i * h) / 13, w, h / 13 + 0.5);
    fill('#3c3b6e', 0, 0, w * 0.4, (h * 7) / 13);
    g.fillStyle = '#fff';
    for (let r = 0; r < 5; r += 1) for (let c = 0; c < 6; c += 1) g.fillRect(w * 0.03 + c * w * 0.063, h * 0.04 + r * h * 0.1, Math.max(1, w * 0.018), Math.max(1, w * 0.018));
  } else if (code === 'ru') {
    fill('#ffffff', 0, 0, w, h / 3);
    fill('#0039a6', 0, h / 3, w, h / 3);
    fill('#d52b1e', 0, (2 * h) / 3, w, h / 3 + 0.5);
  } else if (code === 'su') {
    fill('#cc0000', 0, 0, w, h);
    g.fillStyle = '#ffd700';
    g.font = `${h * 0.3}px serif`;
    g.fillText('★', w * 0.08, h * 0.32);
  } else if (code === 'cn') {
    fill('#de2910', 0, 0, w, h);
    g.fillStyle = '#ffde00';
    g.font = `${h * 0.4}px serif`;
    g.fillText('★', w * 0.06, h * 0.42);
    g.font = `${h * 0.14}px serif`;
    [[0.33, 0.12], [0.4, 0.22], [0.4, 0.36], [0.33, 0.46]].forEach(([a, b]) => g.fillText('★', w * a, h * b + h * 0.08));
  } else if (code === 'in') {
    fill('#ff9933', 0, 0, w, h / 3);
    fill('#ffffff', 0, h / 3, w, h / 3);
    fill('#138808', 0, (2 * h) / 3, w, h / 3 + 0.5);
    g.strokeStyle = '#000080';
    g.lineWidth = Math.max(1, h * 0.02);
    g.beginPath();
    g.arc(w / 2, h / 2, h * 0.13, 0, Math.PI * 2);
    g.stroke();
  } else if (code === 'eu') {
    fill('#003399', 0, 0, w, h);
    g.fillStyle = '#ffcc00';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.arc(w / 2 + Math.cos(a) * h * 0.33, h / 2 + Math.sin(a) * h * 0.33, Math.max(1, h * 0.04), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 1;
  g.strokeRect(0, 0, w, h);
  g.restore();
}

// ---------------------------------------------------------------- coques
/**
 * Texture d'un segment de fusée. u fait le tour (u = 0 face +z), v va de bas en haut.
 * spec : { h, r, rTop, color, checker:[[a,b]], bands:[[a,b,color]], foam, text, flag, panel }
 */
export function hullTextures(spec, ppm) {
  const key = `hull:${ppm}:${JSON.stringify(spec)}`;
  return cached(key, () => {
    const rMax = Math.max(spec.r, spec.rTop ?? spec.r);
    const w = Math.min(2048, Math.max(64, 2 * Math.PI * rMax * ppm));
    const h = Math.min(2048, Math.max(32, spec.h * ppm));
    const pxm = h / spec.h; // pixels par mètre en hauteur
    const color = makeCanvas(w, h);
    const bump = makeCanvas(w, h);
    const g = color.getContext('2d');
    const b = bump.getContext('2d');
    const y = (frac) => h - frac * h; // v=0 en bas
    b.fillStyle = '#808080';
    b.fillRect(0, 0, w, h);

    g.fillStyle = spec.color;
    g.fillRect(0, 0, w, h);

    if (spec.foam) {
      // Isolant orange : marbrures et coulures verticales.
      const rand = rng(11);
      for (let i = 0; i < w * 0.6; i += 1) {
        const x = rand() * w;
        g.fillStyle = `rgba(${120 + rand() * 60},${50 + rand() * 30},10,${0.05 + rand() * 0.08})`;
        g.fillRect(x, 0, 1 + rand() * 3, h);
      }
      noise(g, w, h, 0.18, 23, 2);
      noise(b, w, h, 0.5, 29, 2);
    } else {
      noise(g, w, h, 0.05, 5, 1);
    }

    (spec.checker ?? []).forEach(([a, bb]) => {
      g.fillStyle = '#16171a';
      [0, 2].forEach((q) => g.fillRect((q / 4) * w, y(bb), w / 4, (bb - a) * h));
    });
    (spec.bands ?? []).forEach(([a, bb, c]) => {
      g.fillStyle = c;
      g.fillRect(0, y(bb), w, (bb - a) * h);
    });

    // Lignes de panneaux et rivets.
    if (spec.panel !== false && !spec.foam) {
      const ringStep = Math.max(1.2, spec.h / Math.max(1, Math.round(spec.h / 2.6)));
      g.strokeStyle = ppm >= 30 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.07)';
      b.strokeStyle = '#3a3a3a';
      g.lineWidth = Math.max(1, ppm / 28);
      b.lineWidth = Math.max(1, ppm / 22);
      for (let m = ringStep; m < spec.h - 0.1; m += ringStep) {
        const yy = h - m * pxm;
        g.beginPath();
        g.moveTo(0, yy);
        g.lineTo(w, yy);
        g.stroke();
        b.beginPath();
        b.moveTo(0, yy);
        b.lineTo(w, yy);
        b.stroke();
        if (ppm >= 30) {
          b.fillStyle = '#d0d0d0';
          const step = Math.max(4, ppm * 0.18);
          for (let x = 0; x < w; x += step) b.fillRect(x, yy - 3, 2, 2);
        }
      }
      const columns = 8;
      for (let i = 0; i < columns; i += 1) {
        const xx = ((i + 0.5) / columns) * w;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(xx, 0);
        g.lineTo(xx, h);
        g.stroke();
        g.globalAlpha = 1;
        b.beginPath();
        b.moveTo(xx, 0);
        b.lineTo(xx, h);
        b.stroke();
      }
    }

    // Inscriptions (verticales, lisibles de bas en haut ou lettres empilées).
    (Array.isArray(spec.text) ? spec.text : spec.text ? [spec.text] : []).forEach((t) => {
      const [a, bb] = t.at ?? [0.3, 0.9];
      const span = (bb - a) * h;
      const u = (t.u ?? 0) * w;
      g.fillStyle = t.color ?? '#1b1c20';
      if (t.stack) {
        const size = Math.min(span / t.value.length, (t.size ?? 1.4) * pxm);
        g.font = `900 ${size}px Arial Black, Arial, sans-serif`;
        g.textAlign = 'center';
        [...t.value].forEach((ch, i) => g.fillText(ch, u, y(bb) + size * (i + 0.85)));
      } else {
        const size = (t.size ?? 1.2) * pxm;
        // Lecture de haut en bas, comme sur les vraies fusées.
        g.save();
        g.translate(u - size * 0.35, y(bb));
        g.rotate(Math.PI / 2);
        g.font = `800 ${size}px Arial, sans-serif`;
        g.textAlign = 'left';
        g.fillText(t.value, 0, 0, span);
        g.restore();
      }
    });
    if (spec.flag) {
      const fw = (spec.flag.w ?? 2.4) * pxm;
      const fh = fw * 0.6;
      const u = (spec.flag.u ?? 0) * w;
      drawFlag(g, spec.flag.code, u - fw / 2, y(spec.flag.at ?? 0.6) - fh, fw, fh);
    }
    return { map: toTexture(color), bump: toTexture(bump, { srgb: false }) };
  });
}

// ------------------------------------------------------------- matériaux
export function foilTextures(ppm, tint = 'gold') {
  return cached(`foil:${tint}:${ppm}`, () => {
    const size = ppm >= 30 ? 512 : 256;
    const c = makeCanvas(size, size);
    const bmp = makeCanvas(size, size);
    const g = c.getContext('2d');
    const b = bmp.getContext('2d');
    const base = tint === 'gold' ? [201, 162, 39] : tint === 'silver' ? [200, 204, 210] : [42, 42, 46];
    g.fillStyle = `rgb(${base.join(',')})`;
    g.fillRect(0, 0, size, size);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, size, size);
    // Facettes froissées : triangles éclaircis / assombris.
    const rand = rng(tint.length * 31);
    for (let i = 0; i < size * 1.2; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const s = 6 + rand() * size * 0.08;
      const k = rand() * 0.5 - 0.25;
      g.fillStyle = k > 0 ? `rgba(255,240,200,${k * 0.6})` : `rgba(40,25,0,${-k * 0.7})`;
      b.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
      for (const ctx of [g, b]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + s, y + s * (rand() - 0.3));
        ctx.lineTo(x + s * (rand() - 0.3), y + s);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Coutures des couvertures isolantes.
    g.strokeStyle = 'rgba(60,40,0,0.35)';
    g.lineWidth = 2;
    for (let i = 1; i < 3; i += 1) {
      g.beginPath();
      g.moveTo(0, (i * size) / 3);
      g.lineTo(size, (i * size) / 3);
      g.stroke();
    }
    return { map: toTexture(c), bump: toTexture(bmp, { srgb: false }) };
  });
}

export function solarTextures(ppm) {
  return cached(`solar:${ppm}`, () => {
    const size = ppm >= 30 ? 512 : 256;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    g.fillStyle = '#c9ccd1';
    g.fillRect(0, 0, size, size);
    const cells = 8;
    const cell = size / cells;
    for (let i = 0; i < cells; i += 1) {
      for (let j = 0; j < cells; j += 1) {
        const x = i * cell + 1.5;
        const y = j * cell + 1.5;
        const grad = g.createLinearGradient(x, y, x + cell, y + cell);
        grad.addColorStop(0, '#13265e');
        grad.addColorStop(1, '#0a1638');
        g.fillStyle = grad;
        g.fillRect(x, y, cell - 3, cell - 3);
        g.fillStyle = 'rgba(190,200,220,0.55)';
        for (let k = 1; k < 4; k += 1) g.fillRect(x, y + (k * (cell - 3)) / 4, cell - 3, Math.max(1, size / 512));
      }
    }
    const bmp = makeCanvas(size, size);
    const b = bmp.getContext('2d');
    b.fillStyle = '#404040';
    b.fillRect(0, 0, size, size);
    b.fillStyle = '#909090';
    for (let i = 0; i < cells; i += 1) for (let j = 0; j < cells; j += 1) b.fillRect(i * cell + 1.5, j * cell + 1.5, cell - 3, cell - 3);
    return { map: toTexture(c), bump: toTexture(bmp, { srgb: false }) };
  });
}

/** Tissu de combinaison : trame, coutures matelassées. */
export function fabricTextures(hex, ppm) {
  return cached(`fabric:${hex}:${ppm}`, () => {
    const size = ppm >= 30 ? 512 : 256;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    g.fillStyle = hex;
    g.fillRect(0, 0, size, size);
    const bmp = makeCanvas(size, size);
    const b = bmp.getContext('2d');
    b.fillStyle = '#808080';
    b.fillRect(0, 0, size, size);
    // Trame tissée, discrète.
    for (let i = 0; i < size; i += 4) {
      g.fillStyle = 'rgba(0,0,0,0.018)';
      g.fillRect(i, 0, 1, size);
      g.fillRect(0, i, size, 1);
      b.fillStyle = 'rgba(0,0,0,0.04)';
      b.fillRect(i, 0, 1, size);
      b.fillRect(0, i, size, 1);
    }
    // Une couture surpiquée par tuile.
    g.strokeStyle = 'rgba(0,0,0,0.09)';
    b.strokeStyle = '#4a4a4a';
    g.lineWidth = 1.5;
    b.lineWidth = 2;
    g.setLineDash([5, 4]);
    b.setLineDash([5, 4]);
    for (const ctx of [g, b]) {
      ctx.beginPath();
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size, size / 2);
      ctx.stroke();
    }
    g.setLineDash([]);
    b.setLineDash([]);
    noise(g, size, size, 0.06, 3, 1);
    return { map: toTexture(c, { repeat: [1, 2] }), bump: toTexture(bmp, { srgb: false, repeat: [1, 2] }) };
  });
}

/** Tuiles de protection thermique de la navette (noires et blanches). */
export function tileTextures(ppm, black) {
  return cached(`tiles:${black}:${ppm}`, () => {
    const size = ppm >= 30 ? 1024 : 256;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    const n = 32;
    const s = size / n;
    const rand = rng(black ? 5 : 9);
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const v = black ? 20 + rand() * 25 : 225 + rand() * 25;
        g.fillStyle = `rgb(${v},${v},${v + (black ? 0 : -6)})`;
        g.fillRect(i * s, j * s, s - 1, s - 1);
      }
    }
    const bmp = makeCanvas(size, size);
    const b = bmp.getContext('2d');
    b.fillStyle = '#202020';
    b.fillRect(0, 0, size, size);
    b.fillStyle = '#a0a0a0';
    for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) b.fillRect(i * s, j * s, s - 1, s - 1);
    return { map: toTexture(c, { repeat: [3, 3] }), bump: toTexture(bmp, { srgb: false, repeat: [3, 3] }) };
  });
}

/** Petit écusson (drapeau ou texte) pour combinaisons et satellites. */
export function patchTexture(kind, value) {
  return cached(`patch:${kind}:${value}`, () => {
    const c = makeCanvas(256, 160);
    const g = c.getContext('2d');
    if (kind === 'flag') drawFlag(g, value, 0, 0, 256, 160);
    else {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 160);
      g.fillStyle = '#c8102e';
      g.font = '900 90px Arial Black, Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText(value, 128, 115, 240);
    }
    return toTexture(c);
  });
}

export function useHull(spec) {
  const { ppm } = useDetail();
  return useMemo(() => hullTextures(spec, ppm), [spec, ppm]);
}
