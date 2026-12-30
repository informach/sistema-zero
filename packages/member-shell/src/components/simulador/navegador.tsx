import type { VirtualPage } from '@sistemazero/core/activity-games/simulador'
import { buscar, marcados, passosDaMissao } from '@sistemazero/core/activity-games/simulador'
import { Comando, LugarVazio, PecaDoPc } from '@sistemazero/ui/kids/computador'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Calendar,
  ChartColumn,
  Check,
  Columns2,
  Download,
  History,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  Newspaper,
  Plus,
  Search,
  SearchX,
  Share2,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { type CorDeFuncao, Desenho, desde, Ladrilho, Numero, tinta } from '../kids'
import { orientacaoDaBusca } from './busca-em-figuras'
import { Janela, semInternet, type Tela } from './comum'
import { Figura } from './figura'
import { perguntaDeDentro } from './perguntas'

const TIPOS: Record<
  NonNullable<VirtualPage['kind']>,
  [nome: string, icone: LucideIcon, cor: CorDeFuncao]
> = {
  noticia: ['Notícia', Newspaper, 'azul'],
  relatorio: ['Relatório', ChartColumn, 'verde'],
  opiniao: ['Opinião', MessageCircle, 'roxo'],
  encaminhada: ['Encaminhada', Share2, 'laranja'],
  anuncio: ['Anúncio', Megaphone, 'laranja'],
}
/** A página é um anúncio, uma opinião...: dito em palavra, e não só na cor. */
function TipoDaPagina({ p }: { p: VirtualPage }) {
  const [nome, icone, cor] = TIPOS[p.kind ?? (p.ad ? 'anuncio' : 'noticia')]
  return (
    <span className="kz-tipo-da-pagina" style={tinta(cor)}>
      <Desenho icone={icone} />
      {nome}
    </span>
  )
}
const Autoria = ({ p }: { p: VirtualPage }) => (
  <span className="kz-autoria">
    <span>
      <Desenho icone={UserRound} />
      {p.author}
    </span>
    <span>
      <Desenho icone={Calendar} />
      {p.date}
    </span>
  </span>
)

interface Aba {
  /** O que está escrito na barra. */
  texto: string
  visitas: { pagina: string; busca: string }[]
  em: number
}
const VAZIA: Aba = { texto: '', visitas: [{ pagina: '', busca: '' }], em: 0 }
/** As fontes citadas lado a lado também são uma parada do Voltar. */
const FONTES = '*fontes'

export function Navegador(tela: Tela) {
  const { c, s, faixa, act } = tela
  const v = s.values
  const [abas, setAbas] = useState<Aba[]>(() => [
    {
      texto: v.busca ?? '',
      visitas: [
        { pagina: '', busca: v.busca ?? '' },
        ...(v.pagina ? [{ pagina: v.pagina, busca: v.busca ?? '' }] : []),
      ],
      em: v.pagina ? 1 : 0,
    },
  ])
  const [qual, irParaAba] = useState(0)
  const [vistos, mostrarVistos] = useState(false)
  const aba = abas[qual] ?? VAZIA
  const agora = aba.visitas[aba.em] ?? { pagina: '', busca: '' }
  // Desfazer a visita fecha a página.
  const pagina = c.pages.find((p) => p.id === agora.pagina && s.seen.includes(p.id))
  const citadas = marcados(v, 'citar').flatMap((k) => c.pages.find((p) => p.id === k) ?? [])
  const comTexto = desde(faixa, 'construtor')

  const mudarAba = (nova: Partial<Aba>) =>
    setAbas(abas.map((a, i) => (i === qual ? { ...a, ...nova } : a)))
  const visitar = (paginaNova: string, busca = agora.busca) => {
    mostrarVistos(false)
    mudarAba({
      texto: paginaNova && paginaNova !== FONTES ? `acervo/${paginaNova}` : busca,
      visitas: [...aba.visitas.slice(0, aba.em + 1), { pagina: paginaNova, busca }],
      em: aba.em + 1,
    })
  }
  const andar = (em: number) => {
    const visita = aba.visitas[em]
    if (!visita) return
    mostrarVistos(false)
    mudarAba({
      em,
      texto: visita.pagina && visita.pagina !== FONTES ? `acervo/${visita.pagina}` : visita.busca,
    })
  }
  const procurar = (texto: string) => {
    const palavras = texto.trim()
    if (!palavras) return tela.dizer('Escreva uma ou duas palavras do pedido.')
    const endereco = palavras.match(/^(?:acervo|reserva\.local)\/([a-z0-9-]+)$/i)?.[1]
    if (endereco && c.pages.some((p) => p.id === endereco)) {
      if (act('endereco', endereco)) visitar(endereco)
    } else if (act('busca', palavras, 'Veja o que apareceu.')) visitar('', palavras)
  }
  /** Cada aba tem a sua busca; o computador guarda só a última. */
  const abrirPagina = (id: string) => {
    if (!s.results.includes(id) && !act('busca', agora.busca)) return
    if (act('pagina', id, 'Página aberta.')) visitar(id)
  }
  const resultados = agora.busca ? buscar(c, agora.busca) : []

  if (semInternet(s))
    return (
      <Janela tela={tela}>
        <div className="kz-aviso-do-pc">
          <Ladrilho icone={WifiOff} cor="cinza" />
          <b className="kz-nome">Sem internet, a pesquisa espera</b>
          {c.apps.includes('Ajustes') ? (
            <Comando icone={Wifi} onClick={() => tela.abrir('Ajustes')}>
              Ligar a internet
            </Comando>
          ) : null}
        </div>
      </Janela>
    )

  if (c.fields.some((f) => f.inside)) return <PaginasParaEscolher tela={tela} />

  if (faixa === 'faisca') {
    const { passo, passos, atual } = passosDaMissao(c, s)
    const pista = passo && orientacaoDaBusca(passo, s)
    // Na passagem entre buscas, a figura encontrada deixa de ser um botão.
    // Uma busca diferente ainda mostra os seus resultados e permite tentar de novo.
    const refazerBusca =
      pista?.emCima &&
      s.results.includes(v.pagina ?? '') &&
      passos[atual - 1]?.done.some(({ key }) => key === `viu:${v.pagina}`)
    return (
      <Janela tela={tela}>
        <div
          className="kz-palavras-em-figura"
          role="group"
          aria-label="O que procurar"
          data-vez={pista?.emCima || undefined}
        >
          <Desenho icone={Search} />
          {(c.words ?? []).map((w) => (
            <PecaDoPc
              key={w.nome}
              figura={<Figura nome={w.art ?? 'livro'} rotulo={w.nome} />}
              escolhida={!refazerBusca && v.busca === w.nome}
              onClick={() => act('busca', w.nome)}
            />
          ))}
        </div>
        {refazerBusca ? (
          <div className="kz-programa__centro kz-nova-busca" role="status">
            <Desenho icone={ArrowUp} />
            <span className="kz-nome">Procure lá em cima</span>
          </div>
        ) : s.results.length ? (
          <ul
            className="kz-achados"
            aria-label="O que apareceu"
            data-vez={(pista && !pista.emCima) || undefined}
          >
            {s.results.map((id) => {
              const p = c.pages.find((x) => x.id === id)
              return p ? (
                <li key={id}>
                  <PecaDoPc
                    figura={
                      <Figura
                        nome={
                          p.art === 'horta' && p.tags === 'milho' ? 'milharal' : (p.art ?? 'livro')
                        }
                        rotulo={p.title}
                      />
                    }
                    escolhida={v.pagina === id && !pista?.emCima}
                    onClick={() => act('pagina', id)}
                  />
                </li>
              ) : null
            })}
          </ul>
        ) : (
          <LugarVazio cheio>
            <Desenho icone={Search} />
          </LugarVazio>
        )}
      </Janela>
    )
  }
  const comandos = (
    <>
      {desde(faixa, 'inventor') ? (
        <span className="kz-abas-do-pc" role="tablist" aria-label="Abas">
          {abas.map((a, i) => {
            const visita = a.visitas[a.em]
            const nome =
              c.pages.find((p) => p.id === visita?.pagina)?.author ??
              (visita?.pagina === FONTES ? 'Fontes citadas' : visita?.busca || 'Nova página')
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a aba.
              <span key={i} data-aberta={i === qual || undefined}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={i === qual}
                  onClick={() => irParaAba(i)}
                >
                  {nome}
                </button>
                {abas.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Fechar a aba ${nome}`}
                    onClick={() => {
                      setAbas(abas.filter((_, n) => n !== i))
                      irParaAba(Math.max(0, qual - (i <= qual ? 1 : 0)))
                    }}
                  >
                    <Desenho icone={X} traco={3} />
                  </button>
                ) : null}
              </span>
            )
          })}
          {abas.length < 4 ? (
            <Comando
              icone={Plus}
              soFigura
              onClick={() => {
                setAbas([...abas, VAZIA])
                irParaAba(abas.length)
              }}
            >
              Nova aba
            </Comando>
          ) : null}
        </span>
      ) : null}
      <Comando icone={ArrowLeft} soFigura disabled={!aba.em} onClick={() => andar(aba.em - 1)}>
        Voltar
      </Comando>
      {comTexto ? (
        <Comando
          icone={ArrowRight}
          soFigura
          disabled={aba.em === aba.visitas.length - 1}
          onClick={() => andar(aba.em + 1)}
        >
          Avançar
        </Comando>
      ) : null}
      <form
        className="kz-busca-do-pc"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          procurar(aba.texto)
        }}
      >
        <input
          type="search"
          aria-label="Pesquisar no acervo"
          placeholder="Pesquisar"
          value={aba.texto}
          maxLength={80}
          onFocus={(e) => e.target.select()}
          onChange={(e) => mudarAba({ texto: e.target.value })}
        />
        <button type="submit" aria-label="Pesquisar">
          <Desenho icone={Search} traco={3} />
        </button>
      </form>
      {comTexto ? (
        <Comando icone={History} ligado={vistos} onClick={() => mostrarVistos(!vistos)}>
          {desde(faixa, 'inventor') ? 'Histórico' : 'Vistos'}
        </Comando>
      ) : null}
      {!comTexto && c.words ? (
        <span className="kz-linha kz-palavras-do-pc">
          {c.words.map((w) => (
            <Comando
              key={w.nome}
              icone={Search}
              ligado={agora.busca === w.nome}
              onClick={() => procurar(w.nome)}
            >
              {w.nome}
            </Comando>
          ))}
        </span>
      ) : null}
    </>
  )

  return (
    <Janela tela={tela} comandos={comandos}>
      {vistos ? (
        <Vistos tela={tela} aoAbrir={visitar} />
      ) : agora.pagina === FONTES ? (
        <Fontes tela={tela} citadas={citadas} aoPesquisar={() => visitar('')} />
      ) : pagina ? (
        <Pagina tela={tela} p={pagina} citadas={citadas} aoComparar={() => visitar(FONTES)} />
      ) : !agora.busca ? (
        <div className="kz-aviso-do-pc">
          <Ladrilho icone={Search} cor="teal" />
          <b className="kz-nome">O que você quer descobrir?</b>
          <p>
            {comTexto
              ? 'Escreva uma ou duas palavras do pedido. A busca mostra apenas páginas do acervo simulado.'
              : 'Toque em uma palavra lá em cima.'}
          </p>
        </div>
      ) : resultados.length ? (
        <ul className="kz-resultados" aria-label="Resultados">
          {resultados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="kz-resultado"
                data-visto={s.seen.includes(p.id) || undefined}
                onClick={() => abrirPagina(p.id)}
              >
                {p.art ? <Figura nome={p.art} /> : null}
                <span>
                  <b className="kz-nome">{p.title}</b>
                  <Autoria p={p} />
                </span>
                <TipoDaPagina p={p} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="kz-aviso-do-pc" role="status">
          <Ladrilho icone={SearchX} cor="azul" />
          <b className="kz-nome">Nada com “{agora.busca}”</b>
          <p>Tente com menos palavras{c.words?.length ? ' ou com uma destas.' : '.'}</p>
          <span className="kz-linha">
            {c.words?.map((w) => (
              <Comando key={w.nome} icone={Search} onClick={() => procurar(w.nome)}>
                {w.nome}
              </Comando>
            ))}
          </span>
        </div>
      )}
    </Janela>
  )
}

/**
 * As páginas lado a lado, e a resposta é tocar em uma delas ("Qual é o anúncio?"). O tipo de cada
 * uma não aparece: descobrir é a tarefa.
 */
function PaginasParaEscolher({ tela }: { tela: Tela }) {
  const { pergunta, peca } = perguntaDeDentro(tela)
  return (
    <Janela tela={tela}>
      <div className="kz-lojas-do-pc" role="group" aria-label={pergunta?.label}>
        {tela.c.pages.map((p, i) => (
          <PecaDoPc
            key={p.id}
            className="kz-pagina-para-escolher"
            figura={p.art ? <Figura nome={p.art} /> : undefined}
            nome={p.title}
            {...peca(i)}
          >
            <Autoria p={p} />
            <span>{p.body}</span>
          </PecaDoPc>
        ))}
      </div>
    </Janela>
  )
}

function Pagina({
  tela,
  p,
  citadas,
  aoComparar,
}: {
  tela: Tela
  p: VirtualPage
  citadas: VirtualPage[]
  aoComparar: () => void
}) {
  const { s, faixa, act } = tela
  const citada = citadas.includes(p)
  const comFontes = desde(faixa, 'construtor') && pedeFontes(tela.c)
  const favorita = !!s.values[`fav:${p.id}`]
  return (
    <div className="kz-pagina-do-pc">
      <article>
        <h3>{p.title}</h3>
        <span className="kz-linha">
          <Autoria p={p} />
          <TipoDaPagina p={p} />
        </span>
        {p.art ? <Figura nome={p.art} /> : null}
        <p>{p.body}</p>
        <DadosDaPagina dados={p.facts?.filter((f) => f.label !== 'Quando')} />
      </article>
      <aside>
        {comFontes || !desde(faixa, 'construtor') ? (
          <Comando
            icone={Check}
            ligado={citada}
            onClick={() => act('citar', p.id, citada ? 'Fonte retirada.' : 'Fonte guardada.')}
          >
            {comFontes ? (citada ? 'Fonte citada' : 'Citar esta fonte') : 'Esta página ajuda'}
          </Comando>
        ) : null}
        <Comando icone={Bookmark} ligado={favorita} onClick={() => act('favorito', p.id)}>
          {favorita ? 'Nos favoritos' : 'Guardar nos favoritos'}
        </Comando>
        {desde(faixa, 'construtor') ? (
          <Comando
            icone={Download}
            ligado={!!s.values[`baixou:${p.id}`]}
            onClick={() => act('baixar', p.id, 'Salvo em Este PC.')}
          >
            {s.values[`baixou:${p.id}`] ? 'Já está em Este PC' : 'Baixar para Este PC'}
          </Comando>
        ) : null}
        {comFontes ? (
          <>
            <b className="kz-nome">Fontes citadas</b>
            <ol className="kz-fontes-do-pc">
              {citadas.map((f, i) => (
                <li key={f.id}>
                  <Numero numero={i + 1} />
                  {f.author}
                </li>
              ))}
            </ol>
            {citadas.length === 2 ? (
              <Comando icone={Columns2} destaque onClick={aoComparar}>
                Comparar as duas
              </Comando>
            ) : (
              <LugarVazio>{citadas.length ? 'Falta mais uma' : 'Faltam duas'}</LugarVazio>
            )}
          </>
        ) : null}
      </aside>
    </div>
  )
}

/** A missão que só quer uma página não fala em fontes. Sem os passos, vale o jeito de sempre. */
const pedeFontes = ({ steps }: Tela['c']) =>
  !steps ||
  steps.some(({ done }) => done.some(({ key }) => /^(citar|fontes|independentes)/.test(key)))

/** O que a página diz de si: como a medida foi feita, o endereço dela. */
const DadosDaPagina = ({ dados }: { dados: VirtualPage['facts'] }) =>
  dados?.length ? (
    <dl className="kz-dados-do-pc">
      {dados.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  ) : null

/** As fontes lado a lado, com o mesmo dado na mesma linha. */
function Fontes({
  tela,
  citadas,
  aoPesquisar,
}: {
  tela: Tela
  citadas: VirtualPage[]
  aoPesquisar: () => void
}) {
  return (
    <>
      <span className="kz-linha">
        <Comando icone={ArrowLeft} onClick={aoPesquisar}>
          Voltar à pesquisa
        </Comando>
      </span>
      <div className="kz-comparar-fontes">
        {citadas.map((p, i) => (
          <section key={p.id} className="kz-carta" aria-label={p.author}>
            <span className="kz-linha">
              <Numero numero={i + 1} />
              <b className="kz-nome">{p.author}</b>
              <Comando
                icone={X}
                onClick={() => tela.act('citar', p.id, `${p.author} saiu das fontes.`)}
              >
                Retirar
              </Comando>
            </span>
            <p>{p.body}</p>
            <DadosDaPagina
              dados={[
                ...(p.facts?.some((f) => f.label === 'Quando')
                  ? []
                  : [{ label: 'Quando', value: p.date }]),
                ...(p.facts ?? []),
              ]}
            />
          </section>
        ))}
        {citadas.length < 2 ? <LugarVazio cheio>Falta mais uma fonte.</LugarVazio> : null}
      </div>
    </>
  )
}

function Vistos({ tela, aoAbrir }: { tela: Tela; aoAbrir: (id: string) => void }) {
  const { c, s } = tela
  const paginas = s.seen.flatMap((k) => c.pages.find((p) => p.id === k) ?? [])
  if (!paginas.length)
    return <LugarVazio cheio>As páginas que você abrir ficam guardadas aqui.</LugarVazio>
  return (
    <ul className="kz-resultados" aria-label="Páginas vistas">
      {paginas.map((p) => (
        <li key={p.id}>
          <button type="button" className="kz-resultado" onClick={() => aoAbrir(p.id)}>
            <span>
              <b className="kz-nome">{p.title}</b>
              <Autoria p={p} />
            </span>
            {s.values[`fav:${p.id}`] ? (
              <span className="kz-tipo-da-pagina" style={tinta('azul')}>
                <Desenho icone={Bookmark} />
                Favorita
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  )
}
