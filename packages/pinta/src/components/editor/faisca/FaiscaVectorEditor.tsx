/**
 * O Pinta da Faísca (16/12/2026, prancha 2 do canvas aprovado): o editor de VETOR da faixa de 5 a
 * 6 anos, tela a tela como o canvas. O `EditorScreen` o escolhe quando a faixa é a Faísca
 * (`presentation.band === 'faisca'`, nunca `creatorBandLayout`, que inclui o Explorador) e o
 * desenho é vetorial; pixel e mapa seguem no editor comum.
 *
 * De cima para baixo:
 * - a barra de 96 px: Voltar, a miniatura, o nome com o "Guardado", Desfazer, Apoios, "Me ajuda"
 *   (quando o host dá `askHelp`) e "Pronto!";
 * - o trilho de 132 px com os seis instrumentos (abre em Lápis);
 * - no meio, a carta de opções do instrumento (numa faixa fixa de 118 px, para a folha não pular)
 *   e a folha branca, sempre inteira à vista;
 * - a coluna de 300 px com as 12 cores e o Zappy com a frase do instrumento e o "Ouvir".
 *
 * Por baixo é o MESMO editor vetorial (`VectorEditorScope` + `VectorStage`): o que a criança faz
 * aqui é o mesmo documento, o mesmo desfazer e o mesmo salvamento das outras faixas.
 *
 * ⭐ O Explorador (17/12/2026, prancha 2 do canvas do Explorador) usa ESTE editor, com
 * `band="explorador"`: a régua menor (`.pin-faisca--explorador`), o Refazer na barra, o trilho
 * Lápis/Linha/Formas/Balde/Escolher/Apagar, a carta das formas com Cheia/Contorno (a forma entra
 * onde a criança toca na folha), a carta do Escolher com Girar (um quarto de volta) e Espelhar,
 * as Partes (`ExploradorPartes`) e os Quadros (`ExploradorQuadros`) quando o desenho é um
 * personagem. A Faísca não muda.
 */
import { type JSX, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { PINTA_LIMITS } from '../../../core/project'
import {
  boundsCenter,
  boundsUnion,
  rotateShapesAround,
  scaleShape,
  selectionRotationPivot,
  shapeBounds,
  translateShape,
} from '../../../vector/geometry'
import type { VectorShape } from '../../../vector/model'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { isPlainClick, usePintaHostChrome } from '../../hostChrome'
import { Dialog } from '../../ui/Dialog'
import { useToast } from '../../ui/Toast'
import { useEditor, useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { FAISCA_SCALE_STEP } from '../vector/VectorSelectionBar'
import { VectorStage } from '../vector/VectorStage'
import { occupiedBoundsOf, offsetInsideDoc } from '../vector/vectorTools'
import { ExploradorPartes } from './ExploradorPartes'
import { ExploradorQuadros, ExploradorTocador } from './ExploradorQuadros'
import { FAISCA_ZAPPY_SRC, FaiscaApoios, FaiscaOuvir, FaiscaZappyFala } from './FaiscaZappy'
import {
  EXPLORADOR_FORMAS,
  EXPLORADOR_THICKNESS,
  FAISCA_COLORS,
  FAISCA_START_COLOR,
  FAISCA_START_WIDTH,
  FAISCA_THICKNESS,
  type FaixaDoEditor,
  paintShape,
  type TrilhoTool,
  toolsDaFaixa,
  trilhoToolFor,
} from './faiscaEditor'
import {
  type FaiscaMexerAcao,
  IconeAjuda,
  IconeCheia,
  IconeDesfazer,
  IconeEstrelaCheia,
  IconeForma,
  IconeInstrumento,
  IconeMexer,
  IconePeca,
  IconeRefazer,
  IconeVisto,
  IconeVoltar,
} from './icones'
import {
  construirForma,
  construirPeca,
  FAISCA_FORMAS,
  FAISCA_PECAS,
  type FaiscaForma,
  type FaiscaPeca,
} from './pecas'

/** A miniatura da barra (60 px), cortada como no canvas (`slice`). */
function Miniatura({ size }: { size: number }): JSX.Element {
  const { doc } = useVectorEditor()
  const razao = doc.width / Math.max(doc.height, 1)
  const width = razao >= 1 ? size * razao : size
  const height = razao >= 1 ? size : size / razao
  return (
    <span className="pin-faisca-miniatura" aria-hidden="true">
      <span style={{ width, height }}>
        <VectorFrameSvg
          width={doc.width}
          height={doc.height}
          shapes={doc.shapes}
          className="block size-full"
        />
      </span>
    </span>
  )
}

function SeloGuardado(): JSX.Element {
  const saveState = useEditor((state) => state.saveState)
  const saveError = useEditor((state) => state.saveError)
  const tone = saveState === 'saved' ? 'ok' : saveState === 'error' ? 'erro' : 'calmo'
  const label =
    saveState === 'saved'
      ? COPY.faisca.saved
      : saveState === 'error'
        ? (saveError ?? COPY.editor.saveError)
        : COPY.editor.saving
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`pin-faisca-selo pin-faisca-selo--${tone}`}
    >
      {tone === 'ok' ? <IconeVisto /> : null}
      {label}
    </span>
  )
}

function Barra({
  band,
  onBack,
  closing,
  onDone,
  finishing,
}: {
  band: FaixaDoEditor
  onBack: (() => void) | null
  closing: boolean
  onDone: () => void
  finishing: boolean
}): JSX.Element {
  const { editor } = useEditorStores()
  const name = useEditor((state) => state.asset.name)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const askHelp = usePintaHostChrome()?.askHelp ?? null
  return (
    <header className="pin-faisca-barra">
      {onBack ? (
        <button
          type="button"
          className="pin-faisca-ib"
          aria-label={COPY.faisca.back}
          disabled={closing}
          aria-busy={closing}
          onClick={onBack}
        >
          <IconeVoltar />
        </button>
      ) : null}
      <Miniatura size={band === 'explorador' ? 52 : 60} />
      <span className="pin-faisca-nome">
        <span className="pin-faisca-nome__texto" title={name}>
          {name}
        </span>
        <SeloGuardado />
      </span>
      <span className="pin-faisca-espaco" />
      <button
        type="button"
        className="pin-faisca-ib"
        aria-label={COPY.faisca.undo}
        disabled={!canUndo}
        onClick={() => editor.getState().undo()}
      >
        <IconeDesfazer />
      </button>
      {band === 'explorador' ? (
        <button
          type="button"
          className="pin-faisca-ib"
          aria-label={COPY.explorador.redo}
          disabled={!canRedo}
          onClick={() => editor.getState().redo()}
        >
          <IconeRefazer />
        </button>
      ) : null}
      <span className="pin-faisca-divisoria" aria-hidden="true" />
      <FaiscaApoios />
      {askHelp ? (
        <a
          className="pin-faisca-ajuda"
          href={askHelp.href}
          onClick={(event) => {
            if (!askHelp.onNavigate || !isPlainClick(event)) return
            event.preventDefault()
            askHelp.onNavigate()
          }}
        >
          <IconeAjuda />
          {askHelp.label}
        </a>
      ) : null}
      <button
        type="button"
        className="pin-faisca-pronto"
        disabled={finishing}
        aria-busy={finishing}
        onClick={onDone}
      >
        <IconeEstrelaCheia />
        {COPY.faisca.done}
      </button>
    </header>
  )
}

function Trilho({
  band,
  tool,
  onPick,
}: {
  band: FaixaDoEditor
  tool: TrilhoTool
  onPick: (tool: TrilhoTool) => void
}): JSX.Element {
  return (
    <nav aria-label={COPY.faisca.tools} className="pin-faisca-trilho">
      {toolsDaFaixa(band).map((info) => (
        <button
          key={info.id}
          type="button"
          className="pin-faisca-inst"
          aria-pressed={tool === info.id}
          onClick={() => onPick(info.id)}
        >
          <span className="pin-faisca-lad" style={{ background: info.tile, color: info.ink }}>
            <IconeInstrumento tool={info.id} />
          </span>
          {info.label}
        </button>
      ))}
    </nav>
  )
}

const MEXER_ACOES: ReadonlyArray<{ acao: FaiscaMexerAcao; label: string }> = [
  { acao: 'maior', label: COPY.faisca.bigger },
  { acao: 'menor', label: COPY.faisca.smaller },
  { acao: 'copiar', label: COPY.faisca.copy },
  { acao: 'frente', label: COPY.faisca.front },
  { acao: 'atras', label: COPY.faisca.back2 },
  { acao: 'tirar', label: COPY.faisca.remove },
]

/** A carta do Escolher do Explorador, na ordem do canvas, todas com o rótulo embaixo. */
const ESCOLHER_ACOES: ReadonlyArray<{ acao: FaiscaMexerAcao; label: string }> = [
  { acao: 'copiar', label: COPY.explorador.copy },
  { acao: 'maior', label: COPY.explorador.bigger },
  { acao: 'menor', label: COPY.explorador.smaller },
  { acao: 'girar', label: COPY.explorador.rotate },
  { acao: 'espelhar', label: COPY.explorador.mirror },
  { acao: 'frente', label: COPY.explorador.front },
  { acao: 'atras', label: COPY.explorador.back2 },
  { acao: 'tirar', label: COPY.explorador.remove },
]

/** As cartas do Explorador: grossura com rótulo, formas com Cheia/Contorno e o Escolher. */
function CartaDoExplorador({
  tool,
  cor,
  grossura,
  forma,
  cheia,
  onGrossura,
  onForma,
  onCheia,
  onMexer,
}: {
  tool: TrilhoTool
  cor: string
  grossura: number
  forma: FaiscaForma | null
  cheia: boolean
  onGrossura: (width: number) => void
  onForma: (forma: FaiscaForma) => void
  onCheia: () => void
  onMexer: (acao: FaiscaMexerAcao) => void
}): JSX.Element | null {
  if (tool === 'lapis' || tool === 'linha' || tool === 'apagar')
    return (
      <fieldset aria-label={COPY.explorador.thickness} className="pin-faisca-carta">
        <span className="pin-faisca-rotulo" aria-hidden="true">
          {COPY.explorador.thickness}
        </span>
        {EXPLORADOR_THICKNESS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="pin-faisca-ib"
            aria-label={item.label}
            aria-pressed={grossura === item.width}
            onClick={() => onGrossura(item.width)}
          >
            <span
              className="pin-faisca-ponto"
              style={{ width: item.dot, height: item.dot, background: cor }}
            />
          </button>
        ))}
      </fieldset>
    )
  if (tool === 'formas')
    return (
      <fieldset
        aria-label={COPY.explorador.shapes}
        className="pin-faisca-carta pin-faisca-carta--mexer"
      >
        {EXPLORADOR_FORMAS.map((item) => (
          <span key={item} className="pin-faisca-ctx">
            <button
              type="button"
              className="pin-faisca-ib"
              aria-label={COPY.faisca.shape[item]}
              aria-pressed={forma === item}
              onClick={() => onForma(item)}
            >
              <IconeForma forma={item} cor={cor} />
            </button>
            <span aria-hidden="true">{COPY.faisca.shape[item]}</span>
          </span>
        ))}
        <span className="pin-faisca-divisoria" aria-hidden="true" />
        <span className="pin-faisca-ctx">
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.explorador.fillToggle}
            aria-pressed={cheia}
            onClick={onCheia}
          >
            <IconeCheia cheia={cheia} cor={cor} />
          </button>
          <span aria-hidden="true">{cheia ? COPY.explorador.cheia : COPY.explorador.contorno}</span>
        </span>
      </fieldset>
    )
  if (tool === 'escolher')
    return (
      <fieldset
        aria-label={COPY.explorador.change}
        className="pin-faisca-carta pin-faisca-carta--mexer"
      >
        {ESCOLHER_ACOES.map(({ acao, label }) => (
          <span
            key={acao}
            className={`pin-faisca-ctx${acao === 'tirar' ? ' pin-faisca-ctx--tirar' : ''}`}
          >
            <button
              type="button"
              className="pin-faisca-ib"
              aria-label={label}
              onClick={() => onMexer(acao)}
            >
              <IconeMexer acao={acao} />
            </button>
            <span aria-hidden="true">{label}</span>
          </span>
        ))}
      </fieldset>
    )
  // Balde: a carta fica vazia (a faixa continua lá, a folha não pula).
  return null
}

function CartaDeOpcoes({
  tool,
  cor,
  grossura,
  onGrossura,
  onForma,
  onPeca,
  onMexer,
}: {
  tool: TrilhoTool
  cor: string
  grossura: number
  onGrossura: (width: number) => void
  onForma: (forma: FaiscaForma) => void
  onPeca: (peca: FaiscaPeca) => void
  onMexer: (acao: FaiscaMexerAcao) => void
}): JSX.Element | null {
  if (tool === 'lapis' || tool === 'apagar')
    return (
      <fieldset aria-label={COPY.faisca.thickness} className="pin-faisca-carta">
        {FAISCA_THICKNESS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="pin-faisca-ib"
            aria-label={item.label}
            aria-pressed={grossura === item.width}
            onClick={() => onGrossura(item.width)}
          >
            <span
              className="pin-faisca-ponto"
              style={{ width: item.dot, height: item.dot, background: cor }}
            />
          </button>
        ))}
      </fieldset>
    )
  if (tool === 'formas')
    return (
      <fieldset aria-label={COPY.faisca.shapes} className="pin-faisca-carta">
        {FAISCA_FORMAS.map((forma) => (
          <button
            key={forma}
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.faisca.shape[forma]}
            onClick={() => onForma(forma)}
          >
            <IconeForma forma={forma} cor={cor} />
          </button>
        ))}
      </fieldset>
    )
  if (tool === 'pecas')
    return (
      <fieldset aria-label={COPY.faisca.pieces} className="pin-faisca-carta">
        {FAISCA_PECAS.map((peca) => (
          <button
            key={peca}
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.faisca.piece[peca]}
            onClick={() => onPeca(peca)}
          >
            <IconePeca peca={peca} />
          </button>
        ))}
      </fieldset>
    )
  if (tool === 'mexer')
    return (
      <fieldset
        aria-label={COPY.faisca.change}
        className="pin-faisca-carta pin-faisca-carta--mexer"
      >
        {MEXER_ACOES.map(({ acao, label }) => (
          <span
            key={acao}
            className={`pin-faisca-ctx${acao === 'tirar' ? ' pin-faisca-ctx--tirar' : ''}`}
          >
            <button
              type="button"
              className="pin-faisca-ib"
              aria-label={label}
              onClick={() => onMexer(acao)}
            >
              <IconeMexer acao={acao} />
            </button>
            <span aria-hidden="true">{label}</span>
          </span>
        ))}
      </fieldset>
    )
  // Balde: a carta fica vazia (a faixa continua lá, a folha não pula).
  return null
}

function Cores({
  cor,
  onCor,
  rotulo = false,
}: {
  cor: string
  onCor: (hex: string) => void
  /** O "Cores" escrito em cima da grade (o Explorador; a Faísca não tem). */
  rotulo?: boolean
}): JSX.Element {
  return (
    <fieldset aria-label={COPY.faisca.colors} className="pin-faisca-cores">
      {rotulo ? <legend className="pin-faisca-rotulo">{COPY.explorador.colors}</legend> : null}
      {FAISCA_COLORS.map((item) => (
        <button
          key={item.hex}
          type="button"
          className="pin-faisca-cor"
          aria-label={item.name}
          aria-pressed={cor === item.hex}
          style={{ background: item.hex }}
          onClick={() => onCor(item.hex)}
        />
      ))}
    </fieldset>
  )
}

/** A festa do "Pronto!": a criação grande, o Zappy com a frase e o Ouvir, Continuar e Meus desenhos. */
function Festa({
  open,
  onClose,
  onGallery,
}: {
  open: boolean
  onClose: () => void
  onGallery: (() => void) | null
}): JSX.Element {
  const { doc } = useVectorEditor()
  const name = useEditor((state) => state.asset.name)
  return (
    <Dialog open={open} onClose={onClose} title={COPY.faisca.festaTitulo} wide>
      <div className="pin-faisca-festa">
        <figure className="pin-faisca-festa__obra" aria-label={COPY.faisca.drawingAlt(name)}>
          <VectorFrameSvg
            width={doc.width}
            height={doc.height}
            shapes={doc.shapes}
            className="block h-auto w-full"
          />
        </figure>
        <div className="pin-faisca-zappy pin-faisca-zappy--festa">
          <img src={FAISCA_ZAPPY_SRC} alt={COPY.faisca.zappy} width={96} height={96} />
          <div className="pin-faisca-balao">
            <p>{COPY.faisca.festaFala}</p>
            <FaiscaOuvir texto={COPY.faisca.festaFala} />
          </div>
        </div>
        <div className="pin-faisca-festa__acoes">
          <button type="button" className="pin-faisca-botao" onClick={onClose}>
            {COPY.faisca.continuar}
          </button>
          {onGallery ? (
            <button
              type="button"
              className="pin-faisca-botao pin-faisca-botao--verde"
              onClick={onGallery}
            >
              {COPY.faisca.meusDesenhos}
            </button>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}

/** A frase do instrumento na faixa (o balão do Zappy). */
function falaDoInstrumento(band: FaixaDoEditor, tool: TrilhoTool): string {
  if (band === 'explorador') {
    const falas: Record<string, string> = COPY.explorador.fala
    return falas[tool] ?? COPY.explorador.fala.lapis
  }
  const falas: Record<string, string> = COPY.faisca.fala
  return falas[tool] ?? COPY.faisca.fala.lapis
}

export function FaiscaVectorEditor({
  onBack,
  closing,
  band = 'faisca',
}: {
  /** Salva e volta para a galeria (o mesmo do Voltar do editor comum). `null` numa aula. */
  onBack: (() => void) | null
  closing: boolean
  /** A faixa: a Faísca (o padrão) ou o Explorador. Comparada exata pelo `EditorScreen`. */
  band?: FaixaDoEditor
}): JSX.Element {
  const explorador = band === 'explorador'
  const ferramentas = toolsDaFaixa(band)
  // O instrumento que escolhe e muda (Mexer na Faísca, Escolher no Explorador).
  const mexerTool: TrilhoTool = explorador ? 'escolher' : 'mexer'
  const { editor } = useEditorStores()
  const { showToast } = useToast()
  const {
    doc,
    tool: vectorTool,
    setTool,
    selected,
    setSelectedIds,
    adoptStyle,
    updateSelected,
    currentShapes,
    commitShapes,
    duplicateSelected,
    moveOrder,
    removeSelected,
    flipSelected,
    svgRef,
  } = useVectorEditor()
  const [tool, setFaiscaTool] = useState<TrilhoTool>('lapis')
  const [cor, setCor] = useState(FAISCA_START_COLOR)
  const [grossura, setGrossura] = useState(FAISCA_START_WIDTH)
  const [festa, setFesta] = useState(false)
  const [finishing, setFinishing] = useState(false)
  // Explorador: a frase do momento (uma ação, uma parte, um quadro) por cima da do instrumento;
  // trocar de instrumento volta para a dele. A Faísca não usa (a frase é sempre a do instrumento).
  const [recado, setRecado] = useState<string | null>(null)
  // Explorador: a forma escolhida na carta (entra onde a criança tocar na folha) e Cheia/Contorno.
  const [forma, setForma] = useState<FaiscaForma | null>(null)
  const [cheia, setCheia] = useState(true)
  // Explorador: o "Ver mexer" tocando na folha.
  const [tocando, setTocando] = useState(false)

  // O traço do Lápis e a tinta do Balde vêm do estilo vigente do escopo: ao abrir, a cor e a
  // grossura da Faísca (o escopo nasce com o verde e o fio de 1 das outras faixas).
  // O VectorEditorScope já nasce com brush. Prepare só a tinta antes da primeira pintura,
  // sem recolocar o Lápis depois que a criança já escolheu outro instrumento.
  const armado = useRef(false)
  useLayoutEffect(() => {
    if (armado.current) return
    armado.current = true
    adoptStyle({
      fill: FAISCA_START_COLOR,
      stroke: { color: FAISCA_START_COLOR, width: FAISCA_START_WIDTH },
      opacity: 1,
    })
  }, [adoptStyle])

  // Uma ferramenta do escopo que mudou por fora (um atalho de teclado): o trilho acompanha; uma
  // que a faixa não tem volta para a do instrumento escolhido.
  useEffect(() => {
    const info = ferramentas.find((item) => item.id === tool)
    if (!info || info.vectorTool === vectorTool) return
    const next = trilhoToolFor(band, vectorTool, tool)
    if (next) setFaiscaTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool, ferramentas, band])

  function armarTraco(color: string, width: number): void {
    adoptStyle({ fill: color, stroke: { color, width }, opacity: 1 })
  }

  function escolher(next: TrilhoTool): void {
    const info = ferramentas.find((item) => item.id === next)
    if (!info) return
    setFaiscaTool(next)
    setTool(info.vectorTool)
    setRecado(null)
    setForma(null)
    // Lápis, Linha, Balde e Apagar não mexem no que estava escolhido: a cor e a grossura valem
    // para o próximo traço, não para a forma de antes.
    if (next === 'lapis' || next === 'linha' || next === 'balde' || next === 'apagar') {
      setSelectedIds([])
      armarTraco(cor, grossura)
    }
  }

  function escolherCor(hex: string): void {
    setCor(hex)
    if (tool === mexerTool && selected.length > 0) {
      updateSelected((shape) => paintShape(shape, hex))
      return
    }
    if (tool === 'lapis' || tool === 'linha' || tool === 'balde' || tool === 'apagar')
      armarTraco(hex, grossura)
  }

  function escolherGrossura(width: number): void {
    setGrossura(width)
    armarTraco(cor, width)
  }

  /** Insere formas novas no meio da folha: um desfazer, escolhidas, e o trilho vai para o Mexer. */
  function inserir(novas: VectorShape[]): void {
    const shapes = currentShapes()
    if (novas.length === 0) return
    if (shapes.length + novas.length > PINTA_LIMITS.maxShapes) {
      showToast(COPY.vector.shapeLimit)
      return
    }
    // A segunda peça igual não nasce exatamente em cima da primeira (pareceria que nada mudou).
    const caixa = boundsUnion(novas.map(shapeBounds))
    const ocupadas = occupiedBoundsOf(shapes)
    const repetida = ocupadas.some(
      (b) =>
        Math.abs(b.x - caixa.x) < 0.5 &&
        Math.abs(b.y - caixa.y) < 0.5 &&
        Math.abs(b.width - caixa.width) < 0.5 &&
        Math.abs(b.height - caixa.height) < 0.5,
    )
    const { dx, dy } = repetida ? offsetInsideDoc(caixa, doc, ocupadas) : { dx: 0, dy: 0 }
    const prontas =
      dx === 0 && dy === 0 ? novas : novas.map((shape) => translateShape(shape, dx, dy))
    commitShapes([...shapes, ...prontas])
    setSelectedIds(prontas.map((shape) => shape.id))
    setFaiscaTool(mexerTool)
    setTool('select')
    setRecado(null)
    setForma(null)
  }

  /** Explorador: a forma da carta, cheia na cor ou só o contorno na cor. */
  function formaDoExplorador(item: FaiscaForma): VectorShape {
    const pronta = construirForma(item, doc, cor)
    if (cheia) return pronta
    return {
      ...pronta,
      fill: 'none',
      stroke: { color: cor, width: pronta.stroke?.width ?? 2 },
    } as VectorShape
  }

  /**
   * Explorador: com uma forma escolhida, o toque na folha a põe ALI (centrada no dedo). O toque é
   * pego na captura, antes do palco, para não virar um "escolher" no vazio.
   */
  function tocarNaFolha(event: PointerEvent<HTMLDivElement>): void {
    if (!explorador || tool !== 'formas' || !forma) return
    const svg = svgRef.current
    if (!svg || !(event.target instanceof Node) || !svg.contains(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    const rect = svg.getBoundingClientRect()
    const x =
      rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * doc.width : doc.width / 2
    const y =
      rect.height > 0 ? ((event.clientY - rect.top) / rect.height) * doc.height : doc.height / 2
    const nova = formaDoExplorador(forma)
    const centro = boundsCenter(shapeBounds(nova))
    inserir([translateShape(nova, Math.round(x - centro.x), Math.round(y - centro.y))])
  }

  function mexer(acao: FaiscaMexerAcao): void {
    if (selected.length === 0) {
      if (explorador) setRecado(COPY.explorador.escolhaPrimeiro)
      return
    }
    if (acao === 'maior' || acao === 'menor') {
      const box = boundsUnion(selected.map(shapeBounds))
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      const k = acao === 'maior' ? FAISCA_SCALE_STEP : 1 / FAISCA_SCALE_STEP
      updateSelected((shape) => scaleShape(shape, center, k, k))
      if (explorador) setRecado(acao === 'maior' ? COPY.explorador.maior : COPY.explorador.menor)
      return
    }
    if (acao === 'girar') {
      // Um quarto de volta por toque (decisão de 17/12/2026), a seleção inteira em torno do
      // pivô dela: uma parte de várias formas gira junta, sem se desmontar.
      const livres = selected.filter((shape) => shape.locked !== true)
      if (livres.length === 0) {
        showToast(COPY.layers.lockedShapeWarning)
        return
      }
      commitShapes(
        rotateShapesAround(
          currentShapes(),
          livres.map((shape) => shape.id),
          selectionRotationPivot(livres),
          90,
        ),
      )
      setRecado(COPY.explorador.girou)
      return
    }
    if (acao === 'espelhar') {
      flipSelected('h')
      setRecado(COPY.explorador.espelhou)
      return
    }
    if (acao === 'copiar') duplicateSelected()
    else if (acao === 'frente') moveOrder(1)
    else if (acao === 'atras') moveOrder(-1)
    else removeSelected()
    if (!explorador) return
    if (acao === 'copiar') setRecado(COPY.explorador.copiou)
    else if (acao === 'frente') setRecado(COPY.explorador.frente)
    else if (acao === 'atras') setRecado(COPY.explorador.atras)
    else setRecado(COPY.explorador.tirou)
  }

  function pronto(): void {
    if (finishing) return
    setFinishing(true)
    void editor
      .getState()
      .flush()
      .then((result) => {
        setFinishing(false)
        if (result.ok) setFesta(true)
        else showToast(result.error)
      })
  }

  const fala = recado ?? falaDoInstrumento(band, tool)
  return (
    <div
      className={`pin-faisca${explorador ? ' pin-faisca--explorador' : ''} flex min-h-0 flex-1 flex-col`}
      data-pin-faisca=""
      data-pin-faixa={band}
    >
      <Barra band={band} onBack={onBack} closing={closing} onDone={pronto} finishing={finishing} />
      <div className="pin-faisca-linha">
        <Trilho band={band} tool={tool} onPick={escolher} />
        <div className="pin-faisca-centro">
          <div className="pin-faisca-opcoes">
            {explorador ? (
              <CartaDoExplorador
                tool={tool}
                cor={cor}
                grossura={grossura}
                forma={forma}
                cheia={cheia}
                onGrossura={escolherGrossura}
                onForma={(item) => {
                  setForma(item)
                  setSelectedIds([])
                  setRecado(COPY.explorador.formaEscolhida(COPY.faisca.shape[item]))
                }}
                onCheia={() => setCheia((atual) => !atual)}
                onMexer={mexer}
              />
            ) : (
              <CartaDeOpcoes
                tool={tool}
                cor={cor}
                grossura={grossura}
                onGrossura={escolherGrossura}
                onForma={(item) => inserir([construirForma(item, doc, cor)])}
                onPeca={(peca) => inserir(construirPeca(peca, doc))}
                onMexer={mexer}
              />
            )}
          </div>
          {explorador ? (
            <div className="pin-faisca-folha" onPointerDownCapture={tocarNaFolha}>
              <VectorStage layout="faisca" />
              {tocando ? <ExploradorTocador /> : null}
            </div>
          ) : (
            <VectorStage layout="faisca" />
          )}
          {explorador ? (
            <ExploradorQuadros tocando={tocando} onTocando={setTocando} onFala={setRecado} />
          ) : null}
        </div>
        <aside className="pin-faisca-lado">
          <Cores cor={cor} onCor={escolherCor} rotulo={explorador} />
          {explorador ? <ExploradorPartes onFala={setRecado} /> : null}
          <FaiscaZappyFala texto={fala} compacto={explorador} />
        </aside>
      </div>
      <Festa
        open={festa}
        onClose={() => setFesta(false)}
        onGallery={
          onBack
            ? () => {
                setFesta(false)
                onBack()
              }
            : null
        }
      />
    </div>
  )
}
