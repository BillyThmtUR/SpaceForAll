import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api';
import { Starfield } from '../components/hud/Hud';
import { STAGE_BY_ID, STAGES, XP_RULES } from '../shared/stages.mjs';
import MissionMap from './MissionMap';
import StageRun from './StageRun';
import StageResults from './StageResults';
import StageSheet from './StageSheet';
import Welcome from './Welcome';
import { LeaderboardModal, PlayerBar, ProfileModal } from './Panels';
import { applyGuestResult, emptyGuest, guestAsPlayer, guestCurrentStage, loadGuest, saveGuest } from './guest';
import './quiz.css';

/**
 * Mission Altitude : quiz gamifié.
 * Élève (code de classe / code de reprise) : tout est enregistré dans AtelierDB via l'API.
 * Mode libre : progression conservée dans le navigateur.
 */
export default function QuizApp() {
  const [student, setStudent] = useState(undefined); // undefined = chargement, null = aucun
  const [guest, setGuest] = useState(() => loadGuest());
  const [guestMode, setGuestMode] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);
  const [launchFrom, setLaunchFrom] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Mission Altitude · SpaceForAll';
    api('/play/me')
      .then(({ student: s }) => setStudent(s))
      .catch(() => setStudent(null));
  }, []);

  const player = useMemo(() => {
    if (student) return student;
    if (guestMode && guest) return guestAsPlayer(guest);
    return null;
  }, [student, guest, guestMode]);

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const start = async (stage, mode) => {
    setError('');
    try {
      const data = await api('/play/start', { method: 'POST', body: { stage: stage.id, mode, level: player.school?.level } });
      setSheet(null);
      setResult(null);
      setRun(data);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.message);
    }
  };

  const readFiche = async (stage) => {
    if (player.guest) {
      const next = { ...guest, fichesRead: [...new Set([...guest.fichesRead, stage.id])], xp: guest.xp + XP_RULES.fiche };
      setGuest(next);
      saveGuest(next);
      notify(`📚 Fiche lue : +${XP_RULES.fiche} XP`);
      return;
    }
    try {
      const res = await api(`/play/fiche/${stage.id}`, { method: 'POST' });
      setStudent(res.student);
      if (res.xp) notify(`📚 Fiche lue : +${res.xp} XP`);
    } catch (err) {
      setError(err.message);
    }
  };

  const finished = useCallback(
    (res) => {
      setResult(res);
      if (res.student) setStudent(res.student);
      else if (guest) {
        const next = applyGuestResult(guest, res);
        setGuest(next);
        saveGuest(next);
      }
    },
    [guest]
  );

  const backToMap = () => {
    const before = run ? STAGE_BY_ID.get(run.stage).index : null;
    setRun(null);
    if (result?.unlockedNext && before !== null) setLaunchFrom(before);
    setResult(null);
  };

  const logout = async () => {
    if (player?.guest) {
      setGuestMode(false);
      return;
    }
    await api('/play/logout', { method: 'POST' }).catch(() => {});
    setStudent(null);
  };

  if (student === undefined) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center font-Orbitron text-[var(--hud)] tracking-[0.3em] animate-pulse">
        <Starfield />
        LIAISON AVEC LE CENTRE DE CONTRÔLE…
      </main>
    );
  }

  if (!player) {
    return (
      <main className="relative min-h-[80vh] text-white">
        <Starfield />
        <Welcome
          onJoined={(s) => setStudent(s)}
          onGuest={(level) => {
            const g = guest && guest.level === level ? guest : emptyGuest(level);
            setGuest(g);
            saveGuest(g);
            setGuestMode(true);
          }}
        />
      </main>
    );
  }

  return (
    <main className="relative text-white">
      <Starfield />
      <AnimatePresence mode="wait">
        {run && !result && (
          <motion.div key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <StageRun run={run} player={player} guestProgress={player.guest ? { stages: guest.stages, badges: guest.badges, fichesRead: guest.fichesRead } : undefined} onFinish={finished} onQuit={() => setRun(null)} />
          </motion.div>
        )}
        {run && result && (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <StageResults result={result} run={run} onContinue={backToMap} onReplay={() => start(STAGE_BY_ID.get(run.stage), run.mode)} />
          </motion.div>
        )}
        {!run && (
          <motion.div key="map" className="flex flex-col h-[calc(100vh-96px)] min-h-[560px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <PlayerBar player={player} onProfile={() => setModal('profile')} onLeaderboard={() => setModal('leaderboard')} onLogout={logout} />
            {player.class && !player.guest && (
              <p className="text-center text-[0.7rem] text-white/60 mt-1">
                {player.school?.name} · {player.class.name} · {player.school?.levelLabel}
              </p>
            )}
            <div className="flex-1 min-h-0 mt-2">
              <MissionMap
                player={player.guest ? { ...player, currentStage: guestCurrentStage(guest) } : player}
                launchFrom={launchFrom}
                onLaunchDone={() => {
                  setLaunchFrom(null);
                  notify(`Nouvelle altitude : ${STAGES[player.currentStage].name} · ${STAGES[player.currentStage].altitudeLabel}`);
                }}
                onOpenStage={(s) => setSheet(STAGE_BY_ID.get(s.id))}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sheet && <StageSheet key="sheet" stage={sheet} player={player} onClose={() => setSheet(null)} onStart={start} onReadFiche={readFiche} />}
        {modal === 'profile' && <ProfileModal key="profile" player={player} guestStats={guest?.byTheme} onClose={() => setModal(null)} />}
        {modal === 'leaderboard' && <LeaderboardModal key="lb" onClose={() => setModal(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {(toast || error) && (
          <motion.div
            key={toast || error}
            className={`fixed left-1/2 top-24 -translate-x-1/2 z-[1200] hud-panel px-5 py-3 text-sm ${error ? 'text-[var(--hud-ko)]' : ''}`}
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            role="status"
            onClick={() => setError('')}
          >
            {error || toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
