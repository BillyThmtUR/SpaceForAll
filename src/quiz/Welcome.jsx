import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../api';
import { GlitchTitle, HudPanel } from '../components/hud/Hud';
import { MODES } from '../shared/stages.mjs';

function JoinClass({ onJoined }) {
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [initial, setInitial] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const check = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setPreview(await api(`/play/class/${encodeURIComponent(code)}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const register = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { student } = await api('/play/register', { method: 'POST', body: { code, firstName, lastInitial: initial } });
      setCreated(student);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="text-center">
        <p className="mb-2">Bienvenue à bord, <strong>{created.name}</strong> !</p>
        <p className="text-sm text-white/80 mb-3">Note ton <strong>code de reprise</strong> dans ton cahier : il te permet de retrouver ta fusée sur un autre appareil.</p>
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="font-Orbitron text-3xl tracking-[0.15em] text-[var(--hud-gold)] border border-[var(--hud-gold)] py-3 mb-4 select-all"
        >
          {created.resumeCode}
        </motion.div>
        <button type="button" className="hud-btn hud-btn--solid w-full" onClick={() => onJoined(created)}>
          C'est noté, au décollage ! 🚀
        </button>
      </div>
    );
  }

  if (!preview) {
    return (
      <form onSubmit={check}>
        <label className="hud-label" htmlFor="class-code">Code de classe (6 chiffres)</label>
        <input
          id="class-code"
          className="hud-input font-Orbitron text-2xl tracking-[0.4em] text-center"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="••••••"
        />
        {error && <p className="text-[var(--hud-ko)] text-sm mt-2" role="alert">{error}</p>}
        <button type="submit" className="hud-btn hud-btn--solid w-full mt-4" disabled={code.length !== 6 || busy}>
          {busy ? 'Vérification…' : 'Rejoindre'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={register}>
      <div className="mb-4 text-sm">
        <div className="font-Orbitron text-[var(--hud)]">{preview.school.name}</div>
        <div>
          Classe <strong>{preview.class.name}</strong> · {preview.school.levelLabel} · mode « {MODES[preview.class.mode]?.label} »
        </div>
      </div>
      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <div>
          <label className="hud-label" htmlFor="first-name">Prénom</label>
          <input id="first-name" className="hud-input" maxLength={20} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </div>
        <div>
          <label className="hud-label" htmlFor="initial">Initiale</label>
          <input id="initial" className="hud-input text-center uppercase" maxLength={1} value={initial} onChange={(e) => setInitial(e.target.value)} />
        </div>
      </div>
      <p className="text-xs text-white/60 mt-2">Seuls ton prénom et l'initiale de ton nom sont enregistrés.</p>
      {error && <p className="text-[var(--hud-ko)] text-sm mt-2" role="alert">{error}</p>}
      <div className="flex gap-2 mt-4">
        <button type="button" className="hud-btn hud-btn--ghost" onClick={() => setPreview(null)}>Retour</button>
        <button type="submit" className="hud-btn hud-btn--solid flex-1" disabled={!firstName.trim() || !initial.trim() || busy}>
          {busy ? 'Création…' : 'Créer mon équipage'}
        </button>
      </div>
    </form>
  );
}

function Resume({ onJoined }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { student } = await api('/play/resume', { method: 'POST', body: { resumeCode: code } });
      onJoined(student);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit}>
      <label className="hud-label" htmlFor="resume-code">Code de reprise</label>
      <input
        id="resume-code"
        className="hud-input font-Orbitron text-xl tracking-[0.15em] text-center uppercase"
        autoComplete="off"
        placeholder="VEGA-12345"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
      />
      {error && <p className="text-[var(--hud-ko)] text-sm mt-2" role="alert">{error}</p>}
      <button type="submit" className="hud-btn hud-btn--solid w-full mt-4" disabled={code.length < 7 || busy}>
        {busy ? 'Connexion…' : 'Reprendre ma mission'}
      </button>
    </form>
  );
}

function FreeMode({ onGuest }) {
  return (
    <div>
      <p className="text-sm text-white/80 mb-4">Joue sans compte : ta progression reste sur cet appareil. Choisis ton niveau :</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="hud-btn" onClick={() => onGuest('college')}>Collège</button>
        <button type="button" className="hud-btn" onClick={() => onGuest('lycee')}>Lycée</button>
      </div>
    </div>
  );
}

const TABS = [
  { id: 'join', label: 'Code de classe', icon: '🏫' },
  { id: 'resume', label: 'Reprendre', icon: '🔑' },
  { id: 'free', label: 'Mode libre', icon: '🌍' },
];

export default function Welcome({ onJoined, onGuest }) {
  const [tab, setTab] = useState('join');
  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <div className="text-center mb-8">
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 80 }} className="text-6xl mb-3" aria-hidden="true">
          🚀
        </motion.div>
        <GlitchTitle text="Mission Altitude" className="text-3xl sm:text-4xl" />
        <p className="mt-3 text-white/80">
          De la base de lancement jusqu'à Mars : réponds aux questions pour faire monter ta fusée, palier après palier.
        </p>
      </div>
      <HudPanel title="Identification de l'équipage" code="CREW-ID" scan>
        <div className="grid grid-cols-3 gap-2 mb-5" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`py-2 px-1 text-xs sm:text-sm border transition-colors ${tab === t.id ? 'bg-[var(--hud)] text-[var(--hud-dark)] border-[var(--hud)]' : 'border-[var(--hud-line)] hover:bg-[var(--hud-soft)]'}`}
            >
              <span aria-hidden="true">{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
            {tab === 'join' && <JoinClass onJoined={onJoined} />}
            {tab === 'resume' && <Resume onJoined={onJoined} />}
            {tab === 'free' && <FreeMode onGuest={onGuest} />}
          </motion.div>
        </AnimatePresence>
      </HudPanel>
    </div>
  );
}
