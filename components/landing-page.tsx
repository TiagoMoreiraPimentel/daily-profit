import Link from 'next/link'
import { LandingNav } from '@/components/landing-nav'

const WHATSAPP_HREF =
  'https://wa.me/5511992233306?text=' +
  encodeURIComponent('Hello! I came from the Daily Profit website and have a question.')

function BotaoLink({
  href,
  children,
  className = '',
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

export function LandingPage({ logado }: { logado: boolean }) {
  const dashboardHref = logado ? '/dashboard' : '/cadastro'
  const inicioHref = logado ? '/dashboard' : '/cadastro'

  return (
    <div className="landing-page min-h-screen">
      <header className="topo">
        <div className="wrap">
          <Link className="marca" href="#inicio">
            <span className="marca-icone" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 17l5-5 4 4 7-8" />
                <path d="M15 8h5v5" />
              </svg>
            </span>
            Daily Profit
          </Link>
          <LandingNav logado={logado} />
        </div>
      </header>

      <main id="inicio">
        {/* HERO */}
        <section className="heroi">
          <div className="wrap">
            <div>
              <p className="rotulo">For individuals and businesses · B2B + B2C</p>
              <h1>Do you know how much you made today?</h1>
              <p className="sub">
                Record every income and expense in 5 seconds and see what came in, what went out, and what is truly
                left. Keep personal spending separate from business, without spreadsheets. Built for individuals,
                freelancers, sole proprietors, small businesses, retail, and services, B2C and B2B.
              </p>
              <div className="acoes">
                <Link className="botao botao-verde" href={inicioHref}>
                  {logado ? 'Go to dashboard' : 'Start your 7-day trial'}
                </Link>
                <Link className="botao botao-contorno" href="#como-funciona">
                  See how it works
                </Link>
              </div>
              <p className="selos">7-day trial · No credit card to start · Ready in 30 seconds · B2B + B2C</p>
            </div>

            <div className="celular-area">
              <div className="celular" aria-label="Daily Profit screen illustration">
                <div className="tela">
                  <div className="tela-topo">
                    <span>Monday, November 30</span>
                    <b>Today</b>
                  </div>
                  <div className="card-lucro">
                    <small>Left today</small>
                    <div className="grande num">$427.50</div>
                  </div>
                  <div className="mini">
                    <div>
                      <small>In</small>
                      <b className="entrou num">$640.00</b>
                    </div>
                    <div>
                      <small>Out</small>
                      <b className="saiu num">$212.50</b>
                    </div>
                  </div>
                  <ul className="lista">
                    <li>
                      <span className="ic e">✂️</span>
                      <span className="desc">
                        Haircut + shave<small>Chase</small>
                      </span>
                      <b className="entrou num">+$70.00</b>
                    </li>
                    <li>
                      <span className="ic e">💈</span>
                      <span className="desc">
                        3 haircuts<small>Bank of America</small>
                      </span>
                      <b className="entrou num">+$150.00</b>
                    </li>
                    <li>
                      <span className="ic s">🧴</span>
                      <span className="desc">
                        Supplies<small>Wells Fargo</small>
                      </span>
                      <b className="saiu num">−$180.00</b>
                    </li>
                    <li>
                      <span className="ic s">🍔</span>
                      <span className="desc">
                        Lunch <span className="tag-personal">personal</span>
                        <small>Chase</small>
                      </span>
                      <b className="saiu num">−$32.50</b>
                    </li>
                    <li>
                      <span className="ic e">📱</span>
                      <span className="desc">
                        Monthly package<small>Bank of America</small>
                      </span>
                      <b className="entrou num">+$420.00</b>
                    </li>
                  </ul>
                  <span className="fab" aria-hidden="true">
                    +
                  </span>
                </div>
              </div>
              <span className="legenda-ilustracao">screen illustration</span>
            </div>
          </div>
        </section>

        {/* FACTS */}
        <section className="faixa" aria-label="Summary">
          <div className="wrap">
            <ul>
              <li>
                <b>5 seconds</b>
                <span>to record a sale, payment, or expense</span>
              </li>
              <li>
                <b>7 days</b>
                <span>full access while you try it</span>
              </li>
              <li>
                <b>1 screen</b>
                <span>with today&apos;s profit</span>
              </li>
              <li>
                <b>Unlimited</b>
                <span>wallets and accounts included</span>
              </li>
            </ul>
          </div>
        </section>

        {/* PROBLEM */}
        <section className="secao clara" aria-labelledby="t-dor">
          <div className="wrap">
            <p className="rotulo">The problem</p>
            <h2 id="t-dor">You work all day and still cannot tell whether the month made money.</h2>
            <div className="dores">
              <div className="dor">
                <span className="emoji">😵‍💫</span>
                <h3>Your bank balance can mislead you</h3>
                <p>
                  It shows what is in the account, not whether today was good or hard. Customer money, supplier costs,
                  and yours are mixed together.
                </p>
              </div>
              <div className="dor">
                <span className="emoji">📋</span>
                <h3>Spreadsheets fade in a week</h3>
                <p>
                  Opening, filling, and fixing formulas takes time. On a busy day it falls behind and rarely comes back.
                </p>
              </div>
              <div className="dor">
                <span className="emoji">🤔</span>
                <h3>Personal spending can eat profit</h3>
                <p>
                  Groceries, lunch, and household bills leave from the same place as work costs. At the end, it is hard
                  to see what the business really made.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="secao clara" id="recursos" aria-labelledby="t-recursos">
          <div className="wrap">
            <p className="rotulo">Features</p>
            <h2 id="t-recursos">More than tracking income and expenses.</h2>
            <p className="intro">
              Everything is available during the first 7 days; after that, an active subscription keeps access.
            </p>
            <div className="recursos-grid">
              <article className="recurso-card recurso-destaque">
                <span className="recurso-icone">📄</span>
                <h3>OFX statement import</h3>
                <p>
                  Upload <b>.ofx</b> bank files, preview, edit descriptions, choose wallet, personal or business,
                  default category + per-line category, skip duplicates, and jump to start/end.
                </p>
                <ul>
                  <li>Up to 1000 transactions per import</li>
                  <li>
                    Dedupe by <code data-no-translate="">external_id</code>
                  </li>
                  <li>
                    Editable category + <span>No category</span>
                  </li>
                </ul>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">🔁</span>
                <h3>Smart recurring</h3>
                <p>Monthly, installments (Nx), and one-time; value, date, wallet, category, type; add to history.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">📈</span>
                <h3>Cash forecast</h3>
                <p>Next month with history, current pace, average, monthly, installments, and one-time entries.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">📊</span>
                <h3>Period reports</h3>
                <p>This month, last month, recent months, year, custom; category; personal/business; current balances.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">📥</span>
                <h3>CSV export</h3>
                <p>Summary, transactions, category, period, UTF-8, safe delimiter, ready for Excel/CSV.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">🏦</span>
                <h3>Wallets + initial balance</h3>
                <p>Bank, digital, cash, other; unlimited accounts; initial balance; current balance; color; categories.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">🕓</span>
                <h3>History + editing</h3>
                <p>Browse any day, edit, delete, see evolution, updates in real time.</p>
              </article>
              <article className="recurso-card">
                <span className="recurso-icone">🎨</span>
                <h3>Light/dark + language</h3>
                <p>Light/dark mode; language preference saved; money + date formatting; app settings.</p>
              </article>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="secao escura" id="como-funciona" aria-labelledby="t-como">
          <div className="wrap">
            <p className="rotulo">How it works</p>
            <h2 id="t-como">You recorded it. You see the profit. No form, no formula.</h2>
            <ol className="passos">
              <li>
                <h3>Tap + and type the value</h3>
                <p>Income or expense, how much, and which account. Five seconds, between one client and the next.</p>
              </li>
              <li>
                <h3>See the day right away</h3>
                <p>The numbers update on their own: what came in, what went out, and what is left today.</p>
              </li>
              <li>
                <h3>Mark what is personal</h3>
                <p>Lunch and groceries stay separate, and you see the real profit from the business.</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ACCOUNTS */}
        <section className="secao" aria-labelledby="t-carteiras">
          <div className="wrap dupla">
            <div>
              <p className="rotulo">Your accounts</p>
              <h2 id="t-carteiras">Chase, Bank of America, Wells Fargo, and everywhere else, totaled in one place.</h2>
              <ul className="checks">
                <li>
                  <div>
                    <b>Each account becomes a wallet</b>
                    <span>Chase, Bank of America, Wells Fargo, cash on hand. As many as you need.</span>
                  </div>
                </li>
                <li>
                  <div>
                    <b>Every entry comes from somewhere</b>
                    <span>You know where money went out and where it came in.</span>
                  </div>
                </li>
                <li>
                  <div>
                    <b>Each balance, in real time</b>
                    <span>No need to open three apps to see your total.</span>
                  </div>
                </li>
              </ul>
            </div>
            <div className="painel" aria-label="Accounts illustration">
              <h3>Your accounts</h3>
              <ul className="carteiras">
                <li>
                  <span>🏦</span>
                  <span className="nome">Chase</span>
                  <span className="valor num">$2,350.00</span>
                </li>
                <li>
                  <span>🏛️</span>
                  <span className="nome">Bank of America</span>
                  <span className="valor num">$890.00</span>
                </li>
                <li>
                  <span>💳</span>
                  <span className="nome">Wells Fargo</span>
                  <span className="valor num">$615.00</span>
                </li>
              </ul>
              <div className="total">
                <span>Total</span>
                <span className="valor num">$3,855.00</span>
              </div>
            </div>
          </div>
        </section>

        {/* PERSONAL VS BUSINESS */}
        <section className="secao clara" aria-labelledby="t-separar">
          <div className="wrap dupla">
            <div className="painel" aria-label="Monthly summary illustration">
              <h3>November</h3>
              <div className="barras">
                <div className="barra neg">
                  <small>Business profit</small>
                  <b className="num">$6,840</b>
                </div>
                <div className="barra pes">
                  <small>Personal spending</small>
                  <b className="num">$2,310</b>
                </div>
              </div>
              <p className="linha-mes">
                Without separating them, the month looked like $4,530. The business made $6,840; the rest was your
                life.
              </p>
            </div>
            <div>
              <p className="rotulo">Personal vs. business</p>
              <h2 id="t-separar">Stop mixing your money with business money.</h2>
              <p className="intro">
                One tap marks an expense as personal. Daily Profit keeps it out of business accounts and shows both
                sides separately: what the work earned and what went home.
              </p>
              <ul className="checks">
                <li>
                  <div>
                    <b>Categories your way</b>
                    <span>Build income and expense categories for your field.</span>
                  </div>
                </li>
                <li>
                  <div>
                    <b>Any day&apos;s history</b>
                    <span>Go back, edit, delete, and see evolution.</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* WHO IT'S FOR */}
        <section className="secao escura" aria-labelledby="t-quem">
          <div className="wrap">
            <p className="rotulo">Who it&apos;s for</p>
            <h2 id="t-quem">Individuals and businesses.</h2>
            <p className="intro">
              Built for people who receive money during the week, organize personal or professional accounts, and do not
              have time for spreadsheets. Good for individuals, freelancers, sole proprietors, small businesses, shops,
              retail, services, and local teams.
            </p>
            <div className="segmentos">
              <div className="segmento">
                <span className="emoji">🧑</span>
                <h3>Individual</h3>
                <p>Personal accounts, side income, expenses, payments, real profit.</p>
              </div>
              <div className="segmento">
                <span className="emoji">💇‍♀️</span>
                <h3>Beauty and wellness</h3>
                <p>Salon, barbershop, nails, eyebrows.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🍱</span>
                <h3>Food</h3>
                <p>Meal prep, sweets, snacks, food trucks, delivery.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🔧</span>
                <h3>Services</h3>
                <p>Electrician, plumber, housekeeper, technician.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🚗</span>
                <h3>Drivers and delivery</h3>
                <p>Apps, freight, motorcycle taxi.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🛍️</span>
                <h3>Retail and small shops</h3>
                <p>Clothing, cosmetics, neighborhood shop, social sales.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🏢</span>
                <h3>Small business</h3>
                <p>B2B, B2C, commerce, services, local operations, contractors.</p>
              </div>
              <div className="segmento">
                <span className="emoji">🧑‍💻</span>
                <h3>Freelancer</h3>
                <p>Consulting, tutoring, freelance work.</p>
              </div>
              <div className="segmento">
                <span className="emoji">📊</span>
                <h3>Professional</h3>
                <p>Simplify records, track profit, prepare cleaner reports.</p>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS: replace with real quotes when verified permission is available */}
        <section className="secao clara" id="depoimentos" aria-labelledby="t-depo">
          <div className="wrap">
            <p className="rotulo">Client stories</p>
            <h2 id="t-depo">What changes when you know what is left.</h2>
            <div className="depoimentos">
              <figure className="depo">
                <blockquote>
                  &quot;I stopped guessing which payments cover my costs. Personal vs. business and daily totals make my
                  Friday review take five minutes.&quot;
                </blockquote>
                <figcaption className="quem">
                  <span className="avatar">EC</span>
                  <span>
                    <b>Emily Carter</b>
                    <span>Freelance designer · Carter Studio · Austin, TX · B2B + B2C</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="depo">
                <blockquote>
                  &quot;At closing I can see what came in, what went out, and what was mine. OFX imports saved me
                  rebuilding the day&apos;s entries.&quot;
                </blockquote>
                <figcaption className="quem">
                  <span className="avatar">DN</span>
                  <span>
                    <b>David Nguyen</b>
                    <span>Owner · Maple Retail · Brooklyn, NY · B2C</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="depo">
                <blockquote>
                  &quot;My period reports are ready for my accountant, with categories and CSV export. Recurring entries
                  keep expected cash flow visible.&quot;
                </blockquote>
                <figcaption className="quem">
                  <span className="avatar">SM</span>
                  <span>
                    <b>Sofia Martinez</b>
                    <span>Consultant · Martinez Advisory · Denver, CO · B2B</span>
                  </span>
                </figcaption>
              </figure>
            </div>
            <p className="nota-planos">
              These testimonials are fictional until real quotes are collected with permission.
            </p>
          </div>
        </section>

        {/* PLANS */}
        <section className="secao" id="planos" aria-labelledby="t-planos">
          <div className="wrap">
            <p className="rotulo">Plans</p>
            <h2 id="t-planos">Simple pricing for individuals and businesses.</h2>
            <p className="intro">
              Try everything for 7 days. After that, choose monthly or annual billing to keep access if Daily Profit
              fits your work. You can see if it fits before deciding. B2B + B2C, individual + business.
            </p>
            <div className="planos">
              <div className="plano">
                <span className="selo">Monthly</span>
                <p className="nome-plano">Monthly</p>
                <p className="para">Pay month to month, with full access to the tools you need.</p>
                <p className="preco">
                  <span className="valor num">$19.90</span>
                  <span className="mes">per month</span>
                </p>
                <p className="para">Billed monthly</p>
                <ul>
                  <li>OFX statement import</li>
                  <li>Recurring monthly + installments + one-time</li>
                  <li>Cash forecast + period reports + CSV</li>
                  <li>Unlimited wallets + categories + initial balance</li>
                  <li>Personal vs. business · B2C + B2B · Individual + business</li>
                  <li>Light/dark + language settings</li>
                  <li>Contact us with questions</li>
                </ul>
                <Link className="botao botao-verde" href="/cadastro">
                  Create account + start 7-day trial
                </Link>
              </div>
              <div className="plano forte">
                <span className="selo">Annual</span>
                <p className="nome-plano">Annual</p>
                <p className="para">A calm yearly option for steady use, with the same features.</p>
                <p className="preco">
                  <span className="valor num">$97.90</span>
                  <span className="mes">per year</span>
                </p>
                <p className="para">Billed annually</p>
                <ul>
                  <li>Everything in Monthly</li>
                  <li>One payment per year</li>
                  <li>OFX + recurring + forecast + reports</li>
                  <li>CSV + unlimited wallets + categories</li>
                  <li>Personal + business · B2C + B2B</li>
                  <li>7-day trial before choosing</li>
                  <li>Contact us with questions</li>
                </ul>
                <Link className="botao botao-verde" href="/cadastro">
                  Create account + start 7-day trial
                </Link>
              </div>
            </div>
            <p className="nota-planos">
              Prices in US dollars. You can cancel or contact support if you want help deciding. Actual checkout terms are
              confirmed before payment.
            </p>
          </div>
        </section>

        {/* QUESTIONS */}
        <section className="secao clara" aria-labelledby="t-perguntas">
          <div className="wrap">
            <p className="rotulo">Questions</p>
            <h2 id="t-perguntas">Before you start</h2>
            <div className="perguntas">
              <details>
                <summary>Do I need a credit card to create an account?</summary>
                <p>
                  No credit card is needed to start. After the trial, payment details are needed only if you choose to
                  subscribe. You can contact us if you want help seeing if it fits.
                </p>
              </details>
              <details>
                <summary>Is it for sole proprietors?</summary>
                <p>
                  Yes. It is meant for people who receive money during the week, mix personal and business spending, and
                  do not have time to keep a spreadsheet.
                </p>
              </details>
              <details>
                <summary>Is it for individuals, B2C, or B2B?</summary>
                <p>
                  Yes. Individuals can track personal and side income; freelancers, small businesses, service providers,
                  and teams can track work. Personal vs. business keeps what belongs on each side separate.
                </p>
              </details>
              <details>
                <summary>Can I use more than one bank?</summary>
                <p>Yes. Each bank, payment account, or cash wallet can be added, and you can create as many as needed.</p>
              </details>
              <details>
                <summary>What happens after the 7 days?</summary>
                <p>
                  Your trial ends. You can choose monthly billing at $19.90 per month or annual billing at $97.90 per
                  year to keep access. Contact us if you have questions.
                </p>
              </details>
              <details>
                <summary>Can I get my data afterward?</summary>
                <p>
                  Period reports can be exported as CSV, which opens in Excel or Google Sheets and can be sent to your
                  accountant.
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* FINAL */}
        <section className="secao final" aria-labelledby="t-final">
          <div className="wrap">
            <h2 id="t-final">Stop guessing. Start knowing.</h2>
            <p className="leve">Create your account, record your next sale or income, and see what is left at day&apos;s end.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
              <Link className="botao botao-verde" href={dashboardHref}>
                {logado ? 'Go to dashboard' : 'Create account'}
              </Link>
              <BotaoLink className="botao botao-contorno" href={WHATSAPP_HREF}>
                Ask a question on WhatsApp
              </BotaoLink>
            </div>
            <p className="selos">7-day trial · No credit card to start · B2B + B2C · Individuals and businesses</p>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <div className="wrap">
          <span>Daily Profit © 2026 · Built for individuals, freelancers, sole proprietors, small businesses.</span>
          <Link href="/termos">Terms of use</Link>
          <Link href="/privacidade">Privacy</Link>
          <Link href="/login">{logado ? 'Dashboard' : 'I already have an account'}</Link>
          <a href="mailto:contato@dailyprofit.com.br">Contact</a>
        </div>
      </footer>

      <BotaoLink className="floating-contact" href={WHATSAPP_HREF}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 6.5h16v9H9l-4 3.5v-3.5H4z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
        Ask a question
      </BotaoLink>
      <div className="barra-fixa">
        <span className="txt">
          <b>7-day trial</b>
          Everything included · No credit card to start
        </span>
        <Link className="botao botao-verde" href={logado ? '/dashboard' : '/cadastro'}>
          Create account
        </Link>
      </div>
    </div>
  )
}
