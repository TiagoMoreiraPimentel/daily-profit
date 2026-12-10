'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import enMessages from '../messages/en.json'

export type Locale = 'pt-BR' | 'en'
export const LOCALES: Locale[] = ['pt-BR', 'en']
export const DEFAULT_LOCALE: Locale = 'pt-BR'
export const LOCALE_COOKIE = 'daily-profit-locale'
export const LOCALE_STORAGE_KEY = 'daily-profit-locale'

const dictionary = enMessages as Record<string, string>

export function normalizeLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : DEFAULT_LOCALE
}

export function normalizeKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function preserveSpace(original: string, translated: string): string {
  const lead = original.match(/^\s*/)?.[0] ?? ''
  const trail = original.match(/\s*$/)?.[0] ?? ''
  return `${lead}${translated}${trail}`
}

// Padrões dinâmicos que não são strings estáticas em JSX
const DYNAMIC_RULES: Array<[RegExp, string]> = [
  [/^Olá,\s*(.+?)\s*👋$/, 'Hello, $1 👋'],
  [/^Olá,\s*(.+)$/, 'Hello, $1'],
  [/^Suas categorias \((\d+)\)$/, 'Your categories ($1)'],
  [/^Suas carteiras \((\d+)\)$/, 'Your wallets ($1)'],
  [/^Suas carteiras \((\d+)\)$/i, 'Your wallets ($1)'],
  [/^💼 Negócio \((\d+)\)$/, '💼 Business ($1)'],
  [/^🏠 Pessoal \((\d+)\)$/, '🏠 Personal ($1)'],
  [/^Mostrando (\d+) de (\d+)$/, 'Showing $1 of $2'],
  [/^Você está no dia (\d+) de (\d+)\. Se mantiver esse ritmo, o mês fechará em:$/, 'You are on day $1 of $2. If you keep this pace, the month will close at:'],
  [/^Uma vez em dia (\d+)$/, 'One time on day $1'],
  [/^Uma vez em\s*(.+)$/, 'One time on $1'],
  [/^Todo dia (\d+)$/, 'Every month on day $1'],
  [/^Todo mês no mesmo dia\.?$/, 'Every month on the same day.'],
  [/^Parcelado (\d+)\/(\d+) • dia (\d+)$/, 'Installments $1/$2 • day $3'],
  [/^Parcelado (\d+)\/(\d+) • dia (\d+) • início\s*(.+)$/, 'Installments $1/$2 • day $3 • starts $4'],
  [/^Consideramos (\d+) mês\(es\) com dados\.$/, 'We considered $1 month(s) with data.'],
  [/^(\d+) lançamento\(s\) entram no próximo mês \((\d+) cadastrado\(s\) no total\)\.$/, '$1 entr(ies) count toward next month ($2 registered in total).'],
  [/^Mostrando (\d+) de\s*(.+)$/, 'Showing $1 of $2'],
  [/^Prévia \((\d+)\)$/, 'Preview ($1)'],
  [/^Suas carteiras \((\d+)\)$/, 'Your wallets ($1)'],
  [/^Suas categorias \((\d+)\)$/, 'Your categories ($1)'],
  [/^Total:\s*(.+)$/, 'Total: $1'],
  [/^Período:\s*(.+)$/, 'Period: $1'],
  [/^Será registrada em\s*(.+)$/, 'Will be recorded in $1'],
  [/^Olá,\s*$/, 'Hello,'],
  [/^(\d+(?:\.\d+)?)% do total$/, '$1% of total'],
  [/^(\d+(?:\.\d+)?)% of total$/, '$1% of total'],
  [/^Mudar o plano deste tenant para "(.+)"\?$/, 'Change this tenant\'s plan to "$1"?'],
  [/^Excluir o tenant "(.+)"\?$/, 'Delete tenant "$1"?'],
  [/^Excluir a transação(?:\s*"(.+)")?\?$/, 'Delete this transaction$1?'],
  [/^Vencimento definido para\s*(.+)$/, 'Due date set for $1'],
  [/^✅ Vencimento definido para\s*(.+)$/, '✅ Due date set for $1'],
  [/^Faltam (.+)$/, 'Missing $1'],
  [/^Importação concluída:\s*(.+)$/, 'Import complete: $1'],
  [/^Carregando\.\.\.$/, 'Loading...'],
  [/^Por categoria \(negócio\)$/, 'By category (business)'],
  [/^Renova em (.+)$/, 'Renews on $1'],
  [/^Renova em\s*(.+)$/, 'Renews on $1'],
  [/^Último pagamento:\s*(.+)\.$/, 'Last payment: $1.'],
  [/^Último pagamento:\s*(.+)$/, 'Last payment: $1'],
  [/^Logado como (.+)$/, 'Logged in as $1'],
  [/^Excluir a categoria "(.+)"\?$/, 'Delete category "$1"?'],
  [/^Excluir a carteira "(.+)"\?$/, 'Delete wallet "$1"?'],
  [/^Excluir o tenant (.+)\?$/, 'Delete tenant $1?'],
  [/^Novo nome da categoria:$/, 'New category name:'],
  [/^Criados em (.+)$/, 'Created on $1'],
  [/^Vencimento atual:\s*(.+)$/, 'Current due date: $1'],
  [/^Período aplicado$/, 'Applied period'],
  [/^(\d+) itens?$/, '$1 item(s)'],
]

const MONTH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bjaneiro\b/gi, 'January'],
  [/\bfevereiro\b/gi, 'February'],
  [/\bmarço\b/gi, 'March'],
  [/\babril\b/gi, 'April'],
  [/\bmaio\b/gi, 'May'],
  [/\bjunho\b/gi, 'June'],
  [/\bjulho\b/gi, 'July'],
  [/\bagosto\b/gi, 'August'],
  [/\bsetembro\b/gi, 'September'],
  [/\boutubro\b/gi, 'October'],
  [/\bnovembro\b/gi, 'November'],
  [/\bdezembro\b/gi, 'December'],
  [/\bjan\.?\b/gi, 'Jan'],
  [/\bfev\.?\b/gi, 'Feb'],
  [/\bmar\.\b/gi, 'Mar'],
  [/\babr\.?\b/gi, 'Apr'],
  [/\bmai\.?\b/gi, 'May'],
  [/\bjun\.?\b/gi, 'Jun'],
  [/\bjul\.?\b/gi, 'Jul'],
  [/\bago\.\b/gi, 'Aug'],
  [/\bset\.\b/gi, 'Sep'],
  [/\bout\.\b/gi, 'Oct'],
  [/\bnov\.?\b/gi, 'Nov'],
  [/\bdez\.?\b/gi, 'Dec'],
]

function convertDatesPtBrToEn(value: string): string {
  // Converte DD/MM/YYYY e DD/MM embutidos em frases; remove ponto após mês abreviado
  let out = value.replace(/(\d{2})\/(\d{2})\/(\d{4})/g, '$2/$1/$3')
  // DD/MM soltos só converte quando a string inteira parece data/range, para evitar mexer em valores
  out = out.replace(/(^|[\s(–-])(\d{2})\/(\d{2})(?=$|[\s)–-])/g, '$1$3/$2')
  return out
}

function convertCurrencyPtBrToEn(value: string): string {
  // Converte `R$ 1.234,56` / `R$1.234,56` / `R$ 123,45` para `R$1,234.56`, preservando o resto
  return value.replace(/R\$\s*(-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?)/g, (_m, amount: string) => {
    const normalized = amount.replace(/\./g, '').replace(',', '.')
    const n = Number(normalized)
    if (!Number.isFinite(n)) return _m
    return formatMoney(n, 'en').replace(/\s+/g, '')
  })
}

function translateCurrencyAndDates(original: string): string {
  let out = convertCurrencyPtBrToEn(original)
  out = convertDatesPtBrToEn(out)
  for (const [re, replacement] of MONTH_REPLACEMENTS) {
    out = out.replace(re, replacement)
  }
  return out.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\./g, '$1')
}

export function translateString(original: string, locale: Locale = DEFAULT_LOCALE): string {
  if (locale !== 'en' || !original) return original

  const lead = original.match(/^\s*/)?.[0] ?? ''
  const trail = original.match(/\s*$/)?.[0] ?? ''
  const core = original.trim()
  if (!core) return original

  // 1. Tradução exata normalizada
  const key = normalizeKey(core)
  if (dictionary[key]) return preserveSpace(original, dictionary[key])

  // 2. Tradução exata com chave bruta (casos com quebra de linha original)
  if (dictionary[original]) return original.replace(original, dictionary[original])

  // 3. Padrões dinâmicos
  for (const [pattern, replacement] of DYNAMIC_RULES) {
    if (pattern.test(core)) {
      const replaced = core.replace(pattern, replacement)
      return preserveSpace(original, translateCurrencyAndDates(replaced))
    }
  }

  // 4. Traduzir fragmentos sem acentuação perdida do app antigo
  const legacyKey = key.replace(/Lan\?amentos/g, 'Lançamentos')
  if (dictionary[legacyKey]) return preserveSpace(original, dictionary[legacyKey])

  // 5. Tentar traduzir frase + conversão de moeda/data quando não há entrada exata
  if (dictionary[key] === undefined) {
    // Chaves que são só formato de exemplo
    const withCurrencyAndDates = translateCurrencyAndDates(core)
    if (withCurrencyAndDates !== core) return preserveSpace(original, withCurrencyAndDates)
  }

  return original
}

export function formatMoney(value: number, locale: Locale = DEFAULT_LOCALE): string {
  const safe = Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe)
}

export function formatDate(
  value: string | Date,
  locale: Locale = DEFAULT_LOCALE,
  options: Intl.DateTimeFormatOptions = {}
): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (isNaN(date.getTime())) return typeof value === 'string' ? value : ''
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'pt-BR', {
    timeZone: 'America/Sao_Paulo',
    ...options,
  }).format(date)
}

/** Aceita data `YYYY-MM-DD` local (não converter fuso) */
export function formatDateOnly(value: string, locale: Locale = DEFAULT_LOCALE): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const [y, m, d] = value.split('-')
  return locale === 'en' ? `${m}/${d}/${y}` : `${d}/${m}/${y}`
}

// =====================================================
// Provider
// =====================================================

type LanguageContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key) => key,
})

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replaceAll(`{{${k}}}`, String(v)).replaceAll(`{${k}}`, String(v)),
    template
  )
}

export function LanguageProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode
  initialLocale?: Locale
}) {
  const router = useRouter()
  const pathname = usePathname()
  const isLanding = pathname === '/'
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const activeLocale: Locale = isLanding ? 'en' : locale

  useEffect(() => {
    // Sincroniza preferência salva localmente (fallback quando cookie não veio no SSR)
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (stored) {
        const storedLocale = normalizeLocale(stored)
        if (storedLocale !== locale && storedLocale === 'en') {
          setLocaleState(storedLocale)
          document.documentElement.lang = isLanding ? 'en' : storedLocale
          applyTranslations(isLanding ? 'en' : storedLocale)
        }
      }
    } catch {
      // noop
    }
  }, [locale, isLanding])

  // Traduz diálogos nativos (`confirm`, `prompt`, `alert`)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const originalConfirm = window.confirm
    const originalPrompt = window.prompt
    const originalAlert = window.alert

    window.confirm = (message?: string) =>
      originalConfirm(translateString(message ?? '', activeLocale))
    window.prompt = (message?: string, _default?: string) =>
      originalPrompt(translateString(message ?? '', activeLocale), _default)
    window.alert = (message?: string) =>
      originalAlert(translateString(message ?? '', activeLocale))

    return () => {
      window.confirm = originalConfirm
      window.prompt = originalPrompt
      window.alert = originalAlert
    }
  }, [activeLocale])

  const applyAndRender = useCallback(() => {
    applyTranslations(activeLocale)
  }, [activeLocale])

  useEffect(() => {
    document.documentElement.lang = activeLocale
    applyTranslations(activeLocale)

    // Reaplica após React/Turbopack re-renderizar, sem interferir na hidratação inicial
    const observer = new MutationObserver(() => {
      if (applyingTranslation) return
      applyTranslations(activeLocale)
    })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt', 'value', 'label'],
    })

    return () => observer.disconnect()
  }, [activeLocale])

  useEffect(() => {
    // Reaplica quando `locale` muda mesmo que `applyTranslations` tenha sido chamado
    applyAndRender()
  }, [applyAndRender])

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next)
      const renderedLocale: Locale = isLanding ? 'en' : normalized
      setLocaleState(normalized)
      document.documentElement.lang = renderedLocale
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
      } catch {
        // noop
      }
      document.cookie = `${LOCALE_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`
      // Re-render server components com a nova cookie
      router.refresh()
      // Reaplica no DOM após paint
      queueMicrotask(() => applyTranslations(renderedLocale))
    },
    [router, isLanding]
  )

  const value = useMemo<LanguageContextValue>(() => {
    return {
      locale: activeLocale,
      setLocale,
      t: (key, params) => interpolate(translateString(key, activeLocale), params),
    }
  }, [activeLocale, setLocale])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

export function useT() {
  return useContext(LanguageContext).t
}

// =====================================================
// DOM translation engine
// Cobre server + client components renderizados e strings já hardcoded,
// aplicando i18n sem quebrar markup. Chaves = texto original em pt-BR.
// =====================================================

let applyingTranslation = false
let originalDocumentTitle: string | null = null
let renderedDocumentTitle = ''
const originalText = new WeakMap<Node, string>()
const renderedText = new WeakMap<Node, string>()
const originalAttrs = new WeakMap<Element, Record<string, string>>()
const renderedAttrs = new WeakMap<Element, Record<string, string>>()

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'label']
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG'])

function shouldSkip(node: Node): boolean {
  let el: Node | null = node.parentNode
  while (el && el !== document.body) {
    if (el.nodeType === Node.ELEMENT_NODE) {
      const e = el as Element
      if (SKIP_TAGS.has(e.tagName)) return true
      if (e.hasAttribute('data-no-translate')) return true
    }
    el = el.parentNode
  }
  return false
}

function translateTextNode(node: Node, locale: Locale) {
  const current = node.nodeValue ?? ''
  if (!current.trim()) return
  if (shouldSkip(node)) return

  // Detecta mutações externas (React re-render restaurando pt, usuário digitando, etc.)
  const previousRendered = renderedText.get(node)
  if (originalText.has(node) && previousRendered !== undefined && current !== previousRendered) {
    originalText.set(node, current)
  }
  if (!originalText.has(node)) originalText.set(node, current)

  const original = originalText.get(node) ?? current
  const translated = locale === 'en' ? translateString(original, locale) : original
  if (current !== translated) node.nodeValue = translated
  renderedText.set(node, node.nodeValue ?? translated)
}

function translateAttrs(el: Element, locale: Locale) {
  if (SKIP_TAGS.has(el.tagName)) return
  if (el.hasAttribute('data-no-translate')) return

  const attrOriginal = originalAttrs.get(el) ?? {}
  const attrRendered = renderedAttrs.get(el) ?? {}

  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue
    const current = el.getAttribute(attr) ?? ''
    if (!current.trim()) continue

    if (attrOriginal[attr] !== undefined && attrRendered[attr] !== undefined && current !== attrRendered[attr]) {
      attrOriginal[attr] = current
    }
    if (attrOriginal[attr] === undefined) attrOriginal[attr] = current

    const original = attrOriginal[attr] ?? current
    const translated = locale === 'en' ? translateString(original, locale) : original
    if (current !== translated) el.setAttribute(attr, translated)
    attrRendered[attr] = el.getAttribute(attr) ?? translated
  }

  // Botões com type=button/submit e value
  if (el instanceof HTMLInputElement || el instanceof HTMLButtonElement) {
    const type = el instanceof HTMLInputElement ? el.type : 'submit'
    if (el.hasAttribute('value') && (type === 'button' || type === 'submit')) {
      const current = el.getAttribute('value') ?? ''
      if (current.trim()) {
        const key = 'value'
        if (attrOriginal[key] !== undefined && attrRendered[key] !== undefined && current !== attrRendered[key]) {
          attrOriginal[key] = current
        }
        if (attrOriginal[key] === undefined) attrOriginal[key] = current
        const original = attrOriginal[key] ?? current
        const translated = locale === 'en' ? translateString(original, locale) : original
        if (current !== translated) el.setAttribute('value', translated)
        attrRendered[key] = el.getAttribute('value') ?? translated
      }
    }
  }

  originalAttrs.set(el, attrOriginal)
  renderedAttrs.set(el, attrRendered)
}

function translateDocumentTitle(locale: Locale) {
  const titleEl = document.querySelector('title')
  if (!titleEl) return
  const current = titleEl.textContent ?? ''
  if (!current.trim()) return

  // Reaproveita original quando Next re-renderiza metadata; detecta troca de página
  if (originalDocumentTitle === null || current !== renderedDocumentTitle) {
    originalDocumentTitle = current
  }
  const original = originalDocumentTitle ?? current
  const translated = locale === 'en' ? translateString(original, locale) : original
  if (current !== translated) titleEl.textContent = translated
  renderedDocumentTitle = titleEl.textContent ?? translated
}

export function applyTranslations(locale: Locale = DEFAULT_LOCALE, root: Node = document.body) {
  if (typeof document === 'undefined') return
  if (applyingTranslation) return
  applyingTranslation = true
  try {
    translateDocumentTitle(locale)

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
    const nodes: Node[] = []
    let current: Node | null = walker.currentNode
    while (current) {
      nodes.push(current)
      current = walker.nextNode()
    }

    for (const node of nodes) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        translateAttrs(node as Element, locale)
      } else if (node.nodeType === Node.TEXT_NODE) {
        translateTextNode(node, locale)
      }
    }
  } finally {
    applyingTranslation = false
  }
}
