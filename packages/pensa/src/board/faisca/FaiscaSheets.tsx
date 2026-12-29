/**
 * As janelas da história da Faísca: escolher o que pôr no lugar, as figuras prontas e as do Pinta, as
 * ações (cada uma com a figura do bloco igual do Estúdio), a folha de desenhar e a ponte com o
 * Estúdio.
 */
import { svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_DEFAULT_SCENE_ID, CENA_FALLBACK_ACTOR_ID } from '@sistemazero/core/cena-art/defaults'
import {
  FAISCA_DESCRIBED_ACTOR_ART,
  faiscaSketchSprite,
  strokePath,
} from '@sistemazero/core/pensa/faisca'
import {
  Abas,
  Botao,
  BotaoComFigura,
  Escolhas,
  EsperaCurta,
  Janela,
  Ladrilho,
  Linha,
  Lista,
  Recado,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { ArrowLeft, Blocks, Image as ImageIcon, Paintbrush, Palette, Pencil } from 'lucide-react'
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import type { PensaPintaDrawing, PensaPintaDrawings } from '../../core/types'
import { MarcaDoLugar } from '../historia/LugarDaHistoria'
import { ActionArt, FigureArt, ItemArt } from './FaiscaArt'
import {
  FAISCA_ACTIONS,
  FAISCA_CHARACTERS,
  FAISCA_DRAW_MAX_POINTS,
  FAISCA_DRAW_MAX_STROKES,
  FAISCA_DRAWERS,
  FAISCA_PLACES,
  FAISCA_SLOTS,
  type FaiscaBoardView,
  type FaiscaItem,
  type FaiscaPoint,
  type FaiscaSlotInfo,
  faiscaAction,
  faiscaActionCaption,
  faiscaActionsTitle,
  faiscaFigure,
  faiscaItemHasArt,
  faiscaItemName,
  simplifyStroke,
} from './model'

const FIGURAS_DE_MOSTRA = {
  char: ['sapo', 'gato'],
  place: ['lagoa', 'praia'],
  step: ['sapo', 'gato'],
}

function Voltar({ onClick }: { onClick(): void }) {
  return (
    <Botao papel="outro" icone={ArrowLeft} onClick={onClick}>
      Voltar
    </Botao>
  )
}

/** "Quem vai brincar?": o que pôr no lugar. Os passos têm "O que faz"; Quem? e Onde?, "Do Pinta". */
export function ChooseSheet({
  slot,
  hasPinta,
  onClose,
  onPick,
}: {
  slot: FaiscaSlotInfo
  hasPinta: boolean
  onClose(): void
  onPick(what: 'acoes' | 'desenhar' | 'prontas' | 'pinta'): void
}) {
  const step = slot.kind === 'step'
  return (
    <Janela
      titulo={slot.ask}
      simbolo={<MarcaDoLugar lugar={slot} />}
      figura={<ZappyDaCasa jeito="speaking" />}
      ouvir={<Dizer frases={[slot.ask]} rotulo="Ouvir a pergunta" />}
      largura="larga"
      aEsquerda={false}
      onFechar={onClose}
    >
      <Escolhas
        rotulo={slot.ask}
        className="pz-escolher"
        escolhidas={[]}
        onEscolher={onPick}
        opcoes={[
          ...(step
            ? [
                {
                  id: 'acoes' as const,
                  texto: 'O que faz',
                  foto: (
                    <span className="kz-foto pz-mostra">
                      {(['pular', 'feliz', 'som'] as const).map((id) => {
                        const action = faiscaAction(id)
                        return action ? <ActionArt key={id} action={action} /> : null
                      })}
                    </span>
                  ),
                },
              ]
            : []),
          {
            id: 'desenhar' as const,
            texto: 'Desenhar uma ideia',
            foto: (
              <span className="kz-foto pz-mostra">
                <Ladrilho icone={Pencil} cor="laranja" />
              </span>
            ),
          },
          {
            id: 'prontas' as const,
            texto: 'Escolher figura',
            foto: (
              <span className="kz-foto pz-mostra">
                {FIGURAS_DE_MOSTRA[slot.kind].map((id) => {
                  const figure = faiscaFigure(id)
                  return figure ? <FigureArt key={id} figure={figure} /> : null
                })}
              </span>
            ),
          },
          ...(!step && hasPinta
            ? [
                {
                  id: 'pinta' as const,
                  texto: 'Do Pinta',
                  foto: (
                    <span className="kz-foto pz-mostra">
                      <Ladrilho icone={Palette} cor="roxo" />
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />
    </Janela>
  )
}

export function FiguresSheet({
  slot,
  source,
  drawings,
  onSource,
  onBack,
  onClose,
  onFigure,
  onPinta,
}: {
  slot: FaiscaSlotInfo
  source: 'prontas' | 'pinta'
  drawings?: PensaPintaDrawings
  onSource(source: 'prontas' | 'pinta'): void
  onBack(): void
  onClose(): void
  onFigure(id: string): void
  /** Põe o desenho do Pinta no lugar; lança quando não consegue. */
  onPinta(id: string): Promise<void>
}) {
  const pinta = source === 'pinta' && drawings ? drawings : null
  const title = pinta ? 'Meus desenhos do Pinta' : slot.pick
  return (
    <Janela
      titulo={title}
      ouvir={<Dizer frases={[title]} />}
      largura="larga"
      onFechar={onClose}
      acoes={<Voltar onClick={onBack} />}
    >
      {drawings ? (
        <Abas
          rotulo="De onde vem a figura"
          abas={[
            { id: 'prontas', nome: 'Figuras prontas', icone: ImageIcon },
            { id: 'pinta', nome: 'Do Pinta', icone: Paintbrush },
          ]}
          aberta={pinta ? 'pinta' : 'prontas'}
          onAbrir={onSource}
        />
      ) : null}
      {pinta ? (
        <PintaPicker drawings={pinta} onPick={onPinta} />
      ) : (
        <Escolhas
          rotulo={title}
          colunas={5}
          escolhidas={[]}
          onEscolher={onFigure}
          opcoes={(slot.kind === 'place' ? FAISCA_PLACES : FAISCA_CHARACTERS).map((figure) => ({
            id: figure.id,
            texto: figure.name,
            foto: (
              <span className="kz-foto pz-mostra" data-inteira={slot.kind === 'place' || undefined}>
                <FigureArt figure={figure} />
              </span>
            ),
          }))}
        />
      )}
    </Janela>
  )
}

/**
 * Os desenhos do Pinta. O nome é da criança: aparece escrito e nunca vai à voz do Zappy.
 */
function PintaPicker({
  drawings,
  onPick,
}: {
  drawings: PensaPintaDrawings
  onPick(id: string): Promise<void>
}) {
  const [items, setItems] = useState<readonly PensaPintaDrawing[] | 'falhou' | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  // O desenho que não entrou: "Tentar de novo" põe o mesmo.
  const [failed, setFailed] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    void attempt
    const controller = new AbortController()
    setItems(null)
    drawings.list(controller.signal).then(
      (list) => {
        if (!controller.signal.aborted) setItems(list)
      },
      () => {
        if (!controller.signal.aborted) setItems('falhou')
      },
    )
    return () => controller.abort()
  }, [drawings, attempt])
  async function pick(id: string) {
    if (busy) return
    setBusy(id)
    setFailed(null)
    try {
      await onPick(id)
    } catch {
      setFailed(id)
    } finally {
      setBusy(null)
    }
  }
  if (items === null)
    return (
      <EsperaCurta zappy={<ZappyDaCasa jeito="thinking" />} cor="roxo">
        Abrindo seus desenhos
      </EsperaCurta>
    )
  if (items === 'falhou')
    return (
      <NaoVeio titulo="Seus desenhos não vieram agora" onRetry={() => setAttempt(attempt + 1)} />
    )
  if (!items.length)
    return (
      <Recado
        titulo="Você ainda não tem desenhos no Pinta."
        figura={<Ladrilho icone={Palette} cor="roxo" />}
        figuraEhZappy={false}
      >
        Os desenhos que você guarda no Pinta aparecem aqui.
      </Recado>
    )
  return (
    <>
      {failed ? <NaoVeio titulo="O desenho não veio" onRetry={() => void pick(failed)} /> : null}
      <Escolhas
        rotulo="Meus desenhos"
        colunas={5}
        desligada={busy !== null}
        escolhidas={busy ? [busy] : []}
        onEscolher={(id) => void pick(id)}
        opcoes={items.map(({ id, name, thumb }) => ({
          id,
          texto: name || 'Desenho sem nome',
          foto: (
            <span className="kz-foto pz-mostra">
              <img src={thumb} alt="" draggable={false} />
            </span>
          ),
        }))}
      />
    </>
  )
}

function NaoVeio({ titulo, onRetry }: { titulo: string; onRetry(): void }) {
  const frase = 'Sua história continua aqui.'
  return (
    <Recado
      falha
      titulo={titulo}
      figura={<ZappyDaCasa jeito="thinking" />}
      ouvir={<Dizer frases={[titulo, frase]} />}
      acoes={
        <Botao papel="denovo" onClick={onRetry}>
          Tentar de novo
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

export function ActionsSheet({
  slot,
  who,
  onBack,
  onClose,
  onAction,
}: {
  slot: FaiscaSlotInfo
  who: FaiscaItem | null
  onBack(): void
  onClose(): void
  onAction(id: string): void
}) {
  const title = faiscaActionsTitle(slot.id, who)
  return (
    <Janela
      titulo={title}
      frase={`Ao tocar, o Zappy fala a frase: “${faiscaActionCaption('pular', who)}”. Cada figura é a do bloco igual no Estúdio.`}
      simbolo={
        who && faiscaItemHasArt(who) ? (
          <span className="pz-quem">
            <ItemArt item={who} who={null} />
          </span>
        ) : undefined
      }
      ouvir={<Dizer frases={[title]} rotulo="Ouvir a pergunta" />}
      largura="larga"
      onFechar={onClose}
      acoes={<Voltar onClick={onBack} />}
    >
      <Escolhas
        rotulo={title}
        className="pz-acoes"
        escolhidas={[]}
        onEscolher={onAction}
        opcoes={FAISCA_ACTIONS.map((action) => ({
          id: action.id,
          texto: action.label,
          figura: <ActionArt action={action} />,
        }))}
      />
    </Janela>
  )
}

const DRAW_W = 640
const DRAW_H = 400

/** A folha grande. A cor do traço não é guardada: o documento não tem cor. */
export function DrawSheet({
  slot,
  initial,
  onDone,
  onClose,
}: {
  slot: FaiscaSlotInfo
  initial: FaiscaPoint[][] | null
  onDone(strokes: FaiscaPoint[][]): void
  onClose(): void
}) {
  const [strokes, setStrokes] = useState<FaiscaPoint[][]>(() => initial ?? [])
  const [live, setLive] = useState<FaiscaPoint[] | null>(null)
  const pad = useRef<SVGSVGElement | null>(null)
  const full = strokes.length >= FAISCA_DRAW_MAX_STROKES
  const title = `Desenhe: ${slot.ask.charAt(0).toLowerCase()}${slot.ask.slice(1)}`
  function point(event: PointerEvent): FaiscaPoint {
    const rect = pad.current?.getBoundingClientRect()
    // A folha mantém o formato (`meet`): a conta usa a escala menor e centraliza.
    const scale =
      rect?.width && rect.height ? Math.min(rect.width / DRAW_W, rect.height / DRAW_H) : 1
    const offX = rect?.width ? (rect.width - DRAW_W * scale) / 2 : 0
    const offY = rect?.height ? (rect.height - DRAW_H * scale) / 2 : 0
    return {
      x: Math.max(0, Math.min(DRAW_W, (event.clientX - (rect?.left ?? 0) - offX) / scale)),
      y: Math.max(0, Math.min(DRAW_H, (event.clientY - (rect?.top ?? 0) - offY) / scale)),
    }
  }
  function end() {
    if (live?.length)
      setStrokes((all) => [...all, simplifyStroke(live)].slice(0, FAISCA_DRAW_MAX_STROKES))
    setLive(null)
  }
  return (
    <Janela
      titulo={title}
      simbolo={<MarcaDoLugar lugar={slot} />}
      ouvir={<Dizer frases={[title]} />}
      largura="larga"
      onFechar={onClose}
      acoes={
        <>
          <Botao papel="terminar" grande disabled={!strokes.length} onClick={() => onDone(strokes)}>
            Pronto!
          </Botao>
          <BotaoComFigura
            acao="desfazer"
            disabled={!strokes.length}
            onClick={() => setStrokes(strokes.slice(0, -1))}
          />
          <BotaoComFigura
            acao="recomecar"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
          >
            Limpar
          </BotaoComFigura>
        </>
      }
    >
      <svg
        ref={pad}
        className="pz-folha pz-folha--grande"
        viewBox={`0 0 ${DRAW_W} ${DRAW_H}`}
        role="img"
        aria-label="Folha para desenhar"
        onPointerDown={(event) => {
          if (full) return
          event.currentTarget.setPointerCapture?.(event.pointerId)
          setLive([point(event)])
        }}
        onPointerMove={(event) => {
          if (!live || live.length >= FAISCA_DRAW_MAX_POINTS * 4) return
          setLive([...live, point(event)])
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {[...strokes, ...(live ? [live] : [])].map((stroke, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem no fim
            key={i}
            className="pz-traco"
            d={strokePath(stroke)}
            strokeWidth={10}
          />
        ))}
      </svg>
      {full ? (
        <p role="status" className="kz-apoio">
          A folha está cheia de traços.
        </p>
      ) : null}
    </Janela>
  )
}

export const BRIDGE_TITLE = 'Vamos dar vida à sua ideia no Estúdio?'

/** Quem e onde a história começa no Estúdio, e o que dizer deles. */
function stageOf(view: FaiscaBoardView) {
  const who = view.items.quem
  const where = view.items.onde
  const place = faiscaFigure(where?.figure ?? null) ?? faiscaFigure(CENA_DEFAULT_SCENE_ID)
  const whoFigure = faiscaFigure(who ? who.figure : CENA_FALLBACK_ACTOR_ID)
  const drawn = Boolean(who?.image || who?.strokes)
  const actorName = drawn
    ? 'seu desenho'
    : whoFigure
      ? `${whoFigure.article} ${whoFigure.name}`
      : 'seu personagem'
  const placeName = where?.image ? 'no seu cenário' : place ? `n${place.article} ${place.name}` : ''
  return {
    preview: `${actorName} ${placeName}`.trim(),
    drawn: drawn || Boolean(where?.image),
    sketchedPlace: Boolean(where?.strokes),
    placeArt: where?.image ?? (place ? svgDataUrl(place.svg) : null),
    actorArt:
      who?.image ??
      (who?.strokes
        ? faiscaSketchSprite(who.strokes)
        : whoFigure
          ? svgDataUrl(whoFigure.svg)
          : FAISCA_DESCRIBED_ACTOR_ART),
  }
}

/** A festa mostra o que a criança pôs em cada um dos três momentos. */
export function ResumoDaHistoria({ view }: { view: FaiscaBoardView }) {
  const { quem, primeiro, depois, final } = view.items
  const passos = [primeiro, depois, final]
  if (!passos.every((item) => item && faiscaItemHasArt(item))) return <StageArt view={view} />
  const { placeArt, preview } = stageOf(view)
  return (
    <span className="pz-resumo" role="img" aria-label={`O palco começa com ${preview}`}>
      {passos.map((item) =>
        item ? (
          <span key={item.nodeId}>
            {placeArt ? <img src={placeArt} alt="" /> : null}
            <ItemArt item={item} who={quem} />
          </span>
        ) : null,
      )}
    </span>
  )
}

/** Quem brinca, no lugar da história. */
export function StageArt({ view }: { view: FaiscaBoardView }) {
  const { preview, placeArt, actorArt } = stageOf(view)
  return (
    <span className="pz-palco" role="img" aria-label={`O palco começa com ${preview}`}>
      {placeArt ? <img src={placeArt} alt="" /> : null}
      <img className="pz-palco__quem" src={actorArt} alt="" />
    </span>
  )
}

/** O palco e os blocos que esperam a história no Estúdio. */
export function BridgeSheet({
  view,
  hasPinta,
  onClose,
  onOpen,
}: {
  view: FaiscaBoardView
  hasPinta: boolean
  onClose(): void
  onOpen(): void
}) {
  const { preview, drawn, sketchedPlace } = stageOf(view)
  const hint = [
    drawn ? 'Seu desenho vai junto para o palco novo.' : '',
    sketchedPlace
      ? hasPinta
        ? 'O rascunho do cenário fica no Pensa. Para usar um cenário seu no jogo, escolha um em Do Pinta.'
        : 'O rascunho do cenário fica no Pensa.'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <Janela
      titulo={BRIDGE_TITLE}
      ouvir={
        <Dizer
          frases={[BRIDGE_TITLE, `O palco começa com ${preview}.`, 'Você coloca os blocos.', hint]}
        />
      }
      largura="larga"
      onFechar={onClose}
      acoes={(fechar) => (
        <>
          <Botao papel="projeto" grande icone={Blocks} onClick={onOpen}>
            Abrir no Estúdio
          </Botao>
          <Botao papel="outro" grande onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      <div className="pz-ponte">
        <section>
          <h3 className="kz-nome">O palco já vem pronto</h3>
          <StageArt view={view} />
          {hint ? <p className="kz-apoio">{hint}</p> : null}
        </section>
        <section>
          <h3 className="kz-nome">Você põe os blocos</h3>
          <Lista>
            {FAISCA_SLOTS.filter((slot) => slot.kind === 'step').map((slot) => (
              <Passo key={slot.id} slot={slot} item={view.items[slot.id]} who={view.items.quem} />
            ))}
          </Lista>
        </section>
      </div>
    </Janela>
  )
}

function Passo({
  slot,
  item,
  who,
}: {
  slot: FaiscaSlotInfo
  item: FaiscaItem | null
  who: FaiscaItem | null
}): ReactNode {
  const action = faiscaAction(item?.action ?? null)
  return (
    <Linha
      figura={<MarcaDoLugar lugar={slot} />}
      nome={item ? item.caption || faiscaItemName(item, who) : 'Ainda vazio'}
      lado={
        action ? (
          <span
            className="pz-bloco"
            role="img"
            aria-label={`Bloco ${action.label}, na gaveta ${FAISCA_DRAWERS[action.drawer].name}`}
          >
            <ActionArt action={action} />
          </span>
        ) : (
          <span role="img" aria-label="Você escolhe o bloco no Estúdio">
            <Ladrilho icone={Blocks} cor="cinza" />
          </span>
        )
      }
    />
  )
}
