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
 *
 * ⭐ O Construtor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Construtor") também usa
 * ESTE editor, com `band="construtor"`: a barra com Plano, Versões, Apoios e Conferir, o trilho
 * de sete instrumentos, o Escolher com o alvo, os três jeitos e o Prever (`ConstrutorEscolher`),
 * as Camadas (`ConstrutorCamadas`), os Quadros (`ConstrutorQuadros`), o Ver no cenário e os
 * painéis (`ConstrutorPaineis`). O reenvio ao Estúdio (`useStudioResync`) vale em toda faixa.
 *
 * ⭐ O Inventor (17/12/2026, canvas "Pinta e Molda para o Inventor") chega aqui com
 * `band="inventor"` e este editor só escolhe o que montar: a tela dele mora em arquivos próprios
 * (`InventorEditor` e os `Inventor*.tsx`, `inventor*.ts`). Nada das outras faixas muda. O
 * Arquiteto (`ArquitetoEditor`) e o Visionário (`VisionarioEditor`, 18/12/2026) também.
 *
 * ⭐ No bloco de aula (`FAIXA_NA_AULA.liga`, 17/12/2026) as cascas leem o que a aula permite em
 * `useFaixaNaAula()`: instrumento e forma não liberados SOMEM (`instrumentoLiberado`,
 * `formaLiberada`), sem imagem/arquivo sem `podeExportar`, sem "Usar no jogo" nem reenvio ao
 * Estúdio, e o "Pronto!" envia o bloco (`useProntoDaFaixa`, festa sem "Meus desenhos"). O
 * Construtor mantém o Conferir (como pílula) e ganha o "Pronto!". Fora da aula nada muda.
 */
import { CENA_VIVA_PALCO_2D } from '@sistemazero/core/cena-art/defaults'
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import {
  type JSX,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { activeShapesOf } from '../../../core/assetEdit'
import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import { PINTA_LIMITS, type VectorFrame } from '../../../core/project'
import {
  restoreVectorVersion,
  saveVectorVersion,
  type VectorVersionedAsset,
} from '../../../core/vectorVersions'
import { triggerDownload } from '../../../export/download'
import { dataUrlToBlob } from '../../../export/png'
import { buildStudioMapBundle } from '../../../export/studioMapBundle'
import {
  boundsCenter,
  boundsUnion,
  rotateShapesAround,
  scaleShape,
  selectionRotationPivot,
  shapeBounds,
  translateShape,
} from '../../../vector/geometry'
import { clipPathId, resolveMaskScene } from '../../../vector/mask'
import type { VectorShape } from '../../../vector/model'
import { SceneDefs, ShapeElement, VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { usePintaApp, usePintaGallery } from '../../appContext'
import { isPlainClick, usePintaHostChrome } from '../../hostChrome'
import { useToast } from '../../ui/Toast'
import { CarinhasButton } from '../Carinhas'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { useStudioResync } from '../useStudioResync'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { FAISCA_SCALE_STEP } from '../vector/VectorSelectionBar'
import { VectorStage } from '../vector/VectorStage'
import { occupiedBoundsOf, offsetInsideDoc } from '../vector/vectorTools'
import { ArquitetoEditor } from './ArquitetoEditor'
import { SeloGuardado } from './BarraVetorial'
import { ConstrutorCamadas } from './ConstrutorCamadas'
import {
  CartaDoEscolher,
  CartaoPrever,
  EtiquetaDoAlvo,
  Traco,
  useEscolherDoConstrutor,
} from './ConstrutorEscolher'
import {
  type Apoio,
  CompararVersao,
  EscolherVista,
  type ItemConferido,
  PainelApoios,
  PainelConferir,
  PainelPlano,
  PainelVersoes,
} from './ConstrutorPaineis'
import { ConstrutorQuadros } from './ConstrutorQuadros'
import { camadasDoDesenho, temCamadas } from './camadas'
import {
  animacaoVoltaAoComeco,
  CHAVES,
  camadasComNome,
  ehListaDeCores,
  ehMarcas,
  ehPlano,
  gravarLocal,
  guardarCorDoProjeto,
  type ItemDoPlano,
  lerLocal,
  type MarcasDaCrianca,
  planoComPartes,
  proximaEtapa,
  versaoDeHoje,
} from './construtor'
import { ExploradorPartes } from './ExploradorPartes'
import { ExploradorQuadros, ExploradorTocador } from './ExploradorQuadros'
import { FaiscaApoios, FaiscaZappyFala } from './FaiscaZappy'
import {
  CONSTRUTOR_THICKNESS,
  EXPLORADOR_FORMAS,
  EXPLORADOR_THICKNESS,
  FAISCA_COLORS,
  FAISCA_START_COLOR,
  FAISCA_START_WIDTH,
  FAISCA_THICKNESS,
  type FaixaDoEditor,
  formaLiberada,
  instrumentoLiberado,
  paintShape,
  type TrilhoTool,
  type TrilhoToolInfo,
  toolsDaFaixa,
  trilhoToolFor,
} from './faiscaEditor'
import { useFaixaNaAula } from './faixaNaAula'
import { InventorEditor } from './InventorEditor'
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
  IconeVoltar,
} from './icones'
import { Festa, useProntoDaFaixa } from './ProntoDaFaixa'
import {
  construirForma,
  construirPeca,
  FAISCA_FORMAS,
  FAISCA_PECAS,
  FAISCA_TINTA,
  type FaiscaForma,
  type FaiscaPeca,
} from './pecas'
import { proporcaoDaFolha } from './proporcaoDaFolha'
import { VisionarioEditor } from './VisionarioEditor'

/** A miniatura da barra (60 px), cortada como no canvas (`slice`). */
function Miniatura({ size }: { size: number }): JSX.Element {
  const { doc } = useVectorEditor()
  const face = useEditor((s) => (s.asset.kind === 'vector-sprite' ? s.asset.carinha : undefined))
  const razao = doc.width / Math.max(doc.height, 1)
  const width = razao >= 1 ? size * razao : size
  const height = razao >= 1 ? size : size / razao
  return (
    <span className="pin-faisca-miniatura" aria-hidden="true">
      <span style={{ width, height }}>
        <VectorFrameSvg
          face={face}
          width={doc.width}
          height={doc.height}
          shapes={doc.shapes}
          className="block size-full"
        />
      </span>
    </span>
  )
}

/** Os painéis da barra do Construtor (um aberto por vez). */
type PainelDoConstrutor = 'plano' | 'versoes' | 'apoios' | 'conferir' | 'vista'

function Barra({
  band,
  onBack,
  closing,
  onDone,
  finishing,
  onUseInPlan,
  usingInPlan = false,
  painel = null,
  onPainel,
  naAula = false,
}: {
  band: FaixaDoEditor
  onBack: (() => void) | null
  closing: boolean
  onDone: () => void
  finishing: boolean
  onUseInPlan?: (() => void) | undefined
  usingInPlan?: boolean
  /** O Construtor: o painel aberto e a troca (Plano, Versões, Apoios, Conferir). */
  painel?: PainelDoConstrutor | null
  onPainel?: (painel: PainelDoConstrutor) => void
  /**
   * No bloco de aula (`FAIXA_NA_AULA`) o Construtor ganha o "Pronto!" que envia; o Conferir fica,
   * como pílula (a prancha Aula: o Conferir da faixa antes de enviar).
   */
  naAula?: boolean
}): JSX.Element {
  const construtor = band === 'construtor'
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
          aria-label={construtor ? COPY.construtor.voltar : COPY.faisca.back}
          disabled={closing || usingInPlan}
          aria-busy={closing}
          onClick={onBack}
        >
          <IconeVoltar />
        </button>
      ) : null}
      <Miniatura size={band === 'faisca' ? 60 : band === 'explorador' ? 52 : 46} />
      <span className="pin-faisca-nome">
        <span className="pin-faisca-nome__texto" title={name}>
          {name}
        </span>
        <SeloGuardado />
      </span>
      <CarinhasButton />
      <span className="pin-faisca-espaco" />
      <button
        type="button"
        className="pin-faisca-ib"
        aria-label={COPY.faisca.undo}
        disabled={!canUndo || usingInPlan}
        onClick={() => editor.getState().undo()}
      >
        <IconeDesfazer />
      </button>
      {band !== 'faisca' ? (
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
      {construtor && onPainel ? (
        <>
          <button
            type="button"
            className="pin-construtor-pilula"
            aria-expanded={painel === 'plano'}
            onClick={() => onPainel('plano')}
          >
            <Traco d="M3 4h5v16H3z M10 4h5v11h-5z M17 4h4v7h-4z" size={20} />
            {COPY.construtor.plano}
          </button>
          <button
            type="button"
            className="pin-construtor-pilula"
            aria-expanded={painel === 'versoes'}
            onClick={() => onPainel('versoes')}
          >
            <Traco d="M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5 M12 7v5l3 2" size={20} />
            {COPY.construtor.versoes}
          </button>
          <button
            type="button"
            className="pin-faisca-ib pin-construtor-apoios"
            aria-label={COPY.construtor.apoios}
            aria-expanded={painel === 'apoios'}
            onClick={() => onPainel('apoios')}
          >
            <Traco d="M4 7h9M17 7h3M4 17h3M11 17h9 M13 7a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0 M7 17a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0" />
          </button>
        </>
      ) : (
        <FaiscaApoios />
      )}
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
      {construtor && onPainel ? (
        <button
          type="button"
          className={naAula ? 'pin-construtor-pilula' : 'pin-faisca-pronto'}
          aria-expanded={painel === 'conferir'}
          onClick={() => onPainel('conferir')}
        >
          <Traco
            d="M9 11l3 3 8-8 M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
            size={naAula ? 20 : 22}
          />
          {COPY.construtor.conferir}
        </button>
      ) : null}
      {construtor && onPainel && !naAula ? null : (
        <button
          type="button"
          className="pin-faisca-pronto"
          disabled={finishing || usingInPlan}
          aria-busy={finishing}
          onClick={onDone}
        >
          <IconeEstrelaCheia />
          {COPY.faisca.done}
        </button>
      )}
      {onUseInPlan ? (
        <button
          type="button"
          className="pin-faisca-pronto pin-faisca-usar-no-plano"
          disabled={closing || finishing || usingInPlan}
          aria-busy={usingInPlan}
          onClick={onUseInPlan}
        >
          <Traco d="M4 3h12l4 4v14H4z M8 12l3 3 5-5" size={22} />
          {usingInPlan ? 'Levando seu desenho…' : 'Usar no meu plano'}
        </button>
      ) : null}
    </header>
  )
}

function Trilho({
  ferramentas,
  tool,
  onPick,
}: {
  /** O trilho da faixa (na aula, só o que a professora liberou). */
  ferramentas: readonly TrilhoToolInfo[]
  tool: TrilhoTool
  onPick: (tool: TrilhoTool) => void
}): JSX.Element {
  return (
    <nav aria-label={COPY.faisca.tools} className="pin-faisca-trilho">
      {ferramentas.map((info) => (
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
  { acao: 'levar', label: COPY.faisca.levar },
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
  liberada,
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
  /** Na aula, só as formas das ferramentas liberadas (`formaLiberada`). */
  liberada: (toolId: string) => boolean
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
        {EXPLORADOR_FORMAS.filter((item) => formaLiberada(item, liberada)).map((item) => (
          <span key={item} className="pin-faisca-ctx">
            <button
              type="button"
              className="pin-faisca-ib"
              aria-label={COPY.faisca.shape[item]}
              aria-pressed={forma === item}
              onClick={() => onForma(item)}
            >
              <IconeForma forma={item} cor={cor} cheia={cheia} />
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
  levar,
  tool,
  cor,
  grossura,
  formas,
  linhaAtiva,
  onLinha,
  onGrossura,
  onForma,
  onPeca,
  onMexer,
}: {
  levar: boolean
  tool: TrilhoTool
  cor: string
  grossura: number
  formas: readonly FaiscaForma[]
  linhaAtiva: boolean
  onLinha?: () => void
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
      <fieldset
        aria-label={COPY.faisca.shapes}
        className="pin-faisca-carta pin-faisca-carta--formas"
      >
        {onLinha ? (
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.tools.line}
            aria-pressed={linhaAtiva}
            onClick={onLinha}
          >
            <IconeForma forma="linha" cor={cor} />
          </button>
        ) : null}
        {formas.map((forma) => (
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
              aria-pressed={acao === 'levar' ? levar : undefined}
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

/** As formas de arrastar do Construtor (a ferramenta do escopo de cada uma). */
const CONSTRUTOR_FORMAS = [
  { id: 'retangulo', tool: 'rect', d: 'M3 6h18v12H3z' },
  { id: 'circulo', tool: 'ellipse', d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z' },
  { id: 'triangulo', tool: 'polygon', d: 'M12 3 21 20H3z' },
  {
    id: 'estrela',
    tool: 'star',
    d: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  },
] as const
type ConstrutorForma = (typeof CONSTRUTOR_FORMAS)[number]['id']
type Preenchimento = 'cheia' | 'contorno' | 'osDois'
type BaldeModo = 'fundo' | 'contorno'

/** As cartas do Construtor que não são o Escolher: grossura, formas, balde e pegar cor. */
function CartaDoConstrutor({
  tool,
  cor,
  grossura,
  forma,
  preenchimento,
  balde,
  onGrossura,
  onForma,
  onPreenchimento,
  onBalde,
  onGuardarCor,
  liberada,
}: {
  tool: TrilhoTool
  cor: string
  grossura: number
  forma: ConstrutorForma
  preenchimento: Preenchimento
  balde: BaldeModo
  onGrossura: (width: number) => void
  onForma: (forma: ConstrutorForma) => void
  onPreenchimento: (preenchimento: Preenchimento) => void
  onBalde: (modo: BaldeModo) => void
  onGuardarCor: () => void
  /** Na aula, só as formas cuja ferramenta de arrastar foi liberada. */
  liberada: (toolId: string) => boolean
}): JSX.Element | null {
  if (tool === 'lapis' || tool === 'linha' || tool === 'apagar')
    return (
      <fieldset aria-label={COPY.construtor.grossura} className="pin-faisca-carta">
        <span className="pin-faisca-rotulo" aria-hidden="true">
          {COPY.construtor.grossura}
        </span>
        {CONSTRUTOR_THICKNESS.map((item) => (
          <span key={item.label} className="pin-faisca-ctx">
            <button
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
            <span aria-hidden="true">{item.label}</span>
          </span>
        ))}
      </fieldset>
    )
  if (tool === 'formas')
    return (
      <fieldset
        aria-label={COPY.construtor.formas}
        className="pin-faisca-carta pin-faisca-carta--mexer"
      >
        {CONSTRUTOR_FORMAS.filter((item) => liberada(item.tool)).map((item) => (
          <span key={item.id} className="pin-faisca-ctx">
            <button
              type="button"
              className="pin-faisca-ib"
              aria-label={COPY.construtor.forma[item.id]}
              aria-pressed={forma === item.id}
              onClick={() => onForma(item.id)}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={item.d}
                  fill={preenchimento === 'contorno' ? '#FFFFFF' : cor}
                  stroke={preenchimento === 'contorno' ? cor : '#0F1A33'}
                  strokeWidth={preenchimento === 'cheia' ? 0 : 1.8}
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <span aria-hidden="true">{COPY.construtor.forma[item.id]}</span>
          </span>
        ))}
        <span className="pin-faisca-divisoria" aria-hidden="true" />
        <div className="pin-faisca-ctx">
          <fieldset aria-label={COPY.construtor.comoFica} className="pin-construtor-segmentos">
            {(['cheia', 'contorno', 'osDois'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="pin-construtor-segmento"
                aria-pressed={preenchimento === id}
                onClick={() => onPreenchimento(id)}
              >
                {COPY.construtor.preenchimento[id]}
              </button>
            ))}
          </fieldset>
          <span aria-hidden="true">{COPY.construtor.comoFica}</span>
        </div>
      </fieldset>
    )
  if (tool === 'balde')
    return (
      <fieldset aria-label={COPY.construtor.baldePinta} className="pin-faisca-carta">
        <span className="pin-faisca-rotulo" aria-hidden="true">
          {COPY.construtor.baldePinta}
        </span>
        {(['fundo', 'contorno'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="pin-construtor-segmento"
            aria-pressed={balde === id}
            onClick={() => onBalde(id)}
          >
            {COPY.construtor.baldeModo[id]}
          </button>
        ))}
      </fieldset>
    )
  if (tool === 'pegar')
    return (
      <div className="pin-faisca-carta pin-construtor-pegar">
        <span
          className="pin-construtor-pegar__cor"
          style={{ background: cor }}
          aria-hidden="true"
        />
        <b>{COPY.construtor.pegarDica}</b>
        <button
          type="button"
          className="pin-construtor-mini pin-construtor-mini--alto"
          onClick={onGuardarCor}
        >
          {COPY.construtor.guardarCor}
        </button>
      </div>
    )
  return null
}

/** As até quatro "cores do projeto" (guardadas neste aparelho, pelo jogo ou pelo desenho). */
function CoresDoProjeto({
  cores,
  cor,
  onCor,
}: {
  cores: readonly string[]
  cor: string
  onCor: (hex: string) => void
}): JSX.Element | null {
  if (cores.length === 0) return null
  return (
    <fieldset aria-label={COPY.construtor.coresDoProjeto} className="pin-construtor-cores-projeto">
      <legend className="pin-construtor-cores-projeto__nome">
        {COPY.construtor.coresDoProjeto}
      </legend>
      {cores.map((hex, index) => (
        <button
          key={hex}
          type="button"
          className="pin-construtor-cor-projeto"
          aria-label={COPY.construtor.corDoProjeto(index + 1)}
          aria-pressed={cor.toLowerCase() === hex.toLowerCase()}
          style={{ background: hex }}
          onClick={() => onCor(hex)}
        />
      ))}
    </fieldset>
  )
}

/**
 * Um desenho de VISTA dentro do palco (o cenário atrás ou o personagem na frente): um `<svg>`
 * aninhado, nas unidades do desenho aberto. Nunca entra no documento.
 */
function Vista({
  x,
  y,
  width,
  height,
  docWidth,
  docHeight,
  shapes,
  cobrir,
}: {
  x: number
  y: number
  width: number
  height: number
  docWidth: number
  docHeight: number
  shapes: VectorFrame
  /** `true` cobre a folha toda (corta as sobras); `false` cabe inteiro. */
  cobrir: boolean
}): JSX.Element {
  const visiveis = shapes.filter((shape) => shape.hidden !== true)
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={`0 0 ${docWidth} ${docHeight}`}
      preserveAspectRatio={cobrir ? 'xMidYMid slice' : 'xMidYMid meet'}
      aria-hidden="true"
    >
      <SceneDefs shapes={visiveis} idPrefix="vista-" />
      {resolveMaskScene(visiveis).painted.map((shape) => (
        <ShapeElement
          key={`vista-${shape.id}`}
          shape={shape}
          idPrefix="vista-"
          clipPath={shape.maskId ? `url(#${clipPathId(shape.maskId, 'vista-')})` : undefined}
        />
      ))}
    </svg>
  )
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

/** A frase do instrumento na faixa (o balão do Zappy). */
function falaDoInstrumento(band: FaixaDoEditor, tool: TrilhoTool, camada: string | null): string {
  if (band === 'construtor') {
    const F = COPY.construtor.fala
    if (tool === 'lapis') return F.lapis(camada)
    if (tool === 'apagar') return F.apagar(camada)
    const falas: Record<string, string> = {
      escolher: F.escolher,
      linha: F.linha,
      formas: F.formas,
      balde: F.balde,
      pegar: F.pegar,
    }
    return falas[tool] ?? F.escolher
  }
  if (band === 'explorador') {
    const falas: Record<string, string> = COPY.explorador.fala
    return falas[tool] ?? COPY.explorador.fala.lapis
  }
  const falas: Record<string, string> = COPY.faisca.fala
  return falas[tool] ?? COPY.faisca.fala.lapis
}

/** O desenho com camadas e versões (o personagem e o cenário vetoriais). */
function ehVersionavel(asset: { kind: string }): asset is VectorVersionedAsset {
  return asset.kind === 'vector-sprite' || asset.kind === 'vector-background'
}

/** O primeiro quadro de um desenho vetorial de vista (o cenário inteiro ou o 1º do personagem). */
function quadroDeVista(
  asset: PintaWorkshopAsset,
): { width: number; height: number; shapes: VectorFrame } | null {
  if (asset.kind === 'vector-background')
    return { width: asset.width, height: asset.height, shapes: asset.shapes }
  if (asset.kind === 'vector-sprite')
    return {
      width: asset.frameWidth,
      height: asset.frameHeight,
      shapes: (asset.animations[0]?.frames[0] ?? []) as VectorFrame,
    }
  return null
}

export function FaiscaVectorEditor({
  onBack,
  closing,
  band = 'faisca',
}: {
  /** Salva e volta para a galeria (o mesmo do Voltar do editor comum). `null` numa aula. */
  onBack: (() => void) | null
  closing: boolean
  /**
   * A faixa: a Faísca (o padrão), o Explorador, o Construtor ou o Inventor. Comparada exata pelo
   * `EditorScreen`.
   */
  band?: FaixaDoEditor
}): JSX.Element | null {
  if (band === 'inventor') return <InventorEditor onBack={onBack} closing={closing} />
  if (band === 'arquiteto') return <ArquitetoEditor onBack={onBack} closing={closing} />
  if (band === 'visionario') return <VisionarioEditor onBack={onBack} closing={closing} />
  return <EditorDasFaixas onBack={onBack} closing={closing} band={band} />
}

/** Grade de visualização. O palco centraliza e recorta cenários com outra proporção. */
function GradeDaCenaViva({ width, height }: { width: number; height: number }): JSX.Element {
  const palco = CENA_VIVA_PALCO_2D
  const scale = Math.min(width / palco.width, height / palco.height)
  const areaWidth = palco.width * scale
  const areaHeight = palco.height * scale
  const left = (width - areaWidth) / 2
  const top = (height - areaHeight) / 2
  const verticais = Array.from({ length: palco.columns - 1 }, (_, index) => {
    const x = left + (areaWidth * (index + 1)) / palco.columns
    return `M ${x} ${top} v ${areaHeight}`
  })
  const horizontais = Array.from({ length: palco.rows - 1 }, (_, index) => {
    const y = top + (areaHeight * (index + 1)) / palco.rows
    return `M ${left} ${y} h ${areaWidth}`
  })
  const recorte =
    left > 0.5 || top > 0.5
      ? `M ${left} ${top} h ${areaWidth} v ${areaHeight} h ${-areaWidth} Z`
      : ''

  return (
    <path
      data-pin-cena-viva-grade=""
      d={[...verticais, ...horizontais, recorte].join(' ').trimEnd()}
      fill="none"
      stroke="#233858"
      strokeOpacity={0.22}
      strokeDasharray="4 6"
      vectorEffect="non-scaling-stroke"
    />
  )
}

/** Faísca, Explorador e Construtor: o mesmo editor, com as partes de cada faixa. */
function EditorDasFaixas({
  onBack,
  closing,
  band,
}: {
  onBack: (() => void) | null
  closing: boolean
  band: Exclude<FaixaDoEditor, 'inventor' | 'arquiteto' | 'visionario'>
}): JSX.Element {
  const explorador = band === 'explorador'
  const construtor = band === 'construtor'
  // A tela da faixa no bloco de aula (`FAIXA_NA_AULA`, 17/12/2026): o trilho só com o que a
  // professora liberou (o resto SOME), sem Baixar sem permissão, sem "Usar no jogo" e o "Pronto!"
  // enviando o bloco. Fora da aula tudo é como antes (`liberada` sempre verdadeiro).
  const aula = useFaixaNaAula()
  const { liberada } = aula
  const formasDaFaisca = useMemo(
    () =>
      band === 'faisca' && liberada('select')
        ? FAISCA_FORMAS.filter((forma) => formaLiberada(forma, liberada))
        : [],
    [band, liberada],
  )
  const ferramentas = useMemo(
    () =>
      toolsDaFaixa(band)
        .filter((info) => instrumentoLiberado(band, info, liberada))
        .map((info) =>
          band === 'faisca' && info.id === 'formas' && formasDaFaisca.length === 0
            ? { ...info, vectorTool: 'line' as const }
            : info,
        ),
    [band, liberada, formasDaFaisca],
  )
  // O instrumento que escolhe e muda (Mexer na Faísca, Escolher no Explorador e no Construtor).
  const mexerTool: TrilhoTool = band === 'faisca' ? 'mexer' : 'escolher'
  const { editor, session } = useEditorStores()
  const { adapter, gallery, applyDrawingToPlan } = usePintaApp()
  const { showToast } = useToast()
  const {
    doc,
    tool: vectorTool,
    setTool,
    style,
    selected,
    selectedIds,
    setSelectedIds,
    adoptStyle,
    updateSelected,
    currentShapes,
    commitShapes,
    duplicateSelected,
    moveOrder,
    removeSelected,
    flipSelected,
    setNewShapesGroupId,
    setPolygonSides,
    svgRef,
  } = useVectorEditor()
  const asset = useEditor((state) => state.asset)
  const savedAsset = useEditor((state) => state.savedAsset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const onion = useSession((state) => state.onion)
  const catalogo = usePintaGallery((state) => state.assets)
  const [tool, setFaiscaTool] = useState<TrilhoTool>(() => {
    const inicial: TrilhoTool = construtor ? 'escolher' : 'lapis'
    // Na aula sem o instrumento de partida, o primeiro que a professora liberou.
    return ferramentas.some((info) => info.id === inicial)
      ? inicial
      : (ferramentas[0]?.id ?? inicial)
  })
  const [cor, setCor] = useState(FAISCA_START_COLOR)
  const [grossura, setGrossura] = useState(construtor ? 6 : FAISCA_START_WIDTH)
  const linhaNasFormas = band === 'faisca' && tool === 'formas' && vectorTool === 'line'
  const { pronto, finishing, festa, fecharFesta } = useProntoDaFaixa()
  const sendingPlan = useRef<AbortController | null>(null)
  const [usingInPlan, setUsingInPlan] = useState(false)
  useEffect(() => () => sendingPlan.current?.abort(), [])

  async function applyToPlan() {
    if (!applyDrawingToPlan || sendingPlan.current || closing || finishing) return
    const request = new AbortController()
    sendingPlan.current = request
    setUsingInPlan(true)
    try {
      const saved = await editor.getState().flush()
      const current = editor.getState()
      if (!saved.ok || current.asset !== current.savedAsset) {
        if (!request.signal.aborted) showToast('Não consegui guardar seu desenho. Tente de novo.')
        return
      }
      request.signal.throwIfAborted()
      await applyDrawingToPlan(request.signal)
    } catch {
      if (!request.signal.aborted)
        showToast('Seu desenho está no Pinta. Tente levar ao plano de novo.')
    } finally {
      sendingPlan.current = null
      if (!request.signal.aborted) setUsingInPlan(false)
    }
  }
  // Explorador e Construtor: a frase do momento (uma ação, uma parte, um quadro) por cima da do
  // instrumento; trocar de instrumento volta para a dele. A Faísca não usa.
  const [recado, setRecado] = useState<string | null>(null)
  // Na Faísca, Levar espera o próximo toque no lugar do arrasto.
  const [levar, setLevar] = useState(false)
  // Explorador: a forma escolhida na carta (entra onde a criança tocar na folha) e Cheia/Contorno.
  // Começa no Contorno (17/12/2026): a forma nasce vazia e quem enche é o Balde.
  const [forma, setForma] = useState<FaiscaForma | null>(null)
  const [cheia, setCheia] = useState(false)
  // Explorador e Construtor: o "Ver mexer" tocando na folha.
  const [tocando, setTocando] = useState(false)

  // ── Construtor (17/12/2026) ───────────────────────────────────────────────
  const camadas = construtor && temCamadas(asset) ? camadasDoDesenho(asset) : []
  const [camadaAtiva, setCamadaAtiva] = useState<string | null>(() =>
    construtor && temCamadas(asset) ? (camadasDoDesenho(asset).at(-1)?.id ?? null) : null,
  )
  const camadaEscolhida = camadas.find((camada) => camada.id === camadaAtiva) ?? null
  const [painel, setPainel] = useState<PainelDoConstrutor | null>(null)
  // "Prever" começa ligado (decisão de 17/12/2026); a criança desliga em Apoios.
  const [prever, setPrever] = useState(true)
  const [formaDoConstrutor, setFormaDoConstrutor] = useState<ConstrutorForma>('retangulo')
  // Começa no Contorno (17/12/2026): a forma nasce vazia e quem enche é o Balde.
  const [preenchimento, setPreenchimento] = useState<Preenchimento>('contorno')
  const [balde, setBalde] = useState<BaldeModo>('fundo')
  // As cores do projeto: as do jogo do Pensa (o `projectRef`) ou, sem jogo, as deste desenho.
  const donoDasCores = asset.projectRef?.id ?? asset.id
  const [coresDoProjeto, setCoresDoProjeto] = useState<string[]>(() =>
    construtor ? lerLocal(CHAVES.coresDoProjeto(donoDasCores), ehListaDeCores, []) : [],
  )
  const [planoGuardado, setPlanoGuardado] = useState<ItemDoPlano[]>(() =>
    construtor ? lerLocal(CHAVES.plano(asset.id), ehPlano, []) : [],
  )
  const [marcas, setMarcas] = useState<MarcasDaCrianca>(() =>
    construtor
      ? lerLocal(CHAVES.conferir(asset.id), ehMarcas, { cenario: false, fora: false })
      : { cenario: false, fora: false },
  )
  // "Ver no cenário": o desenho de vista escolhido e se ele está à mostra.
  const [vistaId, setVistaId] = useState<string | null>(null)
  const [vistaLigada, setVistaLigada] = useState(false)
  const [comparar, setComparar] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [usando, setUsando] = useState(false)
  const escolher = useEscolherDoConstrutor({
    camadas,
    prever,
    ligado: construtor && tool === 'escolher',
    onFala: setRecado,
  })

  // O reenvio ao Estúdio depois de salvar (todas as faixas): a tela da faixa não monta o
  // `EditorTopbar`, que é onde ele morava; sem isto um desenho da Faísca ou do Explorador já
  // levado a um jogo não chegava ao jogo depois de mudar.
  const voltarParaCena =
    asset.kind === 'vector-sprite' &&
    !aula.naAula &&
    adapter.poseDrawingId === asset.id &&
    (band === 'faisca' || explorador)
  const reenviar = useRef<(() => Promise<boolean>) | null>(null)
  const enviando = useRef(false)
  useStudioResync({
    sendNow: voltarParaCena ? reenviar : undefined,
    asset: savedAsset,
    animationId,
    frameIndex,
    gallery,
    // A edição iniciada pelo Pensa volta ao plano pela ação explícita do editor.
    send: aula.naAula || applyDrawingToPlan ? undefined : adapter.resyncToStudio,
    onFailure: (message) => showToast(message ?? COPY.editor.studioSyncFailed),
  })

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
      stroke: { color: FAISCA_START_COLOR, width: construtor ? 6 : FAISCA_START_WIDTH },
      opacity: 1,
    })
  }, [adoptStyle, construtor])

  // Uma ferramenta do escopo que mudou por fora (um atalho de teclado): o trilho acompanha; uma
  // que a faixa não tem volta para a do instrumento escolhido. Na primeira vez o escopo segue o
  // trilho (o Construtor abre no Escolher, e o escopo nasce com o pincel).
  const sincronizado = useRef(false)
  useEffect(() => {
    const info = ferramentas.find((item) => item.id === tool)
    if (!info || info.vectorTool === vectorTool) {
      sincronizado.current = true
      return
    }
    if (!sincronizado.current) {
      sincronizado.current = true
      setTool(info.vectorTool)
      return
    }
    const next = trilhoToolFor(band, vectorTool, tool)
    // Na aula, um atalho para uma ferramenta não liberada volta para a do instrumento.
    if (next && ferramentas.some((item) => item.id === next) && liberada(vectorTool))
      setFaiscaTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool, ferramentas, band, liberada])

  // Construtor: o desenho todo nasce escolhido (o canvas abre no Escolher, com o alvo "o desenho
  // todo"); as formas novas entram na camada escolhida; o Papel de seda nasce ligado no personagem.
  const abriu = useRef(false)
  useEffect(() => {
    if (!construtor || abriu.current || vectorTool !== 'select') return
    abriu.current = true
    if (selectedIds.length === 0) escolher.escolherTudo(false)
    if (asset.kind === 'vector-sprite' && !session.getState().onion)
      session.getState().toggleOnion()
  }, [construtor, vectorTool, selectedIds.length, escolher, asset.kind, session])
  useEffect(() => {
    if (!construtor) return
    setNewShapesGroupId(camadaAtiva)
    return () => setNewShapesGroupId(null)
  }, [construtor, camadaAtiva, setNewShapesGroupId])
  // A camada escolhida sumiu (desfazer, voltar a uma versão): escolhe a de cima.
  const idsDasCamadas = camadas.map((camada) => camada.id).join(',')
  useEffect(() => {
    if (!construtor) return
    const ids = idsDasCamadas ? idsDasCamadas.split(',') : []
    if (camadaAtiva !== null && ids.includes(camadaAtiva)) return
    setCamadaAtiva(ids.at(-1) ?? null)
  }, [construtor, idsDasCamadas, camadaAtiva])
  // Pegar cor: a cor que o conta-gotas pegou vira a cor da tela.
  const corPega =
    typeof style.fill === 'string' && style.fill !== 'none'
      ? style.fill
      : (style.stroke?.color ?? null)
  useEffect(() => {
    if (!construtor || tool !== 'pegar' || !corPega) return
    setCor(corPega)
  }, [construtor, tool, corPega])

  function armarTraco(color: string, width: number): void {
    adoptStyle({ fill: color, stroke: { color, width }, opacity: 1 })
  }

  /** As Formas do Construtor: cheia na cor, só o contorno na cor, ou cheia com o contorno escuro. */
  function armarFormas(color: string, modo: Preenchimento, width: number): void {
    adoptStyle({
      fill: modo === 'contorno' ? 'none' : color,
      stroke:
        modo === 'cheia'
          ? null
          : modo === 'contorno'
            ? { color, width }
            : { color: '#0F1A33', width: Math.max(2, width / 3) },
      opacity: 1,
    })
  }

  function ferramentaDaForma(id: ConstrutorForma) {
    return CONSTRUTOR_FORMAS.find((item) => item.id === id)?.tool ?? 'rect'
  }

  function escolher_(next: TrilhoTool): void {
    const info = ferramentas.find((item) => item.id === next)
    if (!info) return
    setFaiscaTool(next)
    setLevar(false)
    setRecado(null)
    setForma(null)
    escolher.limparPendente()
    if (construtor && next === 'formas') {
      // Na aula, a forma de antes pode não estar liberada: vai para a primeira que está.
      const livre = liberada(ferramentaDaForma(formaDoConstrutor))
        ? formaDoConstrutor
        : (CONSTRUTOR_FORMAS.find((item) => liberada(item.tool))?.id ?? formaDoConstrutor)
      if (livre !== formaDoConstrutor) setFormaDoConstrutor(livre)
      if (livre === 'triangulo') setPolygonSides(3)
      setTool(ferramentaDaForma(livre))
      setSelectedIds([])
      armarFormas(cor, preenchimento, grossura)
      return
    }
    setTool(info.vectorTool)
    if (construtor && next === 'escolher') {
      if (selectedIds.length === 0) escolher.escolherTudo(false)
      return
    }
    if (construtor && next === 'pegar') {
      setSelectedIds([])
      return
    }
    // Lápis, Linha, Balde e Apagar não mexem no que estava escolhido: a cor e a grossura valem
    // para o próximo traço, não para a forma de antes.
    if (next === 'lapis' || next === 'linha' || next === 'balde' || next === 'apagar') {
      setSelectedIds([])
      armarTraco(cor, grossura)
    }
    if (band === 'faisca' && next === 'formas') armarTraco(cor, grossura)
  }

  function escolherLinha(): void {
    setSelectedIds([])
    armarTraco(cor, grossura)
    setTool('line')
  }

  function escolherCor(hex: string): void {
    setCor(hex)
    if (tool === mexerTool && selected.length > 0) {
      updateSelected((shape) => paintShape(shape, hex))
      return
    }
    if (construtor && tool === 'formas') {
      armarFormas(hex, preenchimento, grossura)
      return
    }
    if (
      tool === 'lapis' ||
      tool === 'linha' ||
      tool === 'balde' ||
      tool === 'apagar' ||
      (band === 'faisca' && tool === 'formas')
    )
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

  /**
   * Explorador: a forma da carta, só o contorno na cor (o começo, como a Faísca) ou cheia na cor
   * com o contorno escuro.
   */
  function formaDoExplorador(item: FaiscaForma): VectorShape {
    const contorno = construirForma(item, doc, cor)
    if (!cheia) return contorno
    return {
      ...contorno,
      fill: cor,
      stroke: { color: FAISCA_TINTA, width: contorno.stroke?.width ?? 2 },
    } as VectorShape
  }

  /**
   * Explorador: com uma forma escolhida, o toque na folha a põe ALI (centrada no dedo). O toque é
   * pego na captura, antes do palco, para não virar um "escolher" no vazio.
   */
  function tocarNaFolha(event: PointerEvent<HTMLDivElement>): void {
    const destino = band === 'faisca' && tool === 'mexer' && levar && selected.length > 0
    if (!destino && (!explorador || tool !== 'formas' || !forma)) return
    const svg = svgRef.current
    if (!svg || !(event.target instanceof Node) || !svg.contains(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    const rect = svg.getBoundingClientRect()
    const x =
      rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * doc.width : doc.width / 2
    const y =
      rect.height > 0 ? ((event.clientY - rect.top) / rect.height) * doc.height : doc.height / 2
    if (destino) {
      // Um toque leva o conjunto inteiro, sem exigir um arrasto preciso.
      const box = boundsUnion(selected.map(shapeBounds))
      const center = boundsCenter(box)
      const shift = (delta: number, start: number, size: number, limit: number) =>
        size > limit ? 0 : Math.max(-start, Math.min(Math.round(delta), limit - start - size))
      const dx = shift(x - center.x, box.x, box.width, doc.width)
      const dy = shift(y - center.y, box.y, box.height, doc.height)
      if (dx || dy) updateSelected((shape) => translateShape(shape, dx, dy))
      setLevar(false)
      return
    }
    if (!forma) return
    const nova = formaDoExplorador(forma)
    const centro = boundsCenter(shapeBounds(nova))
    inserir([translateShape(nova, Math.round(x - centro.x), Math.round(y - centro.y))])
  }

  function mexer(acao: FaiscaMexerAcao): void {
    if (band === 'faisca') setLevar(acao === 'levar' && !levar && selected.length > 0)
    if (acao === 'levar') return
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

  // ── Construtor: o painel, as camadas, a vista, o plano, as versões e o conferir ──────────
  function trocarPainel(next: PainelDoConstrutor): void {
    setPainel((atual) => (atual === next ? null : next))
    if (next === 'conferir' && painel !== 'conferir') setRecado(COPY.construtor.conferirFala)
  }

  function escolherCamadaAtiva(id: string | null): void {
    setCamadaAtiva(id)
    if (id && tool === 'escolher') escolher.escolherCamada(id, false)
  }

  function guardarCor(): void {
    const next = guardarCorDoProjeto(coresDoProjeto, cor)
    setCoresDoProjeto(next)
    gravarLocal(CHAVES.coresDoProjeto(donoDasCores), next)
    setRecado(COPY.construtor.corGuardada)
  }

  // A vista: no personagem, os cenários da criança (os do mesmo jogo primeiro); no cenário, os
  // personagens. Só desenhos vetoriais (o palco é SVG).
  const personagem = asset.kind === 'vector-sprite'
  const opcoesDeVista = construtor
    ? catalogo
        .filter(
          (item) =>
            item.id !== asset.id &&
            item.kind === (personagem ? 'vector-background' : 'vector-sprite'),
        )
        .sort((a, b) => {
          const ref = asset.projectRef?.id
          const pa = ref && a.projectRef?.id === ref ? 0 : 1
          const pb = ref && b.projectRef?.id === ref ? 0 : 1
          return pa - pb || b.updatedAt - a.updatedAt
        })
        .flatMap((item) => {
          const quadro = quadroDeVista(item)
          return quadro ? [{ id: item.id, nome: item.name, ...quadro }] : []
        })
    : []
  const vista = vistaLigada ? (opcoesDeVista.find((item) => item.id === vistaId) ?? null) : null

  function trocarVista(): void {
    if (vista) {
      setVistaLigada(false)
      setRecado(COPY.construtor.voltouFolha)
      return
    }
    if (vistaId && opcoesDeVista.some((item) => item.id === vistaId)) {
      setVistaLigada(true)
      setRecado(personagem ? COPY.construtor.cenarioFala : COPY.construtor.personagemFala)
      return
    }
    setPainel('vista')
  }

  // O plano: as partes da missão do Pensa, ou a lista da criança.
  const plano = planoComPartes(planoGuardado, adapter.planParts)
  function gravarPlano(next: ItemDoPlano[]): void {
    setPlanoGuardado(next)
    gravarLocal(CHAVES.plano(asset.id), next)
  }

  const versoes = ehVersionavel(asset) ? (asset.versions ?? []) : []
  const versaoComparada = versoes.find((versao) => versao.id === comparar) ?? null

  function guardarVersao(nome: string): boolean {
    const limpo = nome.trim()
    if (!limpo) {
      setRecado(COPY.construtor.versaoSemNome)
      return false
    }
    const atual = editor.getState().asset
    if (!ehVersionavel(atual)) return false
    const next = saveVectorVersion(atual, { name: limpo, now: Date.now(), id: newId() })
    if (!next) {
      setRecado(COPY.construtor.versaoGrande)
      return false
    }
    if (!editor.getState().commit(next)) return false
    setRecado(COPY.construtor.versaoGuardada(limpo))
    return true
  }

  function voltarAVersao(id: string): void {
    const atual = editor.getState().asset
    if (!ehVersionavel(atual)) return
    const nome = atual.versions?.find((versao) => versao.id === id)?.name ?? ''
    const next = restoreVectorVersion(atual, id, { now: Date.now(), newId: newId() })
    if (!next || !editor.getState().commit(next)) {
      setRecado(COPY.construtor.naoVoltou)
      return
    }
    setSelectedIds([])
    session.getState().selectFrame(0)
    setComparar(null)
    setPainel(null)
    setRecado(COPY.construtor.voltou(nome))
  }

  /** "Fazer imagem para mostrar": o PNG do quadro de agora, e o host registra a imagem. */
  async function fazerImagem(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const ativo = activeShapesOf(atual, { animationId, frameIndex })
      const { vectorPngDataUrl } = await import('../../../vector/rasterize')
      const dataUrl = ativo ? await vectorPngDataUrl(ativo) : null
      const blob = dataUrl ? dataUrlToBlob(dataUrl) : null
      if (!blob) {
        showToast(COPY.toast.downloadError)
        return
      }
      triggerDownload(blob, `${atual.name}.png`)
      try {
        adapter.onImageExported?.({ id: atual.id, name: atual.name }, 'png')
      } catch {
        // O registro na conta é um extra: a imagem já foi baixada.
      }
      setPainel(null)
      setRecado(COPY.construtor.imagemFeita)
    } catch {
      showToast(COPY.toast.downloadError)
    } finally {
      setOcupado(false)
    }
  }

  /** "Baixar arquivo": o `.pinta.json` editável (camadas, quadros e versões), o mesmo do Baixar. */
  async function baixarArquivo(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const { workshopAssetBundleToJson } = await import('../../../export/workshopDocument')
      const result = await workshopAssetBundleToJson(atual, gallery.getState().assets)
      if (!result.ok) {
        showToast(COPY.exportDialog.editableFailed)
        return
      }
      triggerDownload(
        new Blob([result.json], { type: 'application/json' }),
        `${atual.name}.pinta.json`,
      )
      setRecado(COPY.construtor.arquivoBaixado)
    } catch {
      showToast(COPY.exportDialog.editableFailed)
    } finally {
      setOcupado(false)
    }
  }

  // O Conferir: o que a ferramenta mede sozinha e o que a criança marca.
  const desenhoComCamadas = temCamadas(asset) ? asset : null
  const animacaoOk = desenhoComCamadas ? animacaoVoltaAoComeco(desenhoComCamadas) : null
  const camadasOk = camadasComNome(camadas)
  const versaoOk = versaoDeHoje(versoes, Date.now())
  const N = COPY.construtor.nota
  const itensDoConferir: ItemConferido[] = [
    {
      id: 'camadas',
      texto: COPY.construtor.check.camadas,
      auto: true,
      feito: camadasOk,
      nota: camadasOk ? N.auto : camadas.length > 0 ? N.camadas : N.semCamadas,
    },
    {
      id: 'versao',
      texto: COPY.construtor.check.versao,
      auto: true,
      feito: versaoOk,
      nota: versaoOk ? N.auto : N.versao,
    },
    ...(animacaoOk === null
      ? []
      : [
          {
            id: 'animacao',
            texto: COPY.construtor.check.animacao,
            auto: true,
            feito: animacaoOk,
            nota: animacaoOk ? N.auto : N.animacao,
          },
        ]),
    {
      id: 'cenario',
      texto: personagem ? COPY.construtor.check.cenario : COPY.construtor.check.cenarioDoCenario,
      auto: false,
      feito: marcas.cenario,
      nota: personagem ? N.cenario : N.cenarioDoCenario,
    },
    {
      id: 'fora',
      texto: COPY.construtor.check.fora,
      auto: false,
      feito: marcas.fora,
      nota: N.fora,
    },
  ]

  function marcar(id: string): void {
    const item = itensDoConferir.find((check) => check.id === id)
    if (!item) return
    if (item.auto) {
      setRecado(`${item.nota}.`)
      return
    }
    const chave = id === 'cenario' ? 'cenario' : 'fora'
    const next = { ...marcas, [chave]: !marcas[chave] }
    setMarcas(next)
    gravarLocal(CHAVES.conferir(asset.id), next)
  }

  // Na aula o desenho vai para a equipe pelo bloco, não para um jogo.
  const podeUsar = !aula.naAula && Boolean(adapter.sendToStudio && asset.projectRef)
  async function usarNoJogo(): Promise<void> {
    if (!adapter.sendToStudio || usando) return
    setUsando(true)
    try {
      const flushed = await editor.getState().flush()
      if (!flushed.ok) {
        showToast(flushed.error)
        return
      }
      const atual = editor.getState().asset
      const payload = await buildStudioMapBundle(atual, gallery.getState().assets, {
        animationId,
        frameIndex,
      })
      if (!payload) {
        showToast(COPY.sendToStudio.error)
        return
      }
      const result = await adapter.sendToStudio(payload)
      if (!result.ok) {
        showToast(result.error ?? COPY.sendToStudio.error)
        return
      }
      setPainel(null)
      setRecado(COPY.construtor.foiParaOJogo)
    } catch {
      showToast(COPY.sendToStudio.error)
    } finally {
      setUsando(false)
    }
  }

  // A prévia do Conferir: no tamanho do jogo, na frente do cenário escolhido (ou numa folha
  // branca de 480 x 360); no cenário, com o personagem escolhido na frente.
  const fundoDaPrevia = personagem
    ? vista
    : { id: asset.id, nome: asset.name, width: doc.width, height: doc.height, shapes: doc.shapes }
  const frenteDaPrevia = personagem
    ? { width: doc.width, height: doc.height, shapes: doc.shapes }
    : vista
  const larguraDaPrevia = fundoDaPrevia?.width ?? 480
  const alturaDaPrevia = fundoDaPrevia?.height ?? 360
  const previa = construtor ? (
    <svg
      viewBox={`0 0 ${larguraDaPrevia} ${alturaDaPrevia}`}
      className="pin-construtor-previa__svg"
      role="img"
      aria-label={COPY.construtor.previaAria}
    >
      <rect width={larguraDaPrevia} height={alturaDaPrevia} fill="#FFFFFF" />
      {fundoDaPrevia ? (
        <Vista
          x={0}
          y={0}
          width={larguraDaPrevia}
          height={alturaDaPrevia}
          docWidth={fundoDaPrevia.width}
          docHeight={fundoDaPrevia.height}
          shapes={fundoDaPrevia.shapes}
          cobrir
        />
      ) : null}
      {frenteDaPrevia ? (
        <Vista
          x={(larguraDaPrevia - frenteDaPrevia.width) / 2}
          y={alturaDaPrevia * 0.85 - frenteDaPrevia.height}
          width={frenteDaPrevia.width}
          height={frenteDaPrevia.height}
          docWidth={frenteDaPrevia.width}
          docHeight={frenteDaPrevia.height}
          shapes={frenteDaPrevia.shapes}
          cobrir={false}
        />
      ) : null}
    </svg>
  ) : null

  // O que fica de vista no palco: o cenário atrás do personagem, ou o personagem na frente do
  // cenário (do tamanho de verdade), e o original tracejado do Escolher.
  const atras =
    construtor && vista && personagem ? (
      <Vista
        x={0}
        y={0}
        width={doc.width}
        height={doc.height}
        docWidth={vista.width}
        docHeight={vista.height}
        shapes={vista.shapes}
        cobrir
      />
    ) : null
  const naFrente = construtor ? (
    <>
      {vista && !personagem ? (
        <Vista
          x={(doc.width - vista.width) / 2}
          y={doc.height * 0.85 - vista.height}
          width={vista.width}
          height={vista.height}
          docWidth={vista.width}
          docHeight={vista.height}
          shapes={vista.shapes}
          cobrir={false}
        />
      ) : null}
      {escolher.vistaOriginal}
    </>
  ) : null

  const opcoesDeMuda = [
    ...camadas.map((camada) => COPY.construtor.muda.camada(camada.name)),
    COPY.construtor.muda.lugar,
    COPY.construtor.muda.tamanho,
    COPY.construtor.muda.pose,
  ]
  const apoios: Apoio[] = [
    { id: 'prever', ligado: prever },
    { id: 'cenario', ligado: vista !== null },
    ...(personagem ? [{ id: 'seda' as const, ligado: onion }] : []),
  ]

  const fala =
    levar && selected.length > 0
      ? COPY.faisca.destino
      : ((linhaNasFormas ? COPY.explorador.fala.linha : null) ??
        recado ??
        (voltarParaCena
          ? explorador
            ? 'Toque em Novo quadro e mude um detalhe.'
            : 'Toque em Fazer outra pose e mude um detalhe.'
          : null) ??
        falaDoInstrumento(band, tool, camadaEscolhida?.name ?? null))
  const faixaClasse = explorador
    ? ' pin-faisca--explorador'
    : construtor
      ? ' pin-faisca--explorador pin-faisca--construtor'
      : ''
  return (
    <div
      className={`pin-faisca${faixaClasse} flex min-h-0 flex-1 flex-col`}
      data-pin-faisca=""
      data-pin-faixa={band}
      style={proporcaoDaFolha(
        asset.kind === 'vector-sprite' ? asset.frameWidth : 'width' in asset ? asset.width : 1,
        asset.kind === 'vector-sprite' ? asset.frameHeight : 'height' in asset ? asset.height : 1,
        24,
      )}
    >
      <Barra
        band={band}
        onBack={onBack}
        closing={closing}
        onDone={pronto}
        finishing={finishing}
        onUseInPlan={band === 'faisca' && applyDrawingToPlan ? applyToPlan : undefined}
        usingInPlan={usingInPlan}
        painel={painel}
        onPainel={construtor ? trocarPainel : undefined}
        naAula={aula.naAula}
      />
      <div className="pin-faisca-linha" inert={usingInPlan}>
        <Trilho ferramentas={ferramentas} tool={tool} onPick={escolher_} />
        <div className="pin-faisca-centro">
          <div className="pin-faisca-opcoes">
            {construtor ? (
              tool === 'escolher' ? (
                <CartaDoEscolher escolher={escolher} />
              ) : (
                <CartaDoConstrutor
                  tool={tool}
                  cor={cor}
                  grossura={grossura}
                  forma={formaDoConstrutor}
                  preenchimento={preenchimento}
                  balde={balde}
                  onGrossura={escolherGrossura}
                  onForma={(item) => {
                    setFormaDoConstrutor(item)
                    if (item === 'triangulo') setPolygonSides(3)
                    setTool(ferramentaDaForma(item))
                    setRecado(
                      COPY.construtor.formaFala(
                        COPY.construtor.forma[item],
                        camadaEscolhida?.name ?? null,
                      ),
                    )
                  }}
                  onPreenchimento={(modo) => {
                    setPreenchimento(modo)
                    armarFormas(cor, modo, grossura)
                    setRecado(COPY.construtor.preenchimentoFala[modo])
                  }}
                  onBalde={setBalde}
                  onGuardarCor={guardarCor}
                  liberada={liberada}
                />
              )
            ) : explorador ? (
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
                liberada={liberada}
              />
            ) : (
              <CartaDeOpcoes
                levar={levar && selected.length > 0}
                tool={tool}
                cor={cor}
                grossura={grossura}
                formas={formasDaFaisca}
                linhaAtiva={linhaNasFormas}
                onLinha={liberada('line') ? escolherLinha : undefined}
                onGrossura={escolherGrossura}
                onForma={(item) => inserir([construirForma(item, doc, cor)])}
                onPeca={(peca) => inserir(construirPeca(peca, doc))}
                onMexer={mexer}
              />
            )}
          </div>
          {construtor ? (
            <div className="pin-faisca-folha pin-construtor-folha">
              <VectorStage
                layout="faisca"
                behind={atras}
                overlay={naFrente}
                rotationSnap={45}
                baldePinta={balde}
                onlyGroup={tool === 'apagar' ? camadaAtiva : null}
              />
              {tool === 'escolher' && !tocando ? (
                <EtiquetaDoAlvo
                  escolher={escolher}
                  totalCamadas={camadas.length}
                  camadaAtiva={camadaEscolhida}
                />
              ) : null}
              <button
                type="button"
                className="pin-construtor-vista-botao"
                aria-pressed={vista !== null}
                onClick={trocarVista}
              >
                <Traco
                  d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 16l5-5 4 4 3-3 6 6"
                  size={18}
                />
                {personagem ? COPY.construtor.verNoCenario : COPY.construtor.verComPersonagem}
              </button>
              {vista ? (
                <span className="pin-construtor-so-para-ver">
                  {COPY.construtor.soParaVer(vista.nome)}
                </span>
              ) : null}
              {tool === 'escolher' ? <CartaoPrever escolher={escolher} /> : null}
              {versaoComparada ? (
                <CompararVersao versao={versaoComparada} onFechar={() => setComparar(null)} />
              ) : null}
              {tocando ? <ExploradorTocador /> : null}
            </div>
          ) : (
            <div className="pin-faisca-folha" onPointerDownCapture={tocarNaFolha}>
              <VectorStage
                layout="faisca"
                overlay={
                  band === 'faisca' && !aula.naAula && asset.kind === 'vector-background' ? (
                    <GradeDaCenaViva width={doc.width} height={doc.height} />
                  ) : null
                }
              />
              {tocando ? <ExploradorTocador /> : null}
            </div>
          )}
          {construtor ? (
            <ConstrutorQuadros
              tocando={tocando}
              onTocando={setTocando}
              onFala={setRecado}
              opcoesDeMuda={opcoesDeMuda}
            />
          ) : explorador || (band === 'faisca' && !aula.naAula) ? (
            <ExploradorQuadros
              poses={band === 'faisca'}
              tocando={tocando}
              onTocando={setTocando}
              onFala={setRecado}
            />
          ) : null}
        </div>
        <aside className="pin-faisca-lado">
          <Cores cor={cor} onCor={escolherCor} rotulo={band !== 'faisca'} />
          {construtor ? (
            <>
              <CoresDoProjeto cores={coresDoProjeto} cor={cor} onCor={escolherCor} />
              <ConstrutorCamadas
                ativa={camadaAtiva}
                onAtiva={escolherCamadaAtiva}
                onFala={setRecado}
              />
            </>
          ) : null}
          {explorador ? <ExploradorPartes onFala={setRecado} /> : null}
          <FaiscaZappyFala texto={fala} compacto={band !== 'faisca'} />
        </aside>
        {construtor && painel === 'apoios' ? (
          <PainelApoios
            apoios={apoios}
            onFechar={() => setPainel(null)}
            onTrocar={(id) => {
              if (id === 'prever') {
                setPrever((ligado) => !ligado)
                escolher.limparPendente()
              } else if (id === 'seda') session.getState().toggleOnion()
              else trocarVista()
            }}
          />
        ) : null}
        {construtor && painel === 'plano' ? (
          <PainelPlano
            itens={plano}
            doPensa={(adapter.planParts?.length ?? 0) > 0}
            onFechar={() => setPainel(null)}
            onPassar={(id) => {
              const item = plano.find((parte) => parte.id === id)
              if (!item) return
              const etapa = proximaEtapa(item.etapa)
              gravarPlano(plano.map((parte) => (parte.id === id ? { ...parte, etapa } : parte)))
              const F = COPY.construtor.planoFala
              setRecado(
                etapa === 1
                  ? F.fazendo(item.nome)
                  : etapa === 2
                    ? F.feito(item.nome)
                    : F.fazer(item.nome),
              )
            }}
            onNovo={(nome) => gravarPlano([...plano, { id: newId(), nome, etapa: 0 }])}
          />
        ) : null}
        {construtor && painel === 'versoes' ? (
          <PainelVersoes
            versoes={versoes}
            maximo={CREATION_VERSION_LIMITS.max}
            agora={Date.now()}
            ocupado={ocupado}
            onGuardar={guardarVersao}
            onComparar={(id) => {
              setComparar(id)
              setPainel(null)
              const nome = versoes.find((versao) => versao.id === id)?.name ?? ''
              setRecado(COPY.construtor.comparando(nome))
            }}
            onVoltar={voltarAVersao}
            // Na aula sem exportar, nem imagem nem arquivo (o bloco tem o download dele).
            {...(aula.podeExportar
              ? {
                  onFazerImagem: () => void fazerImagem(),
                  onBaixarArquivo: () => void baixarArquivo(),
                }
              : {})}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {construtor && painel === 'conferir' ? (
          <PainelConferir
            itens={itensDoConferir}
            previa={previa}
            podeUsar={podeUsar}
            usando={usando}
            semJogo={!aula.naAula && !asset.projectRef}
            onMarcar={marcar}
            onUsarNoJogo={() => void usarNoJogo()}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {construtor && painel === 'vista' ? (
          <EscolherVista
            titulo={
              personagem ? COPY.construtor.escolherCenario : COPY.construtor.escolherPersonagem
            }
            vazio={personagem ? COPY.construtor.semCenario : COPY.construtor.semPersonagem}
            opcoes={opcoesDeVista}
            onFechar={() => setPainel(null)}
            onEscolher={(id) => {
              setVistaId(id)
              setVistaLigada(true)
              setPainel(null)
              setRecado(personagem ? COPY.construtor.cenarioFala : COPY.construtor.personagemFala)
            }}
          />
        ) : null}
      </div>
      <Festa
        open={festa}
        onReturn={
          voltarParaCena
            ? async () => {
                if (enviando.current) return
                enviando.current = true
                try {
                  if (await reenviar.current?.()) {
                    window.close()
                    showToast('Volte à aba da Cena Viva.')
                  } else {
                    showToast('O desenho está guardado. Tente voltar à Cena Viva de novo.')
                  }
                } finally {
                  enviando.current = false
                }
              }
            : undefined
        }
        onClose={fecharFesta}
        onGallery={
          onBack && !aula.naAula && !voltarParaCena
            ? () => {
                fecharFesta()
                onBack()
              }
            : null
        }
      />
    </div>
  )
}
