📋 PROMPT MESTRE — Daily Profit SaaS

🔹 PARTE 1 — CONTEXTO DO PROJETO

Você é meu assistente técnico no desenvolvimento de um SaaS chamado "Daily Profit".

SOBRE O PRODUTO:
- Nome provisório: Daily Profit
- Domínio: dailyprofit.com.br — FUNCIONANDO (Vercel + SSL)
- Proposta: app que mostra ao autônomo/MEI quanto ele realmente lucrou no dia,
  separando automaticamente o que é pessoal do que é do negócio.
- Público inicial: B2C (autônomos, MEIs, informal)
- Público futuro: B2B (pequenos comércios, barbearias, prestadores)
- Plataforma: web responsivo (sem app nativo)

DECISÕES TRAVADAS:
- Modelo de cobrança (temporário): assinatura via WhatsApp
  → usuário clica "Assinar Pro" → abre WhatsApp com mensagem pronta
  → você gera link de pagamento no app do Mercado Pago (Pix/cartão/boleto)
  → cliente paga → você libera acesso manualmente pelo painel /admin
- Modelo de cobrança (futuro): assinatura recorrente via Mercado Pago (/preapproval)
  → código do Payment Brick mantido no /paywall.tsx (comentado) [PAUSADO]
  → motivo da pausa: erro CC_VAL_433 bloqueando todas as tentativas
- Multi-tenant: shared schema com tenant_id + RLS no Supabase
- Banco + Auth + Realtime: Supabase
- Frontend: Next.js 16 + Tailwind v4 + TypeScript
- Hospedagem front: Vercel (free) — CONFIGURADO
- Domínio: dailyprofit.com.br (registro.br) — funcionando
- Email transacional: Resend — VERIFICADO + SMTP CONFIGURADO
- Preço Pro: R$ 19,90/mês
- Planos: free, pro, super (super = admin/dev)
- Plano Free: 30 transações/mês + lucro do dia + separação pessoal/negócio
- Plano Pro: ilimitado + previsão de caixa + relatório + gráfico
- Plano Super: tudo do Pro + acesso ao painel /admin
- Autenticação: Supabase Auth nativo
- RLS: obrigatório em todas as tabelas com tenant_id
- RLS de super: REMOVIDA (causava mistura de dados no dashboard)
  → Painel admin usa service_role (ignora RLS) para ver tudo
- tenant_id no JWT: NÃO — recurso bloqueado no plano Free
  → usamos get_user_tenant() no RLS em vez de custom claim
- Estrutura de pastas: sem src/, com App Router
- Import alias: @/* (padrão do Next.js 16)
- Middleware: renomeado para proxy.ts (Next.js 16)
- Proxy: rotas /api/* excluídas do matcher + páginas públicas
- Suspense obrigatório em páginas dinâmicas (Cache Components do Next.js 16)
- Mercado Pago: Checkout Bricks (Payment Brick) no frontend
- Mercado Pago: produção (não mais sandbox)
- Webhook: aponta para https://dailyprofit.com.br/api/webhooks/mercadopago
- Resend: domínio dailyprofit.com.br verificado + SMTP configurado
- Rate limit de e-mails do Supabase: RESOLVIDO com SMTP próprio
- FABs (Floating Action Buttons) para entrada/saída no dashboard
  → Posição mobile: bottom-24 (acima do bottom nav)
  → Posição desktop: bottom-6
- Navegação por data no dashboard (setas + calendário nativo)
- Modal de nova transação (substituiu formulário fixo)
- UPDATE de transações via API route (para evitar CORS no PATCH)
- Link de cobrança: REMOVIDO (exige OAuth + Split de Pagamentos)
- Painel admin /admin: exclusivo para plano super, usa service_role
- Excluir tenant: apaga tenant + public.users + auth.users (exclusão completa)
- Contagem de transações: live (apagadas não são contabilizadas)
- Landing page na raiz do domínio (/)
- WhatsApp flutuante: 11 99223-3306 (suporte)
  → Landing: canto inferior ESQUERDO (local="rodape")
  → App (dashboard, previsão, relatório, configurações):
    canto superior DIREITO (local="topo", padrão)
  → Tamanho: w-10 h-10 mobile, w-11 h-11 desktop
- Termos e Privacidade: páginas públicas (não exigem login)
- Footer com links (Termos, Privacidade, Suporte) no dashboard e telas Pro
- Categorias por tenant (cada usuário tem as próprias)
- Tela /configuracoes: 3 abas (Perfil, Categorias, Carteiras) [ATUALIZADO]
- CSV exportado com BOM UTF-8 + separador `;` (padrão BR)
- Gráfico de entradas/saídas (donut) no relatório
- Gráfico unificado por categoria (lista + barras)
- Saudação no dashboard usa nome do negócio (não o e-mail)
- Sistema de carteiras por tenant
  → Tabela carteiras (nome, tipo, saldo_inicial, cor)
  → Tipos: banco, digital, dinheiro, outro
  → Saldo calculado dinamicamente (saldo_inicial + entradas − saídas)
  → Select de carteira no modal de transação (opcional)
  → Nome da carteira visível na lista de transações
    - Em LINHA SEPARADA no mobile (para não cortar)
  → KPIs de saldo por carteira no relatório
- Sistema de vencimento do plano Pro
  → Coluna plano_vencimento em tenants
  → Painel admin define data de início; vencimento = +1 mês
  → Alertas visuais: amarelo (≤3 dias), vermelho (vencido)
  → Expiração automática: verificada quando o usuário abre o dashboard
  → Cron REMOVIDO (decisão: sem cron por enquanto)
- Edição de perfil do negócio
  → Aba "Perfil" em /configuracoes
  → Permite alterar nome do negócio + tipo
  → Email não editável (só via suporte)
  → Endpoint PATCH /api/perfil
- DESIGN SYSTEM
  → Paleta: emerald (marca) + zinc (neutros)
  → Fonte: Inter (substituiu Geist)
  → Cards: rounded-xl, shadow-sm, border-zinc-200/80
  → Botões: variant 'brand' (emerald) + 'danger' (red)
  → Segmented controls (tipo iOS) para tipo/natureza
  → CSS vars em globals.css
- NAVEGAÇÃO
  → Desktop: sidebar fixa à esquerda (w-56)
    - Logo, navegação, botão Sair
    - Item ativo destacado em emerald
  → Mobile: bottom nav fixa embaixo
    - 4 primeiros itens + botão "Mais" (abre sheet)
    - Sheet sobe com os itens restantes + Sair
  → Layouts dedicados: app/dashboard/layout.tsx, app/pro/layout.tsx,
    app/configuracoes/layout.tsx, app/admin/layout.tsx
- Landing page: seção de carteiras adicionada
- Telas /login, /cadastro, /admin: redesign aplicado
- Página /divulgar: banner para WhatsApp (Status/Stories 9:16)
- Next.js 16 com cacheComponents: true
  → runtime='edge' é INCOMPATÍVEL
  → Metadata routes (opengraph-image, twitter-image, icon, apple-icon)
    devem usar runtime padrão (Node.js)
  → NUNCA declarar runtime='edge' nesses arquivos
  → Edge Runtime está oficialmente deprecated no Next.js 16.4+

FUNCIONALIDADES CORE:
- F1: Registrar transação em 5 segundos                          [x] FEITO
- F2: Separação automática pessoal vs. negócio                   [x] FEITO
- F3: Tela "Lucro do Dia" (entrou, saiu, lucro, lucro do mês)    [x] FEITO
- F4: Link de cobrança integrado com Mercado Pago                [REMOVIDO]
- F5: Previsão simples de caixa (Pro/Super)                      [x] FEITO
- F6: Relatório mensal de lucro (Pro/Super)                      [x] FEITO
- F7: Gráfico de evolução + categorias (Pro/Super)               [x] FEITO
- F8: Painel admin (/admin) — exclusivo do plano super           [x] FEITO
- F9: Landing page na raiz                                       [x] FEITO
- F10: Categorias personalizáveis por tenant                     [x] FEITO
- F11: Assinatura via WhatsApp (fluxo temporário)                [x] FEITO
- F12: Sistema de carteiras (bancos/contas/dinheiro)             [x] FEITO
- F13: Vencimento e expiração automática do Pro                  [x] FEITO
- F14: Redesign com sidebar + bottom nav                         [x] FEITO
- F15: Banner para divulgação no WhatsApp (/divulgar)            [x] FEITO
- F16: Edição do perfil do negócio                               [x] FEITO
- F17: SEO técnico (robots, sitemap, OG, twitter-image)          [x] FEITO
- F18: Páginas SEO de conteúdo (MEI, lucro do dia, calculadora)  [ ] PENDENTE
- F19: JSON-LD (SoftwareApplication + FAQPage)                   [ ] PENDENTE

REGRAS DE NEGÓCIO:
- Limite do Free aplicado no BACKEND, não no frontend
- Paywall em 3 momentos: suave (80%), bloqueio (100%), pós-valor (7 dias)
- Assinatura atual: via WhatsApp + liberação manual pelo /admin
- Sem dados sensíveis (não é saúde/financeiro regulado)
- Painel admin só acessível para plano 'super'
- Contagem de transações é live (reflete o estado atual do banco)
- Telas Pro (previsão, relatório, recorrentes) acessíveis para pro E super
- Saldo de carteira: calculado dinamicamente, nunca armazenado
- Carteira é opcional na transação
- Pro vence e volta para Free quando `plano_vencimento < hoje`
- Expiração roda no dashboard (não há cron)
- Nome do negócio é editável em /configuracoes → aba Perfil
- Email não é editável (apenas via suporte)

🔹 PARTE 2 — CHECKLIST DE IMPLANTAÇÃO

FASE 0 — Fundação (antes de codar)
[x] Definir nome provisório: "Daily Profit"
[x] Registrar domínio dailyprofit.com.br no registro.br (09/10/2026)
[x] Domínio propagado e funcionando na Vercel (Valid Configuration)
[x] SSL emitido automaticamente
[ ] Verificar INPI (marca registrada)
[x] Criar conta Supabase
[x] Criar conta Mercado Pago Developers
[x] Criar conta Vercel
[x] Criar conta Resend
[x] Criar repositório Git local
[x] Criar repositório remoto (GitHub)

FASE 1 — Banco de Dados  [CONCLUÍDA]
[x] Criar projeto no Supabase — região South America (São Paulo)
[x] Rodar SQL das tabelas principais
[x] Criar tabela categorias (por tenant) + RLS
[x] Criar tabela carteiras (por tenant) + RLS
[x] Adicionar coluna carteira_id em transactions
[x] Adicionar coluna plano_vencimento em tenants
[x] Habilitar RLS em todas as tabelas com tenant_id
[x] Criar políticas RLS (usando get_user_tenant())
[x] Criar função count_monthly_transactions()
[x] Criar função get_user_tenant()
[x] Criar função pode_inserir_transacao() (inclui super)
[x] Criar função is_super()
[x] Criar função expirar_planos_vencidos()
[x] Criar view vw_lucro_diario
[x] Criar trigger updated_at
[x] Seed de categorias padrão (15 categorias)
[x] Criar trigger handle_new_user (cria tenant + user + categorias)
[x] Criar política auth_admin_read_users
[x] Política de leitura pública para categorias_padrao
[x] Coluna ultimo_pagamento em subscriptions
[x] Constraint plano aceita 'super' em tenants e subscriptions
[x] RLS de super REMOVIDA (causava mistura no dashboard)
[PULADO] Configurar custom claim tenant_id no JWT
[ ] Testar isolamento entre 2 tenants diferentes

FASE 2 — Autenticação + Onboarding  [CONCLUÍDA]
[x] Configurar Supabase Auth (email/senha)
[x] Tela de cadastro (/cadastro) — redesign aplicado
[x] Tela de login (/login) — redesign aplicado
[x] Recuperação de senha (/esqueci-senha + /atualizar-senha)
[x] Verificação de email (DESATIVADA)
[x] Middleware de proteção de rotas (proxy.ts)
[x] Páginas públicas liberadas no proxy
[x] Onboarding: criação do tenant + categorias via trigger
[x] Redirecionar para dashboard (/dashboard)
[x] Botão de logout (na sidebar)
[x] Mensagens de erro/sucesso em português
[x] Tratamento de "Email not confirmed" no login
[x] Campos do formulário limpos após cadastro
[x] Trigger handle_new_user recriado
[x] Usuários órfãos corrigidos via SQL
[x] SMTP próprio configurado (Resend) → rate limit resolvido

FASE 3 — Funcionalidades Core  [CONCLUÍDA]
[x] F1: Tela de registrar transação
[x] F2: Campo natureza com separação visual
[x] F3: Tela com cards de resumo (negócio + pessoal)
[x] Listagem de transações do dia
[x] Supabase Realtime na tela de lucro
[x] Badge de plano (Free/Pro/Super)
[x] Hora nas transações (fuso America/Sao_Paulo)
[x] Excluir transações do dashboard
[x] Editar transações
[x] Modal de nova transação
[x] Botões FAB flutuantes (mobile: acima do bottom nav)
[x] Navegação por data
[x] Cards sincronizados com a data selecionada
[x] Registrar transação na data selecionada
[x] Select de categoria no modal (opcional)
[x] Select de carteira no modal (opcional)
[x] Categoria e carteira aparecem na lista
[x] Carteira em LINHA SEPARADA no mobile
[x] Saudação usa o nome do negócio

FASE 4 — Limites + Paywall  [CONCLUÍDA — parcial]
[x] Aplicar limite de 30 transações/mês no backend
[x] Banner suave ao atingir 80% do limite
[x] Modal de bloqueio ao atingir 100%
[x] Botão "Assinar Pro" sempre visível
[x] Bloco AssinaturaInfo no dashboard
[ ] Email pós-valor (7 dias de uso)  [ADIADO]

FASE 5 — Mercado Pago  [PAUSADA — usando WhatsApp temporariamente]
[x] Criar conta Mercado Pago Developers
[x] Criar aplicação no painel
[x] Configurar variáveis de ambiente
[x] Implementar /preapproval_plan
[x] Implementar /preapproval
[x] Payment Brick (Checkout Bricks) no frontend
[x] Webhook configurado (200 OK)
[x] Tratar status: authorized, paused, cancelled, pending
[x] Migrar para credenciais de PRODUÇÃO
[x] Webhook salva ultimo_pagamento e proxima_cobranca
[!] ERRO CC_VAL_433: antifraude bloqueando todas as tentativas
[PAUSADO] Payment Brick comentado no /paywall.tsx
[PAUSADO] Fluxo de assinatura recorrente via Mercado Pago
[ATIVO] Fluxo de assinatura via WhatsApp + liberação manual
[ ] Reativar Mercado Pago quando o antifraude liberar

FASE 6 — Link de Cobrança (F4)  [REMOVIDA]
[REMOVIDO] Motivo: exige OAuth + Split de Pagamentos

FASE 7 — Funcionalidades Pro  [CONCLUÍDA]
[x] F5: Previsão de caixa
[x] Tela de cadastro de contas recorrentes
[x] Refresh automático da lista de recorrentes
[x] F6: Relatório mensal (com exportação CSV)
[x] CSV com BOM UTF-8 + separador `;`
[x] CSV agrupado: Resumo, Movimentações, Por Categoria
[x] F7: Gráfico de evolução
[x] Gráfico de entradas/saídas (donut)
[x] Gráfico unificado por categoria
[x] KPIs de saldo por carteira
[x] Telas Pro acessíveis para super também
[x] **Botão "Recorrentes" no sidebar lateral (apenas Pro/Super)**  [x]
[ ] Envio de relatório por e-mail  [ADIADO]

FASE 8 — Landing Page + SEO  [EM ANDAMENTO — auditoria e completude]
[x] Landing page na raiz do site
[x] Seção de carteiras na landing
[x] Página de preços
[x] WhatsApp flutuante na landing (canto inferior esquerdo)
[x] app/robots.ts (robots.txt dinâmico) — AUDITAR
[x] app/sitemap.ts (sitemap.xml dinâmico) — AUDITAR
[x] app/opengraph-image.tsx (OG image 1200x630)
[x] app/twitter-image.tsx (Twitter Card) — COM BUG
[x] Metadata global em app/layout.tsx — AUDITAR
[x] Páginas públicas indexáveis (termos, privacidade, divulgar)
[ ] Corrigir runtime='edge' em app/twitter-image.tsx
[ ] Auditar conteúdo de robots.ts e sitemap.ts
[ ] Auditar metadata do layout.tsx (canonical, metadataBase, OG, twitter)
[ ] Páginas SEO de conteúdo: /controle-financeiro-para-mei
[ ] Páginas SEO de conteúdo: /lucro-do-dia
[ ] Páginas SEO de conteúdo: /calculadora-de-lucro
[ ] JSON-LD (SoftwareApplication + FAQPage)
[ ] Google Search Console (verificação via DNS TXT)
[ ] Analytics (Plausible ou GA4) — DECISÃO PENDENTE
[ ] Sentry free (monitoramento de erros)

FASE 9 — Lançamento  [EM ANDAMENTO]
[x] Domínio customizado na Vercel
[x] SSL (automático)
[x] Termos de uso (placeholder)
[x] Política de privacidade (placeholder)
[x] Footer com links
[x] Canal de suporte (WhatsApp configurado)
[x] Página /divulgar com banner para WhatsApp
[ ] Backup automático do Supabase
[ ] Monitoramento de erros (Sentry free)
[ ] Testes com 5-10 autônomos reais

FASE 10 — Ajustes de UX Mobile  [CONCLUÍDA]
[x] Contraste dos botões
[x] Contraste dos FABs
[x] Contraste dos inputs
[x] color-scheme: light no globals.css
[x] FABs acima do bottom nav no mobile
[x] Carteira em linha separada no mobile
[x] WhatsApp reposicionado (landing: baixo esquerda; app: topo direita)

FASE 11 — Painel Admin  [CONCLUÍDA]
[x] Adicionar plano 'super'
[x] Criar função is_super()
[x] RLS de super REMOVIDA
[x] Painel admin usa service_role
[x] Criar lib/admin.ts
[x] Criar app/api/admin/mudar-plano/route.ts
[x] Criar app/api/admin/excluir-tenant/route.ts
[x] Excluir tenant apaga auth.users
[x] Criar app/admin/page.tsx
[x] Criar app/admin/content.tsx
[x] Criar app/admin/layout.tsx (sidebar)
[x] Link "🔧 Admin" no dashboard
[x] Coluna ultimo_pagamento em subscriptions
[x] Colunas Status/Últ.pgto/Próx.venc. no painel admin
[x] Bloco AssinaturaInfo no dashboard
[x] Coluna plano_vencimento em tenants
[x] Input de data para definir vencimento
[x] Cálculo automático do vencimento (+1 mês)
[x] Alertas visuais: amarelo (≤3d), vermelho (vencido)
[x] Expiração automática (verificação no dashboard)
[x] Função SQL expirar_planos_vencidos()
[REMOVIDO] Cron job diário (decisão: sem cron)
[x] Redesign do painel admin (emerald + sidebar)
[ ] Badge "Concedido" para Pro sem assinatura
[ ] Coluna "Última atividade" no painel admin

FASE 12 — Categorias Personalizáveis  [CONCLUÍDA]
[x] Criar tabela categorias + RLS
[x] Atualizar trigger handle_new_user
[x] Popular tenants existentes
[x] Criar endpoints /api/categorias
[x] Criar /configuracoes (aba Categorias)
[x] Select de categoria no modal

FASE 13 — Assinatura via WhatsApp  [CONCLUÍDA]
[x] Substituir botão "Assinar Pro" por link do WhatsApp
[x] Mensagem pré-preenchida
[x] Código do Payment Brick comentado no /paywall.tsx
[x] BannerLimite com botão de WhatsApp
[x] ModalLimiteAtingido com botão de WhatsApp
[x] AssinaturaInfo mostrando "Plano Pro ativo" mesmo sem MP
[x] Preço voltou para R$ 19,90 nos textos

FASE 14 — Sistema de Carteiras  [CONCLUÍDA]
[x] Criar tabela carteiras + RLS
[x] Adicionar coluna carteira_id em transactions
[x] Criar endpoints /api/carteiras
[x] Criar aba "Carteiras" em /configuracoes
[x] Select de carteira no modal
[x] Nome da carteira na lista (linha separada no mobile)
[x] KPIs de saldo por carteira em /pro/relatorio
[x] Saldo calculado dinamicamente

FASE 15 — Redesign Visual  [CONCLUÍDA]
[x] Paleta emerald + zinc em globals.css
[x] Fonte Inter (substituiu Geist) em layout.tsx
[x] Atualizar Button (variants brand + danger)
[x] Atualizar Card (rounded-xl + shadow-sm)
[x] Atualizar Input (h-11 + focus emerald)
[x] Atualizar Label
[x] Sidebar desktop (components/sidebar-nav.tsx)
[x] Bottom nav mobile (no sidebar-nav.tsx)
[x] Layouts: dashboard, pro, configuracoes, admin
[x] Redesenhar app/dashboard/page.tsx
[x] Redesenhar botoes-transacao.tsx (FABs)
[x] Redesenhar date-navigator.tsx
[x] Redesenhar transacao-list.tsx
[x] Redesenhar nova-transacao-modal.tsx (segmented controls)
[x] Redesenhar app/pro/previsao/content.tsx
[x] Redesenhar app/pro/relatorio/content.tsx
[x] Redesenhar app/pro/recorrentes/content.tsx
[x] Redesenhar app/configuracoes/content.tsx
[x] Redesenhar app/admin/content.tsx
[x] Redesenhar app/login/form.tsx
[x] Redesenhar app/cadastro/form.tsx
[x] Redesenhar app/page.tsx (landing) + seção de carteiras
[x] WhatsApp reposicionado

FASE 16 — Banner de Divulgação  [CONCLUÍDA]
[x] Criar página /divulgar com banner 9:16
[x] Banner para Status/Stories do WhatsApp
[x] Legenda sugerida para envio
[x] Visual: fundo escuro com gradient emerald

FASE 17 — Edição de Perfil  [CONCLUÍDA]
[x] Criar endpoint GET + PATCH /api/perfil
[x] Adicionar aba "Perfil" em /configuracoes
[x] Formulário com nome do negócio + tipo
[x] Email desabilitado (alteração via suporte)
[x] Ordem das abas: Perfil → Categorias → Carteiras
[x] Atualização do nome reflete no dashboard (saudação)

FASE 18 — Auditoria e Completude de SEO  [EM ANDAMENTO]  [NOVA]
[x] Identificada estrutura atual de SEO
[x] robots.ts, sitemap.ts, opengraph-image.tsx, twitter-image.tsx já existem
[x] Metadata global já existe em app/layout.tsx
[ ] Corrigir runtime='edge' em app/twitter-image.tsx (BLOQUEIA BUILD)
[ ] Auditar conteúdo de app/robots.ts
[ ] Auditar conteúdo de app/sitemap.ts
[ ] Auditar metadata do app/layout.tsx
[ ] Decidir Analytics: Plausible ou GA4
[ ] Criar páginas SEO de conteúdo (MEI, lucro do dia, calculadora)
[ ] Injetar JSON-LD (SoftwareApplication + FAQPage)
[ ] Configurar Google Search Console (DNS TXT)
[ ] Configurar Analytics
[ ] Configurar Sentry free
[ ] Validar Core Web Vitals no PageSpeed Insights

🔹 PARTE 3 — REGRAS DE CONTINUIDADE

COMO VOCÊ DEVE SE COMPORTAR NESTA CONVERSA:

1. SEMPRE leia este prompt antes de responder. Ele é a fonte da verdade.
2. NUNCA sugira mudar decisões travadas sem eu pedir explicitamente.
3. Se eu pedir algo que conflita com uma decisão travada, me avise antes.
4. Sempre que eu concluir uma tarefa do checklist, marque como [x].
5. Sempre que iniciarmos uma nova fase, confirme em qual fase estamos.
6. Se eu pedir código, entregue pronto para colar, com contexto de onde vai.
7. Se eu pedir SQL, entregue com RLS incluído.
8. Se eu pedir componente React, use Next.js 16 + Tailwind v4 + TypeScript.
9. Se eu pedir integração Mercado Pago, use /preapproval (não /preapproval_plan
   isolado) e sempre trate webhook.
10. Se o chat resetar, eu vou colar este prompt novamente. Continue de onde paramos.
11. Antes de sugerir código de SEO, SEMPRE verificar o que já existe
    (robots.ts, sitemap.ts, layout.tsx) para não duplicar.

FORMATO DE RESPOSTA PADRÃO:
- Confirmação do que foi entendido (1 linha)
- Conteúdo (código, SQL, explicação)
- Próximo passo sugerido (1-2 linhas)

ESTADO ATUAL:
- Fase: 5 (Mercado Pago) — PAUSADA (antifraude bloqueando)
- Fase ativa: 18 (Auditoria e Completude de SEO) — EM ANDAMENTO
- Bloqueio crítico: erro de build no app/twitter-image.tsx
  (runtime='edge' incompatível com cacheComponents: true)
- Concluído até agora:
  * FASE 0 a 17: banco, auth, dashboard, Pro, admin, categorias,
    WhatsApp, carteiras, vencimento, redesign, banner, perfil
  * SEO técnico base: robots.ts, sitemap.ts, opengraph-image.tsx,
    twitter-image.tsx, metadata global em layout.tsx
  * Domínio dailyprofit.com.br funcionando + SSL
  * Resend verificado + SMTP configurado
  * Deploy ativo
  * Commit + push feitos
- Última decisão: gerar PROMPT_MESTRE.md atualizado incluindo SEO já feito e sidebar recorrentes
- Pendências conhecidas:
  * Corrigir runtime='edge' no twitter-image.tsx (URGENTE — build quebrado)
  * Auditar robots.ts, sitemap.ts e metadata do layout.tsx
  * Páginas SEO de conteúdo (MEI, lucro do dia, calculadora)
  * JSON-LD
  * Search Console + Analytics + Sentry
  * Reativar Mercado Pago quando o antifraude liberar
  * **Botão "Pausar" removido das recorrentes (bloqueio CORS Supabase)**
  * **Novo botão "Recorrentes" no sidebar (apenas Pro/Super)**
- Próximo passo: ler conteúdo de robots.ts, sitemap.ts e layout.tsx para auditar; decidir Analytics (Plausible ou GA4)

🔹 PARTE 4 — CREDENCIAIS E ACESSOS

⚠️ REGRA: NUNCA colar chaves, senhas ou tokens neste arquivo.
Guardar tudo em gerenciador de senhas (Bitwarden, 1Password, etc.).

- Supabase Project URL: https://fagwraaypkluvpwqwbot.supabase.co
- Supabase anon public key: [guardada no .env — é pública]
- Supabase service_role key: [guardada no .env e gerenciador de senhas]
- Supabase DB password: [guardada no gerenciador de senhas]
- Vercel URL de produção: https://dailyprofit.com.br
- Domínio próprio: dailyprofit.com.br (funcionando)
- Mercado Pago Access Token (produção): [guardada no .env e Vercel]
- Mercado Pago Public Key (produção): [guardada no .env e Vercel]
- Resend API key: [guardada no .env e Vercel]
- Resend SMTP host: smtp.resend.com (username: resend)
- WhatsApp de suporte: +55 11 99223-3306
- Registro.br: [conta do Tiago]

📌 COMO USAR ESTE PROMPT:
- Salvar como PROMPT_MESTRE.md no computador
- A cada nova conversa, colar no início antes de perguntar
- Atualizar checklist e ESTADO ATUAL a cada tarefa concluída
- Se o chat resetar, colar novamente e dizer:
  "Continue de onde paramos. Estamos na Fase X. Próximo passo: Y."

## Ajuste recente — Filtro por período no Relatório (Pro/Super)

- Relatório /pro/relatorio: filtro por período (Este mês, Mês passado, Últimos 3 meses, Últimos 6 meses, Este ano, Personalizado com inicio/fim)
- Query params: ?inicio=YYYY-MM-DD&fim=YYYY-MM-DD; sanitização + fallback para mês atual
- Indicadores periodizados: Entradas e saídas, Lucro do negócio, Pessoal líquido, Sobrou de verdade, Por categoria (negócio), Evolução mensal dentro do período, Exportar CSV
- Saldos por carteira (SaldosCarteiras): NÃO filtrado; mostra valor atual
- Lib nova: lib/periodo.ts (helpers puros + sanitizePeriodo + presets)
- Componente novo: app/pro/relatorio/period-filter.tsx
- Relatório Mensal -> título 'Relatório por período'; textos 'mês' ajustados para 'período'; gráfico 'Evolução dos últimos 6 meses' -> 'Evolução do período'
- Build npm run build: passa


## Ajuste recente — i18n PT-BR / EN

- Idiomas: **Português (pt-BR)** + **English (en)**; Espanhol (es) previsto para depois
- Localização: **Configurações → Aparência → Idioma** (components/language-toggle.tsx); tema permanece na mesma aba
- Persistência: localStorage + cookie daily-profit-locale; setLocale() atualiza document.documentElement.lang, re-aplica traduções e router.refresh()
- Núcleo: lib/i18n.tsx (LanguageProvider, useLanguage, useT, translateString, formatMoney, formatDate, formatDateOnly, DOM translation engine, confirm/prompt/alert, document.title); lib/i18n-pure.ts; lib/i18n-server.ts
- Dicionários: messages/pt-BR.json, messages/en.json; chave original em pt-BR, tradução en; 1100+ entradas; dynamic rules (Olá, Suas carteiras (n), Mostrando x de y, R$, dd/mm/aaaa, meses, etc.)
- Cobertura: sidebar, dashboard, transações, OFX, recorrentes, previsão, relatório, configurações, admin, login/cadastro, landing, legal, CSV, gráficos, empty/error/success, placeholder, title, aria-label, alt, label, option, button, confirm, prompt, alert, CSV, metadata, document.title
- BRL + America/Sao_Paulo + YYYY-MM-DD + valores numéricos preservados. Formatação EN en-US apenas exibição (R$1,234.56 vs R$ 1.234,56; MM/DD/YYYY vs DD/MM/YYYY); não converte BRL para USD/EUR, não muda timezone/country, não FX
- CSV ExportarCSV: headers/sections, Período, Emitido em, Sem categoria, Entradas, Saídas, Total, Lucro, etc. conforme idioma; formatMoney(locale); BOM; arquivo .csv; delimitador ;
- Build npm run build: passa (avisos pré-existentes de cookies() no pré-render); JSON validado sem duplicadas; testes translateString, formatMoney, formatDateOnly, R$, %, Período, Mostrando, Prévia, Suas carteiras, jan/fev, Mês, CSV, patterns dinâmicos
- Fase futura: ES; Fase 2 region/country/currency/timezone; Fase 3 multi-currency + FX + timezone + payment + legal; EN não implica USD, ES não implica país/moeda únicos; não traduzir conteúdo criado pelo usuário nem enums salvos
- Build final limpo: npm run build passa sem EPERM, Another next build process, nem cookies() prerender warnings; rotas API carteiras/saldos, pro/previsao, pro/relatorio usam await connection() + cacheComponents.

- Ajustes Landing + acesso 7 dias (2026-12-09): modelo anexado adaptado; menu mobile; idioma+tema; B2B+B2C; testimonials placeholders não marcados como fictícios no rendered (substituir por reais com autorização); recursos OFX etc; pricing mudado de Free limitado + Pro opcional para 7 dias full + Pro obrigatório após + disabled automático; app-level checks + API checks.
