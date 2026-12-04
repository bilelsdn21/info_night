import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { usePageHeading } from '@/lib/usePageHeading';

export function NotFoundPage() {
  const { t } = useTranslation();
  const heading = usePageHeading();
  return (
    <section aria-labelledby="notfound-title" className="space-y-3">
      <h1 id="notfound-title" ref={heading} tabIndex={-1} className="text-2xl font-bold">
        {t('notFound.title')}
      </h1>
      <p className="text-graphite">{t('notFound.body')}</p>
      <Link to="/" className="font-medium text-action underline underline-offset-4">
        {t('notFound.back')}
      </Link>
    </section>
  );
}
