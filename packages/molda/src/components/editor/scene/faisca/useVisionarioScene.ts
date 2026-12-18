/**
 * O que a tela do Molda do Visionário (18/12/2026, canvas "Pinta e Molda para o Visionário") decide
 * e muda, POR CIMA do Arquiteto: a casca é a mesma (`FaiscaSceneWorkshop`, `band="visionario"`), o
 * `useInventorScene` segue dono da escolha, das vistas, do Montar/Pintar/Animar/Conferir, e o
 * `useArquitetoScene` do referencial, do Prever, das relações, das cores com nome, do pivô, das poses
 * e das decisões. Este hook guarda só o que é do Visionário: a tarefa (Montar | Escala | Vistas |
 * Pintar | Animar | Testar), a escala do projeto em metros, escalar o modelo, a projeção, as cotas,
 * o pivô à vista, "Ver só a peça escolhida", o Testar (Pessoas, Custo, Coerência), os painéis
 * Proposta (com os marcos), Entrega e Apoios (com o "O que eu quero aprender"), os estudos (também o
 * das Cotas, pelo cartão da novidade), o Corte das Vistas (só na tela, nunca gravado) e a dica
 * pedida.
 *
 * Cada ação no modelo = UM `run` = um desfazer; o trabalho mora no campo `visionario` do documento
 * (formato 6, `scene/visionarioFormat.ts`). As contas puras moram em `visionarioScene.ts`.
 *
 * ⚠️ O texto da pessoa (tarefa, testes, créditos, critérios) só aparece na tela: nunca vai à voz.
 * ⚠️ O consentimento do teste com pessoas é confirmado na tela e NÃO é gravado.
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoReferenciaTipo,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  folgaDasEstimativas,
  perguntaInduz,
  resumoDosTestes,
  VISIONARIO_WORK_LIMITS,
  type VisionarioBate,
  type VisionarioCota,
  type VisionarioEscala,
  type VisionarioLicenca,
  type VisionarioProposta,
  type VisionarioTeste,
  type VisionarioWork,
  visionarioAjustarReal,
  visionarioAvancarMarco,
  visionarioNovoAprender,
  visionarioNovoMarco,
  visionarioRenegociarMarco,
  visionarioSemAprender,
} from '@sistemazero/core/creations/visionario-work'
import { useEffect, useMemo, useState } from 'react'
import {
  VISIONARIO_SCENE_COPY,
  type VisionarioEstudoId,
  type VisionarioPainelId,
  type VisionarioProjecaoId,
  type VisionarioTarefaId,
  type VisionarioTestarId,
} from '../../../../core/faiscaSceneCopy'
import { patchSceneArquitetoWork } from '../../../../scene/arquitetoFormat'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { scaleSceneNodesOnBase } from '../../../../scene/placement'
import { restoreSceneVersion, saveSceneVersion } from '../../../../scene/sceneVersions'
import { patchSceneVisionarioWork } from '../../../../scene/visionarioFormat'
import type { EditorStore } from '../../../../state/editorStore'
import type { SceneSection, SceneSectionAxis } from '../../../../viewport/planoDoCorte'
import type { SceneViewportPort } from '../../../../viewport/sceneViewportTypes'
import { isTypingTarget } from '../../../ui/interaction'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import { arquitetoBounds, arquitetoGiroGraus, arquitetoNumeros } from './arquitetoScene'
import { useMoldaFaixaNaAulaValue, useMoldaFaixaPode } from './faixaNaAula'
import type { ArquitetoScene } from './useArquitetoScene'
import type { InventorScene } from './useInventorScene'
import {
  VISIONARIO_TESTAR,
  type VisionarioFator,
  visionarioCartaoAtual,
  visionarioComProposta,
  visionarioCotas,
  visionarioCrescer,
  visionarioCriteriosDepois,
  visionarioCusto,
  visionarioEscalaDe,
  visionarioLimpar,
  visionarioMedidas,
  visionarioMetas,
  visionarioMetros,
  visionarioNovoId,
  visionarioNumerosEmMetros,
  visionarioPivoMundo,
  visionarioPontoEmMetros,
  visionarioPropostaNaTela,
  visionarioRaizes,
  visionarioSemCriterio,
} from './visionarioScene'

const copy = VISIONARIO_SCENE_COPY
type Workshop = ReturnType<typeof useSceneWorkshop>

const CHAVE_USADAS = 'sz:molda:visionario:usadas'
/** As ferramentas novas desta faixa que a pessoa já viu (o selo "nova" some). */
type VisionarioNova = 'cotas' | 'corte'
function lerUsada(id: VisionarioNova): boolean {
  try {
    const raw = globalThis.localStorage?.getItem(CHAVE_USADAS)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list) && list.includes(id)
  } catch {
    return false
  }
}
function gravarUsada(id: VisionarioNova): void {
  try {
    const raw = globalThis.localStorage?.getItem(CHAVE_USADAS)
    const list: unknown = raw ? JSON.parse(raw) : []
    const lista = Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []
    globalThis.localStorage?.setItem(CHAVE_USADAS, JSON.stringify([...new Set([...lista, id])]))
  } catch {
    // Sem armazenamento: a carta volta na próxima vez.
  }
}

/**
 * O eixo do Corte que cada vista pede: a vista de frente olha ao longo de z, a de lado ao longo de
 * x e a de cima ao longo de y (as direções de `VIEW_DIRECTIONS`). Na perspectiva, de frente.
 */
const EIXO_DA_VISTA: Record<string, SceneSectionAxis> = { frente: 'z', lado: 'x', cima: 'y' }

const novoIdDeVersao = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

/** O que a tarefa do Visionário pede ao Arquiteto (e, por ele, ao palco do Inventor). */
const TAREFA_DO_ARQUITETO = {
  montar: 'montar',
  escala: 'montar',
  vistas: 'montar',
  pintar: 'pintar',
  animar: 'animar',
  // O Testar usa a câmera do jogo e o peso do .glb do Conferir do Inventor.
  testar: 'conferir',
} as const

/** A tarefa de cada estudo do "Começar por aqui". */
const TAREFA_DO_ESTUDO: Record<VisionarioEstudoId, VisionarioTarefaId> = {
  mover: 'montar',
  vistas: 'vistas',
  escala: 'escala',
  pivo: 'montar',
  // O "Experimentar num estudo" do cartão das Cotas: o Montar com as Cotas ligadas.
  cotas: 'montar',
}

export interface VisionarioEstudo {
  id: VisionarioEstudoId
  /** A versão guardada antes do estudo (o "Voltar ao modelo" volta a ela). */
  versao: string
  /**
   * As cotas de antes do estudo: elas moram no trabalho do Visionário (que as versões não guardam),
   * então o "Voltar ao modelo" as devolve no mesmo passo.
   */
  cotas: VisionarioCota[]
}

export function useVisionarioScene({
  active,
  editor,
  workshop,
  viewport,
  inv,
  arq,
}: {
  active: boolean
  editor: EditorStore<MoldaSceneDocument>
  workshop: Workshop
  viewport: SceneViewportPort | null
  inv: InventorScene
  arq: ArquitetoScene
}) {
  const { document, run, selected } = workshop
  const aula = useMoldaFaixaPode()
  const parteDaAula = useMoldaFaixaNaAulaValue().proposta
  // Na aula, a Proposta da parte só para ler; a aba Pessoas só quando a parte pede teste.
  const parte = aula.naAula ? parteDaAula : undefined
  const pessoasLiberada = !aula.naAula || !!parteDaAula?.pedirTeste
  const abas = VISIONARIO_TESTAR.filter((id) => id !== 'pessoas' || pessoasLiberada)

  const [tarefa, setTarefa] = useState<VisionarioTarefaId>('montar')
  const [aba, setAba] = useState<VisionarioTestarId>(pessoasLiberada ? 'pessoas' : 'custo')
  const [projecao, setProjecao] = useState<VisionarioProjecaoId>('iso')
  const [isolar, setIsolar] = useState(false)
  const [prever, setPrever] = useState(false)
  const [fator, setFator] = useState<VisionarioFator>(1)
  const [painel, setPainel] = useState<VisionarioPainelId | null>(null)
  const [cotasOn, setCotasOn] = useState(false)
  const [cotasUsadas, setCotasUsadas] = useState(() => lerUsada('cotas'))
  const [novidade, setNovidade] = useState(false)
  // O Corte (só nas Vistas, só na sessão: nunca gravado).
  const [corte, setCorte] = useState<SceneSection | null>(null)
  const [corteUsado, setCorteUsado] = useState(() => lerUsada('corte'))
  const [novidadeCorte, setNovidadeCorte] = useState(false)
  const [dica, setDica] = useState(false)
  const [estudo, setEstudo] = useState<VisionarioEstudo | null>(null)
  // Pessoas (só na sessão até o registro; o consentimento nunca é gravado)
  const [tarefaTexto, setTarefaTexto] = useState('')
  const [topou, setTopou] = useState(false)
  const [podeParar, setPodeParar] = useState(false)
  const [quem, setQuem] = useState('')
  const [fez, setFez] = useState('')
  const [bate, setBate] = useState<VisionarioBate>('sim')
  const [barreira, setBarreira] = useState('')
  const [criterio, setCriterio] = useState('')
  // Proposta e Entrega
  const [novoCriterio, setNovoCriterio] = useState('')
  const [novoItem, setNovoItem] = useState('')
  const [credNome, setCredNome] = useState('')
  const [credTipo, setCredTipo] = useState<ArquitetoReferenciaTipo>('reuso')
  const [credComo, setCredComo] = useState('')
  const [novoLimite, setNovoLimite] = useState('')
  // Marcos (Proposta) e "O que eu quero aprender" (Apoios)
  const [marcoNome, setMarcoNome] = useState('')
  const [marcoEstimativa, setMarcoEstimativa] = useState(1)
  const [renegociando, setRenegociando] = useState<string | null>(null)
  const [novaEstimativa, setNovaEstimativa] = useState(1)
  const [recado, setRecado] = useState('')
  const [aprenderTexto, setAprenderTexto] = useState('')

  const work: VisionarioWork | undefined = document.visionario
  const escala = visionarioEscalaDe(work)
  const proposta = useMemo(
    () => visionarioPropostaNaTela(work?.proposta, parte, document.arquiteto?.criterios),
    [work?.proposta, parte, document.arquiteto?.criterios],
  )
  const pieceId = arq.pieceId

  // ----- números, pivô, medidas e cotas (em metros) -----
  const numeros = useMemo(() => {
    if (!pieceId) return null
    const bounds = arquitetoBounds(document, [pieceId])
    return visionarioNumerosEmMetros(
      arquitetoNumeros(bounds, arquitetoGiroGraus(document, pieceId), arq.ref),
      escala,
    )
  }, [document, pieceId, arq.ref, escala])
  const pivoMundo = useMemo(
    () => (active && pieceId ? visionarioPivoMundo(document, pieceId) : null),
    [active, document, pieceId],
  )
  const pivoMetros = pivoMundo ? visionarioPontoEmMetros(pivoMundo, escala) : null
  const medidas = useMemo(
    () => (active ? visionarioMedidas(document, pieceId, escala) : null),
    [active, document, pieceId, escala],
  )
  const crescer = useMemo(
    () => (active && tarefa === 'escala' ? visionarioCrescer(document, escala, fator) : null),
    [active, tarefa, document, escala, fator],
  )
  const cotas = useMemo(
    () => (active ? visionarioCotas(document, work?.cotas ?? [], escala) : []),
    [active, document, work?.cotas, escala],
  )
  const nomeDe = (id: string) => document.nodes.find((node) => node.id === id)?.name ?? ''

  // ----- o guia do palco: o do Arquiteto + o pivô à vista e as cotas (só na tela) -----
  const comPivo = tarefa === 'montar' || tarefa === 'animar'
  const comCotas = tarefa === 'montar' || tarefa === 'escala' || tarefa === 'vistas'
  useEffect(() => {
    if (!active) return
    viewport?.setReferenceGuide?.({
      ...arq.guia,
      pivo: comPivo ? pivoMundo : null,
      cotas: comCotas
        ? cotas.map((linha) => ({ from: linha.from, to: linha.to, rotulo: linha.rotulo }))
        : null,
    })
  }, [active, viewport, arq.guia, comPivo, pivoMundo, comCotas, cotas])

  // "Ver só a peça escolhida": o isolamento de sessão da oficina, que segue a escolha.
  const selecao = selected.join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: a escolha entra pela chave
  const isolation = useMemo(
    () => (active && isolar && selected.length ? [...selected] : null),
    [active, isolar, selecao],
  )
  useEffect(() => {
    if (isolar && !selected.length) setIsolar(false)
  }, [isolar, selected.length])

  // ----- custo e testes -----
  const custo = useMemo(
    () =>
      active && ((tarefa === 'testar' && aba === 'custo') || painel === 'entrega')
        ? visionarioCusto(document)
        : null,
    [active, tarefa, aba, painel, document],
  )
  const metas = useMemo(
    () => visionarioMetas(proposta.criterios.map((c) => c.nome)),
    [proposta.criterios],
  )
  const testes: readonly VisionarioTeste[] = work?.testes ?? []
  const marcos = work?.marcos ?? []
  const folga = useMemo(() => folgaDasEstimativas(work?.marcos ?? []), [work?.marcos])
  const aprender = work?.aprender ?? []
  const resumo = useMemo(() => resumoDosTestes(testes), [testes])
  const induz = useMemo(
    () => (tarefaTexto.trim() ? perguntaInduz(tarefaTexto, proposta.objetivo) : []),
    [tarefaTexto, proposta.objetivo],
  )

  // Um painel por vez: abrir um do Inventor (Versões) ou as Decisões fecha os deste.
  useEffect(() => {
    if (inv.painel || arq.mais.decisoesAberto) setPainel(null)
  }, [inv.painel, arq.mais.decisoesAberto])
  // O "Conferir" de dentro do Montar do Inventor leva ao Testar (a câmera do jogo).
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a tarefa do Inventor muda
  useEffect(() => {
    if (active && inv.tarefa === 'conferir' && tarefa !== 'testar') {
      setTarefa('testar')
      setAba('custo')
    }
  }, [active, inv.tarefa])

  /** Um `run` que mudou o documento de verdade (o mesmo documento = nenhum passo de desfazer). */
  const muda = (
    command: (source: MoldaSceneDocument) => MoldaSceneDocument,
    selection?: 'created' | 'clear',
  ) => {
    const antes = editor.getState().asset
    const next = run(command, selection)
    return next && next !== antes ? next : null
  }
  /** Muda o trabalho do Visionário num `run` (a parte é calculada do documento de agora). */
  const patch = (parteDoTrabalho: (w: VisionarioWork) => Partial<VisionarioWork>) =>
    muda((source) => patchSceneVisionarioWork(source, parteDoTrabalho(source.visionario ?? {})))
  const say = inv.setPhrase

  // ----- tarefas -----
  const pickTarefa = (next: VisionarioTarefaId) => {
    workshop.cancelGesture()
    setTarefa(next)
    setCotasOn(next === 'montar' || next === 'escala' ? cotasOn : false)
    arq.pickTarefa(next === 'montar' && prever ? 'prever' : TAREFA_DO_ARQUITETO[next])
    if (next === 'vistas' && inv.vista === 'quatro') inv.pickVista('perspectiva')
    say(copy.frase[next])
  }
  const pickAba = (next: VisionarioTestarId) => {
    setAba(next)
    say(copy.testar.abas[next])
  }
  const pickProjecao = (next: VisionarioProjecaoId) => {
    setProjecao(next)
    if (inv.vista !== 'perspectiva') inv.pickVista('perspectiva')
    say(copy.vistas.say[next])
  }

  // ----- Montar -----
  const toggleIsolar = () => {
    if (!isolar && !selected.length) {
      say(copy.semPeca)
      return
    }
    workshop.cancelGesture()
    setIsolar(!isolar)
    say(isolar ? copy.isolar.say.off : copy.isolar.say.on)
  }
  const togglePrever = () => {
    const next = !prever
    setPrever(next)
    if (tarefa === 'montar') arq.pickTarefa(next ? 'prever' : 'montar')
    say(next ? copy.prever.say.on : copy.prever.say.off)
  }

  // ----- Cotas -----
  const marcarCotasUsadas = () => {
    setCotasUsadas(true)
    gravarUsada('cotas')
  }
  const pickCotas = () => {
    if (cotasOn) {
      setCotasOn(false)
      setNovidade(false)
      return
    }
    if (tarefa !== 'montar' && tarefa !== 'escala') pickTarefa('montar')
    setCotasOn(true)
    setNovidade(!cotasUsadas)
    say(cotasUsadas ? copy.cotas.faz : copy.cotas.say.nova)
  }
  const fecharNovidade = () => {
    marcarCotasUsadas()
    setNovidade(false)
  }
  const cotar = (eixo: 'x' | 'y' | 'z') => {
    if (!pieceId) {
      say(copy.semPeca)
      return
    }
    const lista = work?.cotas ?? []
    if (lista.some((c) => c.peca === pieceId && c.eixo === eixo)) {
      say(copy.cotas.say.repetida)
      return
    }
    if (lista.length >= VISIONARIO_WORK_LIMITS.cotas) {
      say(copy.cotas.say.cheia)
      return
    }
    const peca = pieceId
    if (
      patch((w) => {
        const antigas = w.cotas ?? []
        return { cotas: [...antigas, { id: visionarioNovoId('k', antigas), peca, eixo }] }
      })
    )
      say(copy.cotas.say.guardada)
  }
  const tirarCota = (id: string) => {
    if (patch((w) => ({ cotas: (w.cotas ?? []).filter((c) => c.id !== id) })))
      say(copy.cotas.say.tirada)
  }

  // ----- Corte (Vistas, só na tela) -----
  // Sair das Vistas (por qualquer caminho, também o Conferir do Inventor) tira o corte.
  useEffect(() => {
    if (tarefa === 'vistas') return
    setCorte(null)
    setNovidadeCorte(false)
  }, [tarefa])
  const tirarCorte = () => {
    if (!corte) return
    setCorte(null)
    setNovidadeCorte(false)
    say(copy.corte.say.tirado)
  }
  const pickCorte = () => {
    if (corte) {
      tirarCorte()
      return
    }
    if (tarefa !== 'vistas') pickTarefa('vistas')
    workshop.cancelGesture()
    setCorte({ eixo: EIXO_DA_VISTA[inv.vista] ?? 'z', t: 0.5, invertido: false })
    setNovidadeCorte(!corteUsado)
    say(corteUsado ? copy.corte.say.on : copy.corte.say.nova)
  }
  const fecharNovidadeCorte = () => {
    setCorteUsado(true)
    gravarUsada('corte')
    setNovidadeCorte(false)
  }
  const pickEixoCorte = (eixo: SceneSectionAxis) => {
    if (!corte || corte.eixo === eixo) return
    setCorte({ ...corte, eixo })
    say(copy.corte.say.eixo[eixo])
  }
  /** A régua: 0 a 100 (onde o plano passa, do começo ao fim do modelo no eixo). */
  const moverCorte = (valor: number) => {
    if (!corte || !Number.isFinite(valor)) return
    const t = Math.min(100, Math.max(0, Math.round(valor))) / 100
    if (t !== corte.t) setCorte({ ...corte, t })
  }
  const inverterCorte = () => {
    if (!corte) return
    setCorte({ ...corte, invertido: !corte.invertido })
    say(copy.corte.say.invertido)
  }

  // ----- Escala -----
  const pickEscala = (next: VisionarioEscala) => {
    if (patch(() => ({ escala: next }))) say(copy.escala.say.escala(visionarioMetros(next)))
  }
  const pickFator = (next: VisionarioFator) => {
    setFator(next)
    say(copy.escala.say.fator(copy.escala.fatores[String(next) as '1' | '1.5' | '2']))
  }
  /** Escala o modelo INTEIRO em volta do meio da base, num `run` (os triângulos não mudam). */
  const aplicarFator = () => {
    if (fator === 1) {
      say(copy.escala.say.semFator)
      return
    }
    const raizes = visionarioRaizes(editor.getState().content)
    if (!raizes.length) {
      say(copy.escala.say.vazio)
      return
    }
    const k = fator
    if (muda((source) => scaleSceneNodesOnBase(source, raizes, k))) {
      say(copy.escala.say.aplicado(copy.escala.fatores[String(k) as '1.5' | '2']))
      setFator(1)
    }
  }

  // ----- Testar: Pessoas -----
  /** Na aula, gravar a Proposta da parte junto (os testes apontam para critérios dela). */
  /** A Proposta de agora (com a da parte e os critérios do Arquiteto), calculada do documento. */
  const propostaDe = (source: MoldaSceneDocument) =>
    visionarioPropostaNaTela(source.visionario?.proposta, parte, source.arquiteto?.criterios)
  const registrar = () => {
    if (!topou || !podeParar) {
      say(copy.testar.pessoas.say.consentimento)
      return
    }
    const rotulo = visionarioLimpar(quem, VISIONARIO_WORK_LIMITS.quem)
    const entendeu = visionarioLimpar(fez)
    if (!rotulo || !entendeu) {
      say(copy.testar.pessoas.say.incompleto)
      return
    }
    if (testes.length >= VISIONARIO_WORK_LIMITS.testes) {
      say(copy.testar.pessoas.say.cheio)
      return
    }
    const pergunta = induz.length ? 'induz' : 'tarefa'
    const texto = visionarioLimpar(tarefaTexto)
    const qual = criterio
    const obstaculo = visionarioLimpar(barreira)
    const resultado = bate
    // A Proposta de agora vai junto (o teste aponta para critérios da parte ou das Decisões).
    const next = muda((source) => {
      const comProposta = visionarioComProposta(source, propostaDe(source))
      const antigos = comProposta.visionario?.testes ?? []
      const novo: VisionarioTeste = {
        id: visionarioNovoId('t', antigos),
        quem: rotulo,
        pergunta,
        texto,
        entendeu,
        bate: resultado,
        barreira: obstaculo,
        criterio: qual,
        em: new Date().toISOString(),
      }
      return patchSceneVisionarioWork(comProposta, { testes: [novo, ...antigos] })
    })
    if (!next) return
    // A próxima pessoa confirma de novo; a tarefa fica para repetir o mesmo teste.
    setTopou(false)
    setPodeParar(false)
    setQuem('')
    setFez('')
    setBarreira('')
    setBate('sim')
    say(copy.testar.pessoas.say.registrado)
  }
  const tirarTeste = (id: string) => {
    if (patch((w) => ({ testes: (w.testes ?? []).filter((t) => t.id !== id) })))
      say(copy.testar.pessoas.say.tirado)
  }
  /** A barreira de um teste vira o começo de uma decisão no diário do Arquiteto. */
  const virarDecisao = (id: string) => {
    const teste = testes.find((t) => t.id === id)
    if (!teste) return
    setPainel(null)
    const m = arq.mais
    m.setFormAberto(true)
    m.setViDecisao(`${teste.quem}: ${teste.barreira || teste.entendeu}`.slice(0, 160))
    m.setCriterioDaDecisao('')
    if (!m.decisoesAberto) m.abrirDecisoes()
    say(copy.testar.pessoas.say.virou)
  }

  // ----- Painéis -----
  const openPainel = (id: VisionarioPainelId) => {
    if (painel === id) {
      setPainel(null)
      return
    }
    inv.closePainel()
    if (arq.mais.decisoesAberto) arq.mais.fecharDecisoes()
    setPainel(id)
  }
  const closePainel = () => setPainel(null)

  // ----- Proposta -----
  /** Muda a Proposta num `run`; cada critério dela vira (ou continua) critério do Arquiteto. */
  const patchProposta = (fn: (p: VisionarioProposta) => VisionarioProposta) =>
    muda((source) => visionarioComProposta(source, fn(propostaDe(source))))
  const salvarCampo = (campo: 'objetivo' | 'publico', texto: string) => {
    if (parte) return
    const limpo = visionarioLimpar(texto)
    if (limpo === proposta[campo]) return
    if (patchProposta((p) => ({ ...p, [campo]: limpo }))) say(copy.proposta.say.guardada)
  }
  const addCriterio = (nome?: string) => {
    const texto = visionarioLimpar(nome ?? novoCriterio, VISIONARIO_WORK_LIMITS.nome)
    if (!texto) {
      say(copy.proposta.say.semTexto)
      return false
    }
    if (proposta.criterios.length >= VISIONARIO_WORK_LIMITS.criterios) {
      say(copy.proposta.say.cheia)
      return false
    }
    if (proposta.criterios.some((c) => c.nome.toLowerCase() === texto.toLowerCase())) return true
    // O MESMO id na Proposta e no Arquiteto (o jeito do Arquiteto: `k` + número, sem repetir).
    const doArquiteto = document.arquiteto?.criterios ?? []
    const id = visionarioNovoId('k', [...doArquiteto, ...proposta.criterios])
    const depois: VisionarioProposta = {
      ...proposta,
      criterios: [...proposta.criterios, { id, nome: texto, origem: 'meu' }],
    }
    if (visionarioCriteriosDepois(document, depois) > ARQUITETO_WORK_LIMITS.criterios) {
      say(copy.proposta.say.cheia)
      return false
    }
    const next = patchProposta((p) => ({
      ...p,
      criterios: [...p.criterios, { id, nome: texto, origem: 'meu' }],
    }))
    if (!next) return false
    if (nome === undefined) setNovoCriterio('')
    say(copy.proposta.say.guardada)
    return true
  }
  /** Tira o critério da pessoa da Proposta E do Arquiteto (os votos nele saem juntos). */
  const tirarCriterio = (id: string) => {
    if (muda((source) => visionarioSemCriterio(source, propostaDe(source), id)))
      say(copy.proposta.say.guardada)
  }
  const addItem = (lado: 'primeira' | 'fora') => {
    const texto = visionarioLimpar(novoItem)
    if (!texto) {
      say(copy.proposta.say.semTexto)
      return
    }
    if (proposta.primeira.length + proposta.fora.length >= VISIONARIO_WORK_LIMITS.versao) {
      say(copy.proposta.say.cheia)
      return
    }
    const next = patchProposta((p) => {
      const todos = [...p.primeira, ...p.fora]
      const item = { id: visionarioNovoId('i', todos), texto }
      return { ...p, [lado]: [...p[lado], item] }
    })
    if (!next) return
    setNovoItem('')
    say(copy.proposta.say.guardada)
  }
  const trocarItem = (id: string) => {
    patchProposta((p) => {
      const naPrimeira = p.primeira.find((i) => i.id === id)
      const naFora = p.fora.find((i) => i.id === id)
      if (naPrimeira)
        return {
          ...p,
          primeira: p.primeira.filter((i) => i.id !== id),
          fora: [...p.fora, naPrimeira],
        }
      if (naFora)
        return { ...p, fora: p.fora.filter((i) => i.id !== id), primeira: [...p.primeira, naFora] }
      return p
    })
  }
  const tirarItem = (id: string) => {
    patchProposta((p) => ({
      ...p,
      primeira: p.primeira.filter((i) => i.id !== id),
      fora: p.fora.filter((i) => i.id !== id),
    }))
  }

  // ----- Marcos (as contas são do núcleo, comuns ao Pinta; cada ação = um `run`) -----
  const addMarco = () => {
    const nome = marcoNome
    if (!visionarioLimpar(nome)) {
      say(copy.marcos.say.semNome)
      return
    }
    if (marcos.length >= VISIONARIO_WORK_LIMITS.marcos) {
      say(copy.marcos.say.cheios)
      return
    }
    const estimativa = marcoEstimativa
    const next = patch(
      (w) => visionarioNovoMarco(w, nome, estimativa, visionarioNovoId('m', w.marcos ?? [])) ?? {},
    )
    if (!next) return
    setMarcoNome('')
    setMarcoEstimativa(1)
    say(copy.marcos.say.guardado)
  }
  /** Começar, Terminar (o real nasce igual à estimativa) ou Reabrir. */
  const avancarMarco = (id: string) => {
    const next = patch((w) => visionarioAvancarMarco(w, id) ?? {})
    const depois = next?.visionario?.marcos?.find((m) => m.id === id)
    // O nome do marco é da pessoa: a frase vai como `own` (nunca ao Ouvir).
    if (depois) say(copy.marcos.say.avancou(depois.nome, depois.estado), true)
  }
  /** O que o marco feito levou de verdade, um encontro a mais ou a menos. */
  const ajustarReal = (id: string, passo: 1 | -1) => {
    if (patch((w) => visionarioAjustarReal(w, id, passo) ?? {})) say(copy.marcos.say.real)
  }
  const abrirRenegociar = (id: string) => {
    if (renegociando === id) {
      setRenegociando(null)
      return
    }
    const marco = marcos.find((m) => m.id === id)
    if (!marco) return
    setRenegociando(id)
    setNovaEstimativa(Math.min(20, marco.estimativa + 1))
    setRecado('')
  }
  /** Renegociar pede o recado para quem depende da entrega. */
  const guardarRenegociacao = (id: string) => {
    if (!visionarioLimpar(recado)) {
      say(copy.marcos.say.semRecado)
      return
    }
    const texto = recado
    const estimativa = novaEstimativa
    if (!patch((w) => visionarioRenegociarMarco(w, id, estimativa, texto) ?? {})) return
    setRenegociando(null)
    setRecado('')
    say(copy.marcos.say.renegociado)
  }

  // ----- Apoios: "O que eu quero aprender" -----
  const addAprender = () => {
    const texto = aprenderTexto
    const limpo = visionarioLimpar(texto)
    if (!limpo) {
      say(copy.proposta.say.semTexto)
      return
    }
    if (aprender.some((item) => item.texto.toLowerCase() === limpo.toLowerCase())) {
      setAprenderTexto('')
      say(copy.apoios.say.jaAnotado)
      return
    }
    if (aprender.length >= VISIONARIO_WORK_LIMITS.aprender) {
      say(copy.apoios.say.aprenderCheio)
      return
    }
    const next = patch(
      (w) => visionarioNovoAprender(w, texto, visionarioNovoId('a', w.aprender ?? [])) ?? {},
    )
    if (!next) return
    setAprenderTexto('')
    say(copy.apoios.say.anotado)
  }
  const tirarAprender = (id: string) => {
    if (patch((w) => visionarioSemAprender(w, id) ?? {})) say(copy.apoios.say.aprenderTirado)
  }

  // ----- Entrega: créditos (as referências do Arquiteto), licença, o que mudei, limites -----
  const referencias = document.arquiteto?.referencias ?? []
  const licencaDe = (id: string, tipo: ArquitetoReferenciaTipo): VisionarioLicenca =>
    work?.licencas?.[id] ?? (tipo === 'mim' ? 'minha' : 'naosei')
  const addCredito = () => {
    const nome = visionarioLimpar(credNome, VISIONARIO_WORK_LIMITS.nome)
    if (!nome) {
      say(copy.entrega.say.semNome)
      return
    }
    if (referencias.length >= VISIONARIO_WORK_LIMITS.referencias) {
      say(copy.entrega.say.cheio)
      return
    }
    const tipo = credTipo
    const como = visionarioLimpar(credComo)
    // A referência (Arquiteto) e o "o que mudei" (Visionário) entram no MESMO `run`.
    const next = muda((source) => {
      const antigas = source.arquiteto?.referencias ?? []
      const id = visionarioNovoId('f', antigas)
      const comRef = patchSceneArquitetoWork(source, {
        referencias: [...antigas, { id, nome, tipo, como: '' }],
      })
      if (!como) return comRef
      return patchSceneVisionarioWork(comRef, {
        mudei: { ...(comRef.visionario?.mudei ?? {}), [id]: como },
      })
    })
    if (!next) return
    setCredNome('')
    setCredComo('')
    say(copy.entrega.say.credito)
  }
  const tirarCredito = (id: string) => {
    const next = muda((source) => {
      const semRef = patchSceneArquitetoWork(source, {
        referencias: (source.arquiteto?.referencias ?? []).filter((r) => r.id !== id),
      })
      const v = semRef.visionario
      if (!v?.licencas?.[id] && !v?.mudei?.[id]) return semRef
      const { [id]: _l, ...licencas } = v.licencas ?? {}
      const { [id]: _m, ...mudei } = v.mudei ?? {}
      return patchSceneVisionarioWork(semRef, { licencas, mudei })
    })
    if (next) say(copy.entrega.say.tirado)
  }
  const mudarLicenca = (id: string, licenca: VisionarioLicenca) => {
    if (patch((w) => ({ licencas: { ...(w.licencas ?? {}), [id]: licenca } })))
      say(copy.entrega.say.licenca)
  }
  const salvarMudei = (id: string, texto: string) => {
    const limpo = visionarioLimpar(texto)
    if (limpo === (work?.mudei?.[id] ?? '')) return
    const next = patch((w) => {
      const { [id]: _velho, ...resto } = w.mudei ?? {}
      return { mudei: limpo ? { ...resto, [id]: limpo } : resto }
    })
    if (next) say(copy.entrega.say.mudei)
  }
  const addLimite = () => {
    const texto = visionarioLimpar(novoLimite)
    if (!texto) {
      say(copy.proposta.say.semTexto)
      return
    }
    if ((work?.limites ?? []).length >= VISIONARIO_WORK_LIMITS.limites) {
      say(copy.entrega.say.cheio)
      return
    }
    const next = patch((w) => {
      const antigos = w.limites ?? []
      return { limites: [...antigos, { id: visionarioNovoId('l', antigos), texto }] }
    })
    if (!next) return
    setNovoLimite('')
    say(copy.entrega.say.limite)
  }
  const tirarLimite = (id: string) => {
    if (patch((w) => ({ limites: (w.limites ?? []).filter((l) => l.id !== id) })))
      say(copy.entrega.say.tirado)
  }

  // ----- Apoios: estudos numa cópia e desafios -----
  /** Abre um estudo: o modelo de agora fica guardado numa versão e o estudo mexe à vontade. */
  const abrirEstudo = (id: VisionarioEstudoId): boolean => {
    if (aula.naAula) return false
    const nome = copy.apoios.estudos[id].nome
    const versao = novoIdDeVersao()
    let cheia = false
    const next = muda((source) => {
      const saved = saveSceneVersion(source, {
        name: copy.estudo.nomeVersao(nome),
        now: Date.now(),
        id: versao,
      })
      if (!saved) {
        cheia = true
        return source
      }
      return saved
    })
    if (cheia || !next) {
      say(copy.estudo.say.falhou)
      return false
    }
    setEstudo({ id, versao, cotas: next.visionario?.cotas ?? [] })
    setPainel(null)
    pickTarefa(TAREFA_DO_ESTUDO[id])
    say(copy.estudo.say.aberto(nome))
    return true
  }
  /** "Voltar ao modelo": o que mudou no estudo sai, num passo de desfazer. */
  const voltarDoEstudo = () => {
    if (!estudo) return
    const { versao, cotas: cotasDeAntes } = estudo
    let sumiu = false
    muda((source) => {
      if (!(source.versions ?? []).some((v) => v.id === versao)) {
        sumiu = true
        return source
      }
      const restaurado =
        restoreSceneVersion(source, versao, { now: Date.now(), newId: novoIdDeVersao() }) ?? source
      // As cotas do estudo saem junto (moram no trabalho, fora da versão), no MESMO passo.
      return patchSceneVisionarioWork(restaurado, { cotas: cotasDeAntes })
    }, 'clear')
    setEstudo(null)
    say(sumiu ? copy.estudo.say.sumiu : copy.estudo.say.voltou)
  }
  /**
   * "Experimentar num estudo" do cartão das Cotas: a novidade fica vista e o estudo `cotas` abre
   * numa cópia, no Montar com as Cotas ligadas. Na aula não há estudo.
   */
  const experimentarCotas = () => {
    if (aula.naAula || estudo) return
    marcarCotasUsadas()
    setNovidade(false)
    if (abrirEstudo('cotas')) setCotasOn(true)
  }
  const desafio = (texto: string) => {
    if (addCriterio(texto)) say(copy.apoios.say.desafio)
  }

  // ----- teclado -----
  /** Esc fecha a carta das cotas (ou do Corte) e o painel deste hook. */
  const onKey = (event: { key: string }) => {
    if (event.key !== 'Escape') return false
    if (novidade) {
      fecharNovidade()
      return true
    }
    if (novidadeCorte) {
      fecharNovidadeCorte()
      return true
    }
    if (painel) {
      setPainel(null)
      return true
    }
    return false
  }
  /**
   * K abre as Cotas e C liga ou tira o Corte (as letras do dicionário comum,
   * `MOLDA_TOOL_NAMES.dimensions` e `.section`). Com Ctrl/Cmd/Alt nada muda (Ctrl+C segue copiar).
   */
  const onTecla = (event: {
    key: string
    ctrlKey: boolean
    metaKey: boolean
    altKey: boolean
    target: EventTarget | null
  }) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return false
    const key = event.key.toLowerCase()
    if (key === copy.corte.tecla.toLowerCase()) {
      pickCorte()
      return true
    }
    if (key !== copy.cotas.tecla.toLowerCase()) return false
    pickCotas()
    return true
  }

  return {
    tarefa,
    aba,
    abas,
    pessoasLiberada,
    projecao,
    /** A Cônica de verdade (câmera em perspectiva) só nas Vistas; o resto segue ortográfico. */
    projection:
      tarefa === 'vistas' && projecao === 'conica'
        ? ('perspective' as const)
        : ('orthographic' as const),
    cartao: visionarioCartaoAtual(inv.vista, projecao),
    /** O Corte que vai ao palco: só nas Vistas e com a tela do Visionário ativa. */
    section: active && tarefa === 'vistas' ? corte : null,
    corte,
    corteUsado,
    novidadeCorte,
    isolar,
    isolation,
    prever,
    fator,
    painel,
    escala,
    proposta,
    daParte: !!parte,
    pieceId,
    numeros,
    pivoMetros,
    medidas,
    crescer,
    cotas,
    cotasOn,
    cotasUsadas,
    novidade,
    custo,
    metas,
    testes,
    resumo,
    induz,
    dica,
    estudo,
    /** Dá para abrir um estudo agora (fora da aula e sem outro aberto). */
    podeEstudar: !aula.naAula && !estudo,
    marcos,
    folga,
    renegociando,
    aprender,
    referencias,
    licencaDe,
    nomeDe,
    // formulários
    tarefaTexto,
    setTarefaTexto,
    topou,
    setTopou,
    podeParar,
    setPodeParar,
    quem,
    setQuem,
    fez,
    setFez,
    bate,
    setBate,
    barreira,
    setBarreira,
    criterio,
    setCriterio,
    novoCriterio,
    setNovoCriterio,
    novoItem,
    setNovoItem,
    credNome,
    setCredNome,
    credTipo,
    setCredTipo,
    credComo,
    setCredComo,
    novoLimite,
    setNovoLimite,
    marcoNome,
    setMarcoNome,
    marcoEstimativa,
    setMarcoEstimativa,
    novaEstimativa,
    setNovaEstimativa,
    recado,
    setRecado,
    aprenderTexto,
    setAprenderTexto,
    // ações
    pickTarefa,
    pickAba,
    pickProjecao,
    toggleIsolar,
    togglePrever,
    pickCotas,
    fecharNovidade,
    pickCorte,
    fecharNovidadeCorte,
    pickEixoCorte,
    moverCorte,
    inverterCorte,
    tirarCorte,
    cotar,
    tirarCota,
    pickEscala,
    pickFator,
    aplicarFator,
    registrar,
    tirarTeste,
    virarDecisao,
    openPainel,
    closePainel,
    salvarCampo,
    addCriterio: () => void addCriterio(),
    tirarCriterio,
    addItem,
    trocarItem,
    tirarItem,
    addCredito,
    tirarCredito,
    mudarLicenca,
    salvarMudei,
    addLimite,
    tirarLimite,
    addMarco,
    avancarMarco,
    ajustarReal,
    abrirRenegociar,
    guardarRenegociacao,
    addAprender,
    tirarAprender,
    abrirEstudo: (id: VisionarioEstudoId) => void abrirEstudo(id),
    experimentarCotas,
    voltarDoEstudo,
    desafio,
    toggleDica: () => setDica((antes) => !antes),
    onKey,
    onTecla,
  }
}

export type VisionarioScene = ReturnType<typeof useVisionarioScene>
