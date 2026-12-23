'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import enMessages from '../messages/en.json'
import {
  DEFAULT_LOCALIDADE,
  normalizeLocalidade,
  type Localidade,
} from './localidade'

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
  [/^Importar \((\d+)\)$/, 'Import ($1)'],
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
  [/^Vencido há (\d+) dia$/, 'Overdue by $1 day'],
  [/^Vencido há (\d+) dias$/, 'Overdue by $1 days'],
  [/^(\d+) lançamento vencido$/, '$1 overdue item'],
  [/^(\d+) lançamentos vencidos$/, '$1 overdue items'],
  [/^(\d+) parcela vencida$/, '$1 overdue installment'],
  [/^(\d+) parcelas vencidas$/, '$1 overdue installments'],
  [/^(\d+) competência em atraso$/, '$1 period overdue'],
  [/^(\d+) competências em atraso$/, '$1 periods overdue'],
  [/^Após confirmar: Quitado$/, 'After confirming: Settled'],
  [/^Após confirmar: (\d+)\/(\d+) pagas$/, 'After confirming: $1/$2 paid'],
  [/^Após confirmar: Próximo (.+)$/, 'After confirming: next $1'],
  [/^Venceu em (.+)$/, 'Was due $1'],
  [/^(\d+) dia em atraso$/, '$1 day overdue'],
  [/^(\d+) dias em atraso$/, '$1 days overdue'],
  [/^(\d+) em aberto$/, '$1 open'],
  [/^Saldo hoje:\s*(.+)$/, 'Balance today: $1'],
  [/^(\d+) lançamento\(s\) vencido\(s\) somando (.+)\.$/, '$1 overdue item(s) totaling $2.'],
  [/^Baseada em (\d+) mês\(es\) de histórico\.$/, 'Based on $1 month(s) of history.'],
  [/^Parcela (\d+)\/(\d+)$/, 'Installment $1/$2'],
  [/^Mostrar arquivadas \((\d+)\)$/, 'Show archived ($1)'],
  [/^Estourou (.+)$/, 'Exceeded $1'],
  [/^Restam (.+) do limite$/, 'Remaining $1 of the limit'],
  [/^Esperado até hoje: (.+)$/, 'Expected by today: $1'],
  [/^(\d+) dia restante$/, '$1 day left'],
  [/^(\d+) dias restantes$/, '$1 days left'],
  [/^(\d+) de (\d+) concluídos$/, '$1 of $2 completed'],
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
  [/\bmar\.(?=\s|$)/gi, 'Mar'],
  [/\babr\.?\b/gi, 'Apr'],
  [/\bmai\.?\b/gi, 'May'],
  [/\bjun\.?\b/gi, 'Jun'],
  [/\bjul\.?\b/gi, 'Jul'],
  [/\bago\.(?=\s|$)/gi, 'Aug'],
  [/\bset\.(?=\s|$)/gi, 'Sep'],
  [/\bout\.(?=\s|$)/gi, 'Oct'],
  [/\bnov\.?\b/gi, 'Nov'],
  [/\bdez\.?\b/gi, 'Dec'],
]

// Região da conta logada. Conta dos EUA já recebe datas em MM/DD do servidor:
// inverter de novo transformaria 12/31/2026 em 31/12/2026.
// Começa desconhecida (null) e só inverte depois que o perfil diz que a conta é BR.
// Inverter antes de saber criava uma corrida: às vezes a data da conta dos EUA ficava em DD/MM.
let localidadeDatas: Localidade | null = null

function convertDatesPtBrToEn(value: string): string {
  if (localidadeDatas !== 'BR') return value
  // Converte DD/MM/YYYY e DD/MM embutidos em frases; remove ponto após mês abreviado
  let out = value.replace(/(\d{2})\/(\d{2})\/(\d{4})/g, '$2/$1/$3')
  // DD/MM soltos só converte quando a string inteira parece data/range, para evitar mexer em valores
  out = out.replace(/(^|[\s(–-])(\d{2})\/(\d{2})(?=$|[\s)–-])/g, '$1$3/$2')
  return out
}

function convertCurrencyPtBrToEn(value: string): string {
  // Converte `R$ 1.234,56` / `R$1.234,56` / `R$ 123,45` para `R$1,234.56`, preservando o resto.
  // Valores já em formato EN (ex.: `R$1,500.00`) são mantidos como estão.
  return value.replace(/R\$\s*(-?\d(?:[\d.,]*\d)?)/g, (_m, amount: string) => {
    const limpo = amount.replace(/^-/, '')
    const jaEN =
      /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(limpo) || /^\d+\.\d{2}$/.test(limpo)
    if (jaEN) return _m

    const normalizado = limpo.replace(/\./g, '').replace(',', '.')
    const n = Number(normalizado)
    if (!Number.isFinite(n)) return _m
    return formatMoney(amount.startsWith('-') ? -n : n, 'en').replace(/\s+/g, '')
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

export {
  formatDate,
  formatDateOnly,
  formatDateOnlyEUA,
  formatDateOnlyLocalidade,
  formatDateUS,
  formatMoneyLocalidade,
  formatMoneyUSD,
} from './localidade'

// =====================================================
// Provider
// =====================================================

type LanguageContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  localidade: Localidade
  /** Fuso IANA do usuário (do perfil ou do aparelho). */
  fuso: string | undefined
  t: (key: string, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  localidade: DEFAULT_LOCALIDADE,
  fuso: undefined,
  t: (key) => key,
})

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replaceAll(`{{${k}}}`, String(v)).replaceAll(`{${k}}`, String(v)),
    template
  )
}

/** Páginas que já chegam localizadas do servidor declaram seu idioma no DOM. */
function getDeclaredPageLocale(): Locale | null {
  if (typeof document === 'undefined') return null
  // O Next guarda páginas visitadas escondidas (Activity) no DOM: só vale a página visível.
  const visivel = Array.from(document.querySelectorAll('[data-page-locale]')).find(
    (el) => el.getClientRects().length > 0
  )
  const value = visivel?.getAttribute('data-page-locale')
  return value === 'en' || value === 'pt-BR' ? value : null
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
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [localidade, setLocalidadeState] = useState<Localidade>(DEFAULT_LOCALIDADE)
  const [fuso, setFuso] = useState<string | undefined>(undefined)
  const activeLocale: Locale = locale
  const localeRef = useRef<Locale>(activeLocale)
  localeRef.current = activeLocale

  useEffect(() => {
    // Preferência salva no navegador (evita piscar português enquanto o perfil carrega).
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
      const cookieMatch = document.cookie.match(/(?:^|;\s*)daily-profit-locale=(en|pt-BR)\b/)
      const preferred =
        stored === 'en' || stored === 'pt-BR'
          ? stored
          : cookieMatch?.[1] === 'en' || cookieMatch?.[1] === 'pt-BR'
            ? cookieMatch[1]
            : null

      if (preferred) {
        setLocaleState(preferred)
      }
    } catch {
      // noop
    }
  }, [])

  const precisaPerfil =
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/pro' ||
    pathname.startsWith('/pro/') ||
    pathname === '/configuracoes' ||
    pathname.startsWith('/configuracoes/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/metas' ||
    pathname.startsWith('/metas/') ||
    pathname === '/lancamentos' ||
    pathname.startsWith('/lancamentos/')

  useEffect(() => {
    if (!precisaPerfil) return
    let cancelled = false

    async function syncLocalidade() {
      try {
        const res = await fetch('/api/perfil', { credentials: 'same-origin' })
        if (!res.ok) return
        const data = (await res.json()) as { localidade?: unknown; idioma?: unknown; fuso?: unknown }
        if (cancelled) return

        // Fuso: o do aparelho manda. Se o perfil não tem ou está diferente, grava.
        let fusoAparelho: string | undefined
        try {
          fusoAparelho = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
        } catch {
          fusoAparelho = undefined
        }
        const fusoPerfil = typeof data.fuso === 'string' ? data.fuso : undefined
        setFuso(fusoAparelho ?? fusoPerfil)
        if (fusoAparelho && fusoAparelho !== fusoPerfil) {
          fetch('/api/perfil', {
            method: 'PATCH',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fuso: fusoAparelho }),
          }).catch(() => {})
        }

        const novaLocalidade = normalizeLocalidade(data.localidade)
        localidadeDatas = novaLocalidade
        setLocalidadeState(novaLocalidade)
        // Agora que a região é conhecida, refaz a tradução a partir do texto original.
        if (!getDeclaredPageLocale()) applyTranslations(localeRef.current)

        // Idioma salvo no perfil manda; senão, a localidade define o idioma inicial.
        if (data.idioma === 'en' || data.idioma === 'pt-BR') {
          setLocaleState(data.idioma)
        } else {
          setLocaleState(novaLocalidade === 'EUA' ? 'en' : 'pt-BR')
        }
      } catch {
        // Sem perfil ainda: mantém BR até a conta carregar.
      }
    }

    void syncLocalidade()
    return () => {
      cancelled = true
    }
  }, [precisaPerfil, pathname])

  // Traduz diálogos nativos (`confirm`, `prompt`, `alert`)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const originalConfirm = window.confirm
    const originalPrompt = window.prompt
    const originalAlert = window.alert
    const dialogLocale = getDeclaredPageLocale() ?? activeLocale

    window.confirm = (message?: string) =>
      originalConfirm(translateString(message ?? '', dialogLocale))
    window.prompt = (message?: string, _default?: string) =>
      originalPrompt(translateString(message ?? '', dialogLocale), _default)
    window.alert = (message?: string) =>
      originalAlert(translateString(message ?? '', dialogLocale))

    return () => {
      window.confirm = originalConfirm
      window.prompt = originalPrompt
      window.alert = originalAlert
    }
  }, [activeLocale])

  const applyAndRender = useCallback(() => {
    // Página já localizada no servidor (landing/auth): não traduzir de novo.
    if (getDeclaredPageLocale()) return
    applyTranslations(activeLocale)
  }, [activeLocale])

  useEffect(() => {
    const declared = getDeclaredPageLocale()
    document.documentElement.lang = declared ?? activeLocale

    // Na troca de página sem recarregar (ex.: /cadastro -> /dashboard), o DOM da página
    // anterior, localizada pelo servidor, ainda pode estar na tela. Por isso o observer
    // é ligado mesmo assim: ele traduz assim que a página nova (sem idioma declarado) chegar.
    if (!declared) applyTranslations(activeLocale)

    // Reaplica após React/Turbopack re-renderizar, sem interferir na hidratação inicial
    const observer = new MutationObserver(() => {
      if (applyingTranslation) return
      // Página localizada pelo servidor pode chegar depois do primeiro efeito (streaming).
      const declaredNow = getDeclaredPageLocale()
      if (declaredNow) {
        document.documentElement.lang = declaredNow
        return
      }
      applyTranslations(activeLocale)
    })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt', 'value', 'label'],
    })
    // SOX 22/12: o Next às vezes escreve o <title> depois do corpo (telas que carregam em partes).
    // Vigiar o <head> também, senão o título da aba fica em português na conta em inglês.
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })

    return () => observer.disconnect()
  }, [activeLocale, pathname])

  useEffect(() => {
    // Reaplica quando `locale` muda mesmo que `applyTranslations` tenha sido chamado.
    // Também quando a localidade chega do perfil (muda a conversão de datas).
    applyAndRender()
  }, [applyAndRender, localidade])

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next)
      setLocaleState(normalized)
      document.documentElement.lang = normalized
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, normalized)
        localStorage.setItem('language-escolhido', '1')
      } catch {
        // noop
      }
      window.dispatchEvent(new Event('dp:idioma'))
      document.cookie = `${LOCALE_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`

      if (precisaPerfil) {
        void fetch('/api/perfil', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idioma: normalized }),
        }).catch(() => {
          // Preferência local continua válida mesmo se o perfil não salvar.
        })
      }

      // Re-render server components com a nova cookie
      router.refresh()
      // Reaplica no DOM após paint (quando a página não é localizada pelo servidor)
      queueMicrotask(() => {
        if (!getDeclaredPageLocale()) applyTranslations(normalized)
      })
    },
    [router, precisaPerfil]
  )

  const value = useMemo<LanguageContextValue>(() => {
    return {
      locale: activeLocale,
      setLocale,
      localidade,
      fuso,
      t: (key, params) => interpolate(translateString(key, activeLocale), params),
    }
  }, [activeLocale, setLocale, localidade, fuso])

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
