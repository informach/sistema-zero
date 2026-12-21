/**
 * O que a tela do Molda do Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda para o
 * Arquiteto") decide e muda, POR CIMA do Inventor: a casca é a mesma (`FaiscaSceneWorkshop`,
 * `band="arquiteto"`) e o `useInventorScene` segue dono da escolha, das vistas, do Montar, do
 * Pintar, do Animar, do Conferir, dos painéis e da frase do Zappy. Este hook guarda só o que é do
 * Arquiteto: a tarefa (Montar | Prever | Relações | Pintar | Animar | Conferir), o referencial
 * (mundo, peça ou vista) com os eixos no palco, o Prever (sequência, previsão e o fantasma), as
 * relações, as cores com nome, o ponto de giro e a Guardiã ao lado.
 *
 * Cada ação no modelo = UM `run` = um desfazer. O trabalho do Arquiteto (relações, previsões e
 * cores com nome) mora DENTRO do documento (formato 5, `scene/arquitetoFormat.ts`), no MESMO
 * `run` da mudança que o gera. As contas puras moram em `arquitetoScene.ts`.
 *
 * Frases com nome de peça levam `own: true` (nunca vão para a voz da plataforma).
 */
import type { ArquitetoCor, ArquitetoRelacaoTipo } from '@sistemazero/core/creations/arquiteto-work'
import { useEffect, useMemo, useState } from 'react'
import {
  ARQUITETO_SCENE_COPY,
  type ArquitetoReferencialId,
  type ArquitetoTarefaId,
  INVENTOR_SCENE_COPY,
} from '../../../../core/faiscaSceneCopy'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import { patchSceneArquitetoWork } from '../../../../scene/arquitetoFormat'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { patchScenePieceAppearance } from '../../../../scene/pieceAppearance'
import { sceneLocalBounds, setSceneAuthoringPivot } from '../../../../scene/pivot'
import type { EditorStore } from '../../../../state/editorStore'
import type { SceneReferenceGuideState } from '../../../../viewport/SceneReferenceGuide'
import type { SceneViewportPort } from '../../../../viewport/sceneViewportTypes'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import {
  ARQUITETO_TAREFAS,
  type ArquitetoAvaliacao,
  type ArquitetoLetra,
  type ArquitetoOrdem,
  arquitetoAplicaSequencia,
  arquitetoBounds,
  arquitetoDesfazSequencia,
  arquitetoEixosDirs,
  arquitetoGiroGraus,
  arquitetoHexDaPeca,
  arquitetoMoverDelta,
  arquitetoNaoMostra,
  arquitetoNomeDaRelacao,
  arquitetoNovoId,
  arquitetoNumero,
  arquitetoNumeros,
  arquitetoPecasDaCor,
  arquitetoPorque,
  arquitetoPrevisao,
  arquitetoRelacoes,
  arquitetoTranslate,
} from './arquitetoScene'
import { construtorTravada, coveredMeshes } from './construtorScene'
import { faiscaRgba } from './faiscaScene'
import type { MoldaFaixaPode } from './faixaNaAula'
import { INVENTOR_BLOCK, inventorRobo } from './inventorScene'
import { useArquitetoTrabalho } from './useArquitetoTrabalho'
import type { InventorScene } from './useInventorScene'

const copy = ARQUITETO_SCENE_COPY
type Workshop = ReturnType<typeof useSceneWorkshop>

export interface ArquitetoGuardia {
  name: string
  url: string
}

/** Uma relação conferida, com o nome dela e o texto do conserto (texto da criança: só na tela). */
export interface ArquitetoRelacaoNaTela extends Omit<ArquitetoAvaliacao, 'conserto'> {
  nome: string
  conserto: (NonNullable<ArquitetoAvaliacao['conserto']> & { texto: string }) | null
}

/** O resultado da sequência aplicada (o deslocamento fica para o "Desfazer para prever de novo"). */
export interface ArquitetoAplicado {
  id: string
  delta: [number, number]
  previu: ArquitetoLetra
  /** A letra do resultado, ou o "outro lugar" fora das três. */
  deu: string
  bateu: boolean
  porque: string
  /** O contorno roxo da previsão marcada, que fica para comparar com a peça. */
  fantasma: Bounds
  /** Onde a peça ficou: se ela sair dali (desfazer, outra mudança), a comparação some. */
  depois: Bounds
}

const mesmaCaixa = (a: Bounds, b: Bounds) =>
  ([0, 1, 2] as const).every(
    (i) => Math.abs(a.min[i] - b.min[i]) < 1e-6 && Math.abs(a.max[i] - b.max[i]) < 1e-6,
  )

/**
 * As tarefas que a aula deixa ver (fora da aula, todas). Trancada SOME: Pintar sem cor, Animar sem
 * `animate.create`, Prever sem `model.pieces` (a sequência move a peça).
 */
export function arquitetoTarefasDaAula(aula: MoldaFaixaPode): readonly ArquitetoTarefaId[] {
  return ARQUITETO_TAREFAS.filter(
    (id) =>
      (id !== 'pintar' || aula.cor) &&
      (id !== 'animar' || aula.pode('animate.create')) &&
      (id !== 'prever' || aula.pecas),
  )
}

export function useArquitetoScene({
  active,
  editor,
  workshop,
  viewport,
  inv,
  pintaSketches,
  guideOwner = false,
}: {
  active: boolean
  /**
   * O Visionário (18/12/2026) usa este hook e desenha o guia do palco ele mesmo (`guia` + o pivô à
   * vista e as cotas): com `true`, este hook não chama `setReferenceGuide`.
   */
  guideOwner?: boolean
  editor: EditorStore<MoldaSceneDocument>
  workshop: Workshop
  viewport: SceneViewportPort | null
  inv: InventorScene
  pintaSketches?: {
    list(): Promise<Array<{ id: string; name: string }>>
    png(id: string): Promise<string | null>
  }
}) {
  const { document, run } = workshop
  const [tarefa, setTarefa] = useState<ArquitetoTarefaId>('montar')
  const [ref, setRef] = useState<ArquitetoReferencialId>('mundo')
  // Prever
  const [ordem, setOrdem] = useState<ArquitetoOrdem>('girar')
  const [refPasso, setRefPasso] = useState<'mundo' | 'peca'>('peca')
  const [previsao, setPrevisao] = useState<ArquitetoLetra | null>(null)
  const [aplicado, setAplicado] = useState<ArquitetoAplicado | null>(null)
  // Relações
  const [novaRelacao, setNovaRelacao] = useState<{
    a: string
    b: string
    tipo: ArquitetoRelacaoTipo
  } | null>(null)
  // Pintar
  const [corNome, setCorNome] = useState('')
  // Guardiã
  const [guardiaOn, setGuardiaOn] = useState(false)
  const [guardia, setGuardia] = useState<ArquitetoGuardia | null>(null)
  const [guardiaLista, setGuardiaLista] = useState<Array<{ id: string; name: string }> | null>(null)

  const nodes = useMemo(() => new Map(document.nodes.map((node) => [node.id, node])), [document])
  const nomeDe = (id: string) => nodes.get(id)?.name ?? copy.pecaSumiu
  const pieceId = inv.groupChosen ? null : inv.pieceId
  const work = document.arquiteto

  const vista = inv.vista
  const giro = useMemo(
    () => (pieceId ? arquitetoGiroGraus(document, pieceId) : 0),
    [document, pieceId],
  )
  const eixos = useMemo(
    () => (pieceId ? arquitetoEixosDirs(ref, giro, vista) : null),
    [pieceId, ref, giro, vista],
  )
  const bounds = useMemo(
    () => (pieceId ? arquitetoBounds(document, [pieceId]) : null),
    [document, pieceId],
  )
  // Os números da escolha no referencial, em blocos (com o zero no centro da mesa e negativos).
  const numeros = useMemo(() => {
    const n = arquitetoNumeros(bounds, giro, ref)
    return {
      valores: n
        ? [arquitetoNumero(n.x), arquitetoNumero(n.y), arquitetoNumero(n.z), `${n.giro}°`]
        : null,
    }
  }, [bounds, giro, ref])
  const naoMostra = useMemo(
    () => (active ? arquitetoNaoMostra(document, vista) : []),
    [active, document, vista],
  )
  const seq = useMemo(() => ({ ordem, ref: refPasso }), [ordem, refPasso])
  const prever = useMemo(
    () =>
      active && tarefa === 'prever' && pieceId && !aplicado
        ? arquitetoPrevisao(document, pieceId, seq)
        : null,
    [active, tarefa, pieceId, document, seq, aplicado],
  )
  const relacoes = useMemo<ArquitetoRelacaoNaTela[]>(() => {
    if (!active) return []
    const nome = (id: string) => nodes.get(id)?.name ?? copy.pecaSumiu
    return arquitetoRelacoes(document, work?.relacoes ?? []).map((item) => ({
      ...item,
      nome: arquitetoNomeDaRelacao(item.relacao, nome),
      conserto: item.conserto
        ? {
            ...item.conserto,
            texto: copy.relacoes.conserto[item.relacao.tipo](nome(item.conserto.id)),
          }
        : null,
    }))
  }, [active, document, work?.relacoes, nodes])
  const quebradas = relacoes.filter((r) => !r.ok).length

  // Uma relação que estava valendo e quebrou sobe e avisa (o nome é da criança: frase `own`).
  const [valiam, setValiam] = useState<ReadonlySet<string>>(new Set())
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando as relações mudam
  useEffect(() => {
    if (!active) return
    const quebrou = relacoes.find((r) => !r.ok && valiam.has(r.relacao.id))
    setValiam(new Set(relacoes.filter((r) => r.ok).map((r) => r.relacao.id)))
    if (quebrou) inv.setPhrase(copy.relacoes.say.quebrou(quebrou.nome), true)
  }, [active, relacoes])

  // A comparação do Prever vale enquanto a peça está onde a sequência a deixou (desfazer com Ctrl+Z,
  // escolher outra peça ou mexer nela a tira: o "Desfazer para prever de novo" nunca anda duas vezes).
  useEffect(() => {
    if (!aplicado) return
    if (pieceId !== aplicado.id || !bounds || !mesmaCaixa(bounds, aplicado.depois))
      setAplicado(null)
  }, [aplicado, pieceId, bounds])

  // O guia do palco: o do Inventor (robô, contato, sombras) com os eixos do referencial a partir
  // do topo da peça escolhida e o fantasma da previsão. Só na tela: fora do toque, da foto e do GLB.
  const fantasma =
    tarefa !== 'prever'
      ? null
      : aplicado
        ? aplicado.fantasma
        : previsao && prever
          ? prever.opcoes[previsao]
          : null
  const guia = useMemo<SceneReferenceGuideState>(
    () => ({
      ...inv.guia,
      // A Guardiã ao lado: a régua de 2 blocos na casa livre ao lado do modelo (o robô do Inventor).
      robo: guardiaOn ? inventorRobo(inv.modelo.bounds, inv.half) : null,
      eixos:
        eixos && bounds && tarefa !== 'conferir'
          ? {
              origin: [
                (bounds.min[0] + bounds.max[0]) / 2,
                bounds.max[1],
                (bounds.min[2] + bounds.max[2]) / 2,
              ] as Vec3,
              size: 1.5 * INVENTOR_BLOCK,
              dirs: eixos,
            }
          : null,
      fantasma,
    }),
    [inv.guia, inv.modelo, inv.half, guardiaOn, eixos, bounds, tarefa, fantasma],
  )
  // O Visionário (18/12/2026) desenha o guia ele mesmo (`guia` + o pivô e as cotas).
  useEffect(() => {
    if (!active || guideOwner) return
    viewport?.setReferenceGuide?.(guia)
  }, [active, guideOwner, viewport, guia])

  // O jeito de mexer da oficina segue o referencial (a alça, quando aparece).
  useEffect(() => {
    if (!active) return
    viewport?.setTransformSpace?.(ref === 'peca' ? 'local' : 'world')
  }, [active, viewport, ref])

  /** Um `run` que mudou o documento de verdade (o mesmo documento = nenhum passo de desfazer). */
  const muda = (command: (source: MoldaSceneDocument) => MoldaSceneDocument) => {
    const antes = editor.getState().asset
    const next = run(command)
    return next && next !== antes ? next : null
  }

  const travada = (ids: readonly string[]) => {
    const name = construtorTravada(editor.getState().content, ids)
    if (!name) return false
    inv.setPhrase(INVENTOR_SCENE_COPY.say.locked(name), true)
    return true
  }

  // ----- tarefas e referencial -----
  const pickTarefa = (next: ArquitetoTarefaId) => {
    workshop.cancelGesture()
    setTarefa(next)
    // O Inventor segue dono do palco: Prever e Relações usam o palco do Montar.
    inv.pickTarefa(next === 'prever' || next === 'relacoes' ? 'montar' : next)
    inv.setPhrase(copy.dica[next])
  }
  const pickRef = (next: ArquitetoReferencialId) => {
    setRef(next)
    if (tarefa !== 'montar') pickTarefa('montar')
    inv.setPhrase(copy.referencial.dica[next])
  }

  /** Meio bloco em X ou Z do referencial (mundo ou da peça), num `run`. */
  const moverNoReferencial = (eixo: 'X' | 'Z', sinal: 1 | -1) => {
    const ids = [...workshop.selected]
    if (!ids.length) {
      inv.setPhrase(copy.semPeca)
      return
    }
    if (travada(ids)) return
    const r = ref === 'peca' ? 'peca' : 'mundo'
    const d = arquitetoMoverDelta(eixo, sinal, r, giro)
    // A borda da mesa recusa sem passo de desfazer (a mesma regra do Mover do Inventor).
    const half = inv.half
    const b = arquitetoBounds(editor.getState().asset, ids)
    if (
      b &&
      ([0, 2] as const).some(
        (axis) => b.min[axis] + d[axis] < -half - 1e-6 || b.max[axis] + d[axis] > half + 1e-6,
      )
    ) {
      inv.setPhrase(INVENTOR_SCENE_COPY.say.edge)
      return
    }
    if (muda((source) => arquitetoTranslate(source, ids, d)))
      inv.setPhrase(copy.mover.feito(inv.quemNome, copy.mover.eixo(eixo, r, sinal)), true)
  }

  // ----- Prever -----
  const trocarOrdem = () => {
    setOrdem((before) => (before === 'girar' ? 'mover' : 'girar'))
    setAplicado(null)
    inv.setPhrase(copy.prever.say.ordem)
  }
  const trocarRefPasso = () => {
    const next = refPasso === 'peca' ? 'mundo' : 'peca'
    setRefPasso(next)
    setAplicado(null)
    inv.setPhrase(copy.prever.say.ref(next))
  }
  const marcarPrevisao = (letra: ArquitetoLetra) => {
    setPrevisao(letra)
    setAplicado(null)
    inv.setPhrase(copy.prever.say.marcada(letra))
  }
  /** Aplica a sequência e registra a previsão no documento: UM `run` (um desfazer). */
  const aplicar = () => {
    if (aplicado) {
      // Volta a peça num passo novo: o registro da previsão fica.
      const { id, delta } = aplicado
      if (!nodes.has(id)) {
        setAplicado(null)
        return
      }
      if (travada([id])) return
      if (muda((source) => arquitetoDesfazSequencia(source, id, delta))) {
        setAplicado(null)
        inv.setPhrase(copy.prever.say.desfeito)
      }
      return
    }
    if (!previsao || !prever || !pieceId) {
      inv.setPhrase(pieceId ? copy.prever.say.primeiro : copy.semPeca)
      return
    }
    if (travada([pieceId])) return
    const id = pieceId
    const bateu = previsao === prever.resultado
    const deu = prever.resultado ?? copy.prever.nenhuma
    const texto = copy.prever.registroTexto(previsao, deu, ordem, refPasso)
    const half = inv.half
    let fora = false
    // A peça anda E a previsão entra no registro no MESMO `run` (um desfazer).
    const next = muda((source) => {
      const moved = arquitetoAplicaSequencia(source, id, seq)
      const b = arquitetoBounds(moved, [id])
      if (b && ([0, 2] as const).some((i) => b.min[i] < -half - 1e-6 || b.max[i] > half + 1e-6)) {
        fora = true
        return source
      }
      const antigas = source.arquiteto?.previsoes ?? []
      const registro = {
        id: arquitetoNovoId('p', antigas),
        texto,
        acertou: bateu,
        em: new Date().toISOString(),
      }
      return patchSceneArquitetoWork(moved, { previsoes: [registro, ...antigas] })
    })
    if (fora) {
      inv.setPhrase(copy.prever.say.recusa)
      return
    }
    if (!next) return
    setAplicado({
      id,
      delta: prever.delta,
      previu: previsao,
      deu,
      bateu,
      porque: arquitetoPorque(ordem, refPasso),
      fantasma: prever.opcoes[previsao],
      depois: arquitetoBounds(next, [id]) ?? prever.agora,
    })
    inv.setPhrase(bateu ? copy.prever.say.bateu : copy.prever.say.outra)
  }

  // ----- Relações -----
  const abrirNovaRelacao = () => {
    const meshes = document.nodes.filter((node) => node.kind === 'mesh')
    const a = pieceId ?? meshes[0]?.id ?? ''
    const b = meshes.find((node) => node.id !== a)?.id ?? ''
    setNovaRelacao({ a, b, tipo: 'encostadas' })
  }
  const guardarRelacao = () => {
    if (!novaRelacao) return
    const { a, b, tipo } = novaRelacao
    if (!a || !b || a === b) {
      inv.setPhrase(copy.relacoes.say.duas)
      return
    }
    const next = muda((source) => {
      const antigas = source.arquiteto?.relacoes ?? []
      const relacao = { id: arquitetoNovoId('r', antigas), tipo, pecas: [a, b] as [string, string] }
      return patchSceneArquitetoWork(source, { relacoes: [...antigas, relacao] })
    })
    if (!next) return
    setNovaRelacao(null)
    inv.setPhrase(copy.relacoes.say.guardada)
  }
  const tirarRelacao = (id: string) => {
    const next = muda((source) =>
      patchSceneArquitetoWork(source, {
        relacoes: (source.arquiteto?.relacoes ?? []).filter((r) => r.id !== id),
      }),
    )
    if (next) inv.setPhrase(copy.relacoes.say.tirada)
  }
  /** O conserto de uma relação: mover UMA peça, num `run` (um desfazer). */
  const consertar = (relacaoId: string) => {
    const item = relacoes.find((r) => r.relacao.id === relacaoId)
    if (!item?.conserto) return
    const { id, delta } = item.conserto
    if (travada([id])) return
    if (muda((source) => arquitetoTranslate(source, [id], delta)))
      inv.setPhrase(copy.relacoes.say.consertada)
  }

  // ----- Pintar: cores com nome -----
  const cores: readonly ArquitetoCor[] = work?.cores ?? []
  const pintarCor = (cor: ArquitetoCor) => {
    inv.pintar(cor.cor, cor.nome)
    inv.setPhrase(copy.pintar.say.pintou(cor.nome), true)
  }
  const guardarCor = () => {
    const nome = corNome.trim()
    if (!nome) {
      inv.setPhrase(copy.pintar.say.semNome)
      return
    }
    const hex = pieceId ? arquitetoHexDaPeca(document, pieceId) : null
    if (!hex) {
      inv.setPhrase(copy.semPeca)
      return
    }
    const next = muda((source) => {
      const antigas = source.arquiteto?.cores ?? []
      const nova = { id: arquitetoNovoId('c', antigas), nome, cor: hex }
      return patchSceneArquitetoWork(source, { cores: [...antigas, nova] })
    })
    if (!next) return
    setCorNome('')
    inv.setPhrase(copy.pintar.say.guardou(nome), true)
  }
  /** Troca a cor de um nome: todas as peças com a cor velha mudam junto, num `run` só. */
  const trocarCor = (id: string, hex: string) => {
    const atual = cores.find((cor) => cor.id === id)
    const novo = hex.toLowerCase()
    if (!atual || !/^#[0-9a-f]{6}$/.test(novo) || atual.cor === novo) return
    const ids = arquitetoPecasDaCor(editor.getState().asset, atual.cor)
    if (ids.length && travada(ids)) return
    const next = muda((source) => {
      const pintado = ids.reduce(
        (doc, piece) =>
          patchScenePieceAppearance(doc, piece, {
            baseColor: { kind: 'rgba', value: faiscaRgba(novo) },
          }),
        source,
      )
      return patchSceneArquitetoWork(pintado, {
        cores: (source.arquiteto?.cores ?? []).map((cor) =>
          cor.id === id ? { ...cor, cor: novo } : cor,
        ),
      })
    })
    if (next) inv.setPhrase(copy.pintar.say.trocou(atual.nome, ids.length), true)
  }

  // ----- Animar: o ponto de giro -----
  const pivoDaPeca = (): 'meio' | 'canto' | null => {
    if (!pieceId) return null
    const node = nodes.get(pieceId)
    if (!node?.pivot) return 'meio'
    try {
      const local = sceneLocalBounds(document, pieceId)
      return local && Math.abs(node.pivot[0] - local.min[0]) < 1e-6 ? 'canto' : 'meio'
    } catch {
      return 'meio'
    }
  }
  const pivo = pivoDaPeca()
  const pickPivo = (next: 'meio' | 'canto') => {
    if (!pieceId) {
      inv.setPhrase(copy.semPeca)
      return
    }
    if (travada([pieceId])) return
    const id = pieceId
    const done = muda((source) => {
      const local = sceneLocalBounds(source, id)
      if (!local) return source
      const point: Vec3 =
        next === 'meio'
          ? local.center
          : [local.min[0], local.min[1], (local.min[2] + local.max[2]) / 2]
      return setSceneAuthoringPivot(source, id, point)
    })
    if (done) inv.setPhrase(copy.animar.say[next])
  }

  // ----- Guardiã ao lado -----
  const toggleGuardia = () => {
    if (guardiaOn) {
      setGuardiaOn(false)
      setGuardiaLista(null)
      inv.setPhrase(copy.guardia.off)
      return
    }
    setGuardiaOn(true)
    inv.setPhrase(guardia || !pintaSketches ? copy.guardia.on : copy.guardia.titulo)
    if (guardia || !pintaSketches) return
    void pintaSketches.list().then(
      (list) => setGuardiaLista(list),
      () => setGuardiaLista([]),
    )
  }
  const chooseGuardia = (id: string) => {
    const item = guardiaLista?.find((entry) => entry.id === id)
    if (!item || !pintaSketches) return
    void pintaSketches.png(id).then(
      (url) => {
        if (!url?.startsWith('data:image/png')) {
          inv.setPhrase(copy.guardia.falhou)
          return
        }
        setGuardia({ name: item.name, url })
        setGuardiaLista(null)
        inv.setPhrase(copy.guardia.on)
      },
      () => inv.setPhrase(copy.guardia.falhou),
    )
  }

  const cobertas = pieceId ? [pieceId] : coveredMeshes(document, workshop.selected)

  // ----- Escolher duas peças no palco para a relação (rodada 2) -----
  /**
   * O toque no palco: no Relações, Shift + toque soma a peça e duas peças escolhidas abrem a nova
   * relação com elas; com o formulário aberto, tocar em outra peça (o segundo toque, no tablet) a
   * põe como a segunda. Fora disso, o toque do Inventor.
   */
  const pick = (id: string | null, additive: boolean) => {
    const node = id ? nodes.get(id) : undefined
    if (active && tarefa === 'relacoes' && id && node?.kind === 'mesh') {
      if (novaRelacao && !additive && novaRelacao.a && id !== novaRelacao.a) {
        workshop.select(novaRelacao.a, false)
        workshop.select(id, true)
        setNovaRelacao({ ...novaRelacao, b: id })
        inv.setPhrase(copy.relacoesShift.say.segunda)
        return
      }
      if (additive) {
        const antes = workshop.selected
        const depois = antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id]
        inv.pick(id, true)
        const pecas = depois.filter((x) => nodes.get(x)?.kind === 'mesh')
        if (pecas.length >= 2) {
          setNovaRelacao({
            a: pecas.at(-2)!,
            b: pecas.at(-1)!,
            tipo: novaRelacao?.tipo ?? 'encostadas',
          })
          inv.setPhrase(copy.relacoesShift.say.duas)
        }
        return
      }
    }
    inv.pick(id, additive)
  }

  const mais = useArquitetoTrabalho({
    active,
    editor,
    workshop,
    inv,
    tarefa,
    pieceId,
    bounds,
    travada,
  })

  return {
    /** O guia do palco do Arquiteto (o Visionário soma o pivô e as cotas a ele). */
    guia,
    tarefa,
    ref,
    eixos,
    numeros,
    naoMostra,
    pieceId,
    cobertas,
    // Prever
    ordem,
    refPasso,
    previsao,
    prever,
    aplicado,
    previsoes: work?.previsoes ?? [],
    // Relações
    relacoes,
    quebradas,
    novaRelacao,
    setNovaRelacao,
    // Pintar
    cores,
    corNome,
    setCorNome,
    // Animar
    pivo,
    // Guardiã
    guardiaOn,
    guardia,
    guardiaLista,
    temDesenhos: !!pintaSketches,
    // ações
    pickTarefa,
    pickRef,
    moverNoReferencial,
    trocarOrdem,
    trocarRefPasso,
    marcarPrevisao,
    aplicar,
    abrirNovaRelacao,
    guardarRelacao,
    cancelarRelacao: () => setNovaRelacao(null),
    tirarRelacao,
    consertar,
    pintarCor,
    guardarCor,
    trocarCor,
    pickPivo,
    toggleGuardia,
    chooseGuardia,
    closeGuardiaLista: () => setGuardiaLista(null),
    nomeDe,
    pick,
    planoTemPartes: inv.plano.length > 0,
    /** A rodada 2: poses, ferramentas novas, escala, critérios e o painel de decisões. */
    mais,
  }
}

export type ArquitetoScene = ReturnType<typeof useArquitetoScene>
