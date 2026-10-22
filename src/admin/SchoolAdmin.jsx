import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../api';
import { HudPanel } from '../components/hud/Hud';
import { ActivityBars, StrengthsWeaknesses, ThemeBars } from '../components/charts';
import { MODES } from '../shared/stages.mjs';
import { AdminShell, ClassReportView, ConfirmDelete, CopyButton, KpiRow, LoginCard, ModeSelect, ProjectCode, QrCode } from './common';

const quizUrl = () => `${window.location.origin}/quiz`;

function NewClassForm({ onCreated }) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [mode, setMode] = useState('former');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { class: cls } = await api('/ecole/classes', { method: 'POST', body: { name, grade, mode } });
      setName('');
      setGrade('');
      onCreated(cls);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
        <div>
          <label className="hud-label" htmlFor="class-name">Nom de la classe</label>
          <input id="class-name" className="hud-input" placeholder="5e A" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="hud-label" htmlFor="class-grade">Niveau</label>
          <input id="class-grade" className="hud-input" placeholder="5e, 2nde…" maxLength={20} value={grade} onChange={(e) => setGrade(e.target.value)} />
        </div>
      </div>
      <div>
        <span className="hud-label" id="mode-label">Mode de la classe</span>
        <ModeSelect value={mode} onChange={setMode} />
      </div>
      {error && <p className="text-[var(--hud-ko)] text-sm">{error}</p>}
      <button type="submit" className="hud-btn hud-btn--solid" disabled={!name.trim() || busy}>
        {busy ? 'Création…' : '+ Créer la classe'}
      </button>
    </form>
  );
}

function ClassCard({ cls, onChange, onOpen, onProject, onDelete }) {
  const [busy, setBusy] = useState(false);
  const patch = async (body) => {
    setBusy(true);
    try {
      const { class: updated } = await api(`/ecole/classes/${cls.id}`, { method: 'PATCH', body });
      onChange(updated);
    } finally {
      setBusy(false);
    }
  };
  const rotate = async () => {
    if (!window.confirm("Générer un nouveau code ? L'ancien ne permettra plus de rejoindre la classe (les élèves déjà inscrits gardent leur accès).")) return;
    const { class: updated } = await api(`/ecole/classes/${cls.id}/rotate-code`, { method: 'POST' });
    onChange(updated);
  };
  return (
    <motion.div layout className={`hud-panel ${cls.isActive ? '' : 'opacity-60'}`}>
      <div className="hud-panel__head">
        <span>{cls.name} {cls.grade && <span className="text-white/60">· {cls.grade}</span>}</span>
        <span className="hud-panel__code">{cls.isActive ? 'ACTIVE' : 'ARCHIVÉE'}</span>
      </div>
      <div className="hud-panel__body space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="hud-stat__label">Code de classe</div>
            <div className="font-Orbitron text-3xl tracking-[0.2em] text-white">{cls.joinCode}</div>
          </div>
          <QrCode text={quizUrl()} size={72} />
          <div className="grid grid-cols-3 gap-3 text-center flex-1 min-w-[200px]">
            <div><div className="hud-stat__label">Élèves</div><div className="font-Orbitron text-xl">{cls.students}</div></div>
            <div><div className="hud-stat__label">XP moyen</div><div className="font-Orbitron text-xl text-[var(--hud-gold)]">{cls.averageXp}</div></div>
            <div><div className="hud-stat__label">Réussite</div><div className="font-Orbitron text-xl">{cls.successRate ?? '—'}{cls.successRate != null && '%'}</div></div>
          </div>
        </div>
        <div>
          <span className="hud-label">Mode</span>
          <ModeSelect id={`mode-${cls.id}`} value={cls.mode} onChange={(mode) => mode !== cls.mode && patch({ mode })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="hud-btn hud-btn--sm hud-btn--solid" onClick={() => onOpen(cls)}>📊 Rapport de la classe</button>
          <button type="button" className="hud-btn hud-btn--sm" onClick={() => onProject(cls)}>📽 Projeter le code</button>
          <CopyButton text={`Rejoins la mission SpaceForAll : ${quizUrl()} — code de classe ${cls.joinCode}`} label="Copier l'invitation" />
          <button type="button" className="hud-btn hud-btn--sm" onClick={rotate}>Nouveau code</button>
          <button type="button" className="hud-btn hud-btn--sm hud-btn--ghost" disabled={busy} onClick={() => patch({ isActive: !cls.isActive })}>
            {cls.isActive ? 'Archiver' : 'Réactiver'}
          </button>
          <button type="button" className="hud-btn hud-btn--sm hud-btn--danger" onClick={() => onDelete(cls)}>Supprimer</button>
        </div>
      </div>
    </motion.div>
  );
}

export default function SchoolAdmin() {
  const { token } = useParams();
  const [state, setState] = useState({ status: 'loading' });
  const [overview, setOverview] = useState(null);
  const [report, setReport] = useState(null);
  const [projected, setProjected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOverview = useCallback(() => api('/ecole/overview').then(setOverview), []);

  useEffect(() => {
    document.title = 'Espace enseignant · SpaceForAll';
    api(`/ecole/me?link=${encodeURIComponent(token)}`)
      .then(({ school }) => {
        setState({ status: 'in', school });
        loadOverview();
      })
      .catch(() =>
        api(`/ecole/link/${encodeURIComponent(token)}`)
          .then((info) => setState({ status: 'login', info }))
          .catch((e) => setState({ status: 'invalid', message: e.message }))
      );
  }, [token, loadOverview]);

  const login = async ({ loginId, password }) => {
    setBusy(true);
    setLoginError('');
    try {
      const { school } = await api('/ecole/login', { method: 'POST', body: { adminToken: token, loginId, password } });
      setState({ status: 'in', school });
      loadOverview();
    } catch (e) {
      setLoginError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await api('/ecole/logout', { method: 'POST' }).catch(() => {});
    setState({ status: 'login', info: { name: state.school?.name } });
    setOverview(null);
  };

  const openReport = async (cls) => {
    setReport({ loading: true, cls });
    try {
      setReport(await api(`/ecole/classes/${cls.id}/report`));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setReport({ error: e.message, cls });
    }
  };

  const removeClass = async () => {
    setBusy(true);
    setDeleteError('');
    try {
      await api(`/ecole/classes/${deleting.id}`, { method: 'DELETE', body: { confirm: deleting.name } });
      setDeleting(null);
      loadOverview();
    } catch (e) {
      setDeleteError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (state.status === 'loading') return <AdminShell title="Espace enseignant"><p className="animate-pulse">Connexion…</p></AdminShell>;
  if (state.status === 'invalid') return <AdminShell title="Lien invalide"><p>{state.message}</p></AdminShell>;
  if (state.status === 'login') {
    return (
      <AdminShell title="Espace enseignant" subtitle={state.info?.name}>
        <LoginCard
          title="Accès enseignant"
          subtitle={`${state.info?.name ?? ''}${state.info?.city ? ` · ${state.info.city}` : ''} — identifiants transmis par l'administrateur SpaceForAll.`}
          fields={[
            { name: 'loginId', label: 'Identifiant', autoComplete: 'username' },
            { name: 'password', label: 'Mot de passe', type: 'password', autoComplete: 'current-password' },
          ]}
          busy={busy}
          error={loginError}
          onSubmit={login}
        />
      </AdminShell>
    );
  }

  const school = state.school;
  const updateClass = (updated) =>
    setOverview((o) => ({ ...o, classes: o.classes.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)) }));

  return (
    <AdminShell
      title={report?.class ? `Rapport · ${report.class.name}` : school.name}
      subtitle={`${school.city ? `${school.city} · ` : ''}${school.levelLabel} · questions et fiches adaptées au niveau ${school.levelLabel.toLowerCase()}`}
      actions={
        <>
          {report && <button type="button" className="hud-btn hud-btn--sm" onClick={() => setReport(null)}>← Toutes les classes</button>}
          <button type="button" className="hud-btn hud-btn--sm hud-btn--ghost" onClick={logout}>Déconnexion</button>
        </>
      }
    >
      {report ? (
        report.loading ? (
          <p className="animate-pulse">Analyse des données de {report.cls.name}…</p>
        ) : report.error ? (
          <p className="text-[var(--hud-ko)]">{report.error}</p>
        ) : (
          <ClassReportView
            report={report}
            onResetCode={async (student) => {
              const { resumeCode } = await api(`/ecole/students/${student.id}/reset-code`, { method: 'POST' });
              window.alert(`Nouveau code de reprise pour ${student.name} : ${resumeCode}\nL'ancien code et les sessions ouvertes ne fonctionnent plus.`);
              openReport(report.class);
            }}
            onDeleteStudent={async (student) => {
              if (!window.confirm(`Supprimer définitivement ${student.name} et toutes ses parties ?`)) return;
              await api(`/ecole/students/${student.id}`, { method: 'DELETE' });
              openReport(report.class);
            }}
          />
        )
      ) : !overview ? (
        <p className="animate-pulse">Chargement du tableau de bord…</p>
      ) : (
        <>
          <KpiRow
            items={[
              { label: 'Classes', value: overview.totals.classes },
              { label: 'Élèves', value: overview.totals.students },
              { label: 'Parties jouées', value: overview.totals.attempts },
              { label: 'Niveau', value: school.levelLabel },
              { label: 'Meilleure classe', value: overview.classes[0]?.name, sub: overview.classes[0] ? `${overview.classes[0].averageXp} XP moyen` : '' },
              { label: 'Lien élèves', value: '/quiz', sub: window.location.host },
            ]}
          />
          <div className="grid lg:grid-cols-3 gap-6 mb-6">
            <HudPanel title="Nouvelle classe" code="NEW" className="lg:col-span-2">
              <NewClassForm onCreated={() => loadOverview()} />
            </HudPanel>
            <HudPanel title="Établissement · thématiques" code="SCHOOL">
              <ThemeBars byTheme={overview.byTheme} />
              <div className="mt-4">
                <StrengthsWeaknesses strengths={overview.strengths} weaknesses={overview.weaknesses} />
              </div>
            </HudPanel>
          </div>

          <HudPanel title="Classement des classes" code="RANK" className="mb-6">
            <ol className="space-y-1">
              {overview.classes.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="w-8 font-Orbitron">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                  <span className="flex-1">{c.name} <span className="text-white/50 text-xs">· {MODES[c.mode]?.label} · {c.students} élève(s)</span></span>
                  <div className="w-40 h-2 bg-white/10 hidden sm:block">
                    <div className="h-full bg-[var(--hud-gold)]" style={{ width: `${(c.averageXp / Math.max(1, overview.classes[0].averageXp)) * 100}%` }} />
                  </div>
                  <span className="font-Orbitron text-[var(--hud-gold)] w-24 text-right">{c.averageXp} XP</span>
                </li>
              ))}
              {!overview.classes.length && <li className="text-white/60">Créez votre première classe ci-dessus.</li>}
            </ol>
          </HudPanel>

          <div className="grid xl:grid-cols-2 gap-6 mb-6">
            {overview.classes.map((c) => (
              <ClassCard key={c.id} cls={c} onChange={updateClass} onOpen={openReport} onProject={setProjected} onDelete={setDeleting} />
            ))}
          </div>

          <HudPanel title="Activité de l'établissement (30 jours)" code="ACT">
            <ActivityBars data={overview.activity} />
          </HudPanel>
        </>
      )}

      {projected && <ProjectCode cls={projected} url={quizUrl()} onClose={() => setProjected(null)} />}
      {deleting && (
        <ConfirmDelete
          name={deleting.name}
          what={`La classe ${deleting.name}, ses élèves et toutes leurs parties seront supprimés définitivement. Pour simplement fermer l'accès, utilisez « Archiver ».`}
          busy={busy}
          error={deleteError}
          onClose={() => setDeleting(null)}
          onConfirm={removeClass}
        />
      )}
    </AdminShell>
  );
}
