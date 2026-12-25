/**
 * O DESENHAR do Pinta do Inventor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o
 * Inventor"): o "Escolhido" com "Só a camada | O grupo todo", os quatro jeitos de transformar
 * (Mover, Tamanho, Girar, Espelhar; um por vez), o "Manter a proporção", os números junto da
 * escolha, o "Comparar a mudança" (antes e agora, o que mudou e o que ficou igual, e o que mais a
 * mudança afeta) e as Camadas e grupos (`InventorCamadas`).
 *
 * Cada toque é UM commit (o editor de sempre: `commitShapes`). O "antes" é o retrato do escolhido
 * antes da PRIMEIRA mudança dele (a chave é o quadro e o alvo); um Desfazer ou outra edição que
 * mude o escolhido por fora desfaz a comparação (ela recomeça na próxima mudança).
 */
import { type JSX, type ReactNode, useState } from 'react'
import { COPY } from '../../../core/copy'
import {
  boundsCenter,
  boundsUnion,
  flipShape,
  rotateShapesAround,
  scaleShape,
  selectionRotationPivot,
  shapeBounds,
  translateShape,
} from '../../../vector/geometry'
import type { VectorShape } from '../../../vector/model'
import { ShapeElement } from '../../../vector/VectorFrameSvg'
import { useSession } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { Traco } from './ConstrutorEscolher'
import { type CamadaVista, camadasDoDesenho, type DesenhoComCamadas } from './camadas'
import { passoDeMover } from './construtor'
import { type AlvoDoInventor, InventorCamadas } from './InventorCamadas'
import {
  compararMudanca,
  giroEmPalavras,
  listaEmPalavras,
  type MudancaLiquida,
  PASSO_DO_TAMANHO,
  SEM_MUDANCA,
} from './inventor'
import { type GrupoVista, linhasDoInventor } from './inventorGrupos'

export type JeitoDoInventor = 'mover' | 'tamanho' | 'girar' | 'espelhar'
export type AcaoDoInventor = keyof typeof COPY.inventor.feito

export interface ApoiosDoInventor {
  numeros: boolean
  graus: boolean
  original: boolean
  atalhos: boolean
  menosMovimento: boolean
}

/** As ações de cada jeito (o Tamanho sem a proporção separa a largura da altura). */
export function acoesDoJeito(jeito: JeitoDoInventor, proporcao: boolean): AcaoDoInventor[] {
  if (jeito === 'mover') return ['esquerda', 'direita', 'cima', 'baixo']
  if (jeito === 'tamanho')
    return proporcao ? ['menor', 'maior'] : ['estreito', 'largo', 'baixa', 'alta']
  if (jeito === 'girar') return ['girarEsq', 'girarDir']
  return ['deLado', 'dePonta']
}

const ICONE: Record<AcaoDoInventor, string> = {
  esquerda: 'M19 12H5M11 6l-6 6 6 6',
  direita: 'M5 12h14M13 6l6 6-6 6',
  cima: 'M12 19V5M6 11l6-6 6 6',
  baixo: 'M12 5v14M6 13l6 6 6-6',
  menor: 'M5 12h14',
  maior: 'M12 5v14M5 12h14',
  estreito: 'M4 12h6M14 12h6M10 8l-3 4 3 4M14 8l3 4-3 4',
  largo: 'M4 12h16M7 8l-3 4 3 4M17 8l3 4-3 4',
  baixa: 'M12 4v6M12 14v6M8 10l4-3 4 3M8 14l4 3 4-3',
  alta: 'M12 4v16M8 7l4-3 4 3M8 17l4 3 4-3',
  girarEsq: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  girarDir: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  deLado: 'M12 3v18M8 7l-5 5 5 5M16 7l5 5-5 5',
  dePonta: 'M3 12h18M7 8l5-5 5 5M7 16l5 5 5-5',
}

/** A mudança líquida depois de uma ação. */
function somar(m: MudancaLiquida, acao: AcaoDoInventor, passo: number): MudancaLiquida {
  switch (acao) {
    case 'esquerda':
      return { ...m, dx: m.dx - passo }
    case 'direita':
      return { ...m, dx: m.dx + passo }
    case 'cima':
      return { ...m, dy: m.dy - passo }
    case 'baixo':
      return { ...m, dy: m.dy + passo }
    case 'menor':
      return { ...m, sw: m.sw - 1, sh: m.sh - 1 }
    case 'maior':
      return { ...m, sw: m.sw + 1, sh: m.sh + 1 }
    case 'estreito':
      return { ...m, sw: m.sw - 1 }
    case 'largo':
      return { ...m, sw: m.sw + 1 }
    case 'baixa':
      return { ...m, sh: m.sh - 1 }
    case 'alta':
      return { ...m, sh: m.sh + 1 }
    case 'girarEsq':
      return { ...m, r: m.r - 1 }
    case 'girarDir':
      return { ...m, r: m.r + 1 }
    case 'deLado':
      return { ...m, fx: !m.fx }
    case 'dePonta':
      return { ...m, fy: !m.fy }
  }
}

/** As formas transformadas pela ação (só as de `ids`, em volta do centro delas). */
export function transformar(
  shapes: readonly VectorShape[],
  ids: ReadonlySet<string>,
  acao: AcaoDoInventor,
  passo: number,
): VectorShape[] {
  const alvo = shapes.filter((shape) => ids.has(shape.id))
  if (alvo.length === 0) return [...shapes]
  const centro = boundsCenter(boundsUnion(alvo.map(shapeBounds)))
  const cada = (mudar: (shape: VectorShape) => VectorShape) =>
    shapes.map((shape) => (ids.has(shape.id) ? mudar(shape) : shape))
  const k = PASSO_DO_TAMANHO
  switch (acao) {
    case 'esquerda':
      return cada((shape) => translateShape(shape, -passo, 0))
    case 'direita':
      return cada((shape) => translateShape(shape, passo, 0))
    case 'cima':
      return cada((shape) => translateShape(shape, 0, -passo))
    case 'baixo':
      return cada((shape) => translateShape(shape, 0, passo))
    case 'menor':
      return cada((shape) => scaleShape(shape, centro, 1 / k, 1 / k))
    case 'maior':
      return cada((shape) => scaleShape(shape, centro, k, k))
    case 'estreito':
      return cada((shape) => scaleShape(shape, centro, 1 / k, 1))
    case 'largo':
      return cada((shape) => scaleShape(shape, centro, k, 1))
    case 'baixa':
      return cada((shape) => scaleShape(shape, centro, 1, 1 / k))
    case 'alta':
      return cada((shape) => scaleShape(shape, centro, 1, k))
    case 'girarEsq':
    case 'girarDir':
      return rotateShapesAround(
        shapes,
        alvo.map((shape) => shape.id),
        selectionRotationPivot(alvo),
        acao === 'girarEsq' ? -45 : 45,
      )
    case 'deLado':
      return cada((shape) => flipShape(shape, 'h', centro))
    case 'dePonta':
      return cada((shape) => flipShape(shape, 'v', centro))
  }
}

interface Base {
  chave: string
  antes: VectorShape[]
  m: MudancaLiquida
  /** O escolhido logo depois da última mudança (JSON): se mudar por fora, a comparação some. */
  depois: string
}

export interface DesenharDoInventor {
  camada: CamadaVista | null
  grupo: GrupoVista | null
  alvo: AlvoDoInventor
  jeito: JeitoDoInventor
  setJeito: (jeito: JeitoDoInventor) => void
  proporcao: boolean
  alternarProporcao: () => void
  aplicar: (acao: AcaoDoInventor) => void
  /** As formas de agora do escolhido (no quadro de agora). */
  formas: VectorShape[]
  /** O retrato de antes da primeira mudança, quando a comparação vale. */
  antes: VectorShape[] | null
  mudanca: MudancaLiquida | null
  /** O que fica de vista no palco: o "como era antes", os números e a linha do meio. */
  overlay: ReactNode
  /** O passo do Mover (um vinte avos do lado menor da folha). */
  passo: number
}

function idsDoAlvo(camada: CamadaVista | null, grupo: GrupoVista | null, alvo: AlvoDoInventor) {
  if (!camada) return []
  return alvo === 'grupo' && grupo ? grupo.camadas.map((item) => item.id) : [camada.id]
}

export function useDesenharDoInventor({
  asset,
  ativa,
  alvo,
  apoios,
  simetria,
  ligado,
  onFala,
}: {
  asset: DesenhoComCamadas
  ativa: string | null
  alvo: AlvoDoInventor
  apoios: ApoiosDoInventor
  simetria: boolean
  /** A tarefa Desenhar está aberta (o tracejado e os números só aparecem nela). */
  ligado: boolean
  onFala: (texto: string, fixa: boolean) => void
}): DesenharDoInventor {
  const { doc, currentShapes, commitShapes, setSelectedIds } = useVectorEditor()
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const [jeito, setJeitoState] = useState<JeitoDoInventor>('girar')
  const [proporcao, setProporcao] = useState(true)
  const [base, setBase] = useState<Base | null>(null)

  const camadas = camadasDoDesenho(asset)
  const camada = camadas.find((item) => item.id === ativa) ?? null
  let grupo: GrupoVista | null = null
  for (const linha of linhasDoInventor(asset))
    if (linha.tipo === 'grupo' && linha.grupo.id === camada?.groupId) grupo = linha.grupo
  const alvoEfetivo: AlvoDoInventor = alvo === 'grupo' && grupo ? 'grupo' : 'camada'
  const ids = idsDoAlvo(camada, grupo, alvoEfetivo)
  const formas = doc.shapes.filter(
    (shape) => shape.groupId !== undefined && ids.includes(shape.groupId) && shape.hidden !== true,
  )
  const chave = `${animationId ?? ''}:${frameIndex}:${alvoEfetivo}:${ids.join(',')}`
  const agoraJson = JSON.stringify(formas)
  const valida = base !== null && base.chave === chave && base.depois === agoraJson ? base : null

  function nomeDoAlvo(): string {
    return alvoEfetivo === 'grupo' && grupo ? grupo.name : (camada?.name ?? '')
  }

  function aplicar(acao: AcaoDoInventor): void {
    if (!camada) {
      onFala(COPY.inventor.escolhaPrimeiro, true)
      return
    }
    const travada =
      alvoEfetivo === 'grupo' && grupo
        ? grupo.locked || grupo.camadas.some((item) => item.locked)
        : camada.locked
    if (travada) {
      onFala(COPY.inventor.travada(alvoEfetivo === 'grupo', nomeDoAlvo()), false)
      return
    }
    const livres = formas.filter((shape) => shape.locked !== true)
    if (livres.length === 0) {
      onFala(COPY.inventor.escolhaPrimeiro, true)
      return
    }
    const passo = passoDeMover(doc)
    const escolhidas = new Set(livres.map((shape) => shape.id))
    const next = transformar(currentShapes(), escolhidas, acao, passo)
    commitShapes(next)
    const depois = next.filter(
      (shape) =>
        shape.groupId !== undefined && ids.includes(shape.groupId) && shape.hidden !== true,
    )
    const anterior: Base = valida ?? {
      chave,
      antes: formas.map((shape) => structuredClone(shape)),
      m: SEM_MUDANCA,
      depois: agoraJson,
    }
    setBase({ ...anterior, m: somar(anterior.m, acao, passo), depois: JSON.stringify(depois) })
    setSelectedIds(depois.map((shape) => shape.id))
    const [daCamada, doGrupo] = COPY.inventor.feito[acao]
    onFala(
      COPY.inventor.mudouFala(
        alvoEfetivo === 'grupo',
        nomeDoAlvo(),
        alvoEfetivo === 'grupo' ? doGrupo : daCamada,
      ),
      false,
    )
  }

  // O que fica de vista no palco (unidades do desenho).
  const lado = Math.max(doc.width, doc.height)
  const fio = Math.max(0.6, lado / 300)
  const mudou = valida !== null && JSON.stringify(valida.antes) !== agoraJson
  const original =
    ligado && apoios.original && mudou && valida ? (
      <g data-pin-original="" strokeDasharray={`${fio * 4} ${fio * 3}`} opacity={0.9}>
        {valida.antes
          .filter((shape) => shape.type !== 'image')
          .map((shape) => {
            const { hidden: _hidden, maskId: _mask, ...resto } = shape
            return (
              <ShapeElement
                key={`antes-${shape.id}`}
                idPrefix="antes-"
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
  let numeros: ReactNode = null
  if (ligado && apoios.numeros && formas.length > 0) {
    const caixa = boundsUnion(formas.map(shapeBounds))
    const giro = giroEmPalavras(formas[0]?.rotation ?? 0, apoios.graus)
    const texto = COPY.inventor.numeros(
      Math.round(caixa.x),
      Math.round(caixa.y),
      Math.round(caixa.width),
      Math.round(caixa.height),
      giro,
    )
    // A folha usa unidades do desenho. Um mínimo de 5 unidades vira quase
    // um sexto de um personagem de 32, antes mesmo de contar as letras.
    const caracteres = texto.length * 0.56
    const fonte = Math.min(lado / 32, doc.width / (caracteres + 2), doc.height / 12)
    const margem = fonte / 2
    const largura = (caracteres + 1) * fonte
    const altura = fonte * 1.7
    const x = Math.max(margem, Math.min(doc.width - largura - margem, caixa.x))
    const acima = caixa.y - altura - margem
    const abaixo = caixa.y + caixa.height + margem
    const y = Math.max(
      margem,
      Math.min(doc.height - altura - margem, acima >= margem ? acima : abaixo),
    )
    numeros = (
      <g data-pin-numeros="" pointerEvents="none">
        <rect x={x} y={y} width={largura} height={altura} rx={fonte * 0.45} fill="#0F1A33" />
        <text
          x={x + fonte * 0.5}
          y={y + altura * 0.68}
          fill="#FFFFFF"
          fontSize={fonte}
          textLength={caracteres * fonte}
          lengthAdjust="spacingAndGlyphs"
          fontWeight={800}
          fontFamily="Nunito, sans-serif"
        >
          {texto}
        </text>
      </g>
    )
  }
  const linhaDoMeio = simetria ? (
    <path
      data-pin-linha-do-meio=""
      d={`M${doc.width / 2} 0V${doc.height}`}
      stroke="#C8246F"
      strokeWidth={fio}
      strokeDasharray={`${fio * 4} ${fio * 3}`}
      pointerEvents="none"
    />
  ) : null

  return {
    camada,
    grupo,
    alvo: alvoEfetivo,
    jeito,
    setJeito: (next) => {
      setJeitoState(next)
      const N = COPY.inventor.nota
      onFala(
        next === 'mover'
          ? N.mover(passoDeMover(doc))
          : next === 'tamanho'
            ? proporcao
              ? N.tamanhoJunto
              : N.tamanhoSeparado
            : next === 'girar'
              ? N.girar(apoios.graus)
              : N.espelhar,
        true,
      )
    },
    proporcao,
    alternarProporcao: () => {
      setProporcao((atual) => !atual)
      onFala(proporcao ? COPY.inventor.proporcaoSeparada : COPY.inventor.proporcaoJunta, true)
    },
    aplicar,
    formas,
    antes: mudou && valida ? valida.antes : null,
    mudanca: valida ? valida.m : null,
    overlay: (
      <>
        {original}
        {linhaDoMeio}
        {numeros}
      </>
    ),
    passo: passoDeMover(doc),
  }
}

/** Um retrato pequeno do escolhido (Antes ou Agora) no "Comparar a mudança". */
function MiniDoEscolhido({
  nome,
  formas,
  antes,
  caixa,
}: {
  nome: string
  formas: readonly VectorShape[]
  antes: readonly VectorShape[] | null
  caixa: { x: number; y: number; width: number; height: number }
}): JSX.Element {
  const folga = Math.max(caixa.width, caixa.height) * 0.12 + 2
  const viewBox = `${caixa.x - folga} ${caixa.y - folga} ${caixa.width + folga * 2} ${caixa.height + folga * 2}`
  const fio = Math.max(0.6, Math.max(caixa.width, caixa.height) / 60)
  return (
    <div className="pin-inventor-mini">
      <svg viewBox={viewBox} aria-hidden="true" focusable="false">
        {formas.map((shape) => (
          <ShapeElement key={`${nome}-${shape.id}`} idPrefix={`${nome}-`} shape={shape} />
        ))}
        {(antes ?? []).map((shape) => {
          const { maskId: _mask, ...resto } = shape
          return (
            <ShapeElement
              key={`${nome}-antes-${shape.id}`}
              idPrefix={`${nome}-antes-`}
              shape={
                {
                  ...resto,
                  fill: 'none',
                  opacity: 1,
                  stroke: { color: '#6D3BF5', width: fio },
                } as VectorShape
              }
            />
          )
        })}
      </svg>
      <span>{nome}</span>
    </div>
  )
}

/** A coluna do Desenhar. */
export function PainelDesenhar({
  desenhar,
  apoios,
  quadros,
  deNovo,
  onAlvo,
  onEscolher,
  onConferir,
  onFala,
  mexendo,
  cores,
}: {
  desenhar: DesenharDoInventor
  apoios: ApoiosDoInventor
  /** O quadro de agora e quantos há na animação (personagem); `null` no cenário. */
  quadros: { atual: number; total: number } | null
  /** Quantas conferências marcadas mudaram depois (voltam a pedir conferência). */
  deNovo: number
  onAlvo: (alvo: AlvoDoInventor) => void
  onEscolher: (camada: string | null, alvo: AlvoDoInventor) => void
  onConferir: () => void
  onFala: (texto: string, fixa: boolean) => void
  /** Com o Escolher na mão entram o que está escolhido, como mudar e a comparação. */
  mexendo: boolean
  /** As cores da ferramenta: em cima ao desenhar, depois da comparação ao mexer. */
  cores?: ReactNode
}): JSX.Element {
  const { camada, grupo, alvo, jeito, proporcao } = desenhar
  const C = COPY.inventor
  const escolhido = !camada
    ? C.nadaEscolhido
    : alvo === 'grupo' && grupo
      ? C.escolhidoGrupo(grupo.name, grupo.camadas.length)
      : C.escolhidoCamada(camada.name, grupo?.name ?? null)
  const N = C.nota
  const nota =
    jeito === 'mover'
      ? N.mover(desenhar.passo)
      : jeito === 'tamanho'
        ? proporcao
          ? N.tamanhoJunto
          : N.tamanhoSeparado
        : jeito === 'girar'
          ? N.girar(apoios.graus)
          : N.espelhar

  // Comparar a mudança.
  const { antes, mudanca, formas } = desenhar
  let comparaTexto: string = C.comparar.aindaNao
  let afeta: string | null = null
  if (mudanca && antes) {
    const comparacao = compararMudanca(mudanca)
    comparaTexto =
      comparacao.mudou.length === 0
        ? C.comparar.voltou
        : C.comparar.mudou(listaEmPalavras(comparacao.mudou), listaEmPalavras(comparacao.igual)) +
          (comparacao.proporcao ? C.comparar.aviso : '')
    const itens: string[] = []
    if (quadros && quadros.total > 1)
      itens.push(C.comparar.afetaQuadro(quadros.atual + 1, quadros.total - 1))
    if (mudanca.dx || mudanca.dy || mudanca.sw || mudanca.sh || mudanca.r % 8 !== 0)
      itens.push(C.comparar.afetaJogo)
    if (itens.length > 0 || deNovo > 0)
      afeta =
        (itens.length > 0 ? C.comparar.afeta(itens.join('; ')) : '') +
        (deNovo > 0 ? C.comparar.deNovo(deNovo) : '')
  } else if (mudanca && !antes) comparaTexto = C.comparar.voltou
  const caixa =
    formas.length > 0 || (antes?.length ?? 0) > 0
      ? boundsUnion([...formas, ...(antes ?? [])].map(shapeBounds))
      : null

  return (
    <>
      {mexendo ? (
        <>
          <div className="pin-inventor-bloco">
            <p className="pin-faisca-rotulo">{C.escolhido}</p>
            <p className="pin-inventor-escolhido">{escolhido}</p>
            <fieldset className="pin-inventor-segmentos" aria-label={C.oQueMexe}>
              {(['camada', 'grupo'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="pin-inventor-segmento"
                  aria-pressed={alvo === id}
                  onClick={() => {
                    if (id === 'grupo' && !grupo) {
                      onFala(C.semGrupo, true)
                      return
                    }
                    onAlvo(id)
                    if (id === 'grupo' && grupo) onFala(C.alvoGrupoFala(grupo.name), false)
                    else if (camada) onFala(C.alvoCamadaFala(camada.name), false)
                  }}
                >
                  {C.alvo[id]}
                </button>
              ))}
            </fieldset>
          </div>
          <div className="pin-inventor-bloco">
            <fieldset className="pin-inventor-jeitos" aria-label={C.transformar}>
              {(['mover', 'tamanho', 'girar', 'espelhar'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="pin-inventor-jeito"
                  aria-pressed={jeito === id}
                  onClick={() => desenhar.setJeito(id)}
                >
                  {C.jeito[id]}
                </button>
              ))}
            </fieldset>
            <div className="pin-inventor-acoes">
              {acoesDoJeito(jeito, proporcao).map((acao) => (
                <button
                  key={acao}
                  type="button"
                  className="pin-construtor-mini"
                  aria-label={C.acao[acao]}
                  title={C.acao[acao]}
                  onClick={() => desenhar.aplicar(acao)}
                >
                  <Traco d={ICONE[acao]} size={18} />
                  {acao === 'girarEsq'
                    ? C.giroCurto(-1, apoios.graus)
                    : acao === 'girarDir'
                      ? C.giroCurto(1, apoios.graus)
                      : jeito === 'mover'
                        ? null
                        : C.acao[acao]}
                </button>
              ))}
            </div>
            {jeito === 'tamanho' ? (
              <button
                type="button"
                role="switch"
                aria-checked={proporcao}
                className="pin-construtor-mini pin-inventor-proporcao"
                onClick={desenhar.alternarProporcao}
              >
                <span className="pin-inventor-caixinha" aria-hidden="true">
                  ✓
                </span>
                {C.manterProporcao}
              </button>
            ) : null}
            <p className="pin-construtor-dica">{nota}</p>
          </div>
          <section className="pin-inventor-comparar" aria-label={C.comparar.titulo}>
            <p className="pin-faisca-rotulo">{C.comparar.titulo}</p>
            {caixa ? (
              <div className="pin-inventor-minis">
                <MiniDoEscolhido
                  nome={C.comparar.antes}
                  formas={[]}
                  antes={antes ?? formas}
                  caixa={caixa}
                />
                <MiniDoEscolhido
                  nome={C.comparar.agora}
                  formas={formas}
                  antes={antes}
                  caixa={caixa}
                />
              </div>
            ) : null}
            <p className="pin-inventor-comparar__texto" role="status">
              {comparaTexto}
            </p>
            {afeta ? (
              <div className="pin-inventor-afeta">
                <p>{afeta}</p>
                <button type="button" className="pin-construtor-mini" onClick={onConferir}>
                  {C.comparar.irConferir}
                </button>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
      {cores}
      <InventorCamadas
        ativa={camada?.id ?? null}
        alvo={alvo}
        onEscolher={onEscolher}
        onFala={onFala}
      />
    </>
  )
}
