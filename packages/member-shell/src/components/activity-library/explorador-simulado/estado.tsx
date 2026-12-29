'use client'

import type {
  ActivityPlayerView,
  SubmitActivityInteractionsCommand,
} from '@sistemazero/core/activity-attempts'
import type {
  ActivityCheckMethod,
  ActivityEstimateBand,
  ActivityInteractionSupport,
  ActivitySkipReason,
} from '@sistemazero/core/activity-interactions'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type ActivityPlayerApi, ActivityRequestError } from '../activity-player-api'
import {
  type ApoioDaQuestao,
  calculadorasGuardadas,
  conferidasGuardadas,
  consultadasGuardadas,
  corrigir,
  EXPLICACAO_VAZIA,
  EXPLICADA,
  type Explicacao,
  escolhasGuardadas,
  estadoDaResposta,
  estimativasGuardadas,
  explicacaoFeita,
  explicacoesGuardadas,
  lotesDaEntrega,
  type MedidasDoSimulado,
  type MedidorDoSimulado,
  marcadasGuardadas,
  medidorDoSimulado,
  mesmoEstado,
  metodosGuardados,
  motivosGuardados,
  provaEncerrada,
  type Questao,
  relogioGuardado,
  riscadasGuardadas,
  type Simulado,
  trechoQueTerminaEm,
} from './modelo'
import type { AcharOutraProva } from './outra-prova'
import type { NivelDoJogo } from './treino-computacao'
import { niveisDoTreino } from './treino-matematica'

/**
 * O estado e o servidor do simulado, comuns às cascas do Explorador, do Construtor, do Inventor e
 * do Arquiteto:
 * as telas, a questão, as respostas (escolha, número ou explicação), as puladas, as marcadas (a
 * bandeirinha do Construtor, o "vou verificar" do Inventor), o "conferi" e o relógio à vista (só o
 * Inventor), as pausas, a medição, a fila do `save`, a entrega e a correção. A casca só desenha e
 * escolhe as falas.
 *
 * - Cada toque é salvo (`save`, sem resultado). Entregar envia (`submit`) todas as questões num
 *   pedido só, com a resposta ou com o branco, e encerra (`complete`). O servidor só devolve a certa e o caminho
 *   (`assessmentReview`) com a prova encerrada.
 * - "Pular" é só do aparelho: as puladas e a última questão vista ficam no `localStorage`
 *   (`sz-simulado-<faixa>:<tentativa>`) para voltar outro dia na mesma questão. Sem esse registro
 *   (outro aparelho), pulada e sem resposta são a mesma coisa e a tela abre na primeira questão
 *   sem resposta.
 * - A bandeirinha (`comBandeira`) vai em `support.flagged` de todo `save`/`submit` da questão e
 *   volta do `support` da view ao reabrir. No Inventor (`comConferi`), "conferi" vai em
 *   `support.checked` e "vou verificar" em `support.flagged`, exclusivos e só com resposta; mudar
 *   uma resposta conferida tira o "conferi". Com `comRelogio`, a questão que esteve na tela com o
 *   relógio à vista leva `support.clockShown: true`; a escolha de mostrar fica no aparelho.
 * - No Arquiteto, o "conferi" leva o método (`comMetodo`: `support.checkMethod` junto de
 *   `checked: true`), cada questão de escolha leva a lista inteira das riscadas (`comRiscar`:
 *   `support.struck`) e, com `duasVoltas`, o fim da primeira volta com pendentes (sem resposta ou
 *   para verificar) abre a tela `volta`; a segunda volta passa só pelas pendentes, na ordem. A
 *   volta e o tempo de cada trecho no fim da primeira volta ficam no aparelho.
 * - No Visionário (`comVisionario`), o apoio leva também a faixa estimada (`estimate`, vale a mais
 *   nova: trocar de faixa pode, tirar não), a folha de consulta aberta com a questão na tela
 *   (`consulted`, uma vez `true`, fica) e por que pulou (`skipReason`, vale o mais novo). "Parar
 *   por hoje" guarda a questão seguinte no aparelho e sai: a volta abre no trecho seguinte.
 * - O aparelho mede, por questão, o tempo com a tela da questão aberta e a página visível (cada
 *   trecho seguido vale até 10 min) e quantas vezes ela pediu a leitura; os acumulados vão no
 *   `support` de cada `save`/`submit` e ficam no `localStorage` junto das puladas.
 */

export type FaixaDoSimulado =
  | 'explorador'
  | 'construtor'
  | 'inventor'
  | 'arquiteto'
  | 'visionario'
  | 'realizador'
/** O que a criança diz da resposta (Inventor): já conferiu ou é uma hipótese a verificar. */
export type Confianca = 'conferi' | 'verificar'
export type SimuladoApi = Pick<
  ActivityPlayerApi,
  'get' | 'interact' | 'submitAll' | 'complete' | 'pause' | 'resume'
>
/**
 * A posição (`chaveDoTreino`: o jogo escrito na questão, a missão ou a aula) → o endereço do jogo. O
 * host acha as bibliotecas da faixa.
 */
export type TreinosDoSimulado = Readonly<Record<number, string>>

export type Tela = 'inicio' | 'questao' | 'pausa' | 'revisar' | 'volta' | 'resultado' | 'correcao'
const ABERTAS = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/** O que o Zappy diz em cada momento (cada casca tem o seu jeito). */
export type FalasDoSimulado = Readonly<{
  inicio: string
  questao: (i: number) => string
  /** Tocou uma alternativa (a questão de número não fala a cada tecla). */
  marcado: string
  pulou: string
  pausa: (trecho: number) => string
  /** Chegou ao fim das questões (ou abriu com todas respondidas). */
  todas: (total: number) => string
  /** Abriu as questões (o plano) por um botão. */
  irRevisar: (total: number) => string
  /** Pediu para entregar com questão sem resposta ou marcada para revisar. */
  confirmar: (faltam: number, marcadas: number) => string
  entregando: string
  entregue: string
  naoEntregou: string
  resultado: string
  acertou: (k: number) => string
  vamosVer: (k: number) => string
  bandeira: (ligada: boolean) => string
  /** Inventor: "conferi", "vou verificar" ou tirou a marca (null). */
  confianca?: (marca: Confianca | null) => string
  /** Inventor: tocou "Conferi" ou "Vou verificar" sem resposta. */
  semResposta?: string
  /** Inventor: mudou uma resposta conferida (o "conferi" sai). */
  tirouConferi?: string
  /** Inventor: mostrou ou escondeu o tempo. */
  tempo?: (ligado: boolean) => string
  /** Arquiteto: escolheu como conferiu (o nome do método) ou tirou a marca (null). */
  metodo?: (nome: ActivityCheckMethod | null) => string
  /** Arquiteto: riscou (ou desfez o risco de) uma alternativa. */
  riscou?: (letra: string, riscada: boolean) => string
  /** Arquiteto: fim da primeira volta com pendentes, e o fim da segunda volta. */
  primeiraVolta?: string
  fimDaSegundaVolta?: string
}>

export type PropsDoSimulado = Readonly<{
  initial: ActivityPlayerView
  api: SimuladoApi
  /** Depois de guardar e pausar: voltar para a biblioteca (ou a trilha). */
  onSair: () => void
  /** Abrir já na questão (a ficha mostrou a abertura e a criança tocou Começar ou Continuar). */
  pularAbertura?: boolean
  /** Os jogos para treinar, lidos uma vez quando o resultado aparece; sem eles, o botão some. */
  /**
   * A prova de Educação financeira treina nas missões dela (`financas`) e a de Computação, nos jogos
   * de Computação da faixa (`computacao`), não no jogo da aula.
   */
  treinos?: (
    prova: Readonly<{
      financas: boolean
      computacao?: boolean
      /** Matemática: os níveis dos jogos que a correção oferece. */
      niveis?: readonly NivelDoJogo[]
    }>,
  ) => Promise<TreinosDoSimulado>
  abrirTreino?: (href: string) => void
  /** Fazer de novo, ou outra forma da mesma atividade: procurada quando o resultado aparece. */
  outraProva?: AcharOutraProva
  /** O relógio da medição, em milissegundos (`performance.now`); os testes passam um falso. */
  relogio?: () => number
}>

// ── O que fica no aparelho ────────────────────────────────────────────────────────────────

/**
 * A questão, as puladas, o acumulado de cada questão (milissegundos na tela e leituras) e, no
 * Inventor, se o tempo está à vista.
 */
type Guardado = {
  q: number
  puladas: number[]
  tempo?: boolean
  /** Arquiteto: a segunda volta começou. */
  volta?: 2
  /** Arquiteto: o tempo de cada trecho (ms) no fim da primeira volta; null = ainda não acabou. */
  trechos?: (number | null)[]
} & Partial<MedidasDoSimulado>
type NoAparelho = Pick<Guardado, 'q' | 'puladas' | 'tempo' | 'volta' | 'trechos'>
const chaveDoAparelho = (faixa: FaixaDoSimulado, attemptId: string) =>
  `sz-simulado-${faixa}:${attemptId}`
const numeros = (valor: unknown) =>
  Array.isArray(valor)
    ? valor.map((n) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0))
    : undefined
function lerDoAparelho(chave: string): Guardado | null {
  try {
    const bruto = globalThis.localStorage?.getItem(chave)
    const valor = bruto ? (JSON.parse(bruto) as Partial<Guardado>) : null
    if (!valor || typeof valor.q !== 'number' || !Array.isArray(valor.puladas)) return null
    const ms = numeros(valor.ms)
    const leituras = numeros(valor.leituras)
    return {
      q: valor.q,
      puladas: valor.puladas.filter((n) => typeof n === 'number'),
      ...(valor.tempo === true ? { tempo: true } : {}),
      ...(valor.volta === 2 ? { volta: 2 as const } : {}),
      ...(Array.isArray(valor.trechos)
        ? {
            trechos: valor.trechos.map((n) =>
              typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null,
            ),
          }
        : {}),
      ...(ms ? { ms } : {}),
      ...(leituras ? { leituras } : {}),
    }
  } catch {
    return null
  }
}

/**
 * O acumulado de partida: o maior entre o do aparelho e o que o servidor já guardou (outro
 * aparelho, ou o armazenamento apagado), para o tempo e as leituras continuarem somando.
 */
function medidasDePartida(
  simulado: Simulado,
  view: ActivityPlayerView,
  guardado: Guardado | null,
): MedidasDoSimulado {
  const apoio = simulado.questoes.map(
    (questao) => view.interactions?.find((item) => item.stepId === questao.stepId)?.support,
  )
  return {
    ms: apoio.map((s, i) => Math.max(guardado?.ms?.[i] ?? 0, (s?.activeSeconds ?? 0) * 1000)),
    leituras: apoio.map((s, i) => Math.max(guardado?.leituras?.[i] ?? 0, s?.readAloud ?? 0)),
  }
}
const agoraDoAparelho = () => globalThis.performance?.now() ?? Date.now()
/** Grava a questão e as puladas de agora com o acumulado do medidor (fecha a conta até aqui). */
function guardarMedidas(chave: string, base: NoAparelho | null, medidor: MedidorDoSimulado) {
  if (base) guardarNoAparelho(chave, { ...base, ...medidor.medidas() })
}
function guardarNoAparelho(chave: string, valor: Guardado | null) {
  try {
    if (valor) globalThis.localStorage?.setItem(chave, JSON.stringify(valor))
    else globalThis.localStorage?.removeItem(chave)
  } catch {
    // Sem armazenamento (modo privado): só perde as puladas ao sair.
  }
}

type Inicio = {
  tela: Tela
  q: number
  resp: (string | null)[]
  puladas: ReadonlySet<number>
  pausas: readonly number[]
  fala: string
}

function estadoInicial(
  simulado: Simulado,
  view: ActivityPlayerView,
  pularAbertura: boolean,
  chave: string,
  falas: FalasDoSimulado,
): Inicio {
  const total = simulado.questoes.length
  const resp = escolhasGuardadas(simulado, view)
  if (provaEncerrada(view))
    return {
      tela: 'resultado',
      q: 0,
      resp,
      puladas: new Set(),
      pausas: [],
      fala: falas.resultado,
    }
  const guardado = lerDoAparelho(chave)
  const puladas = new Set((guardado?.puladas ?? []).filter((n) => n >= 0 && n < total && !resp[n]))
  const comecou = resp.some(Boolean) || guardado !== null
  if (!comecou && !pularAbertura)
    return { tela: 'inicio', q: 0, resp, puladas, pausas: [], fala: falas.inicio }
  const salva = guardado && guardado.q >= 0 && guardado.q < total ? guardado.q : null
  const q = salva ?? resp.findIndex((r) => !r)
  if (q < 0)
    return {
      tela: 'revisar',
      q: total - 1,
      resp,
      puladas,
      pausas: simulado.trechos.map((_, i) => i),
      fala: falas.todas(total),
    }
  // As pausas dos trechos que já ficaram para trás não voltam.
  const pausas = simulado.trechos.flatMap((t, i) =>
    i < simulado.trechos.length - 1 && t.fim < q ? [i] : [],
  )
  return { tela: 'questao', q, resp, puladas, pausas, fala: falas.questao(q) }
}

// ── O estado ──────────────────────────────────────────────────────────────────────────────

export function useSimulado({
  initial,
  api,
  onSair,
  pularAbertura = false,
  treinos,
  relogio,
  simulado,
  faixa,
  falas,
  comBandeira,
  comConferi = false,
  comRelogio = false,
  comMetodo = false,
  comRiscar = false,
  comVisionario = false,
  comCalculadora = false,
  duasVoltas,
}: PropsDoSimulado &
  Readonly<{
    simulado: Simulado
    faixa: FaixaDoSimulado
    falas: FalasDoSimulado
    /** Guardar a bandeirinha (`support.flagged`) em cada envio. */
    comBandeira: boolean
    /** Inventor: o "conferi" (`support.checked`), exclusivo com a bandeirinha ("vou verificar"). */
    comConferi?: boolean
    /** Inventor: o relógio escondido que a criança pode mostrar (`support.clockShown`). */
    comRelogio?: boolean
    /** Arquiteto: o "conferi" diz como (`support.checkMethod`); pede `comConferi`. */
    comMetodo?: boolean
    /** Arquiteto: riscar alternativas (`support.struck`, a lista inteira). */
    comRiscar?: boolean
    /** Visionário: a estimativa, a consulta e o motivo de pular no apoio de cada resposta. */
    comVisionario?: boolean
    /** Realizador: o "=" da calculadora com a questão na tela vai no apoio (`calculator`). */
    comCalculadora?: boolean
    /** Arquiteto: a estratégia de agora é a de duas voltas? (lida a cada fim de volta). */
    duasVoltas?: () => boolean
  }>) {
  const attemptId = initial.attempt.id
  const chave = chaveDoAparelho(faixa, attemptId)
  const total = simulado.questoes.length
  const ultima = total - 1
  const [inicio] = useState(() => estadoInicial(simulado, initial, pularAbertura, chave, falas))
  const view = useRef(initial)
  const [encerrada, setEncerrada] = useState<ActivityPlayerView | null>(
    provaEncerrada(initial) ? initial : null,
  )
  const [tela, setTela] = useState<Tela>(inicio.tela)
  const [q, setQ] = useState(inicio.q)
  const [resp, setResp] = useState(inicio.resp)
  const respRef = useRef(inicio.resp)
  const [marcadas, setMarcadas] = useState(() =>
    comBandeira ? marcadasGuardadas(simulado, initial) : simulado.questoes.map(() => false),
  )
  const marcadasRef = useRef(marcadas)
  const [conferidas, setConferidas] = useState(() =>
    comConferi ? conferidasGuardadas(simulado, initial) : simulado.questoes.map(() => false),
  )
  const conferidasRef = useRef(conferidas)
  const [metodos, setMetodos] = useState(() =>
    comMetodo ? metodosGuardados(simulado, initial) : simulado.questoes.map(() => null),
  )
  const metodosRef = useRef<(ActivityCheckMethod | null)[]>(metodos)
  const [riscadas, setRiscadas] = useState(() =>
    comRiscar ? riscadasGuardadas(simulado, initial) : simulado.questoes.map(() => []),
  )
  const riscadasRef = useRef<string[][]>(riscadas)
  const [estimativas, setEstimativas] = useState(() =>
    comVisionario ? estimativasGuardadas(simulado, initial) : simulado.questoes.map(() => null),
  )
  const estimativasRef = useRef<(ActivityEstimateBand | null)[]>(estimativas)
  const [consultadas, setConsultadas] = useState(() =>
    comVisionario ? consultadasGuardadas(simulado, initial) : simulado.questoes.map(() => false),
  )
  const consultadasRef = useRef<boolean[]>(consultadas)
  const [motivos, setMotivos] = useState(() =>
    comVisionario ? motivosGuardados(simulado, initial) : simulado.questoes.map(() => null),
  )
  const motivosRef = useRef<(ActivitySkipReason | null)[]>(motivos)
  const [calculadoras, setCalculadoras] = useState(() =>
    comCalculadora ? calculadorasGuardadas(simulado, initial) : simulado.questoes.map(() => false),
  )
  const calculadorasRef = useRef<boolean[]>(calculadoras)
  const [volta, setVolta] = useState<1 | 2>(() =>
    !provaEncerrada(initial) && lerDoAparelho(chave)?.volta === 2 ? 2 : 1,
  )
  /** O tempo de cada trecho no fim da primeira volta (ms), para a pausa e o resultado. */
  const [tempoDosTrechos, setTempoDosTrechos] = useState<(number | null)[]>(() => {
    const guardados = provaEncerrada(initial) ? undefined : lerDoAparelho(chave)?.trechos
    return simulado.trechos.map((_, t) => guardados?.[t] ?? null)
  })
  const [explicacoes, setExplicacoes] = useState(() => explicacoesGuardadas(simulado, initial))
  const explicacoesRef = useRef(explicacoes)
  const [tempoAVista, setTempoAVista] = useState(
    () => comRelogio && !provaEncerrada(initial) && lerDoAparelho(chave)?.tempo === true,
  )
  /** As questões que já estiveram na tela com o relógio à vista (vai em `clockShown`). */
  const relogioVisto = useRef<boolean[]>(relogioGuardado(simulado, initial))
  const [puladas, setPuladas] = useState(inicio.puladas)
  const [pausas, setPausas] = useState(inicio.pausas)
  const [confirmar, setConfirmar] = useState(false)
  const [fala, setFala] = useState(inicio.fala)
  const [aviso, setAviso] = useState<string | null>(null)
  /** A prova já foi entregue em outra tela: esta oferece seguir de lá. */
  const [emOutroLugar, setEmOutroLugar] = useState(false)
  const [entrega, setEntrega] = useState<{ enviando: boolean; erro: string | null }>({
    enviando: false,
    erro: null,
  })
  const [saindo, setSaindo] = useState(false)
  const [treino, setTreino] = useState<TreinosDoSimulado | null>(null)
  const fila = useRef<Promise<void>>(Promise.resolve())
  const naoGuardadas = useRef(new Set<number>())
  const operacao = useRef<{
    chave: string
    id: string
    support: ActivityInteractionSupport
  } | null>(null)
  const entregaPedida = useRef<{
    chave: string
    comando: SubmitActivityInteractionsCommand
  } | null>(null)
  const relogioAtual = useRef(relogio ?? agoraDoAparelho)
  relogioAtual.current = relogio ?? agoraDoAparelho
  const [medidor] = useState(() =>
    medidorDoSimulado(
      total,
      () => relogioAtual.current(),
      medidasDePartida(simulado, initial, provaEncerrada(initial) ? null : lerDoAparelho(chave)),
    ),
  )
  /** A questão e as puladas como foram gravadas por último (null antes da primeira questão). */
  const noAparelho = useRef<NoAparelho | null>(null)
  const pediuTreinos = useRef(false)
  const montado = useRef(true)

  useEffect(
    () => () => {
      montado.current = false
    },
    [],
  )

  // A questão, as puladas e o acumulado ficam no aparelho para voltar outro dia no mesmo lugar.
  useEffect(() => {
    if (encerrada || tela === 'inicio') return
    noAparelho.current = {
      q,
      puladas: [...puladas],
      ...(tempoAVista ? { tempo: true } : {}),
      ...(volta === 2 ? { volta: 2 as const } : {}),
      ...(tempoDosTrechos.some((n) => n !== null) ? { trechos: [...tempoDosTrechos] } : {}),
    }
    guardarMedidas(chave, noAparelho.current, medidor)
  }, [chave, encerrada, tela, q, puladas, medidor, tempoAVista, volta, tempoDosTrechos])

  // O tempo da questão: só com a TELA DA QUESTÃO aberta e a página visível. Pausa, as questões,
  // resultado e correção não contam; esconder a página fecha a conta (e grava o acumulado).
  const naQuestao = tela === 'questao' && !encerrada ? q : null
  // O relógio à vista com a questão na tela: a questão leva `clockShown` no próximo envio.
  if (comRelogio && tempoAVista && naQuestao !== null) relogioVisto.current[naQuestao] = true
  useEffect(() => {
    if (naQuestao === null) return
    const doc = globalThis.document
    const visivel = () => !doc || doc.visibilityState === 'visible'
    if (visivel()) medidor.abrir(naQuestao)
    const mudou = () => {
      if (visivel()) medidor.abrir(naQuestao)
      else {
        medidor.fechar()
        guardarMedidas(chave, noAparelho.current, medidor)
      }
    }
    doc?.addEventListener('visibilitychange', mudou)
    return () => {
      doc?.removeEventListener('visibilitychange', mudou)
      medidor.fechar()
      guardarMedidas(chave, noAparelho.current, medidor)
    }
  }, [naQuestao, medidor, chave])

  const correcao = useMemo(
    () => (encerrada ? corrigir(simulado, encerrada) : null),
    [simulado, encerrada],
  )

  // Os jogos para treinar: uma leitura só, quando o resultado aparece.
  useEffect(() => {
    if (!correcao || !treinos || pediuTreinos.current) return
    pediuTreinos.current = true
    const financas = correcao.some((c) => c.missao !== undefined)
    treinos({
      financas,
      ...(simulado.materia === 'computacao'
        ? { computacao: true }
        : financas
          ? {}
          : { niveis: niveisDoTreino(correcao) }),
    })
      .then((achados) => {
        if (montado.current) setTreino(achados)
      })
      .catch(() => {
        if (montado.current) setTreino({})
      })
  }, [correcao, treinos, simulado.materia])

  // ── Servidor ──
  const riscaEm = (index: number) => comRiscar && simulado.questoes[index]?.tipo === 'escolha'
  /**
   * As marcas de agora (bandeirinha, "conferi", relógio visto; no Arquiteto, o método e as
   * riscadas; no Visionário, a estimativa, a consulta e o motivo de pular), só as que a casca
   * guarda.
   */
  function marcasDe(index: number) {
    const metodo = comMetodo ? metodosRef.current[index] : null
    const estimativa = comVisionario ? (estimativasRef.current[index] ?? null) : null
    const motivo = comVisionario ? (motivosRef.current[index] ?? null) : null
    return {
      ...(estimativa !== null ? { estimate: estimativa } : {}),
      ...(comVisionario && consultadasRef.current[index] ? { consulted: true } : {}),
      ...(comCalculadora && calculadorasRef.current[index] ? { calculator: true } : {}),
      ...(motivo ? { skipReason: motivo } : {}),
      ...(comBandeira ? { flagged: marcadasRef.current[index] === true } : {}),
      ...(comConferi ? { checked: conferidasRef.current[index] === true } : {}),
      ...(metodo ? { checkMethod: metodo } : {}),
      ...(riscaEm(index) ? { struck: [...(riscadasRef.current[index] ?? [])] } : {}),
      ...(comRelogio ? { clockShown: relogioVisto.current[index] === true } : {}),
    }
  }
  /** O apoio do envio: a medição e, no Construtor e no Inventor, as marcas de agora. */
  function apoioDe(index: number): ActivityInteractionSupport {
    const apoio: ApoioDaQuestao = medidor.apoio(index)
    return { ...apoio, ...marcasDe(index) }
  }
  /** As marcas que o servidor tem são as de agora? (sem marcas, sempre). */
  function bandeiraEmDia(index: number, support: ActivityInteractionSupport | undefined) {
    const metodo = metodosRef.current[index] ?? null
    const riscadasAqui = riscadasRef.current[index] ?? []
    const noServidor = support?.struck ?? []
    const estimativa = estimativasRef.current[index] ?? null
    const motivo = motivosRef.current[index] ?? null
    // O servidor guarda a estimativa e o motivo mais novos e nunca desliga a consulta: basta o de
    // agora estar lá.
    const visionarioEmDia =
      !comVisionario ||
      ((estimativa === null || support?.estimate === estimativa) &&
        (!consultadasRef.current[index] || support?.consulted === true) &&
        (motivo === null || support?.skipReason === motivo))
    // A calculadora, como a consulta: uma vez usada, fica.
    const calculadoraEmDia =
      !comCalculadora || !calculadorasRef.current[index] || support?.calculator === true
    return (
      visionarioEmDia &&
      calculadoraEmDia &&
      (!comBandeira || (support?.flagged ?? false) === (marcadasRef.current[index] === true)) &&
      (!comConferi || (support?.checked ?? false) === (conferidasRef.current[index] === true)) &&
      // O servidor não apaga o método (vale o mais novo): sem método, basta o "conferi" desligado.
      (!comMetodo || metodo === null || support?.checkMethod === metodo) &&
      (!riscaEm(index) ||
        (noServidor.length === riscadasAqui.length &&
          riscadasAqui.every((id) => noServidor.includes(id)))) &&
      (!comRelogio || !relogioVisto.current[index] || support?.clockShown === true)
    )
  }
  const estadoDe = (index: number, entregar: boolean) =>
    estadoDaResposta(
      simulado.questoes[index] as Questao,
      respRef.current[index] ?? null,
      entregar,
      explicacoesRef.current[index],
    )

  /** Outra tela mexeu na tentativa: relê a versão e tenta uma vez (a resposta é a da criança). */
  async function comVersaoNova(enviar: () => Promise<void>) {
    const abrir = async () => {
      if (view.current.attempt.state === 'paused')
        view.current = await api.resume(attemptId, view.current.attempt.version)
    }
    await abrir()
    try {
      await enviar()
    } catch (falha) {
      if (!(falha instanceof ActivityRequestError) || falha.status !== 409) throw falha
      view.current = await api.get(attemptId)
      if (provaEncerrada(view.current)) throw falha
      await abrir()
      await enviar()
    }
  }
  /** A resposta da questão com a ajuda já declarada. */
  function respostaDe(index: number, entregar: boolean) {
    const stepId = (simulado.questoes[index] as Questao).stepId
    const anterior = view.current.interactions?.find((item) => item.stepId === stepId)
    return {
      stepId,
      state: estadoDe(index, entregar),
      withSupport: anterior?.withSupport ?? false,
    }
  }

  const salvar = (index: number) =>
    comVersaoNova(async () => {
      const comando = {
        expectedVersion: view.current.attempt.version,
        action: 'save' as const,
        ...respostaDe(index, false),
      }
      // Repetir o MESMO comando (queda de rede) usa o mesmo id e o MESMO apoio, congelado no
      // primeiro envio: o tempo anda, mas a repetição tem de ser idêntica para o servidor não
      // gravar duas vezes nem recusar o id com outro conteúdo. As marcas mudam o pedido: entram
      // na chave (ligar e desligar com a mesma resposta são dois pedidos).
      const chaveDoPedido = JSON.stringify({ ...comando, ...marcasDe(index) })
      if (operacao.current?.chave !== chaveDoPedido)
        operacao.current = {
          chave: chaveDoPedido,
          id: crypto.randomUUID(),
          support: apoioDe(index),
        }
      view.current = await api.interact(attemptId, {
        ...comando,
        support: operacao.current.support,
        operationId: operacao.current.id,
      })
    })

  /**
   * Entrega as questões num pedido só: uma a uma, a criança esperava uns 15 segundos na tela
   * "Entregando…". Repetir a mesma entrega manda o mesmo pedido, como no `salvar`.
   */
  const entregarQuestoes = (indices: readonly number[]) =>
    comVersaoNova(async () => {
      const expectedVersion = view.current.attempt.version
      const respostas = indices.map((index) => respostaDe(index, true))
      const chaveDoPedido = JSON.stringify([expectedVersion, respostas, indices.map(marcasDe)])
      if (entregaPedida.current?.chave !== chaveDoPedido)
        entregaPedida.current = {
          chave: chaveDoPedido,
          comando: {
            operationId: crypto.randomUUID(),
            expectedVersion,
            action: 'submit',
            items: respostas.map((resposta, i) => ({
              ...resposta,
              support: apoioDe(indices[i] as number),
            })),
          },
        }
      view.current = await api.submitAll(attemptId, entregaPedida.current.comando)
    })

  function guardar(index: number) {
    fila.current = fila.current.then(async () => {
      const questao = simulado.questoes[index]
      // Entregue (um envio que terminou depois da entrega): nada mais a guardar.
      if (!questao || provaEncerrada(view.current)) return
      const desejado = estadoDe(index, false)
      const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
      const emDia = atual
        ? !atual.submitted &&
          mesmoEstado(atual.state, desejado) &&
          bandeiraEmDia(index, atual.support)
        : // Nada no servidor e nada a guardar (sem resposta e sem bandeirinha).
          ((desejado.kind === 'choice' && desejado.choiceId === null) ||
            (desejado.kind === 'numeric' && desejado.answer === '') ||
            (desejado.kind === 'justification' &&
              desejado.answer === '' &&
              !desejado.drawing &&
              !desejado.voice)) &&
          bandeiraEmDia(index, undefined)
      if (emDia) {
        naoGuardadas.current.delete(index)
        return
      }
      try {
        await salvar(index)
        naoGuardadas.current.delete(index)
        if (!naoGuardadas.current.size && montado.current) setAviso(null)
      } catch {
        naoGuardadas.current.add(index)
        if (!montado.current) return
        if (provaEncerrada(view.current)) setEmOutroLugar(true)
        else setAviso('Não deu para guardar agora. Sua resposta continua aqui.')
      }
    })
  }
  /** O "Tentar de novo" do aviso: guarda outra vez o que ficou para trás. */
  function guardarDeNovo() {
    for (const index of [...naoGuardadas.current]) guardar(index)
  }
  /** Abre o resultado da prova entregue na outra tela. */
  function seguirDeLa() {
    setEmOutroLugar(false)
    setAviso(null)
    setConfirmar(false)
    setEntrega({ enviando: false, erro: null })
    noAparelho.current = null
    guardarNoAparelho(chave, null)
    naoGuardadas.current.clear()
    setEncerrada(view.current)
    setTela('resultado')
    setFala(falas.resultado)
  }

  async function enviarTudo() {
    setEntrega({ enviando: true, erro: null })
    setConfirmar(false)
    setFala(falas.entregando)
    try {
      await fila.current
      const faltamEntregar = simulado.questoes.flatMap((questao, index) => {
        const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
        const emDia =
          atual?.submitted &&
          mesmoEstado(atual.state, estadoDe(index, true)) &&
          bandeiraEmDia(index, atual.support)
        return emDia ? [] : [index]
      })
      for (const lote of lotesDaEntrega(faltamEntregar, (index) => respostaDe(index, true)))
        await entregarQuestoes(lote)
      if (!provaEncerrada(view.current)) {
        try {
          view.current = await api.complete(attemptId, view.current.attempt.version)
        } catch (falha) {
          // O servidor pode ter encerrado antes da queda da conexão.
          const relida = await api.get(attemptId).catch(() => null)
          if (!relida || !provaEncerrada(relida)) throw falha
          view.current = relida
        }
      }
      if (!view.current.assessmentReview) view.current = await api.get(attemptId)
      noAparelho.current = null
      guardarNoAparelho(chave, null)
      naoGuardadas.current.clear()
      if (!montado.current) return
      setAviso(null)
      setEncerrada(view.current)
      setEntrega({ enviando: false, erro: null })
      setTela('resultado')
      setFala(falas.entregue)
    } catch {
      if (!montado.current) return
      if (provaEncerrada(view.current)) {
        setEntrega({ enviando: false, erro: null })
        setEmOutroLugar(true)
        return
      }
      setEntrega({
        enviando: false,
        erro: 'Não deu para entregar agora. Suas respostas continuam aqui. Tente de novo.',
      })
      setFala(falas.naoEntregou)
    }
  }

  async function sair() {
    setSaindo(true)
    await fila.current
    if (!provaEncerrada(view.current) && ABERTAS.has(view.current.attempt.state))
      view.current = await api
        .pause(attemptId, view.current.attempt.version)
        .catch(() => view.current)
    onSair()
  }

  // ── Navegação ──
  function irQuestao(i: number) {
    setTela('questao')
    setQ(i)
    setConfirmar(false)
    setFala(falas.questao(i))
  }
  /**
   * Muda as marcas de uma questão (o "conferi" e a bandeirinha/"vou verificar"). No Arquiteto, o
   * "conferi" é o método: desligar o "conferi" tira o método; ligar pede o método.
   */
  function mudarMarcas(
    index: number,
    marcas: { conferi?: boolean; verificar?: boolean; metodo?: ActivityCheckMethod },
  ) {
    if (marcas.conferi !== undefined && conferidasRef.current[index] !== marcas.conferi) {
      const proximas = [...conferidasRef.current]
      proximas[index] = marcas.conferi
      conferidasRef.current = proximas
      setConferidas(proximas)
    }
    if (comMetodo) {
      const metodo = marcas.conferi === false ? null : (marcas.metodo ?? undefined)
      if (metodo !== undefined && metodosRef.current[index] !== metodo) {
        const proximos = [...metodosRef.current]
        proximos[index] = metodo
        metodosRef.current = proximos
        setMetodos(proximos)
      }
    }
    if (marcas.verificar !== undefined && marcadasRef.current[index] !== marcas.verificar) {
      const proximas = [...marcadasRef.current]
      proximas[index] = marcas.verificar
      marcadasRef.current = proximas
      setMarcadas(proximas)
    }
  }
  /**
   * A resposta nova de uma questão (`null` = sem resposta). Inventor: sem resposta, as marcas
   * saem; mudar uma resposta conferida tira o "conferi" (devolve a fala disso).
   */
  function mudarResposta(index: number, valor: string | null, mudouConteudo: boolean) {
    const proximas = [...respRef.current]
    proximas[index] = valor || null
    respRef.current = proximas
    setResp(proximas)
    if (valor)
      setPuladas((antes) => {
        if (!antes.has(index)) return antes
        const sem = new Set(antes)
        sem.delete(index)
        return sem
      })
    if (!comConferi || !mudouConteudo) return null
    if (!valor) {
      mudarMarcas(index, { conferi: false, verificar: false })
      return null
    }
    if (!conferidasRef.current[index]) return null
    mudarMarcas(index, { conferi: false })
    return falas.tirouConferi ?? null
  }
  /** A resposta da questão aberta: o id da alternativa ou o número (`null` apaga o número). */
  function responder(valor: string | null) {
    const tirou = mudarResposta(q, valor, (valor || null) !== (respRef.current[q] ?? null))
    if (tirou) setFala(tirou)
    else if (simulado.questoes[q]?.tipo !== 'numero') setFala(falas.marcado)
    guardar(q)
  }
  /**
   * A explicação de uma questão explicada (Inventor): o texto, o desenho ou a fala. O índice é
   * explícito porque o envio do desenho e da fala termina depois (a criança pode ter mudado de
   * item); `mudar` parte da explicação de agora.
   */
  function explicar(index: number, mudar: (atual: Explicacao) => Explicacao) {
    const antes = explicacoesRef.current[index] ?? EXPLICACAO_VAZIA
    const depois = mudar(antes)
    const proximas = [...explicacoesRef.current]
    proximas[index] = depois
    explicacoesRef.current = proximas
    setExplicacoes(proximas)
    const tirou = mudarResposta(
      index,
      explicacaoFeita(depois) ? EXPLICADA : null,
      antes.texto !== depois.texto ||
        antes.desenho?.key !== depois.desenho?.key ||
        antes.desenho?.bytes !== depois.desenho?.bytes ||
        antes.fala?.bytes !== depois.fala?.bytes ||
        !antes.fala !== !depois.fala,
    )
    if (tirou && index === q) setFala(tirou)
    guardar(index)
  }
  /** Uma tarefa na fila do servidor (o envio do desenho e da fala, antes do `save`). */
  function naFila(tarefa: () => Promise<void>): Promise<void> {
    const feita = fila.current.then(tarefa)
    fila.current = feita.catch(() => undefined)
    return feita
  }
  /**
   * "Conferi" ou "Vou verificar" na questão aberta (Inventor): só com resposta, exclusivos; tocar
   * de novo tira a marca. Vai ao servidor com a resposta de agora.
   */
  function marcarConfianca(marca: Confianca) {
    if (!respRef.current[q]) {
      if (falas.semResposta) setFala(falas.semResposta)
      return
    }
    const ligar = marca === 'conferi' ? !conferidasRef.current[q] : !marcadasRef.current[q]
    mudarMarcas(q, {
      conferi: marca === 'conferi' && ligar,
      verificar: marca === 'verificar' && ligar,
    })
    if (falas.confianca) setFala(falas.confianca(ligar ? marca : null))
    guardar(q)
  }
  /**
   * Como conferiu a questão aberta (Arquiteto): só com resposta; tocar no método escolhido tira a
   * marca; escolher um método tira o "vou verificar".
   */
  function marcarMetodo(metodo: ActivityCheckMethod) {
    if (!respRef.current[q]) {
      if (falas.semResposta) setFala(falas.semResposta)
      return
    }
    const ligar = metodosRef.current[q] !== metodo
    mudarMarcas(q, ligar ? { conferi: true, verificar: false, metodo } : { conferi: false })
    if (falas.metodo) setFala(falas.metodo(ligar ? metodo : null))
    guardar(q)
  }
  /** Risca ou desfaz o risco de uma alternativa da questão aberta (Arquiteto); nunca some. */
  function riscar(choiceId: string) {
    const lista = riscadasRef.current[q] ?? []
    const riscada = !lista.includes(choiceId)
    const proximas = [...riscadasRef.current]
    proximas[q] = riscada ? [...lista, choiceId] : lista.filter((id) => id !== choiceId)
    riscadasRef.current = proximas
    setRiscadas(proximas)
    const letra = simulado.questoes[q]?.alternativas.find((a) => a.id === choiceId)?.letra ?? ''
    if (falas.riscou) setFala(falas.riscou(letra, riscada))
    guardar(q)
  }
  /**
   * A faixa estimada da questão aberta (Visionário). Trocar de faixa pode; tirar não: o servidor
   * guarda a mais nova e não apaga.
   */
  function estimar(faixa: ActivityEstimateBand) {
    if (!comVisionario || !simulado.questoes[q]?.estimativa) return
    if (estimativasRef.current[q] === faixa) return
    const proximas = [...estimativasRef.current]
    proximas[q] = faixa
    estimativasRef.current = proximas
    setEstimativas(proximas)
    guardar(q)
  }
  /** Abriu a folha de consulta com a questão aberta na tela (Visionário): vai uma vez. */
  function consultar() {
    if (!comVisionario || tela !== 'questao' || encerrada) return
    if (consultadasRef.current[q]) return
    const proximas = [...consultadasRef.current]
    proximas[q] = true
    consultadasRef.current = proximas
    setConsultadas(proximas)
    guardar(q)
  }
  /** O "=" da calculadora deu conta com a questão aberta na tela (Realizador): vai uma vez. */
  function usarCalculadora() {
    if (!comCalculadora || tela !== 'questao' || encerrada) return
    if (calculadorasRef.current[q]) return
    const proximas = [...calculadorasRef.current]
    proximas[q] = true
    calculadorasRef.current = proximas
    setCalculadoras(proximas)
    guardar(q)
  }
  /** Pular com o motivo (Visionário): o motivo vai ao servidor e a questão fica para depois. */
  function pularPor(motivo: ActivitySkipReason, fala: string) {
    if (comVisionario && motivosRef.current[q] !== motivo) {
      const proximos = [...motivosRef.current]
      proximos[q] = motivo
      motivosRef.current = proximos
      setMotivos(proximos)
      guardar(q)
    }
    if (!resp[q]) setPuladas((antes) => new Set(antes).add(q))
    avancar(fala)
  }
  /**
   * "Parar por hoje" (Visionário, na pausa): guarda no aparelho a questão seguinte (a volta abre no
   * trecho seguinte, sem repetir a pausa) e sai como "Sair".
   */
  async function pararPorHoje() {
    const proxima = Math.min(ultima, q + 1)
    noAparelho.current = {
      ...(noAparelho.current ?? { q, puladas: [...puladas] }),
      q: proxima,
    }
    guardarMedidas(chave, noAparelho.current, medidor)
    await sair()
  }
  /** As pendentes da segunda volta: sem resposta (inclusive as puladas) ou para verificar. */
  function pendentes(): number[] {
    return simulado.questoes.flatMap((_, i) =>
      !respRef.current[i] || marcadasRef.current[i] ? [i] : [],
    )
  }
  /** A segunda volta (Arquiteto): só as pendentes, na ordem da prova. */
  function segundaVolta() {
    setVolta(2)
    const primeira = pendentes()[0]
    if (primeira === undefined) {
      setTela('revisar')
      setConfirmar(false)
      setFala(falas.fimDaSegundaVolta ?? falas.todas(total))
      return
    }
    irQuestao(primeira)
  }
  /** Guarda o tempo do trecho que termina nesta questão, na primeira volta (uma vez). */
  function fecharTrecho(index: number) {
    if (!duasVoltas || volta !== 1) return
    const t = simulado.trechos.findIndex((trecho) => trecho.fim === index)
    if (t < 0 || tempoDosTrechos[t] !== null) return
    const trecho = simulado.trechos[t] as { inicio: number; fim: number }
    const ms = medidor.medidas().ms
    let soma = 0
    for (let i = trecho.inicio; i <= trecho.fim; i++) soma += ms[i] ?? 0
    setTempoDosTrechos((antes) => antes.map((n, k) => (k === t ? Math.round(soma) : n)))
  }

  /** Mostra ou esconde o tempo (Inventor); a escolha fica no aparelho. */
  function alternarTempo() {
    const ligar = !tempoAVista
    setTempoAVista(ligar)
    if (falas.tempo) setFala(falas.tempo(ligar))
  }
  /** O tempo de prova: a soma do tempo com cada questão na tela (a pausa não conta). */
  function tempoDeProvaMs(): number {
    if (encerrada)
      return (
        (encerrada.interactions ?? []).reduce((s, i) => s + (i.support?.activeSeconds ?? 0), 0) *
        1000
      )
    return medidor.medidas().ms.reduce((s, n) => s + n, 0)
  }
  /** O tempo de cada questão na tela, em ms (depois de entregar, o que o servidor guardou). */
  function tempoDasQuestoesMs(): number[] {
    if (encerrada)
      return simulado.questoes.map(
        (questao) =>
          (encerrada.interactions?.find((i) => i.stepId === questao.stepId)?.support
            ?.activeSeconds ?? 0) * 1000,
      )
    return [...medidor.medidas().ms]
  }
  /** Liga e desliga a bandeirinha da questão aberta (vai ao servidor com a resposta de agora). */
  function marcar() {
    const proximas = [...marcadasRef.current]
    proximas[q] = !proximas[q]
    marcadasRef.current = proximas
    setMarcadas(proximas)
    setFala(falas.bandeira(proximas[q] === true))
    guardar(q)
  }
  function avancar(falaExtra?: string) {
    if (volta === 2) {
      const proxima = pendentes().find((i) => i > q)
      if (proxima !== undefined) {
        irQuestao(proxima)
        if (falaExtra) setFala(falaExtra)
        return
      }
      setTela('revisar')
      setConfirmar(false)
      setFala(falas.fimDaSegundaVolta ?? falas.todas(total))
      return
    }
    fecharTrecho(q)
    if (q >= ultima) {
      if (duasVoltas?.() && pendentes().length) {
        setTela('volta')
        setConfirmar(false)
        setFala(falas.primeiraVolta ?? falas.todas(total))
        return
      }
      setTela('revisar')
      setConfirmar(false)
      setFala(falaExtra ?? falas.todas(total))
      return
    }
    const t = trechoQueTerminaEm(simulado, q)
    if (t !== null && !pausas.includes(t)) {
      setPausas([...pausas, t])
      setTela('pausa')
      setFala(falaExtra ?? falas.pausa(t))
      return
    }
    irQuestao(q + 1)
    if (falaExtra) setFala(falaExtra)
  }
  function pular() {
    if (!resp[q]) setPuladas((antes) => new Set(antes).add(q))
    avancar(falas.pulou)
  }
  function irRevisar() {
    setTela('revisar')
    setConfirmar(false)
    setFala(falas.irRevisar(total))
  }
  const faltam = resp.filter((r) => !r).length
  const quantasMarcadas = comBandeira ? marcadas.filter(Boolean).length : 0
  /** Entregar: com questão sem resposta (ou marcada para revisar), pergunta antes. */
  function entregar() {
    if (faltam > 0 || quantasMarcadas > 0) {
      setConfirmar(true)
      setFala(falas.confirmar(faltam, quantasMarcadas))
    } else void enviarTudo()
  }
  const falaDaCorrecao = (k: number) =>
    correcao?.[k]?.acertou ? falas.acertou(k) : falas.vamosVer(k)
  function verCorrecao(i?: number) {
    const k = i ?? Math.max(0, correcao?.findIndex((c) => !c.acertou) ?? 0)
    setTela('correcao')
    setQ(k)
    setFala(falaDaCorrecao(k))
  }
  function corrPasso(d: number) {
    const k = Math.min(ultima, Math.max(0, q + d))
    setQ(k)
    setFala(falaDaCorrecao(k))
  }
  function irResultado() {
    setTela('resultado')
    setFala(falas.resultado)
  }
  /** O toque no Ouvir da questão (conta a leitura pedida). */
  const ouviu =
    naQuestao === null
      ? undefined
      : () => {
          medidor.ouviu(naQuestao)
          guardarMedidas(chave, noAparelho.current, medidor)
        }

  return {
    total,
    ultima,
    tela,
    q,
    resp,
    marcadas,
    conferidas,
    metodos,
    riscadas,
    estimativas,
    consultadas,
    calculadoras,
    motivos,
    volta,
    tempoDosTrechos,
    explicacoes,
    tempoAVista,
    /** O relógio esteve à vista com alguma questão na tela (o resultado mostra o tempo). */
    relogioFoiVisto: relogioVisto.current.some(Boolean),
    quantasMarcadas,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    setFala,
    aviso,
    guardarDeNovo,
    emOutroLugar,
    seguirDeLa,
    entrega,
    saindo,
    treino,
    encerrada,
    correcao,
    faltam,
    naQuestao,
    ouviu,
    irQuestao,
    responder,
    explicar,
    naFila,
    marcarConfianca,
    marcarMetodo,
    riscar,
    estimar,
    consultar,
    usarCalculadora,
    pularPor,
    pararPorHoje,
    pendentes,
    segundaVolta,
    alternarTempo,
    tempoDeProvaMs,
    tempoDasQuestoesMs,
    marcar,
    avancar,
    pular,
    irRevisar,
    entregar,
    enviarTudo,
    verCorrecao,
    corrPasso,
    irResultado,
    sair,
  }
}
export type EstadoDoSimulado = ReturnType<typeof useSimulado>
