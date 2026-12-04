import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Role } from '@epochflow/shared';
import { AuthContext, type AuthContextValue, type AuthState } from '@/auth/AuthContext';
import { PERSONNES, avancerLeTemps, courriels, recommencer, type Persona } from './serveur';

const CLE = 'epochflow.persona'; // par onglet : deux onglets peuvent jouer deux personnes
const lire = (): Persona | null => { const p = sessionStorage.getItem(CLE); return p === 'sortie' ? null : p && p in PERSONNES ? (p as Persona) : 'rh'; };
const ROLES: [Persona, string, string][] = [['rh', 'RH', 'demande l’arrivée et le départ'], ['it', 'IT', 'vérifie, met en pause, active, clôture'], ['manager', 'Manager', 'suit son équipe'], ['collaborateur', 'Collaboratrice', 'fait sa prise en main']];

export function DemoAuth({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Persona | null>(lire);
  const navigate = useNavigate(), { pathname } = useLocation();
  const [mails, setMails] = useState(courriels), [info, setInfo] = useState(''), [boite, setBoite] = useState(false);
  useEffect(() => { const f = () => setMails(courriels()); window.addEventListener('epochflow', f); window.addEventListener('storage', f); return () => { window.removeEventListener('epochflow', f); window.removeEventListener('storage', f); }; }, []);
  const jouer = useCallback((q: Persona | null) => { sessionStorage.setItem(CLE, q ?? 'sortie'); setP(q); }, []);
  const changer = (q: Persona) => { jouer(q); setInfo(`Vous êtes maintenant ${PERSONNES[q].displayName}.`); if (!/^\/dossiers\/[0-9a-f]{8}/.test(pathname)) void navigate(q === 'rh' || q === 'it' ? '/dossiers' : '/mes-demandes'); };
  const value = useMemo<AuthContextValue>(() => {
    const state: AuthState = p ? { status: 'authenticated', me: PERSONNES[p], accessToken: p } : { status: 'anonymous' };
    return {
      state,
      login: (retour) => { jouer(p ?? 'rh'); if (retour) void navigate(retour.replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '') || '/'); return Promise.resolve(); },
      logout: () => { void navigate('/'); setTimeout(() => jouer(null), 60); return Promise.resolve(); },
      getAccessToken: () => Promise.resolve(p ?? 'rh'),
      hasRole: (role: Role) => !!p && PERSONNES[p].roles.includes(role),
    };
  }, [p, jouer, navigate]);
  const temps = () => { const f = avancerLeTemps(); setInfo(f.length ? f.join(' ') : 'Aucune échéance en attente. Aux RH : ouvrez un compte actif et notifiez un départ.'); };
  return (
    <AuthContext.Provider value={value}>
      <aside className="demo" aria-label="Démonstration">
        <a className="demo-sortie" href="/">← Retour au monde</a>
        <div className="demo-roles" role="group" aria-label="Qui êtes-vous ?">
          <strong>Vous jouez&nbsp;:</strong>
          {ROLES.map(([k, nom, dit]) => <button key={k} type="button" aria-pressed={p === k} title={dit} onClick={() => changer(k)}>{nom}<small>{PERSONNES[k].displayName}</small></button>)}
        </div>
        <div className="demo-outils">
          <button type="button" onClick={temps}>Avancer le temps</button>
          <button type="button" aria-expanded={boite} onClick={() => setBoite(!boite)}>E-mails envoyés ({mails.length})</button>
          <button type="button" onClick={() => { recommencer(); setInfo('Les dossiers de départ sont de retour.'); void navigate('/dossiers'); jouer('rh'); }}>Réinitialiser</button>
        </div>
        <p role="status">{info || 'Changez de rôle pour faire avancer un dossier. Données fictives, gardées dans ce navigateur.'}</p>
        {boite && <ul className="demo-mails">{mails.map((m, i) => <li key={m.le + i}><details><summary><b>{m.a}</b> {m.subject}</summary><pre>{m.text}</pre></details></li>)}</ul>}
      </aside>
      <div key={p ?? 'sortie'}>{children}</div>
    </AuthContext.Provider>
  );
}
