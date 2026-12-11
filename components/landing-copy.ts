import type { Localidade } from '@/lib/localidade'

export type LandingLocale = 'pt-BR' | 'en'

type ItemIlustracao = {
  icone: string
  titulo: string
  banco: string
  valor: number
  tipo: 'entrada' | 'saida'
  pessoal?: boolean
}

type CardRecurso = {
  icone: string
  titulo: string
  texto: string
}

type ItemOfx = {
  texto?: string
  antes?: string
  codigo?: string
  span?: string
}

type Segmento = {
  emoji: string
  titulo: string
  texto: string
}

type Depoimento = {
  citacao: string
  iniciais: string
  nome: string
  cargo: string
}

type Pergunta = {
  pergunta: string
  resposta: string
}

export type LandingCopy = {
  nav: {
    secoes: string
    preferencias: string
    comoFunciona: string
    recursos: string
    metas: string
    depoimentos: string
    planos: string
    painel: string
    entrar: string
    criarConta: string
    irParaPainel: string
    menu: string
    fechar: string
    abrirMenu: string
    fecharMenu: string
  }
  whatsapp: {
    saudacao: string
    pedir: string
  }
  hero: {
    rotulo: string
    titulo: string
    subtitulo: string
    comecarTeste: string
    verComoFunciona: string
    selos: string
    telefone: {
      aria: string
      data: string
      hoje: string
      sobrouHoje: string
      entrou: string
      saiu: string
      pessoal: string
      legenda: string
      totalEntrou: number
      totalSaiu: number
      sobrou: number
      itens: ItemIlustracao[]
    }
  }
  fatos: Array<{ destaque: string; texto: string }>
  problema: {
    rotulo: string
    titulo: string
    cards: Array<{ emoji: string; titulo: string; texto: string }>
  }
  recursos: {
    rotulo: string
    titulo: string
    intro: string
    ofx: { titulo: string; texto: string; itens: ItemOfx[] }
    cards: CardRecurso[]
  }
  comoFunciona: {
    rotulo: string
    titulo: string
    passos: Array<{ titulo: string; texto: string }>
  }
  contas: {
    rotulo: string
    titulo: string
    checks: Array<{ titulo: string; texto: string }>
    painelAria: string
    painelTitulo: string
    carteiras: Array<{ icone: string; nome: string; valor: number }>
    total: string
  }
  separacao: {
    painelAria: string
    mes: string
    lucroNegocio: string
    gastosPessoais: string
    explicacao: (valores: { mes: string; negocio: string }) => string
    rotulo: string
    titulo: string
    intro: string
    checks: Array<{ titulo: string; texto: string }>
  }
  publico: {
    rotulo: string
    titulo: string
    intro: string
    segmentos: Segmento[]
  }
  metas: {
    rotulo: string
    titulo: string
    intro: string
    checks: Array<{ titulo: string; texto: string }>
    painelAria: string
    painelTitulo: string
    de: string
    exemplos: Array<{
      icone: string
      nome: string
      atual: number
      alvo: number
      selo: string
      tom?: 'atencao'
    }>
  }
  depoimentos: {
    rotulo: string
    titulo: string
    itens: Depoimento[]
    nota: string
  }
  planos: {
    rotulo: string
    titulo: string
    intro: string
    mensal: {
      selo: string
      nome: string
      texto: string
      sufixoPreco: string
      cobranca: string
      itens: string[]
      cta: string
    }
    anual: {
      selo: string
      nome: string
      texto: string
      sufixoPreco: string
      cobranca: string
      itens: string[]
      cta: string
    }
    nota: string
  }
  perguntas: {
    rotulo: string
    titulo: string
    itens: Pergunta[]
    posTrial: (precos: { mensal: string; anual: string }) => string
  }
  final: {
    titulo: string
    texto: string
    criarConta: string
    irParaPainel: string
    falarWhatsapp: string
    selos: string
  }
  rodape: {
    tagline: string
    termos: string
    privacidade: string
    conta: string
    painel: string
    contato: string
  }
  barraFixa: {
    trial: string
    sub: string
    criarConta: string
  }
}

const PT: LandingCopy = {
  nav: {
    secoes: 'Seções',
    preferencias: 'Preferências',
    comoFunciona: 'Como funciona',
    recursos: 'Recursos',
    metas: 'Metas',
    depoimentos: 'Depoimentos',
    planos: 'Planos',
    painel: 'Início',
    entrar: 'Entrar',
    criarConta: 'Criar conta',
    irParaPainel: 'Ir para o painel',
    menu: 'Menu',
    fechar: 'Fechar',
    abrirMenu: 'Abrir menu',
    fecharMenu: 'Fechar menu',
  },
  whatsapp: {
    saudacao: 'Olá! Vim do site do Daily Profit e tenho uma dúvida.',
    pedir: 'Falar no WhatsApp',
  },
  hero: {
    rotulo: 'Para pessoas e empresas · B2B + B2C',
    titulo: 'Você sabe quanto lucrou hoje?',
    subtitulo:
      'Registre cada entrada e saída em 5 segundos e veja o que entrou, o que saiu e o que sobrou de verdade. Separe os gastos pessoais do negócio, sem planilhas. Feito para pessoas físicas, autônomos, MEIs, pequenos negócios, comércio e serviços, B2C e B2B.',
    comecarTeste: 'Começar teste de 7 dias',
    verComoFunciona: 'Ver como funciona',
    selos: '7 dias de teste · Sem cartão para começar · Pronto em 30 segundos · B2B + B2C',
    telefone: {
      aria: 'Ilustração da tela do Daily Profit',
      data: 'Segunda-feira, 30 de novembro',
      hoje: 'Hoje',
      sobrouHoje: 'Sobrou hoje',
      entrou: 'Entrou',
      saiu: 'Saiu',
      pessoal: 'pessoal',
      legenda: 'ilustração da tela',
      totalEntrou: 640,
      totalSaiu: 212.5,
      sobrou: 427.5,
      itens: [
        { icone: '✂️', titulo: 'Corte + barba', banco: 'Nubank', valor: 70, tipo: 'entrada' },
        { icone: '💈', titulo: '3 cortes', banco: 'Itaú', valor: 150, tipo: 'entrada' },
        { icone: '🧴', titulo: 'Materiais', banco: 'Bradesco', valor: 180, tipo: 'saida' },
        { icone: '🍔', titulo: 'Almoço', banco: 'Nubank', valor: 32.5, tipo: 'saida', pessoal: true },
        { icone: '📱', titulo: 'Pacote mensal', banco: 'Itaú', valor: 420, tipo: 'entrada' },
      ],
    },
  },
  fatos: [
    { destaque: '5 segundos', texto: 'para registrar uma venda, um recebimento ou um gasto' },
    { destaque: '7 dias', texto: 'com acesso completo enquanto você testa' },
    { destaque: '1 tela', texto: 'com o lucro de hoje' },
    { destaque: 'Ilimitadas', texto: 'carteiras e contas incluídas' },
  ],
  problema: {
    rotulo: 'O problema',
    titulo: 'Você trabalha o dia todo e ainda não sabe se o mês deu lucro.',
    cards: [
      {
        emoji: '😵‍💫',
        titulo: 'O saldo do banco pode enganar',
        texto:
          'Ele mostra o que está na conta, não se o dia foi bom ou difícil. Dinheiro de cliente, custo de fornecedor e o seu ficam tudo misturado.',
      },
      {
        emoji: '📋',
        titulo: 'Planilhas duram uma semana',
        texto:
          'Abrir, preencher e corrigir fórmula toma tempo. Em dia corrido ela fica para trás e raramente volta.',
      },
      {
        emoji: '🤔',
        titulo: 'Gasto pessoal pode comer o lucro',
        texto:
          'Mercado, almoço e contas de casa saem do mesmo lugar que os custos do trabalho. No fim, fica difícil ver o que o negócio realmente fez.',
      },
    ],
  },
  recursos: {
    rotulo: 'Recursos',
    titulo: 'Mais do que anotar entradas e saídas.',
    intro:
      'Tudo fica disponível nos primeiros 7 dias; depois disso, uma assinatura ativa mantém o acesso.',
    ofx: {
      titulo: 'Importação de extrato OFX',
      texto:
        'Envie arquivos .ofx do banco, confira a prévia, edite descrições, escolha a carteira, pessoal ou negócio, categoria padrão + categoria por linha, ignore duplicados e pule para o início/fim.',
      itens: [
        { texto: 'Até 1000 transações por importação' },
        { antes: 'Deduplicação por', codigo: 'external_id' },
        { antes: 'Categoria editável +', span: 'Sem categoria' },
      ],
    },
    cards: [
      {
        icone: '🔁',
        titulo: 'Recorrências inteligentes',
        texto: 'Mensal, parcelado (Nx) e única; valor, data, carteira, categoria, tipo; adiciona ao histórico.',
      },
      {
        icone: '📈',
        titulo: 'Previsão de caixa',
        texto: 'Próximo mês com histórico, ritmo atual, média, mensais, parcelas e lançamentos únicos.',
      },
      {
        icone: '📊',
        titulo: 'Relatórios por período',
        texto: 'Este mês, mês passado, últimos meses, ano, personalizado; categoria; pessoal/negócio; saldos atuais.',
      },
      {
        icone: '📥',
        titulo: 'Exportação CSV',
        texto: 'Resumo, transações, categoria, período, UTF-8, separador seguro, pronto para Excel/CSV.',
      },
      {
        icone: '🏦',
        titulo: 'Carteiras + saldo inicial',
        texto: 'Banco, digital, dinheiro, outro; contas ilimitadas; saldo inicial; saldo atual; cor; categorias.',
      },
      {
        icone: '🕓',
        titulo: 'Histórico + edição',
        texto: 'Navegue por qualquer dia, edite, exclua, veja a evolução, atualizações em tempo real.',
      },
      {
        icone: '🎨',
        titulo: 'Claro/escuro + idioma',
        texto: 'Modo claro/escuro; preferência de idioma salva; formatação de dinheiro + data; configurações do app.',
      },
    ],
  },
  comoFunciona: {
    rotulo: 'Como funciona',
    titulo: 'Você registrou. Você vê o lucro. Sem formulário, sem fórmula.',
    passos: [
      {
        titulo: 'Toque em + e digite o valor',
        texto: 'Entrada ou saída, quanto e em qual conta. Cinco segundos, entre um cliente e outro.',
      },
      {
        titulo: 'Veja o dia na hora',
        texto: 'Os números se atualizam sozinhos: o que entrou, o que saiu e o que sobrou hoje.',
      },
      {
        titulo: 'Marque o que é pessoal',
        texto: 'Almoço e mercado ficam separados, e você vê o lucro real do negócio.',
      },
    ],
  },
  contas: {
    rotulo: 'Suas contas',
    titulo: 'Nubank, Itaú, Bradesco e onde mais estiver, somado em um só lugar.',
    checks: [
      {
        titulo: 'Cada conta vira uma carteira',
        texto: 'Nubank, Itaú, Bradesco, dinheiro em espécie. Quantas precisar.',
      },
      {
        titulo: 'Cada lançamento vem de algum lugar',
        texto: 'Você sabe de onde o dinheiro saiu e para onde entrou.',
      },
      {
        titulo: 'Cada saldo, em tempo real',
        texto: 'Sem abrir três apps para ver o total.',
      },
    ],
    painelAria: 'Ilustração das contas',
    painelTitulo: 'Suas contas',
    carteiras: [
      { icone: '🏦', nome: 'Nubank', valor: 2350 },
      { icone: '🏛️', nome: 'Itaú', valor: 890 },
      { icone: '💳', nome: 'Bradesco', valor: 615 },
    ],
    total: 'Total',
  },
  separacao: {
    painelAria: 'Ilustração do resumo mensal',
    mes: 'Novembro',
    lucroNegocio: 'Lucro do negócio',
    gastosPessoais: 'Gastos pessoais',
    explicacao: ({ mes, negocio }) =>
      `Sem separar, o mês parecia ${mes}. O negócio fez ${negocio}; o resto era sua vida.`,
    rotulo: 'Pessoal vs. negócio',
    titulo: 'Pare de misturar seu dinheiro com o dinheiro do negócio.',
    intro:
      'Um toque marca um gasto como pessoal. O Daily Profit mantém isso fora das contas do negócio e mostra os dois lados separados: o que o trabalho rendeu e o que foi para casa.',
    checks: [
      { titulo: 'Categorias do seu jeito', texto: 'Crie categorias de entrada e saída para a sua área.' },
      { titulo: 'Histórico de qualquer dia', texto: 'Volte, edite, exclua e veja a evolução.' },
    ],
  },
  publico: {
    rotulo: 'Para quem é',
    titulo: 'Pessoas e empresas.',
    intro:
      'Feito para quem recebe dinheiro durante a semana, organiza contas pessoais ou profissionais e não tem tempo para planilhas. Bom para pessoas físicas, autônomos, MEIs, pequenos negócios, lojas, comércio, serviços e equipes locais.',
    segmentos: [
      { emoji: '🧑', titulo: 'Pessoa física', texto: 'Contas pessoais, renda extra, despesas, pagamentos, lucro real.' },
      { emoji: '💇‍♀️', titulo: 'Beleza e bem-estar', texto: 'Salão, barbearia, unhas, sobrancelhas.' },
      { emoji: '🍱', titulo: 'Alimentação', texto: 'Marmitas, doces, salgados, food truck, delivery.' },
      { emoji: '🔧', titulo: 'Serviços', texto: 'Eletricista, encanador, diarista, técnico.' },
      { emoji: '🚗', titulo: 'Motoristas e entregas', texto: 'Apps, frete, mototáxi.' },
      { emoji: '🛍️', titulo: 'Comércio e lojinhas', texto: 'Roupas, cosméticos, loja de bairro, vendas no social.' },
      { emoji: '🏢', titulo: 'Pequeno negócio', texto: 'B2B, B2C, comércio, serviços, operação local, prestadores.' },
      { emoji: '🧑‍💻', titulo: 'Freelancer', texto: 'Consultoria, aulas, trabalhos avulsos.' },
      { emoji: '📊', titulo: 'Profissional', texto: 'Simplifique registros, acompanhe o lucro, prepare relatórios mais limpos.' },
    ],
  },
  metas: {
    rotulo: 'Metas',
    titulo: 'Defina o objetivo. O app mostra se você está no caminho.',
    intro:
      'Crie metas de economia, receita, lucro ou limite de gastos. O progresso vem das suas transações ou dos aportes que você registrar, e o app compara com o ritmo esperado até hoje: atrasada, no ritmo ou adiantada.',
    checks: [
      { titulo: 'Quatro tipos de meta', texto: 'Economia, receita, lucro e limite de gastos.' },
      { titulo: 'Negócio e pessoal separados', texto: 'Cada meta usa só o que é da sua natureza.' },
      { titulo: 'Mensal ou única', texto: 'Reinicia todo mês ou acompanha um objetivo com prazo.' },
    ],
    painelAria: 'Ilustração de metas financeiras',
    painelTitulo: 'Suas metas',
    de: 'de',
    exemplos: [
      { icone: '💰', nome: 'Reserva de emergência', atual: 3200, alvo: 5000, selo: 'No ritmo' },
      { icone: '📈', nome: 'Faturamento do mês', atual: 8000, alvo: 10000, selo: 'Adiantada' },
      { icone: '🚦', nome: 'Limite de delivery', atual: 620, alvo: 800, selo: 'Atenção', tom: 'atencao' },
    ],
  },
  depoimentos: {
    rotulo: 'Depoimentos',
    titulo: 'O que muda quando você sabe o que sobrou.',
    itens: [
      {
        citacao:
          'Parei de adivinhar quais pagamentos cobrem meus custos. Pessoal vs. negócio e os totais do dia fazem minha revisão de sexta levar cinco minutos.',
        iniciais: 'CR',
        nome: 'Camila Rocha',
        cargo: 'Designer freelancer · Rocha Studio · São Paulo, SP · B2B + B2C',
      },
      {
        citacao:
          'No fechamento eu vejo o que entrou, o que saiu e o que era meu. A importação OFX me poupou de refazer os lançamentos do dia.',
        iniciais: 'MA',
        nome: 'Marcos Almeida',
        cargo: 'Dono · Almeida Comércio · Belo Horizonte, MG · B2C',
      },
      {
        citacao:
          'Meus relatórios por período ficam prontos para o contador, com categorias e exportação CSV. As recorrências mantêm o fluxo de caixa previsto visível.',
        iniciais: 'JP',
        nome: 'Juliana Prado',
        cargo: 'Consultora · Prado Consultoria · Curitiba, PR · B2B',
      },
    ],
    nota: '',
  },
  planos: {
    rotulo: 'Planos',
    titulo: 'Preço simples para pessoas e empresas.',
    intro:
      'Teste tudo por 7 dias. Depois, escolha a cobrança mensal ou anual para manter o acesso se o Daily Profit fizer sentido para o seu trabalho. Você vê se serve antes de decidir. B2B + B2C, pessoa física + empresa.',
    mensal: {
      selo: 'Mensal',
      nome: 'Mensal',
      texto: 'Pague mês a mês, com acesso completo às ferramentas de que precisa.',
      sufixoPreco: 'por mês',
      cobranca: 'Cobrança mensal',
      itens: [
        'Importação de extrato OFX',
        'Recorrências mensais + parceladas + únicas',
        'Previsão de caixa + relatórios por período + CSV',
        'Carteiras ilimitadas + categorias + saldo inicial',
        'Metas financeiras com progresso',
        'Pessoal vs. negócio · B2C + B2B · Pessoa física + empresa',
        'Claro/escuro + configurações de idioma',
        'Fale com a gente se tiver dúvidas',
      ],
      cta: 'Criar conta + começar teste de 7 dias',
    },
    anual: {
      selo: 'Anual',
      nome: 'Anual',
      texto: 'Uma opção anual tranquila para uso constante, com os mesmos recursos.',
      sufixoPreco: 'por ano',
      cobranca: 'Cobrança anual',
      itens: [
        'Tudo do plano Mensal',
        'Um pagamento por ano',
        'OFX + recorrências + previsão + relatórios',
        'CSV + carteiras e categorias ilimitadas',
        'Pessoal + negócio · B2C + B2B',
        'Teste de 7 dias antes de escolher',
        'Fale com a gente se tiver dúvidas',
      ],
      cta: 'Criar conta + começar teste de 7 dias',
    },
    nota: 'Preços em reais (BRL). Você pode cancelar ou falar com o suporte se quiser ajuda para decidir. As condições reais de cobrança são confirmadas antes do pagamento.',
  },
  perguntas: {
    rotulo: 'Perguntas',
    titulo: 'Antes de começar',
    itens: [
      {
        pergunta: 'Preciso de cartão de crédito para criar conta?',
        resposta:
          'Não precisa de cartão para começar. Depois do teste, os dados de pagamento só são necessários se você escolher assinar. Você pode falar com a gente se quiser ajuda para ver se serve.',
      },
      {
        pergunta: 'É para MEI e autônomo?',
        resposta:
          'Sim. É para quem recebe dinheiro durante a semana, mistura gasto pessoal e do negócio e não tem tempo de manter planilha.',
      },
      {
        pergunta: 'É para pessoa física, B2C ou B2B?',
        resposta:
          'Sim. Pessoas físicas podem acompanhar contas pessoais e renda extra; freelancers, pequenos negócios, prestadores de serviço e equipes podem acompanhar o trabalho. Pessoal vs. negócio mantém cada lado separado.',
      },
      {
        pergunta: 'Posso usar mais de um banco?',
        resposta:
          'Sim. Cada banco, conta de pagamento ou carteira de dinheiro pode ser adicionado, e você cria quantas precisar.',
      },
      {
        pergunta: 'O que acontece depois dos 7 dias?',
        resposta: '',
      },
      {
        pergunta: 'Consigo meus dados depois?',
        resposta:
          'Os relatórios por período podem ser exportados em CSV, que abre no Excel ou Google Sheets e pode ser enviado ao seu contador.',
      },
      {
        pergunta: 'As metas servem para pessoa física?',
        resposta:
          'Sim. Você pode criar metas de economia, receita, lucro ou limite de gastos para o negócio ou para a vida pessoal, e o progresso é calculado automaticamente a partir das suas transações.',
      },
    ],
    posTrial: ({ mensal, anual }) =>
      `O teste termina. Você pode escolher a cobrança mensal de ${mensal} por mês ou a anual de ${anual} por ano para manter o acesso. Fale com a gente se tiver dúvidas.`,
  },
  final: {
    titulo: 'Pare de adivinhar. Comece a saber.',
    texto: 'Crie sua conta, registre a próxima venda ou recebimento e veja o que sobrou no fim do dia.',
    criarConta: 'Criar conta',
    irParaPainel: 'Ir para o painel',
    falarWhatsapp: 'Falar no WhatsApp',
    selos: '7 dias de teste · Sem cartão para começar · B2B + B2C · Pessoas e empresas',
  },
  rodape: {
    tagline: 'Daily Profit © 2026 · Feito para pessoas físicas, autônomos, MEIs e pequenos negócios.',
    termos: 'Termos de uso',
    privacidade: 'Privacidade',
    conta: 'Já tenho conta',
    painel: 'Painel',
    contato: 'Contato',
  },
  barraFixa: {
    trial: 'Teste de 7 dias',
    sub: 'Tudo incluído · Sem cartão para começar',
    criarConta: 'Criar conta',
  },
}

const EN: LandingCopy = {
  nav: {
    secoes: 'Sections',
    preferencias: 'Preferences',
    comoFunciona: 'How it works',
    recursos: 'Features',
    metas: 'Goals',
    depoimentos: 'Client stories',
    planos: 'Plans',
    painel: 'Dashboard',
    entrar: 'Sign in',
    criarConta: 'Create account',
    irParaPainel: 'Go to dashboard',
    menu: 'Menu',
    fechar: 'Close',
    abrirMenu: 'Open menu',
    fecharMenu: 'Close menu',
  },
  whatsapp: {
    saudacao: 'Hello! I came from the Daily Profit website and have a question.',
    pedir: 'Ask a question',
  },
  hero: {
    rotulo: 'For individuals and businesses · B2B + B2C',
    titulo: 'Do you know how much you made today?',
    subtitulo:
      'Record every income and expense in 5 seconds and see what came in, what went out, and what is truly left. Keep personal spending separate from business, without spreadsheets. Built for individuals, freelancers, sole proprietors, small businesses, retail, and services, B2C and B2B.',
    comecarTeste: 'Start your 7-day trial',
    verComoFunciona: 'See how it works',
    selos: '7-day trial · No credit card to start · Ready in 30 seconds · B2B + B2C',
    telefone: {
      aria: 'Daily Profit screen illustration',
      data: 'Monday, November 30',
      hoje: 'Today',
      sobrouHoje: 'Left today',
      entrou: 'In',
      saiu: 'Out',
      pessoal: 'personal',
      legenda: 'screen illustration',
      totalEntrou: 640,
      totalSaiu: 212.5,
      sobrou: 427.5,
      itens: [
        { icone: '✂️', titulo: 'Haircut + shave', banco: 'Chase', valor: 70, tipo: 'entrada' },
        { icone: '💈', titulo: '3 haircuts', banco: 'Bank of America', valor: 150, tipo: 'entrada' },
        { icone: '🧴', titulo: 'Supplies', banco: 'Wells Fargo', valor: 180, tipo: 'saida' },
        { icone: '🍔', titulo: 'Lunch', banco: 'Chase', valor: 32.5, tipo: 'saida', pessoal: true },
        { icone: '📱', titulo: 'Monthly package', banco: 'Bank of America', valor: 420, tipo: 'entrada' },
      ],
    },
  },
  fatos: [
    { destaque: '5 seconds', texto: 'to record a sale, payment, or expense' },
    { destaque: '7 days', texto: 'full access while you try it' },
    { destaque: '1 screen', texto: 'with today\'s profit' },
    { destaque: 'Unlimited', texto: 'wallets and accounts included' },
  ],
  problema: {
    rotulo: 'The problem',
    titulo: 'You work all day and still cannot tell whether the month made money.',
    cards: [
      {
        emoji: '😵‍💫',
        titulo: 'Your bank balance can mislead you',
        texto:
          'It shows what is in the account, not whether today was good or hard. Customer money, supplier costs, and yours are mixed together.',
      },
      {
        emoji: '📋',
        titulo: 'Spreadsheets fade in a week',
        texto:
          'Opening, filling, and fixing formulas takes time. On a busy day it falls behind and rarely comes back.',
      },
      {
        emoji: '🤔',
        titulo: 'Personal spending can eat profit',
        texto:
          'Groceries, lunch, and household bills leave from the same place as work costs. At the end, it is hard to see what the business really made.',
      },
    ],
  },
  recursos: {
    rotulo: 'Features',
    titulo: 'More than tracking income and expenses.',
    intro:
      'Everything is available during the first 7 days; after that, an active subscription keeps access.',
    ofx: {
      titulo: 'OFX statement import',
      texto:
        'Upload .ofx bank files, preview, edit descriptions, choose wallet, personal or business, default category + per-line category, skip duplicates, and jump to start/end.',
      itens: [
        { texto: 'Up to 1000 transactions per import' },
        { antes: 'Dedupe by', codigo: 'external_id' },
        { antes: 'Editable category +', span: 'No category' },
      ],
    },
    cards: [
      {
        icone: '🔁',
        titulo: 'Smart recurring',
        texto: 'Monthly, installments (Nx), and one-time; value, date, wallet, category, type; add to history.',
      },
      {
        icone: '📈',
        titulo: 'Cash forecast',
        texto: 'Next month with history, current pace, average, monthly, installments, and one-time entries.',
      },
      {
        icone: '📊',
        titulo: 'Period reports',
        texto: 'This month, last month, recent months, year, custom; category; personal/business; current balances.',
      },
      {
        icone: '📥',
        titulo: 'CSV export',
        texto: 'Summary, transactions, category, period, UTF-8, safe delimiter, ready for Excel/CSV.',
      },
      {
        icone: '🏦',
        titulo: 'Wallets + initial balance',
        texto: 'Bank, digital, cash, other; unlimited accounts; initial balance; current balance; color; categories.',
      },
      {
        icone: '🕓',
        titulo: 'History + editing',
        texto: 'Browse any day, edit, delete, see evolution, updates in real time.',
      },
      {
        icone: '🎨',
        titulo: 'Light/dark + language',
        texto: 'Light/dark mode; language preference saved; money + date formatting; app settings.',
      },
    ],
  },
  comoFunciona: {
    rotulo: 'How it works',
    titulo: 'You recorded it. You see the profit. No form, no formula.',
    passos: [
      {
        titulo: 'Tap + and type the value',
        texto: 'Income or expense, how much, and which account. Five seconds, between one client and the next.',
      },
      {
        titulo: 'See the day right away',
        texto: 'The numbers update on their own: what came in, what went out, and what is left today.',
      },
      {
        titulo: 'Mark what is personal',
        texto: 'Lunch and groceries stay separate, and you see the real profit from the business.',
      },
    ],
  },
  contas: {
    rotulo: 'Your accounts',
    titulo: 'Chase, Bank of America, Wells Fargo, and everywhere else, totaled in one place.',
    checks: [
      {
        titulo: 'Each account becomes a wallet',
        texto: 'Chase, Bank of America, Wells Fargo, cash on hand. As many as you need.',
      },
      {
        titulo: 'Every entry comes from somewhere',
        texto: 'You know where money went out and where it came in.',
      },
      {
        titulo: 'Each balance, in real time',
        texto: 'No need to open three apps to see your total.',
      },
    ],
    painelAria: 'Accounts illustration',
    painelTitulo: 'Your accounts',
    carteiras: [
      { icone: '🏦', nome: 'Chase', valor: 2350 },
      { icone: '🏛️', nome: 'Bank of America', valor: 890 },
      { icone: '💳', nome: 'Wells Fargo', valor: 615 },
    ],
    total: 'Total',
  },
  separacao: {
    painelAria: 'Monthly summary illustration',
    mes: 'November',
    lucroNegocio: 'Business profit',
    gastosPessoais: 'Personal spending',
    explicacao: ({ mes, negocio }) =>
      `Without separating them, the month looked like ${mes}. The business made ${negocio}; the rest was your life.`,
    rotulo: 'Personal vs. business',
    titulo: 'Stop mixing your money with business money.',
    intro:
      'One tap marks an expense as personal. Daily Profit keeps it out of business accounts and shows both sides separately: what the work earned and what went home.',
    checks: [
      { titulo: 'Categories your way', texto: 'Build income and expense categories for your field.' },
      { titulo: 'Any day\'s history', texto: 'Go back, edit, delete, and see evolution.' },
    ],
  },
  publico: {
    rotulo: 'Who it\'s for',
    titulo: 'Individuals and businesses.',
    intro:
      'Built for people who receive money during the week, organize personal or professional accounts, and do not have time for spreadsheets. Good for individuals, freelancers, sole proprietors, small businesses, shops, retail, services, and local teams.',
    segmentos: [
      { emoji: '🧑', titulo: 'Individual', texto: 'Personal accounts, side income, expenses, payments, real profit.' },
      { emoji: '💇‍♀️', titulo: 'Beauty and wellness', texto: 'Salon, barbershop, nails, eyebrows.' },
      { emoji: '🍱', titulo: 'Food', texto: 'Meal prep, sweets, snacks, food trucks, delivery.' },
      { emoji: '🔧', titulo: 'Services', texto: 'Electrician, plumber, housekeeper, technician.' },
      { emoji: '🚗', titulo: 'Drivers and delivery', texto: 'Apps, freight, motorcycle taxi.' },
      { emoji: '🛍️', titulo: 'Retail and small shops', texto: 'Clothing, cosmetics, neighborhood shop, social sales.' },
      { emoji: '🏢', titulo: 'Small business', texto: 'B2B, B2C, commerce, services, local operations, contractors.' },
      { emoji: '🧑‍💻', titulo: 'Freelancer', texto: 'Consulting, tutoring, freelance work.' },
      { emoji: '📊', titulo: 'Professional', texto: 'Simplify records, track profit, prepare cleaner reports.' },
    ],
  },
  metas: {
    rotulo: 'Goals',
    titulo: 'Set the goal. The app shows whether you are on track.',
    intro:
      'Create savings, revenue, profit, or spending-limit goals. Progress comes from your transactions or from contributions you record, and the app compares it with the expected pace so far: behind, on pace, or ahead.',
    checks: [
      { titulo: 'Four goal types', texto: 'Savings, revenue, profit, and spending limit.' },
      { titulo: 'Business and personal kept apart', texto: 'Each goal uses only entries of its own type.' },
      { titulo: 'Monthly or one-time', texto: 'Resets every month or follows a goal with a deadline.' },
    ],
    painelAria: 'Financial goals illustration',
    painelTitulo: 'Your goals',
    de: 'of',
    exemplos: [
      { icone: '💰', nome: 'Emergency fund', atual: 3200, alvo: 5000, selo: 'On pace' },
      { icone: '📈', nome: 'Monthly revenue', atual: 8000, alvo: 10000, selo: 'Ahead' },
      { icone: '🚦', nome: 'Delivery limit', atual: 620, alvo: 800, selo: 'Watch out', tom: 'atencao' },
    ],
  },
  depoimentos: {
    rotulo: 'Client stories',
    titulo: 'What changes when you know what is left.',
    itens: [
      {
        citacao:
          'I stopped guessing which payments cover my costs. Personal vs. business and daily totals make my Friday review take five minutes.',
        iniciais: 'EC',
        nome: 'Emily Carter',
        cargo: 'Freelance designer · Carter Studio · Austin, TX · B2B + B2C',
      },
      {
        citacao:
          'At closing I can see what came in, what went out, and what was mine. OFX imports saved me rebuilding the day\'s entries.',
        iniciais: 'DN',
        nome: 'David Nguyen',
        cargo: 'Owner · Maple Retail · Brooklyn, NY · B2C',
      },
      {
        citacao:
          'My period reports are ready for my accountant, with categories and CSV export. Recurring entries keep expected cash flow visible.',
        iniciais: 'SM',
        nome: 'Sofia Martinez',
        cargo: 'Consultant · Martinez Advisory · Denver, CO · B2B',
      },
    ],
    nota: 'These testimonials are fictional until real quotes are collected with permission.',
  },
  planos: {
    rotulo: 'Plans',
    titulo: 'Simple pricing for individuals and businesses.',
    intro:
      'Try everything for 7 days. After that, choose monthly or annual billing to keep access if Daily Profit fits your work. You can see if it fits before deciding. B2B + B2C, individual + business.',
    mensal: {
      selo: 'Monthly',
      nome: 'Monthly',
      texto: 'Pay month to month, with full access to the tools you need.',
      sufixoPreco: 'per month',
      cobranca: 'Billed monthly',
      itens: [
        'OFX statement import',
        'Recurring monthly + installments + one-time',
        'Cash forecast + period reports + CSV',
        'Unlimited wallets + categories + initial balance',
        'Financial goals with progress',
        'Personal vs. business · B2C + B2B · Individual + business',
        'Light/dark + language settings',
        'Contact us with questions',
      ],
      cta: 'Create account + start 7-day trial',
    },
    anual: {
      selo: 'Annual',
      nome: 'Annual',
      texto: 'A calm yearly option for steady use, with the same features.',
      sufixoPreco: 'per year',
      cobranca: 'Billed annually',
      itens: [
        'Everything in Monthly',
        'One payment per year',
        'OFX + recurring + forecast + reports',
        'CSV + unlimited wallets + categories',
        'Personal + business · B2C + B2B',
        '7-day trial before choosing',
        'Contact us with questions',
      ],
      cta: 'Create account + start 7-day trial',
    },
    nota: 'Prices in US dollars. You can cancel or contact support if you want help deciding. Actual checkout terms are confirmed before payment.',
  },
  perguntas: {
    rotulo: 'Questions',
    titulo: 'Before you start',
    itens: [
      {
        pergunta: 'Do I need a credit card to create an account?',
        resposta:
          'No credit card is needed to start. After the trial, payment details are needed only if you choose to subscribe. You can contact us if you want help seeing if it fits.',
      },
      {
        pergunta: 'Is it for sole proprietors?',
        resposta:
          'Yes. It is meant for people who receive money during the week, mix personal and business spending, and do not have time to keep a spreadsheet.',
      },
      {
        pergunta: 'Is it for individuals, B2C, or B2B?',
        resposta:
          'Yes. Individuals can track personal and side income; freelancers, small businesses, service providers, and teams can track work. Personal vs. business keeps what belongs on each side separate.',
      },
      {
        pergunta: 'Can I use more than one bank?',
        resposta:
          'Yes. Each bank, payment account, or cash wallet can be added, and you can create as many as needed.',
      },
      {
        pergunta: 'What happens after the 7 days?',
        resposta: '',
      },
      {
        pergunta: 'Can I get my data afterward?',
        resposta:
          'Period reports can be exported as CSV, which opens in Excel or Google Sheets and can be sent to your accountant.',
      },
      {
        pergunta: 'Are goals for individuals too?',
        resposta:
          'Yes. You can create savings, revenue, profit, or spending-limit goals for your business or your personal life, and progress is calculated automatically from your transactions.',
      },
    ],
    posTrial: ({ mensal, anual }) =>
      `Your trial ends. You can choose monthly billing at ${mensal} per month or annual billing at ${anual} per year to keep access. Contact us if you have questions.`,
  },
  final: {
    titulo: 'Stop guessing. Start knowing.',
    texto: 'Create your account, record your next sale or income, and see what is left at day\'s end.',
    criarConta: 'Create account',
    irParaPainel: 'Go to dashboard',
    falarWhatsapp: 'Ask a question on WhatsApp',
    selos: '7-day trial · No credit card to start · B2B + B2C · Individuals and businesses',
  },
  rodape: {
    tagline: 'Daily Profit © 2026 · Built for individuals, freelancers, sole proprietors, small businesses.',
    termos: 'Terms of use',
    privacidade: 'Privacy',
    conta: 'I already have an account',
    painel: 'Dashboard',
    contato: 'Contact',
  },
  barraFixa: {
    trial: '7-day trial',
    sub: 'Everything included · No credit card to start',
    criarConta: 'Create account',
  },
}

export function getLandingCopy(localidade: Localidade): LandingCopy {
  return localidade === 'EUA' ? EN : PT
}
