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
 */
import { type JSX, useEffect, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { PINTA_LIMITS } from '../../../core/project'
import { boundsUnion, scaleShape, shapeBounds, translateShape } from '../../../vector/geometry'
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
import { FAISCA_ZAPPY_SRC, FaiscaApoios, FaiscaOuvir, FaiscaZappyFala } from './FaiscaZappy'
import {
  FAISCA_COLORS,
  FAISCA_START_COLOR,
  FAISCA_START_WIDTH,
  FAISCA_THICKNESS,
  FAISCA_TOOLS,
  type FaiscaTool,
  faiscaToolFor,
  paintShape,
} from './faiscaEditor'
import {
  type FaiscaMexerAcao,
  IconeAjuda,
  IconeDesfazer,
  IconeEstrelaCheia,
  IconeForma,
  IconeInstrumento,
  IconeMexer,
  IconePeca,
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
  onBack,
  closing,
  onDone,
  finishing,
}: {
  onBack: (() => void) | null
  closing: boolean
  onDone: () => void
  finishing: boolean
}): JSX.Element {
  const { editor } = useEditorStores()
  const name = useEditor((state) => state.asset.name)
  const canUndo = useEditor((state) => state.canUndo)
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
      <Miniatura size={60} />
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
  tool,
  onPick,
}: {
  tool: FaiscaTool
  onPick: (tool: FaiscaTool) => void
}): JSX.Element {
  return (
    <nav aria-label={COPY.faisca.tools} className="pin-faisca-trilho">
      {FAISCA_TOOLS.map((info) => (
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

function CartaDeOpcoes({
  tool,
  cor,
  grossura,
  onGrossura,
  onForma,
  onPeca,
  onMexer,
}: {
  tool: FaiscaTool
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

function Cores({ cor, onCor }: { cor: string; onCor: (hex: string) => void }): JSX.Element {
  return (
    <fieldset aria-label={COPY.faisca.colors} className="pin-faisca-cores">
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

export function FaiscaVectorEditor({
  onBack,
  closing,
}: {
  /** Salva e volta para a galeria (o mesmo do Voltar do editor comum). `null` numa aula. */
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element {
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
  } = useVectorEditor()
  const [tool, setFaiscaTool] = useState<FaiscaTool>('lapis')
  const [cor, setCor] = useState(FAISCA_START_COLOR)
  const [grossura, setGrossura] = useState(FAISCA_START_WIDTH)
  const [festa, setFesta] = useState(false)
  const [finishing, setFinishing] = useState(false)

  // O traço do Lápis e a tinta do Balde vêm do estilo vigente do escopo: ao abrir, a cor e a
  // grossura da Faísca (o escopo nasce com o verde e o fio de 1 das outras faixas).
  const armado = useRef(false)
  useEffect(() => {
    if (armado.current) return
    armado.current = true
    adoptStyle({
      fill: FAISCA_START_COLOR,
      stroke: { color: FAISCA_START_COLOR, width: FAISCA_START_WIDTH },
      opacity: 1,
    })
    setTool('brush')
  }, [adoptStyle, setTool])

  // Uma ferramenta do escopo que mudou por fora (um atalho de teclado): o trilho acompanha; uma
  // que a Faísca não tem volta para a do instrumento escolhido.
  useEffect(() => {
    const info = FAISCA_TOOLS.find((item) => item.id === tool)
    if (!info || info.vectorTool === vectorTool) return
    const next = faiscaToolFor(vectorTool, tool)
    if (next) setFaiscaTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool])

  function armarTraco(color: string, width: number): void {
    adoptStyle({ fill: color, stroke: { color, width }, opacity: 1 })
  }

  function escolher(next: FaiscaTool): void {
    const info = FAISCA_TOOLS.find((item) => item.id === next)
    if (!info) return
    setFaiscaTool(next)
    setTool(info.vectorTool)
    // Lápis, Balde e Apagar não mexem no que estava escolhido: a cor e a grossura valem para o
    // próximo traço, não para a forma de antes.
    if (next === 'lapis' || next === 'balde' || next === 'apagar') {
      setSelectedIds([])
      armarTraco(cor, grossura)
    }
  }

  function escolherCor(hex: string): void {
    setCor(hex)
    if (tool === 'mexer' && selected.length > 0) {
      updateSelected((shape) => paintShape(shape, hex))
      return
    }
    if (tool === 'lapis' || tool === 'balde' || tool === 'apagar') armarTraco(hex, grossura)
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
    setFaiscaTool('mexer')
    setTool('select')
  }

  function mexer(acao: FaiscaMexerAcao): void {
    if (selected.length === 0) return
    if (acao === 'maior' || acao === 'menor') {
      const box = boundsUnion(selected.map(shapeBounds))
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      const k = acao === 'maior' ? FAISCA_SCALE_STEP : 1 / FAISCA_SCALE_STEP
      updateSelected((shape) => scaleShape(shape, center, k, k))
      return
    }
    if (acao === 'copiar') duplicateSelected()
    else if (acao === 'frente') moveOrder(1)
    else if (acao === 'atras') moveOrder(-1)
    else removeSelected()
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

  const fala = COPY.faisca.fala[tool]
  return (
    <div className="pin-faisca flex min-h-0 flex-1 flex-col" data-pin-faisca="">
      <Barra onBack={onBack} closing={closing} onDone={pronto} finishing={finishing} />
      <div className="pin-faisca-linha">
        <Trilho tool={tool} onPick={escolher} />
        <div className="pin-faisca-centro">
          <div className="pin-faisca-opcoes">
            <CartaDeOpcoes
              tool={tool}
              cor={cor}
              grossura={grossura}
              onGrossura={escolherGrossura}
              onForma={(forma) => inserir([construirForma(forma, doc, cor)])}
              onPeca={(peca) => inserir(construirPeca(peca, doc))}
              onMexer={mexer}
            />
          </div>
          <VectorStage layout="faisca" />
        </div>
        <aside className="pin-faisca-lado">
          <Cores cor={cor} onCor={escolherCor} />
          <FaiscaZappyFala texto={fala} />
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
