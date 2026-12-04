import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

type Variant = 'default' | 'dark' | 'mono';

const COLORS: Record<Variant, { past: string; now: string; future: string; dot: string }> = {
  // Sur fond clair : graphite (passé), bleu Action (présent), cyan Horizon (futur).
  default: { past: '#4A5568', now: '#1C4FA0', future: '#0B7A8F', dot: '#0B2545' },
  // Sur fond fondation : teintes éclaircies, point blanc.
  dark: { past: '#9AA6B8', now: '#7FA3E6', future: '#5EE0EE', dot: '#FFFFFF' },
  mono: { past: 'currentColor', now: 'currentColor', future: 'currentColor', dot: 'currentColor' },
};

interface LogoMarkProps {
  variant?: Variant;
  className?: string;
  /** Une seule rotation au premier affichage (désactivée si les animations sont réduites). */
  animated?: boolean;
}

/**
 * Symbole EpochFlow : un anneau en trois arcs (passé, présent, futur) autour d'un point central,
 * ouvert en haut. Décoratif : le nom du produit est toujours écrit à côté.
 */
export function EpochFlowMark({ variant = 'default', className, animated = false }: LogoMarkProps) {
  const c = COLORS[variant];
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={cn('size-9 shrink-0', animated && 'animate-logo-once', className)}
    >
      <g fill="none" strokeWidth="5" strokeLinecap="round">
        <path d="M33 8.41 A18 18 0 0 1 37.79 35.57" stroke={c.past} />
        <path d="M35.57 37.79 A18 18 0 0 1 10.21 35.57" stroke={c.now} />
        <path d="M8.41 33 A18 18 0 0 1 15 8.41" stroke={c.future} />
      </g>
      <circle cx="24" cy="24" r="5.5" fill={c.dot} />
    </svg>
  );
}

/** Logo complet : symbole, nom du produit et mention « by FläktGroup ». */
export function EpochFlowLogo({ variant = 'default', animated = false }: LogoMarkProps) {
  const { t } = useTranslation();
  const dark = variant === 'dark';
  return (
    <span className="inline-flex items-center gap-2.5">
      <EpochFlowMark variant={variant} animated={animated} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display text-xl font-bold tracking-tight',
            dark ? 'text-white' : 'text-fondation',
          )}
        >
          EpochFlow
        </span>
        <span className={cn('mt-1 text-xs', dark ? 'text-brume' : 'text-graphite')}>
          {t('app.by')}
        </span>
      </span>
    </span>
  );
}
