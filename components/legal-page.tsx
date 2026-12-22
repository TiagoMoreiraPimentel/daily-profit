import Link from 'next/link'
import type { LegalDoc, LegalLocale } from '@/lib/legal-copy'

const OUTROS: Record<LegalLocale, { href: string; label: string }[]> = {
  'pt-BR': [
    { href: '/termos', label: 'Termos de Uso' },
    { href: '/privacidade', label: 'Privacidade' },
    { href: '/reembolso', label: 'Reembolso' },
  ],
  en: [
    { href: '/termos', label: 'Terms of Service' },
    { href: '/privacidade', label: 'Privacy Policy' },
    { href: '/reembolso', label: 'Refund Policy' },
  ],
}

export function LegalPage({ doc, locale }: { doc: LegalDoc; locale: LegalLocale }) {
  return (
    <div className="min-h-screen bg-white" data-page-locale={locale}>
      <nav className="border-b border-zinc-100 sticky top-0 bg-white/95 backdrop-blur z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-zinc-900">
            Daily Profit
          </Link>
          <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900 font-medium">
            {locale === 'en' ? '← Back' : '← Voltar'}
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold text-zinc-900 mb-2">{doc.titulo}</h1>
        <p className="text-sm text-zinc-500 mb-8">{doc.atualizado}</p>

        <div className="space-y-6 text-zinc-700">
          {doc.secoes.map((s) => (
            <section key={s.titulo}>
              <h2 className="text-lg font-semibold text-zinc-900 mb-2">{s.titulo}</h2>
              {s.paragrafos.map((p, i) => (
                <p key={i} className="text-sm leading-relaxed mb-2">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>

        <footer className="mt-12 pt-6 border-t border-zinc-100 flex flex-wrap gap-4 text-sm">
          {OUTROS[locale].map((l) => (
            <Link key={l.href} href={l.href} className="text-green-700 hover:underline">
              {l.label}
            </Link>
          ))}
        </footer>
      </main>
    </div>
  )
}
