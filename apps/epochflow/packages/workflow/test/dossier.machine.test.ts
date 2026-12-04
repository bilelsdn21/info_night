import { describe, expect, it } from '@jest/globals';
import { createActor } from 'xstate';
import { ALL_STATES, DossierEvent as E, DossierState as S } from '@epochflow/shared';
import {
  ForbiddenTransitionError,
  allowedEvents,
  dossierMachine,
  isTransitionAllowed,
  nextState,
} from '../src/index.js';

/** Les 12 transitions de <machine_a_etats>, recopiées du cadrage. */
const TRANSITIONS_DU_CADRAGE: ReadonlyArray<[S, E, S]> = [
  [S.INITIALISE, E.DEMANDE_SOUMISE, S.VERIFICATION_MATERIEL],
  [S.VERIFICATION_MATERIEL, E.MATERIEL_DISPONIBLE, S.COMPTE_EN_CREATION],
  [S.VERIFICATION_MATERIEL, E.MATERIEL_INDISPONIBLE, S.EN_PAUSE],
  [S.EN_PAUSE, E.MATERIEL_TOUJOURS_MANQUANT, S.EN_PAUSE],
  [S.EN_PAUSE, E.MATERIEL_RECU, S.COMPTE_EN_CREATION],
  [S.COMPTE_EN_CREATION, E.COMPTE_ACTIVE, S.ACTIF],
  [S.ACTIF, E.DEPART_NOTIFIE, S.DESACTIVATION_ARCHIVAGE],
  [S.DESACTIVATION_ARCHIVAGE, E.PLANIFICATION_EFFECTUEE, S.BOITE_MAIL_SURVEILLEE],
  [S.BOITE_MAIL_SURVEILLEE, E.SURVEILLANCE_TICK, S.BOITE_MAIL_SURVEILLEE],
  [S.BOITE_MAIL_SURVEILLEE, E.LIMITE_ATTEINTE, S.RELANCES_ALERTES],
  [S.RELANCES_ALERTES, E.CLOTURE_CONFIRMEE, S.COMPTE_CLOTURE],
  [S.COMPTE_CLOTURE, E.ARCHIVAGE_TERMINE, S.FIN],
];

/** Évolution validée hors cadrage [HYPOTHÈSE] : le refus motivé de l'IT. */
const EVOLUTIONS_VALIDEES: ReadonlyArray<[S, E, S]> = [
  [S.VERIFICATION_MATERIEL, E.MATERIEL_REFUSE, S.REFUSE],
];

const TOUTES_LES_TRANSITIONS = [...TRANSITIONS_DU_CADRAGE, ...EVOLUTIONS_VALIDEES];

describe('dossierMachine : conformité au cadrage', () => {
  it('démarre en INITIALISE et contient exactement les 11 états (cadrage + REFUSE)', () => {
    const actor = createActor(dossierMachine, { input: {} }).start();
    expect(actor.getSnapshot().value).toBe(S.INITIALISE);
    expect(Object.keys(dossierMachine.states).sort()).toEqual([...ALL_STATES].sort());
    actor.stop();
  });

  it.each(TOUTES_LES_TRANSITIONS)('%s --%s--> %s est autorisée', (from, event, to) => {
    expect(isTransitionAllowed(from, event)).toBe(true);
    expect(nextState(from, event)).toBe(to);
  });

  it("n'autorise aucune transition hors cadrage et évolutions validées (13 au total)", () => {
    const total = ALL_STATES.reduce((n, state) => n + allowedEvents(state).length, 0);
    expect(total).toBe(TOUTES_LES_TRANSITIONS.length);
  });

  it('FIN est un état final sans transition sortante', () => {
    expect(allowedEvents(S.FIN)).toEqual([]);
  });

  it('REFUSE est un état final sans transition sortante (aucune reprise possible)', () => {
    expect(allowedEvents(S.REFUSE)).toEqual([]);
    expect(dossierMachine.states[S.REFUSE]?.type).toBe('final');
  });

  it("le refus n'est possible que pendant la vérification du matériel", () => {
    const origines = ALL_STATES.filter((state) => isTransitionAllowed(state, E.MATERIEL_REFUSE));
    expect(origines).toEqual([S.VERIFICATION_MATERIEL]);
  });
});

describe('dossierMachine : transitions interdites', () => {
  const autorisees = new Set(TOUTES_LES_TRANSITIONS.map(([from, event]) => `${from}:${event}`));
  const interdites = ALL_STATES.flatMap((state) =>
    (Object.values(E) as E[])
      .filter((event) => !autorisees.has(`${state}:${event}`))
      .map((event) => [state, event] as const),
  );

  it.each(interdites)('%s --%s--> est rejetée (ForbiddenTransitionError)', (state, event) => {
    expect(isTransitionAllowed(state, event)).toBe(false);
    expect(() => nextState(state, event)).toThrow(ForbiddenTransitionError);
  });

  it('rejette COMPTE_ACTIVE depuis INITIALISE (on ne saute pas la vérification du matériel)', () => {
    expect(isTransitionAllowed(S.INITIALISE, E.COMPTE_ACTIVE)).toBe(false);
    expect(() => nextState(S.INITIALISE, E.COMPTE_ACTIVE)).toThrow(ForbiddenTransitionError);
  });

  it('rejette une clôture anticipée depuis BOITE_MAIL_SURVEILLEE (relances obligatoires)', () => {
    expect(() => nextState(S.BOITE_MAIL_SURVEILLEE, E.CLOTURE_CONFIRMEE)).toThrow(
      ForbiddenTransitionError,
    );
  });

  it("un acteur XState ignore l'événement interdit et reste dans son état", () => {
    const actor = createActor(dossierMachine, { input: {} }).start();
    actor.send({ type: E.DEPART_NOTIFIE });
    expect(actor.getSnapshot().value).toBe(S.INITIALISE);
    actor.stop();
  });
});
