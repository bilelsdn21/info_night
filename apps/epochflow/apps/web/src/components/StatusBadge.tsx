import { Archive, CircleCheck, CircleDot, CirclePause, CircleX, Send } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import { REFUSEE, UiStatus, type DisplayStatus } from '@epochflow/shared';
import { cn } from '@/lib/utils';

const STYLES: Record<
  DisplayStatus,
  { icon: ComponentType<SVGProps<SVGSVGElement>>; className: string }
> = {
  [UiStatus.ENVOYEE]: { icon: Send, className: 'bg-brume text-fondation' },
  [UiStatus.EN_COURS]: { icon: CircleDot, className: 'bg-action-clair text-action' },
  [UiStatus.EN_PAUSE]: { icon: CirclePause, className: 'bg-pause-fond text-pause' },
  [UiStatus.VALIDEE]: { icon: CircleCheck, className: 'bg-valide-fond text-valide' },
  [UiStatus.CLOTUREE]: { icon: Archive, className: 'bg-brume text-graphite' },
  // [HYPOTHÈSE] Statut hors cadrage, affiché en plus des 5 statuts : couleur `alerte`.
  [REFUSEE]: { icon: CircleX, className: 'bg-alerte-fond text-alerte' },
};

/**
 * Statut d'un dossier : TOUJOURS texte + icône, jamais la couleur seule (WCAG 1.4.1).
 * L'icône est décorative ; le libellé traduit porte l'information.
 */
export function StatusBadge({ status, className }: { status: DisplayStatus; className?: string }) {
  const { t } = useTranslation();
  const { icon: Icon, className: tone } = STYLES[status];
  return (
    <span
      data-status={status}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={2.25} />
      {t(`status.${status}`)}
    </span>
  );
}
