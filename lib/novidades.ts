export type IdiomaNovidade = 'pt-BR' | 'en'

type Traduzido = Record<IdiomaNovidade, string>
const t = (pt: string, en: string): Traduzido => ({ 'pt-BR': pt, en })

export type EntradaNovidade = {
  versao: string
  data: string // YYYY-MM-DD
  titulo: Traduzido
  itens: Traduzido[]
}

/** Notas de atualização, da mais recente para a mais antiga. */
export const NOVIDADES: EntradaNovidade[] = [
  {
    versao: '1.2.0',
    data: '2026-12-23',
    titulo: t('Onboarding, ajuda e novidades', 'Onboarding, help, and what is new'),
    itens: [
      t(
        'Checklist de primeiros passos no dashboard, com missões que se completam sozinhas.',
        'First-steps checklist on the dashboard, with missions that complete on their own.'
      ),
      t('Tour guiado por todas as telas principais.', 'Guided tour across all main screens.'),
      t(
        'Central de ajuda em /ajuda e botão ? com o guia da tela atual.',
        'Help center at /ajuda and a ? button with the guide for the current screen.'
      ),
      t(
        'Abas de Configurações em grade no celular e tema claro/escuro só no menu.',
        'Settings tabs as a grid on mobile and light/dark theme only in the menu.'
      ),
      t(
        'Versão do app no login e no rodapé, com esta tela de novidades.',
        'App version on the login and footer, with this what-is-new screen.'
      ),
    ],
  },
  {
    versao: '1.1.0',
    data: '2026-12-23',
    titulo: t('Novo menu no celular e tema', 'New mobile menu and theme'),
    itens: [
      t(
        'Barra inferior no celular com Início, Lançamentos, Recorrentes, Previsão e Mais.',
        'Bottom bar on mobile with Home, Transactions, Recurring, Forecast, and More.'
      ),
      t(
        'Ícones próprios em traço e painel Mais com ajuda, suporte e sair.',
        'Custom line icons and a More panel with help, support, and sign out.'
      ),
      t(
        'Tema claro/escuro centralizado, aplicado antes de desenhar a tela.',
        'Light/dark theme centralized, applied before the screen is drawn.'
      ),
      t(
        'Título de aba por tela, tela de erro e 404 no visual do app.',
        'Per-screen tab title, error screen, and 404 in the app look.'
      ),
    ],
  },
  {
    versao: '1.0.0',
    data: '2026-12-22',
    titulo: t('Um app completo para o seu dinheiro', 'A complete app for your money'),
    itens: [
      t(
        'Dashboard com lucro do dia, separado entre negócio e pessoal.',
        'Dashboard with the day profit, split into business and personal.'
      ),
      t(
        'Recorrências com vencimento, baixa e controle de parcelas.',
        'Recurring entries with due dates, payments, and installments.'
      ),
      t(
        'Metas, previsão de caixa e relatórios por período (com CSV).',
        'Goals, cash forecast, and period reports (with CSV).'
      ),
      t(
        'Cartões de crédito e transferências entre carteiras.',
        'Credit cards and transfers between wallets.'
      ),
      t('Importação de extratos OFX e CSV.', 'OFX and CSV statement import.'),
      t(
        'App instalável (PWA), exportar dados e excluir conta.',
        'Installable app (PWA), export data, and delete account.'
      ),
    ],
  },
]

export const ULTIMA_VERSAO = NOVIDADES[0].versao
