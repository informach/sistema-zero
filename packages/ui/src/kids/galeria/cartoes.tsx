import type { AgeBand } from '@sistemazero/core/age-bands'
import { clsx } from 'clsx'
import { Archive, Check, Copy, Ellipsis, Headphones, Pencil, Square } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { Botao } from '../botao'
import { Campo } from '../campo'
import { CartaoDeCriacao, Grade } from '../cartao'
import { useChamarAdulto } from '../contexto'
import { Foto } from '../foto'
import { Desenho } from '../icone'
import { Janela } from '../janela'
import { Ladrilho } from '../ladrilho'
import { BotaoDeDesenho } from '../quadrado'
import { Quando } from '../quando'
import { Suspenso } from '../suspenso'
import { Tabela } from '../tabela'
import { type Icone, tinta } from '../tipos'
import { ASSUNTO, type FerramentaDeCriar, frasesDaGaleria } from './assunto'
import { Dizer } from './partes'
import type { ItemDaGaleria, OpcaoDaCriacao } from './tipos'
import type { Galeria } from './use-galeria'

export interface OpcoesDaFerramenta {
  antes?: readonly OpcaoDaCriacao[]
  depois?: readonly OpcaoDaCriacao[]
}

const FotoDoItem = ({ item }: { item: ItemDaGaleria }) => <Foto src={null} figura={item.figura} />

/**
 * Ouve a criação sem abrir e para no segundo toque. Redondo em cima da foto; com a palavra na tabela
 * e ao lado do Continuar.
 */
export function TocarSemAbrir({
  item: { nome, tocar },
  ferramenta,
  comPalavra = false,
}: {
  item: ItemDaGaleria
  ferramenta: FerramentaDeCriar
  comPalavra?: boolean
}) {
  if (!tocar) return null
  const { ouvir, parar } = frasesDaGaleria(ferramenta)
  return (
    <button
      type="button"
      className={clsx('kz-tocar', !comPalavra && 'kz-tocar--na-foto')}
      style={tinta(ASSUNTO[ferramenta].cor)}
      data-tocando={tocar.tocando || undefined}
      aria-label={tocar.tocando ? parar(nome) : ouvir(nome)}
      onClick={tocar.aoTocar}
    >
      <Desenho icone={tocar.tocando ? Square : Headphones} />
      {comPalavra ? (tocar.tocando ? 'Parar' : 'Ouvir') : null}
    </button>
  )
}

/** O "⋯" de uma criação: as da ferramenta em volta de mudar o nome, copiar e tirar. */
export function opcoesDoItem(
  g: Galeria,
  item: ItemDaGaleria,
  { antes = [], depois = [] }: OpcoesDaFerramenta,
  comNome: boolean,
): OpcaoDaCriacao[] {
  return [
    ...antes,
    ...(comNome
      ? [
          {
            id: 'nome',
            icone: Pencil,
            cor: 'roxo',
            nome: 'Mudar o nome',
            aoEscolher: () => g.setJanela({ tipo: 'nome', id: item.id }),
          } as const,
        ]
      : []),
    {
      id: 'copia',
      icone: Copy,
      cor: 'verde',
      nome: 'Fazer uma cópia',
      frase: 'Mude sem medo',
      aoEscolher: () => void g.copiar(item),
    },
    ...depois,
    {
      id: 'tirar',
      icone: Archive,
      cor: 'cinza',
      nome: 'Tirar daqui',
      ...(g.caixa.existe ? { frase: 'Dá para trazer de volta' } : {}),
      aoEscolher: () => g.tirar(item),
    },
  ]
}

/** No celular e nas duas primeiras faixas, as opções abrem na janela da criação. */
export function JanelaDeOpcoes({
  item,
  opcoes,
  aoEscolher,
  faixa,
  onFechar,
}: {
  item: ItemDaGaleria
  opcoes: readonly OpcaoDaCriacao[]
  aoEscolher: (opcao: OpcaoDaCriacao) => unknown
  faixa: AgeBand
  onFechar: () => void
}) {
  const chamarAdulto = useChamarAdulto()
  const comFrases = faixa === 'explorador'
  const aoLado = faixa !== 'faisca' && !item.antiga
  const foto = <span className="kz-janela__foto">{item.figura}</span>
  const titulo = item.antiga?.titulo
  const frase = titulo ? 'Ele está guardado inteiro. Escolha o que fazer:' : undefined
  return (
    <Janela
      titulo={titulo ?? item.nome}
      frase={frase}
      figura={aoLado ? null : foto}
      simbolo={aoLado ? foto : null}
      figuraEhZappy={false}
      largura={faixa !== 'explorador' && opcoes.length > 3 ? 'larga' : 'comum'}
      aEsquerda={aoLado}
      onFechar={onFechar}
      ouvir={
        <Dizer
          frases={[
            titulo,
            frase,
            ...opcoes.flatMap(({ nome, frase }) => [`${nome}.`, comFrases && frase]),
          ]}
        />
      }
      acoes={titulo ? chamarAdulto?.({}) : undefined}
    >
      <ul className="kz-opcoes-da-criacao">
        {opcoes.map((opcao) => (
          <li key={opcao.id}>
            <button type="button" className="kz-carta kz-item" onClick={() => aoEscolher(opcao)}>
              <Ladrilho icone={opcao.icone} cor={opcao.cor} />
              <span className="kz-item__texto">
                <b className="kz-nome">{opcao.nome}</b>
                {comFrases && opcao.frase ? <span className="kz-apoio">{opcao.frase}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Janela>
  )
}

/** Do Construtor em diante o menu fica junto ao botão quando há espaço. */
function MaisOpcoes({
  g,
  item,
  opcoes,
}: {
  g: Galeria
  item: ItemDaGaleria
  opcoes: readonly OpcaoDaCriacao[]
}) {
  const lugar = useRef<HTMLSpanElement>(null)
  const [aberto, setAberto] = useState<HTMLElement | null>(null)
  const rotulo = `Mais opções de ${item.nome}`
  const naJanela = g.janela?.tipo === 'opcoes' && g.janela.id === item.id
  return (
    <span ref={lugar}>
      <BotaoDeDesenho
        icone={Ellipsis}
        rotulo={rotulo}
        aria-haspopup="dialog"
        aria-expanded={naJanela || aberto !== null}
        onClick={() => {
          if (window.matchMedia('(width < 40rem)').matches)
            g.setJanela({ tipo: 'opcoes', id: item.id })
          else setAberto(lugar.current)
        }}
      />
      {aberto ? (
        <Suspenso
          rotulo={rotulo}
          de={aberto}
          opcoes={opcoes.map((opcao) => ({ ...opcao, aoEscolher: () => g.escolher(opcao) }))}
          onFechar={() => setAberto(null)}
        />
      ) : null}
    </span>
  )
}

const TRES: readonly [Icone, string, string, (g: Galeria, item: ItemDaGaleria) => void][] = [
  [Pencil, 'Nome', 'Mudar o nome de', (g, item) => g.setJanela({ tipo: 'nome', id: item.id })],
  [Copy, 'Cópia', 'Fazer uma cópia de', (g, item) => void g.copiar(item)],
  [Archive, 'Tirar', 'Tirar daqui', (g, item) => g.tirar(item)],
]

/** No Pinta e no Molda, as três ações ficam à vista, com a palavra. */
function TresAcoes({
  g,
  item,
  ferramenta,
  comOuvir,
}: {
  g: Galeria
  item: ItemDaGaleria
  ferramenta: FerramentaDeCriar
  /** Na tabela a foto é pequena: o fone vem antes das três. */
  comOuvir: boolean
}) {
  return (
    <span className="kz-tres-acoes" data-com-ouvir={(comOuvir && !!item.tocar) || undefined}>
      {comOuvir ? <TocarSemAbrir item={item} ferramenta={ferramenta} comPalavra /> : null}
      {TRES.map(([icone, palavra, frase, fazer]) => (
        <button
          key={palavra}
          type="button"
          aria-label={`${frase} ${item.nome}`}
          onClick={() => fazer(g, item)}
        >
          <Desenho icone={icone} />
          {palavra}
        </button>
      ))}
    </span>
  )
}

/** No Estúdio, o nome muda ali mesmo: o campo no lugar do nome e o Guardar ao lado. */
function NomeNoLugar({
  item,
  max,
  onGuardar,
  onSair,
}: {
  item: ItemDaGaleria
  max: number
  onGuardar: (nome: string) => void
  onSair: () => void
}) {
  const [nome, setNome] = useState(item.nome)
  return (
    <form
      className="kz-nome-no-lugar"
      onSubmit={(evento) => {
        evento.preventDefault()
        const limpo = nome.trim()
        if (limpo) onGuardar(limpo)
      }}
    >
      <Campo
        rotulo={<span className="kz-so-leitor">Nome de {item.nome}</span>}
        value={nome}
        maxLength={max}
        autoComplete="off"
        autoFocus
        onChange={(evento) => setNome(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key === 'Escape') onSair()
        }}
      />
      <Botao papel="terminar" type="submit" disabled={!nome.trim()}>
        Guardar
      </Botao>
    </form>
  )
}

export interface PropsDasCriacoes {
  g: Galeria
  ferramenta: FerramentaDeCriar
  itens: readonly ItemDaGaleria[]
  nomeMax: number
  opcoes: (item: ItemDaGaleria) => OpcoesDaFerramenta
  /** O cartão tracejado de começar, antes das criações. */
  comecar?: ReactNode
}

const editando = (g: Galeria, item: ItemDaGaleria) =>
  g.regras.nomeNoLugar && g.janela?.tipo === 'nome' && g.janela.id === item.id

function acoesDoItem(
  { g, ferramenta, opcoes }: PropsDasCriacoes,
  item: ItemDaGaleria,
  naTabela = false,
) {
  if (item.antiga) return <MaisOpcoes g={g} item={item} opcoes={item.antiga.opcoes} />
  if (g.regras.acoes === 'a-vista')
    return <TresAcoes g={g} item={item} ferramenta={ferramenta} comOuvir={naTabela} />
  if (g.regras.acoes === 'dentro') return null
  return ferramenta === 'estudio' ? (
    <MaisOpcoes g={g} item={item} opcoes={opcoesDoItem(g, item, opcoes(item), true)} />
  ) : null
}

function nomeOuCampo(props: PropsDasCriacoes, item: ItemDaGaleria): ReactNode {
  const { g, nomeMax } = props
  if (editando(g, item))
    return (
      <NomeNoLugar
        item={item}
        max={nomeMax}
        onGuardar={(nome) => void g.renomear(item, nome)}
        onSair={() => g.setJanela(null)}
      />
    )
  const detalhe = item.antiga?.frase ?? item.passo
  return detalhe ? (
    <>
      {item.nome}
      <span className="kz-apoio kz-tabela__detalhe">{detalhe}</span>
    </>
  ) : (
    item.nome
  )
}

/** A caixinha de escolher várias, em cima da foto. */
function Marca({ ligada }: { ligada: boolean }) {
  return (
    <span className="kz-marca" data-ligada={ligada || undefined} aria-hidden>
      {ligada ? <Desenho icone={Check} traco={3.6} /> : null}
    </span>
  )
}

function propsDeAbrir(g: Galeria, item: ItemDaGaleria) {
  const { marcadas } = g
  return marcadas
    ? {
        'aria-label': `Escolher ${item.nome}`,
        'aria-pressed': marcadas.has(item.id),
        onClick: () => g.marcar(item.id),
      }
    : {
        'aria-label': `Abrir ${item.nome}`,
        disabled: g.abrindo !== null || item.antiga !== undefined,
        onPointerEnter: item.aoPreparar,
        onPointerDown: item.aoPreparar,
        onClick: () => g.abrir(item),
      }
}

/** Do Construtor ao Inventor: uma criação por linha, para comparar. */
export function CriacoesEmTabela(props: PropsDasCriacoes) {
  const { g, ferramenta, itens } = props
  const comTipo = ferramenta !== 'pensa'
  const linha = (item: ItemDaGaleria) => {
    const quando = <Quando de={item.updatedAt} />
    return {
      id: item.id,
      figura: (
        <button type="button" className="kz-tabela__foto" {...propsDeAbrir(g, item)}>
          <FotoDoItem item={item} />
          {g.marcadas ? <Marca ligada={g.marcadas.has(item.id)} /> : null}
        </button>
      ),
      nome: nomeOuCampo(props, item),
      resumo:
        item.antiga || editando(g, item) ? undefined : (
          <>
            {comTipo && item.tipo ? `${item.tipo}, ` : null}
            {quando}
          </>
        ),
      celulas: comTipo ? [item.antiga ? '' : item.tipo, quando] : [quando],
      ...(g.regras.acoes !== 'a-vista' && !g.marcadas && !item.antiga
        ? {
            abrir: (classe: string, dentro: ReactNode) => (
              <button type="button" className={classe} {...propsDeAbrir(g, item)}>
                {dentro}
              </button>
            ),
          }
        : {}),
      acoes: g.marcadas ? null : acoesDoItem(props, item, true),
    }
  }
  return (
    <Tabela
      rotulo={g.frases.titulo}
      colunas={comTipo ? [ASSUNTO[ferramenta].coluna ?? 'Tipo', 'Mudou'] : ['Mudou']}
      estreita="cartao"
      palavraDeAbrir={ASSUNTO[ferramenta].abrir}
      grupos={emGrupos(itens, g).map(({ grupo, itens: doGrupo }) => ({
        id: grupo?.id ?? 'todas',
        ...(grupo ? { nome: grupo.nome, icone: grupo.icone, cor: grupo.cor } : {}),
        linhas: doGrupo.map(linha),
      }))}
    />
  )
}

/**
 * As do mesmo grupo juntas, na ordem em que aparecem, depois das que não têm grupo. Procurando, e
 * até o Explorador, vem tudo numa lista só.
 */
function emGrupos(itens: readonly ItemDaGaleria[], g: Galeria) {
  if (!g.regras.jovem || g.procurar.procurando || g.marcadas || !itens.some((i) => i.grupo))
    return [{ grupo: undefined, itens }]
  const grupos = new Map<string, { grupo: ItemDaGaleria['grupo']; itens: ItemDaGaleria[] }>()
  for (const item of itens) {
    const id = item.grupo?.id ?? ''
    const aqui = grupos.get(id)
    if (aqui) aqui.itens.push(item)
    else grupos.set(id, { grupo: item.grupo, itens: [item] })
  }
  return [...grupos.values()].sort((a, b) => Number(!!a.grupo) - Number(!!b.grupo))
}

/** Nas outras faixas: uma foto grande por cartão. */
export function CriacoesEmCartoes(props: PropsDasCriacoes) {
  const { g, ferramenta, itens, comecar } = props
  const { jovem, colunas, ouveCada } = g.regras
  const cartao = (item: ItemDaGaleria) => {
    const quando = <Quando de={item.updatedAt} />
    const detalhes = [
      item.tipo,
      item.versoes ? `${item.versoes} ${item.versoes === 1 ? 'versão' : 'versões'}` : null,
    ].filter(Boolean)
    return (
      <li key={item.id}>
        <CartaoDeCriacao
          nome={item.nome}
          campo={editando(g, item) ? nomeOuCampo(props, item) : undefined}
          quando={
            item.antiga?.frase ??
            (jovem ? (
              <>
                {item.tipo ? `${item.tipo}, ` : null}
                {quando}
                {detalhes.length > (item.tipo ? 1 : 0) ? `, ${detalhes.at(-1)}` : null}
              </>
            ) : undefined)
          }
          foto={
            <>
              <FotoDoItem item={item} />
              {g.marcadas ? <Marca ligada={g.marcadas.has(item.id)} /> : null}
            </>
          }
          sobreAFoto={g.marcadas ? null : <TocarSemAbrir item={item} ferramenta={ferramenta} />}
          tipo={ouveCada ? item.selo : undefined}
          corDoTipo={ASSUNTO[ferramenta].cor}
          abrir={(foto, classe) => (
            <button type="button" className={classe} {...propsDeAbrir(g, item)}>
              {foto}
            </button>
          )}
          lado={
            ouveCada ? <Dizer frases={[item.nome]} rotulo={`Ouvir ${item.nome}`} daCrianca /> : null
          }
          opcoes={
            jovem || item.antiga
              ? undefined
              : { onAbrir: () => g.setJanela({ tipo: 'opcoes', id: item.id }) }
          }
          acoes={
            jovem && !g.marcadas && !editando(g, item) ? (
              <>
                {g.regras.acoes !== 'a-vista' && !item.antiga ? (
                  <Botao
                    papel="outro"
                    className="kz-cresce"
                    {...propsDeAbrir(g, item)}
                    aria-label={`${ASSUNTO[ferramenta].abrir}: ${item.nome}`}
                  >
                    {ASSUNTO[ferramenta].abrir}
                  </Botao>
                ) : null}
                {acoesDoItem(props, item)}
              </>
            ) : item.antiga && !g.marcadas ? (
              <Botao
                papel="outro"
                cheio
                onClick={() => g.setJanela({ tipo: 'opcoes', id: item.id })}
              >
                Ver o que fazer
              </Botao>
            ) : undefined
          }
        >
          {item.passo ? <div className="kz-apoio">{item.passo}</div> : null}
        </CartaoDeCriacao>
      </li>
    )
  }
  const grupos = emGrupos(itens, g)
  return grupos.map(({ grupo, itens: doGrupo }, i) => (
    <section key={grupo?.id ?? 'todas'} className="kz-galeria__grupo">
      {grupo ? (
        <h2 className="kz-linha kz-nome">
          <Ladrilho icone={grupo.icone} cor={grupo.cor} />
          {grupo.nome}
        </h2>
      ) : null}
      <Grade colunas={colunas} noTablet={2}>
        {i === 0 ? comecar : null}
        {doGrupo.map(cartao)}
      </Grade>
    </section>
  ))
}
