import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { cn } from '@/lib/utils';

/**
 * Sélecteur de langue : groupe de boutons à bascule (aria-pressed), utilisable au clavier.
 * `onDark` : variante pour l'en-tête bleu fondation.
 */
export function LanguageSwitcher({ onDark = false }: { onDark?: boolean }) {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;

  return (
    <div role="group" aria-label={t('language.label')} className="flex gap-1">
      {SUPPORTED_LANGUAGES.map((lng) => {
        const active = current === lng;
        return (
          <Button
            key={lng}
            type="button"
            size="sm"
            variant={active ? 'default' : 'outline'}
            aria-pressed={active}
            lang={lng}
            className={cn(
              onDark &&
                (active
                  ? 'bg-white text-fondation hover:bg-brume'
                  : 'border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white'),
            )}
            onClick={() => void i18n.changeLanguage(lng)}
          >
            {t(`language.${lng}`)}
          </Button>
        );
      })}
    </div>
  );
}
