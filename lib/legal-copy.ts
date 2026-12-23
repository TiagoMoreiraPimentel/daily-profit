/**
 * Textos legais do Daily Profit em PT e EN.
 * CNPJ/razão social ainda não informados; incluir quando houver.
 * Rascunho preparado pela SOX em 19/12/2026 para revisão; não é parecer jurídico.
 */

export type LegalLocale = 'pt-BR' | 'en'

export type LegalSection = { titulo: string; paragrafos: string[] }

export type LegalDoc = {
  titulo: string
  descricao: string
  atualizado: string
  secoes: LegalSection[]
}

const EMAIL = 'contato.dailyprofit@gmail.com'
const EMPRESA = 'Daily Profit'

export const TERMOS: Record<LegalLocale, LegalDoc> = {
  'pt-BR': {
    titulo: 'Termos de Uso',
    descricao: 'Termos de uso do Daily Profit.',
    atualizado: 'Última atualização: 22/12/2026',
    secoes: [
      {
        titulo: '1. Quem somos',
        paragrafos: [
          `O Daily Profit (dailyprofit.com.br) é um software de controle financeiro operado por ${EMPRESA} ("nós"). Ao criar uma conta ou usar o serviço, você concorda com estes Termos.`,
        ],
      },
      {
        titulo: '2. O serviço',
        paragrafos: [
          'O Daily Profit permite registrar entradas e saídas, separar o que é do negócio e o que é pessoal, importar extratos, acompanhar metas, previsões e relatórios.',
          'Os números exibidos, inclusive estimativas de imposto e reservas, são calculados a partir do que você registra. São estimativas para organização e não constituem orientação contábil, fiscal, jurídica ou de investimento. Para obrigações fiscais, consulte um contador.',
        ],
      },
      {
        titulo: '3. Conta',
        paragrafos: [
          'Você precisa informar um e-mail válido e manter sua senha em sigilo. Você é responsável pelas informações que registra e pelo que acontece na sua conta.',
          'Não é permitido usar o serviço para atividades ilegais, tentar acessar dados de outros usuários ou interferir no funcionamento da plataforma. Podemos suspender contas que violem estes Termos.',
        ],
      },
      {
        titulo: '4. Teste grátis e assinatura',
        paragrafos: [
          'Toda conta nova tem 7 dias de teste grátis com todas as funções liberadas, sem cartão. Depois do teste, o acesso continua somente com uma assinatura ativa.',
          'A assinatura é mensal ou anual, com os preços mostrados na página de planos no momento da contratação. Hoje a contratação e a renovação são feitas no app (assinatura no cartão) ou com o nosso suporte; quando houver cobrança automática, o processador de pagamentos aparecerá na sua fatura e estes Termos serão atualizados.',
          'Se houver mudança de preço, avisaremos por e-mail com antecedência, e o novo valor só vale a partir da renovação seguinte.',
        ],
      },
      {
        titulo: '5. Cancelamento e reembolso',
        paragrafos: [
          'Você pode cancelar a qualquer momento pelo app (assinatura) ou pelo suporte. O cancelamento impede as próximas cobranças, e o acesso continua até o fim do período já pago.',
          'Reembolsos seguem a nossa Política de Reembolso (dailyprofit.com.br/reembolso): a primeira cobrança pode ser reembolsada integralmente em até 14 dias, sem precisar justificar.',
        ],
      },
      {
        titulo: '6. Seus dados',
        paragrafos: [
          'Os dados que você registra são seus. Você pode exportá-los ou pedir a exclusão da conta a qualquer momento. O tratamento de dados pessoais está descrito na Política de Privacidade (dailyprofit.com.br/privacidade).',
        ],
      },
      {
        titulo: '7. Disponibilidade e responsabilidade',
        paragrafos: [
          'Trabalhamos para manter o serviço disponível e seguro, mas ele é fornecido "no estado em que se encontra" e pode passar por manutenções ou falhas. Recomendamos manter cópia dos seus dados importantes.',
          'Na máxima extensão permitida pela lei, não respondemos por decisões financeiras tomadas com base nos dados exibidos nem por danos indiretos. Nossa responsabilidade total fica limitada ao valor pago por você nos 12 meses anteriores ao fato. Nada nestes Termos afasta direitos garantidos pelo Código de Defesa do Consumidor.',
        ],
      },
      {
        titulo: '8. Mudanças nestes Termos',
        paragrafos: [
          'Podemos atualizar estes Termos. Mudanças relevantes serão avisadas por e-mail ou dentro do app antes de entrarem em vigor.',
        ],
      },
      {
        titulo: '9. Lei aplicável e contato',
        paragrafos: [
          'Estes Termos seguem as leis da República Federativa do Brasil, sem prejuízo dos direitos do consumidor no país onde ele mora.',
          `Dúvidas: ${EMAIL}.`,
        ],
      },
    ],
  },
  en: {
    titulo: 'Terms of Service',
    descricao: 'Daily Profit terms of service.',
    atualizado: 'Last updated: December 22, 2026',
    secoes: [
      {
        titulo: '1. Who we are',
        paragrafos: [
          `Daily Profit (dailyprofit.com.br) is personal and small-business finance software operated by ${EMPRESA} ("we", "us"). By creating an account or using the service, you agree to these Terms.`,
        ],
      },
      {
        titulo: '2. The service',
        paragrafos: [
          'Daily Profit lets you record income and expenses, separate business from personal money, import bank statements, and track goals, forecasts and reports.',
          'Figures shown in the app, including tax estimates and tax set-asides, are calculated from what you enter. They are estimates to help you stay organized and are not accounting, tax, legal or investment advice. For tax obligations, consult a qualified tax professional.',
        ],
      },
      {
        titulo: '3. Your account',
        paragrafos: [
          'You must provide a valid email address and keep your password confidential. You are responsible for the information you enter and for activity on your account.',
          'You may not use the service for unlawful purposes, attempt to access other users\' data, or interfere with the platform. We may suspend accounts that violate these Terms.',
        ],
      },
      {
        titulo: '4. Free trial and subscription',
        paragrafos: [
          'Every new account gets a 7-day free trial with all features unlocked. No credit card is required for the trial. After the trial, continued access requires an active subscription.',
          'Subscriptions are monthly or annual at the price shown on the pricing page at the time of purchase. Today, subscriptions and renewals are handled in the app (card subscription) or with our support team; once automatic billing is available, the payment processor will appear on your statement and these Terms will be updated.',
          'If the price changes, we will notify you by email in advance, and the new price will apply only from your next renewal.',
        ],
      },
      {
        titulo: '5. Cancellation and refunds',
        paragrafos: [
          'You can cancel at any time in the app (subscription) or through our support. Canceling stops future charges, and you keep access until the end of the period you already paid for.',
          'Refunds follow our Refund Policy (dailyprofit.com.br/reembolso): your first payment is fully refundable within 14 days, no questions asked.',
        ],
      },
      {
        titulo: '6. Your data',
        paragrafos: [
          'The data you enter belongs to you. You can export it or ask us to delete your account at any time. How we handle personal data is described in our Privacy Policy (dailyprofit.com.br/privacidade).',
        ],
      },
      {
        titulo: '7. Availability and liability',
        paragrafos: [
          'We work to keep the service available and secure, but it is provided "as is" and may be subject to maintenance or interruptions. We recommend keeping a copy of your important records.',
          'To the maximum extent permitted by law, we are not liable for financial decisions made based on the data shown or for indirect or consequential damages. Our total liability is limited to the amount you paid us in the 12 months before the event giving rise to the claim. Nothing in these Terms limits rights you have under the consumer protection laws of your place of residence.',
        ],
      },
      {
        titulo: '8. Changes to these Terms',
        paragrafos: [
          'We may update these Terms. We will notify you of material changes by email or in the app before they take effect.',
        ],
      },
      {
        titulo: '9. Governing law and contact',
        paragrafos: [
          'These Terms are governed by the laws of Brazil, without prejudice to mandatory consumer protection laws of the country where you live.',
          `Questions: ${EMAIL}.`,
        ],
      },
    ],
  },
}

export const PRIVACIDADE: Record<LegalLocale, LegalDoc> = {
  'pt-BR': {
    titulo: 'Política de Privacidade',
    descricao: 'Como o Daily Profit trata os seus dados.',
    atualizado: 'Última atualização: 22/12/2026',
    secoes: [
      {
        titulo: '1. Quem é o responsável',
        paragrafos: [
          `${EMPRESA} é a controladora dos dados pessoais tratados no Daily Profit, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018). Contato do encarregado: ${EMAIL}.`,
        ],
      },
      {
        titulo: '2. Quais dados coletamos',
        paragrafos: [
          'Dados de conta: nome, e-mail, nome e tipo do negócio, região e idioma.',
          'Dados que você registra: lançamentos, categorias, carteiras, metas, recorrências e extratos importados.',
          'Dados de pagamento: não recebemos nem guardamos o número do seu cartão. Quando houver cobrança automática, o processador de pagamentos aparecerá na sua fatura.',
          'Dados técnicos: endereço IP, país aproximado, navegador e registros de acesso, usados para segurança e para mostrar o site na língua e moeda certas.',
        ],
      },
      {
        titulo: '3. Para que usamos',
        paragrafos: [
          'Para prestar o serviço (execução do contrato), cobrar a assinatura, enviar avisos sobre a conta, prevenir fraude e abuso (legítimo interesse) e cumprir obrigações legais. Não vendemos seus dados e não os usamos para publicidade de terceiros.',
        ],
      },
      {
        titulo: '4. Com quem compartilhamos',
        paragrafos: [
          'Somente com fornecedores necessários para o serviço funcionar: Supabase (banco de dados e login), Vercel (hospedagem) e Resend (envio de e-mails). Se um processador de pagamentos entrar, esta política será atualizada. Alguns ficam fora do Brasil, e a transferência segue as garantias da LGPD.',
          'Também podemos compartilhar dados quando a lei ou uma autoridade exigir.',
        ],
      },
      {
        titulo: '5. Por quanto tempo guardamos',
        paragrafos: [
          'Enquanto a conta estiver ativa. Depois da exclusão, apagamos os dados em até 30 dias, exceto o que a lei obriga a manter (por exemplo, registros de pagamento).',
        ],
      },
      {
        titulo: '6. Seus direitos',
        paragrafos: [
          `Você pode pedir confirmação, acesso, correção, portabilidade e exclusão dos seus dados, e revogar consentimentos, pelo app ou pelo e-mail ${EMAIL}. Respondemos em até 15 dias.`,
        ],
      },
      {
        titulo: '7. Segurança e cookies',
        paragrafos: [
          'Usamos conexão criptografada, controle de acesso por usuário no banco de dados e acesso restrito da equipe. Usamos apenas cookies necessários para login, idioma e preferências. Se passarmos a usar cookies de análise ou publicidade, esta política será atualizada antes.',
        ],
      },
      {
        titulo: '8. Mudanças',
        paragrafos: [
          'Avisaremos mudanças relevantes por e-mail ou dentro do app.',
        ],
      },
    ],
  },
  en: {
    titulo: 'Privacy Policy',
    descricao: 'How Daily Profit handles your data.',
    atualizado: 'Last updated: December 22, 2026',
    secoes: [
      {
        titulo: '1. Who is responsible',
        paragrafos: [
          `${EMPRESA} is the controller of personal data processed in Daily Profit. Contact: ${EMAIL}.`,
        ],
      },
      {
        titulo: '2. What we collect',
        paragrafos: [
          'Account data: name, email, business name and type, region and language.',
          'Data you enter: transactions, categories, wallets, goals, recurring entries and imported statements.',
          'Payment data: we never receive or store your card number. Once automatic billing is available, the payment processor will appear on your statement.',
          'Technical data: IP address, approximate country, browser and access logs, used for security and to show the site in the right language and currency.',
        ],
      },
      {
        titulo: '3. How we use it',
        paragrafos: [
          'To provide the service, bill your subscription, send account notices, prevent fraud and abuse, and comply with legal obligations. We do not sell your personal information and we do not share it for third-party advertising.',
        ],
      },
      {
        titulo: '4. Who we share it with',
        paragrafos: [
          'Only with service providers needed to run Daily Profit: Supabase (database and sign-in), Vercel (hosting) and Resend (email delivery). If a payment processor is added, this policy will be updated. Some of them are located outside your country.',
          'We may also disclose data when required by law.',
        ],
      },
      {
        titulo: '5. How long we keep it',
        paragrafos: [
          'For as long as your account is active. After you delete your account, we delete your data within 30 days, except records we must keep by law (such as payment records).',
        ],
      },
      {
        titulo: '6. Your rights',
        paragrafos: [
          `You can request access to, correction, export or deletion of your data at any time, in the app or by emailing ${EMAIL}. We respond within 30 days. Depending on where you live (for example, California or the European Union), you may have additional rights, and we will honor them.`,
        ],
      },
      {
        titulo: '7. Security and cookies',
        paragrafos: [
          'We use encrypted connections, per-user access controls in our database and restricted staff access. We only use cookies needed for sign-in, language and preferences. If we start using analytics or advertising cookies, we will update this policy first.',
        ],
      },
      {
        titulo: '8. Changes',
        paragrafos: [
          'We will notify you of material changes by email or in the app.',
        ],
      },
    ],
  },
}

export const REEMBOLSO: Record<LegalLocale, LegalDoc> = {
  'pt-BR': {
    titulo: 'Política de Reembolso',
    descricao: 'Reembolso e cancelamento da assinatura do Daily Profit.',
    atualizado: 'Última atualização: 22/12/2026',
    secoes: [
      {
        titulo: '1. Teste grátis primeiro',
        paragrafos: [
          'Toda conta tem 7 dias grátis, sem cartão, para testar tudo antes de pagar.',
        ],
      },
      {
        titulo: '2. Reembolso de 14 dias',
        paragrafos: [
          'A primeira cobrança de qualquer plano (mensal ou anual) pode ser reembolsada integralmente em até 14 dias, sem precisar justificar. Isso inclui o direito de arrependimento de 7 dias do Código de Defesa do Consumidor.',
        ],
      },
      {
        titulo: '3. Renovações',
        paragrafos: [
          'Renovações não são reembolsadas por padrão, mas você pode cancelar a qualquer momento para não ser cobrado de novo, e o acesso segue até o fim do período pago. Se uma renovação anual foi cobrada sem você querer, fale com a gente em até 14 dias e analisamos.',
        ],
      },
      {
        titulo: '4. Como pedir',
        paragrafos: [
          `Escreva para ${EMAIL} com o e-mail da conta, ou fale com o suporte pelo app. O reembolso volta para o mesmo meio de pagamento, e o prazo para aparecer depende do banco ou da operadora.`,
        ],
      },
    ],
  },
  en: {
    titulo: 'Refund Policy',
    descricao: 'Refunds and cancellation for Daily Profit subscriptions.',
    atualizado: 'Last updated: December 22, 2026',
    secoes: [
      {
        titulo: '1. Free trial first',
        paragrafos: [
          'Every account gets a 7-day free trial, no credit card required, so you can try everything before paying.',
        ],
      },
      {
        titulo: '2. 14-day money-back guarantee',
        paragrafos: [
          'Your first payment on any plan (monthly or annual) is fully refundable within 14 days, no questions asked.',
        ],
      },
      {
        titulo: '3. Renewals',
        paragrafos: [
          'Renewal payments are not refunded by default, but you can cancel at any time to stop future charges, and you keep access until the end of the paid period. If an annual renewal was charged when you did not intend to renew, contact us within 14 days and we will review it.',
        ],
      },
      {
        titulo: '4. How to request a refund',
        paragrafos: [
          `Email ${EMAIL} from your account email, or contact support in the app. Refunds go back to the original payment method; the time it takes to appear depends on your bank or card issuer.`,
        ],
      },
    ],
  },
}
