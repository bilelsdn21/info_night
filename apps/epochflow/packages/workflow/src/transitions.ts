import { transition } from 'xstate';
import { ALL_STATES, DossierEvent, type DossierState } from '@epochflow/shared';
import { dossierMachine } from './dossier.machine.js';

/** Erreur levée lorsqu'un événement n'est pas autorisé dans l'état courant. */
export class ForbiddenTransitionError extends Error {
  constructor(
    public readonly from: DossierState,
    public readonly event: DossierEvent,
  ) {
    super(`Transition interdite : l'événement ${event} n'est pas autorisé depuis l'état ${from}.`);
    this.name = 'ForbiddenTransitionError';
  }
}

function snapshotAt(state: DossierState) {
  return dossierMachine.resolveState({ value: state, context: { dossierId: null } });
}

/** Indique si `event` est autorisé depuis `state`, selon <machine_a_etats>. */
export function isTransitionAllowed(state: DossierState, event: DossierEvent): boolean {
  return snapshotAt(state).can({ type: event });
}

/** Liste des événements autorisés depuis un état (utile pour la timeline et les boutons d'action). */
export function allowedEvents(state: DossierState): DossierEvent[] {
  return (Object.values(DossierEvent) as DossierEvent[]).filter((event) =>
    isTransitionAllowed(state, event),
  );
}

/**
 * Calcule l'état suivant, sans effet de bord (les actions ne sont pas exécutées).
 * Lève ForbiddenTransitionError si la transition n'existe pas : elle est bloquée, jamais ignorée.
 */
export function nextState(state: DossierState, event: DossierEvent): DossierState {
  if (!isTransitionAllowed(state, event)) {
    throw new ForbiddenTransitionError(state, event);
  }
  const [next] = transition(dossierMachine, snapshotAt(state), { type: event });
  const value = next.value;
  if (typeof value !== 'string' || !ALL_STATES.includes(value as DossierState)) {
    throw new Error(`État inattendu renvoyé par la machine : ${JSON.stringify(value)}`);
  }
  return value as DossierState;
}
