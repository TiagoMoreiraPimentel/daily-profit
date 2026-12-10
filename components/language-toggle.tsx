'use client'

import { useLanguage, type Locale } from '@/lib/i18n'

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useLanguage()

  if (compact) {
    return (
      <div className="w-32 shrink-0">
        <label htmlFor="idioma-compact" className="sr-only">
          {t('Idioma')}
        </label>
        <select
          id="idioma-compact"
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className="flex h-9 w-full rounded-lg border border-zinc-300/90 bg-white px-2.5 py-1.5 text-xs text-zinc-900 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          aria-label={t('Idioma')}
        >
          <option value="pt-BR" data-no-translate="">
            Português
          </option>
          <option value="en" data-no-translate="">
            English
          </option>
        </select>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm">
      <label
        htmlFor="idioma"
        className="text-sm font-medium text-zinc-700 tracking-tight block mb-1.5"
      >
        {t('Idioma')}
      </label>
      <select
        id="idioma"
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="flex h-11 w-full rounded-xl border border-zinc-300/90 bg-white px-3.5 py-2 text-sm text-zinc-900 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
        aria-label={t('Idioma')}
      >
        <option value="pt-BR" data-no-translate="">
          Português
        </option>
        <option value="en" data-no-translate="">
          English
        </option>
      </select>
      <p className="text-xs text-zinc-500 mt-3">
        {t('Selecione o idioma de todo o sistema.')}
      </p>
    </div>
  )
}
