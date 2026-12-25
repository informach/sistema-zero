/**
 * O ESCOLHER do Pinta do Construtor (17/12/2026, prancha 2 do canvas): a etiqueta "Escolhido: o
 * desenho todo" ou "só a camada X" (com a troca num toque), os três jeitos de mudar (Mover,
 * Tamanho, Girar; um por vez), Copiar, Original e Tirar, e o cartão do Prever na folha.
 *
 * O "desenho todo" é a seleção de TODAS as formas livres (visíveis e destrancadas); a camada é o
 * grupo que o toque na folha já escolhe (`expandToSelectionUnits`). As mudanças são as do editor de
 * sempre (`nudgeSelected`, `scaleShape`, `rotateShapesAround` de 45°, `flipSelected`): cada toque
 * é um commit e um Desfazer.
 *
 * O "Original" é o contorno tracejado do escolhido como estava antes da primeira mudança: só de
 * vista (`VectorStage overlay`), nunca no documento.
 */
import { Ajuste, Ajustes } from '@sistemazero/ui/kids'
import { Copy, Eye, Trash2 } from 'lucide-react'
import { type JSX, type ReactNode, useState } from 'react'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import { PINTA_LIMITS } from '../../../core/project'
import {
  boundsCenter,
  boundsUnion,
  rotateShapesAround,
  scaleShape,
  selectionRotationPivot,
  shapeBounds,
} from '../../../vector/geometry'
import type { VectorShape } from '../../../vector/model'
import { ShapeElement } from '../../../vector/VectorFrameSvg'
import { useSession } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import {
  cloneShapesWithNewIds,
  expandToSelectionUnits,
  occupiedBoundsOf,
  offsetInsideDoc,
} from '../vector/vectorTools'
import { CAMADAS_MAX, type CamadaVista } from './camadas'
import { passoDeMover } from './construtor'
import {
  type AcaoPrevista,
  espelharOrientacao,
  falaDepois,
  girarOrientacao,
  grausDoGiro,
  ORIENTACAO_INICIAL,
  type Orientacao,
  PASSO_DE_TAMANHO,
  type Previsao,
  preverAcao,
} from './prever'

export type Jeito = 'mover' | 'tamanho' | 'girar'
export type AcaoDoEscolher =
  | 'esquerda'
  | 'cima'
  | 'baixo'
  | 'direita'
  | 'menor'
  | 'maior'
  | 'girarEsq'
  | 'girarDir'
  | 'espelhar'
  | 'dePonta'

export const ACOES_DO_JEITO: Record<Jeito, readonly AcaoDoEscolher[]> = {
  mover: ['esquerda', 'cima', 'baixo', 'direita'],
  tamanho: ['menor', 'maior'],
  girar: ['girarEsq', 'girarDir', 'espelhar', 'dePonta'],
}

const PREVISTAS: ReadonlySet<AcaoDoEscolher> = new Set([
  'girarEsq',
  'girarDir',
  'espelhar',
  'maior',
])

export type AlvoDoEscolher =
  | { tipo: 'tudo' }
  | { tipo: 'camada'; id: string; nome: string }
  | { tipo: 'formas'; total: number }

/** As formas do "desenho todo": visíveis e destrancadas, com as unidades inteiras. */
export function idsDoDesenhoTodo(shapes: readonly VectorShape[]): string[] {
  const livres = shapes
    .filter((shape) => shape.hidden !== true && shape.locked !== true)
    .map((shape) => shape.id)
  return expandToSelectionUnits(shapes, livres)
}

/** O que a seleção de agora é: o desenho todo, uma camada inteira ou algumas formas. */
export function alvoDaSelecao(
  shapes: readonly VectorShape[],
  selectedIds: readonly string[],
  camadas: readonly CamadaVista[],
): AlvoDoEscolher | null {
  if (selectedIds.length === 0) return null
  const escolhidas = new Set(selectedIds)
  const todos = idsDoDesenhoTodo(shapes)
  if (
    todos.length > 0 &&
    todos.every((id) => escolhidas.has(id)) &&
    escolhidas.size === todos.length
  )
    return { tipo: 'tudo' }
  const grupos = new Set(
    shapes.filter((shape) => escolhidas.has(shape.id)).map((shape) => shape.groupId ?? ''),
  )
  if (grupos.size === 1) {
    const [grupo] = [...grupos]
    const camada = camadas.find((item) => item.id === grupo)
    if (camada) return { tipo: 'camada', id: camada.id, nome: camada.name }
  }
  return { tipo: 'formas', total: selectedIds.length }
}

/** O ícone de linha de cada ação (os do canvas). */
const ICONE_DA_ACAO: Record<AcaoDoEscolher, string> = {
  esquerda: 'M19 12H5M11 6l-6 6 6 6',
  cima: 'M12 19V5M6 11l6-6 6 6',
  baixo: 'M12 5v14M6 13l6 6 6-6',
  direita: 'M5 12h14M13 6l6 6-6 6',
  menor: 'M5 12h14',
  maior: 'M12 5v14M5 12h14',
  girarEsq: 'M4 12a8 8 0 1 0 2.3-5.6 M4 4v5h5',
  girarDir: 'M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5',
  espelhar: 'M12 3v18 M8 7 3 12l5 5z M16 7l5 5-5 5z',
  dePonta: 'M3 12h18 M7 8l5-5 5 5z M7 16l5 5 5-5z',
}

const ICONE_DO_JEITO: Record<Jeito, string> = {
  mover: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  tamanho: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  girar: 'M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5',
}

export function Traco({ d, size = 22 }: { d: string; size?: number }): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}

interface Base {
  chave: string
  shapes: VectorShape[]
  orientacao: Orientacao
}

export interface EscolherDoConstrutor {
  alvo: AlvoDoEscolher | null
  jeito: Jeito
  setJeito: (jeito: Jeito) => void
  original: boolean
  setOriginal: (ligado: boolean) => void
  pendente: Previsao | null
  limparPendente: () => void
  pedir: (acao: AcaoDoEscolher) => void
  responder: (resposta: string | null) => void
  copiar: () => void
  tirar: () => void
  /** Escolhe o desenho todo (`falar` põe a frase "Agora o desenho todo muda junto"). */
  escolherTudo: (falar?: boolean) => void
  escolherCamada: (id: string, falar?: boolean) => void
  /** O original tracejado (para o `overlay` do palco), ou `null`. */
  vistaOriginal: ReactNode
}

/**
 * O estado do Escolher. `camadas` são as do desenho (todas os quadros); `prever` é o apoio.
 * `onFala` põe a frase do Zappy.
 */
export function useEscolherDoConstrutor({
  camadas,
  prever,
  ligado,
  onFala,
}: {
  camadas: readonly CamadaVista[]
  prever: boolean
  /** O instrumento Escolher está na mão (o tracejado só aparece com ele). */
  ligado: boolean
  onFala: (texto: string) => void
}): EscolherDoConstrutor {
  const {
    doc,
    selected,
    selectedIds,
    setSelectedIds,
    currentShapes,
    commitShapes,
    nudgeSelected,
    flipSelected,
    removeSelected,
  } = useVectorEditor()
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const [jeito, setJeito] = useState<Jeito>('girar')
  const [original, setOriginal] = useState(true)
  const [pendente, setPendente] = useState<Previsao | null>(null)
  const [base, setBase] = useState<Base | null>(null)

  const alvo = alvoDaSelecao(doc.shapes, selectedIds, camadas)
  const chave = `${animationId ?? ''}:${frameIndex}:${[...selectedIds].sort().join(',')}`
  const baseAtual = base?.chave === chave ? base : null

  function bloqueio(): string | null {
    if (!alvo) return COPY.construtor.escolhaPrimeiro
    if (alvo.tipo === 'camada') {
      const camada = camadas.find((item) => item.id === alvo.id)
      if (camada?.locked) return COPY.construtor.travadaCamada(camada.name)
      return null
    }
    if (alvo.tipo === 'tudo') {
      const travada = camadas.find(
        (camada) => camada.locked && doc.shapes.some((shape) => shape.groupId === camada.id),
      )
      if (travada) return COPY.construtor.travadaTudo(travada.name)
    }
    return null
  }

  function livres(): VectorShape[] {
    return selected.filter((shape) => shape.locked !== true)
  }

  function nomeDoAlvo(): string {
    return alvo?.tipo === 'camada'
      ? COPY.construtor.alvoCamada(alvo.nome)
      : COPY.construtor.alvoTudo
  }

  function contextoDoPrever(orientacao: Orientacao) {
    const caixa = boundsUnion(livres().map(shapeBounds))
    return {
      alvo:
        alvo?.tipo === 'camada'
          ? ({ tipo: 'camada', nome: alvo.nome } as const)
          : ({ tipo: 'tudo' } as const),
      orientacao,
      caixa,
      folha: { width: doc.width, height: doc.height },
    }
  }

  /** Aplica a mudança (um commit) e diz a frase: a comparação do Prever ou a do jeito. */
  function aplicar(acao: AcaoDoEscolher, previsao: Previsao | null, resposta: string | null): void {
    const formas = livres()
    if (formas.length === 0) {
      onFala(COPY.construtor.escolhaPrimeiro)
      return
    }
    // O retrato de antes da PRIMEIRA mudança deste escolhido (o "Original" tracejado).
    const antes: Base = baseAtual ?? {
      chave,
      shapes: formas.map((shape) => structuredClone(shape)),
      orientacao: ORIENTACAO_INICIAL,
    }
    let orientacao = antes.orientacao
    let fala: string
    const ids = new Set(formas.map((shape) => shape.id))
    if (acao === 'esquerda' || acao === 'cima' || acao === 'baixo' || acao === 'direita') {
      const passo = passoDeMover(doc)
      const dx = acao === 'esquerda' ? -passo : acao === 'direita' ? passo : 0
      const dy = acao === 'cima' ? -passo : acao === 'baixo' ? passo : 0
      nudgeSelected(dx, dy)
      fala = COPY.construtor.andou
    } else if (acao === 'menor' || acao === 'maior') {
      const centro = boundsCenter(boundsUnion(formas.map(shapeBounds)))
      const k = acao === 'maior' ? PASSO_DE_TAMANHO : 1 / PASSO_DE_TAMANHO
      commitShapes(
        currentShapes().map((shape) =>
          ids.has(shape.id) ? scaleShape(shape, centro, k, k) : shape,
        ),
      )
      fala =
        acao === 'maior'
          ? COPY.construtor.ficouMaior(nomeDoAlvo())
          : COPY.construtor.ficouMenor(nomeDoAlvo())
    } else if (acao === 'girarEsq' || acao === 'girarDir') {
      const graus = grausDoGiro(acao)
      commitShapes(
        rotateShapesAround(currentShapes(), [...ids], selectionRotationPivot(formas), graus),
      )
      orientacao = girarOrientacao(orientacao, graus)
      fala = COPY.construtor.girou
    } else if (acao === 'espelhar') {
      flipSelected('h')
      orientacao = espelharOrientacao(orientacao, 'h')
      fala = COPY.construtor.espelhou
    } else {
      flipSelected('v')
      orientacao = espelharOrientacao(orientacao, 'v')
      fala = COPY.construtor.dePontaFala
    }
    setBase({ ...antes, orientacao })
    setPendente(null)
    onFala(previsao ? falaDepois(previsao, resposta) : fala)
  }

  function pedir(acao: AcaoDoEscolher): void {
    const motivo = bloqueio()
    if (motivo) {
      setPendente(null)
      onFala(motivo)
      return
    }
    if (prever && PREVISTAS.has(acao)) {
      const previsao = preverAcao(
        acao as AcaoPrevista,
        contextoDoPrever(baseAtual?.orientacao ?? ORIENTACAO_INICIAL),
      )
      if (previsao) {
        setPendente(previsao)
        onFala(COPY.construtor.prever.antes)
        return
      }
    }
    aplicar(acao, null, null)
  }

  function responder(resposta: string | null): void {
    if (!pendente) return
    aplicar(pendente.acao, pendente, resposta)
  }

  function copiar(): void {
    const formas = livres()
    if (formas.length === 0) {
      onFala(COPY.construtor.escolhaPrimeiro)
      return
    }
    // A cópia nasce numa camada nova (um grupo novo): a sétima não cabe.
    if (camadas.length >= CAMADAS_MAX) {
      onFala(COPY.construtor.camadasCheias)
      return
    }
    const shapes = currentShapes()
    if (shapes.length + formas.length > PINTA_LIMITS.maxShapes) {
      onFala(COPY.vector.shapeLimit)
      return
    }
    const { dx, dy } = offsetInsideDoc(
      boundsUnion(formas.map(shapeBounds)),
      doc,
      occupiedBoundsOf(shapes),
    )
    const grupo = newId()
    const copias = cloneShapesWithNewIds(formas, dx, dy).map(
      (shape) => ({ ...shape, groupId: grupo }) as VectorShape,
    )
    commitShapes([...shapes, ...copias])
    // A cópia guarda como estava; a seleção fica no ORIGINAL, que é o que a criança vai mudar.
    onFala(COPY.construtor.copiou)
  }

  function tirar(): void {
    if (!alvo) {
      onFala(COPY.construtor.escolhaPrimeiro)
      return
    }
    if (alvo.tipo === 'tudo') {
      onFala(COPY.construtor.tirarTudo)
      return
    }
    removeSelected()
    onFala(COPY.construtor.tirou)
  }

  function escolherTudo(falar = true): void {
    setPendente(null)
    setSelectedIds(idsDoDesenhoTodo(currentShapes()))
    if (falar) onFala(COPY.construtor.agoraTudo)
  }

  function escolherCamada(id: string, falar = true): void {
    setPendente(null)
    const camada = camadas.find((item) => item.id === id)
    if (falar && camada) onFala(COPY.construtor.agoraCamada(camada.name))
    const shapes = currentShapes()
    setSelectedIds(
      expandToSelectionUnits(
        shapes,
        shapes
          .filter((shape) => shape.groupId === id && shape.hidden !== true && shape.locked !== true)
          .map((shape) => shape.id),
      ),
    )
  }

  // O tracejado: o escolhido como estava antes da primeira mudança, quando ele já mudou.
  const mudou = baseAtual?.shapes.some((antes) => {
    const agora = doc.shapes.find((shape) => shape.id === antes.id)
    return !agora || JSON.stringify(agora) !== JSON.stringify(antes)
  })
  const fio = Math.max(1, Math.min(doc.width, doc.height) / 160)
  const vistaOriginal =
    ligado && original && mudou && baseAtual ? (
      <g data-pin-original="" strokeDasharray={`${fio * 4} ${fio * 3}`} opacity={0.9}>
        {baseAtual.shapes
          .filter((shape) => shape.type !== 'image')
          .map((shape) => {
            const { hidden: _hidden, maskId: _mask, ...resto } = shape
            return (
              <ShapeElement
                key={`original-${shape.id}`}
                idPrefix="original-"
                shape={
                  {
                    ...resto,
                    fill: 'none',
                    opacity: 1,
                    stroke: { color: '#6D3BF5', width: fio * 1.5 },
                  } as VectorShape
                }
              />
            )
          })}
      </g>
    ) : null

  return {
    alvo,
    jeito,
    setJeito: (next) => {
      setJeito(next)
      setPendente(null)
      onFala(COPY.construtor.jeitoFala[next])
    },
    original,
    setOriginal,
    pendente,
    limparPendente: () => setPendente(null),
    pedir,
    responder,
    copiar,
    tirar,
    escolherTudo,
    escolherCamada,
    vistaOriginal,
  }
}

/** O Escolher: os três jeitos, as ações do jeito, Copiar, Original e Tirar. */
export function CartaDoEscolher({ escolher }: { escolher: EscolherDoConstrutor }): JSX.Element {
  return (
    <Ajustes nome={COPY.construtor.mudar}>
      <Ajustes nome={COPY.construtor.jeitoDeMudar}>
        {(Object.keys(ACOES_DO_JEITO) as Jeito[]).map((jeito) => (
          <Ajuste
            key={jeito}
            nome={COPY.construtor.jeito[jeito]}
            desenho={<Traco d={ICONE_DO_JEITO[jeito]} />}
            escolhido={escolher.jeito === jeito}
            onClick={() => escolher.setJeito(jeito)}
          />
        ))}
      </Ajustes>
      <Ajustes nome={COPY.construtor.jeito[escolher.jeito]} colunas={2}>
        {ACOES_DO_JEITO[escolher.jeito].map((acao) => (
          <Ajuste
            key={acao}
            nome={COPY.construtor.acao[acao]}
            aria-label={COPY.construtor.acaoAria[acao]}
            desenho={<Traco d={ICONE_DA_ACAO[acao]} />}
            onClick={() => escolher.pedir(acao)}
          />
        ))}
        <Ajuste nome={COPY.construtor.copiar} desenho={<Copy />} onClick={escolher.copiar} />
        <Ajuste
          nome={COPY.construtor.original}
          aria-label={COPY.construtor.originalAria}
          desenho={<Eye />}
          escolhido={escolher.original}
          onClick={() => escolher.setOriginal(!escolher.original)}
        />
      </Ajustes>
      <Ajuste nome={COPY.construtor.tirar} desenho={<Trash2 />} tirar onClick={escolher.tirar} />
    </Ajustes>
  )
}

/** A etiqueta na folha: o que está escolhido e a troca num toque. */
export function EtiquetaDoAlvo({
  escolher,
  totalCamadas,
  camadaAtiva,
}: {
  escolher: EscolherDoConstrutor
  totalCamadas: number
  camadaAtiva: CamadaVista | null
}): JSX.Element | null {
  const { alvo } = escolher
  if (!alvo) return null
  const texto =
    alvo.tipo === 'tudo'
      ? COPY.construtor.escolhidoTudo(totalCamadas)
      : alvo.tipo === 'camada'
        ? COPY.construtor.escolhidoCamada(alvo.nome)
        : COPY.construtor.escolhidoFormas(alvo.total)
  const troca =
    alvo.tipo === 'tudo'
      ? camadaAtiva && totalCamadas > 1
        ? {
            nome: COPY.construtor.mexerNaCamada(camadaAtiva.name),
            ir: () => escolher.escolherCamada(camadaAtiva.id),
          }
        : null
      : { nome: COPY.construtor.mexerNoTodo, ir: () => escolher.escolherTudo() }
  return (
    <div className="pin-construtor-etiqueta" data-alvo={alvo.tipo}>
      <span>{texto}</span>
      {troca ? (
        <button type="button" className="pin-construtor-mini" onClick={troca.ir}>
          {troca.nome}
        </button>
      ) : null}
    </div>
  )
}

/** O cartão do Prever na folha: a pergunta, as respostas e "Não sei, mostra". */
export function CartaoPrever({ escolher }: { escolher: EscolherDoConstrutor }): JSX.Element | null {
  const previsao = escolher.pendente
  if (!previsao) return null
  return (
    <section className="pin-construtor-prever" aria-label={COPY.construtor.prever.cartao}>
      <span className="pin-construtor-prever__cabeca">
        <span className="pin-construtor-prever__selo">{COPY.construtor.prever.selo}</span>
        <b>{previsao.pergunta}</b>
      </span>
      <span className="pin-construtor-prever__opcoes">
        {previsao.opcoes.map((opcao) => (
          <button
            key={opcao.id}
            type="button"
            className="pin-construtor-mini pin-construtor-mini--alto"
            onClick={() => escolher.responder(opcao.id)}
          >
            {opcao.nome}
          </button>
        ))}
        <button
          type="button"
          className="pin-construtor-mini pin-construtor-mini--alto pin-construtor-mini--calmo"
          onClick={() => escolher.responder(null)}
        >
          {COPY.construtor.prever.naoSei}
        </button>
      </span>
    </section>
  )
}
