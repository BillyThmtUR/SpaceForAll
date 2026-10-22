import React, { useCallback, useEffect, useState } from 'react';
import { api, schoolAdminLink } from '../api';
import { HudPanel } from '../components/hud/Hud';
import { ActivityBars, StrengthsWeaknesses, ThemeBars } from '../components/charts';
import { BADGES, LEVELS, MODES, STAGES } from '../shared/stages.mjs';
import { Modal } from '../quiz/StageSheet';
import { AdminShell, ClassReportView, ConfirmDelete, CopyButton, KpiRow, LoginCard, QrCode } from './common';

/** Mot de passe généré : affiché une seule fois, avec un message prêt à envoyer. */
function Credentials({ school, password, onClose }) {
  const link = schoolAdminLink(school.adminToken);
  const message = `Bonjour,

Voici l'accès enseignant SpaceForAll pour ${school.name} (${LEVELS[school.level]}).

Espace enseignant : ${link}
Identifiant : ${school.loginId}
Mot de passe : ${password}

Depuis cet espace, vous créez vos classes, choisissez le mode (former, former + évaluer, évaluer) et suivez la progression des élèves.
Les élèves jouent sur ${window.location.origin}/quiz avec le code de leur classe.`;
  return (
    <Modal onClose={onClose} label="Accès de l'établissement" wide>
      <div className="hud-panel__head pr-10">Accès de {school.name}</div>
      <div className="hud-panel__body space-y-4">
        <p className="text-[var(--hud-gold)] text-sm">Le mot de passe n'est affiché qu'une seule fois : seule son empreinte est conservée.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="hud-stat"><div className="hud-stat__label">Identifiant</div><div className="font-Orbitron">{school.loginId}</div></div>
          <div className="hud-stat sm:col-span-2"><div className="hud-stat__label">Mot de passe</div><div className="font-Orbitron text-xl select-all">{password}</div></div>
        </div>
        <textarea readOnly className="hud-input h-56 text-sm" value={message} aria-label="Message à envoyer" />
        <div className="flex flex-wrap gap-2 justify-end">
          <CopyButton text={message} label="Copier le message" />
          <button type="button" className="hud-btn hud-btn--sm hud-btn--solid" onClick={onClose}>J'ai transmis l'accès</button>
        </div>
      </div>
    </Modal>
  );
}

function NewSchool({ onCreated }) {
  const [form, setForm] = useState({ name: '', city: '', level: 'college', loginId: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api('/super/schools', { method: 'POST', body: form });
      setForm({ name: '', city: '', level: form.level, loginId: '' });
      onCreated(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
      <div className="lg:col-span-2">
        <label className="hud-label" htmlFor="s-name">Établissement</label>
        <input id="s-name" className="hud-input" placeholder="Collège Juliette Dodu" value={form.name} onChange={set('name')} />
      </div>
      <div>
        <label className="hud-label" htmlFor="s-city">Ville</label>
        <input id="s-city" className="hud-input" value={form.city} onChange={set('city')} />
      </div>
      <div>
        <label className="hud-label" htmlFor="s-level">Niveau</label>
        <select id="s-level" className="hud-input" value={form.level} onChange={set('level')}>
          {Object.entries(LEVELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="hud-label" htmlFor="s-login">Identifiant (optionnel)</label>
        <input id="s-login" className="hud-input" placeholder="auto" value={form.loginId} onChange={set('loginId')} />
      </div>
      {error && <p className="text-[var(--hud-ko)] text-sm sm:col-span-2 lg:col-span-5">{error}</p>}
      <div className="sm:col-span-2 lg:col-span-5">
        <button type="submit" className="hud-btn hud-btn--solid" disabled={!form.name.trim() || busy}>
          {busy ? 'Création…' : "+ Ouvrir une session pour l'établissement"}
        </button>
      </div>
    </form>
  );
}

function SchoolRow({ school, onUpdate, onCredentials, onOpen, onDelete }) {
  const link = schoolAdminLink(school.adminToken);
  const [busy, setBusy] = useState(false);
  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      window.alert(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`hud-panel ${school.isActive ? '' : 'opacity-60'}`}>
      <div className="hud-panel__head">
        <span>{school.name}{school.city && <span className="text-white/60"> · {school.city}</span>}</span>
        <span className="hud-panel__code">{school.isActive ? 'ACTIF' : 'DÉSACTIVÉ'}</span>
      </div>
      <div className="hud-panel__body space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <QrCode text={link} size={76} />
          <div className="grid grid-cols-3 gap-3 text-center flex-1 min-w-[220px]">
            <div><div className="hud-stat__label">Classes</div><div className="font-Orbitron text-xl">{school.classes}</div></div>
            <div><div className="hud-stat__label">Élèves</div><div className="font-Orbitron text-xl">{school.students}</div></div>
            <div><div className="hud-stat__label">Parties</div><div className="font-Orbitron text-xl">{school.attempts}</div></div>
          </div>
          <div className="text-xs text-white/60">
            <div>Identifiant : <strong className="text-white">{school.loginId}</strong></div>
            <div>Dernière connexion : {school.lastLoginAt ? new Date(school.lastLoginAt).toLocaleString('fr-FR') : 'jamais'}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-white/70" htmlFor={`lvl-${school.id}`}>Niveau</label>
          <select
            id={`lvl-${school.id}`}
            className="hud-input !w-auto !py-1 text-sm"
            value={school.level}
            disabled={busy}
            onChange={(e) => act(async () => onUpdate((await api(`/super/schools/${school.id}`, { method: 'PATCH', body: { level: e.target.value } })).school))}
          >
            {Object.entries(LEVELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <button type="button" className="hud-btn hud-btn--sm hud-btn--solid" onClick={() => onOpen(school)}>📊 Statistiques</button>
          <CopyButton text={link} label="Copier le lien enseignant" />
          <button
            type="button"
            className="hud-btn hud-btn--sm"
            disabled={busy}
            onClick={() =>
              window.confirm('Générer un nouveau mot de passe ? Les sessions enseignantes ouvertes seront fermées.') &&
              act(async () => onCredentials(school, (await api(`/super/schools/${school.id}/reset-password`, { method: 'POST' })).password))
            }
          >
            Nouveau mot de passe
          </button>
          <button
            type="button"
            className="hud-btn hud-btn--sm"
            disabled={busy}
            onClick={() =>
              window.confirm("Renouveler le lien enseignant ? L'ancien lien ne fonctionnera plus.") &&
              act(async () => onUpdate((await api(`/super/schools/${school.id}/rotate-link`, { method: 'POST' })).school))
            }
          >
            Renouveler le lien
          </button>
          <button
            type="button"
            className="hud-btn hud-btn--sm hud-btn--ghost"
            disabled={busy}
            onClick={() => act(async () => onUpdate((await api(`/super/schools/${school.id}`, { method: 'PATCH', body: { isActive: !school.isActive } })).school))}
          >
            {school.isActive ? 'Désactiver' : 'Réactiver'}
          </button>
          <button type="button" className="hud-btn hud-btn--sm hud-btn--danger" onClick={() => onDelete(school)}>Supprimer</button>
        </div>
      </div>
    </div>
  );
}

function Overview({ stats }) {
  const maxReach = Math.max(1, stats.stageReach[0]?.cleared ?? 1, stats.totals.students);
  return (
    <>
      <KpiRow
        items={[
          { label: 'Établissements', value: stats.totals.schools, sub: `${stats.totals.activeSchools} actif(s)` },
          { label: 'Élèves', value: stats.totals.students },
          { label: 'Parties', value: stats.totals.attempts },
          { label: 'Évaluations', value: stats.totals.evaluations },
          { label: 'XP distribués', value: stats.totals.xp.toLocaleString('fr-FR') },
          { label: "Actifs aujourd'hui", value: stats.totals.activeToday },
        ]}
      />
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {Object.entries(LEVELS).map(([level, label]) => (
          <HudPanel key={level} title={`${label} · réussite par thématique`} code={level.toUpperCase()}>
            <ThemeBars byTheme={stats.byLevel[level].byTheme} />
            <p className="text-xs text-white/50 mt-2">{stats.byLevel[level].attempts} partie(s).</p>
          </HudPanel>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <HudPanel title="Altitude atteinte (élèves ayant validé)" code="FUNNEL" className="lg:col-span-2">
          <ul className="space-y-1">
            {stats.stageReach.map((s) => (
              <li key={s.id} className="flex items-center gap-3 text-sm">
                <span className="w-40 truncate">{STAGES.find((x) => x.id === s.id)?.icon} {s.name}</span>
                <div className="flex-1 h-3 bg-white/10">
                  <div className="h-full bg-gradient-to-r from-[#00d0e3] to-[#edc314]" style={{ width: `${(s.cleared / maxReach) * 100}%` }} />
                </div>
                <span className="w-10 text-right font-Orbitron">{s.cleared}</span>
              </li>
            ))}
          </ul>
        </HudPanel>
        <HudPanel title="Badges obtenus" code="BADGES">
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {Object.entries(stats.badgeCounts).map(([b, n]) => (
              <li key={b} className="flex justify-between gap-2"><span>{BADGES[b].icon} {BADGES[b].label}</span><span className="font-Orbitron">{n}</span></li>
            ))}
          </ul>
        </HudPanel>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <HudPanel title="Questions les plus difficiles (tous établissements)" code="HARD-Q">
          {stats.hardest.length ? (
            <ul className="space-y-2 text-sm">
              {stats.hardest.map((q) => (
                <li key={q.id} className="flex gap-3">
                  <span className="font-Orbitron text-[var(--hud-ko)] w-12 text-right">{q.rate} %</span>
                  <span className="flex-1">{q.text} <span className="text-white/40 text-xs">({q.total} rép. · {q.level === 'all' ? 'tous niveaux' : LEVELS[q.level]})</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-white/60 text-sm">Pas encore assez de réponses.</p>
          )}
        </HudPanel>
        <HudPanel title="Activité (30 jours)" code="ACT">
          <ActivityBars data={stats.activity} height={110} />
        </HudPanel>
      </div>
    </>
  );
}

function SchoolDrill({ school, onBack }) {
  const [overview, setOverview] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/super/schools/${school.id}/overview`).then(setOverview).catch((e) => setError(e.message));
  }, [school.id]);
  if (error) return <p className="text-[var(--hud-ko)]">{error}</p>;
  if (!overview) return <p className="animate-pulse">Chargement…</p>;
  if (report) {
    return (
      <>
        <button type="button" className="hud-btn hud-btn--sm mb-4" onClick={() => setReport(null)}>← {school.name}</button>
        <h2 className="font-Orbitron text-xl mb-4">{report.class.name}</h2>
        <ClassReportView report={report} />
      </>
    );
  }
  return (
    <>
      <button type="button" className="hud-btn hud-btn--sm mb-4" onClick={onBack}>← Tous les établissements</button>
      <KpiRow
        items={[
          { label: 'Classes', value: overview.totals.classes },
          { label: 'Élèves', value: overview.totals.students },
          { label: 'Parties', value: overview.totals.attempts },
          { label: 'Niveau', value: overview.school.levelLabel },
          { label: 'Ville', value: overview.school.city || '—' },
          { label: 'Statut', value: overview.school.isActive ? 'Actif' : 'Désactivé' },
        ]}
      />
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <HudPanel title="Classes" code="CLASSES" className="lg:col-span-2">
          <table className="hud-table">
            <thead><tr><th>Classe</th><th>Mode</th><th>Élèves</th><th>XP moyen</th><th>Réussite</th><th /></tr></thead>
            <tbody>
              {overview.classes.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{MODES[c.mode]?.label}</td>
                  <td>{c.students}</td>
                  <td className="text-[var(--hud-gold)]">{c.averageXp}</td>
                  <td>{c.successRate ?? '—'}{c.successRate != null && ' %'}</td>
                  <td>
                    <button type="button" className="hud-btn hud-btn--sm" onClick={() => api(`/super/schools/${school.id}/classes/${c.id}/report`).then(setReport).catch((e) => setError(e.message))}>
                      Détail
                    </button>
                  </td>
                </tr>
              ))}
              {!overview.classes.length && <tr><td colSpan={6} className="text-white/60">Aucune classe créée.</td></tr>}
            </tbody>
          </table>
        </HudPanel>
        <HudPanel title="Thématiques" code="THEMES">
          <ThemeBars byTheme={overview.byTheme} />
          <div className="mt-4"><StrengthsWeaknesses strengths={overview.strengths} weaknesses={overview.weaknesses} /></div>
        </HudPanel>
      </div>
      <HudPanel title="Activité (30 jours)" code="ACT"><ActivityBars data={overview.activity} /></HudPanel>
    </>
  );
}

export default function SuperAdmin() {
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState('overview');
  const [schools, setSchools] = useState([]);
  const [stats, setStats] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [drill, setDrill] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [s, st] = await Promise.all([api('/super/schools'), api('/super/stats')]);
    setSchools(s.schools);
    setStats(st);
  }, []);

  useEffect(() => {
    document.title = 'Super administration · SpaceForAll';
    api('/super/me')
      .then(() => {
        setStatus('in');
        return load();
      })
      .catch(() => setStatus('login'));
  }, [load]);

  const login = async ({ email, password }) => {
    setBusy(true);
    setError('');
    try {
      await api('/super/login', { method: 'POST', body: { email, password } });
      setStatus('in');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/super/schools/${deleting.id}`, { method: 'DELETE', body: { confirm: deleting.name, deleteData: true } });
      setDeleting(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (status === 'loading') return <AdminShell title="Super administration"><p className="animate-pulse">Connexion…</p></AdminShell>;
  if (status === 'login') {
    return (
      <AdminShell title="Super administration">
        <LoginCard
          title="Accès super administrateur"
          fields={[
            { name: 'email', label: 'Adresse e-mail', type: 'email', autoComplete: 'username' },
            { name: 'password', label: 'Mot de passe', type: 'password', autoComplete: 'current-password' },
          ]}
          busy={busy}
          error={error}
          onSubmit={login}
        />
      </AdminShell>
    );
  }

  const updateSchool = (updated) => setSchools((list) => list.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));

  return (
    <AdminShell
      title="Super administration"
      subtitle="Sessions des établissements, accès enseignants et statistiques"
      actions={
        <>
          {[
            ['overview', "Vue d'ensemble"],
            ['schools', `Établissements (${schools.length})`],
          ].map(([id, label]) => (
            <button key={id} type="button" className={`hud-btn hud-btn--sm ${tab === id && !drill ? 'hud-btn--solid' : ''}`} onClick={() => { setTab(id); setDrill(null); }}>
              {label}
            </button>
          ))}
          <button type="button" className="hud-btn hud-btn--sm hud-btn--ghost" onClick={load}>↻</button>
          <button type="button" className="hud-btn hud-btn--sm hud-btn--ghost" onClick={async () => { await api('/super/logout', { method: 'POST' }); setStatus('login'); }}>
            Déconnexion
          </button>
        </>
      }
    >
      {drill ? (
        <SchoolDrill school={drill} onBack={() => setDrill(null)} />
      ) : tab === 'overview' ? (
        stats ? <Overview stats={stats} /> : <p className="animate-pulse">Chargement…</p>
      ) : (
        <>
          <HudPanel title="Nouvelle session établissement" code="NEW" className="mb-6">
            <NewSchool
              onCreated={({ school, password }) => {
                setSchools((list) => [...list, school].sort((a, b) => a.name.localeCompare(b.name, 'fr')));
                setCredentials({ school, password });
              }}
            />
          </HudPanel>
          <div className="grid xl:grid-cols-2 gap-6">
            {schools.map((s) => (
              <SchoolRow key={s.id} school={s} onUpdate={updateSchool} onCredentials={(school, password) => setCredentials({ school, password })} onOpen={setDrill} onDelete={setDeleting} />
            ))}
          </div>
        </>
      )}

      {credentials && <Credentials {...credentials} onClose={() => setCredentials(null)} />}
      {deleting && (
        <ConfirmDelete
          name={deleting.name}
          what={`Toutes les classes, élèves et parties de ${deleting.name} seront supprimés définitivement. Pour seulement fermer l'accès, utilisez « Désactiver ».`}
          extraCheck="Je confirme la suppression définitive de toutes les données de cet établissement."
          busy={busy}
          error={error}
          onClose={() => setDeleting(null)}
          onConfirm={remove}
        />
      )}
    </AdminShell>
  );
}
