'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityInteractionSupport } from '@sistemazero/core/activity-interactions'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type ActivityPlayerApi, ActivityRequestError } from '../activity-player-api'
import {
  type ApoioDaQuestao,
  corrigir,
  escolhasGuardadas,
  estadoDaResposta,
  type MedidasDoSimulado,
  type MedidorDoSimulado,
  marcadasGuardadas,
  medidorDoSimulado,
  mesmoEstado,
  provaEncerrada,
  type Questao,
  type Simulado,
  trechoQueTerminaEm,
} from './modelo'

/**
 * O estado e o servidor do simulado, comuns às cascas do Explorador e do Construtor: as telas, a
 * questão, as respostas (escolha ou número), as puladas, as marcadas (só o Construtor), as pausas,
 * a medição, a fila do `save`, a entrega e a correção. A casca só desenha e escolhe as falas.
 *
 * - Cada toque é salvo (`save`, sem resultado). Entregar envia (`submit`) cada questão, com a
 *   resposta ou com o branco, e encerra (`complete`). O servidor só devolve a certa e o caminho
 *   (`assessmentReview`) com a prova encerrada.
 * - "Pular" é só do aparelho: as puladas e a última questão vista ficam no `localStorage`
 *   (`sz-simulado-<faixa>:<tentativa>`) para voltar outro dia na mesma questão. Sem esse registro
 *   (outro aparelho), pulada e sem resposta são a mesma coisa e a tela abre na primeira questão
 *   sem resposta.
 * - A bandeirinha (`comBandeira`) vai em `support.flagged` de todo `save`/`submit` da questão e
 *   volta do `support` da view ao reabrir.
 * - O aparelho mede, por questão, o tempo com a tela da questão aberta e a página visível (cada
 *   trecho seguido vale até 10 min) e quantas vezes ela pediu a leitura; os acumulados vão no
 *   `support` de cada `save`/`submit` e ficam no `localStorage` junto das puladas.
 */

export type FaixaDoSimulado = 'explorador' | 'construtor'
export type SimuladoApi = Pick<
  ActivityPlayerApi,
  'get' | 'interact' | 'complete' | 'pause' | 'resume'
>
/** `aula → endereço do jogo da mesma aula` (o host acha a biblioteca do Básico da faixa). */
export type TreinosDoSimulado = Readonly<Record<number, string>>

export type Tela = 'inicio' | 'questao' | 'pausa' | 'revisar' | 'resultado' | 'correcao'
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
}>

export type PropsDoSimulado = Readonly<{
  initial: ActivityPlayerView
  api: SimuladoApi
  /** Depois de guardar e pausar: voltar para a biblioteca (ou a trilha). */
  onSair: () => void
  /** Abrir já na questão (a ficha mostrou a abertura e a criança tocou Começar ou Continuar). */
  pularAbertura?: boolean
  /** Os jogos para treinar, lidos uma vez quando o resultado aparece; sem eles, o botão some. */
  treinos?: () => Promise<TreinosDoSimulado>
  abrirTreino?: (href: string) => void
  /** O relógio da medição, em milissegundos (`performance.now`); os testes passam um falso. */
  relogio?: () => number
}>

// ── O que fica no aparelho ────────────────────────────────────────────────────────────────

/** A questão, as puladas e o acumulado de cada questão (milissegundos na tela e leituras). */
type Guardado = { q: number; puladas: number[] } & Partial<MedidasDoSimulado>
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
function guardarMedidas(
  chave: string,
  base: Pick<Guardado, 'q' | 'puladas'> | null,
  medidor: MedidorDoSimulado,
) {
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
}: PropsDoSimulado &
  Readonly<{
    simulado: Simulado
    faixa: FaixaDoSimulado
    falas: FalasDoSimulado
    /** Guardar a bandeirinha (`support.flagged`) em cada envio. */
    comBandeira: boolean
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
  const [puladas, setPuladas] = useState(inicio.puladas)
  const [pausas, setPausas] = useState(inicio.pausas)
  const [confirmar, setConfirmar] = useState(false)
  const [fala, setFala] = useState(inicio.fala)
  const [aviso, setAviso] = useState<string | null>(null)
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
  const noAparelho = useRef<Pick<Guardado, 'q' | 'puladas'> | null>(null)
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
    noAparelho.current = { q, puladas: [...puladas] }
    guardarMedidas(chave, noAparelho.current, medidor)
  }, [chave, encerrada, tela, q, puladas, medidor])

  // O tempo da questão: só com a TELA DA QUESTÃO aberta e a página visível. Pausa, as questões,
  // resultado e correção não contam; esconder a página fecha a conta (e grava o acumulado).
  const naQuestao = tela === 'questao' && !encerrada ? q : null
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

  // Os jogos para treinar: uma leitura só, quando o resultado aparece.
  useEffect(() => {
    if (!encerrada || !treinos || pediuTreinos.current) return
    pediuTreinos.current = true
    treinos()
      .then((achados) => {
        if (montado.current) setTreino(achados)
      })
      .catch(() => {
        if (montado.current) setTreino({})
      })
  }, [encerrada, treinos])

  const correcao = useMemo(
    () => (encerrada ? corrigir(simulado, encerrada) : null),
    [simulado, encerrada],
  )

  // ── Servidor ──
  /** O apoio do envio: a medição e, no Construtor, a bandeirinha de agora. */
  function apoioDe(index: number): ActivityInteractionSupport {
    const apoio: ApoioDaQuestao = medidor.apoio(index)
    return comBandeira ? { ...apoio, flagged: marcadasRef.current[index] === true } : apoio
  }
  /** A bandeirinha que o servidor tem é a de agora? (sem bandeirinha, sempre). */
  function bandeiraEmDia(index: number, support: ActivityInteractionSupport | undefined) {
    return !comBandeira || (support?.flagged ?? false) === (marcadasRef.current[index] === true)
  }

  async function registrar(index: number, action: 'save' | 'submit') {
    const questao = simulado.questoes[index] as Questao
    const stepId = questao.stepId
    const abrir = async () => {
      if (view.current.attempt.state === 'paused')
        view.current = await api.resume(attemptId, view.current.attempt.version)
    }
    const enviar = async () => {
      const anterior = view.current.interactions?.find((item) => item.stepId === stepId)
      const comando = {
        expectedVersion: view.current.attempt.version,
        stepId,
        action,
        state: estadoDaResposta(questao, respRef.current[index] ?? null, action === 'submit'),
        withSupport: anterior?.withSupport ?? false,
      }
      // Repetir o MESMO comando (queda de rede) usa o mesmo id e o MESMO apoio, congelado no
      // primeiro envio: o tempo anda, mas a repetição tem de ser idêntica para o servidor não
      // gravar duas vezes nem recusar o id com outro conteúdo. A bandeirinha muda o pedido:
      // entra na chave (ligar e desligar com a mesma resposta são dois pedidos).
      const chaveDoPedido = JSON.stringify(
        comBandeira ? { ...comando, flagged: marcadasRef.current[index] === true } : comando,
      )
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
    }
    await abrir()
    try {
      await enviar()
    } catch (falha) {
      // Outra tela mexeu na tentativa: relê a versão e tenta uma vez (a resposta é a da criança).
      if (!(falha instanceof ActivityRequestError) || falha.status !== 409) throw falha
      view.current = await api.get(attemptId)
      if (provaEncerrada(view.current)) throw falha
      await abrir()
      await enviar()
    }
  }

  function guardar(index: number) {
    fila.current = fila.current.then(async () => {
      const questao = simulado.questoes[index]
      if (!questao) return
      const desejado = estadoDaResposta(questao, respRef.current[index] ?? null, false)
      const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
      const emDia = atual
        ? !atual.submitted &&
          mesmoEstado(atual.state, desejado) &&
          bandeiraEmDia(index, atual.support)
        : // Nada no servidor e nada a guardar (sem resposta e sem bandeirinha).
          ((desejado.kind === 'choice' && desejado.choiceId === null) ||
            (desejado.kind === 'numeric' && desejado.answer === '')) &&
          bandeiraEmDia(index, undefined)
      if (emDia) {
        naoGuardadas.current.delete(index)
        return
      }
      try {
        await registrar(index, 'save')
        naoGuardadas.current.delete(index)
        if (!naoGuardadas.current.size && montado.current) setAviso(null)
      } catch {
        naoGuardadas.current.add(index)
        if (montado.current) setAviso('Não deu para guardar agora. Sua resposta continua aqui.')
      }
    })
  }

  async function enviarTudo() {
    setEntrega({ enviando: true, erro: null })
    setConfirmar(false)
    setFala(falas.entregando)
    try {
      await fila.current
      for (const [index, questao] of simulado.questoes.entries()) {
        const desejado = estadoDaResposta(questao, respRef.current[index] ?? null, true)
        const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
        if (
          atual?.submitted &&
          mesmoEstado(atual.state, desejado) &&
          bandeiraEmDia(index, atual.support)
        )
          continue
        await registrar(index, 'submit')
      }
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
  /** A resposta da questão aberta: o id da alternativa ou o número (`null` apaga o número). */
  function responder(valor: string | null) {
    const proximas = [...respRef.current]
    proximas[q] = valor || null
    respRef.current = proximas
    setResp(proximas)
    if (valor)
      setPuladas((antes) => {
        if (!antes.has(q)) return antes
        const sem = new Set(antes)
        sem.delete(q)
        return sem
      })
    if (simulado.questoes[q]?.tipo !== 'numero') setFala(falas.marcado)
    guardar(q)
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
    if (q >= ultima) {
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
    quantasMarcadas,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    setFala,
    aviso,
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
