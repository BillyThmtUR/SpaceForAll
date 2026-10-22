import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import ArViewer, { arLabel, isMobileDevice, loadModelViewer } from './ArViewer';

/**
 * Bouton compact de réalité augmentée.
 * - Téléphone / tablette : ouvre la vue RA en plein écran.
 * - Ordinateur : génère à la demande un QR code à scanner avec le téléphone.
 */
export default function ArButton({ planet, className = '' }) {
  const mobile = useRef(isMobileDevice()).current;
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState('');
  const [status, setStatus] = useState(null);
  const url = `${window.location.origin}${process.env.PUBLIC_URL}/ra/${planet.id}`;
  const popover = useRef(null);

  // Sur téléphone, le module RA est préchargé pour que le bouton réagisse vite.
  useEffect(() => {
    if (mobile) loadModelViewer().catch(() => {});
  }, [mobile]);

  useEffect(() => {
    if (!open || mobile) return undefined;
    QRCode.toDataURL(url, { width: 320, margin: 1 }).then(setQr).catch(() => setQr(''));
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'mousedown' && popover.current && !popover.current.contains(e.target))) setOpen(false);
    };
    window.addEventListener('keydown', close);
    window.addEventListener('mousedown', close);
    return () => {
      window.removeEventListener('keydown', close);
      window.removeEventListener('mousedown', close);
    };
  }, [open, mobile, url]);

  if (mobile) {
    return (
      <>
        <button type="button" className={`hud-btn hud-btn--sm hud-btn--gold ${className}`} onClick={() => setOpen(true)}>
          📱 Réalité augmentée
        </button>
        {createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[1300] bg-[#05070b] flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                role="dialog"
                aria-modal="true"
                aria-label={`${planet.name} en réalité augmentée`}
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--hud-line)]">
                  <span className="font-Orbitron text-sm text-[var(--hud)]">RA · {planet.name}</span>
                  <button type="button" className="text-2xl text-white/80" onClick={() => setOpen(false)} aria-label="Fermer">
                    ✕
                  </button>
                </div>
                <div className="relative flex-1 min-h-0">
                  <div className="absolute inset-0">
                    <ArViewer planet={planet} minHeight="0" onStatus={setStatus} />
                  </div>
                </div>
                <p className="px-4 pb-4 text-xs text-white/70 text-center">
                  {status === 'unsupported'
                    ? "Cet appareil ne permet pas la RA dans le navigateur (Android compatible ARCore avec Chrome, ou iPhone / iPad avec Safari)."
                    : `Appuie sur le bouton, balaie le sol avec la caméra, puis touche l'écran pour poser ${arLabel(planet)}.`}
                </p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
      </>
    );
  }

  return (
    <div className={`relative inline-block ${className}`} ref={popover}>
      <button type="button" className="hud-btn hud-btn--sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        ▦ QR code réalité augmentée
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute z-50 bottom-full mb-2 left-1/2 -translate-x-1/2 w-60 hud-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            role="dialog"
            aria-label="QR code de réalité augmentée"
          >
            <div className="hud-panel__body !p-3 text-center">
              {qr ? <img src={qr} alt={`QR code vers ${url}`} className="mx-auto bg-white p-1.5 w-44 h-44" /> : <div className="w-44 h-44 mx-auto animate-pulse bg-white/10" />}
              <p className="text-[0.7rem] text-white/80 mt-2 leading-snug">
                Scanne avec ton téléphone pour poser {arLabel(planet)} dans ton salon.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
