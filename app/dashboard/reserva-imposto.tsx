import { createClient } from '@/lib/supabase-server'
import { formatMoneyLocalidade, type Localidade } from '@/lib/localidade'
import {
  MEI_LIMITE_ANUAL,
  RESERVA_PCT_PADRAO,
  normalizarAtividadeMei,
  normalizarPct,
  periodoAnteriorEmAberto,
  periodoAtual,
  proximoVencimentoDas,
  valorDasMei,
} from '@/lib/impostos'
import { ReservaImpostoAcoes } from './reserva-imposto-acoes'

type Linha = { data: string; tipo: 'entrada' | 'saida'; valor: number }

function dataCurta(iso: string, localidade: Localidade) {
  const d = new Date(`${iso}T12:00:00Z`)
  return localidade === 'EUA'
    ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
}

/**
 * Cartão de impostos do painel.
 * EUA: reserva para o imposto estimado trimestral (% do lucro do negócio no período).
 * BR com tipo "MEI": DAS do mês e barra do limite anual de faturamento.
 * Configuração e "pago" ficam no user_metadata (não exige tabela nova).
 */
export async function ReservaImposto({
  tenantId,
  localidade,
  hoje,
  appLocale,
}: {
  tenantId: string
  localidade: Localidade
  hoje: string
  appLocale: 'pt-BR' | 'en'
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const md = (user.user_metadata ?? {}) as Record<string, unknown>
  const pagos = (md.impostos_pagos ?? {}) as Record<string, boolean>
  const moeda = (v: number) => formatMoneyLocalidade(v, localidade, appLocale)

  const { data: tenant } = await supabase.from('tenants').select('tipo').eq('id', tenantId).single()
  const ehMei = localidade === 'BR' && (tenant as { tipo?: string } | null)?.tipo === 'mei'
  if (localidade !== 'EUA' && !ehMei) return null

  // Lucro/faturamento do negócio num intervalo (só lançamentos marcados como negócio).
  async function somar(inicio: string, fim: string) {
    const { data } = await supabase
      .from('transactions')
      .select('data, tipo, valor')
      .eq('tenant_id', tenantId)
      .eq('natureza', 'negocio')
      .gte('data', inicio)
      .lte('data', fim)
    const linhas = (data ?? []) as Linha[]
    const entradas = linhas.filter((l) => l.tipo === 'entrada').reduce((s, l) => s + Number(l.valor), 0)
    const saidas = linhas.filter((l) => l.tipo === 'saida').reduce((s, l) => s + Number(l.valor), 0)
    return { entradas, lucro: entradas - saidas }
  }

  // ---------------- MEI ----------------
  if (ehMei) {
    const atividade = normalizarAtividadeMei(md.mei_atividade)
    const das = valorDasMei(atividade)
    const { vencimento, competencia } = proximoVencimentoDas(hoje)
    const chave = `das-${competencia}`
    const ano = hoje.slice(0, 4)
    const { entradas } = await somar(`${ano}-01-01`, hoje)
    const pct = Math.min(100, (entradas / MEI_LIMITE_ANUAL) * 100)
    const corBarra = entradas > MEI_LIMITE_ANUAL ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'

    return (
      <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-5 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-zinc-900 whitespace-nowrap">🧾 Controle do MEI</h2>
          <ReservaImpostoAcoes modo="mei" atividade={atividade} chave={chave} pago={!!pagos[chave]} />
        </div>

        <div className="flex items-end justify-between gap-3 border border-zinc-100 rounded-lg px-4 py-3 mb-4">
          <div>
            <p className="text-xs text-zinc-500">DAS do mês</p>
            <p className="text-xl font-bold text-zinc-900">{moeda(das)}</p>
          </div>
          <div className="text-right text-xs text-zinc-500">
            <p>Vence em</p>
            <p className="text-sm font-semibold text-zinc-800">{dataCurta(vencimento, localidade)}</p>
          </div>
        </div>

        <p className="text-xs text-zinc-500 mb-1">Faturamento no ano</p>
        <p className="text-sm text-zinc-800 mb-2">
          <strong>{moeda(entradas)}</strong> <span>de</span> <span>{moeda(MEI_LIMITE_ANUAL)}</span>
        </p>
        <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
          <div className={`h-full ${corBarra}`} style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
        {entradas > MEI_LIMITE_ANUAL ? (
          <p className="text-xs text-red-600 mt-2">Passou do limite do MEI. Fale com seu contador sobre o desenquadramento.</p>
        ) : pct >= 80 ? (
          <p className="text-xs text-amber-700 mt-2">Perto do limite anual do MEI.</p>
        ) : null}

        <p className="text-xs text-zinc-400 mt-4">
          Estimativa com as entradas marcadas como negócio. Confira a guia no Portal do Empreendedor.
        </p>
      </div>
    )
  }

  // ---------------- EUA ----------------
  const pctSalvo = normalizarPct(md.reserva_pct)
  if (pctSalvo === null) {
    // Ainda não configurou: convite curto.
    return (
      <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-5 mb-8">
        <h2 className="text-base font-semibold text-zinc-900 mb-1">🧾 Reserva para impostos</h2>
        <p className="text-sm text-zinc-600 mb-4">
          Quem trabalha por conta própria paga imposto estimado a cada trimestre. Separe uma parte do lucro e não seja pego de surpresa.
        </p>
        <ReservaImpostoAcoes modo="convite" pctPadrao={RESERVA_PCT_PADRAO} />
      </div>
    )
  }
  if (pctSalvo === 0) return null // usuário desligou

  const atual = periodoAtual(hoje)
  const anterior = periodoAnteriorEmAberto(hoje)
  const { lucro } = await somar(atual.inicio, hoje)
  const reserva = Math.max(0, lucro) * (pctSalvo / 100)
  const livre = Math.max(0, lucro) - reserva

  let reservaAnterior = 0
  if (anterior && !pagos[anterior.chave]) {
    const r = await somar(anterior.inicio, anterior.fim)
    reservaAnterior = Math.max(0, r.lucro) * (pctSalvo / 100)
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-5 mb-8">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-zinc-900">🧾 Reserva para impostos</h2>
        <ReservaImpostoAcoes modo="ajustar" pct={pctSalvo} />
      </div>

      {anterior && !pagos[anterior.chave] && (
        <div className="flex items-center justify-between gap-3 border border-amber-200 bg-amber-50 rounded-lg px-4 py-3 mb-4">
          <div className="text-sm text-amber-900">
            <p className="font-semibold"><span>{anterior.rotulo}</span> <span>vence em</span> <span>{dataCurta(anterior.vencimento, localidade)}</span></p>
            <p className="text-xs"><span>Valor estimado:</span> <strong>{moeda(reservaAnterior)}</strong></p>
          </div>
          <ReservaImpostoAcoes modo="pagar" chave={anterior.chave} pago={false} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="border border-zinc-100 rounded-lg px-3 py-3">
          <p className="text-xs text-zinc-500">Guardar para o imposto</p>
          <p className="text-xl font-bold text-zinc-900">{moeda(reserva)}</p>
          <p className="text-xs text-zinc-500"><span>{pctSalvo}%</span> <span>do lucro do negócio</span></p>
        </div>
        <div className="border border-zinc-100 rounded-lg px-3 py-3">
          <p className="text-xs text-zinc-500">Livre para gastar</p>
          <p className={`text-xl font-bold ${livre > 0 ? 'text-emerald-600' : 'text-zinc-900'}`}>{moeda(livre)}</p>
          <p className="text-xs text-zinc-500">depois da reserva</p>
        </div>
      </div>

      <p className="text-xs text-zinc-600 mt-4">
        <span>Período</span> <strong>{atual.rotulo}</strong> <span>vence em</span> <strong>{dataCurta(atual.vencimento, localidade)}</strong>
      </p>
      <p className="text-xs text-zinc-400 mt-3">
        Estimativa simples, não é orientação fiscal. Confirme o valor com seu contador.
      </p>
    </div>
  )
}
