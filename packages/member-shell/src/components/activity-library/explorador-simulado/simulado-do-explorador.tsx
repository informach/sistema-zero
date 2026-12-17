'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type ActivityPlayerApi, ActivityRequestError } from '../activity-player-api'
import { useRetrato } from '../games/explorador/m1-pecas'
import {
  type ApoioDaQuestao,
  corrigir,
  EM_BRANCO,
  escolhasGuardadas,
  faltamTexto,
  leituraDaQuestao,
  lerSimulado,
  type MedidasDoSimulado,
  type MedidorDoSimulado,
  medidorDoSimulado,
  provaEncerrada,
  type Questao,
  type Simulado,
  trechoQueTerminaEm,
  valeTreinar,
} from './modelo'
import { BarraDoSimulado, Botao3, type Ponto, T, ZappyDoSimulado } from './pecas'
import {
  Palco,
  TelaAbertura,
  TelaCorrecao,
  TelaPausa,
  TelaQuestao,
  TelaResultado,
  TelaRevisar,
  textoDaSuaResposta,
  textosDaAbertura,
} from './telas'

/**
 * O Simulado do Explorador (7 e 8 anos), fiel ao protótipo do canvas de 17/12/2026: abertura,
 * questão, pausa entre os trechos, as questões (revisar e entregar), resultado e correção.
 *
 * - Cada toque numa alternativa é salvo (`save`, sem resultado). Entregar envia (`submit`) cada
 *   questão, com a escolha ou com o branco, e encerra (`complete`). O servidor só devolve a
 *   certa e o caminho (`assessmentReview`) com a prova encerrada.
 * - "Pular" é só do aparelho: as puladas e a última questão vista ficam no `localStorage`
 *   (`sz-simulado-explorador:<tentativa>`) para voltar outro dia na mesma questão. Sem esse
 *   registro (outro aparelho), pulada e sem resposta são a mesma coisa e a tela abre na primeira
 *   questão sem resposta.
 * - Sem relógio na tela e sem teclado. O Zappy lê cada tela (botão Ouvir da barra).
 * - O aparelho mede, por questão, o tempo com a tela da questão aberta e a página visível (cada
 *   trecho seguido vale até 10 min) e quantas vezes ela pediu a leitura; os acumulados vão no
 *   `support` de cada `save`/`submit` e ficam no `localStorage` junto das puladas.
 */

// O rodapé da prova precisa acomodar o Zappy e os dois botões, inclusive "Revisar e entregar".
const LARGURA_SIMULADO = 1152

export type SimuladoApi = Pick<
  ActivityPlayerApi,
  'get' | 'interact' | 'complete' | 'pause' | 'resume'
>
/** `aula → endereço do jogo da mesma aula` (o host acha a biblioteca do Explorador Básico). */
export type TreinosDoSimulado = Readonly<Record<number, string>>

type Tela = 'inicio' | 'questao' | 'pausa' | 'revisar' | 'resultado' | 'correcao'
const ABERTAS = new Set(['created', 'in_progress', 'ready_for_review'])

type Props = Readonly<{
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

export function SimuladoDoExplorador(props: Props) {
  const simulado = useMemo(() => lerSimulado(props.initial.content), [props.initial.content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  return <Player {...props} simulado={simulado} />
}

// ── O que fica no aparelho ────────────────────────────────────────────────────────────────

/** A questão, as puladas e o acumulado de cada questão (milissegundos na tela e leituras). */
type Guardado = { q: number; puladas: number[]; ms?: number[]; leituras?: number[] }
const chaveDoAparelho = (attemptId: string) => `sz-simulado-explorador:${attemptId}`
const numeros = (valor: unknown) =>
  Array.isArray(valor)
    ? valor.map((n) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0))
    : undefined
function lerDoAparelho(attemptId: string): Guardado | null {
  try {
    const bruto = globalThis.localStorage?.getItem(chaveDoAparelho(attemptId))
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
  attemptId: string,
  base: Pick<Guardado, 'q' | 'puladas'> | null,
  medidor: MedidorDoSimulado,
) {
  if (base) guardarNoAparelho(attemptId, { ...base, ...medidor.medidas() })
}
function guardarNoAparelho(attemptId: string, valor: Guardado | null) {
  try {
    if (valor) globalThis.localStorage?.setItem(chaveDoAparelho(attemptId), JSON.stringify(valor))
    else globalThis.localStorage?.removeItem(chaveDoAparelho(attemptId))
  } catch {
    // Sem armazenamento (modo privado): só perde as puladas ao sair.
  }
}

const falaDaQuestao = (i: number) => `Questão ${i + 1}. Toque em Ouvir se quiser que eu leia.`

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
      fala: 'Esse é o seu resultado.',
    }
  const guardado = lerDoAparelho(view.attempt.id)
  const puladas = new Set((guardado?.puladas ?? []).filter((n) => n >= 0 && n < total && !resp[n]))
  const comecou = resp.some(Boolean) || guardado !== null
  if (!comecou && !pularAbertura)
    return {
      tela: 'inicio',
      q: 0,
      resp,
      puladas,
      pausas: [],
      fala: 'Oi! Hoje é dia de simulado. Eu leio as questões para você.',
    }
  const salva = guardado && guardado.q >= 0 && guardado.q < total ? guardado.q : null
  const q = salva ?? resp.findIndex((r) => !r)
  if (q < 0)
    return {
      tela: 'revisar',
      q: total - 1,
      resp,
      puladas,
      pausas: simulado.trechos.map((_, i) => i),
      fala: `Essas são as ${total} questões. Veja se quer mudar alguma.`,
    }
  // As pausas dos trechos que já ficaram para trás não voltam.
  const pausas = simulado.trechos.flatMap((t, i) =>
    i < simulado.trechos.length - 1 && t.fim < q ? [i] : [],
  )
  return { tela: 'questao', q, resp, puladas, pausas, fala: falaDaQuestao(q) }
}

// ── O player ──────────────────────────────────────────────────────────────────────────────

function Player({
  initial,
  api,
  onSair,
  pularAbertura = false,
  treinos,
  abrirTreino,
  relogio,
  simulado,
}: Props & Readonly<{ simulado: Simulado }>) {
  const [ref, retrato] = useRetrato(LARGURA_SIMULADO)
  const attemptId = initial.attempt.id
  const total = simulado.questoes.length
  const ultima = total - 1
  const [inicio] = useState(() => estadoInicial(simulado, initial, pularAbertura))
  const view = useRef(initial)
  const [encerrada, setEncerrada] = useState<ActivityPlayerView | null>(
    provaEncerrada(initial) ? initial : null,
  )
  const [tela, setTela] = useState<Tela>(inicio.tela)
  const [q, setQ] = useState(inicio.q)
  const [resp, setResp] = useState(inicio.resp)
  const respRef = useRef(inicio.resp)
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
  const operacao = useRef<{ chave: string; id: string; support: ApoioDaQuestao } | null>(null)
  const relogioAtual = useRef(relogio ?? agoraDoAparelho)
  relogioAtual.current = relogio ?? agoraDoAparelho
  const [medidor] = useState(() =>
    medidorDoSimulado(
      total,
      () => relogioAtual.current(),
      medidasDePartida(
        simulado,
        initial,
        provaEncerrada(initial) ? null : lerDoAparelho(attemptId),
      ),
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
    guardarMedidas(attemptId, noAparelho.current, medidor)
  }, [attemptId, encerrada, tela, q, puladas, medidor])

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
        guardarMedidas(attemptId, noAparelho.current, medidor)
      }
    }
    doc?.addEventListener('visibilitychange', mudou)
    return () => {
      doc?.removeEventListener('visibilitychange', mudou)
      medidor.fechar()
      guardarMedidas(attemptId, noAparelho.current, medidor)
    }
  }, [naQuestao, medidor, attemptId])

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
  async function registrar(index: number, choiceId: string, action: 'save' | 'submit') {
    const stepId = (simulado.questoes[index] as Questao).stepId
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
        state: { kind: 'choice' as const, choiceId },
        withSupport: anterior?.withSupport ?? false,
      }
      // Repetir o MESMO comando (queda de rede) usa o mesmo id e o MESMO apoio, congelado no
      // primeiro envio: o tempo anda, mas a repetição tem de ser idêntica para o servidor não
      // gravar duas vezes nem recusar o id com outro conteúdo.
      const chave = JSON.stringify(comando)
      if (operacao.current?.chave !== chave)
        operacao.current = { chave, id: crypto.randomUUID(), support: medidor.apoio(index) }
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
      // Outra tela mexeu na tentativa: relê a versão e tenta uma vez (a escolha é a da criança).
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
      const desejada = respRef.current[index]
      if (!questao || !desejada) return
      const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
      if (atual?.state.kind === 'choice' && atual.state.choiceId === desejada && !atual.submitted) {
        naoGuardadas.current.delete(index)
        return
      }
      try {
        await registrar(index, desejada, 'save')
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
    setFala('Entregando…')
    try {
      await fila.current
      for (const [index, questao] of simulado.questoes.entries()) {
        const desejada = respRef.current[index] ?? EM_BRANCO
        const atual = view.current.interactions?.find((item) => item.stepId === questao.stepId)
        if (atual?.submitted && atual.state.kind === 'choice' && atual.state.choiceId === desejada)
          continue
        await registrar(index, desejada, 'submit')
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
      guardarNoAparelho(attemptId, null)
      naoGuardadas.current.clear()
      if (!montado.current) return
      setAviso(null)
      setEncerrada(view.current)
      setEntrega({ enviando: false, erro: null })
      setTela('resultado')
      setFala('Pronto! Agora você pode ver a correção de cada questão.')
    } catch {
      if (!montado.current) return
      setEntrega({
        enviando: false,
        erro: 'Não deu para entregar agora. Suas respostas continuam aqui. Tente de novo.',
      })
      setFala('Não deu para entregar agora. Vamos tentar de novo?')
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
    setFala(falaDaQuestao(i))
  }
  function escolher(id: string) {
    const proximas = [...respRef.current]
    proximas[q] = id
    respRef.current = proximas
    setResp(proximas)
    setPuladas((antes) => {
      if (!antes.has(q)) return antes
      const sem = new Set(antes)
      sem.delete(q)
      return sem
    })
    setFala('Marcado! Você pode mudar até entregar.')
    guardar(q)
  }
  function avancar(falaExtra?: string) {
    if (q >= ultima) {
      setTela('revisar')
      setConfirmar(false)
      setFala(falaExtra ?? `Essas são as ${total} questões. Veja se quer mudar alguma.`)
      return
    }
    const t = trechoQueTerminaEm(simulado, q)
    if (t !== null && !pausas.includes(t)) {
      setPausas([...pausas, t])
      setTela('pausa')
      setFala(falaExtra ?? `Fim do trecho ${t + 1}. Hora de uma pausa!`)
      return
    }
    irQuestao(q + 1)
    if (falaExtra) setFala(falaExtra)
  }
  function pular() {
    if (!resp[q]) setPuladas((antes) => new Set(antes).add(q))
    avancar('Tudo bem! Dá para voltar depois.')
  }
  function irRevisar() {
    setTela('revisar')
    setConfirmar(false)
    setFala(`Essas são as ${total} questões.`)
  }
  const faltam = resp.filter((r) => !r).length
  function entregar() {
    if (faltam > 0) {
      setConfirmar(true)
      setFala('Ainda tem questão sem resposta. Quer voltar ou entregar assim?')
    } else void enviarTudo()
  }
  const falaDaCorrecao = (k: number) =>
    correcao?.[k]?.acertou ? `Você acertou a ${k + 1}!` : `Vamos ver a ${k + 1} juntos.`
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
    setFala('Esse é o seu resultado.')
  }

  // ── O que aparece ──
  const questao = simulado.questoes[q] as Questao
  const trechos = simulado.trechos.length
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = (simulado.trechos[pausaDoTrecho]?.fim ?? 0) + 1
  const comQuestao = tela === 'questao' || tela === 'correcao'
  const pontos: Ponto[] = simulado.questoes.map((_, i) => ({
    estado: correcao
      ? correcao[i]?.acertou
        ? 'certa'
        : 'errada'
      : resp[i]
        ? 'respondida'
        : puladas.has(i)
          ? 'pulada'
          : 'vazia',
    atual: comQuestao && q === i,
    inicioDeTrecho: i > 0 && simulado.trechos.some((t) => t.inicio === i),
  }))
  const abertura = textosDaAbertura(simulado, retrato)
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}!`
  const pausaFeitas = retrato
    ? `${vistas} de ${total} questões já vistas.`
    : `Você já passou por ${vistas} das ${total} questões.`
  const respire =
    'Respire fundo e estique os braços. Se quiser parar, pode sair: fica tudo guardado para continuar outro dia.'
  const acertos = correcao?.filter((c) => c.acertou).length ?? 0
  const treinarTexto = correcao ? valeTreinar(simulado, correcao, retrato ? 3 : 5) : ''
  const corr = correcao?.[q]
  const suaResposta = corr ? textoDaSuaResposta(questao, corr) : ''

  const ouvir: string[] =
    tela === 'inicio'
      ? abertura.ouvir
      : tela === 'questao'
        ? leituraDaQuestao(questao)
        : tela === 'pausa'
          ? [pausaTitulo, pausaFeitas, respire]
          : tela === 'revisar'
            ? [
                `As ${total} questões.`,
                'Toque numa questão para ver ou mudar. Quando quiser, entregue.',
                ...(confirmar ? [`${faltamTexto(faltam)} Quer entregar mesmo assim?`] : []),
              ]
            : tela === 'resultado'
              ? [
                  'Você entregou o simulado!',
                  `Acertou ${acertos} de ${total}.`,
                  `Vale treinar: ${treinarTexto}`,
                ]
              : [
                  ...leituraDaQuestao(questao),
                  `Sua resposta: ${suaResposta}`,
                  ...(corr?.comoPensar ? [`Como pensar: ${corr.comoPensar}`] : []),
                ]

  const telaAtual =
    tela === 'inicio' ? (
      <TelaAbertura
        retrato={retrato}
        cartoes={abertura.cartoes}
        relogio={abertura.relogio}
        acao={{ rotulo: 'Começar', onClick: () => irQuestao(0) }}
      />
    ) : tela === 'questao' ? (
      <TelaQuestao
        retrato={retrato}
        questao={questao}
        rotulo={`${trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos} · ` : ''}Questão ${q + 1} de ${total}`}
        escolha={resp[q] ?? null}
        disabled={entrega.enviando}
        onEscolher={escolher}
      />
    ) : tela === 'pausa' ? (
      <TelaPausa
        retrato={retrato}
        titulo={pausaTitulo}
        feitas={pausaFeitas}
        respire={respire}
        trechos={trechos}
        feitosAte={pausaDoTrecho}
        onContinuar={() => irQuestao(q + 1)}
        onRevisar={irRevisar}
      />
    ) : tela === 'revisar' ? (
      <TelaRevisar
        retrato={retrato}
        total={total}
        estados={simulado.questoes.map((_, i) =>
          resp[i] ? 'respondida' : puladas.has(i) ? 'pulada' : 'sem resposta',
        )}
        confirmar={confirmar}
        faltam={faltam}
        entrega={entrega}
        onAbrir={irQuestao}
        onEntregar={entregar}
        onEntregarAssim={() => void enviarTudo()}
        onVoltar={() => setConfirmar(false)}
      />
    ) : tela === 'resultado' && correcao ? (
      <TelaResultado
        retrato={retrato}
        total={total}
        acertos={acertos}
        correcao={correcao}
        treinar={treinarTexto}
        onVer={verCorrecao}
      />
    ) : corr ? (
      <TelaCorrecao
        retrato={retrato}
        questao={questao}
        total={total}
        correcao={corr}
        suaResposta={suaResposta}
        treino={corr.aula !== null ? (treino?.[corr.aula] ?? null) : null}
        onTreinar={(href) => (abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href))}
      />
    ) : null

  const alturaBotao = retrato ? 72 : 84
  const botoes =
    tela === 'questao' ? (
      <>
        <Botao3
          onClick={pular}
          altura={alturaBotao}
          fonte={retrato ? 22 : 26}
          largura={retrato ? 'calc((100% - 10px) * 0.38)' : undefined}
          disabled={entrega.enviando}
        >
          {retrato ? 'Pular' : 'Pular por agora'}
        </Botao3>
        <Botao3
          primario
          onClick={() => avancar()}
          altura={alturaBotao}
          fonte={retrato ? 22 : 26}
          largura={retrato ? 'calc((100% - 10px) * 0.62)' : undefined}
        >
          {q >= ultima ? (retrato ? 'Revisar' : 'Revisar e entregar') : 'Próxima'}
        </Botao3>
      </>
    ) : tela === 'correcao' ? (
      (
        [
          ['Anterior', () => corrPasso(-1), q === 0, false, 'calc((100% - 20px) * 0.32)'],
          ['Resultado', irResultado, false, false, 'calc((100% - 20px) * 0.36)'],
          ['Próxima', () => corrPasso(1), q >= ultima, true, 'calc((100% - 20px) * 0.32)'],
        ] as const
      ).map(([rotulo, onClick, disabled, primario, largura]) => (
        <Botao3
          key={rotulo}
          primario={primario}
          onClick={onClick}
          disabled={disabled}
          altura={alturaBotao}
          fonte={retrato ? 18 : 26}
          largura={retrato ? largura : undefined}
          style={retrato ? { padding: '0 8px' } : undefined}
        >
          {rotulo}
        </Botao3>
      ))
    ) : null

  return (
    <div
      ref={ref}
      data-simulado-explorador=""
      data-retrato={retrato ? '' : undefined}
      data-tela={tela}
      className="flex w-full select-none flex-col"
      style={{
        minHeight: 'calc(100dvh - 2rem)',
        gap: retrato ? 8 : 16,
        color: T.tinta,
        fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
      }}
    >
      <BarraDoSimulado
        retrato={retrato}
        titulo={simulado.titulo}
        contador={comQuestao ? `${q + 1}/${total}` : null}
        contadorLongo={comQuestao ? `Questão ${q + 1} de ${total}` : `${total} questões`}
        pontos={pontos}
        ouvir={ouvir}
        ouvirChave={`${tela}:${q}:${confirmar}`}
        onOuvir={
          naQuestao === null
            ? undefined
            : () => {
                medidor.ouviu(naQuestao)
                guardarMedidas(attemptId, noAparelho.current, medidor)
              }
        }
        onSair={() => void sair()}
        saindo={saindo}
      />
      <Palco retrato={retrato} folha={comQuestao}>
        {telaAtual}
      </Palco>
      {aviso ? (
        <p
          role="alert"
          className="m-0 rounded-2xl px-4 py-2 text-center"
          style={{
            background: T.avisoFundo,
            boxShadow: `0 0 0 2px ${T.avisoLinha}`,
            fontWeight: 800,
          }}
        >
          {aviso}
        </p>
      ) : null}
      <div className={retrato ? 'flex flex-col gap-3' : 'flex items-end justify-between gap-4'}>
        <ZappyDoSimulado
          fala={fala}
          retrato={retrato}
          expressao={
            tela === 'resultado'
              ? 'celebrating'
              : tela === 'correcao' && !corr?.acertou
                ? 'thinking'
                : 'happy'
          }
        />
        {botoes ? (
          <div className="flex items-center" style={{ gap: retrato ? 10 : 14 }}>
            {botoes}
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ── A abertura fora da tentativa (a ficha do Kids) ────────────────────────────────────────

/**
 * A ficha do simulado: a mesma abertura, com a ação de quem hospeda (Começar, Continuar ou Ver o
 * resultado). Sem tentativa ainda: as bolinhas vazias e nada guardado.
 */
export function AberturaDoSimulado({
  content,
  acao,
  mensagem,
  onSair,
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: Readonly<{ rotulo: string; onClick: () => void; disabled?: boolean }> | null
  mensagem?: string | null
  onSair: () => void
}>) {
  const [ref, retrato] = useRetrato(LARGURA_SIMULADO)
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  const total = simulado.questoes.length
  const abertura = textosDaAbertura(simulado, retrato)
  return (
    <div
      ref={ref}
      data-simulado-explorador=""
      data-tela="ficha"
      className="flex w-full select-none flex-col"
      style={{
        minHeight: 'calc(100dvh - 2rem)',
        gap: retrato ? 8 : 16,
        color: T.tinta,
        fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
      }}
    >
      <BarraDoSimulado
        retrato={retrato}
        titulo={simulado.titulo}
        contador={null}
        contadorLongo={`${total} questões`}
        pontos={simulado.questoes.map((_, i) => ({
          estado: 'vazia',
          atual: false,
          inicioDeTrecho: i > 0 && simulado.trechos.some((t) => t.inicio === i),
        }))}
        ouvir={abertura.ouvir}
        ouvirChave="ficha"
        onSair={onSair}
        saindo={false}
      />
      <Palco retrato={retrato} folha={false}>
        <TelaAbertura
          retrato={retrato}
          cartoes={abertura.cartoes}
          relogio={abertura.relogio}
          acao={acao}
          mensagem={mensagem}
        />
      </Palco>
      <ZappyDoSimulado
        fala="Oi! Hoje é dia de simulado. Eu leio as questões para você."
        retrato={retrato}
      />
    </div>
  )
}
