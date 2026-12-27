import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import { BotaoDeDesenho, Desenho, usePecasDoKids } from '@sistemazero/ui/kids'
import { CircleMinus, CirclePlus, Maximize2 } from 'lucide-react'
import { type PointerEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { freeBoardArt } from './faisca/model'
import {
  type Arrasto,
  caixasDoQuadro,
  fimDoQuadro,
  linhaEntre,
  noPapel,
  noQuadro,
  vistaDosTracos,
} from './geometria'
import {
  estaResolvida,
  nomeDoRegistro,
  TIPOS,
  TIPOS_NA_ORDEM,
  tipoNoQuadro,
  tituloECorpo,
} from './tipos-de-registro'

type Ponto = { x: number; y: number }

/** Ao abrir, a letra do cartão ainda se lê. "Ver tudo" pode ir além disso. */
const MENOR_AO_ABRIR = 0.7
const MENOR = 0.3
const MAIOR = 2
/** Menos que isso é um toque, e não um arrasto. */
const TOQUE = 5

const CLASSE: Record<PensaBoardNode['kind'], string> = {
  text: 'pz-ideia',
  image: 'pz-ideia',
  group: 'pz-ideia pz-ideia--grupo',
  drawing: 'pz-ideia pz-ideia--desenho',
}
/** Os que têm a altura do que está escrito neles. */
const ehCartao = (node: PensaBoardNode) => node.kind === 'text' || node.kind === 'image'

/** O quadro aberto: os cartões, os grupos em volta deles, as ligações e os desenhos. */
export function BoardCanvas({
  document: doc,
  faixa,
  selection,
  drawing,
  blocked,
  filter,
  vazio,
  onSelect,
  onMove,
  onStroke,
}: {
  document: PensaBoardDocument
  faixa: AgeBand
  selection: string | null
  drawing: boolean
  blocked: boolean
  /** "Encontrar": só o que tem este texto continua à vista. */
  filter: string
  /** O que o quadro sem nada diz. */
  vazio: string
  onSelect(id: string): void
  /** Quanto andou. */
  onMove(id: string, dx: number, dy: number): void
  onStroke(points: Ponto[]): void
}) {
  const janela = useRef<HTMLDivElement>(null)
  const cartoes = useRef(new Map<string, HTMLButtonElement>())
  const seta = useId()
  const [alturas, setAlturas] = useState<ReadonlyMap<string, number>>(new Map())
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const [traco, setTraco] = useState<Ponto[]>([])
  const [zoom, setZoom] = useState(1)
  // A folha inteira recebe scale(). Na escala de abertura até uma ideia de uma linha
  // precisa de 44 px. "Ver tudo" ainda pode reduzir o quadro além dessa escala.
  const alturaDeToque = usePecasDoKids()
    ? Math.ceil(44 / Math.max(zoom, MENOR_AO_ABRIR))
    : undefined
  const pega = useRef<{ ponteiro: number; x: number; y: number } | null>(null)
  const arrastou = useRef(false)
  const art = freeBoardArt(doc)
  const nodes = filtrarRegistros(doc, filter, art)
  const caixas = caixasDoQuadro(nodes, alturas, arrasto)
  const fim = fimDoQuadro({ nodes }, caixas)

  // Os cartões têm a altura do que está escrito neles: as ligações e os grupos esperam a medida.
  useLayoutEffect(() => {
    const medidas = new Map([...cartoes.current].map(([id, cartao]) => [id, cartao.offsetHeight]))
    setAlturas((antes) =>
      antes.size === medidas.size && [...medidas].every(([id, altura]) => antes.get(id) === altura)
        ? antes
        : medidas,
    )
  })
  const verTudo = (menor: number) => {
    const { clientWidth = 0, clientHeight = 0 } = janela.current ?? {}
    if (!clientWidth || !clientHeight || !doc.nodes.length) return setZoom(1)
    setZoom(Math.max(menor, Math.min(1, clientWidth / fim.x, clientHeight / fim.y)))
    janela.current?.scrollTo?.(0, 0)
  }
  const aoAbrir = useRef(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao abrir, com os cartões já medidos.
  useLayoutEffect(() => {
    if (aoAbrir.current || (doc.nodes.length && !alturas.size)) return
    aoAbrir.current = true
    verTudo(MENOR_AO_ABRIR)
  }, [alturas])
  // Escolhida pela lista ou pelo teclado, a ideia vem para a tela, mesmo com o painel aberto ao lado.
  useEffect(() => {
    if (!selection) return
    const quadro = requestAnimationFrame(() =>
      cartoes.current.get(selection)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }),
    )
    return () => cancelAnimationFrame(quadro)
  }, [selection])

  function pegar(e: PointerEvent<HTMLButtonElement>) {
    arrastou.current = false
    if (blocked || e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pega.current = { ponteiro: e.pointerId, x: e.clientX, y: e.clientY }
  }
  function arrastar(e: PointerEvent<HTMLButtonElement>, node: PensaBoardNode) {
    const inicio = pega.current
    if (inicio?.ponteiro !== e.pointerId) return
    const x = e.clientX - inicio.x
    const y = e.clientY - inicio.y
    if (!arrastou.current && Math.hypot(x, y) < TOQUE) return
    arrastou.current = true
    const chega = noQuadro(node.x + x / zoom, node.y + y / zoom)
    setArrasto({ id: node.id, dx: chega.x - node.x, dy: chega.y - node.y })
  }
  function soltar(node: PensaBoardNode, valeu: boolean) {
    pega.current = null
    if (valeu && arrasto) onMove(node.id, arrasto.dx, arrasto.dy)
    setArrasto(null)
  }

  const pontoDe = (e: PointerEvent<HTMLDivElement>) => {
    const folha = e.currentTarget.getBoundingClientRect()
    return noPapel((e.clientX - folha.left) / zoom, (e.clientY - folha.top) / zoom)
  }
  const terminarTraco = (valeu: boolean) => {
    if (valeu && traco.length) onStroke(traco)
    setTraco([])
  }

  return (
    <div className="pz-quadro">
      <div ref={janela} className="pz-quadro__janela">
        {/* biome-ignore lint/a11y/useSemanticElements: o quadro não é um formulário. */}
        <div
          role="group"
          aria-label="Quadro de ideias. Escolha uma ideia para mudar. Você também pode usar Ver lista."
          className="pz-quadro__folha"
          style={{ width: fim.x * zoom, height: fim.y * zoom }}
        >
          <div className="pz-quadro__papel" style={{ transform: `scale(${zoom})` }}>
            {nodes
              .filter((node) => node.kind === 'group')
              .concat(nodes.filter((node) => node.kind !== 'group'))
              .map((node) => {
                const caixa = caixas.get(node.id)
                if (!caixa) return null
                const figura = art.get(node.id)
                const tipo = tipoNoQuadro(faixa, node)
                const resolvida = estaResolvida(faixa, node)
                const nome = nomeDoRegistro(node, figura?.name)
                return (
                  <button
                    key={node.id}
                    ref={(cartao) => {
                      if (!cartao) return
                      cartoes.current.set(node.id, cartao)
                      return () => void cartoes.current.delete(node.id)
                    }}
                    type="button"
                    data-node-id={node.id}
                    data-tipo={tipo ?? undefined}
                    data-resolvida={resolvida || undefined}
                    className={CLASSE[node.kind]}
                    style={{
                      left: caixa.x,
                      top: caixa.y,
                      width: caixa.largura,
                      height: ehCartao(node) ? undefined : caixa.altura,
                      minHeight: ehCartao(node) ? alturaDeToque : undefined,
                    }}
                    aria-label={
                      tipo ? `${TIPOS[tipo].nome}${resolvida ? ' resolvida' : ''}: ${nome}` : nome
                    }
                    aria-pressed={selection === node.id}
                    onPointerDown={pegar}
                    onPointerMove={(e) => arrastar(e, node)}
                    onPointerUp={() => soltar(node, true)}
                    onPointerCancel={() => soltar(node, false)}
                    onClick={() => {
                      if (arrastou.current) arrastou.current = false
                      else onSelect(node.id)
                    }}
                  >
                    {node.kind === 'drawing' ? (
                      <svg aria-hidden="true" viewBox={vistaDosTracos(node)}>
                        {node.strokes.map((pontos, i) => (
                          // biome-ignore lint/suspicious/noArrayIndexKey: o traço não muda de lugar.
                          <path key={`${node.id}-${i}`} d={caminho(pontos)} className="pz-traco" />
                        ))}
                      </svg>
                    ) : (
                      <DentroDoCartao
                        node={node}
                        tipo={tipo}
                        resolvida={resolvida}
                        figura={figura}
                      />
                    )}
                  </button>
                )
              })}
            <svg
              aria-hidden="true"
              className="pz-quadro__ligacoes"
              style={{ width: fim.x, height: fim.y }}
            >
              <defs>
                <marker
                  id={seta}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 10 5 0 10z" />
                </marker>
              </defs>
              {doc.links.map((link) => {
                const de = caixas.get(link.from)
                const ate = caixas.get(link.to)
                if (!de || !ate) return null
                const { inicio, fim: chegada } = linhaEntre(de, ate)
                return (
                  <path
                    key={link.id}
                    d={`M${inicio.x} ${inicio.y}L${chegada.x} ${chegada.y}`}
                    markerEnd={`url(#${seta})`}
                  />
                )
              })}
            </svg>
            {doc.links.map((link) => {
              const de = caixas.get(link.from)
              const ate = caixas.get(link.to)
              if (!de || !ate || !link.label) return null
              const { meio } = linhaEntre(de, ate)
              return (
                <span
                  key={link.id}
                  className="pz-quadro__palavra"
                  style={{ left: meio.x, top: meio.y }}
                >
                  {link.label}
                </span>
              )
            })}
            {traco.length ? (
              <svg
                aria-hidden="true"
                className="pz-quadro__ligacoes"
                style={{ width: fim.x, height: fim.y }}
              >
                <path d={caminho(traco)} className="pz-traco" />
              </svg>
            ) : null}
          </div>
          {drawing && !blocked ? (
            <div
              className="pz-quadro__desenhar"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.currentTarget.setPointerCapture?.(e.pointerId)
                setTraco([pontoDe(e)])
              }}
              onPointerMove={(e) => {
                if (!traco.length || traco.length >= 2000) return
                const ponto = pontoDe(e)
                setTraco((antes) => [...antes, ponto])
              }}
              onPointerUp={() => terminarTraco(true)}
              onPointerCancel={() => terminarTraco(false)}
            />
          ) : null}
        </div>
      </div>
      {doc.nodes.length ? null : <p className="pz-quadro__vazio">{vazio}</p>}
      {faixa === 'arquiteto' ? (
        <ul className="pz-quadro__legenda" aria-label="Tipos de registro">
          {TIPOS_NA_ORDEM.map((tipo) => (
            <li key={tipo} data-tipo={tipo}>
              <Desenho icone={TIPOS[tipo].icone} traco={2.5} />
              {TIPOS[tipo].nome}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="pz-quadro__vista">
        <BotaoDeDesenho
          rotulo="Aproximar"
          icone={CirclePlus}
          disabled={zoom >= MAIOR}
          onClick={() => setZoom(Math.min(MAIOR, zoom * 1.25))}
        />
        <BotaoDeDesenho
          rotulo="Afastar"
          icone={CircleMinus}
          disabled={zoom <= MENOR}
          onClick={() => setZoom(Math.max(MENOR, zoom / 1.25))}
        />
        <BotaoDeDesenho rotulo="Ver tudo" icone={Maximize2} onClick={() => verTudo(MENOR)} />
      </div>
    </div>
  )
}

function DentroDoCartao({
  node,
  tipo,
  resolvida,
  figura,
}: {
  node: PensaBoardNode
  tipo: PensaBoardNode['role'] | null
  resolvida: boolean
  figura?: { name: string; url: string; label: string }
}) {
  if (node.kind === 'group') return <b>{node.text || 'Meu grupo'}</b>
  const imagem = node.image ?? figura?.url
  const { titulo, corpo } = tituloECorpo(node.text)
  const etiquetas = node.labels.filter((etiqueta) => etiqueta !== figura?.label)
  return (
    <>
      {imagem ? <img src={imagem} alt="" draggable={false} /> : null}
      {tipo && node.kind === 'text' ? (
        <small>
          <Desenho icone={TIPOS[tipo].icone} traco={2.5} />
          {TIPOS[tipo].nome}
          {resolvida ? ' · resolvida' : ''}
        </small>
      ) : null}
      {titulo ? <b>{titulo}</b> : null}
      <span className="pz-ideia__texto">
        {corpo || figura?.name || (node.kind === 'image' ? 'Imagem' : 'Sua ideia aqui')}
      </span>
      {etiquetas.length ? (
        <span className="pz-ideia__etiquetas">
          {etiquetas.map((etiqueta) => (
            <i key={etiqueta}>{etiqueta}</i>
          ))}
        </span>
      ) : null}
    </>
  )
}

/** O que tem o texto procurado, na ideia, na figura ou nas etiquetas dela. */
export function filtrarRegistros(
  doc: PensaBoardDocument,
  procurado: string,
  art = freeBoardArt(doc),
): PensaBoardNode[] {
  const texto = procurado.trim().toLocaleLowerCase()
  if (!texto) return doc.nodes
  return doc.nodes.filter((node) =>
    [node.text, art.get(node.id)?.name ?? '', ...node.labels]
      .join(' ')
      .toLocaleLowerCase()
      .includes(texto),
  )
}

const caminho = (pontos: readonly Ponto[]) =>
  pontos.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') +
  (pontos.length === 1 ? 'l0.1 0.1' : '')
