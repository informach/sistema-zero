/**
 * A rodada 2 do Molda do Arquiteto (18/12/2026, prancha 4 do canvas "Pinta e Molda para o
 * Arquiteto"): o que o `useArquitetoScene` ainda não tinha, num hook à parte que ele chama e devolve
 * em `arq.mais`.
 *
 * - **Poses (2 a 4)** da peça escolhida, guardadas como UM clipe do documento (`arquitetoComPoses`),
 *   tocadas pelo `workshop.animation` (com "Menos movimento", um passo por toque).
 * - **Ferramentas novas**: pivô livre (`model.pivot`), Puxar e Malha (`model.components`, versões da
 *   faixa com poucos controles e passos de meio bloco) e Unir (`joinSceneMeshes`).
 * - **Escala pela finalidade** (só de tela, fora do documento).
 * - **Critérios por vista** (Conferir): Hipótese | Conferido | Mudou depois | Não passou, com a
 *   impressão do conteúdo; marcar só com a vista do critério aberta.
 * - **Painel Decisões e pendências** com as Alternativas (versão A guardada × modelo de agora).
 *
 * Cada ação no modelo = UM `run` = um desfazer; o trabalho mora no campo `arquiteto` do documento
 * (`patchSceneArquitetoWork`). Frases com texto da criança saem `own` (nunca vão à voz).
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoCriterio,
  type ArquitetoNota,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { useEffect, useMemo, useState } from 'react'
import { ARQUITETO_SCENE_COPY, type ArquitetoTarefaId } from '../../../../core/faiscaSceneCopy'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import { patchSceneArquitetoWork } from '../../../../scene/arquitetoFormat'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { sceneToJson } from '../../../../scene/documentJson'
import { joinSceneMeshes } from '../../../../scene/joinSceneMeshes'
import { sceneLocalBounds, setSceneAuthoringPivot } from '../../../../scene/pivot'
import { restoreSceneVersion, saveSceneVersion } from '../../../../scene/sceneVersions'
import type { EditorStore } from '../../../../state/editorStore'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import {
  ARQUITETO_AGORA,
  ARQUITETO_POSES_MAX,
  ARQUITETO_POSES_MIN,
  type ArquitetoEixo,
  type ArquitetoFerramentaId,
  type ArquitetoFinalidade,
  type ArquitetoLado,
  type ArquitetoPose,
  type ArquitetoVista,
  arquitetoComPoses,
  arquitetoCriterioDaEscolha,
  arquitetoEscala,
  arquitetoEstadoDoCriterio,
  arquitetoMexerFace,
  arquitetoNovoId,
  arquitetoPivoMovido,
  arquitetoPivoNumeros,
  arquitetoPlacar,
  arquitetoPoses,
  arquitetoPuxar,
  arquitetoSemPoses,
  arquitetoTempoDaPose,
  arquitetoVistaAberta,
  arquitetoVistaDoCriterio,
} from './arquitetoScene'
import type { InventorScene } from './useInventorScene'

const copy = ARQUITETO_SCENE_COPY
type Workshop = ReturnType<typeof useSceneWorkshop>

/** "Outro critério" na decisão: o critério novo entra como hipótese no MESMO `run`. */
export const ARQUITETO_OUTRO_CRITERIO = '__outro__'
const CHAVE_USADAS = 'sz:molda:arquiteto:usadas'

function lerUsadas(): ReadonlySet<ArquitetoFerramentaId> {
  try {
    const raw = globalThis.localStorage?.getItem(CHAVE_USADAS)
    const list: unknown = raw ? JSON.parse(raw) : []
    return new Set(
      Array.isArray(list)
        ? (list.filter((id) =>
            ['pivo', 'puxar', 'malha', 'unir'].includes(id),
          ) as ArquitetoFerramentaId[])
        : [],
    )
  } catch {
    return new Set()
  }
}

const novoIdDeVersao = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

/** Texto aparado e no teto do contrato (o saneador do núcleo confere de novo). */
const limpar = (texto: string, max: number = ARQUITETO_WORK_LIMITS.texto) =>
  texto.replace(/\s+/g, ' ').trim().slice(0, max)

export interface ArquitetoCriterioNaTela {
  criterio: ArquitetoCriterio
  estado: ReturnType<typeof arquitetoEstadoDoCriterio>
  vista: ArquitetoVista | null
  /** A vista do critério está aberta no palco (ou ele vale em qualquer vista). */
  aberta: boolean
}

export function useArquitetoTrabalho({
  active,
  editor,
  workshop,
  inv,
  tarefa,
  pieceId,
  bounds,
  travada,
}: {
  active: boolean
  editor: EditorStore<MoldaSceneDocument>
  workshop: Workshop
  inv: InventorScene
  tarefa: ArquitetoTarefaId
  pieceId: string | null
  bounds: Bounds | null
  travada: (ids: readonly string[]) => boolean
}) {
  const { document, run } = workshop
  const work: ArquitetoWork | undefined = document.arquiteto

  /** Um `run` que mudou o documento de verdade (o mesmo documento = nenhum passo de desfazer). */
  const muda = (
    command: (source: MoldaSceneDocument) => MoldaSceneDocument,
    selection?: 'created' | 'clear',
  ) => {
    const antes = editor.getState().asset
    const next = run(command, selection)
    return next && next !== antes ? next : null
  }
  const semPeca = () => {
    if (pieceId) return false
    inv.setPhrase(copy.semPeca)
    return true
  }

  // =============================== Poses ===============================
  const poses = useMemo(
    () => (active && pieceId ? arquitetoPoses(document, pieceId) : null),
    [active, document, pieceId],
  )
  const [poseAt, setPoseAt] = useState(0)
  const [tocandoPoses, setTocandoPoses] = useState(false)
  const poseIdx = poses ? Math.min(poseAt, poses.poses.length - 1) : 0
  // Outra peça: começa pela pose 1.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a peça muda
  useEffect(() => {
    setPoseAt(0)
    setTocandoPoses(false)
  }, [pieceId])

  const player = workshop.animation
  const pararPoses = () => {
    if (!tocandoPoses) return
    player.pause()
    player.setClip(null, null)
    setTocandoPoses(false)
  }
  // Saiu do Animar: as poses param de tocar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a tarefa muda
  useEffect(() => {
    if (tarefa !== 'animar') pararPoses()
  }, [tarefa])
  /** Mostra a pose `i` no palco (o clipe parado naquele instante). */
  const mostrarPose = (doc: MoldaSceneDocument, id: string, i: number) => {
    const p = arquitetoPoses(doc, id)
    if (!p) return
    try {
      player.setClip(doc, p.clipId)
      player.seek(arquitetoTempoDaPose(i, p.poses.length, p.segundos))
    } catch {
      // O palco sem animação (ou a peça mudou no meio): fica a pose de descanso.
    }
  }
  const gravarPoses = (
    lista: ArquitetoPose[],
    segundos: number,
    frase: string,
    mostrar: number,
  ) => {
    if (semPeca() || !pieceId || travada([pieceId])) return
    pararPoses()
    const id = pieceId
    const next = muda((source) => arquitetoComPoses(source, id, lista, segundos))
    if (!next) return
    setPoseAt(mostrar)
    mostrarPose(next, id, mostrar)
    inv.setPhrase(frase)
  }
  const criarPoses = () =>
    gravarPoses(
      [
        { nome: copy.poses.padrao(1), giro: 0, altura: 0 },
        { nome: copy.poses.padrao(2), giro: 90, altura: 0 },
      ],
      2,
      copy.poses.say.criadas,
      1,
    )
  const maisPose = () => {
    if (!poses) return
    if (poses.poses.length >= ARQUITETO_POSES_MAX) {
      inv.setPhrase(copy.poses.say.quantas)
      return
    }
    const ultima = poses.poses.at(-1)!
    const n = poses.poses.length + 1
    gravarPoses(
      [...poses.poses, { nome: copy.poses.padrao(n), giro: ultima.giro, altura: ultima.altura }],
      poses.segundos,
      copy.poses.say.mais,
      n - 1,
    )
  }
  const tirarPose = (i: number) => {
    if (!poses) return
    if (poses.poses.length <= ARQUITETO_POSES_MIN) {
      inv.setPhrase(copy.poses.say.quantas)
      return
    }
    gravarPoses(
      poses.poses.filter((_, j) => j !== i),
      poses.segundos,
      copy.poses.say.tirada,
      Math.max(0, i - 1),
    )
  }
  const tirarPoses = () => {
    if (!poses || semPeca() || !pieceId || travada([pieceId])) return
    pararPoses()
    const id = pieceId
    if (muda((source) => arquitetoSemPoses(source, id))) inv.setPhrase(copy.poses.say.tiradas)
  }
  /** Gira ⅛ ou sobe/desce meio bloco na pose escolhida. */
  const mudarPose = (mudanca: { giro?: number; altura?: number }) => {
    if (!poses) {
      inv.setPhrase(copy.poses.say.semPoses)
      return
    }
    const atual = poses.poses[poseIdx]!
    const altura = atual.altura + (mudanca.altura ?? 0)
    if (altura < 0) return
    gravarPoses(
      poses.poses.map((pose, j) =>
        j === poseIdx ? { ...pose, giro: pose.giro + (mudanca.giro ?? 0), altura } : pose,
      ),
      poses.segundos,
      copy.poses.say.mudou,
      poseIdx,
    )
  }
  const renomearPose = (i: number, nome: string) => {
    if (!poses) return
    const limpo = limpar(nome, 20)
    if (!limpo || limpo === poses.poses[i]?.nome) return
    gravarPoses(
      poses.poses.map((pose, j) => (j === i ? { ...pose, nome: limpo } : pose)),
      poses.segundos,
      copy.poses.say.nome,
      i,
    )
  }
  const segundosDasPoses = (segundos: number) => {
    if (!poses || segundos === poses.segundos) return
    gravarPoses(poses.poses, segundos, copy.poses.say.mudou, poseIdx)
  }
  const escolherPose = (i: number) => {
    if (!poses || !pieceId) return
    pararPoses()
    setPoseAt(i)
    mostrarPose(editor.getState().content, pieceId, i)
    inv.setPhrase(copy.poses.say.passo(i + 1))
  }
  /** Ver as poses (com "Menos movimento": a próxima pose, um passo por toque). */
  const tocarPoses = () => {
    if (!poses || !pieceId) {
      inv.setPhrase(copy.poses.say.semPoses)
      return
    }
    if (inv.apoios.menosMov) {
      escolherPose((poseIdx + 1) % poses.poses.length)
      return
    }
    if (tocandoPoses) {
      pararPoses()
      return
    }
    try {
      player.setClip(editor.getState().content, poses.clipId)
      player.play()
      setTocandoPoses(true)
      inv.setPhrase(copy.poses.say.tocando)
    } catch {
      setTocandoPoses(false)
    }
  }

  // =============================== Ferramentas novas ===============================
  const [ferramenta, setFerramenta] = useState<ArquitetoFerramentaId | null>(null)
  const [novidade, setNovidade] = useState<ArquitetoFerramentaId | null>(null)
  const [usadas, setUsadas] = useState<ReadonlySet<ArquitetoFerramentaId>>(lerUsadas)
  const [lado, setLado] = useState<ArquitetoLado>('cima')
  const marcarUsada = (id: ArquitetoFerramentaId) => {
    const next = new Set(usadas)
    next.add(id)
    setUsadas(next)
    try {
      globalThis.localStorage?.setItem(CHAVE_USADAS, JSON.stringify([...next]))
    } catch {
      // Sem armazenamento: a carta volta na próxima vez.
    }
  }
  const pickFerramenta = (id: ArquitetoFerramentaId) => {
    if (ferramenta === id) {
      setFerramenta(null)
      setNovidade(null)
      return
    }
    setFerramenta(id)
    setNovidade(usadas.has(id) ? null : id)
    inv.setPhrase(copy.ferramentas.info[id].faz)
  }
  const fecharNovidade = () => {
    if (novidade) marcarUsada(novidade)
    setNovidade(null)
  }
  const pivo = useMemo(
    () => (active && pieceId ? arquitetoPivoNumeros(document, pieceId) : null),
    [active, document, pieceId],
  )
  const moverPivo = (eixo: ArquitetoEixo, sinal: 1 | -1) => {
    if (semPeca() || !pieceId || travada([pieceId])) return
    const id = pieceId
    let ponto: Vec3 | null = null
    try {
      ponto = arquitetoPivoMovido(editor.getState().content, id, eixo, sinal)
    } catch {
      ponto = null
    }
    if (!ponto) {
      inv.setPhrase(copy.ferramentas.say.pivoBorda)
      return
    }
    const alvo = ponto
    if (muda((source) => setSceneAuthoringPivot(source, id, alvo)))
      inv.setPhrase(copy.ferramentas.say.pivo)
  }
  const pivoNoMeio = () => {
    if (semPeca() || !pieceId || travada([pieceId])) return
    const id = pieceId
    const next = muda((source) => {
      const local = sceneLocalBounds(source, id)
      return local ? setSceneAuthoringPivot(source, id, local.center) : source
    })
    if (next) inv.setPhrase(copy.ferramentas.say.pivoMeio)
  }
  const puxar = () => {
    if (semPeca() || !pieceId || travada([pieceId])) return
    const id = pieceId
    const qual = lado
    if (muda((source) => arquitetoPuxar(source, id, qual)))
      inv.setPhrase(copy.ferramentas.say.puxou(copy.ferramentas.ladoFrase[qual]))
  }
  const mexerFace = (eixo: ArquitetoEixo, sinal: 1 | -1) => {
    if (semPeca() || !pieceId || travada([pieceId])) return
    const id = pieceId
    const qual = lado
    if (muda((source) => arquitetoMexerFace(source, id, qual, eixo, sinal)))
      inv.setPhrase(copy.ferramentas.say.mexeu)
  }
  const pecasEscolhidas = workshop.selected.filter(
    (id) => document.nodes.find((node) => node.id === id)?.kind === 'mesh',
  )
  const unir = () => {
    const ids = [...pecasEscolhidas]
    if (ids.length < 2) {
      inv.setPhrase(copy.ferramentas.say.unirDuas)
      return
    }
    if (travada(ids)) return
    const base = ids[0]!
    const next = muda((source) => joinSceneMeshes(source, ids))
    if (!next) return
    if (next.nodes.some((node) => node.id === base)) workshop.select(base, false)
    inv.setPhrase(copy.ferramentas.say.unidas(ids.length))
  }

  // =============================== Escala pela finalidade ===============================
  const [finalidade, setFinalidade] = useState<ArquitetoFinalidade>('porta')
  const medida = bounds ?? inv.modelo.bounds
  const escala = useMemo(
    () => (active && medida ? arquitetoEscala(medida, finalidade) : null),
    [active, medida, finalidade],
  )

  // =============================== Critérios por vista ===============================
  // "Abrir a vista de lado" no Conferir: as câmeras do jogo não têm o lado, então o palco mostra a
  // vista de lado até a câmera ou a tarefa mudar.
  const [olharLado, setOlharLado] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a câmera ou a tarefa mudou
  useEffect(() => {
    setOlharLado(false)
  }, [inv.camera, tarefa])
  const palco =
    tarefa === 'conferir' && olharLado ? { view: 'right' as const, quad: false } : inv.palco
  const vistaAberta = arquitetoVistaAberta(palco.view, palco.quad)
  const [novoCriterio, setNovoCriterio] = useState<{
    nome: string
    vista: ArquitetoVista | ''
  } | null>(null)
  const [evidencias, setEvidencias] = useState<Record<string, string>>({})
  const criterios = useMemo<ArquitetoCriterioNaTela[]>(
    () =>
      (work?.criterios ?? []).map((criterio) => {
        const vista = arquitetoVistaDoCriterio(criterio)
        return {
          criterio,
          estado: arquitetoEstadoDoCriterio(criterio, inv.impressao),
          vista,
          aberta: vista === null || vista === vistaAberta,
        }
      }),
    [work?.criterios, inv.impressao, vistaAberta],
  )
  const criteriosMudaram = criterios.filter((item) => item.estado === 'mudou').length
  const guardarCriterio = () => {
    if (!novoCriterio) return
    const nome = limpar(novoCriterio.nome, ARQUITETO_WORK_LIMITS.nome)
    if (!nome) {
      inv.setPhrase(copy.criterios.say.semNome)
      return
    }
    if ((work?.criterios ?? []).length >= ARQUITETO_WORK_LIMITS.criterios) {
      inv.setPhrase(copy.criterios.say.cheio)
      return
    }
    const vista = novoCriterio.vista || null
    const next = muda((source) => {
      const antigos = source.arquiteto?.criterios ?? []
      const criterio: ArquitetoCriterio = {
        id: arquitetoNovoId('k', antigos),
        nome,
        contexto: vista,
        estado: 'hipotese',
        evidencia: '',
        impressao: null,
      }
      return patchSceneArquitetoWork(source, { criterios: [...antigos, criterio] })
    })
    if (!next) return
    setNovoCriterio(null)
    inv.setPhrase(copy.criterios.say.guardado)
  }
  const marcarCriterio = async (id: string, passou: boolean) => {
    const item = criterios.find((entry) => entry.criterio.id === id)
    if (!item) return
    if (!item.aberta) {
      inv.setPhrase(copy.criterios.say.abraVista)
      return
    }
    let impressao: string | null = null
    try {
      impressao = await moldaContentFingerprint(sceneToJson(editor.getState().content))
    } catch {
      impressao = null
    }
    if (!impressao) {
      inv.setPhrase(copy.criterios.say.espera)
      return
    }
    const agora = impressao
    const evidencia = limpar(evidencias[id] ?? item.criterio.evidencia)
    const next = muda((source) =>
      patchSceneArquitetoWork(source, {
        criterios: (source.arquiteto?.criterios ?? []).map(
          (criterio): ArquitetoCriterio =>
            criterio.id === id
              ? {
                  ...criterio,
                  estado: passou ? 'conferido' : 'naoPassou',
                  evidencia,
                  impressao: agora,
                }
              : criterio,
        ),
      }),
    )
    if (next) inv.setPhrase(passou ? copy.criterios.say.conferido : copy.criterios.say.naoPassou)
  }
  const tirarCriterio = (id: string) => {
    const next = muda((source) =>
      patchSceneArquitetoWork(source, {
        criterios: (source.arquiteto?.criterios ?? []).filter((criterio) => criterio.id !== id),
      }),
    )
    if (next) inv.setPhrase(copy.criterios.say.tirado)
  }
  /** Abre a vista do critério: no Conferir pelas câmeras do jogo (o lado, pelo palco). */
  const abrirVista = (vista: ArquitetoVista) => {
    if (tarefa === 'conferir') {
      if (vista === 'lado') setOlharLado(true)
      else {
        setOlharLado(false)
        inv.pickCamera(vista === 'frente' ? 'lado' : vista)
      }
    } else inv.pickVista(vista)
    inv.setPhrase(copy.criterios.say.vistaAberta)
  }

  // =============================== Painel Decisões e pendências ===============================
  const [decisoesAberto, setDecisoesAberto] = useState(false)
  // Um painel por vez: abrir um do Inventor fecha este.
  useEffect(() => {
    if (inv.painel) setDecisoesAberto(false)
  }, [inv.painel])
  const abrirDecisoes = () => {
    if (!decisoesAberto) inv.closePainel()
    setDecisoesAberto(!decisoesAberto)
  }
  const [formAberto, setFormAberto] = useState(false)
  const [decidi, setDecidi] = useState('')
  const [criterioDaDecisao, setCriterioDaDecisao] = useState('')
  const [outroCriterio, setOutroCriterio] = useState('')
  const [viDecisao, setViDecisao] = useState('')
  const [ainda, setAinda] = useState('')
  const [pendencia, setPendencia] = useState('')

  const guardarDecisao = () => {
    const texto = limpar(decidi)
    if (!texto) {
      inv.setPhrase(copy.decisoes.say.incompleta)
      return
    }
    if ((work?.decisoes ?? []).length >= ARQUITETO_WORK_LIMITS.decisoes) {
      inv.setPhrase(copy.decisoes.say.cheias)
      return
    }
    const outro = criterioDaDecisao === ARQUITETO_OUTRO_CRITERIO
    const nomeOutro = limpar(outroCriterio, ARQUITETO_WORK_LIMITS.nome)
    if (outro && !nomeOutro) {
      inv.setPhrase(copy.decisoes.say.incompleta)
      return
    }
    if (outro && (work?.criterios ?? []).length >= ARQUITETO_WORK_LIMITS.criterios) {
      inv.setPhrase(copy.decisoes.say.criteriosCheios)
      return
    }
    let criterioId = criterioDaDecisao
    const next = muda((source) => {
      const atual: ArquitetoWork = source.arquiteto ?? {}
      let lista: ArquitetoCriterio[] = atual.criterios ?? []
      if (outro) {
        criterioId = arquitetoNovoId('k', lista)
        lista = [
          ...lista,
          {
            id: criterioId,
            nome: nomeOutro,
            contexto: null,
            estado: 'hipotese',
            evidencia: '',
            impressao: null,
          },
        ]
      }
      const decisoes = atual.decisoes ?? []
      return patchSceneArquitetoWork(source, {
        criterios: lista,
        decisoes: [
          {
            id: arquitetoNovoId('d', decisoes),
            decidi: texto,
            criterio: criterioId,
            vi: limpar(viDecisao),
            aberto: limpar(ainda),
            em: new Date().toISOString(),
          },
          ...decisoes,
        ],
      })
    })
    if (!next) return
    setDecidi('')
    setOutroCriterio('')
    setViDecisao('')
    setAinda('')
    setCriterioDaDecisao(outro ? criterioId : criterioDaDecisao)
    setFormAberto(false)
    inv.setPhrase(copy.decisoes.say.guardada)
  }
  const guardarPendencia = () => {
    const texto = limpar(pendencia)
    if (!texto) {
      inv.setPhrase(copy.pendencias.say.vazia)
      return
    }
    if ((work?.pendencias ?? []).length >= ARQUITETO_WORK_LIMITS.pendencias) {
      inv.setPhrase(copy.pendencias.say.cheias)
      return
    }
    const next = muda((source) => {
      const lista = source.arquiteto?.pendencias ?? []
      return patchSceneArquitetoWork(source, {
        pendencias: [...lista, { id: arquitetoNovoId('n', lista), texto, lado: 'minima' }],
      })
    })
    if (next) setPendencia('')
  }
  const trocarLado = (id: string) => {
    const item = (work?.pendencias ?? []).find((entry) => entry.id === id)
    if (!item) return
    const lado: 'minima' | 'depois' = item.lado === 'minima' ? 'depois' : 'minima'
    const next = muda((source) =>
      patchSceneArquitetoWork(source, {
        pendencias: (source.arquiteto?.pendencias ?? []).map((entry) =>
          entry.id === id ? { ...entry, lado } : entry,
        ),
      }),
    )
    if (next) inv.setPhrase(copy.pendencias.say.foi(item.texto, lado), true)
  }
  const tirarPendencia = (id: string) => {
    const next = muda((source) =>
      patchSceneArquitetoWork(source, {
        pendencias: (source.arquiteto?.pendencias ?? []).filter((entry) => entry.id !== id),
      }),
    )
    if (next) inv.setPhrase(copy.pendencias.say.tirada)
  }
  /** As partes do plano do Inventor viram pendências da entrega mínima (sem repetir). */
  const trazerDoPlano = () => {
    const next = muda((source) => {
      let lista = [...(source.arquiteto?.pendencias ?? [])]
      const textos = new Set(lista.map((item) => item.texto.toLocaleLowerCase('pt-BR')))
      for (const parte of inv.plano) {
        const texto = limpar(parte.name)
        if (!texto || textos.has(texto.toLocaleLowerCase('pt-BR'))) continue
        if (lista.length >= ARQUITETO_WORK_LIMITS.pendencias) break
        lista = [...lista, { id: arquitetoNovoId('n', lista), texto, lado: 'minima' }]
        textos.add(texto.toLocaleLowerCase('pt-BR'))
      }
      return patchSceneArquitetoWork(source, { pendencias: lista })
    })
    if (next) inv.setPhrase(copy.pendencias.say.plano)
  }

  // ----- Alternativas -----
  const comparacao = work?.comparacao ?? null
  const versaoA = comparacao
    ? ((document.versions ?? []).find((version) => version.id === comparacao.a) ?? null)
    : null
  const placar = arquitetoPlacar(work)
  const guardarA = () => {
    const id = novoIdDeVersao()
    let cheia = false
    const next = muda((source) => {
      const saved = saveSceneVersion(source, { name: copy.alternativas.nomeA, now: Date.now(), id })
      if (!saved) {
        cheia = true
        return source
      }
      return patchSceneArquitetoWork(saved, {
        comparacao: { a: id, b: ARQUITETO_AGORA, notas: {}, escolhida: null },
      })
    })
    if (cheia) {
      inv.setPhrase(copy.alternativas.say.cheia)
      return
    }
    if (next) inv.setPhrase(copy.alternativas.say.guardada)
  }
  const votar = (criterioId: string, nota: ArquitetoNota) => {
    if (!comparacao) return
    const next = muda((source) => {
      const atual = source.arquiteto?.comparacao
      if (!atual) return source
      return patchSceneArquitetoWork(source, {
        comparacao: { ...atual, notas: { ...atual.notas, [criterioId]: nota } },
      })
    })
    if (next) inv.setPhrase(copy.alternativas.say.votou)
  }
  /**
   * "Ficar com a A ou a B" num `run`: a B é o modelo de agora (fica); a A volta pela versão (o de
   * agora fica em Versões, como "Antes de voltar a…"). A decisão entra no diário.
   */
  const ficarCom = (letra: 'A' | 'B') => {
    if (!comparacao) return
    if (letra === 'A' && !versaoA) {
      inv.setPhrase(copy.alternativas.sumiu)
      return
    }
    let falhou = false
    const next = muda(
      (source) => {
        const atual = source.arquiteto
        const cmp = atual?.comparacao
        if (!cmp) return source
        const base =
          letra === 'A'
            ? restoreSceneVersion(source, cmp.a, { now: Date.now(), newId: novoIdDeVersao() })
            : source
        if (!base) {
          falhou = true
          return source
        }
        const decisoes = atual?.decisoes ?? []
        return patchSceneArquitetoWork(base, {
          comparacao: { ...cmp, escolhida: letra },
          decisoes: [
            {
              id: arquitetoNovoId('d', decisoes),
              decidi: copy.alternativas.decidiFicar(letra),
              criterio: arquitetoCriterioDaEscolha(atual, letra),
              vi: copy.alternativas.viComparacao,
              aberto: copy.alternativas.abertoComparacao,
              em: new Date().toISOString(),
            },
            ...decisoes,
          ].slice(0, ARQUITETO_WORK_LIMITS.decisoes),
        })
      },
      letra === 'A' ? 'clear' : undefined,
    )
    if (falhou) {
      inv.setPhrase(copy.alternativas.say.falhou)
      return
    }
    if (next) inv.setPhrase(copy.alternativas.say.ficou(letra))
  }
  const compararOutraVez = () => {
    if (muda((source) => patchSceneArquitetoWork(source, { comparacao: null })))
      inv.setPhrase(copy.alternativas.say.outra)
  }

  /** Esc fecha o painel de decisões e a carta da ferramenta nova. */
  const onKey = (event: { key: string }) => {
    if (event.key !== 'Escape') return false
    if (novidade) {
      fecharNovidade()
      return true
    }
    if (decisoesAberto) {
      setDecisoesAberto(false)
      return true
    }
    return false
  }

  return {
    // poses
    poses,
    poseIdx,
    tocandoPoses,
    criarPoses,
    maisPose,
    tirarPose,
    tirarPoses,
    mudarPose,
    renomearPose,
    segundosDasPoses,
    escolherPose,
    tocarPoses,
    menosMovimento: inv.apoios.menosMov,
    // ferramentas
    ferramenta,
    novidade,
    usadas,
    lado,
    setLado,
    pickFerramenta,
    fecharNovidade,
    pivo,
    moverPivo,
    pivoNoMeio,
    puxar,
    mexerFace,
    pecasEscolhidas: pecasEscolhidas.length,
    unir,
    // escala
    finalidade,
    setFinalidade,
    escala,
    escalaDoModelo: !bounds,
    // critérios
    palco,
    vistaAberta,
    criterios,
    criteriosMudaram,
    novoCriterio,
    setNovoCriterio,
    evidencias,
    setEvidencia: (id: string, texto: string) =>
      setEvidencias((antes) => ({ ...antes, [id]: texto })),
    guardarCriterio,
    marcarCriterio: (id: string, passou: boolean) => void marcarCriterio(id, passou),
    tirarCriterio,
    abrirVista,
    // decisões, pendências e alternativas
    decisoesAberto,
    abrirDecisoes,
    fecharDecisoes: () => setDecisoesAberto(false),
    formAberto,
    setFormAberto,
    decidi,
    setDecidi,
    criterioDaDecisao,
    setCriterioDaDecisao,
    outroCriterio,
    setOutroCriterio,
    viDecisao,
    setViDecisao,
    ainda,
    setAinda,
    guardarDecisao,
    pendencia,
    setPendencia,
    guardarPendencia,
    trocarLado,
    tirarPendencia,
    trazerDoPlano,
    comparacao,
    versaoA,
    placar,
    guardarA,
    votar,
    ficarCom,
    compararOutraVez,
    onKey,
  }
}

export type ArquitetoTrabalho = ReturnType<typeof useArquitetoTrabalho>
