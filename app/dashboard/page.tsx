import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getResumoPorData, getResumoMes } from '@/lib/queries'
import { getStatusPlano } from '@/lib/plano'
import { getHojeUsuario, getLocale, getLocalidade } from '@/lib/i18n-server'
import { localizarCategoriasPadrao } from '@/lib/categorias-localidade'
import { formatDateOnlyLocalidade, formatMoneyLocalidade } from '@/lib/localidade'
import { statusRecorrente } from '@/lib/recorrentes'
import { aplicarTransferencias } from '@/lib/transferencias'
import { proximaData, resumoCartao } from '@/lib/cartoes'
import { TransferenciaAcoes } from './transferencia-acoes'
import { TransacaoList } from './transacao-list'
import { ImportarOfx } from './importar-ofx'
import { RealtimeRefresh } from './realtime'
import { AssinarButton } from './assinar-button'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { DateNavigator } from './date-navigator'
import { ReservaImposto } from './reserva-imposto'
import { BotoesTransacao } from './botoes-transacao'
import { AssinaturaInfo } from './assinatura-info'
import { OnboardingDashboard } from '@/components/onboarding/onboarding-dashboard'
import { carregarOnboarding } from '@/lib/onboarding'
import { WhatsAppButton } from '@/components/whatsapp-button'
import { AppFooter } from '@/components/app-footer'

// SOX 22/12: título da aba por tela (vira "Início | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Início' }

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>
}) {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const localidade = await getLocalidade()
  const appLocale = await getLocale()
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(Number(valor) || 0, localidade, appLocale)

  const { data: profile } = await supabase
    .from('users')
    .select('nome, tenant_id, tenants(nome_negocio, plano, plano_vencimento)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) {
    return <p className="text-red-600">Erro: perfil sem tenant associado.</p>
  }

  const nomeNegocio = (profile?.tenants as { nome_negocio?: string } | null)?.nome_negocio

  // Usuários EUA recebem as categorias padrão em inglês (o trigger do Supabase
  // cria os nomes em português). Idempotente: só renomeia os nomes padrão.
  await localizarCategoriasPadrao(supabase, profile.tenant_id, localidade)

  const hoje = await getHojeUsuario()
  const params = await searchParams
  const dataSelecionada = params.data || hoje

  // =========================
  // 7 dias grátis + assinatura obrigatória
  // =========================
  const accessStatus = await getStatusPlano()
  if (!accessStatus?.acesso_ativo) {
    return (
      <div className="min-h-screen bg-zinc-50 p-4 md:p-8">
        <ProBloqueio
          titulo="Seu período grátis de 7 dias terminou"
          descricao="Assine para continuar. Sem assinatura ativa, o acesso fica desativado automaticamente."
        />
      </div>
    )
  }

  const plano =
    accessStatus.plano === 'super'
      ? 'super'
      : accessStatus.plano === 'pro'
      ? 'pro'
      : 'free'

  const [resumoDia, resumoMes, carteirasRes, categoriasRes, saldosRes, recorrentesRes, ultimaRes, transferenciasRes, cartoesRes] = await Promise.all([
    getResumoPorData(dataSelecionada),
    getResumoMes(),
    supabase.from('carteiras').select('id, nome, tipo, saldo_inicial, cor').order('nome'),
    supabase.from('categorias').select('id, nome, natureza').eq('tenant_id', profile.tenant_id).order('nome'),
    supabase.from('transactions').select('carteira_id, tipo, valor').not('carteira_id', 'is', null),
    supabase.from('recurring').select('id, descricao, valor, tipo, dia_do_mes, ativo, frequencia, data_inicio, total_parcelas, parcelas_pagas, proximo_vencimento').eq('tenant_id', profile.tenant_id).eq('ativo', true).order('dia_do_mes'),
    supabase.from('transactions').select('data').eq('tenant_id', profile.tenant_id).order('data', { ascending: false }).limit(1),
    supabase.from('transferencias').select('id, valor, data, descricao, carteira_origem_id, carteira_destino_id').eq('tenant_id', profile.tenant_id).order('criado_em', { ascending: false }),
    supabase.from('cartoes').select('*').eq('tenant_id', profile.tenant_id).order('nome'),
  ])
  const ultimaData = ((ultimaRes.data ?? [])[0]?.data as string | undefined) ?? null
  const transferencias = transferenciasRes.data ?? []
  const cartoes = cartoesRes.data ?? []
  const carteiras = carteirasRes.data ?? []
  const categorias = categoriasRes.data ?? []
  const saldoBase: Record<string, number> = {}
  for (const c of (carteiras ?? []) as any[]) {
    const txs = (saldosRes.data ?? []).filter((t: any) => t.carteira_id === c.id)
    const entradas = txs
      .filter((t: any) => t.tipo === 'entrada')
      .reduce((acc: number, t: any) => acc + Number(t.valor), 0)
    const saidas = txs
      .filter((t: any) => t.tipo === 'saida')
      .reduce((acc: number, t: any) => acc + Number(t.valor), 0)
    saldoBase[c.id] = Number(c.saldo_inicial ?? 0) + entradas - saidas
  }
  const saldosAjustados = aplicarTransferencias(saldoBase, transferencias)
  const saldosCarteiras = ((carteiras ?? []) as any[]).map((c: any) => ({
    id: c.id,
    nome: c.nome,
    tipo: c.tipo,
    cor: c.cor,
    saldo: saldosAjustados[c.id] ?? 0,
  }))
  const totalSaldosCarteiras = saldosCarteiras.reduce((acc: number, c: any) => acc + c.saldo, 0)

  const saldoPorCarteira: Record<string, number> = {}
  for (const c of saldosCarteiras) saldoPorCarteira[c.id] = c.saldo
  const cartoesResumo = (cartoes as any[]).map((c: any) => {
    const saldo = c.carteira_id ? saldoPorCarteira[c.carteira_id] ?? 0 : 0
    const resumo = resumoCartao({ limite: Number(c.limite ?? 0), saldoCarteira: saldo })
    return { ...c, ...resumo, proximoVencimento: proximaData(Number(c.dia_vencimento ?? 10), hoje) }
  })
  const carteirasParaTransferir = ((carteiras ?? []) as any[]).map((c: any) => ({ id: c.id, nome: c.nome }))

  const recorrentes = recorrentesRes.data ?? []
  const hojeDate = new Date(`${hoje}T00:00:00`)
  const addDaysISO = (base: Date, days: number) => {
    const d = new Date(base)
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }
  const em7 = addDaysISO(hojeDate, 7)
  const em30 = addDaysISO(hojeDate, 30)

  type Ocorrencia = {
    id: string
    descricao: string
    valor: number
    tipo: 'entrada' | 'saida'
    data: string
    frequencia: string
    parcela: string | null
    atrasado: boolean
    diasAtraso: number
    ocorrenciasVencidas: number
  }

  const ocorrencias: Ocorrencia[] = []
  for (const r of recorrentes as any[]) {
    const st = statusRecorrente(r, hoje)
    if (st.estado === 'quitado' || !st.vencimento) continue
    const freq = (r.frequencia ?? 'mensal') as string
    ocorrencias.push({
      id: r.id,
      descricao: r.descricao,
      valor: Number(r.valor),
      tipo: r.tipo,
      data: st.vencimento,
      frequencia: freq,
      parcela: freq === 'parcelado' && st.totalParcelas ? `${r.parcelas_pagas ?? 0}/${st.totalParcelas}` : null,
      atrasado: st.estado === 'vencido',
      diasAtraso: st.diasAtraso,
      ocorrenciasVencidas: st.ocorrenciasVencidas,
    })
  }

  const atrasados = ocorrencias
    .filter((o) => o.atrasado)
    .sort((a, b) => a.data.localeCompare(b.data))
  const futuros = ocorrencias
    .filter((o) => !o.atrasado && o.data <= em30)
    .sort((a, b) => a.data.localeCompare(b.data))
  const proximos7 = futuros.filter((o) => o.data <= em7)

  const ehSuper = plano === 'super'
  // Durante o teste o acesso é completo, mas a pessoa ainda não é assinante.
  const emTeste = !!accessStatus.trial_active
  const ehPro = plano === 'pro' && !emTeste
  const ehFree = !accessStatus.acesso_ativo

  const onboarding = await carregarOnboarding(supabase, profile.tenant_id, user.id)

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 pb-32">
      <RealtimeRefresh tenantId={profile.tenant_id} />

      <AssinaturaInfo />

      {/* HEADER — só saudação */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
          Olá, {nomeNegocio || 'usuário'} 👋
        </h1>
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
              ehSuper
                ? 'bg-violet-100 text-violet-700'
                : emTeste
                ? 'bg-amber-100 text-amber-700'
                : ehPro
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-zinc-100 text-zinc-600'
            }`}
          >
            {ehSuper ? '⭐ Super' : emTeste ? '⏳ Teste grátis' : ehPro ? '⭐ Pro' : 'Acesso pendente'}
          </span>
          {ehFree && <AssinarButton />}
        </div>

        {ultimaData && (
          <a
            href={`/dashboard?data=${ultimaData}`}
            className="inline-flex items-center gap-1.5 mt-3 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            <span aria-hidden="true">📅</span>
            <span>Último lançamento:</span>
            <b className="text-zinc-700">{formatDateOnlyLocalidade(ultimaData, localidade)}</b>
            <span className="text-emerald-600 underline">Abrir o dia</span>
          </a>
        )}
      </div>

      <OnboardingDashboard dados={onboarding} />

      {/* DATE NAVIGATOR */}
      <div className="mb-6">
        <DateNavigator />
      </div>
      {/* CARDS — NEGÓCIO */}
      <div className="mb-2 flex items-center gap-2">
        <span className="text-lg">💼</span>
        <h2 className="text-sm font-semibold text-zinc-900 uppercase tracking-wide">
          Negócio
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
              Entrou
            </p>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm">
              ↑
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-600 tracking-tight">
            {formatarMoeda(resumoDia.entrou)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
              Saiu
            </p>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center text-sm">
              ↓
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-red-600 tracking-tight">
            {formatarMoeda(resumoDia.saiu)}
          </p>
        </div>

        <div
          className={`order-first col-span-2 sm:order-none sm:col-span-1 rounded-xl border shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow ${
            resumoDia.lucro >= 0
              ? 'bg-emerald-50 border-emerald-100'
              : 'bg-red-50 border-red-100'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <p
              className={`text-xs font-medium uppercase tracking-wider ${
                resumoDia.lucro >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              Lucro do dia
            </p>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${
                resumoDia.lucro >= 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              💰
            </div>
          </div>
          <p
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              resumoDia.lucro >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatarMoeda(resumoDia.lucro)}
          </p>
        </div>
      </div>

      {/* CARDS — PESSOAL */}
      <div className="mb-2 flex items-center gap-2">
        <span className="text-lg">🏠</span>
        <h2 className="text-sm font-semibold text-zinc-900 uppercase tracking-wide">
          Pessoal
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-2">
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-3">
            Recebeu
          </p>
          <p className="text-xl sm:text-2xl font-bold text-emerald-600 tracking-tight">
            {formatarMoeda(resumoDia.entrouPessoal)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-3">
            Gastou
          </p>
          <p className="text-xl sm:text-2xl font-bold text-amber-600 tracking-tight">
            {formatarMoeda(resumoDia.saiuPessoal)}
          </p>
        </div>

        <div className="order-first col-span-2 sm:order-none sm:col-span-1 bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-3">
            Saldo pessoal
          </p>
          <p
            className={`text-2xl font-bold tracking-tight ${
              resumoDia.pessoalLiquido >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {formatarMoeda(resumoDia.pessoalLiquido)}
          </p>
        </div>
      </div>

      <p className="text-xs text-zinc-500 mb-8">
        O que é marcado como pessoal não entra no lucro do negócio.
      </p>

      {/* RESUMO DO MÊS */}
      <div className="bg-gradient-to-br from-zinc-900 to-zinc-800 rounded-xl shadow-sm p-6 mb-8 text-white">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-400 mb-4">
          📅 Resumo do mês até agora
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-zinc-400 mb-1">Lucro do negócio</p>
            <p
              className={`text-2xl font-bold tracking-tight ${
                resumoMes.lucro >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatarMoeda(resumoMes.lucro)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400 mb-1">Pessoal líquido</p>
            <p
              className={`text-2xl font-bold tracking-tight ${
                resumoMes.pessoalLiquido >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatarMoeda(resumoMes.pessoalLiquido)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400 mb-1">Sobrou de verdade</p>
            <p
              className={`text-3xl font-bold tracking-tight ${
                resumoMes.sobrouDeVerdade >= 0 ? 'text-white' : 'text-red-400'
              }`}
            >
              {formatarMoeda(resumoMes.sobrouDeVerdade)}
            </p>
          </div>
        </div>
      </div>

      {/* IMPOSTOS: reserva trimestral (EUA) ou controle do MEI (BR) */}
      <ReservaImposto tenantId={profile.tenant_id} localidade={localidade} hoje={hoje} appLocale={appLocale} />

      {/* PRÓXIMOS LANÇAMENTOS */}
      <div data-tour="proximos" className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-lg">🗓️</span>
            <h2 className="text-base font-semibold text-zinc-900">Próximos lançamentos</h2>
          </div>
          <a href="/pro/recorrentes" className="text-xs font-medium px-3 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition">Gerenciar</a>
        </div>
        {atrasados.length === 0 && futuros.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhum lançamento futuro nos próximos 30 dias.</p>
        ) : (
          <div className="space-y-5">
            {atrasados.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-2">Em atraso</p>
                <div className="space-y-2">
                  {atrasados.slice(0, 5).map((o) => (
                    <div key={o.id} className="flex items-center justify-between gap-3 text-sm border border-red-200 rounded-lg px-3 py-2 bg-red-50/60">
                      <div className="min-w-0">
                        <p className="text-zinc-800 truncate">
                          {o.descricao}{o.parcela ? ` (${o.parcela})` : ''}
                        </p>
                        <p className="text-xs text-red-600 flex flex-wrap items-center gap-x-1">
                          <span>{`Venceu em ${formatDateOnlyLocalidade(o.data, localidade)}`}</span>
                          <span aria-hidden="true">·</span>
                          <span>{`${o.diasAtraso} dia${o.diasAtraso === 1 ? '' : 's'} em atraso`}</span>
                          {o.ocorrenciasVencidas > 1 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{`${o.ocorrenciasVencidas} em aberto`}</span>
                            </>
                          )}
                        </p>
                      </div>
                      <p className={`font-semibold whitespace-nowrap ${o.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {o.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(o.valor)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {futuros.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2">Próximos 7 dias</p>
                  <div className="space-y-2">
                    {(proximos7.length ? proximos7 : futuros.slice(0, 3)).map((o) => (
                      <div key={o.id} className="flex items-center justify-between gap-3 text-sm border border-zinc-100 rounded-lg px-3 py-2 bg-zinc-50/50">
                        <div className="min-w-0">
                          <p className="text-zinc-800 truncate">
                            {o.descricao}{o.parcela ? ` (${o.parcela})` : ''}
                          </p>
                          <p className="text-xs text-zinc-500">{formatDateOnlyLocalidade(o.data, localidade)}</p>
                        </div>
                        <p className={`font-semibold whitespace-nowrap ${o.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {o.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(o.valor)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2">Próximos 30 dias</p>
                  <div className="space-y-2">
                    {futuros.slice(0, 5).map((o) => (
                      <div key={o.id} className="flex items-center justify-between gap-3 text-sm border border-zinc-100 rounded-lg px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-zinc-800 truncate">
                            {o.descricao}{o.parcela ? ` (${o.parcela})` : ''}
                          </p>
                          <p className="text-xs text-zinc-500">{formatDateOnlyLocalidade(o.data, localidade)}</p>
                        </div>
                        <p className={`font-semibold whitespace-nowrap ${o.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {o.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(o.valor)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CARTÕES */}
      {cartoesResumo.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">💳</span>
            <h2 className="text-base font-semibold text-zinc-900">Cartões</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cartoesResumo.map((c: any) => (
              <div key={c.id} className="rounded-lg border border-zinc-200 p-3 bg-zinc-50/50">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-medium text-zinc-800 truncate">{c.nome}</p>
                  <span className="text-[10px] uppercase tracking-wide text-zinc-400 whitespace-nowrap">
                    <span>{`${Math.round(c.uso)}%`}</span> <span>do limite</span>
                  </span>
                </div>
                <p className={`text-lg font-bold ${c.divida > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatarMoeda(c.divida)}
                </p>
                <div className="h-1.5 bg-zinc-200 rounded-full mt-1 overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min(100, c.uso)}%` }} />
                </div>
                <p className="text-[11px] text-zinc-500 mt-1.5 flex flex-wrap gap-x-2">
                  <span>Disponível: <b>{formatarMoeda(c.disponivel)}</b></span>
                  <span>Vence em <b>{formatDateOnlyLocalidade(c.proximoVencimento, localidade)}</b></span>
                </p>
                {c.divida > 0 && c.carteira_id && (
                  <div className="mt-2">
                    <TransferenciaAcoes
                      carteiras={carteirasParaTransferir}
                      transferencias={transferencias}
                      rotulo="Pagar fatura"
                      destinoInicial={c.carteira_id}
                      valorInicial={c.divida}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CARTEIRAS */}
      {saldosCarteiras.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-lg">💳</span>
              <h2 className="text-base font-semibold text-zinc-900">Saldos por carteira</h2>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <p className={`text-sm font-semibold ${totalSaldosCarteiras >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                Total: {formatarMoeda(totalSaldosCarteiras)}
              </p>
              {carteirasParaTransferir.length >= 2 && (
                <TransferenciaAcoes
                  carteiras={carteirasParaTransferir}
                  transferencias={transferencias}
                  rotulo="Transferir"
                />
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {saldosCarteiras.map((c) => (
              <div key={c.id} className="rounded-lg border border-zinc-200 p-3 bg-zinc-50/50">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-medium text-zinc-800 truncate">{c.nome}</p>
                  <span className="text-xs uppercase tracking-wide text-zinc-400">{ROTULO_TIPO_CARTEIRA[c.tipo] ?? c.tipo}</span>
                </div>
                <p className={`text-lg font-bold ${c.saldo >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatarMoeda(c.saldo)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HISTÓRICO */}
      <div data-tour="historico" className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-5">
          <span className="text-lg">📋</span>
          <h2 className="text-base font-semibold text-zinc-900">
            Histórico do dia
          </h2>
        </div>
        <div className="mb-4 flex justify-end">
          <ImportarOfx
            carteiras={(carteiras ?? []).map((c) => ({ id: c.id, nome: c.nome }))}
            categorias={(categorias ?? []).map((c) => ({ id: c.id, nome: c.nome, natureza: c.natureza }))}
          />
        </div>
        <TransacaoList data={dataSelecionada} tenantId={profile.tenant_id} />
      </div>

      <BotoesTransacao
        tenantId={profile.tenant_id}
        dataSelecionada={dataSelecionada}
      />

      <AppFooter />

      <WhatsAppButton posicao="direita" tamanho="pequeno" />
    </div>
  )
}

// Rótulo legível do tipo da carteira (o banco guarda o código, que não passava pelo dicionário).
const ROTULO_TIPO_CARTEIRA: Record<string, string> = {
  banco: 'Banco',
  digital: 'Banco digital',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão de crédito',
  outro: 'Outro',
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  )
}

function DashboardSkeleton() {
  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 animate-pulse">
      <div className="h-8 bg-zinc-200 rounded-lg w-64 mb-2" />
      <div className="h-6 bg-zinc-200 rounded-lg w-24 mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="h-32 bg-zinc-200 rounded-xl" />
        <div className="h-32 bg-zinc-200 rounded-xl" />
        <div className="h-32 bg-zinc-200 rounded-xl" />
      </div>
      <div className="h-40 bg-zinc-200 rounded-xl mb-8" />
      <div className="h-96 bg-zinc-200 rounded-xl" />
    </div>
  )
}