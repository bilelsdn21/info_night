import { describe, expect, it } from '@jest/globals';
import {
  ALL_STATES,
  DECISION_EVENTS,
  DossierEvent as E,
  DossierState as S,
  EVENT_ACTORS,
  HardwareDecision,
  REASON_ALLOWED_EVENTS,
  REASON_REQUIRED_EVENTS,
  Role,
  SEPARATION_OF_DUTIES_EVENTS,
  STATE_OWNER,
  STATE_STEP,
  SYSTEM_ACTOR,
  canRolesTrigger,
  toDisplayStatus,
  UiStatus,
  REFUSEE,
} from '@epochflow/shared';
import { allowedEvents, nextState } from '../src/index.js';

describe('Droits par événement (packages/shared)', () => {
  it('chaque événement a au moins un acteur', () => {
    for (const event of Object.values(E)) {
      expect(EVENT_ACTORS[event].length).toBeGreaterThan(0);
    }
  });

  it('les RH ne peuvent déclencher aucune décision sur le matériel', () => {
    for (const event of Object.values(DECISION_EVENTS)) {
      expect(canRolesTrigger([Role.RH], event)).toBe(false);
      expect(canRolesTrigger([Role.IT], event)).toBe(true);
    }
  });

  it("l'administrateur technique n'a aucun droit métier implicite", () => {
    for (const event of Object.values(E)) {
      expect(canRolesTrigger([Role.ADMIN], event)).toBe(false);
    }
  });

  it('les événements du Système ne sont déclenchables par aucun rôle humain', () => {
    const systemEvents = Object.values(E).filter((e) => EVENT_ACTORS[e].includes(SYSTEM_ACTOR));
    expect(systemEvents.length).toBeGreaterThan(0);
    for (const event of systemEvents) {
      expect(
        canRolesTrigger([Role.RH, Role.IT, Role.MANAGER, Role.COLLABORATEUR, Role.ADMIN], event),
      ).toBe(false);
    }
  });

  it('les événements soumis à la séparation des rôles sont ceux de la phase d’arrivée côté IT', () => {
    for (const event of SEPARATION_OF_DUTIES_EVENTS) {
      expect(EVENT_ACTORS[event]).toEqual([Role.IT]);
    }
  });

  it('le motif obligatoire est un motif autorisé', () => {
    for (const event of REASON_REQUIRED_EVENTS) {
      expect(REASON_ALLOWED_EVENTS).toContain(event);
    }
  });
});

describe('Décision de l’IT : Accepté, Refusé, En attente', () => {
  it.each([
    [HardwareDecision.ACCEPTE, S.COMPTE_EN_CREATION],
    [HardwareDecision.REFUSE, S.REFUSE],
    [HardwareDecision.EN_ATTENTE, S.EN_PAUSE],
  ])('%s mène de VERIFICATION_MATERIEL à %s', (decision, target) => {
    expect(nextState(S.VERIFICATION_MATERIEL, DECISION_EVENTS[decision])).toBe(target);
  });

  it('les trois décisions sont proposées pendant la vérification', () => {
    expect(allowedEvents(S.VERIFICATION_MATERIEL).sort()).toEqual(
      Object.values(DECISION_EVENTS).sort(),
    );
  });
});

describe('Parcours et statuts', () => {
  it('chaque état a une étape, un responsable (ou aucun s’il est final) et un statut', () => {
    for (const state of ALL_STATES) {
      expect(STATE_STEP[state]).toBeDefined();
      expect(STATE_OWNER[state] === null).toBe(allowedEvents(state).length === 0);
    }
  });

  it('affiche les 5 statuts du cadrage et « Refusée » en plus', () => {
    expect(toDisplayStatus(S.INITIALISE)).toBe(UiStatus.ENVOYEE);
    expect(toDisplayStatus(S.VERIFICATION_MATERIEL)).toBe(UiStatus.EN_COURS);
    expect(toDisplayStatus(S.EN_PAUSE)).toBe(UiStatus.EN_PAUSE);
    expect(toDisplayStatus(S.ACTIF)).toBe(UiStatus.VALIDEE);
    expect(toDisplayStatus(S.COMPTE_CLOTURE)).toBe(UiStatus.CLOTUREE);
    expect(toDisplayStatus(S.FIN)).toBe(UiStatus.CLOTUREE);
    expect(toDisplayStatus(S.REFUSE)).toBe(REFUSEE);
    expect(Object.values(UiStatus)).toHaveLength(5);
  });
});
