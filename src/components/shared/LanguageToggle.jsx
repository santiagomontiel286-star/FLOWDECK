import { useI18n } from '@/lib/i18nContext';

export default function LanguageToggle() {
  const { locale, setLocale } = useI18n();
  return (
    <button
      onClick={() => setLocale(locale === 'es' ? 'en' : 'es')}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted transition-colors w-full"
    >
      <span className="text-base">{locale === 'es' ? '🇪🇸' : '🇬🇧'}</span>
      <span>{locale === 'es' ? 'Español' : 'English'}</span>
    </button>
  );
}