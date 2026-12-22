import Link from 'next/link'
import { LandingNav } from '@/components/landing-nav'
import { getLandingCopy } from '@/components/landing-copy'
import { formatMoneyLocalidade, type Localidade } from '@/lib/localidade'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

// Preço anual exibido apenas na landing; o fluxo de cobrança do app é mensal via WhatsApp.
const PRECO_ANUAL = 97.9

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

export function LandingPage({ logado, localidade }: { logado: boolean; localidade: Localidade }) {
  const c = getLandingCopy(localidade)
  const locale = localidade === 'EUA' ? 'en' : 'pt-BR'
  const money = (value: number) => formatMoneyLocalidade(value, localidade, locale)
  const contaHref = logado ? '/dashboard' : '/cadastro'
  const whatsappHref =
    'https://wa.me/5511992233306?text=' + encodeURIComponent(c.whatsapp.saudacao)
  const precoMensal = money(PRECO_PRO_MENSAL)
  const precoAnual = money(PRECO_ANUAL)

  const planos = [
    { dados: c.planos.mensal, preco: PRECO_PRO_MENSAL, destaque: false },
    { dados: c.planos.anual, preco: PRECO_ANUAL, destaque: true },
  ]

  return (
    <div className="landing-page min-h-screen" data-page-locale={locale}>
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
          <LandingNav logado={logado} localidade={localidade} />
        </div>
      </header>

      <main id="inicio">
        {/* HERO */}
        <section className="heroi">
          <div className="wrap">
            <div>
              <p className="rotulo">{c.hero.rotulo}</p>
              <h1>{c.hero.titulo}</h1>
              <p className="sub">{c.hero.subtitulo}</p>
              <div className="acoes">
                <Link className="botao botao-verde" href={contaHref}>
                  {logado ? c.nav.irParaPainel : c.hero.comecarTeste}
                </Link>
                <Link className="botao botao-contorno" href="#como-funciona">
                  {c.hero.verComoFunciona}
                </Link>
              </div>
              <p className="selos">{c.hero.selos}</p>
            </div>

            <div className="celular-area">
              <div className="celular" aria-label={c.hero.telefone.aria}>
                <div className="tela">
                  <div className="tela-topo">
                    <span>{c.hero.telefone.data}</span>
                    <b>{c.hero.telefone.hoje}</b>
                  </div>
                  <div className="card-lucro">
                    <small>{c.hero.telefone.sobrouHoje}</small>
                    <div className="grande num">{money(c.hero.telefone.sobrou)}</div>
                  </div>
                  <div className="mini">
                    <div>
                      <small>{c.hero.telefone.entrou}</small>
                      <b className="entrou num">{money(c.hero.telefone.totalEntrou)}</b>
                    </div>
                    <div>
                      <small>{c.hero.telefone.saiu}</small>
                      <b className="saiu num">{money(c.hero.telefone.totalSaiu)}</b>
                    </div>
                  </div>
                  <ul className="lista">
                    {c.hero.telefone.itens.map((item, i) => (
                      <li key={i}>
                        <span className={`ic ${item.tipo === 'entrada' ? 'e' : 's'}`}>{item.icone}</span>
                        <span className="desc">
                          {item.titulo}{' '}
                          {item.pessoal && <span className="tag-personal">{c.hero.telefone.pessoal}</span>}
                          <small>{item.banco}</small>
                        </span>
                        <b className={`${item.tipo === 'entrada' ? 'entrou' : 'saiu'} num`}>
                          {item.tipo === 'entrada' ? '+' : '−'}
                          {money(item.valor)}
                        </b>
                      </li>
                    ))}
                  </ul>
                  <span className="fab" aria-hidden="true">
                    +
                  </span>
                </div>
              </div>
              <span className="legenda-ilustracao">{c.hero.telefone.legenda}</span>
            </div>
          </div>
        </section>

        {/* FACTS */}
        <section className="faixa" aria-label="Summary">
          <div className="wrap">
            <ul>
              {c.fatos.map((fato, i) => (
                <li key={i}>
                  <b>{fato.destaque}</b>
                  <span>{fato.texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* PROBLEM */}
        <section className="secao clara" aria-labelledby="t-dor">
          <div className="wrap">
            <p className="rotulo">{c.problema.rotulo}</p>
            <h2 id="t-dor">{c.problema.titulo}</h2>
            <div className="dores">
              {c.problema.cards.map((card, i) => (
                <div className="dor" key={i}>
                  <span className="emoji">{card.emoji}</span>
                  <h3>{card.titulo}</h3>
                  <p>{card.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="secao clara" id="recursos" aria-labelledby="t-recursos">
          <div className="wrap">
            <p className="rotulo">{c.recursos.rotulo}</p>
            <h2 id="t-recursos">{c.recursos.titulo}</h2>
            <p className="intro">{c.recursos.intro}</p>
            <div className="recursos-grid">
              <article className="recurso-card recurso-destaque">
                <span className="recurso-icone">📄</span>
                <h3>{c.recursos.ofx.titulo}</h3>
                <p>{c.recursos.ofx.texto}</p>
                <ul>
                  {c.recursos.ofx.itens.map((item, i) => (
                    <li key={i}>
                      {item.texto}
                      {item.antes && (
                        <>
                          {item.antes}{' '}
                        </>
                      )}
                      {item.codigo && <code data-no-translate="">{item.codigo}</code>}
                      {item.span && <span>{item.span}</span>}
                    </li>
                  ))}
                </ul>
              </article>
              {/* Página mais curta: OFX + 3 recursos principais (o resto aparece no app e na ajuda). */}
              {c.recursos.cards.slice(0, 3).map((card, i) => (
                <article className="recurso-card" key={i}>
                  <span className="recurso-icone">{card.icone}</span>
                  <h3>{card.titulo}</h3>
                  <p>{card.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="secao escura" id="como-funciona" aria-labelledby="t-como">
          <div className="wrap">
            <p className="rotulo">{c.comoFunciona.rotulo}</p>
            <h2 id="t-como">{c.comoFunciona.titulo}</h2>
            <ol className="passos">
              {c.comoFunciona.passos.map((passo, i) => (
                <li key={i}>
                  <h3>{passo.titulo}</h3>
                  <p>{passo.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ACCOUNTS */}
        <section className="secao" aria-labelledby="t-carteiras">
          <div className="wrap dupla">
            <div>
              <p className="rotulo">{c.contas.rotulo}</p>
              <h2 id="t-carteiras">{c.contas.titulo}</h2>
              <ul className="checks">
                {c.contas.checks.map((check, i) => (
                  <li key={i}>
                    <div>
                      <b>{check.titulo}</b>
                      <span>{check.texto}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="painel" aria-label={c.contas.painelAria}>
              <h3>{c.contas.painelTitulo}</h3>
              <ul className="carteiras">
                {c.contas.carteiras.map((carteira, i) => (
                  <li key={i}>
                    <span>{carteira.icone}</span>
                    <span className="nome">{carteira.nome}</span>
                    <span className="valor num">{money(carteira.valor)}</span>
                  </li>
                ))}
              </ul>
              <div className="total">
                <span>{c.contas.total}</span>
                <span className="valor num">
                  {money(c.contas.carteiras.reduce((acc, carteira) => acc + carteira.valor, 0))}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* PERSONAL VS BUSINESS */}
        <section className="secao clara" aria-labelledby="t-separar">
          <div className="wrap dupla">
            <div className="painel" aria-label={c.separacao.painelAria}>
              <h3>{c.separacao.mes}</h3>
              <div className="barras">
                <div className="barra neg">
                  <small>{c.separacao.lucroNegocio}</small>
                  <b className="num">{money(6840)}</b>
                </div>
                <div className="barra pes">
                  <small>{c.separacao.gastosPessoais}</small>
                  <b className="num">{money(2310)}</b>
                </div>
              </div>
              <p className="linha-mes">
                {c.separacao.explicacao({ mes: money(4530), negocio: money(6840) })}
              </p>
            </div>
            <div>
              <p className="rotulo">{c.separacao.rotulo}</p>
              <h2 id="t-separar">{c.separacao.titulo}</h2>
              <p className="intro">{c.separacao.intro}</p>
              <ul className="checks">
                {c.separacao.checks.map((check, i) => (
                  <li key={i}>
                    <div>
                      <b>{check.titulo}</b>
                      <span>{check.texto}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* GOALS */}
        <section className="secao" id="metas" aria-labelledby="t-metas">
          <div className="wrap dupla">
            <div>
              <p className="rotulo">{c.metas.rotulo}</p>
              <h2 id="t-metas">{c.metas.titulo}</h2>
              <p className="intro">{c.metas.intro}</p>
              <ul className="checks">
                {c.metas.checks.map((check, i) => (
                  <li key={i}>
                    <div>
                      <b>{check.titulo}</b>
                      <span>{check.texto}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="painel" aria-label={c.metas.painelAria}>
              <h3>{c.metas.painelTitulo}</h3>
              <ul className="lista-metas">
                {c.metas.exemplos.map((exemplo, i) => {
                  const percentual = Math.min(100, (exemplo.atual / exemplo.alvo) * 100)
                  return (
                    <li className="meta-card" key={i}>
                      <div className="topo-meta">
                        <span className="nome-meta">
                          <span aria-hidden="true">{exemplo.icone}</span>
                          {exemplo.nome}
                        </span>
                        <span className={`selo-meta${exemplo.tom === 'atencao' ? ' atencao' : ''}`}>
                          {exemplo.selo}
                        </span>
                      </div>
                      <div className="meta-barra">
                        <div
                          className={exemplo.tom === 'atencao' ? 'barra-amber' : undefined}
                          style={{ width: `${percentual}%` }}
                        />
                      </div>
                      <div className="valores-meta">
                        <span>
                          <b>{money(exemplo.atual)}</b> {c.metas.de} {money(exemplo.alvo)}
                        </span>
                        <span>{Math.round(percentual)}%</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* WHO IT'S FOR */}
        <section className="secao escura" aria-labelledby="t-quem">
          <div className="wrap">
            <p className="rotulo">{c.publico.rotulo}</p>
            <h2 id="t-quem">{c.publico.titulo}</h2>
            <p className="intro">{c.publico.intro}</p>
            {/* Página mais curta: segmentos viram etiquetas (emoji + nome), sem parágrafo. */}
            <ul className="segmentos-tags">
              {c.publico.segmentos.map((segmento, i) => (
                <li key={i} title={segmento.texto}>
                  <span aria-hidden="true">{segmento.emoji}</span> {segmento.titulo}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* TESTIMONIALS: replace with real quotes when verified permission is available */}
        <section className="secao clara" id="depoimentos" aria-labelledby="t-depo">
          <div className="wrap">
            <p className="rotulo">{c.depoimentos.rotulo}</p>
            <h2 id="t-depo">{c.depoimentos.titulo}</h2>
            <div className="depoimentos">
              {c.depoimentos.itens.map((depoimento, i) => (
                <figure className="depo" key={i}>
                  <blockquote>&quot;{depoimento.citacao}&quot;</blockquote>
                  <figcaption className="quem">
                    <span className="avatar">{depoimento.iniciais}</span>
                    <span>
                      <b>{depoimento.nome}</b>
                      <span>{depoimento.cargo}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="nota-planos">{c.depoimentos.nota}</p>
          </div>
        </section>

        {/* PLANS */}
        <section className="secao" id="planos" aria-labelledby="t-planos">
          <div className="wrap">
            <p className="rotulo">{c.planos.rotulo}</p>
            <h2 id="t-planos">{c.planos.titulo}</h2>
            <p className="intro">{c.planos.intro}</p>
            <div className="planos">
              {planos.map(({ dados, preco, destaque }, i) => (
                <div className={`plano${destaque ? ' forte' : ''}`} key={i}>
                  <span className="selo">{dados.selo}</span>
                  <p className="nome-plano">{dados.nome}</p>
                  <p className="para">{dados.texto}</p>
                  <p className="preco">
                    <span className="valor num">{money(preco)}</span>
                    <span className="mes">{dados.sufixoPreco}</span>
                  </p>
                  <p className="para">{dados.cobranca}</p>
                  <ul>
                    {dados.itens.map((item, j) => (
                      <li key={j}>{item}</li>
                    ))}
                  </ul>
                  <Link className="botao botao-verde" href="/cadastro">
                    {dados.cta}
                  </Link>
                </div>
              ))}
            </div>
            <p className="nota-planos">{c.planos.nota}</p>
          </div>
        </section>

        {/* QUESTIONS */}
        <section className="secao clara" aria-labelledby="t-perguntas">
          <div className="wrap">
            <p className="rotulo">{c.perguntas.rotulo}</p>
            <h2 id="t-perguntas">{c.perguntas.titulo}</h2>
            <div className="perguntas">
              {c.perguntas.itens.map((item, i) => (
                <details key={i}>
                  <summary>{item.pergunta}</summary>
                  <p>
                    {item.resposta ||
                      c.perguntas.posTrial({ mensal: precoMensal, anual: precoAnual })}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL */}
        <section className="secao final" aria-labelledby="t-final">
          <div className="wrap">
            <h2 id="t-final">{c.final.titulo}</h2>
            <p className="leve">{c.final.texto}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
              <Link className="botao botao-verde" href={contaHref}>
                {logado ? c.final.irParaPainel : c.final.criarConta}
              </Link>
              <BotaoLink className="botao botao-contorno" href={whatsappHref}>
                {c.final.falarWhatsapp}
              </BotaoLink>
            </div>
            <p className="selos">{c.final.selos}</p>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <div className="wrap">
          <span>{c.rodape.tagline}</span>
          <Link href="/termos">{c.rodape.termos}</Link>
          <Link href="/privacidade">{c.rodape.privacidade}</Link>
          <Link href="/reembolso">{locale === 'en' ? 'Refunds' : 'Reembolso'}</Link>
          <Link href="/login">{logado ? c.rodape.painel : c.rodape.conta}</Link>
          <a href="mailto:contato@dailyprofit.com.br">{c.rodape.contato}</a>
        </div>
      </footer>

      <BotaoLink className="floating-contact" href={whatsappHref}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 6.5h16v9H9l-4 3.5v-3.5H4z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
        {c.whatsapp.pedir}
      </BotaoLink>
      <div className="barra-fixa">
        <span className="txt">
          <b>{c.barraFixa.trial}</b>
          {c.barraFixa.sub}
        </span>
        <Link className="botao botao-verde" href={contaHref}>
          {c.barraFixa.criarConta}
        </Link>
      </div>
    </div>
  )
}
