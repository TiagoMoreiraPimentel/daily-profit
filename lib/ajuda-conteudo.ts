export type IdiomaAjuda = 'pt-BR' | 'en'

type Traduzido = Record<IdiomaAjuda, string>

export type TopicoAjuda = { titulo: Traduzido; texto: Traduzido }

export type ArtigoAjuda = {
  id: string
  rotas: string[]
  icone: string
  titulo: Traduzido
  resumo: Traduzido
  topicos: TopicoAjuda[]
}

const t = (pt: string, en: string): Traduzido => ({ 'pt-BR': pt, en })

export const ARTIGOS_AJUDA: ArtigoAjuda[] = [
  {
    id: 'dashboard',
    rotas: ['/dashboard'],
    icone: '🏠',
    titulo: t('Dashboard', 'Dashboard'),
    resumo: t('O dia de hoje, o mês e o seu dinheiro por carteira.', 'Today, the month, and your money per wallet.'),
    topicos: [
      {
        titulo: t('Lançar uma transação', 'Record a transaction'),
        texto: t(
          'Use os botões + (entrada) e − (saída) no canto da tela. Informe valor, descrição, natureza, categoria e carteira. Em seguida a lista do dia é atualizada.',
          'Use the + (income) and − (expense) buttons in the corner. Fill in the amount, description, type, category, and wallet. The day list updates right after.'
        ),
      },
      {
        titulo: t('Pessoal × negócio', 'Personal vs. business'),
        texto: t(
          'Cada lançamento é marcado como pessoal ou negócio. O lucro do negócio e o saldo pessoal são calculados separados.',
          'Every entry is marked as personal or business. Business profit and personal balance are calculated separately.'
        ),
      },
      {
        titulo: t('Importar extrato OFX', 'Import an OFX statement'),
        texto: t(
          'No histórico do dia, use “Importar OFX” para trazer o extrato do banco, revisar as linhas e categorizar de uma vez.',
          'In the day history, use “Import OFX” to bring your bank statement, review the lines, and categorize them at once.'
        ),
      },
      {
        titulo: t('Plano e teste', 'Plan and trial'),
        texto: t(
          'Você tem 7 dias de teste com tudo liberado. Depois disso é preciso assinar para continuar; a contratação é feita no app ou pelo suporte.',
          'You have a 7-day trial with everything unlocked. After that you need a subscription to continue; it can be purchased in the app or through support.'
        ),
      },
    ],
  },
  {
    id: 'recorrentes',
    rotas: ['/pro/recorrentes'],
    icone: '🔄',
    titulo: t('Recorrentes', 'Recurring'),
    resumo: t('Aluguéis, assinaturas, parcelamentos e contas únicas.', 'Rent, subscriptions, installments, and one-time bills.'),
    topicos: [
      {
        titulo: t('Tipos de lançamento', 'Entry types'),
        texto: t(
          'Mensal repete todo mês; parcelado se repete por um número de parcelas; único acontece uma vez. A natureza define se entra na previsão de negócio ou pessoal.',
          'Monthly repeats every month; installments repeat for a set number; one-time happens once. The type decides whether it feeds the business or personal forecast.'
        ),
      },
      {
        titulo: t('Dar baixa', 'Record a payment'),
        texto: t(
          'O botão “Dar baixa” registra a ocorrência no histórico e avança o próximo vencimento. O modal mostra a parcela/competência e a prévia do próximo estado.',
          'The “Record payment” button logs the occurrence and advances the next due date. The modal shows the installment/period and a preview of the next state.'
        ),
      },
      {
        titulo: t('Vencidos', 'Overdue'),
        texto: t(
          'O selo vermelho indica atraso, com dias e quantas parcelas/competências estão em aberto. A lista coloca os vencidos primeiro.',
          'The red badge means overdue, with days late and how many installments/periods are open. The list shows overdue items first.'
        ),
      },
    ],
  },
  {
    id: 'previsao',
    rotas: ['/pro/previsao'],
    icone: '📊',
    titulo: t('Previsão de caixa', 'Cash forecast'),
    resumo: t('Uma estimativa do próximo mês separada em negócio e pessoal.', 'An estimate for next month, split into business and personal.'),
    topicos: [
      {
        titulo: t('Como é calculada', 'How it is calculated'),
        texto: t(
          'Base histórica dos 3 meses fechados + ajuste das recorrências + pendências em atraso. O ajuste evita contar duas vezes o que a média já inclui.',
          'Historical baseline of the last 3 closed months + recurring adjustment + pending overdue. The adjustment avoids counting twice what the average already includes.'
        ),
      },
      {
        titulo: t('Saldo projetado', 'Projected balance'),
        texto: t(
          'É o saldo atual das carteiras somado ao lucro previsto das duas naturezas. Ele mostra quanto você deve ter no fim do próximo mês.',
          'It is the current wallet balance plus projected profit of both types. It shows what you should have at the end of next month.'
        ),
      },
      {
        titulo: t('Confiança', 'Confidence'),
        texto: t(
          'Alta com 3 meses de histórico, média com 2 e baixa com menos. Quanto menos histórico, mais a estimativa pode variar.',
          'High with 3 months of history, medium with 2, low with less. The less history, the more the estimate can vary.'
        ),
      },
    ],
  },
  {
    id: 'relatorio',
    rotas: ['/pro/relatorio'],
    icone: '📄',
    titulo: t('Relatórios', 'Reports'),
    resumo: t('Movimentações do período, por natureza e categoria.', 'Period movements, by type and category.'),
    topicos: [
      {
        titulo: t('Filtrar o período', 'Filter the period'),
        texto: t(
          'Escolha um atalho (este mês, últimos 3 meses, este ano) ou datas personalizadas. O período vale para os indicadores; os saldos das carteiras são sempre atuais.',
          'Pick a shortcut (this month, last 3 months, this year) or custom dates. The period applies to indicators; wallet balances are always current.'
        ),
      },
      {
        titulo: t('Negócio × pessoal', 'Business vs. personal'),
        texto: t(
          'Os cartões mostram entradas, saídas, resultado, ticket médio e margem do negócio. O gráfico de evolução alterna entre as duas naturezas.',
          'Cards show income, expenses, result, average ticket, and business margin. The evolution chart switches between the two types.'
        ),
      },
      {
        titulo: t('Exportar CSV', 'Export CSV'),
        texto: t(
          'O CSV abre no Excel ou Google Sheets, com resumo, movimentações e categorias separadas por natureza.',
          'The CSV opens in Excel or Google Sheets, with summary, movements, and categories split by type.'
        ),
      },
    ],
  },
  {
    id: 'metas',
    rotas: ['/metas'],
    icone: '🎯',
    titulo: t('Metas', 'Goals'),
    resumo: t('Objetivos de economia, receita, lucro ou limite.', 'Savings, revenue, profit, or limit targets.'),
    topicos: [
      {
        titulo: t('Criar uma meta', 'Create a goal'),
        texto: t(
          'Escolha o tipo, o escopo (negócio, pessoal ou todos), o valor alvo, o período e, se quiser, uma categoria.',
          'Choose the type, scope (business, personal, or all), target amount, period, and optionally a category.'
        ),
      },
      {
        titulo: t('Como o progresso é medido', 'How progress is measured'),
        texto: t(
          'Receita, lucro e limite somam as transações do período. Economia soma os aportes que você registra no botão da meta.',
          'Revenue, profit, and limit sum the transactions of the period. Savings sums the contributions you record from the goal button.'
        ),
      },
      {
        titulo: t('Ritmo', 'Pace'),
        texto: t(
          'O app compara o progresso com o esperado até hoje e marca atrasada, no ritmo ou adiantada. Limites invertem: gastar acima do ritmo é ruim.',
          'The app compares progress with what is expected so far and marks behind, on pace, or ahead. Limits invert it: spending above pace is bad.'
        ),
      },
    ],
  },
  {
    id: 'cartoes',
    rotas: [],
    icone: '💳',
    titulo: t('Cartões de crédito', 'Credit cards'),
    resumo: t('Fatura, limite e vencimento do cartão.', 'Card invoice, limit, and due date.'),
    topicos: [
      {
        titulo: t('Criar um cartão', 'Create a card'),
        texto: t(
          'Em Configurações → Cartões, informe nome, limite, dia de fechamento e vencimento. O app cria uma carteira própria para o cartão.',
          'In Settings → Cards, enter the name, limit, closing day, and due date. The app creates a dedicated wallet for the card.'
        ),
      },
      {
        titulo: t('Compras e fatura', 'Purchases and invoice'),
        texto: t(
          'Use a carteira do cartão ao lançar uma compra (ou escolha-a na baixa de uma recorrência). A fatura em aberto aparece no dashboard.',
          'Use the card wallet when recording a purchase (or pick it when paying a recurring entry). The open invoice shows on the dashboard.'
        ),
      },
      {
        titulo: t('Pagar a fatura', 'Pay the invoice'),
        texto: t(
          'No dashboard, use “Pagar fatura”: é uma transferência da sua conta para a carteira do cartão, então a despesa não é contada duas vezes.',
          'On the dashboard, use “Pay invoice”: it is a transfer from your account to the card wallet, so the expense is not counted twice.'
        ),
      },
    ],
  },
  {
    id: 'configuracoes',
    rotas: ['/configuracoes'],    icone: '⚙️',
    titulo: t('Configurações', 'Settings'),
    resumo: t('Perfil, categorias, carteiras e aparência.', 'Profile, categories, wallets, and appearance.'),
    topicos: [
      {
        titulo: t('Perfil', 'Profile'),
        texto: t(
          'Altere o nome do negócio e o tipo. O e-mail é somente leitura.',
          'Change the business name and type. Email is read-only.'
        ),
      },
      {
        titulo: t('Categorias e carteiras', 'Categories and wallets'),
        texto: t(
          'Crie, renomeie e exclua categorias e carteiras. Elas aparecem nos formulários de transação e de recorrência.',
          'Create, rename, and delete categories and wallets. They appear in transaction and recurring forms.'
        ),
      },
      {
        titulo: t('Redefinir o app', 'Reset the app'),
        texto: t(
          'A zona de perigo apaga transações, recorrências, metas, carteiras e categorias, mantendo conta, login e plano. Não tem volta.',
          'The danger zone deletes transactions, recurring entries, goals, wallets, and categories, keeping your account, login, and plan. It cannot be undone.'
        ),
      },
    ],
  },
]

export function artigoDaRota(pathname: string): ArtigoAjuda | null {
  let melhor: ArtigoAjuda | null = null
  let tamanho = -1

  for (const artigo of ARTIGOS_AJUDA) {
    for (const rota of artigo.rotas) {
      if ((pathname === rota || pathname.startsWith(`${rota}/`)) && rota.length > tamanho) {
        melhor = artigo
        tamanho = rota.length
      }
    }
  }
  return melhor
}

export const AJUDA_UI = {
  abrir: t('Abrir ajuda', 'Open help'),
  fechar: t('Fechar', 'Close'),
  titulo: t('Ajuda', 'Help'),
  central: t('Ver central de ajuda', 'Open the help center'),
  novidades: t('Novidades', "What's new"),
  semArtigo: t(
    'Não há um guia específico para esta tela ainda.',
    'There is no specific guide for this screen yet.'
  ),
}
