import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../api';
import { BADGES, STAGE_BY_ID, STAGES, rankFor } from '../shared/stages.mjs';
import { ProgressBar } from '../components/hud/Hud';
import { StrengthsWeaknesses, ThemeBars, ThemeRadar, rankThemes } from '../components/charts';
import { Modal } from './StageSheet';
import { setSoundEnabled, soundEnabled } from './sounds';

/** Barre du joueur : rang, XP, série, jokers, accès profil et classement. */
export function PlayerBar({ player, onProfile, onLeaderboard, onLogout }) {
  const rank = rankFor(player.xp);
  const into = rank.next ? (player.xp - rank.xp) / (rank.next.xp - rank.xp) : 1;
  const [sound, setSound] = useState(soundEnabled());
  return (
    <div className="hud-panel mx-2 sm:mx-4 mt-2">
      <div className="px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={onProfile} className="flex items-center gap-2 text-left" aria-label="Ouvrir mon profil">
          <span className="w-9 h-9 rounded-full bg-[var(--hud)] text-[var(--hud-dark)] flex items-center justify-center font-Orbitron font-bold">
            {player.name.charAt(0)}
          </span>
          <span>
            <span className="block text-sm text-white leading-tight">{player.name}</span>
            <span className="block text-[0.65rem] text-[var(--hud)] font-Orbitron tracking-wider">{rank.label}</span>
          </span>
        </button>
        <div className="flex-1 min-w-[140px]">
          <div className="flex justify-between text-[0.65rem] font-Orbitron text-white/70 mb-1">
            <span className="text-[var(--hud-gold)]">{player.xp} XP</span>
            <span>{rank.next ? `${rank.next.label} à ${rank.next.xp}` : 'Rang maximal'}</span>
          </div>
          <ProgressBar value={into} label="Progression vers le rang suivant" />
        </div>
        <div className="flex items-center gap-3 text-sm">
          {!player.guest && (
            <span title="Jours de jeu consécutifs" className={player.streak >= 2 ? 'text-orange-300' : 'text-white/60'}>
              🔥 {player.streak}
            </span>
          )}
          {!player.guest && <span title="Jokers 50/50">🃏 {player.jokers}</span>}
          <span title="Badges">🏅 {player.badges.length}</span>
          <button
            type="button"
            className="text-white/70 hover:text-white"
            aria-pressed={sound}
            aria-label={sound ? 'Couper le son' : 'Activer le son'}
            onClick={() => {
              setSoundEnabled(!sound);
              setSound(!sound);
            }}
          >
            {sound ? '🔊' : '🔇'}
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" className="hud-btn hud-btn--sm" onClick={onProfile}>Profil</button>
          {!player.guest && <button type="button" className="hud-btn hud-btn--sm" onClick={onLeaderboard}>Classement</button>}
          <button type="button" className="hud-btn hud-btn--sm hud-btn--ghost" onClick={onLogout}>{player.guest ? 'Changer' : 'Quitter'}</button>
        </div>
      </div>
    </div>
  );
}

export function ProfileModal({ player, guestStats, onClose }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (player.guest) {
      setStats({ byTheme: guestStats, ...rankThemes(guestStats), evaluations: {}, history: [] });
      return;
    }
    api('/play/stats').then(setStats).catch((e) => setError(e.message));
  }, [player, guestStats]);

  const rank = rankFor(player.xp);
  const cleared = STAGES.filter((s) => (player.stages[s.id]?.stars ?? 0) >= 1).length;
  const stars = Object.values(player.stages).reduce((s, v) => s + (v.stars ?? 0), 0);

  return (
    <Modal onClose={onClose} label="Mon profil" wide>
      <div className="hud-panel__head pr-10">
        <span>Dossier de l'astronaute</span>
        {player.resumeCode && <span className="hud-panel__code">Code de reprise : {player.resumeCode}</span>}
      </div>
      <div className="hud-panel__body">
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-full bg-[var(--hud)] text-[var(--hud-dark)] flex items-center justify-center font-Orbitron text-3xl font-bold">
            {player.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="font-Orbitron text-2xl text-white">{player.name}</div>
            <div className="text-sm text-[var(--hud)]">{rank.label} · {player.xp} XP</div>
            {player.school && !player.guest && <div className="text-xs text-white/60">{player.school.name} · {player.class?.name}</div>}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="hud-stat !border-l-0"><div className="hud-stat__label">Paliers</div><div className="hud-stat__value">{cleared}/{STAGES.length}</div></div>
            <div className="hud-stat !border-l-0"><div className="hud-stat__label">Étoiles</div><div className="hud-stat__value text-[var(--hud-gold)]">{stars}</div></div>
            <div className="hud-stat !border-l-0"><div className="hud-stat__label">Réussite</div><div className="hud-stat__value">{stats?.successRate ?? '—'}{stats?.successRate != null && ' %'}</div></div>
          </div>
        </div>

        {error && <p className="text-[var(--hud-ko)]">{error}</p>}
        {stats && (
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-Orbitron text-sm text-[var(--hud)] mb-3">Réussite par thématique</h3>
              <ThemeRadar byTheme={stats.byTheme} />
            </div>
            <div className="space-y-5">
              <ThemeBars byTheme={stats.byTheme} />
              <StrengthsWeaknesses strengths={stats.strengths} weaknesses={stats.weaknesses} emptyText="Joue encore quelques paliers pour les découvrir." />
            </div>
          </div>
        )}

        <h3 className="font-Orbitron text-sm text-[var(--hud)] mb-3">Badges</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6">
          {Object.entries(BADGES).map(([id, b], i) => {
            const earned = player.badges.includes(id);
            return (
              <motion.div key={id} className={`badge-tile ${earned ? '' : 'badge-tile--locked'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: earned ? 1 : 0.35, y: 0 }} transition={{ delay: i * 0.04 }} title={b.description}>
                <span className="text-3xl">{b.icon}</span>
                <span className="text-[0.65rem] font-Orbitron">{b.label}</span>
              </motion.div>
            );
          })}
        </div>

        {stats && Object.keys(stats.evaluations || {}).length > 0 && (
          <>
            <h3 className="font-Orbitron text-sm text-[var(--hud)] mb-2">Notes d'évaluation</h3>
            <div className="flex flex-wrap gap-2 mb-6">
              {Object.entries(stats.evaluations).map(([id, e]) => (
                <span key={id} className="hud-chip">
                  {STAGE_BY_ID.get(id)?.icon} {STAGE_BY_ID.get(id)?.name} : {e.score}/{e.total}
                </span>
              ))}
            </div>
          </>
        )}

        {stats?.history?.length > 0 && (
          <>
            <h3 className="font-Orbitron text-sm text-[var(--hud)] mb-2">Dernières parties</h3>
            <table className="hud-table">
              <thead>
                <tr><th>Palier</th><th>Mode</th><th>Score</th><th>XP</th><th>Date</th></tr>
              </thead>
              <tbody>
                {stats.history.map((h, i) => (
                  <tr key={i}>
                    <td>{STAGE_BY_ID.get(h.stage)?.name}</td>
                    <td>{h.mode === 'evaluation' ? 'Évaluation' : 'Entraînement'}</td>
                    <td>{h.score}/{h.total}</td>
                    <td className="text-[var(--hud-gold)]">+{h.xp}</td>
                    <td className="text-white/60">{new Date(h.at).toLocaleDateString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </Modal>
  );
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function LeaderboardModal({ onClose }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('total');
  const [error, setError] = useState('');
  useEffect(() => {
    api('/play/leaderboard').then(setData).catch((e) => setError(e.message));
  }, []);

  const rows = data
    ? tab === 'classes'
      ? data.classes.map((c) => ({ key: c.name, name: c.name, value: c.averageXp, sub: `${c.students} élève(s) · XP moyen`, isMe: c.isMine }))
      : [...data.students]
          .sort((a, b) => (tab === 'week' ? b.weekXp - a.weekXp : b.xp - a.xp))
          .map((s) => ({ key: s.name + s.xp, name: s.name, value: tab === 'week' ? s.weekXp : s.xp, sub: `${s.rank} · ${STAGES[s.stage]?.altitudeLabel}`, isMe: s.isMe }))
    : [];

  return (
    <Modal onClose={onClose} label="Classement">
      <div className="hud-panel__head pr-10">
        <span>Classement {data ? `· ${data.className}` : ''}</span>
      </div>
      <div className="hud-panel__body">
        <div className="grid grid-cols-3 gap-2 mb-5" role="tablist">
          {[
            ['total', 'Ma classe'],
            ['week', 'Cette semaine'],
            ['classes', 'Entre classes'],
          ].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`py-2 text-xs sm:text-sm border ${tab === id ? 'bg-[var(--hud)] text-[var(--hud-dark)] border-[var(--hud)]' : 'border-[var(--hud-line)]'}`}>
              {label}
            </button>
          ))}
        </div>
        {error && <p className="text-[var(--hud-ko)]">{error}</p>}
        {!data && !error && <p className="text-center text-white/60 animate-pulse">Réception des données…</p>}
        {rows.length >= 3 && (
          <div className="flex items-end justify-center gap-3 mb-6">
            {[1, 0, 2].map((pos) => (
              <motion.div
                key={pos}
                className={`flex flex-col items-center ${rows[pos].isMe ? 'text-[var(--hud-gold)]' : ''}`}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 * (pos + 1), type: 'spring' }}
              >
                <span className="text-3xl">{MEDALS[pos]}</span>
                <span className="text-sm text-center max-w-[90px] truncate">{rows[pos].name}</span>
                <div className="w-20 bg-[var(--hud-soft)] border border-[var(--hud-line)] flex items-start justify-center pt-1 font-Orbitron text-xs" style={{ height: [90, 64, 48][pos] }}>
                  {rows[pos].value}
                </div>
              </motion.div>
            ))}
          </div>
        )}
        <ol className="space-y-1">
          {rows.map((r, i) => (
            <motion.li
              key={r.key}
              className={`flex items-center gap-3 px-3 py-2 border ${r.isMe ? 'border-[var(--hud-gold)] bg-[rgba(237,195,20,0.1)]' : 'border-transparent'}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i, 15) * 0.03 }}
            >
              <span className="w-8 font-Orbitron text-sm text-white/70">{MEDALS[i] ?? i + 1}</span>
              <span className="flex-1">
                <span className="block">{r.name} {r.isMe && <span className="text-[var(--hud-gold)] text-xs">(toi)</span>}</span>
                <span className="block text-[0.65rem] text-white/50">{r.sub}</span>
              </span>
              <span className="font-Orbitron text-[var(--hud-gold)]">{r.value} XP</span>
            </motion.li>
          ))}
        </ol>
      </div>
    </Modal>
  );
}
