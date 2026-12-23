# 📘 Daily Profit — Documento do Projeto (PROMPT MESTRE)

> **Última atualização:** 11/12/2026
> **Stack:** Next.js 16.5.1 · React 19.3 · Tailwind v4 · TypeScript 5 · Supabase
> **Domínio:** https://dailyprofit.com.br
> **Este arquivo é a fonte da verdade do projeto.** Leia antes de implementar.
> **Nunca** cole chaves, senhas ou tokens aqui.

---

## Índice

1. [Visão geral](#1-visão-geral)
2. [Stack e arquitetura](#2-stack-e-arquitetura)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Planos, trial e cobrança](#4-planos-trial-e-cobrança)
5. [Localidade BR/EUA, idioma e formatação](#5-localidade-breua-idioma-e-formatação)
6. [Funcionalidades](#6-funcionalidades)
7. [Banco de dados](#7-banco-de-dados)
8. [API (rotas internas)](#8-api-rotas-internas)
9. [Fluxos principais](#9-fluxos-principais)
10. [i18n — como funciona hoje](#10-i18n--como-funciona-hoje)
11. [SEO](#11-seo)
12. [Checklist por fases (histórico)](#12-checklist-por-fases-histórico)
13. [Estado atual e pendências](#13-estado-atual-e-pendências)
14. [Decisões travadas](#14-decisões-travadas)
15. [Como rodar o projeto](#15-como-rodar-o-projeto)
16. [Credenciais e acessos](#16-credenciais-e-acessos)
17. [Regras de continuidade para IA](#17-regras-de-continuidade-para-ia)
18. [Histórico resumido de mudanças](#18-histórico-resumido-de-mudanças)

---

## 1. Visão geral

- **Produto:** SaaS que mostra ao autônomo/MEI/pequeno negócio quanto ele realmente lucrou no dia, separando automaticamente **pessoal** de **negócio**.
- **Público:** B2C (autônomos, MEIs, informais) e B2B (pequenos comércios, barbearias, prestadores). Landing posiciona “indivíduos + empresas”.
- **Plataforma:** web responsivo (sem app nativo).
- **Proposta:** registrar entrada/saída em ~5 segundos e ver lucro do dia, do mês, saldos por carteira, recorrências, previsão e relatório.
- **Modelo:** **7 dias grátis com tudo liberado**; depois, assinatura Pro obrigatória. Super = admin/dev.
- **Cobrança:** pelo **WhatsApp** + liberação manual no `/admin`. Não há checkout automático ativo.
- **Localidades:** **BR** (BRL, datas BR, pt-BR) e **EUA** (USD, datas US, en-US). Sem conversão de moeda (FX).
- **Infra:** Supabase (banco + Auth), Vercel (front), Resend configurado no SMTP do Supabase.

---

## 2. Stack e arquitetura

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js **16.5.1** (App Router, Turbopack), React 19.3, TypeScript |
| Estilo | Tailwind **v4** via `@tailwindcss/turbopack`; design system próprio em `components/ui` |
| Fonte | Inter (`next/font/google`) |
| Banco + Auth | Supabase (Postgres + RLS + Supabase Auth) |
| SSRs | `@supabase/ssr` no servidor; `@supabase/supabase-js` no browser |
| E-mail | SMTP do Supabase via Resend (a dependência `resend` está instalada, mas **não é usada no código**) |
| Hospedagem | Vercel |
| Domínio | dailyprofit.com.br (registro.br) |

**Configuração do Next (`next.config.ts`):**
- `cacheComponents: true` (Cache Components)
- `partialPrefetching: true`
- `experimental.agentFeedback` + `experimental.agentUpgrade: "security"`
- Regra Turbopack para CSS com `@tailwindcss/turbopack`

**Convenções importantes do Next 16:**
- Middleware foi renomeado para **`proxy.ts`** na raiz.
- Páginas dinâmicas usam `Suspense` + `await connection()`.
- `runtime = 'edge'` é incompatível com `cacheComponents`; metadata routes (OG/Twitter) usam runtime Node padrão.
- O matcher do `proxy.ts` **exclui `/api`**, então cada rota de API valida autenticação/permissão por conta própria.

**Design system:**
- Paleta: **emerald** (marca) + **zinc** (neutros); tema claro/escuro.
- Cards `rounded-xl` + `shadow-sm` + `border-zinc-200/80`.
- Botões com variants `brand` (emerald) e `danger` (red).
- Segmented controls (tipo iOS) para tipo/natureza.
- Navegação: sidebar fixa no desktop (`w-56`) e bottom nav no mobile (4 itens + sheet “Mais”).

---

## 3. Estrutura de pastas

```
app/
  layout.tsx                 # metadata global + LanguageProvider + Inter
  page.tsx                   # landing (EN) + JSON-LD SoftwareApplication
  globals.css / landing-page.css
  dashboard/                 # lucro do dia, transações, OFX, carteiras
  pro/
    previsao/                # Pro/Super
    relatorio/               # Pro/Super (filtro por período + CSV)
    recorrentes/             # Pro/Super (mensal, parcelado, único)
    recurrentes/             # ⚠️ pasta duplicada morta (não é roteada)
  configuracoes/             # Perfil, Categorias, Carteiras, Aparência
  metas/                     # Metas financeiras (liberado para todos com acesso)
  admin/                     # painel super (service_role)
  api/                       # rotas internas (ver seção 8)
  login/ cadastro/ esqueci-senha/ atualizar-senha/
  termos/ privacidade/ divulgar/
  robots.ts sitemap.ts opengraph-image.tsx twitter-image.tsx
lib/
  localidade.ts              # tipos + formatadores puros (server-safe)
  deteccao-localidade.ts     # detecta BR/EUA por headers do request
  localidade-servidor.ts     # getLocalidadeDoRequest() (usa next/headers)
  auth-copy.ts               # textos PT/EN de login, cadastro e senha
  i18n.tsx                   # provider client + motor de tradução DOM
  i18n-server.ts             # getLocale/getLocalidade no server
  i18n-pure.ts
  categorias-localidade.ts   # categorias padrão orientadas pelo banco
  ofx.ts                     # parser OFX BR/EUA
  previsao.ts                # cálculo da previsão de caixa (histórico + recorrências + atrasos)
  metas.ts                   # período, progresso e ritmo das metas
  onboarding.ts              # checklist de primeiros passos (derivado dos dados)
  ajuda-conteudo.ts          # artigos de ajuda PT/EN por tela
  plano.ts                   # trial, pro, super, expiração
  precos.ts                  # PRECO_PRO_MENSAL = 19.9
  date.ts periodo.ts queries.ts
  admin.ts supabase-browser.ts supabase-server.ts
components/
  date-field.tsx             # campo de data no formato da localidade
  onboarding/                # boas-vindas, checklist e tour do dashboard
  ajuda/                     # botão ? e drawer de ajuda contextual
  empty-state.tsx            # estado vazio reutilizável com CTA e link de ajuda
  sidebar-nav.tsx language-toggle.tsx theme-toggle.tsx
  pro-bloqueio.tsx whatsapp-button.tsx app-footer.tsx
  landing-page.tsx landing-nav.tsx
  ui/ button.tsx card.tsx input.tsx label.tsx
messages/
  en.json                    # 1.444 chaves (~90 KB)
  pt-BR.json                 # {} (PT é o texto-fonte no código)
proxy.ts                     # proteção de rotas (Next 16 middleware)
```

---

## 4. Planos, trial e cobrança

### 4.1 Regras atuais

| Estado | Regra |
|---|---|
| **Trial** | 7 dias a partir de `tenants.criado_em` (fallback: `auth.users.created_at`). Acesso completo; o app exibe como “Pro”. |
| **Pro** | `tenants.plano = 'pro'` **e** `plano_vencimento >= hoje`; **ou** `subscriptions.status = 'authorized'` (legado). |
| **Super** | `tenants.plano = 'super'`. Acesso total + painel `/admin`. |
| **Expirado** | Sem trial e sem assinatura. Dashboard mostra `ProBloqueio`; APIs retornam **403**. |

- Constante `TRIAL_DAYS = 7` em `lib/plano.ts`.
- Não existe coluna `trial_ends_at`; o fim do trial é calculado a partir de `criado_em`.
- Expiração é verificada no carregamento do dashboard/APIs (**não há cron**). Ao expirar, o tenant volta para `plano = 'free'` e `plano_vencimento = null`.
- **Não existe mais** o limite de 30 transações/mês como regra de produto. (Atenção: a função SQL `pode_inserir_transacao` ainda aplica esse limite — ver seção 13.)

### 4.2 Preços

- Fonte no app: `lib/precos.ts` → `PRECO_PRO_MENSAL = 19.9` (mesmo valor numérico em BRL e USD; **sem FX**).
- Telas internas exibem:
  - BR: `R$ 19,90/mês`
  - EUA: `$19.90/month`
- Landing (localizada pelo visitante) exibe:
  - BR: Mensal **R$ 19,90 por mês**; Anual **R$ 97,90 por ano**
  - EUA: Mensal **$19.90 per month**; Anual **$97.90 per year**
- ⚠️ O plano anual **não existe** no fluxo de cobrança do app (WhatsApp/manual). A landing mostra USD para EUA e BRL para BR (mesmo número, sem FX); alinhamento do plano anual segue pendente (seção 13).

### 4.3 Fluxo de assinatura (WhatsApp)

1. Usuário clica em **“Assinar Pro”** (`AssinarButton`), no `ProBloqueio` ou no modal de limite.
2. Abre `https://wa.me/5511992233306` com mensagem pré-preenchida contendo preço e localidade.
3. Pagamento é combinado manualmente (Pix/cartão/boleto).
   - No Brasil, se `ASAAS_API_KEY` estiver configurada, o botão “Assinar Pro” abre um **Checkout do Asaas** (assinatura recorrente no cartão) para R$ 19,90/mês; nos EUA continua pelo WhatsApp até haver Stripe.
   - O acesso só é liberado pelo **webhook** do Asaas (`/api/webhooks/asaas`, autenticado por `ASAAS_WEBHOOK_TOKEN`), nunca pelo redirecionamento do checkout.
4. Admin libera no `/admin`:
   - **Mudar plano** para `pro`/`super`/`free`, ou
   - **Definir vencimento** (data de início + 1 mês; grava `plano = 'pro'`).
5. `AssinaturaInfo` no dashboard mostra trial, Pro ativo, vencimento e renovação via WhatsApp.

### 4.4 Onde o acesso é aplicado

| Camada | Proteção |
|---|---|
| `proxy.ts` | Redireciona não autenticados para `/login`; logados em `/login` e `/cadastro` vão para `/dashboard`. |
| Páginas Pro | `getStatusPlano()`; trial conta como `pro`; sem acesso → `ProBloqueio`. |
| API de transações/OFX | `getStatusPlano().acesso_ativo` (403 se expirado). |
| API Pro | `acesso_ativo` **e** plano `pro`/`super`. |
| Banco (RLS) | `tenant_id = get_user_tenant()` + `pode_inserir_transacao(tenant_id)` no INSERT de transações. |
| Admin | `plano === 'super'`; operações usam `service_role` (ignora RLS). |

---

## 5. Localidade BR/EUA, idioma e formatação

### 5.1 Mapeamento

| Item | BR | EUA |
|---|---|---|
| Moeda | BRL (`R$`) | USD (`$`) |
| Fuso | `America/Sao_Paulo` | `America/New_York` |
| Data | `DD/MM/YYYY` | `MM/DD/YYYY` |
| Idioma inicial | `pt-BR` | `en` |
| OFX | decimal `,` / milhar `.` | decimal `.` / milhar `,` |

- `DEFAULT_LOCALIDADE = 'BR'`.
- `normalizeLocalidade` aceita variações (`BR`, `Brasil`, `EUA`, `US`, `USA`, `United States` etc.).
- **Não há conversão de moeda (FX).** O mesmo número é exibido em BRL ou USD conforme a localidade.

### 5.2 Onde fica salvo

- `auth.users.user_metadata.localidade`: `'BR'` | `'EUA'`.
- `auth.users.user_metadata.idioma`: `'pt-BR'` | `'en'`.
- Preferência local do navegador: cookie **`daily-profit-locale`** + `localStorage` (mesma chave).
- **Sem migração de banco**: localidade/idioma ficam apenas no metadata do Auth.

### 5.3 Coleta e sincronização

- **Cadastro** (`/cadastro`): não há campo de região; a localidade vem da detecção do visitante (seção 5.8) e é enviada em `localidade` + `idioma`.
- **Login**: após autenticar, lê `/api/perfil` e grava cookie/localStorage com o idioma do perfil.
- **App autenticado**: `LanguageProvider` sincroniza `localidade`/`idioma` via `/api/perfil` em `/dashboard`, `/pro/*`, `/configuracoes`, `/admin`.
- **Configurações → Aparência**: troca de tema e idioma (a localidade **não** é mais editável ali; é definida no cadastro).
  - Trocar idioma grava `idioma` no perfil.

### 5.4 Idioma das páginas públicas

As páginas públicas seguem a localidade detectada do visitante (seção 5.8), sem exigir login:

- `/` (landing)
- `/login`
- `/cadastro`
- `/esqueci-senha`
- `/atualizar-senha`

BR → português; EUA → inglês. As telas de auth são renderizadas no servidor já no idioma correto (`lib/auth-copy.ts` + `data-page-locale`) e o motor de tradução do DOM não atua nelas. O seletor de idioma **continua disponível** dentro do app (Configurações → Aparência) para usuários logados.

### 5.5 Formatadores

Fonte server-safe: **`lib/localidade.ts`** (reexportada por `lib/i18n.tsx` para uso client).

- `formatMoneyLocalidade(valor, localidade, appLocale)`
- `formatMoneyUSD` / `formatMoneyEUA`
- `formatDateOnlyLocalidade` / `formatDateOnlyEUA` / `formatDateOnlyBR`
- `formatDate` (Intl + timezone da localidade)
- `date.ts`: `getHojeLocalidade`, `getHojeBR`, `getHojeEUA`
- `periodo.ts`: `labelPeriodo`, `sanitizePeriodo`, presets de período

**Campos de data nativos** (`<input type="date">`) são renderizados pelo navegador/SO e ignoram a localidade do app. Para resolver isso, existe **`components/date-field.tsx`**, que:
- exibe `MM/DD/YYYY` ou `DD/MM/YYYY` conforme a localidade;
- mantém o seletor de calendário nativo funcionando por baixo.

Aplicado em: navegador de data do dashboard, filtro de período do relatório, formulário de recorrentes e lista de recorrentes (lançamento). No modal de nova transação a data exibida é a data selecionada no dashboard, já localizada.

### 5.6 OFX

- `parseOfx(content, localidade)` escolhe o parser de valores.
- `parseOfxEUA` / `parseOfxAmountEUA`: lê `1,234.56`.
- Parser BR: lê `1.234,56`.
- Detecta encoding (UTF-8, UTF-16, Windows-1252), fallback SGML/linha a linha, deduplica por `external_id`.
- O sinal de `TRNAMT` define entrada/saída; `TRNTYPE` só desempata débitos claros quando o banco manda tudo positivo (`XFER` e `CREDIT_CARD` não forçam saída, pois PIX recebido também é `XFER`).
- A descrição combina `NAME` + `MEMO` + `CHECKNUM`/`REFNUM` (sem repetir texto), mantendo o hash antigo para não duplicar importações já feitas.
- Importação limita a 1.000 transações por arquivo; exige carteira.
- Na importação, as categorias são filtradas pela natureza escolhida (Negócio/Pessoal) e podem ser criadas na própria tela, sem fechar o modal.
- **Conciliação:** linhas do extrato que casam com lançamentos já registrados (mesmo tipo, valor ±R$ 0,01 e data ±3 dias; descrição desempata) aparecem na prévia como “Já existe” e não são importadas por padrão. O usuário pode forçar (“Importar mesmo assim”) ou conciliar, gravando o `external_id` do banco no lançamento existente para as próximas importações deduplicarem sozinhas.

### 5.7 Limitações conhecidas de localidade

- Ainda existem cálculos que usam data BR independentemente da localidade:
  - `getResumoMes()` (`lib/queries.ts`)
  - vencimento do plano (`lib/plano.ts`)
  - defaults de data em algumas APIs (`transactions/criar`, `carteiras`, `pro/relatorio`, `pro/recorrentes/registrar`)
  - a lista ativa de recorrentes (`app/pro/recorrentes/lista.tsx`) usa `getHojeBR()` como data padrão do lançamento
- No `/admin`, a exibição de datas já usa a localidade de cada tenant; porém o input de edição de vencimento ainda é nativo e o alerta de confirmação formata em BR.
- Não há teste com arquivo OFX real de banco americano; os testes com EUA são sintéticos.

### 5.8 Detecção de localidade das páginas públicas (sem cadastro)

Landing e telas de auth rodam para visitantes sem conta, então não há `user_metadata` para consultar. A localidade é inferida por request, no servidor (`lib/localidade-servidor.ts` + `lib/deteccao-localidade.ts`):

1. **Geografia do IP** pelo header da hospedagem: `x-vercel-ip-country` (Vercel) ou `cf-ipcountry` (Cloudflare). `BR` → Brasil; `US` → EUA.
2. Sem geografia, **idioma do navegador** (`Accept-Language`): `pt*` → Brasil; `en*` → EUA.
3. Outros países/idiomas → inglês (EUA) como padrão.

Resultado:
- **BR:** pt-BR, valores em BRL (`R$ 19,90/mês`, `R$ 97,90/ano`), ilustrações e bancos brasileiros; login/cadastro/recuperação de senha em português.
- **EUA:** inglês, valores em USD (`$19.90/month`, `$97.90/year`); telas de auth em inglês.
- Sem conversão FX: o número é o mesmo nas duas moedas, igual ao app.
- A localidade detectada é gravada no cadastro, sem campo de seleção de região.
- As páginas são renderizadas no servidor já no idioma detectado; o motor de tradução do DOM não atua nelas (`data-page-locale`).
- A detecção não é persistida: cada visita é recalculada a partir do request. Após o cadastro, vale o `localidade` gravado no perfil.
- Textos bilíngues em `components/landing-copy.ts` (landing) e `lib/auth-copy.ts` (auth); o `ThemeToggle` da landing recebe o idioma via prop.

---

## 6. Funcionalidades

### 6.1 Dashboard (`/dashboard`)
- Cards do dia: **Entrou, Saiu, Lucro do dia** (negócio) e **Recebeu, Gastou, Saldo pessoal**.
- Resumo do mês: lucro do negócio, pessoal líquido, “sobrou de verdade”.
- Navegação por data (setas + calendário localizado).
- Lista de transações do dia com editar/excluir.
- FABs de entrada/saída (mobile acima do bottom nav; desktop no canto).
- Próximos lançamentos (7 e 30 dias) a partir das recorrências, com bloco **Em atraso** para vencidos (dias de atraso, parcela e ocorrências em aberto), usando o mesmo status da página de recorrentes.
- Saldos por carteira.
- `RealtimeRefresh` para atualização via Supabase Realtime.
- `AssinaturaInfo` (trial/Pro/Super/vencimento).
- Importação OFX.
- `ProBloqueio` quando o trial/acesso terminou.

### 6.2 Transações
- Criar (modal), editar e excluir via rotas de API (evita CORS).
- Campos: tipo (`entrada`/`saida`), valor, descrição, natureza (`negocio`/`pessoal`), categoria (select com as categorias do tenant, opcional), carteira (opcional), data.
- `origem`: `manual` ou `ofx`; `external_id` evita duplicidade de OFX.
- O modelo atual não conta nem limita transações no app: `transacoesMes`/`limite`/`percentual` existem apenas por compatibilidade e retornam `0`/`null`.

### 6.3 Categorias
- Por tenant (`categorias`).
- CRUD em Configurações → Categorias (criar, renomear, excluir).
- Seed inicial vem de `categorias_padrao`, via trigger `handle_new_user`.
- Categorias padrão são **fonte única no banco** (ver 7.5).

### 6.4 Carteiras
- Por tenant (`carteiras`): nome, tipo (`banco`, `digital`, `dinheiro`, `outro`), saldo inicial, cor.
- Saldo calculado dinamicamente: `saldo_inicial + entradas − saídas` (nunca armazenado).
- Se o saldo inicial for > 0, o app lança uma transação de abertura com a natureza escolhida.
- KPIs de saldo por carteira no relatório.
- Carteira é opcional na transação.

### 6.5 Recorrentes (`/pro/recorrentes`)
- Frequências: **mensal**, **parcelado** (nº de parcelas) e **único**.
- Campos: descrição, valor, tipo, **natureza (negócio/pessoal)**, dia do mês, data de início, total/pagas, ativo, **`proximo_vencimento`** (mensal).
- Cada item recebe um **status calculado pela data** (`lib/recorrentes.ts`): **Vencido há N dias**, **Vence hoje**, **Em dia** ou **Quitado**.
  - **Único:** vencido quando a data prevista já passou sem baixa.
  - **Parcelado:** a próxima parcela vence em `data_inicio + parcelas_pagas` meses; o app mostra `N/M`, quantas parcelas já venceram e uma barra de progresso.
  - **Mensal:** usa `proximo_vencimento`; cada baixa avança +1 mês. O app mostra a competência pendente e quantas competências estão em atraso.
- **Resumo no topo** quando há vencidos: quantidade de lançamentos e total vencido (valor × ocorrências). Lista ordenada com vencidos primeiro.
- **Dar baixa** abre um modal com a parcela/competência que está sendo paga, o vencimento, os dias de atraso e a prévia do estado após confirmar. A baixa cria a transação no histórico e atualiza o recorrente:
  - **Único:** quita e desativa.
  - **Parcelado:** incrementa `parcelas_pagas`; desativa ao pagar a última.
  - **Mensal:** mantém ativo e avança `proximo_vencimento` em 1 mês.
- Lista com remoção; modal de baixa com data localizada, natureza, carteira e categoria.
- Botão “Pausar” foi removido (bloqueio CORS no Supabase).

### 6.6 Previsão de caixa (`/pro/previsao`)
- Projeta um **mês alvo selecionável** (este mês, próximo, +2… até +5) com a fórmula: `base histórica + ajuste de recorrências` por natureza.
  - **Base histórica:** média dos 3 meses fechados (só meses após a criação da conta; se não houver nenhum, usa o ritmo do mês atual).
  - **Ajuste de recorrências:** o que cada recorrente representa no mês alvo menos o que ele já pesa na média histórica (evita dupla contagem). O histórico de uma recorrência é reconhecido por `recurring_id`, ou por descrição + valor + tipo no mesmo mês.
  - **Pendências em atraso:** parcelas/competências vencidas entram uma única vez no saldo projetado (não no card do mês).
- **Saldo projetado até o fim do mês alvo:** saldo atual + restante do mês atual (lançamentos cadastrados) + pendências em atraso + soma das previsões dos meses entre o próximo e o alvo.
- No mês atual, o card soma o **realizado até hoje + o restante já cadastrado** e os detalhes mostram essa composição (realizado, restante agendado, pendências e ritmo).
- Mostra **duas seções separadas**: 💼 **Negócio** (entradas/saídas/lucro previstos) e 🏠 **Pessoal** (recebeu/gastou/resultado previstos), cada uma com seu próprio detalhamento, confiança e comparativo. O **saldo projetado** no topo soma o saldo atual das carteiras + o que ainda falta acontecer neste mês (lançamentos cadastrados e não vencidos) + lucro previsto das duas naturezas.
- Base de cada natureza usa apenas transações e recorrências daquela natureza (`recurring.natureza`, definida no cadastro ou na baixa).
- Implementação única em `lib/previsao.ts` (a rota `/api/pro/previsao` foi removida).
- Pro/Super (trial também acessa).

### 6.7 Relatório (`/pro/relatorio`)
- Filtro por período: este mês, mês passado, últimos 3/6 meses, este ano, personalizado.
- Query params `?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` com sanitização e fallback.
- **Resumo separado por natureza:** 💼 Negócio (entradas, saídas, lucro, margem) e 🏠 Pessoal (recebeu, gastou, líquido), cada um com nº de transações e ticket médio.
- **Sobrou de verdade** (negócio + pessoal) em destaque, com comparação ao período anterior de mesmo tamanho (variação %).
- Gráficos: donuts de entradas/saídas para Negócio e Pessoal; evolução mensal com alternância Negócio/Pessoal; barras por categoria separadas por natureza.
- Saldos por carteira (não filtrados; valor atual, com paginação das transações).
- Exportação CSV: BOM UTF-8, separador `;`, seções Resumo (inclui margem e tickets médios), Movimentações de Negócio e Pessoais, e categorias separadas por natureza.
- Consultas de transações paginadas (sem o limite silencioso de 1.000 linhas). A rota `/api/pro/relatorio` foi removida (não era usada).

### 6.8 Admin (`/admin`)
- Exclusivo `super`; usa `service_role`.
- Lista tenants com: negócio, dono, **localidade**, plano, vencimento (com alerta amarelo ≤3d / vermelho vencido), status da assinatura, último pagamento, total de transações.
- Ações: mudar plano (`free`/`pro`/`super`), definir vencimento (+1 mês), excluir tenant.
- Exclusão: apaga o tenant (cascade) e depois os logins em `auth.users`; se algum login falhar, retorna `warning` e o painel mostra alerta.
- Busca por negócio, e-mail ou localidade.

### 6.9 Landing e divulgação
- Landing na raiz, no idioma da localidade detectada do visitante (BR: pt-BR/BRL; EUA: en/USD), com seções: como funciona, recursos, metas, carteiras, histórias (fictícias, sinalizadas), planos, FAQ e CTA.
- WhatsApp flutuante na landing (inferior esquerdo) e no app (superior direito).
- `/divulgar`: banner 1080×1920 para Status/Stories.
- `/termos` e `/privacidade`: páginas públicas em português, ainda em construção.

### 6.10 Configurações (`/configuracoes`)
Abas: **Perfil**, **Categorias**, **Carteiras**, **Cartões**, **Aparência** (no celular, grade de 3 colunas). O tema claro/escuro fica no menu lateral/painel “Mais”; Aparência cuida do idioma.
- Perfil: nome do negócio + tipo; e-mail somente leitura.
- Zona de perigo: redefinir app (digitando `RESETAR`) apaga transações, recorrências, metas, carteiras e categorias; recria as categorias padrão no idioma da localidade. Conta/login/plano são mantidos.

### 6.11 Metas (`/metas`)
- Liberada para **todos com acesso ativo** (não é exclusiva do Pro).
- Tipos: 💰 **Economia** (aportes manuais), 📈 **Receita** (entradas do período), 🎯 **Lucro** (entradas − saídas) e 🚦 **Limite de gastos** (saídas; estourar é ruim).
- Cada meta tem escopo (Negócio/Pessoal/Todos), categoria opcional, valor alvo, data de início e fim opcional, e periodicidade **Única** ou **Mensal** (a mensal reinicia todo mês).
- Cálculo em `lib/metas.ts`: progresso (% e quanto falta), estado (em andamento, concluída, estourada, vencida), ritmo esperado até hoje (atrasada/no ritmo/adiantada) e dias restantes.
- Cards com barra de progresso, resumo (ativas, concluídas, atrasadas), arquivar/reativar, editar e excluir.
- Aportes das metas de economia ficam em `meta_aportes` (não viram despesa no relatório); é possível remover um aporte.
- Resumo do saldo inicial da meta: o progresso automático é calculado no servidor com as transações do período.

### 6.12 Onboarding e ajuda
- **Boas-vindas:** modal no primeiro acesso ao dashboard, com opções “Fazer tour rápido” ou “Começar sozinho” (marcado em `users.welcome_visto_em`).
- **Checklist de primeiros passos:** card no dashboard com 8 passos que se completam pelos dados reais (transação, carteira, transferência, cartão, categoria personalizada, aparência/idioma, meta, recorrente), barra de progresso e “Dispensar” (`users.onboarding_dispensado_em`). Tema/idioma completam na hora, sem recarregar.
- **Tour spotlight:** 13 passos cobrindo dashboard (menu, lançamento, próximos, histórico), lançamentos, recorrentes, previsão, relatório, metas, configurações (abas, carteiras/transferências, cartões) e ajuda. Vive no `TourProvider` do layout raiz (persiste entre navegações); concluído em `users.tour_concluido_em` e volta ao dashboard no fim.
- **Empty states com CTA e link de ajuda** nas telas de transações, recorrências, metas, categorias e carteiras (`components/empty-state.tsx`).
- **Ajuda contextual:** botão `?` flutuante em todas as telas autenticadas abre um drawer com o guia da tela atual; `/ajuda` reúne todos os guias. Conteúdo bilíngue em `lib/ajuda-conteudo.ts`.
- Estado do onboarding é salvo pela rota `/api/onboarding`.

### 6.13 Transferências e cartões
- **Transferência entre carteiras** (`transferencias`): move dinheiro entre duas carteiras sem virar receita/despesa. Os saldos por carteira (dashboard, `/api/carteiras/saldos` e relatório) descontam da origem e somam no destino; o total geral não muda. Modal no card “Saldos por carteira”, com histórico das últimas transferências e exclusão. Tipos de carteira agora aceitam `cartao`.
- **Cartões de crédito** (`cartoes`): nome, limite, dia de fechamento e dia de vencimento. Cada cartão cria automaticamente uma carteira do tipo `cartao` (ex.: “Cartão Nubank”) que guarda a dívida da fatura.
  - Compras no cartão são lançamentos normais nessa carteira (saída); pagamentos da fatura são transferências da conta para a carteira do cartão (não contam a despesa duas vezes).
  - O dashboard mostra, por cartão: dívida em aberto, % do limite usado, limite disponível, próximo vencimento e o botão “Pagar fatura” (abre a transferência preenchida).
  - Gerenciamento em Configurações → Cartões (criar, editar, excluir; a carteira e os lançamentos são mantidos ao excluir o cartão).
  - `lib/cartoes.ts` calcula próxima data e resumo; `lib/transferencias.ts` ajusta saldos.
- **Exclusão sincronizada:** cartão e carteira própria são excluídos juntos quando a carteira não tem lançamentos nem transferências; com histórico, a API bloqueia (409). Excluir a carteira de um cartão também exclui o cartão. Transferências bloqueiam a exclusão da carteira (antes elas seriam apagadas em cascata).

### 6.14 Versão e novidades
- Versão em `lib/versao.ts`: `package.json.version` (semver, bump por release) + SHA curto do commit do deploy (Vercel), exibida no login e no rodapé do app.
- `/novidades`: notas de atualização curadas em `lib/novidades.ts` (versão, data, título e itens, PT/EN), da mais recente para a mais antiga. Link no rodapé e no drawer de ajuda; um pontinho indica novidade não vista (`dp-versao-vista` no localStorage).

### 6.15 Pagamento automático (Asaas)
- Checkout do Asaas (`lib/asaas.ts` + `/api/assinatura/checkout`): assinatura recorrente mensal no cartão, em BRL (R$ 19,90), para contas BR quando a chave está configurada. Grava/atualiza a linha em `subscriptions` (`status = pending`, `provedor_checkout_id`).
- Webhook `/api/webhooks/asaas`: valida o header `asaas-access-token`; identifica o tenant por `externalReference` (id do tenant), `provedor_checkout_id`, `provedor_assinatura_id` ou `provedor_cliente_id`; em pagamento confirmado grava `subscriptions.status = authorized` + `proxima_cobranca` (+32 dias, ou a data existente se maior) e `tenants.plano = pro`/`plano_vencimento`. Em cancelamento marca `cancelled`, mantendo o acesso até o vencimento.
- `getStatusPlano()` só considera assinatura `authorized` se `proxima_cobranca` não estiver vencida.
- Telas de retorno em `/assinatura/[resultado]` (sucesso, cancelado, expirado).
- **Cancelamento no app:** botão no card de assinatura ativa chama `DELETE /v3/subscriptions/{id}` no Asaas e marca a linha local como `cancelled`; o acesso segue até o vencimento já pago. Troca de cartão não é feita (dados de cartão = escopo PCI): fica com o suporte ou um novo checkout.
- Variáveis: `ASAAS_API_KEY`, `ASAAS_BASE_URL` (sandbox por padrão) e `ASAAS_WEBHOOK_TOKEN`.

### 6.16 Suporte e atendimento
- Canal de atendimento **dentro do app** (`/suporte`), substituindo os links de WhatsApp.
- O usuário abre um **ticket** com título e descrição; o sistema guarda o e-mail e o celular do perfil como contato (`tickets.contato_email`/`contato_telefone`).
- Conversa por thread (`ticket_mensagens`), com status **aberto** (aguardando suporte), **respondido** ou **fechado**; o usuário pode responder, fechar e reabrir ao responder.
- Super atende em `/admin/suporte` (link “💬 Suporte” no painel admin), e o item **Suporte** do menu do super aponta direto para essa tela: vê todos os tickets, filtra por status, busca por título/e-mail/negócio, responde e abre/fecha.
- Escritas passam pelas rotas de servidor (`/api/suporte/*`, service_role); o cliente só lê (RLS por tenant ou `is_super()`).
- **Notificações de atividade (badge no menu):** cada ticket tem `visto_usuario_em` e `visto_super_em`; qualquer atividade (resposta, nova mensagem, abertura, fechamento ou reabertura) atualiza `atualizado_em` e marca como visto apenas quem agiu. O outro lado fica com o ticket não visto até abrir a tela de suporte, que chama `POST /api/suporte/vistos`. O badge consulta `GET /api/suporte/notificacoes` a cada 60s, ao voltar para a aba e a cada navegação.
- O badge aparece na sidebar e no painel “Mais” do celular, tanto para o usuário quanto para o super. Não há push/e-mail de notificação: por enquanto as notificações são os badges no app.

---

## 7. Banco de dados

Projeto Supabase: `fagwraaypkluvpwqwbot` (região South America / São Paulo).

### 7.1 Tabelas

| Tabela | Colunas principais | Uso |
|---|---|---|
| `tenants` | `id`, `nome_negocio`, `tipo`, `plano`, `plano_vencimento`, `criado_em`, `atualizado_em` | Um registro por cliente |
| `users` | `id` (=auth uid), `tenant_id`, `nome`, `email`, `role`, `welcome_visto_em`, `onboarding_dispensado_em`, `tour_concluido_em` | Perfil público ligado ao Auth |
| `transactions` | `id`, `tenant_id`, `tipo`, `valor`, `descricao`, `categoria` (texto), `natureza`, `data`, `origem`, `carteira_id`, `external_id`, **`recurring_id`**, timestamps | Lançamentos |
| `categorias` | `id`, `tenant_id`, `nome`, `tipo`, `natureza`, `criado_em` | Categorias por tenant |
| `categorias_padrao` | `id` (int), `nome`, **`nome_en`**, `tipo`, `natureza_sugerida` | Seed global (fonte única) |
| `carteiras` | `id`, `tenant_id`, `nome`, `tipo`, `saldo_inicial`, `cor`, timestamps | Contas/bancos |
| `recurring` | `id`, `tenant_id`, `descricao`, `valor`, `tipo`, `natureza`, `dia_do_mes`, `ativo`, `frequencia`, `data_inicio`, `total_parcelas`, `parcelas_pagas`, **`proximo_vencimento`**, `criado_em` | Contas recorrentes |
| `metas` | `id`, `tenant_id`, `nome`, `tipo`, `natureza`, `valor_alvo`, `data_inicio`, `data_fim`, `periodicidade`, `categoria`, `ativo`, timestamps | Metas financeiras |
| `meta_aportes` | `id`, `meta_id`, `tenant_id`, `valor`, `data`, `observacao`, `criado_em` | Aportes das metas de economia |
| `transferencias` | `id`, `tenant_id`, `carteira_origem_id`, `carteira_destino_id`, `valor`, `data`, `descricao`, `criado_em` | Transferências entre carteiras |
| `cartoes` | `id`, `tenant_id`, `carteira_id`, `nome`, `limite`, `dia_fechamento`, `dia_vencimento`, `cor`, `ativo`, timestamps | Cartões de crédito |
| `tickets` | `id`, `tenant_id`, `autor_id`, `titulo`, `descricao`, `status`, `contato_email`, `contato_telefone`, `visto_usuario_em`, `visto_super_em`, timestamps | Tickets de suporte |
| `ticket_mensagens` | `id`, `ticket_id`, `tenant_id`, `autor_id`, `autor_tipo`, `mensagem`, `criado_em` | Conversa dos tickets |
| `subscriptions` | `id`, `tenant_id`, `plano`, `status`, `proxima_cobranca`, `ultimo_pagamento`, `mp_preapproval_id`, timestamps | Legado de assinatura (0 linhas hoje) |
| `payment_links` | `id`, `tenant_id`, `valor`, `descricao`, `status`, `transaction_id`, `mp_preference_id` | Legado Mercado Pago (0 linhas, sem uso) |
| `vw_lucro_diario` | view `tenant_id`, `data`, `entrou`, `saiu`, `lucro` | Agregação auxiliar |

### 7.2 Relacionamentos e exclusão em cascata

Todas as FKs para `tenants.id` são **ON DELETE CASCADE**:

```
carteiras.tenant_id      -> tenants.id [CASCADE]
categorias.tenant_id     -> tenants.id [CASCADE]
payment_links.tenant_id  -> tenants.id [CASCADE]
recurring.tenant_id      -> tenants.id [CASCADE]
subscriptions.tenant_id  -> tenants.id [CASCADE]
transactions.tenant_id   -> tenants.id [CASCADE]
users.tenant_id          -> tenants.id [CASCADE]
metas.tenant_id          -> tenants.id [CASCADE]
meta_aportes.tenant_id    -> tenants.id [CASCADE]
meta_aportes.meta_id     -> metas.id [CASCADE]
transferencias.tenant_id -> tenants.id [CASCADE]
transferencias.carteira_origem_id  -> carteiras.id [CASCADE]
transferencias.carteira_destino_id -> carteiras.id [CASCADE]
cartoes.tenant_id       -> tenants.id [CASCADE]
cartoes.carteira_id     -> carteiras.id [SET NULL]
transactions.carteira_id -> carteiras.id [SET NULL]
transactions.recurring_id -> recurring.id [SET NULL]
payment_links.transaction_id -> transactions.id [SET NULL]
```

Excluir um tenant apaga automaticamente todos os dados dele; depois a API remove os logins em `auth.users`.

### 7.3 Funções e triggers

| Objeto | Papel |
|---|---|
| `get_user_tenant()` | `tenant_id` do usuário autenticado (usada nas policies). |
| `is_super()` | Verifica se o tenant do usuário é `super`. |
| `pode_inserir_transacao(tenant_id)` | Permite INSERT para `pro`/`super`; para `free`, limita a **30/mês** (regra antiga — ver 13). |
| `count_monthly_transactions()` | Contagem mensal (legado). |
| `handle_new_user()` | Trigger em `auth.users` AFTER INSERT: cria tenant (`free`), `public.users` e copia `categorias_padrao` (usa `nome_en` se `localidade='EUA'`). |
| `set_atualizado_em()` | Trigger de `atualizado_em` em `carteiras`, `subscriptions`, `tenants`, `transactions`. |
| `custom_access_token_hook()` | Existe no banco, mas não é usado pelo app. |
| `expirar_planos_vencidos()` | **NÃO EXISTE** no banco, embora `/admin` tente chamar via RPC (erro silencioso). |

### 7.4 RLS

RLS **habilitado em todas as tabelas públicas**. Resumo:

- `carteiras`, `categorias`, `recurring`, `payment_links`: policy `ALL` com `tenant_id = get_user_tenant()`.
- `metas`, `meta_aportes`: policy `ALL` com `tenant_id = get_user_tenant()` (grants só para `authenticated`).
- `transferencias`, `cartoes`: policy `ALL` com `tenant_id = get_user_tenant()` (grants só para `authenticated`).
- `transactions`: SELECT/UPDATE/DELETE com tenant; INSERT exige tenant **e** `pode_inserir_transacao`.
- `tenants`: SELECT e UPDATE apenas do próprio tenant.
- `users`: SELECT do próprio tenant; INSERT/UPDATE apenas do próprio `id`.
- `subscriptions`: SELECT do tenant; INSERT/UPDATE do tenant (legado).
- `categorias_padrao`: SELECT público (`anon` + `authenticated`).

### 7.5 Categorias padrão — fonte única no banco

A tabela `categorias_padrao` é a **única fonte**. O código (`lib/categorias-localidade.ts`) só lê o banco.

**Adicionar categoria padrão (sem tocar em código):**

```sql
insert into public.categorias_padrao (nome, nome_en, tipo, natureza_sugerida)
values ('Pets', 'Pets', 'saida', 'pessoal');
```

**Remover:**

```sql
delete from public.categorias_padrao where nome = 'Lazer';
```

**Como aplica:**
- **Novo cadastro:** trigger copia a tabela; `localidade='EUA'` usa `nome_en`, senão `nome`.
- **Localidade definida no cadastro:** não há troca de localidade no app. O dashboard mantém as categorias padrão no idioma da conta com `localizarCategoriasPadrao` (idempotente); o reset as recria no idioma da localidade.
- **Reset da conta:** lê a tabela **antes** de apagar qualquer coisa; se a leitura falhar, nada é apagado.
- Sem `nome_en`, o app usa `nome` como fallback.

> Existe no código um pequeno mapa de nomes legados (`Vendas`, `Serviços`, `Contas/Internet`…) usado só para contas criadas pelo reset antigo. Categorias novas não precisam dele.

### 7.6 Exclusão de tenant

Ordem em `/api/admin/excluir-tenant`:

1. Busca os usuários do tenant.
2. Apaga o tenant (cascade em dados).
3. Apaga cada login em `auth.users` via `service_role`.
4. Se algum login falhar, retorna `warning` para remoção manual em Authentication → Users.

---

## 8. API (rotas internas)

| Rota | Métodos | Proteção | Função |
|---|---|---|---|
| `/api/perfil` | GET, PATCH | Auth | Lê/atualiza negócio, localidade e idioma |
| `/api/categorias` | GET, POST | Auth | Lista/cria categorias |
| `/api/categorias/[id]` | PATCH, DELETE | Auth + tenant | Renomeia/exclui categoria |
| `/api/carteiras` | GET, POST | Auth | Lista/cria carteiras |
| `/api/carteiras/[id]` | PATCH, DELETE | Auth + tenant | Edita/exclui carteira |
| `/api/carteiras/saldos` | GET | Auth | Saldos calculados |
| `/api/transactions/criar` | POST | Auth + acesso ativo | Cria transação |
| `/api/transactions/editar` | POST | Auth + acesso ativo | Edita transação |
| `/api/transactions/excluir` | POST | Auth + acesso ativo | Exclui transação |
| `/api/transactions/importar-ofx` | POST | Auth + acesso ativo | Importa OFX (máx. 1.000) |
| `/api/pro/recorrentes` | POST, DELETE | Pro/Super + acesso | Cria/exclui recorrência |
| `/api/pro/recorrentes/registrar` | POST | Pro/Super + acesso | Registra ocorrência |
| `/api/conta/resetar` | POST | Auth + `RESETAR` | Apaga dados do tenant e recria categorias |
| `/api/metas` | POST, PATCH, DELETE | Auth + acesso | Cria, edita, arquiva ou exclui meta |
| `/api/metas/aportes` | POST, DELETE | Auth + acesso | Registra ou remove aporte de meta |
| `/api/onboarding` | POST | Auth | Marca boas-vindas/checklist/tour como vistos |
| `/api/transferencias` | POST, DELETE | Auth + acesso | Cria/exclui transferência entre carteiras |
| `/api/cartoes` | GET, POST, PATCH, DELETE | Auth + acesso | Gerencia cartões (cria a carteira vinculada) |
| `/api/assinatura/checkout` | POST | Auth | Cria checkout de assinatura no Asaas |
| `/api/assinatura/cancelar` | POST | Auth | Cancela a assinatura no Asaas e localmente |
| `/api/suporte/tickets` | POST | Auth | Abre um ticket de suporte |
| `/api/suporte/mensagens` | POST | Auth (dono ou super) | Responde um ticket |
| `/api/suporte/status` | PATCH | Auth (dono ou super) | Abre/fecha um ticket (atualiza `atualizado_em` e marca visto para quem agiu) |
| `/api/suporte/notificacoes` | GET | Auth | Conta tickets não vistos pela parte atual (timestamps) |
| `/api/suporte/vistos` | POST | Auth | Marca como vistos os tickets visíveis para a parte atual |
| `/api/webhooks/asaas` | POST | Token do Asaas | Libera/atualiza assinatura (service_role) |
| `/api/admin/mudar-plano` | POST | Super | Altera plano |
| `/api/admin/definir-vencimento` | POST | Super | Define início → vencimento +1 mês, plano `pro` |
| `/api/admin/excluir-tenant` | POST | Super | Exclusão completa |

> Rotas de Mercado Pago e webhook foram **removidas**.

---

## 9. Fluxos principais

### 9.1 Cadastro
1. `/cadastro` (no idioma detectado) coleta e-mail, senha, nome do negócio e tipo; a localidade vem da detecção do visitante (sem seletor).
2. `supabase.auth.signUp` grava `nome_negocio`, `tipo`, `localidade`, `idioma`.
3. Trigger `handle_new_user` cria tenant + user + categorias padrão no idioma.
4. App grava cookie/localStorage do idioma e vai para `/dashboard`.

### 9.2 Login
1. `/login` (no idioma da localidade detectada) autentica.
2. Lê `/api/perfil`, define idioma inicial (perfil → localidade → pt-BR).
3. Grava cookie/localStorage e vai para `/dashboard`.

### 9.3 Troca de idioma
1. Configurações → Aparência.
2. `setLocale` atualiza estado, cookie e localStorage.
3. `PATCH /api/perfil` grava `idioma` no metadata do Auth.
4. `router.refresh()` re-renderiza server components.

> A localidade não é editável no app: vem da detecção no cadastro (ou do perfil existente).

### 9.4 Assinatura
Ver seção 4.3.

### 9.5 Expiração
1. `getStatusPlano()` calcula trial/assinatura/vencimento.
2. Sem acesso → `ProBloqueio` no dashboard e 403 nas APIs.
3. Tenant expirado volta para `free` (fire-and-forget).

### 9.6 Exclusão de usuário pelo admin
Ver seção 7.6.

---

## 10. i18n — como funciona hoje

- **Idiomas:** `pt-BR` e `en`. Espanhol está previsto, não implementado.
- **Português é o texto-fonte** no código. `messages/pt-BR.json` está vazio (`{}`).
- **Inglês:** `messages/en.json` com **1.444 chaves** (~90 KB), incluindo regras dinâmicas (R$, %, datas, meses, plurais).
- **Motor:** `lib/i18n.tsx` traduz o DOM via `MutationObserver` (texto, `placeholder`, `title`, `aria-label`, `alt`, `value`, `label`), além de `confirm`/`prompt`/`alert` e `document.title`.
- **`useT()`** para chaves explícitas; `translateString` para strings soltas.
- **`LanguageProvider`**:
  - lê cookie/localStorage;
  - sincroniza perfil nas rotas autenticadas;
  - não atua nas páginas públicas já localizadas pelo servidor (seção 5.4);
  - persiste `idioma` ao trocar.
- **Conteúdo do usuário não é traduzido** (descrições, nomes de categorias personalizadas, nomes de carteiras).
- **CSV:** cabeçalhos, seções e formatos seguem o idioma/localidade.
- ⚠️ `messages/en.json` ainda contém chaves antigas de Mercado Pago, sem uso.

---

## 11. SEO

**Implementado:**
- Metadata global em `app/layout.tsx` (`metadataBase`, title template, description, keywords, canonical, OG, Twitter, robots).
- Landing com metadata própria por localidade detectada (PT/BRL ou EN/USD) + **JSON-LD `SoftwareApplication`** (ofertas na moeda da localidade, mensal/anual).
- `app/robots.ts`: permite público, bloqueia `/dashboard`, `/admin`, `/configuracoes`, `/pro/`, `/api/`.
- `app/sitemap.ts`: `/`, `/cadastro`, `/login`, `/divulgar`, `/termos`, `/privacidade`.
- `app/opengraph-image.tsx` e `app/twitter-image.tsx` (1200×630, runtime Node — sem `runtime='edge'`).
- Páginas públicas indexáveis.

**Pendente:**
- Páginas de conteúdo SEO (`/controle-financeiro-para-mei`, `/lucro-do-dia`, `/calculadora-de-lucro`).
- JSON-LD `FAQPage`.
- Google Search Console (DNS TXT).
- Analytics (Plausible ou GA4 — decisão pendente).
- Sentry free / monitoramento de erros.
- Validar Core Web Vitals.

---

## 12. Checklist por fases (histórico)

### Fase 0 — Fundação
- [x] Nome provisório “Daily Profit”
- [x] Domínio dailyprofit.com.br + SSL
- [x] Contas Supabase, Vercel, Resend, GitHub
- [ ] Verificar INPI (marca)

### Fase 1 — Banco de dados
- [x] Tabelas principais, RLS, funções, triggers, view
- [x] Seed de categorias padrão (15)
- [x] `handle_new_user` (tenant + user + categorias)
- [x] Leitura pública de `categorias_padrao`
- [x] `ultimo_pagamento` em `subscriptions`
- [x] `plano` aceita `super`
- [x] **`nome_en` em `categorias_padrao`** (fonte única BR/EUA)
- [ ] Testar isolamento entre 2 tenants (teste formal)

### Fase 2 — Auth e onboarding
- [x] Cadastro, login, recuperação de senha
- [x] Proxy de proteção de rotas
- [x] Onboarding via trigger
- [x] Logout
- [x] SMTP Resend (rate limit resolvido)
- [x] Telas de auth localizadas pela localidade do visitante (BR: PT, EUA: EN)
- [x] Localidade + idioma no cadastro

### Fase 3 — Core
- [x] Registrar/editar/excluir transações
- [x] Separação pessoal/negócio
- [x] Lucro do dia e resumo do mês
- [x] Realtime
- [x] Navegação por data
- [x] Categorias e carteiras na transação
- [x] FABs + modal
- [x] OFX (BR/EUA)
- [x] Saudação pelo nome do negócio

### Fase 4 — Limites + paywall
- [x] Limite antigo de 30/mês (substituído)
- [x] Banner 80% e modal 100% (código legado em `paywall.tsx`)
- [x] **Modelo atual: 7 dias grátis + assinatura obrigatória**
- [x] `ProBloqueio` + `AssinarButton`
- [ ] E-mail pós-valor (7 dias) — adiado

### Fase 5 — Mercado Pago
- [REMOVIDO] Rotas, webhook, dependências e Payment Brick
- [REMOVIDO] Fluxo de assinatura recorrente automática
- [ATIVO] WhatsApp + liberação manual
- [ ] Definir provedor de cobrança automática no futuro (se houver)
- [x] Asaas no Brasil (checkout + webhook); Stripe nos EUA ainda pendente

### Fase 6 — Link de cobrança
- [REMOVIDO] Exigia OAuth + Split de Pagamentos

### Fase 7 — Pro
- [x] Previsão de caixa
- [x] Previsão revisada: base histórica + ajuste de recorrências + atrasos + saldo projetado
- [x] Recorrentes (mensal/parcelado/único)
- [x] Status de vencimento + resumo de atrasos + baixa contextual
- [x] Relatório por período + CSV
- [x] Relatório com Negócio e Pessoal separados, margem, tickets médios, comparação com período anterior
- [x] Gráficos (evolução, donut, categorias)
- [x] Saldos por carteira
- [x] Acesso Pro/Super
- [ ] Relatório por e-mail — adiado

### Fase 8/18 — Landing + SEO
- [x] Landing, preços, carteiras, WhatsApp
- [x] robots, sitemap, OG, Twitter image
- [x] Metadata global
- [x] JSON-LD SoftwareApplication
- [ ] Páginas de conteúdo SEO
- [ ] FAQPage
- [ ] Search Console, Analytics, Sentry, Core Web Vitals

### Fase 9 — Lançamento
- [x] Domínio, SSL, Termos, Privacidade, Footer, Suporte, `/divulgar`
- [ ] Backup automático do Supabase
- [ ] Monitoramento de erros
- [ ] Testes com 5–10 autônomos reais

### Fase 10 — UX mobile
- [x] Contraste, `color-scheme: light`, FABs, carteira em linha separada, WhatsApp reposicionado

### Fase 11 — Admin
- [x] Plano `super`, `is_super`, `service_role`
- [x] Mudar plano, definir vencimento, excluir tenant
- [x] Status/último pagamento/vencimento, alertas
- [x] **Coluna Localidade**
- [x] **Datas por localidade do tenant**
- [x] Aviso quando login não é removido
- [ ] Badge “Concedido” para Pro sem assinatura
- [ ] Coluna “Última atividade”
- [ ] Criar ou remover a RPC `expirar_planos_vencidos`

### Fase 12 — Categorias
- [x] Tabela + RLS + endpoints + aba
- [x] Select no modal
- [x] **Categorias padrão em PT/EN orientadas pelo banco**
- [x] Reset recria no idioma da localidade

### Fase 13 — WhatsApp
- [x] Botões de assinatura via WhatsApp
- [x] Mensagem pré-preenchida
- [x] `AssinaturaInfo` + renovação
- [x] Textos de Termos atualizados

### Fase 14 — Carteiras
- [x] Tabela + endpoints + aba
- [x] Select no modal + nome na lista
- [x] KPIs no relatório
- [x] Saldo dinâmico
- [x] Saldo inicial com natureza

### Fase 15 — Redesign
- [x] Paleta emerald/zinc, Inter, botões/cards/inputs
- [x] Sidebar + bottom nav
- [x] Todas as telas principais redesenhadas
- [x] WhatsApp reposicionado

### Fase 16 — Divulgação
- [x] `/divulgar` 1080×1920 + legenda

### Fase 17 — Perfil
- [x] GET/PATCH `/api/perfil`
- [x] Aba Perfil
- [x] E-mail somente leitura
- [x] Nome reflete no dashboard

### Fase 19 — Localidade BR/EUA + i18n
- [x] `localidade` no cadastro/perfil (`user_metadata`)
- [x] BRL/USD, timezone, data e idioma por localidade
- [x] Sem FX
- [x] Landing/auth no idioma da localidade detectada (BR: PT/BRL; EUA: EN/USD)
- [x] Idioma sincronizado pelo perfil
- [x] OFX BR/EUA
- [x] Categorias padrão PT/EN via banco
- [x] `DateField` localizado
- [x] Admin com localidade e datas por tenant
- [x] Tradução EN (1.444 chaves)
- [x] Landing detecta localidade do visitante (BR: PT/BRL; EUA: EN/USD)
- [x] Telas de auth no idioma da localidade + localidade do cadastro detectada (sem seletor)
- [x] Remover troca de localidade das Configurações
- [ ] Revisar cálculos mensais/vencimento que ainda usam data BR
- [ ] Testar conta EUA de ponta a ponta
- [ ] Testar OFX real de banco americano (quando houver)
- [x] Definir se landing/preços serão localizados ou sempre USD (landing segue a localidade detectada: BR → PT/BRL; EUA → EN/USD)

### Fase 20 — Metas
- [x] Tabelas `metas` + `meta_aportes` com RLS
- [x] Página `/metas` com 4 tipos (economia, receita, lucro, limite)
- [x] Progresso automático por transações + aportes manuais
- [x] Status, ritmo esperado, periodicidade mensal/única
- [x] Menu abaixo de Recorrentes (liberado para todos com acesso)
- [x] Reset da conta apaga metas

### Fase 21 — Onboarding e ajuda
- [x] Modal de boas-vindas no primeiro acesso
- [x] Checklist de primeiros passos derivado dos dados
- [x] Tour spotlight de 13 passos (todas as telas principais)
- [x] Empty states com CTA e link de ajuda
- [x] Drawer de ajuda contextual + central `/ajuda` (PT/EN)
- [x] Flags de onboarding em `users` via `/api/onboarding`

### Fase 22 — Transferências e cartões
- [x] Tabelas `transferencias` e `cartoes` com RLS
- [x] Transferência entre carteiras com ajuste de saldos (dashboard, API e relatório)
- [x] Cartões com carteira própria, limite, fechamento, vencimento e fatura no dashboard
- [x] Pagar fatura via transferência (sem contar a despesa duas vezes)
- [x] Gerenciamento de cartões em Configurações
- [x] Reset da conta apaga transferências e cartões

### Fase 23 — Versão e novidades
- [x] Versão semântica (`package.json`) + SHA do deploy exibidos no login e no rodapé
- [x] Tela `/novidades` com notas curadas PT/EN e indicador de novidade não vista
- [x] Exclusão de cartão/carteira sincronizada e bloqueada com histórico

### Fase 24 — Suporte e atendimento
- [x] Tabelas `tickets` e `ticket_mensagens` com RLS (leitura por tenant ou super)
- [x] APIs de abrir, responder e fechar ticket (service_role)
- [x] Página `/suporte` do usuário com thread, resposta e status
- [x] Painel `/admin/suporte` para o super atender, filtrar e responder
- [x] WhatsApp removido do app e da landing (contato por e-mail/ticket)
- [x] Celular obrigatório no cadastro e editável no perfil
- [x] Notificações de atividade por ticket (respostas, mensagens e fechamento), com badge no menu para usuário e super
- [x] Contadores de status no painel do super (aguardando, respondidos, fechados)

---

## 13. Estado atual e pendências

### 13.1 Concluído recentemente (dez/2026)
- Sistema de localidade BR/EUA (moeda, data, fuso, idioma, OFX).
- Categorias padrão em inglês para contas EUA, com `categorias_padrao.nome_en` como fonte única.
- Renomeação automática de categorias padrão mantida no dashboard; no reset as categorias são recriadas no idioma da conta.
- Campo de data localizado (`components/date-field.tsx`) em dashboard, relatório e recorrentes.
- Painel admin com localidade por tenant e datas no formato de cada tenant.
- Exclusão de tenant com aviso quando o login não pode ser removido do Auth.
- Remoção completa do Mercado Pago (rotas, webhook, dependência).
- Telas de autenticação em inglês.
- Documento do projeto reescrito.
- Landing com detecção automática de localidade do visitante (BR: PT/BRL; EUA: EN/USD), sem cadastro.
- Telas de login, cadastro, esqueci-senha e atualizar-senha no idioma da localidade detectada; localidade do cadastro automática.
- Localidade removida das Configurações (definida no cadastro).
- Previsão de caixa com seções Negócio/Pessoal, saldo projetado e pendências.
- Relatório por período com Negócio/Pessoal separados, margem, ticket médio e comparação com o período anterior.
- Tela de metas (`/metas`) com 4 tipos, progresso automático/manual e status de ritmo.
- Onboarding pós-login: boas-vindas, checklist de primeiros passos, tour spotlight e ajuda contextual (`/ajuda`).
- Transferências entre carteiras e cartões de crédito com fatura no dashboard.

### 13.2 Riscos de segurança confirmados no banco (prioridade alta)
> Todos foram verificados nas policies e grants reais do Supabase.

1. **Escalada para `super` / Pro vitalício / teste infinito via `tenants_update`**
   - A policy permite ao usuário autenticado atualizar qualquer coluna do próprio tenant (o grant de UPDATE cobre as 7 colunas).
   - **Confirmado por exploração (11/12/2026)** com JWT de usuário comum: `plano = 'super'` (204) → acesso administrativo total; `plano = 'pro'` + `plano_vencimento = '2099-12-31'` (204) → Pro para sempre; `criado_em = now()` (200) → **reinicia os 7 dias de teste indefinidamente**.
   - `/admin` confia em `tenants.plano === 'super'` e usa `service_role` → impacto: **acesso administrativo total**.
   - Correção recomendada: revogar UPDATE amplo e conceder apenas `nome_negocio`/`tipo` (perfil) ao `authenticated`; manter `plano`, `plano_vencimento` e `criado_em` só para `service_role`. Em defesa extra, calcular o trial por `auth.users.created_at` (não editável) ou coluna dedicada não exposta.
   - **CORRIGIDO em 11/12/2026:** `revoke all` de `tenants` para `authenticated`/`anon`, mantendo `SELECT` + `UPDATE (nome_negocio, tipo)`. Reteste: os 3 vetores retornaram **403** e a edição do nome do negócio continuou funcionando (204).

2. **Autoassinatura via `subscriptions`**
   - Policies de INSERT/UPDATE permitem ao usuário gravar `status = 'authorized'` no próprio tenant.
   - **Confirmado por exploração**: INSERT com `status='authorized'` retornou 201.
   - `getStatusPlano()` considera `authorized` como Pro.
   - Correção recomendada: revogar INSERT/UPDATE/DELETE de `authenticated` (somente `service_role` escreve), mantendo SELECT.
   - **CORRIGIDO em 11/12/2026:** INSERT/UPDATE/DELETE revogados de `authenticated` e todos os grants de `anon` removidos. Reteste do INSERT `authorized`: **403**.

3. **Troca de tenant via `users_update`**
   - A policy permite atualizar o próprio registro em `public.users`, incluindo `tenant_id`.
   - **Teste de exploração (11/12/2026) retornou 403** (novo row viola RLS), então na prática está bloqueado; manter monitorado caso a policy mude.
   - O app não usa UPDATE em `users`; correção recomendada: remover a policy `users_update`.

### 13.3 Bugs e inconsistências
- **Trial limitado a 30 transações/mês:** a função `pode_inserir_transacao` ainda aplica o limite antigo para `plano='free'`, e durante o trial o tenant continua `free`. Isso contradiz “7 dias com tudo liberado”. Corrigir a função para liberar durante o trial (ou remover o limite).
- **RPC ausente:** `/admin` chama `expirar_planos_vencidos`, que não existe. O erro é capturado, mas a chamada é inútil.
- **Landing vs. app:** a landing já localiza idioma e moeda pelo visitante (BR → PT/BRL; EUA → EN/USD), mas o preço anual da landing não existe no fluxo manual do app e os números não são convertidos por FX (mesmo valor nas duas moedas).
- **Cálculos mensais/vencimento em BR:** `getResumoMes`, `getStatusPlano` e alguns defaults de API usam data de São Paulo mesmo para contas EUA.
- **Admin:** a exibição de datas já segue a localidade do tenant, mas o input de edição de vencimento ainda é nativo e o alerta de confirmação formata em BR.
- **Código morto:** `app/pro/recurrentes/`, componentes `BannerLimite`/`ModalLimiteAtingido` em `paywall.tsx`, chaves MP em `messages/en.json`.
- **Legado MP:** tabelas `payment_links`/colunas `mp_*` e chaves no `.env`, sem uso no código. A dependência `resend` também está instalada e não é importada pelo app.
- **Sem validação real:** nenhum checkout USD verificado e nenhum OFX real de banco americano testado.

### 13.4 Pendências de produto
- Definir provedor de cobrança automática (ou manter WhatsApp indefinidamente).
- Alinhar preço/plano anual entre landing e app.
- Páginas SEO de conteúdo + FAQPage.
- Search Console, Analytics e Sentry.
- Backup automático do Supabase.
- Testes com usuários reais.
- Espanhol (ES) — futuro.

---

## 14. Decisões travadas

1. **WhatsApp é o canal padrão de assinatura; no Brasil há checkout Asaas quando configurado.**
2. **Sem Mercado Pago** no código; rotas e dependência removidas.
3. **7 dias grátis com tudo liberado**; depois, assinatura obrigatória.
4. **Sem cron**: expiração verificada no acesso.
5. **Multi-tenant shared schema** com `tenant_id` + RLS.
6. **Super usa `service_role`** para o painel admin; RLS de super não existe.
7. **tenant_id não vai no JWT**; usa-se `get_user_tenant()`.
8. **Localidade no `user_metadata`**, sem migração de banco.
9. **Sem conversão FX**: localidade só muda a interpretação/exibição.
10. **Páginas públicas (landing + login/cadastro/recuperação) seguem a localidade detectada do visitante** (BR: PT/BRL; EUA: EN/USD). A localidade é definida no cadastro e não é editável no app.
11. **Categorias padrão são fonte única no banco** (`categorias_padrao.nome` + `nome_en`).
12. **Exclusão de tenant é completa** (dados + Auth), com aviso em falha de login.
13. **Saldo de carteira é sempre calculado**, nunca armazenado.
14. **Carteira é opcional** na transação.
15. **Sem app nativo**; web responsivo.
16. **Metas é liberada para todos com acesso ativo**, não é exclusiva do Pro (após o teste, o acesso geral já é bloqueado sem assinatura).

---

## 15. Como rodar o projeto

```bash
# instalar
npm install

# desenvolvimento
npm run dev

# checagem de tipos
npx tsc --noEmit

# build de produção
npm run build

# produção local
npm start
```

**Variáveis de ambiente necessárias (`.env`):**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SENHA_SUPABASE` (usada apenas para inspeções administrativas via script)
- `ASAAS_API_KEY` (pagamentos; sandbox por padrão)
- `ASAAS_BASE_URL` (`https://api-sandbox.asaas.com/v3` ou `https://api.asaas.com/v3`)
- `ASAAS_WEBHOOK_TOKEN` (valida os webhooks do Asaas)

**Configuradas, mas não lidas pelo código do app:**
- `NEXT_PUBLIC_APP_URL` (existe no `.env`, mas não é referenciada no código)
- `RESEND_API_KEY` (usada na configuração de SMTP do Supabase, fora do app)

**Legado (sem uso no código):**
- `MERCADOPAGO_ACCESS_TOKEN`
- `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY`

**Observações de ambiente:**
- OneDrive pode causar `EPERM: operation not permitted, unlink ...\.next\...` no build. Se ocorrer, apague `.next` e rode novamente.
- Se a porta 3001 estiver ocupada por um `next start` antigo, encerre o processo antes de subir um novo build.

---

## 16. Credenciais e acessos

⚠️ **Nunca** coloque chaves, senhas ou tokens neste arquivo. Guarde em gerenciador de senhas.

- **Supabase Project URL:** `https://fagwraaypkluvpwqwbot.supabase.co`
- **Supabase anon key:** no `.env` (é pública)
- **Supabase service_role:** no `.env` e no gerenciador de senhas
- **Supabase DB password:** no gerenciador de senhas
- **Vercel produção:** `https://dailyprofit.com.br`
- **Domínio:** `dailyprofit.com.br` (registro.br)
- **Resend:** SMTP `smtp.resend.com` (usuário `resend`); API key no `.env`/Vercel
- **WhatsApp de suporte:** +55 11 99223-3306
- **Mercado Pago (legado):** chaves ainda no `.env`/Vercel; remover quando possível

---

## 17. Regras de continuidade para IA

1. **Leia este documento antes de responder.** Ele é a fonte da verdade.
2. **Não altere decisões travadas** sem pedido explícito; se houver conflito, avise antes.
3. Ao concluir uma tarefa, **atualize o checklist** e a seção “Estado atual”.
4. Confirme em qual fase estamos antes de começar algo novo.
5. Código novo: **Next.js 16 + App Router + TypeScript + Tailwind v4**.
6. SQL novo: **inclua RLS** e respeite `get_user_tenant()`.
7. Antes de SEO, **verifique o que já existe** (`robots.ts`, `sitemap.ts`, `layout.tsx`).
8. Preserve **isolamento por tenant** e **cobrança manual via WhatsApp**.
9. **Não reintroduza Mercado Pago** sem decisão explícita.
10. Nunca coloque segredos neste arquivo.
11. Se o chat resetar, continue a partir da seção 13 (Estado atual e pendências).

---

## 18. Histórico resumido de mudanças

| Data | Mudança |
|---|---|
| 09/10/2026 | Registro do domínio + deploy inicial |
| 10/2026 | Fases 1–4: banco, auth, dashboard, paywall |
| 10/2026 | Fase 5: Mercado Pago pausado por antifraude |
| 11/2026 | Fases 7–17: Pro, admin, categorias, carteiras, WhatsApp, redesign, divulgação, perfil |
| 12/2026 | Trial de 7 dias + assinatura obrigatória |
| 12/2026 | Localidade BR/EUA + idioma + OFX + categorias EN |
| 12/2026 | `DateField` localizado + admin por localidade |
| 12/2026 | Categorias padrão orientadas pelo banco (`nome_en`) |
| 12/2026 | Exclusão de tenant com aviso de login pendente |
| 10/12/2026 | Documento reescrito e auditado |
| 11/12/2026 | Previsão de caixa revisada (sem dupla contagem, saldo projetado, atrasos, confiança; API morta removida; seções Negócio e Pessoal) |
| 11/12/2026 | Relatório por período com Negócio e Pessoal separados, margem, tickets médios, comparação com período anterior; API morta removida |
| 11/12/2026 | Conversor de moeda do i18n idempotente (não corrompe valores já em formato EN) |
| 11/12/2026 | Metas: nova tela `/metas` (4 tipos, aportes, ritmo, RLS) liberada para todos com acesso |
| 11/12/2026 | Onboarding pós-login: boas-vindas, checklist, tour, empty states e ajuda contextual |
| 19/12/2026 | OFX: PIX/transferências positivas deixaram de ser classificadas como saída (`XFER` não força débito), descrição combina NAME + MEMO, categorias filtradas pela natureza e criação inline na importação |
| 19/12/2026 | Previsão: saldo projetado passa a incluir o restante do mês atual (lançamentos cadastrados ainda não vencidos) |
| 19/12/2026 | Previsão ganha filtro de mês alvo (este mês, próximo, +2…) com saldo acumulado até o fim do mês escolhido |
| 22/12/2026 | Recorrentes: lista carregada no servidor (corrige lista vazia quando o client não tinha sessão); vencidas sempre visíveis com Dar baixa |
| 22/12/2026 | Categorias filtradas pela natureza no modal de baixa, no formulário de metas e no modal de transação (limpa a seleção ao trocar) |
| 22/12/2026 | Transferências entre carteiras e cartões de crédito (carteira própria, fatura, limite, vencimento e pagamento por transferência) |
| 11/12/2026 | Landing ganha seção de Metas (ilustração, menu, planos e FAQ) |
| 11/12/2026 | Segurança: grants de `tenants`/`subscriptions` restringidos (trial infinito, super e autoassinatura bloqueados e retestados) |
| 10/12/2026 | Landing detecta a localidade do visitante (headers): BR em PT/BRL, EUA em EN/USD |
| 10/12/2026 | Auth (login, cadastro, recuperação, nova senha) segue a localidade detectada; seletor de região removido do cadastro; localidade removida das Configurações |
| 11/12/2026 | Recorrentes com status de vencimento, resumo de atrasos e baixa contextual (`recurring.proximo_vencimento`) |
| 11/12/2026 | Dashboard “Próximos lançamentos” com bloco Em atraso e vencimentos corretos (mensal/parcelado/único) |
| 23/12/2026 | Usuário logado que abre a raiz / vai direto para /dashboard (PWA já usa start_url /dashboard) |
| 23/12/2026 | Tema único no menu (removido de Configurações), checklist atualiza na hora e missões/tour ganham transferências, cartões e a tela de lançamentos |
| 23/12/2026 | Versão do app (login/rodapé), tela de novidades, exclusão sincronizada de cartão/carteira com trava |
| 23/12/2026 | Conciliação na importação: linhas já registradas são marcadas e não duplicam; vínculo do external_id no lançamento existente |
| 23/12/2026 | Assinatura automática no Brasil via Checkout Asaas + webhook (acesso liberado só pelo webhook); sandbox validado |
| 23/12/2026 | Cancelamento de assinatura no app (Asaas), com acesso mantido até o vencimento |
| 23/12/2026 | Canal de suporte no app (tickets + aba do super), WhatsApp removido e celular no cadastro/perfil |
| 23/12/2026 | Versão 1.3.0: notificações de atividade no suporte (badge para usuário e super, inclusive fechamento) e notas em `/novidades` |
