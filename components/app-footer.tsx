'use client'

import Link from 'next/link'
import { useLanguage } from '@/lib/i18n'
import { linkSuporteWhatsApp } from '@/components/whatsapp-button'
import { VersaoApp } from '@/components/versao-app'

export function AppFooter() {
  const { locale } = useLanguage()
  return (
    <footer className="border-t border-zinc-100 mt-12 pt-6 pb-4">
      <div className="max-w-4xl mx-auto text-center">
        <div className="flex gap-4 justify-center text-xs text-zinc-500 flex-wrap">
          <Link href="/termos" className="hover:text-zinc-900 transition">
            Termos de uso
          </Link>
          <span>·</span>
          <Link href="/privacidade" className="hover:text-zinc-900 transition">
            Privacidade
          </Link>
          <span>·</span>
          <Link href="/reembolso" className="hover:text-zinc-900 transition">
            Reembolso
          </Link>
          <span>·</span>
          <a
            href={linkSuporteWhatsApp(locale)}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-900 transition"
          >
            Suporte
          </a>
        </div>
        <p className="text-xs text-zinc-400 mt-2 flex items-center justify-center gap-1.5">
          <span>Daily Profit © {new Date().getFullYear()}</span>
          <span>·</span>
          <VersaoApp />
        </p>
      </div>
    </footer>
  )
}