import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { WhatsAppButton } from '@/components/whatsapp-button'
import { AppFooter } from '@/components/app-footer'
import { formatDateOnlyLocalidade, formatMoneyLocalidade } from '@/lib/localidade'
import type { Localidade } from '@/lib/localidade'
import { getFusoUsuario, getHojeUsuario, getLocale, getLocalidade } from '@/lib/i18n-server'
import {
  carregarPrevisao,
  type ResultadoNatureza,
  type ResultadoPrevisao,
  type Totais,
} from '@/lib/previsao'
import { MesFilter } from './mes-filter'

function somarMeses(mesISO: string, meses: number): string {
  const [ano, mes] = mesISO.split('-').map(Number)
  const total = ano * 12 + (mes - 1) + meses
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

async function buscarPrevisao(
  localidade: Localidade,
  mesAlvo: string
): Promise<ResultadoPrevisao | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) return null

  return carregarPrevisao(supabase, profile.tenant_id, localidade, mesAlvo, await getFusoUsuario())
}

function MiniTotais({
  entradas,
  saidas,
  formatarMoeda,
}: {
  entradas: number
  saidas: number
  formatarMoeda: (valor: number) => string
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="bg-zinc-50 rounded-lg p-3">
        <p className="text-xs text-zinc-500">Entradas</p>
        <p className="text-sm font-semibold text-emerald-600 mt-1">{formatarMoeda(entradas)}</p>
      </div>
      <div className="bg-zinc-50 rounded-lg p-3">
        <p className="text-xs text-zinc-500">Saídas</p>
        <p className="text-sm font-semibold text-red-600 mt-1">{formatarMoeda(saidas)}</p>
      </div>
      <div className="bg-zinc-50 rounded-lg p-3">
        <p className="text-xs text-zinc-500">Lucro</p>
        <p className={`text-sm font-semibold mt-1 ${entradas - saidas >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {formatarMoeda(entradas - saidas)}
        </p>
      </div>
    </div>
  )
}

function BarraComparativa({
  rotulo,
  entradas,
  saidas,
  max,
  formatarMoeda,
}: {
  rotulo: string
  entradas: number
  saidas: number
  max: number
  formatarMoeda: (valor: number) => string
}) {
  const largura = (valor: number) => `${Math.min(100, (Math.max(valor, 0) / max) * 100)}%`
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="w-32 shrink-0 text-xs text-zinc-500 truncate">{rotulo}</span>
        <div className="flex-1 h-2 rounded bg-zinc-100 overflow-hidden">
          <div className="h-full bg-emerald-500" style={{ width: largura(entradas) }} />
        </div>
        <span className="w-24 shrink-0 text-right text-xs text-emerald-700">{formatarMoeda(entradas)}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-32 shrink-0" />
        <div className="flex-1 h-2 rounded bg-zinc-100 overflow-hidden">
          <div className="h-full bg-red-400" style={{ width: largura(saidas) }} />
        </div>
        <span className="w-24 shrink-0 text-right text-xs text-red-600">{formatarMoeda(saidas)}</span>
      </div>
    </div>
  )
}

function somarTotais(a: Totais, b: Totais): Totais {
  return {
    entradas: a.entradas + b.entradas,
    saidas: a.saidas + b.saidas,
    lucro: a.lucro + b.lucro,
  }
}

function DetalheMesAtual({
  r,
  resto,
  formatarMoeda,
}: {
  r: ResultadoNatureza
  resto: Totais
  formatarMoeda: (valor: number) => string
}) {
  return (
    <div className="space-y-6 pt-4">
      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">📅 Realizado até hoje</p>
        <MiniTotais
          entradas={r.realizadoMes.entradas}
          saidas={r.realizadoMes.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">⏳ Restante agendado</p>
        <p className="text-xs text-zinc-500 mb-3">
          Lançamentos já cadastrados que ainda vão acontecer até o fim do mês.
        </p>
        <MiniTotais entradas={resto.entradas} saidas={resto.saidas} formatarMoeda={formatarMoeda} />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">⏰ Pendências em atraso</p>
        <p className="text-xs text-zinc-500 mb-3">
          {r.atrasos.itens > 0
            ? `${r.atrasos.itens} lançamento(s) vencido(s) somando ${formatarMoeda(r.atrasos.entradas + r.atrasos.saidas)}.`
            : 'Nenhuma pendência vencida.'}
        </p>
        <MiniTotais
          entradas={r.atrasos.entradas}
          saidas={r.atrasos.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">📊 Ritmo do mês atual</p>
        <p className="text-xs text-zinc-500 mb-3">
          {`Você está no dia ${r.ritmoAtual.diasDecorridos} de ${r.ritmoAtual.diasNoMes}. Se mantiver esse ritmo, o mês fechará em:`}
        </p>
        <MiniTotais
          entradas={r.ritmoAtual.entradas}
          saidas={r.ritmoAtual.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div className="rounded-lg bg-zinc-50 border border-zinc-100 p-3 text-xs text-zinc-600">
        O mês atual soma o realizado até hoje + o restante já cadastrado. A previsão completa
        (base histórica + ajuste de recorrências) vale para meses futuros.
      </div>
    </div>
  )
}

function ResumoNatureza({
  icone,
  titulo,
  rotulos,
  previsao,
  formatarMoeda,
  tom,
}: {
  icone: string
  titulo: string
  rotulos: [string, string, string]
  previsao: Totais
  formatarMoeda: (valor: number) => string
  tom: 'negocio' | 'pessoal'
}) {
  const destaque = previsao.lucro
  const secundarios = [
    { rotulo: rotulos[0], valor: previsao.entradas, cor: 'text-emerald-600' },
    { rotulo: rotulos[1], valor: previsao.saidas, cor: 'text-red-600' },
  ]

  return (
    <div
      className={`rounded-xl border p-4 ${
        tom === 'negocio'
          ? 'border-emerald-100 bg-emerald-50/30'
          : 'border-violet-100 bg-violet-50/30'
      }`}
    >
      <p className="text-sm font-semibold text-zinc-900">
        {icone} {titulo}
      </p>
      <p className="text-xs text-zinc-500 mt-3">{rotulos[2]}</p>
      <p
        className={`text-2xl font-bold mt-0.5 tracking-tight ${
          destaque >= 0 ? 'text-emerald-600' : 'text-red-600'
        }`}
      >
        {formatarMoeda(destaque)}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {secundarios.map((item, i) => (
          <div key={i} className="rounded-lg bg-white/80 border border-zinc-100 px-2.5 py-2">
            <p className="text-[10px] text-zinc-500 truncate">{item.rotulo}</p>
            <p className={`text-xs font-semibold mt-0.5 whitespace-nowrap ${item.cor}`}>
              {formatarMoeda(item.valor)}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

function DetalheCalculo({
  r,
  formatarMoeda,
  localidade,
}: {
  r: ResultadoNatureza
  formatarMoeda: (valor: number) => string
  localidade: Localidade
}) {
  const max = Math.max(
    r.mediaHistorica.entradas,
    r.mediaHistorica.saidas,
    r.ritmoAtual.entradas,
    r.ritmoAtual.saidas,
    r.recorrentesProximoMes.entradas,
    r.recorrentesProximoMes.saidas,
    r.previsao.entradas,
    r.previsao.saidas,
    1
  )

  return (
    <div className="space-y-6 pt-4">
      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">📚 Base histórica</p>
        <p className="text-xs text-zinc-500 mb-3">
          {r.mediaHistorica.meses > 0
            ? `Consideramos ${r.mediaHistorica.meses} mês(es) com dados.`
            : 'Ainda não temos histórico suficiente; usamos o ritmo do mês atual.'}
        </p>
        <MiniTotais
          entradas={r.mediaHistorica.entradas}
          saidas={r.mediaHistorica.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">🔁 Ajuste de recorrências</p>
        <p className="text-xs text-zinc-500 mb-3">
          Comparamos o que os recorrentes representam no próximo mês com o que eles já
          pesam na média histórica, para não contar duas vezes.
        </p>
        <MiniTotais
          entradas={r.ajusteRecorrentes.entradas}
          saidas={r.ajusteRecorrentes.saidas}
          formatarMoeda={formatarMoeda}
        />
        {r.recorrentesProximoMes.itens.length > 0 ? (
          <ul className="mt-3 divide-y divide-zinc-100 border border-zinc-100 rounded-lg">
            {r.recorrentesProximoMes.itens.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="text-zinc-800 truncate">{item.descricao}</p>
                  <p className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-x-2">
                    {item.data && <span>{formatDateOnlyLocalidade(item.data, localidade)}</span>}
                    {item.parcela && <span>{`Parcela ${item.parcela}`}</span>}
                  </p>
                </div>
                <p className={`font-semibold whitespace-nowrap ${item.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {item.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(item.valor)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-zinc-500">
            Nenhum recorrente previsto para o próximo mês.
          </p>
        )}
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">⏰ Pendências em atraso</p>
        <p className="text-xs text-zinc-500 mb-3">
          {r.atrasos.itens > 0
            ? `${r.atrasos.itens} lançamento(s) vencido(s) somando ${formatarMoeda(r.atrasos.entradas + r.atrasos.saidas)}.`
            : 'Nenhuma pendência vencida.'}
        </p>
        <MiniTotais
          entradas={r.atrasos.entradas}
          saidas={r.atrasos.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-2">📊 Ritmo do mês atual</p>
        <p className="text-xs text-zinc-500 mb-3">
          {`Você está no dia ${r.ritmoAtual.diasDecorridos} de ${r.ritmoAtual.diasNoMes}. Se mantiver esse ritmo, o mês fechará em:`}
        </p>
        <MiniTotais
          entradas={r.ritmoAtual.entradas}
          saidas={r.ritmoAtual.saidas}
          formatarMoeda={formatarMoeda}
        />
      </div>

      <div className="rounded-lg bg-zinc-50 border border-zinc-100 p-3 text-xs text-zinc-600">
        <p className="font-medium text-zinc-800 mb-1">Fórmula</p>
        <p>Previsão = base histórica + ajuste de recorrências + pendências em atraso</p>
        <p className="mt-1 text-zinc-500">
          {r.mediaHistorica.meses > 0
            ? `Baseada em ${r.mediaHistorica.meses} mês(es) de histórico.`
            : 'Sem meses fechados de histórico; usamos o ritmo do mês atual.'}
        </p>
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-900 mb-3">Comparativo</p>
        <div className="space-y-3">
          <BarraComparativa rotulo="Média 3 meses" entradas={r.mediaHistorica.entradas} saidas={r.mediaHistorica.saidas} max={max} formatarMoeda={formatarMoeda} />
          <BarraComparativa rotulo="Ritmo atual" entradas={r.ritmoAtual.entradas} saidas={r.ritmoAtual.saidas} max={max} formatarMoeda={formatarMoeda} />
          <BarraComparativa rotulo="Recorrentes" entradas={r.recorrentesProximoMes.entradas} saidas={r.recorrentesProximoMes.saidas} max={max} formatarMoeda={formatarMoeda} />
          <BarraComparativa rotulo="Previsão" entradas={r.previsao.entradas} saidas={r.previsao.saidas} max={max} formatarMoeda={formatarMoeda} />
        </div>
      </div>
    </div>
  )
}

function Confianca({ r }: { r: ResultadoNatureza }) {
  const texto =
    r.confianca === 'alta'
      ? 'Confiança alta'
      : r.confianca === 'media'
        ? 'Confiança média'
        : 'Confiança baixa'
  return (
    <span
      className={`text-xs font-medium px-2.5 py-1 rounded-full ${
        r.confianca === 'alta'
          ? 'bg-emerald-100 text-emerald-700'
          : r.confianca === 'media'
            ? 'bg-amber-100 text-amber-700'
            : 'bg-zinc-100 text-zinc-600'
      }`}
    >
      {texto}
    </span>
  )
}

export async function PrevisaoContent({ mesSolicitado }: { mesSolicitado?: string }) {
  const [localidade, appLocale] = await Promise.all([getLocalidade(), getLocale()])
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(valor, localidade, appLocale)
  const hoje = await getHojeUsuario()
  const mesAtual = hoje.slice(0, 7)
  const meses = Array.from({ length: 6 }, (_, i) => somarMeses(mesAtual, i))
  const mesAlvo = mesSolicitado && meses.includes(mesSolicitado) ? mesSolicitado : meses[1]
  const dados = await buscarPrevisao(localidade, mesAlvo)

  if (!dados) {
    return <p className="text-red-600">Erro ao carregar previsão.</p>
  }

  const mesLabel = new Intl.DateTimeFormat(appLocale === 'en' ? 'en-US' : 'pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${mesAlvo}-01T00:00:00Z`))

  const semHistorico =
    dados.negocio.mediaHistorica.meses === 0 && dados.pessoal.mediaHistorica.meses === 0

  const atrasosNet =
    dados.negocio.atrasos.entradas -
    dados.negocio.atrasos.saidas +
    dados.pessoal.atrasos.entradas -
    dados.pessoal.atrasos.saidas
  const acumuladoMeses =
    dados.saldoProjetado - dados.saldoAtual - dados.restoMesAtual.lucro - atrasosNet
  const assinado = (valor: number) =>
    `${valor >= 0 ? '+' : '−'}${formatarMoeda(Math.abs(valor))}`

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div className="flex justify-between items-start mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Previsão de Caixa</h1>
          <p className="text-zinc-500 text-sm">
            Estimativa para o próximo mês com base no histórico + recorrências + pendências
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <MesFilter mesAlvo={mesAlvo} meses={meses} />
          <Link
            href="/pro/recorrentes"
            className="text-xs font-medium px-3 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition"
          >
            ⚙️ Gerenciar lançamentos futuros
          </Link>
        </div>
      </div>

      {semHistorico && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-sm text-amber-800">
          💡 Poucos dados fechados para uma previsão precisa. Registre transações e
          acompanhe os próximos meses para melhorar a estimativa.
        </div>
      )}

      <div data-tour="previsao-main" className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-4">
          <span aria-hidden="true">📈</span>{' '}
          {'Previsão para'}{' '}
          <span className="normal-case text-zinc-700">{mesLabel}</span>
        </p>

        <div className="rounded-xl bg-zinc-900 text-white p-5 mb-6">
          <p className="text-xs text-zinc-400">
            Saldo projetado ao fim de <span className="text-zinc-300">{mesLabel}</span>
          </p>
          <p
            className={`text-4xl font-bold mt-1 tracking-tight ${
              dados.saldoProjetado >= 0 ? 'text-white' : 'text-red-400'
            }`}
          >
            {formatarMoeda(dados.saldoProjetado)}
          </p>
          <div className="mt-3 space-y-1 text-xs text-zinc-400">
            <div className="flex justify-between gap-4">
              <span>Saldo hoje</span>
              <span className="text-zinc-200">{formatarMoeda(dados.saldoAtual)}</span>
            </div>
            {(dados.restoMesAtual.entradas > 0 || dados.restoMesAtual.saidas > 0) && (
              <div className="flex justify-between gap-4">
                <span>Ainda neste mês</span>
                <span className={dados.restoMesAtual.lucro >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {assinado(dados.restoMesAtual.lucro)}
                </span>
              </div>
            )}
            {atrasosNet !== 0 && (
              <div className="flex justify-between gap-4">
                <span>Pendências em atraso</span>
                <span className={atrasosNet >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {assinado(atrasosNet)}
                </span>
              </div>
            )}
            {acumuladoMeses !== 0 && (
              <div className="flex justify-between gap-4">
                <span>Previsão do mês</span>
                <span className={acumuladoMeses >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {assinado(acumuladoMeses)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ResumoNatureza
            icone="💼"
            titulo="Negócio"
            rotulos={['Entradas previstas', 'Saídas previstas', 'Lucro previsto']}
            previsao={
              dados.ehMesAtual
                ? somarTotais(dados.negocio.realizadoMes, dados.restoPorNatureza.negocio)
                : dados.negocio.previsao
            }
            formatarMoeda={formatarMoeda}
            tom="negocio"
          />
          <ResumoNatureza
            icone="🏠"
            titulo="Pessoal"
            rotulos={['Recebeu previsto', 'Gastou previsto', 'Resultado previsto']}
            previsao={
              dados.ehMesAtual
                ? somarTotais(dados.pessoal.realizadoMes, dados.restoPorNatureza.pessoal)
                : dados.pessoal.previsao
            }
            formatarMoeda={formatarMoeda}
            tom="pessoal"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-2">Como calculamos</p>

        <details open className="border-b border-zinc-100 pb-4 mb-4">
          <summary className="cursor-pointer flex items-center justify-between gap-3 py-2">
            <span className="text-sm font-semibold text-zinc-900">💼 Negócio</span>
            <Confianca r={dados.negocio} />
          </summary>
          {dados.ehMesAtual ? (
            <DetalheMesAtual
              r={dados.negocio}
              resto={dados.restoPorNatureza.negocio}
              formatarMoeda={formatarMoeda}
            />
          ) : (
            <DetalheCalculo r={dados.negocio} formatarMoeda={formatarMoeda} localidade={localidade} />
          )}
        </details>

        <details>
          <summary className="cursor-pointer flex items-center justify-between gap-3 py-2">
            <span className="text-sm font-semibold text-zinc-900">🏠 Pessoal</span>
            <Confianca r={dados.pessoal} />
          </summary>
          {dados.ehMesAtual ? (
            <DetalheMesAtual
              r={dados.pessoal}
              resto={dados.restoPorNatureza.pessoal}
              formatarMoeda={formatarMoeda}
            />
          ) : (
            <DetalheCalculo r={dados.pessoal} formatarMoeda={formatarMoeda} localidade={localidade} />
          )}
        </details>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-4">
          📅 Mês atual até agora
        </p>
        <div className="space-y-6">
          <div>
            <p className="text-sm font-semibold text-zinc-900 mb-2">💼 Negócio</p>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-zinc-500">Entrou</p>
                <p className="text-xl font-bold text-emerald-600 mt-1 tracking-tight">{formatarMoeda(dados.negocio.realizadoMes.entradas)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Saiu</p>
                <p className="text-xl font-bold text-red-600 mt-1 tracking-tight">{formatarMoeda(dados.negocio.realizadoMes.saidas)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Lucro</p>
                <p className={`text-xl font-bold mt-1 tracking-tight ${dados.negocio.realizadoMes.lucro >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatarMoeda(dados.negocio.realizadoMes.lucro)}</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 mb-2">🏠 Pessoal</p>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-zinc-500">Recebeu</p>
                <p className="text-xl font-bold text-emerald-600 mt-1 tracking-tight">{formatarMoeda(dados.pessoal.realizadoMes.entradas)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Gastou</p>
                <p className="text-xl font-bold text-red-600 mt-1 tracking-tight">{formatarMoeda(dados.pessoal.realizadoMes.saidas)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Saldo pessoal</p>
                <p className={`text-xl font-bold mt-1 tracking-tight ${dados.pessoal.realizadoMes.lucro >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatarMoeda(dados.pessoal.realizadoMes.lucro)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AppFooter />
      <WhatsAppButton />
    </div>
  )
}
