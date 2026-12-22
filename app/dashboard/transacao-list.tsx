import { getTransacoesPorData } from '@/lib/queries'
import { createClient } from '@/lib/supabase-server'
import { AcoesTransacao } from './acoes-transacao'
import { EmptyState } from '@/components/empty-state'
import { formatMoneyLocalidade, type Localidade } from '@/lib/localidade'
import { getFusoUsuario, getLocale, getLocalidade } from '@/lib/i18n-server'
import { resolverFuso } from '@/lib/date'

function formatarHora(dataISO: string, localidade: Localidade = 'BR', fuso?: string) {
  const data = new Date(dataISO)
  return data.toLocaleTimeString(localidade === 'EUA' ? 'en-US' : 'pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: resolverFuso(localidade, fuso),
  })
}

export async function TransacaoList({
  data,
  tenantId,
}: {
  data: string
  tenantId: string
}) {
  const transacoes = await getTransacoesPorData(data)

  const [localidade, fuso] = await Promise.all([getLocalidade(), getFusoUsuario()])
  const appLocale = await getLocale()
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(Number(valor) || 0, localidade, appLocale)

  const supabase = await createClient()
  const { data: carteiras } = await supabase
    .from('carteiras')
    .select('id, nome')

  const nomePorCarteira: Record<string, string> = {}
  carteiras?.forEach((c) => {
    nomePorCarteira[c.id] = c.nome
  })

  if (transacoes.length === 0) {
    return (
      <EmptyState
        icone="📭"
        titulo="Nenhuma transação neste dia"
        descricao="Toque no + para registrar. Você também pode navegar para outro dia ou importar um extrato (OFX ou CSV)."
        ajudaHref="/ajuda#dashboard"
      />
    )
  }

  const negocio = transacoes.filter((t) => t.natureza === 'negocio')
  const pessoal = transacoes.filter((t) => t.natureza === 'pessoal')

  return (
    <div className="space-y-6">
      {negocio.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
            {`💼 Negócio (${negocio.length})`}
          </p>
          <ul className="divide-y divide-zinc-100">
            {negocio.map((t) => {
              const nomeCarteira = t.carteira_id ? nomePorCarteira[t.carteira_id] : null

              return (
                <li
                  key={t.id}
                  className="py-3.5 flex items-start justify-between gap-3 hover:bg-zinc-50/50 transition-colors -mx-2 px-2 rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {t.descricao || (t.tipo === 'entrada' ? 'Entrada' : 'Saída')}
                    </p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {formatarHora(t.criado_em, localidade, fuso)}
                      {t.categoria && ` · ${t.categoria}`}
                    </p>
                    {nomeCarteira && (
                      <p className="text-xs text-zinc-500 truncate mt-0.5">
                        💳 {nomeCarteira}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`text-sm font-semibold whitespace-nowrap ${
                        t.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {t.tipo === 'entrada' ? '+' : '−'} {formatarMoeda(Number(t.valor))}
                    </span>
                  </div>
                  <AcoesTransacao
                    tenantId={tenantId}
                    transacao={{
                      id: t.id,
                      tipo: t.tipo,
                      valor: Number(t.valor),
                      descricao: t.descricao,
                      natureza: t.natureza,
                      categoria: t.categoria,
                      carteira_id: t.carteira_id,
                      data: t.data,
                    }}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {pessoal.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
            {`🏠 Pessoal (${pessoal.length})`}
          </p>
          <ul className="divide-y divide-zinc-100">
            {pessoal.map((t) => {
              const nomeCarteira = t.carteira_id ? nomePorCarteira[t.carteira_id] : null

              return (
                <li
                  key={t.id}
                  className="py-3.5 flex items-start justify-between gap-3 hover:bg-zinc-50/50 transition-colors -mx-2 px-2 rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-700 truncate">
                      {t.descricao || (t.tipo === 'entrada' ? 'Entrada' : 'Saída')}
                    </p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {formatarHora(t.criado_em, localidade, fuso)}
                      {t.categoria && ` · ${t.categoria}`}
                    </p>
                    {nomeCarteira && (
                      <p className="text-xs text-zinc-500 truncate mt-0.5">
                        💳 {nomeCarteira}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-sm text-zinc-500 whitespace-nowrap">
                      {t.tipo === 'entrada' ? '+' : '−'} {formatarMoeda(Number(t.valor))}
                    </span>
                  </div>
                  <AcoesTransacao
                    tenantId={tenantId}
                    transacao={{
                      id: t.id,
                      tipo: t.tipo,
                      valor: Number(t.valor),
                      descricao: t.descricao,
                      natureza: t.natureza,
                      categoria: t.categoria,
                      carteira_id: t.carteira_id,
                      data: t.data,
                    }}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}