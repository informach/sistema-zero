'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  type ActivitySkipReason,
  EXAM_VOICE_MIN_SECONDS,
  examVoiceFormatOf,
} from '@sistemazero/core/activity-interactions'
import {
  type ActivityAssessmentPlanInput,
  ASSESSMENT_PLAN_DEFAULT,
  type AssessmentShareLevel,
} from '@sistemazero/core/activity-learning'
import {
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { FONTE_NUNITO, useRetrato } from '../games/explorador/m1-pecas'
import type { ResumoDoSimulado } from './api-do-realizador'
import { CalculadoraDoRealizador } from './calculadora-realizador'
import { BotaoDaConsulta, FolhaDeConsulta, type LugarDaConsulta } from './consulta-visionario'
import { type FalasDoSimulado, type PropsDoSimulado, useSimulado } from './estado'
import {
  type EnvioDoItem,
  ESTILO_DO_ITEM,
  GravadorDaFala,
  type ModoDaExplicacao,
  ModosDaExplicacao,
  QuadroDeDesenho,
  type QuadroDoItem,
  useTocarFala,
} from './explicacao-inventor'
import { type MidiaDaExplicacao, pngDoQuadro, type TracoDoQuadro } from './midia-da-explicacao'
import {
  type Correcao,
  EXPLICACAO_VAZIA,
  type Explicacao,
  explicacaoFeita,
  lerSimulado,
  type NotaDoItem,
  PARTES_VAZIAS,
  type Questao,
  rotuloDaMissao,
  type Simulado,
  textoDaExplicacao,
  textoDosPontos,
} from './modelo'
import { jogoDaAulaDoArquiteto } from './modelo-arquiteto'
import {
  aberturaDoArquiteto,
  avisoDeEntregaDoArquiteto,
  caminhosDaCorrecao,
  comoConferiuNaCorrecao,
  comoConferiuNoResultado,
  type Estrategia,
  ehCanguru,
  ehSegundaFase,
  enganosDoResultado,
  estrategiasDaProva,
  fraseDaMeta,
  leituraDaCorrecaoDoArquiteto,
  limiteDaParte,
  type Meta,
  metasDoArquiteto,
  metodosDaProva,
  type NotasDaRevisao,
  naOBMEP,
  nomeDoMetodo,
  planoEOQueAconteceu,
  pontosNoCanguru,
  pontosPorTrecho,
  porQueAsOutras,
  resumoDosItensC,
  rotuloDoTreinoDoArquiteto,
  suaRespostaNoArquiteto,
  textoDaPrimeiraVolta,
  textosDaPausaDoArquiteto,
  tituloDaAberturaDoArquiteto,
  valeTreinarNoArquiteto,
} from './modelo-arquiteto-telas'
import {
  AVISO_DA_CONSULTA_DE_COMPUTACAO,
  CONSULTA_DE_COMPUTACAO,
  ehDeComputacao,
  FALA_DA_CONSULTA_DE_COMPUTACAO,
  lembreteDeComputacao,
  rotuloDeSeguir,
} from './modelo-computacao'
import {
  leituraDaQuestaoDoInventor,
  separarSimbolos,
  type Unidade,
  unidadeDoPasso,
  unidadesDaProva,
} from './modelo-inventor-telas'
import {
  avisoDaConsultaDoRealizador,
  avisoDaConsultaSobre,
  CONSULTA_DO_REALIZADOR,
  CRITERIOS_DO_REALIZADOR,
  calculadoraEConsulta,
  type EscolhaDaCalculadora,
  ehDeFinancas,
  ehProvaOlimpica,
  escoposDoDiaDoRealizador,
  falaDaConsulta,
  falaDaEscolhaDaCalculadora,
  falaDaMeta,
  falaDaNotaDoRealizador,
  falaDasPartes,
  falaDoTempoDoRealizador,
  itemCNoResultado,
  jogoDaAulaDoRealizador,
  leituraDasPartes,
  lembreteDaSegundaVoltaDoRealizador,
  metaNaProva,
  metasDaProva,
  nomeDaConsulta,
  PLANO_NA_FICHA_DO_REALIZADOR,
  rotuloDoTreinoDoRealizador,
  simuladoSemQuebra,
  tempoFinalDoRealizador,
  textosDaAberturaDoRealizador,
  tituloDaAberturaDoRealizador,
} from './modelo-realizador'
import {
  CONSULTA_DE_EDUCACAO_FINANCEIRA,
  CRITERIOS_DO_VISIONARIO,
  escoposDoDia,
  estimativaNaCorrecao,
  estimativasEConsulta,
  jogoDaAulaDoVisionario,
  lembreteDaSegundaVolta,
  motivosDaProva,
  partesEmBranco,
  planoDeHojeCumprido,
  puladasPorMotivo,
  RESPIRE_DO_VISIONARIO,
  rotuloDoTreinoDoVisionario,
  type TrechosDeHoje,
  temPlanoDoDia,
  textoDaPrimeiraVoltaDoVisionario,
  textoDoNivel,
  textosDaAberturaDoVisionario,
} from './modelo-visionario'
import { useNotasDaRevisao } from './notas-da-revisao'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import { BotaoC, C, TecladoDeNumero } from './pecas-construtor'
import {
  BarraDoInventor,
  type EstadoDaUnidade,
  PlanoDoInventor,
  type TrechoDoPlano,
} from './pecas-inventor'
import {
  BotaoLerEmPartes,
  DepoisDoResultado,
  EscolhaDaCalculadoraNaProva,
  OndeAparece,
  PainelLerEmPartes,
  QuemVeOSeuResumo,
} from './pecas-realizador'
import {
  BarraDeMotivo,
  Estimativa,
  HojeEuFaco,
  Investigue,
  LembreteDaVolta,
  LinhaDaEstimativa,
  SeletorDeNivel,
} from './pecas-visionario'
import type { PlanoDoSimulado } from './plano-do-simulado'
import {
  ArgumentoEmPartes,
  BotaoVerificar,
  ChipsDeMetodo,
  Escolha,
  RevisaoComCriterios,
  TelaCorrecaoDoArquiteto,
  TelaCorrecaoDosItensDoArquiteto,
  TelaInicioDoArquiteto,
  TelaPausaDoArquiteto,
  TelaQuestaoDoArquiteto,
  TelaResultadoDoArquiteto,
  TelaVoltaDoArquiteto,
} from './telas-arquiteto'
import { TelaQuestaoDoConstrutor } from './telas-construtor'
import {
  type AbaDoItem,
  type ItemCorrigido,
  type QuadradoDoResultado,
  TelaItensDoInventor,
  TelaPlanoDoInventor,
  type TreinoDaCorrecao,
} from './telas-inventor'
import { rotuloDoJogo } from './treino-computacao'

/**
 * A casca do Arquiteto (13 e 14 anos) do player de prova, fiel ao protótipo do canvas do simulado
 * do Arquiteto (18/12/2026, `gen-arq/sim.py` e `discursiva.py`): a abertura "Meu plano" (na ordem
 * ou em duas voltas, a meta por trecho), riscar alternativas, "Conferi por" (o método) e "Vou
 * verificar", o plano ao lado com a meta de cada trecho, a pausa com o tempo real do trecho e a
 * dica, "Primeira volta feita" e a segunda volta só pelas pendentes, o aviso de entrega com a
 * regra da prova (OBMEP ou Canguru), o resultado com os quatro cartões e "Mostrar o processo ao
 * adulto", a correção com os dois caminhos, "Por que as outras não" e o "E se…?", e o item c em
 * três partes com a revisão pelos critérios e a nota que a criança se dá. O estado e o servidor
 * são os do `estado.tsx`; o plano vai pela prop `plano` (`plano-do-simulado.tsx`).
 *
 * Privacidade: como conferiu, o que riscou e o que deixou para verificar vão só no apoio de cada
 * resposta; o servidor esconde isso do adulto enquanto a criança não escolhe mostrar.
 *
 * O Visionário (15 a 17 anos) é esta casca um degrau acima (`faixa: 'visionario'`, canvas do
 * simulado do Visionário, `gen-vis/sim.py` e `discursiva.py`): a folha de consulta
 * (`consulta-visionario.tsx`), a estimativa acima das alternativas, pular com motivo e a dica da
 * segunda volta, "Hoje eu faço" e "Parar por hoje", "O que o adulto vê" (três níveis, gravados
 * pelo plano) e, na correção, a estimativa e o Investigue (`pecas-visionario.tsx`; textos em
 * `modelo-visionario.tsx`). O Arquiteto não muda.
 *
 * O Realizador (18 anos ou mais) é o Visionário um degrau acima (`faixa: 'realizador'`, canvas do
 * simulado do Realizador, `gen-real/sim.py` e `discursiva.py`): a calculadora na folha
 * ("Calculadora e consulta", `support.calculator` no "=" com a questão na tela), "Ler em partes",
 * a meta opcional (sem meta é o padrão), a escolha da calculadora na prova olímpica, "Onde isso
 * aparece" e "Quem vê o seu resumo" (o link para quem acompanha). Peças em `pecas-realizador.tsx`,
 * `calculadora-realizador.tsx`; textos em `modelo-realizador.tsx`. O Visionário não muda.
 */

const LARGURA_ARQUITETO = 980
/** Abaixo disto a barra de cima mostra só "21 de 30" e a estimativa abre com um toque. */
const LARGURA_ESTREITA = 1100
/** A questão em itens só tem duas colunas ao lado do plano daqui para cima; abaixo, o plano recolhe. */
const LARGURA_DOS_ITENS = 1160
const RESPIRE =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'
const SEM_PLANO = 'Não deu para guardar agora. Tente de novo.'

export type PropsDoArquiteto = PropsDoSimulado &
  Readonly<{
    gravarFala?: boolean
    midia?: MidiaDaExplicacao
    /** O plano da prova no servidor (sem ele, o plano fica só na tela). */
    plano?: PlanoDoSimulado
    /** Realizador: o resumo e os links para quem acompanha (sem ele, só a frase de "Só você"). */
    resumo?: ResumoDoSimulado
    /** Realizador: o endereço da página do resumo ("Ver o seu resumo"). */
    enderecoDoResumo?: string
    /** Realizador: onde abre a questão aberta (null = a prova não tem, ou não achou). */
    questaoAberta?: () => Promise<string | null>
    /** Realizador: a origem do Kids para o link do resumo (padrão: a da página). */
    origemDoLink?: string
  }>

type PlanoNaTela = Readonly<{
  strategy: Estrategia
  goalMinutes: Meta
  shareProcess: boolean
  /** Visionário: o que o adulto vê (null = ainda não escolheu: "Acertos e tempo"). */
  shareLevel: AssessmentShareLevel | null
  /** Visionário: o plano do dia (null = a prova toda). */
  todaySections: TrechosDeHoje
  /** Realizador, prova olímpica: a calculadora (null = ligada). */
  calculator: EscolhaDaCalculadora | null
}>

/** "questões 4 a 6": o lado do trecho no plano, quando a prova não tem meta de tempo. */
function questoesDoTrecho(unidades: readonly Unidade[], trecho: number): string {
  const numeros = unidades.filter((u) => u.trecho === trecho).map((u) => u.numero)
  const [a, b] = [numeros[0] ?? 1, numeros[numeros.length - 1] ?? 1]
  return a === b ? `questão ${a}` : `questões ${a} a ${b}`
}

/** A largura da casca está abaixo de cada limite? (sem medida, como no servidor, não está). */
function useAbaixoDe(ref: RefObject<HTMLDivElement | null>, ...limites: readonly number[]) {
  const [largura, setLargura] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setLargura(el.clientWidth)
    medir()
    window.addEventListener('resize', medir)
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    observador?.observe(el)
    return () => {
      window.removeEventListener('resize', medir)
      observador?.disconnect()
    }
  }, [ref])
  return limites.map((limite) => largura > 0 && largura < limite)
}

/** O invólucro (computador e celular em pé) com a barra, o plano e os botões. */
function Casca({
  retrato,
  tela,
  barra,
  plano,
  fala,
  aviso,
  botoes,
  children,
  refDoPalco,
  visionario = false,
  realizador = false,
  semPlano = false,
  lado,
  sobre,
}: Readonly<{
  retrato: boolean
  tela: string
  barra: ReactNode
  plano: ReactNode
  fala: string
  aviso: string | null
  botoes: ReactNode
  children: ReactNode
  refDoPalco: Ref<HTMLDivElement>
  /** Visionário: o rodapé fica sempre no mesmo lugar (grudado embaixo). */
  visionario?: boolean
  /** Realizador: a casca do Visionário, marcada como do Realizador. */
  realizador?: boolean
  /** Computador estreito, na questão em itens: o plano recolhe e abre pelo contador da barra. */
  semPlano?: boolean
  /** Visionário: a folha de consulta no lugar do plano ao lado (computador). */
  lado?: ReactNode
  /** Visionário: a folha de consulta por cima do enunciado (itens) ou da tela (celular). */
  sobre?: ReactNode
}>) {
  const recado = aviso ? (
    <p
      role="alert"
      className="m-0 rounded-2xl px-4 py-2 text-center"
      style={{ background: C.avisoFundo, boxShadow: `0 0 0 2px ${C.avisoLinha}`, fontWeight: 800 }}
    >
      {aviso}
    </p>
  ) : null
  /** Os botões presos embaixo: sempre no Visionário e no Realizador; no Arquiteto, com o plano recolhido. */
  const preso = visionario || semPlano
  return (
    <div
      ref={refDoPalco}
      data-simulado-arquiteto={visionario || realizador ? undefined : ''}
      data-simulado-visionario={visionario && !realizador ? '' : undefined}
      data-simulado-realizador={realizador ? '' : undefined}
      data-retrato={retrato ? '' : undefined}
      data-tela={tela}
      className="flex w-full select-none flex-col"
      style={{ minHeight: '100dvh', background: C.chao, color: C.tinta, fontFamily: FONTE_NUNITO }}
    >
      {barra}
      {retrato ? (
        <>
          <main className="flex flex-1 flex-col" style={{ padding: '8px 12px 12px', gap: 10 }}>
            {children}
            {sobre}
            {recado}
            <span className="sr-only" aria-live="polite">
              {fala}
            </span>
          </main>
          {botoes ? (
            <div
              className="sticky bottom-0 flex"
              style={{ gap: 8, padding: '10px 12px 14px', background: C.chao }}
            >
              {botoes}
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-1">
          {lado ?? (semPlano ? null : plano)}
          <main className="flex min-w-0 flex-1 flex-col" style={{ padding: '22px 26px' }}>
            <div
              className="relative mx-auto flex w-full flex-1 flex-col"
              style={{ maxWidth: 1080, gap: 14 }}
            >
              {children}
              {sobre}
              {recado}
              {semPlano ? (
                <span className="sr-only" aria-live="polite">
                  {fala}
                </span>
              ) : null}
              {botoes ? (
                <div
                  data-rodape=""
                  className={
                    preso
                      ? 'sticky bottom-0 flex flex-wrap items-center'
                      : 'flex flex-wrap items-center'
                  }
                  style={
                    preso
                      ? { gap: 12, marginTop: 'auto', padding: '8px 0', background: C.chao }
                      : { gap: 12 }
                  }
                >
                  {botoes}
                </div>
              ) : null}
            </div>
          </main>
        </div>
      )}
    </div>
  )
}

function falasDoArquiteto(
  unidades: readonly Unidade[],
  daUnidade: readonly number[],
  simulado: Simulado,
  verificar: () => number,
  /** Visionário: a pausa deste trecho cumpre o plano do dia? */
  cumprido: (trecho: number) => boolean = () => false,
): FalasDoSimulado {
  const n = (i: number) => unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
  return {
    inicio: 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.',
    questao: (i) => {
      const item = simulado.questoes[i]?.item
      return item
        ? `Questão ${n(i)}, item ${item.letra}. Toque em Ouvir se quiser que eu leia.`
        : `Questão ${n(i)}. Toque em Ouvir se quiser que eu leia.`
    },
    marcado: 'Marcado. Como você conferiu, ou vai verificar depois?',
    pulou: 'Tudo bem. Ela fica no plano para depois.',
    pausa: (t) =>
      cumprido(t)
        ? 'Você fez o que planejou para hoje. Pode parar ou continuar.'
        : `Fim do trecho ${t + 1}. Hora de olhar o plano.`,
    todas: () =>
      verificar()
        ? 'Esse é o plano da prova. Volte nas amarelas antes de entregar.'
        : 'Esse é o plano da prova. Quando quiser, entregue.',
    irRevisar: () => 'Esse é o plano da prova.',
    confirmar: () => 'Antes de entregar: veja o que falta e o que ficou para verificar.',
    entregando: 'Entregando…',
    entregue: 'Pronto! Agora dá para ver a correção de cada questão.',
    naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
    resultado: 'Esse é o seu resultado.',
    acertou: (k) => `Você acertou a ${n(k)}.`,
    vamosVer: (k) => `Vamos ver a ${n(k)} juntos.`,
    bandeira: (ligada) => (ligada ? 'Anotado como hipótese.' : 'Tirei a marca.'),
    confianca: (marca) =>
      marca === 'verificar'
        ? 'Anotado como hipótese. Ela aparece amarela no plano e entra na segunda volta.'
        : 'Tirei a marca.',
    semResposta: 'Responda primeiro. Depois diga como conferiu.',
    tirouConferi: 'Você mudou a resposta, então tirei o “como conferi”. Confira a nova.',
    tempo: (ligado) =>
      ligado
        ? ehDeComputacao(simulado)
          ? 'Mostrando o tempo. Ele não muda o seu resultado.'
          : 'Mostrando o tempo. A sua meta de cada trecho aparece no plano.'
        : 'Escondi o tempo. Ele continua indo para o relatório.',
    metodo: (metodo) => {
      const nome = nomeDoMetodo(metodo, metodosDaProva(simulado))
      return nome ? `Anotado: ${nome.toLowerCase()}.` : 'Tirei a marca.'
    },
    riscou: (letra, riscada) =>
      riscada
        ? `Riscada a ${letra}. Ela continua lá se você mudar de ideia.`
        : `Voltou a alternativa ${letra}.`,
    primeiraVolta: 'Primeira volta feita. Agora as que ficaram.',
    fimDaSegundaVolta: 'Fim da segunda volta. Veja o plano e entregue quando quiser.',
  }
}

const modoInicial = (e: Explicacao | null | undefined): ModoDaExplicacao =>
  e && !textoDaExplicacao(e).trim() && e.desenho
    ? 'desenhar'
    : e && !textoDaExplicacao(e).trim() && e.fala
      ? 'falar'
      : 'escrever'

/** O plano da prova: o do servidor (lido uma vez) e o que a criança escolhe na tela. */
function usePlanoDaProva(api: PlanoDoSimulado | undefined, regua: ReturnType<typeof metasDaProva>) {
  // Cada prova tem as suas metas: a lida do servidor só vale se estiver entre elas.
  const [plano, setPlano] = useState<PlanoNaTela>({
    strategy: ASSESSMENT_PLAN_DEFAULT.strategy,
    goalMinutes: regua.padrao,
    shareProcess: ASSESSMENT_PLAN_DEFAULT.shareProcess,
    shareLevel: ASSESSMENT_PLAN_DEFAULT.shareLevel,
    todaySections: ASSESSMENT_PLAN_DEFAULT.todaySections,
    calculator: ASSESSMENT_PLAN_DEFAULT.calculator,
  })
  const ref = useRef(plano)
  ref.current = plano
  const mexeu = useRef(new Set<keyof PlanoNaTela>())
  const [aviso, setAviso] = useState<string | null>(null)
  const montado = useRef(true)
  useEffect(
    () => () => {
      montado.current = false
    },
    [],
  )
  useEffect(() => {
    if (!api) return
    let vivo = true
    api
      .ler()
      .then((lido) => {
        if (!vivo) return
        // O que a criança já mudou na tela vale mais que a leitura atrasada.
        const antes = ref.current
        const proximo: PlanoNaTela = {
          strategy: mexeu.current.has('strategy') ? antes.strategy : lido.strategy,
          goalMinutes: mexeu.current.has('goalMinutes')
            ? antes.goalMinutes
            : metaNaProva(regua, lido.goalMinutes),
          shareProcess: mexeu.current.has('shareProcess') ? antes.shareProcess : lido.shareProcess,
          shareLevel: mexeu.current.has('shareLevel')
            ? antes.shareLevel
            : (lido.shareLevel ?? null),
          todaySections: mexeu.current.has('todaySections')
            ? antes.todaySections
            : (lido.todaySections ?? null),
          calculator: mexeu.current.has('calculator')
            ? antes.calculator
            : (lido.calculator ?? null),
        }
        ref.current = proximo
        setPlano(proximo)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [api, regua])
  /**
   * Muda o plano na tela e grava. Falha de rede: a estratégia, a meta e o plano do dia ficam só na
   * tela; o "Mostrar ao adulto" (e, no Visionário, o nível) volta ao que era, com um aviso curto.
   */
  function mudar(input: ActivityAssessmentPlanInput) {
    const antes = ref.current
    const proximo = { ...antes, ...input } as PlanoNaTela
    for (const chave of Object.keys(input) as (keyof PlanoNaTela)[]) mexeu.current.add(chave)
    ref.current = proximo
    setPlano(proximo)
    setAviso(null)
    if (!api) return
    api.gravar(input).catch(() => {
      if (!montado.current) return
      if (input.shareProcess === undefined && input.shareLevel === undefined) return
      ref.current = {
        ...ref.current,
        ...(input.shareProcess !== undefined ? { shareProcess: antes.shareProcess } : {}),
        ...(input.shareLevel !== undefined ? { shareLevel: antes.shareLevel } : {}),
      }
      setPlano(ref.current)
      setAviso(SEM_PLANO)
    })
  }
  return { plano, ref, aviso, mudar }
}

export function PlayerDoArquiteto({
  abrirTreino,
  outraProva,
  gravarFala = false,
  midia,
  plano: planoApi,
  pularAbertura: _pularAbertura,
  faixa = 'arquiteto',
  resumo: resumoApi,
  enderecoDoResumo,
  questaoAberta: questaoAbertaDe,
  origemDoLink,
  simulado: simuladoDoConteudo,
  ...props
}: PropsDoArquiteto &
  Readonly<{
    simulado: Simulado
    /**
     * A faixa da casca: o Arquiteto, o Visionário (o Arquiteto um degrau acima) ou o Realizador (o
     * Visionário um degrau acima).
     */
    faixa?: 'arquiteto' | 'visionario' | 'realizador'
  }>) {
  const realizador = faixa === 'realizador'
  // O Realizador liga todas as peças do Visionário e as dele.
  const visionario = faixa === 'visionario' || realizador
  const nomeDaFaixa = realizador
    ? 'Simulado do Realizador'
    : visionario
      ? 'Simulado do Visionário'
      : 'Simulado do Arquiteto'
  // No Realizador, "R$ 6,50" e "5 kg" não quebram a linha (só nos textos da questão).
  const simulado = useMemo(
    () => (realizador ? simuladoSemQuebra(simuladoDoConteudo) : simuladoDoConteudo),
    [realizador, simuladoDoConteudo],
  )
  const educacaoFinanceira = ehDeFinancas(simulado)
  /** A prova de Computação: sem conta, sem calculadora, sem meta de tempo e com a consulta dela. */
  const computacao = ehDeComputacao(simulado)
  const olimpica = realizador && ehProvaOlimpica(simulado)
  /** A prova de Matemática (Arquiteto e Visionário): as metas e os pontos são os de cada prova. */
  const matematica = !realizador && !educacaoFinanceira && !computacao
  const [ref, retrato] = useRetrato(LARGURA_ARQUITETO)
  const [estreita = false, itensEstreitos = false] = useAbaixoDe(
    ref,
    LARGURA_ESTREITA,
    LARGURA_DOS_ITENS,
  )
  const unidades = useMemo(() => unidadesDaProva(simulado), [simulado])
  const daUnidade = useMemo(() => unidadeDoPasso(unidades), [unidades])
  const verificarRef = useRef(0)
  /** Visionário: a pausa do trecho cumpre o plano do dia? (lido na hora da pausa). */
  const cumpridoRef = useRef<(trecho: number) => boolean>(() => false)
  const falas = useMemo(() => {
    const doArquiteto = falasDoArquiteto(
      unidades,
      daUnidade,
      simulado,
      () => verificarRef.current,
      (t) => cumpridoRef.current(t),
    )
    return realizador ? { ...doArquiteto, tempo: falaDoTempoDoRealizador } : doArquiteto
  }, [unidades, daUnidade, simulado, realizador])
  const regua = useMemo(
    () =>
      matematica
        ? metasDoArquiteto(simulado)
        : metasDaProva({ realizador, financas: educacaoFinanceira }),
    [matematica, simulado, realizador, educacaoFinanceira],
  )
  const doPlano = usePlanoDaProva(planoApi, regua)
  const { plano } = doPlano
  const estado = useSimulado({
    ...props,
    // A abertura é o plano: a tentativa nova sempre mostra (a ficha só mostra os cartões).
    pularAbertura: false,
    simulado,
    faixa,
    falas,
    comBandeira: true,
    comConferi: true,
    comRelogio: true,
    comMetodo: true,
    comRiscar: true,
    comVisionario: visionario,
    comCalculadora: realizador,
    duasVoltas: () => doPlano.ref.current.strategy === 'two_passes',
  })
  const {
    ultima,
    tela,
    q,
    resp,
    marcadas,
    conferidas,
    metodos,
    riscadas,
    volta,
    tempoDosTrechos,
    explicacoes,
    quantasMarcadas,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    entrega,
    treino,
    encerrada,
    correcao,
    tempoAVista,
  } = estado
  verificarRef.current = quantasMarcadas
  const outra = useOutraProva(!!correcao, outraProva)
  const M = unidades.length
  const questao = simulado.questoes[q] as Questao
  const unidadeAtual = daUnidade[q] ?? 0
  const unidade = unidades[unidadeAtual] as Unidade
  const trechos = simulado.trechos.length
  const comQuestao = tela === 'questao' || tela === 'correcao'
  const comFala = gravarFala && !!midia
  // As metas (30 min ou mais por trecho) são das provas longas: a de Computação inteira leva 35.
  const meta = computacao ? 0 : plano.goalMinutes
  const duas = plano.strategy === 'two_passes'
  const canguru = ehCanguru(simulado)
  // Arquiteto e Visionário: a nota do item c é a da própria pessoa e entra no resultado. No
  // Realizador, a tela só mostra a que a pessoa se deu.
  const revisao = useNotasDaRevisao(props.initial.attempt.id, simulado, explicacoes)
  const notas: NotasDaRevisao = realizador ? simulado.questoes.map(() => null) : revisao.notas
  // Realizador: a calculadora (desligada só na olímpica "como na OBMEP"), "Ler em partes" e o visor.
  const calculadoraLigada = realizador && !computacao && !(olimpica && plano.calculator === 'off')
  const [partesAbertas, setPartesAbertas] = useState(false)
  const [visor, setVisor] = useState('')
  /** Realizador: onde abre a questão aberta (lido uma vez, no resultado). */
  const [questaoAberta, setQuestaoAberta] = useState<string | null>(null)
  const questaoAbertaRef = useRef(questaoAbertaDe)
  // A questão aberta é da prova intermediária de Matemática.
  questaoAbertaRef.current = educacaoFinanceira || computacao ? undefined : questaoAbertaDe
  const pediuQuestaoAberta = useRef(false)
  useEffect(() => {
    const ler = questaoAbertaRef.current
    if (!encerrada || !ler || pediuQuestaoAberta.current) return
    pediuQuestaoAberta.current = true
    let vivo = true
    ler()
      .then((href) => {
        if (vivo) setQuestaoAberta(href)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [encerrada])

  // ── Visionário: o plano do dia, a consulta e o motivo de pular ──
  const planoDoDia = visionario && temPlanoDoDia(simulado)
  const hoje: TrechosDeHoje = planoDoDia ? plano.todaySections : null
  /** O trecho em que esta sessão começou (o plano do dia conta daqui). */
  const comecoDaSessao = useRef<number | null>(null)
  if (comecoDaSessao.current === null && tela === 'questao' && !encerrada)
    comecoDaSessao.current = questao.trecho
  const cumprido = (t: number) => planoDeHojeCumprido(hoje, t, comecoDaSessao.current ?? 0)
  cumpridoRef.current = cumprido
  const [consultaAberta, setConsultaAberta] = useState(false)
  const consultaNaTela = visionario && consultaAberta && comQuestao
  // Abrir a folha com a questão na tela (ou abrir outra questão com a folha aberta) manda
  // `consulted` uma vez.
  const consultaNaQuestao = consultaNaTela && tela === 'questao' && !encerrada ? q : null
  const consultarRef = useRef(estado.consultar)
  consultarRef.current = estado.consultar
  useEffect(() => {
    if (consultaNaQuestao !== null) consultarRef.current()
  }, [consultaNaQuestao])
  const alternarConsulta = () => {
    const abrir = !consultaAberta
    setConsultaAberta(abrir)
    estado.setFala(
      realizador
        ? falaDaConsulta(abrir, calculadoraLigada)
        : abrir
          ? computacao
            ? FALA_DA_CONSULTA_DE_COMPUTACAO
            : 'A folha de consulta: fórmulas e convenções. Consultar não tira ponto.'
          : 'Fechei a folha. Ela continua aqui em cima.',
    )
  }
  const [motivoDe, setMotivoDe] = useState<number | null>(null)
  const pedindoMotivo = visionario && tela === 'questao' && !encerrada && motivoDe === q
  const pedirMotivo = () => {
    setMotivoDe(q)
    setConsultaAberta(false)
    estado.setFala('Antes de pular: por quê? Isso guia a sua segunda volta.')
  }
  const pularPor = (motivo: ActivitySkipReason) => {
    setMotivoDe(null)
    estado.pularPor(
      motivo,
      motivo === 'none'
        ? duas
          ? 'Pulada. Ela volta na segunda volta.'
          : 'Pulada. Ela fica no plano para depois.'
        : duas
          ? 'Anotado. Ela volta com o motivo na segunda volta.'
          : 'Anotado. O motivo fica no plano para depois.',
    )
  }
  const pular = visionario ? pedirMotivo : estado.pular
  /** Computador estreito: a questão com a estimativa aberta (fechada, é uma linha só). */
  const [estimandoEm, setEstimandoEm] = useState<number | null>(null)
  /** Na correção: o valor do Investigue de cada questão (null = o da questão). */
  const [investigados, setInvestigados] = useState<Record<string, number>>({})

  // O relógio à vista anda de 15 em 15 segundos (os minutos na barra e no plano).
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tempoAVista || encerrada) return
    const id = setInterval(() => setTique((n) => n + 1), 15_000)
    return () => clearInterval(id)
  }, [tempoAVista, encerrada])
  const minutos = Math.floor(estado.tempoDeProvaMs() / 60_000)
  // O Realizador não mostra a duração da prova: o tempo não entra no resultado.
  const minutosNaBarra = realizador ? `${minutos} min` : `${minutos} min de ${simulado.minutos}`
  const tempoTexto = tempoAVista
    ? tela === 'inicio'
      ? 'Tempo à vista'
      : minutosNaBarra
    : 'Mostrar o tempo'
  const tempo = { aVista: tempoAVista, texto: tempoTexto, onAlternar: estado.alternarTempo }
  const msDasQuestoes = estado.tempoDasQuestoesMs()
  const msDoTrecho = (t: number) => {
    const trecho = simulado.trechos[t]
    if (!trecho) return 0
    let soma = 0
    for (let i = trecho.inicio; i <= trecho.fim; i++) soma += msDasQuestoes[i] ?? 0
    return soma
  }

  // ── O item c: o quadro, a fala e os envios (fora da tela do item, para sobreviver à troca) ──
  const [modos, setModos] = useState<Record<string, ModoDaExplicacao>>({})
  const [quadros, setQuadros] = useState<Record<string, QuadroDoItem>>({})
  const quadrosRef = useRef(quadros)
  quadrosRef.current = quadros
  const enviados = useRef<Record<string, number>>({})
  const [envios, setEnvios] = useState<
    Record<string, { desenho?: EnvioDoItem; fala?: EnvioDoItem }>
  >({})
  const [imagens, setImagens] = useState<Record<string, string>>({})
  const [linksDaFala, setLinksDaFala] = useState<Record<string, string>>({})
  /** Os critérios marcados na revisão do item c (só do aparelho) e se a revisão está aberta. */
  const [criterios, setCriterios] = useState<Record<string, boolean[]>>({})
  const [revisando, setRevisando] = useState<Record<string, boolean>>({})
  const criteriosNaTela = useRef<HTMLElement>(null)
  /** Na correção: o "E se…?" aberto e a resposta escolhida na comparação. */
  const [eSesAbertos, setESesAbertos] = useState<Record<string, boolean>>({})
  const [comparadas, setComparadas] = useState<Record<string, 0 | 1>>({})
  const tocar = useTocarFala()
  const mudarEnvio = (stepId: string, tipo: 'desenho' | 'fala', valor: EnvioDoItem) =>
    setEnvios((antes) => ({ ...antes, [stepId]: { ...antes[stepId], [tipo]: valor } }))
  const mudarQuadro = (stepId: string, mudar: (q: QuadroDoItem) => QuadroDoItem) => {
    const proximo = mudar(quadrosRef.current[stepId] ?? { tracos: [], versao: 0 })
    quadrosRef.current = { ...quadrosRef.current, [stepId]: proximo }
    setQuadros(quadrosRef.current)
  }
  const modoDe = (index: number): ModoDaExplicacao => {
    const stepId = simulado.questoes[index]?.stepId ?? ''
    return modos[stepId] ?? modoInicial(explicacoes[index])
  }

  function enviarQuadro(index: number) {
    const stepId = simulado.questoes[index]?.stepId
    if (!stepId || !midia) return
    const quadro = quadrosRef.current[stepId]
    if (!quadro?.tracos.length || enviados.current[stepId] === quadro.versao) return
    const tracos: readonly TracoDoQuadro[] = quadro.tracos
    enviados.current[stepId] = quadro.versao
    mudarEnvio(stepId, 'desenho', 'enviando')
    void estado
      .naFila(async () => {
        const png = await (midia.png ?? pngDoQuadro)(tracos)
        const { ref: desenho } = await midia.enviarDesenho(stepId, png)
        if (quadrosRef.current[stepId]?.tracos.length)
          estado.explicar(index, (e) => ({ ...e, desenho }))
        mudarEnvio(stepId, 'desenho', null)
      })
      .catch(() => {
        enviados.current[stepId] = -1
        mudarEnvio(stepId, 'desenho', 'erro')
      })
  }
  const enviarQuadroRef = useRef(enviarQuadro)
  enviarQuadroRef.current = enviarQuadro
  const quadroAberto =
    tela === 'questao' && !encerrada && questao.tipo === 'explicacao' && modoDe(q) === 'desenhar'
      ? q
      : null
  useEffect(() => {
    if (quadroAberto === null) return
    return () => enviarQuadroRef.current(quadroAberto)
  }, [quadroAberto])
  const desenhoGuardado =
    quadroAberto !== null && explicacoes[quadroAberto]?.desenho
      ? (simulado.questoes[quadroAberto]?.stepId ?? null)
      : null
  useEffect(() => {
    if (!desenhoGuardado || !midia || imagens[desenhoGuardado]) return
    if (quadrosRef.current[desenhoGuardado]?.tracos.length) return
    let vivo = true
    midia
      .linkDoDesenho(desenhoGuardado)
      .then((url) => {
        if (vivo) setImagens((antes) => ({ ...antes, [desenhoGuardado]: url }))
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [desenhoGuardado, midia, imagens])

  function enviarFala(index: number, audio: Blob, segundos: number) {
    const stepId = simulado.questoes[index]?.stepId
    if (!stepId || !midia) return
    mudarEnvio(stepId, 'fala', 'enviando')
    void estado
      .naFila(async () => {
        const { ref: fala, url } = await midia.enviarFala(
          stepId,
          audio,
          Math.max(EXAM_VOICE_MIN_SECONDS, segundos),
        )
        estado.explicar(index, (e) => ({ ...e, fala }))
        setLinksDaFala((antes) => ({ ...antes, [stepId]: url }))
        mudarEnvio(stepId, 'fala', null)
      })
      .catch(() => mudarEnvio(stepId, 'fala', 'erro'))
  }
  function ouvirFala(index: number) {
    const stepId = simulado.questoes[index]?.stepId
    const guardada = explicacoes[index]?.fala
    if (!stepId) return
    const link = linksDaFala[stepId]
    if (link) return tocar(link)
    const formato = guardada ? examVoiceFormatOf(guardada.key) : null
    if (!midia || !formato) return
    void midia
      .linkDaFala(stepId, formato)
      .then((url) => {
        setLinksDaFala((antes) => ({ ...antes, [stepId]: url }))
        tocar(url)
      })
      .catch(() => undefined)
  }

  // ── O estado de cada questão (a questão em itens é uma só) ──
  const estados: EstadoDaUnidade[] = unidades.map((u, k) => {
    const feitos = u.passos.filter((i) => resp[i]).length
    const verificar = u.passos.some((i) => resp[i] && marcadas[i])
    const conferi = !verificar && feitos === u.passos.length && u.passos.every((i) => conferidas[i])
    const certa = correcao
      ? u.passos.every((i) =>
          simulado.questoes[i]?.tipo === 'explicacao'
            ? realizador || (notas[i] ?? 10) > 2
            : correcao[i]?.acertou,
        )
      : false
    /** Arquiteto e Visionário: os itens a e b certos, e o item c ainda sem a nota da pessoa. */
    const semNota =
      certa &&
      !realizador &&
      u.passos.some((i) => simulado.questoes[i]?.tipo === 'explicacao' && notas[i] === null)
    const e: EstadoDaUnidade['estado'] = correcao
      ? certa
        ? 'certa'
        : 'errada'
      : feitos === u.passos.length
        ? 'respondida'
        : feitos > 0
          ? 'em parte'
          : u.passos.some((i) => puladas.has(i))
            ? 'pulada'
            : 'sem resposta'
    const dito =
      e === 'certa'
        ? semNota
          ? 'acertou a e b, falta a sua nota no c'
          : 'acertou'
        : e === 'errada'
          ? 'vale treinar'
          : e === 'em parte'
            ? `${feitos} de ${u.passos.length} itens`
            : e
    return {
      numero: u.numero,
      estado: e,
      conferi: !correcao && conferi,
      verificar: !correcao && verificar,
      atual: comQuestao && unidadeAtual === k,
      aria: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, ${dito}${
        !correcao && conferi ? ', conferida' : !correcao && verificar ? ', vai verificar' : ''
      }`,
    }
  })
  const inicios = new Set(
    unidades.flatMap((u, k) => (k > 0 && unidades[k - 1]?.trecho !== u.trecho ? [k] : [])),
  )
  const abrirUnidade = (k: number) => {
    const u = unidades[k]
    if (!u) return
    if (encerrada) return estado.verCorrecao(u.passos[0])
    estado.irQuestao(u.passos.find((i) => !resp[i]) ?? (u.passos[0] as number))
  }
  // No Canguru: quanto vale cada questão do trecho, junto da meta.
  const valores = matematica ? pontosPorTrecho(simulado) : null
  const trechosDoPlano: TrechoDoPlano[] = simulado.trechos.map((_, t) => {
    const daqui = unidades.flatMap((u, k) => (u.trecho === t ? [k] : []))
    const valor = valores ? `vale ${valores[t]} · ` : ''
    const atual = comQuestao && questao.trecho === t
    return {
      nome: trechos > 1 ? `Trecho ${t + 1}` : 'Questões',
      lado:
        tempoAVista && atual && !encerrada
          ? meta
            ? `${valor}${Math.floor(msDoTrecho(t) / 60_000)} de ${meta} min`
            : `${Math.floor(msDoTrecho(t) / 60_000)} min`
          : meta
            ? `${valor}meta ${meta} min`
            : computacao
              ? questoesDoTrecho(unidades, t)
              : 'sem meta',
      atual,
      unidades: daqui,
    }
  })

  // ── A abertura, a pausa, a primeira volta e o plano em tela cheia ──
  const abertura = realizador
    ? textosDaAberturaDoRealizador(simulado, planoDoDia)
    : visionario
      ? aberturaDoArquiteto(simulado, textosDaAberturaDoVisionario(simulado))
      : { ...aberturaDoArquiteto(simulado), adulto: undefined }
  // Uma questão só (a questão aberta do Realizador): sem estratégia de voltas.
  const estrategias = M > 1 ? estrategiasDaProva(M) : []
  const hojeEuFaco = planoDoDia ? (
    <HojeEuFaco
      retrato={retrato}
      escopos={realizador ? escoposDoDiaDoRealizador(simulado) : escoposDoDia(simulado)}
      hoje={hoje}
      onHoje={(todaySections) => {
        doPlano.mudar({ todaySections })
        estado.setFala(
          todaySections === null
            ? 'A prova toda hoje.'
            : `Hoje, ${todaySections === 1 ? '1 trecho' : `${todaySections} trechos`}. Na pausa, dá para parar com tudo guardado.`,
        )
      }}
    />
  ) : null
  const escolhaDaCalculadora = olimpica ? (
    <EscolhaDaCalculadoraNaProva
      retrato={retrato}
      valor={plano.calculator ?? 'on'}
      onEscolher={(calculator) => {
        doPlano.mudar({ calculator })
        estado.setFala(falaDaEscolhaDaCalculadora(calculator))
      }}
    />
  ) : null
  const escolhasDoPlano = {
    estrategias,
    estrategia: plano.strategy,
    meta,
    ...(computacao
      ? { metas: [] }
      : realizador
        ? { metas: regua.metas, tituloDaMeta: 'Meta de tempo por trecho (opcional)' }
        : {
            metas: regua.metas,
            ...(matematica ? { fraseDaMeta: fraseDaMeta(simulado, meta) } : {}),
          }),
    extra:
      hojeEuFaco || escolhaDaCalculadora ? (
        <>
          {hojeEuFaco}
          {escolhaDaCalculadora}
        </>
      ) : undefined,
    onEstrategia: (strategy: Estrategia) => {
      doPlano.mudar({ strategy })
      estado.setFala(
        strategy === 'two_passes'
          ? 'Duas voltas: na primeira, pule sem medo.'
          : 'Na ordem: uma de cada vez.',
      )
    },
    onMeta: (goalMinutes: Meta) => {
      doPlano.mudar({ goalMinutes })
      estado.setFala(falaDaMeta(goalMinutes))
    },
  }
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = unidades.filter((u) => u.trecho <= pausaDoTrecho).length
  const hojeCumprido = tela === 'pausa' && cumprido(pausaDoTrecho)
  const pausaTitulo = hojeCumprido
    ? 'Plano de hoje cumprido'
    : `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}`
  const respire = visionario ? RESPIRE_DO_VISIONARIO : RESPIRE
  const pausaFeitas = `${vistas} de ${M} questões já vistas`
  const fimDaPausa = simulado.trechos[pausaDoTrecho]?.fim ?? q
  const pausa = textosDaPausaDoArquiteto({
    meta,
    estrategia: plano.strategy,
    tempoDoTrecho: tempoDosTrechos[pausaDoTrecho] ?? msDoTrecho(pausaDoTrecho),
    semResposta: simulado.questoes.filter((_, i) => i <= fimDaPausa && !resp[i]).length,
    verificar: quantasMarcadas,
    comMeta: !computacao,
  })
  const pendentes = estado.pendentes()
  const textoDaVolta = visionario
    ? textoDaPrimeiraVoltaDoVisionario(simulado, pendentes, estado.motivos)
    : textoDaPrimeiraVolta(simulado, pendentes)
  const explicacaoDoPlano = quantasMarcadas
    ? 'As amarelas são hipóteses que você quis verificar. Toque numa questão para ver ou mudar.'
    : 'Toque numa questão para ver ou mudar. Quando quiser, entregue.'
  const aviso = avisoDeEntregaDoArquiteto(simulado, resp, quantasMarcadas)
  const podeSegundaVolta = !encerrada && duas && volta === 1 && pendentes.length > 0

  // ── O resultado ──
  const corrigiveis = simulado.questoes.flatMap((x, i) => (x.tipo === 'explicacao' ? [] : [i]))
  const acertos = correcao ? corrigiveis.filter((i) => correcao[i]?.acertou).length : 0
  const explicadas = simulado.questoes.length - corrigiveis.length
  const acertosTxt =
    !realizador && ehSegundaFase(simulado)
      ? `Itens a e b: ${acertos} de ${corrigiveis.length}`
      : `Acertou ${acertos} de ${corrigiveis.length}`
  const pontosDaProva = textoDosPontos(correcao)
  const resultadoTxt = pontosDaProva ? `${acertosTxt} · ${pontosDaProva}` : acertosTxt
  // Embaixo dos acertos: os itens c; no Canguru do Arquiteto e do Visionário, os pontos da prova.
  const adulto = realizador
    ? itemCNoResultado(explicadas)
    : (resumoDosItensC(simulado, notas) ??
      (matematica && correcao ? pontosNoCanguru(simulado, correcao) : null))
  const tempoFinal = estado.relogioFoiVisto
    ? realizador
      ? tempoFinalDoRealizador(minutos)
      : `em ${minutos} min, de ${simulado.minutos}`
    : null
  const conferidoNaProva = correcao
    ? comoConferiuNoResultado(simulado, correcao, metodos, marcadas, riscadas)
    : { linhas: [], riscou: '' }
  // Na 2ª fase não há alternativa, então nada sobre riscar.
  const conferidoNoArquiteto = ehSegundaFase(simulado)
    ? { ...conferidoNaProva, riscou: '' }
    : conferidoNaProva
  const conferiu =
    visionario && correcao
      ? {
          ...conferidoNoArquiteto,
          linhas: [
            ...conferidoNoArquiteto.linhas,
            ...(realizador
              ? calculadoraEConsulta(
                  simulado,
                  correcao,
                  estado.estimativas,
                  estado.consultadas,
                  estado.calculadoras,
                  calculadoraLigada,
                )
              : estimativasEConsulta(simulado, correcao, estado.estimativas, estado.consultadas)),
          ],
        }
      : conferidoNoArquiteto
  const trechosMedidos = simulado.trechos.map((_, t) => tempoDosTrechos[t] ?? msDoTrecho(t))
  const doAparelho = tempoDosTrechos.every((n) => n !== null)
  const planoDoArquiteto = planoEOQueAconteceu({
    estrategia: plano.strategy,
    meta,
    trechos: trechosMedidos,
    depois: doAparelho ? estado.tempoDeProvaMs() - trechosMedidos.reduce((s, n) => s + n, 0) : null,
    comMeta: !computacao,
  })
  // Visionário: as puladas por motivo e quantas acertou depois, antes da segunda volta.
  const motivosDoResultado =
    visionario && correcao ? puladasPorMotivo(simulado, correcao, estado.motivos) : []
  const planoReal = doAparelho
    ? [...planoDoArquiteto.slice(0, -1), ...motivosDoResultado, ...planoDoArquiteto.slice(-1)]
    : [...planoDoArquiteto, ...motivosDoResultado]
  const enganos = correcao ? enganosDoResultado(simulado, correcao) : []
  const jogoDaAula = realizador
    ? jogoDaAulaDoRealizador
    : visionario
      ? jogoDaAulaDoVisionario
      : jogoDaAulaDoArquiteto
  const treinos = correcao
    ? valeTreinarNoArquiteto(
        simulado,
        correcao,
        retrato ? 3 : 4,
        jogoDaAula,
        realizador ? undefined : notas,
      )
    : []
  const quadrados: QuadradoDoResultado[] = simulado.questoes.map((x, i) => {
    const n = unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
    const explicada = x.tipo === 'explicacao'
    const certa = !explicada && !!correcao?.[i]?.acertou
    return {
      rotulo: x.item ? `${n}${x.item.letra}` : `${n}`,
      estado: explicada ? 'adulto' : certa ? 'certa' : 'errada',
      aria: `Questão ${n}${x.item ? `, item ${x.item.letra}` : ''}, ${
        explicada
          ? realizador
            ? 'você confere pela rubrica'
            : notas[i] === null
              ? 'falta a sua nota'
              : `você se deu ${notas[i]}`
          : certa
            ? 'acertou'
            : 'vale treinar'
      }`,
      onClick: () => estado.verCorrecao(i),
    }
  })
  const mostrar = planoApi
    ? {
        ligado: plano.shareProcess,
        aviso: doPlano.aviso,
        onAlternar: () => {
          const ligar = !doPlano.ref.current.shareProcess
          doPlano.mudar({ shareProcess: ligar })
          const [mostra, guarda] = conferiu.riscou
            ? [
                'O adulto vai ver como você conferiu e o que riscou.',
                'Como você conferiu e o que riscou ficam só com você.',
              ]
            : ['O adulto vai ver como você conferiu.', 'Como você conferiu fica só com você.']
          estado.setFala(ligar ? mostra : guarda)
        },
      }
    : null

  // ── A correção ──
  const corr = correcao?.[q]
  const treinoDa = ({ aula, missao, jogo: daProva }: Correcao): TreinoDaCorrecao | null => {
    if (daProva) {
      const href = treino?.[daProva.chave]
      return href ? { rotulo: rotuloDoJogo(daProva), href } : null
    }
    if (missao) {
      const href = treino?.[missao]
      return href ? { rotulo: rotuloDaMissao(missao), href } : null
    }
    const jogo = jogoDaAula(aula)
    const href = jogo ? treino?.[jogo] : null
    const rotulo = realizador
      ? rotuloDoTreinoDoRealizador
      : visionario
        ? rotuloDoTreinoDoVisionario
        : rotuloDoTreinoDoArquiteto
    return jogo && href ? { rotulo: rotulo(jogo), href } : null
  }
  /** Visionário: o Investigue de uma questão corrigida (o valor fica na tela). */
  const investigueDe = (stepId: string, c: { investigue?: Correcao['investigue'] }) =>
    visionario && c.investigue ? (
      <Investigue
        retrato={retrato}
        spec={c.investigue}
        valor={investigados[stepId] ?? null}
        onMexer={(v) => setInvestigados((antes) => ({ ...antes, [stepId]: v }))}
      />
    ) : null
  const onTreinar = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)
  const eSeDe = (stepId: string, c: { eSe?: { prompt: string; answer: string } }) =>
    c.eSe
      ? {
          prompt: c.eSe.prompt,
          answer: c.eSe.answer,
          aberto: !!eSesAbertos[stepId],
          onAbrir: () => {
            setESesAbertos((antes) => ({ ...antes, [stepId]: true }))
            estado.setFala('Confira com o caminho da questão: o que mudou e o que ficou igual?')
          },
        }
      : null
  const itensCorrigidos: ItemCorrigido[] =
    correcao && unidade.itens
      ? unidade.passos.map((i) => {
          const x = simulado.questoes[i] as Questao
          const c = correcao[i]!
          const { comoPensar, simbolos } = separarSimbolos(c.comoPensar)
          return {
            questao: x,
            correcao: c,
            suaResposta: x.tipo === 'explicacao' ? '' : suaRespostaNoArquiteto(x, c),
            comoPensar,
            simbolos,
            explicacao: explicacoes[i] ?? null,
          }
        })
      : []
  const itemC = itensCorrigidos.find((it) => it.questao.tipo === 'explicacao')
  const indiceDoC = itemC ? simulado.questoes.indexOf(itemC.questao) : -1

  const ouvir: string[] =
    tela === 'inicio'
      ? [...abertura.ouvir, ...(matematica ? [fraseDaMeta(simulado, meta)] : [])]
      : tela === 'questao'
        ? realizador && partesAbertas && questao.leitura && !questao.item
          ? leituraDasPartes(questao)
          : leituraDaQuestaoDoInventor(questao, comFala)
        : tela === 'pausa'
          ? [`${pausaTitulo}.`, `${pausaFeitas}.`, pausa.plano, pausa.ficaram, pausa.dica, respire]
          : tela === 'volta'
            ? ['Primeira volta feita.', textoDaVolta]
            : tela === 'revisar'
              ? ['O plano da prova.', explicacaoDoPlano, ...(confirmar ? [aviso] : [])]
              : tela === 'resultado'
                ? [
                    'Você entregou o simulado.',
                    `${resultadoTxt}.`,
                    ...(adulto ? [adulto] : []),
                    ...conferiu.linhas,
                    ...(conferiu.riscou ? [conferiu.riscou] : []),
                    ...planoReal,
                    ...enganos,
                    'Vale treinar:',
                    ...treinos,
                    ...(realizador
                      ? ['Quem vê o seu resumo: você escolhe aqui, e dá para mudar depois.']
                      : visionario
                        ? ['O que o adulto vê.', textoDoNivel(plano.shareLevel, computacao)]
                        : []),
                  ]
                : corr && unidade.itens
                  ? [
                      questao.item?.contexto ?? '',
                      ...itensCorrigidos.flatMap((it) =>
                        leituraDaCorrecaoDoArquiteto(it.questao, it.correcao),
                      ),
                    ]
                  : corr
                    ? leituraDaCorrecaoDoArquiteto(questao, corr)
                    : []

  const rotuloDoTrecho = trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos} · ` : ''
  const rotuloDaQuestao = `${rotuloDoTrecho}Questão ${unidade.numero} de ${M}${
    volta === 2 && !encerrada ? ' · segunda volta' : ''
  }`

  /** O conteúdo do item aberto da questão em itens. */
  function conteudoDoItem(): ReactNode {
    const item = questao.item
    if (!item) return null
    const pergunta = (
      <p style={{ ...ESTILO_DO_ITEM, fontSize: retrato ? 19 : 22 }}>
        {`${item.letra}) ${item.pergunta}`}
      </p>
    )
    if (questao.tipo !== 'explicacao')
      return (
        <>
          {pergunta}
          <TecladoDeNumero
            key={questao.stepId}
            valor={resp[q] ?? ''}
            unidade={questao.unidade}
            retrato={retrato || itensEstreitos}
            disabled={entrega.enviando}
            onMudar={(novo) => estado.responder(novo || null)}
          />
        </>
      )
    const index = q
    const stepId = questao.stepId
    const explicacao = explicacoes[index] ?? EXPLICACAO_VAZIA
    const disponiveis: ModoDaExplicacao[] = [
      'escrever',
      ...(midia ? (['desenhar'] as const) : []),
      ...(comFala ? (['falar'] as const) : []),
    ]
    const modo = disponiveis.includes(modoDe(index)) ? modoDe(index) : 'escrever'
    const quadro = quadros[stepId] ?? { tracos: [], versao: 0 }
    const marcados = criterios[stepId] ?? [false, false, false]
    return (
      <>
        {pergunta}
        <ModosDaExplicacao
          modos={disponiveis}
          modo={modo}
          explicacao={explicacao}
          retrato={retrato}
          onModo={(m) => setModos((antes) => ({ ...antes, [stepId]: m }))}
        />
        {modo === 'escrever' ? (
          <ArgumentoEmPartes
            partes={explicacao.partes ?? PARTES_VAZIAS}
            limite={
              questao.partes
                ? limiteDaParte(
                    questao.limite ?? 4000,
                    questao.partes.map((p) => p.label),
                  )
                : limiteDaParte(questao.limite ?? 4000)
            }
            rotulos={questao.partes}
            disabled={entrega.enviando}
            onParte={(parte, texto) =>
              estado.explicar(index, (e) => {
                const partes = { ...(e.partes ?? PARTES_VAZIAS), [parte]: texto }
                const proxima = { ...e, partes }
                // A junção usa os rótulos da questão (Visionário): o servidor confere.
                return { ...proxima, texto: textoDaExplicacao(proxima, questao.partes) }
              })
            }
          />
        ) : modo === 'desenhar' ? (
          <QuadroDeDesenho
            quadro={quadro}
            imagem={explicacao.desenho ? (imagens[stepId] ?? null) : null}
            envio={envios[stepId]?.desenho ?? null}
            disabled={entrega.enviando}
            onTracos={(tracos) => mudarQuadro(stepId, (a) => ({ tracos, versao: a.versao + 1 }))}
            onApagar={() => {
              mudarQuadro(stepId, (a) => {
                enviados.current[stepId] = a.versao + 1
                return { tracos: [], versao: a.versao + 1 }
              })
              setImagens((antes) => {
                const { [stepId]: _, ...resto } = antes
                return resto
              })
              mudarEnvio(stepId, 'desenho', null)
              estado.explicar(index, ({ desenho: _, ...resto }) => resto)
            }}
            onTentarDeNovo={() => enviarQuadro(index)}
          />
        ) : (
          <GravadorDaFala
            adulto={!realizador}
            segundosGuardados={explicacao.fala?.seconds ?? null}
            envio={envios[stepId]?.fala ?? null}
            disabled={entrega.enviando}
            onGravado={(audio, segundos) => enviarFala(index, audio, segundos)}
            onOuvir={() => ouvirFala(index)}
          />
        )}
        {revisando[stepId] ? (
          <RevisaoComCriterios
            ref={criteriosNaTela}
            criterios={
              realizador && !olimpica
                ? CRITERIOS_DO_REALIZADOR
                : visionario
                  ? CRITERIOS_DO_VISIONARIO
                  : undefined
            }
            vazias={
              visionario && modo === 'escrever' ? partesEmBranco(questao, explicacao.partes) : null
            }
            marcados={marcados}
            onCriterio={(i) =>
              setCriterios((antes) => ({
                ...antes,
                [stepId]: marcados.map((m, k) => (k === i ? !m : m)),
              }))
            }
            nota={explicacao.nota ?? null}
            disabled={entrega.enviando}
            onNota={(nota: NotaDoItem) => {
              estado.explicar(index, (e) => ({ ...e, nota }))
              estado.setFala(
                realizador
                  ? falaDaNotaDoRealizador(nota)
                  : `Anotado: você se deu ${nota}. Depois de entregar, compare com um jeito de resolver: dá para mudar a nota.`,
              )
            }}
          />
        ) : null}
      </>
    )
  }

  const abas: AbaDoItem[] = unidade.itens
    ? unidade.passos.map((i) => {
        const x = simulado.questoes[i] as Questao
        const feito = !!resp[i]
        const revisado = x.tipo === 'explicacao' && explicacoes[i]?.nota !== undefined
        // Visionário: o item c escrito com parte em branco está "em parte".
        const emParte =
          visionario &&
          feito &&
          x.tipo === 'explicacao' &&
          modoDe(i) === 'escrever' &&
          partesEmBranco(x, explicacoes[i]?.partes) !== null
        return {
          letra: x.item?.letra ?? 'a',
          estado: !feito
            ? 'falta'
            : marcadas[i]
              ? 'verificar'
              : emParte
                ? 'em parte'
                : revisado
                  ? 'revisado'
                  : 'feito',
          cor: !feito ? C.laranja : marcadas[i] ? '#7a4a00' : emParte ? '#8a4b00' : C.verde,
          selecionada: i === q,
          onClick: () => {
            if (i !== q) estado.irQuestao(i)
          },
        }
      })
    : []

  // Visionário: na segunda volta, a questão lembra por que foi pulada e traz uma dica.
  const motivoAqui = estado.motivos[q] ?? null
  const lembreteDaVolta =
    visionario && tela === 'questao' && volta === 2 && !encerrada && motivoAqui ? (
      <LembreteDaVolta
        {...(computacao
          ? lembreteDeComputacao(motivoAqui)
          : realizador
            ? lembreteDaSegundaVoltaDoRealizador(motivoAqui, canguru)
            : lembreteDaSegundaVolta(motivoAqui, canguru, naOBMEP(simulado)))}
      />
    ) : null

  const metodoAqui = metodos[q] ?? null
  const estimada = estado.estimativas[q] ?? null
  const chips =
    !encerrada && resp[q] && !questao.item ? (
      <ChipsDeMetodo
        retrato={retrato}
        metodo={metodoAqui}
        metodos={metodosDaProva(simulado)}
        disabled={entrega.enviando}
        onMetodo={estado.marcarMetodo}
      />
    ) : null

  // Realizador: "Ler em partes" (o botão e o painel; o Ouvir lê as partes quando abertas).
  const leitura = realizador && !questao.item ? (questao.leitura ?? null) : null
  const alternarPartes = () => {
    const abrir = !partesAbertas
    setPartesAbertas(abrir)
    estado.setFala(falaDasPartes(abrir))
  }
  const partesDaQuestao = leitura
    ? {
        botao: <BotaoLerEmPartes aberta={partesAbertas} onClick={alternarPartes} />,
        painel: partesAbertas ? (
          <PainelLerEmPartes leitura={leitura} retrato={retrato} cobre={!!questao.figura} />
        ) : null,
      }
    : undefined
  const ondeDe = (texto: string | undefined) =>
    realizador && texto ? <OndeAparece texto={texto} retrato={retrato} /> : null
  const abrirEndereco = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)

  const telaAtual =
    tela === 'inicio' ? (
      <TelaInicioDoArquiteto
        retrato={retrato}
        titulo={
          realizador
            ? tituloDaAberturaDoRealizador(simulado, retrato)
            : tituloDaAberturaDoArquiteto(simulado, retrato)
        }
        subtitulo={retrato ? abertura.subtituloCurto : abertura.subtitulo}
        cartoes={retrato ? [] : abertura.cartoes}
        guardado={abertura.guardado}
        adulto={abertura.adulto}
        plano={escolhasDoPlano}
        tempo={tempo}
        acao={{
          rotulo: retrato ? 'Começar' : 'Começar o simulado',
          onClick: () => {
            // A meta marcada desta prova não é a que o servidor supõe: grava a que está na tela.
            if (matematica && regua.padrao !== ASSESSMENT_PLAN_DEFAULT.goalMinutes)
              doPlano.mudar({ goalMinutes: plano.goalMinutes })
            estado.irQuestao(0)
          },
        }}
      />
    ) : tela === 'questao' ? (
      questao.item ? (
        <TelaItensDoInventor
          retrato={retrato}
          rotulo={`${rotuloDaQuestao} · itens a, b e c`}
          questao={questao}
          abas={abas}
        >
          {conteudoDoItem()}
        </TelaItensDoInventor>
      ) : questao.tipo === 'escolha' ? (
        <TelaQuestaoDoArquiteto
          retrato={retrato}
          questao={questao}
          rotuloDaQuestao={rotuloDaQuestao}
          valor={resp[q] ?? null}
          riscadas={riscadas[q] ?? []}
          disabled={entrega.enviando}
          onResponder={estado.responder}
          onRiscar={estado.riscar}
          extra={chips}
          lembrete={lembreteDaVolta}
          partes={partesDaQuestao}
          estreita={estreita}
          antes={
            visionario && questao.estimativa && estreita && estimandoEm !== q ? (
              <div className="flex flex-wrap" style={{ gap: 6 }}>
                <Escolha
                  rotulo={
                    estimada === null
                      ? 'Estimar antes, se quiser'
                      : `Sua estimativa: ${questao.estimativa[estimada]}`
                  }
                  ligado={estimada !== null}
                  onClick={() => setEstimandoEm(q)}
                  disabled={entrega.enviando}
                  fonte={13}
                  altura={44}
                />
              </div>
            ) : visionario && questao.estimativa ? (
              <Estimativa
                titulo={calculadoraLigada ? 'Antes da calculadora: quanto deve dar?' : undefined}
                retrato={retrato}
                faixas={questao.estimativa}
                valor={estado.estimativas[q] ?? null}
                disabled={entrega.enviando}
                onEstimar={(faixa) => {
                  estado.estimar(faixa)
                  setEstimandoEm(null)
                  estado.setFala(
                    estado.estimativas[q] === faixa
                      ? 'Essa já é a sua estimativa. Dá para trocar de faixa até entregar.'
                      : 'Estimativa anotada. Na correção você vê se acertou a faixa.',
                  )
                }}
              />
            ) : null
          }
        />
      ) : (
        <>
          {lembreteDaVolta}
          {partesDaQuestao ? (
            <>
              {partesDaQuestao.botao}
              {partesAbertas && leitura ? (
                <PainelLerEmPartes leitura={leitura} retrato={retrato} cobre={false} />
              ) : null}
            </>
          ) : null}
          <TelaQuestaoDoConstrutor
            retrato={retrato}
            questao={questao}
            rotuloDaQuestao={rotuloDaQuestao}
            valor={resp[q] ?? null}
            disabled={entrega.enviando}
            onResponder={estado.responder}
          />
          {chips}
        </>
      )
    ) : tela === 'pausa' ? (
      <TelaPausaDoArquiteto
        retrato={retrato}
        titulo={pausaTitulo}
        feitas={pausaFeitas}
        plano={pausa.plano}
        ficaram={pausa.ficaram}
        dica={pausa.dica}
        respire={respire}
        meta={meta}
        onMeta={escolhasDoPlano.onMeta}
        metas={computacao ? [] : regua.metas}
        tempo={tempo}
        onContinuar={() => estado.irQuestao(q + 1)}
        onPlano={estado.irRevisar}
        onPararPorHoje={
          hojeCumprido
            ? () => {
                estado.setFala('Até a próxima. Tudo guardado.')
                void estado.pararPorHoje()
              }
            : undefined
        }
      />
    ) : tela === 'volta' ? (
      <TelaVoltaDoArquiteto
        retrato={retrato}
        texto={textoDaVolta}
        onSegundaVolta={estado.segundaVolta}
        onPlano={estado.irRevisar}
      />
    ) : tela === 'revisar' ? (
      <TelaPlanoDoInventor
        retrato={retrato}
        estados={estados}
        explicacao={explicacaoDoPlano}
        confirmar={confirmar}
        aviso={aviso}
        entrega={entrega}
        onAbrir={abrirUnidade}
        onEntregar={estado.entregar}
        onEntregarAssim={() => void estado.enviarTudo()}
        onVoltar={() => setConfirmar(false)}
        onSegundaVolta={podeSegundaVolta ? estado.segundaVolta : undefined}
      />
    ) : tela === 'resultado' && correcao ? (
      <TelaResultadoDoArquiteto
        retrato={retrato}
        acertos={resultadoTxt}
        adulto={adulto}
        tempoFinal={tempoFinal}
        quadrados={quadrados}
        conferiu={conferiu}
        plano={planoReal}
        enganos={enganos}
        treinos={treinos}
        mostrar={visionario ? null : mostrar}
        onVer={() => estado.verCorrecao()}
        outraProva={outra.acao}
        depois={
          realizador ? (
            <DepoisDoResultado
              retrato={retrato}
              questaoAberta={questaoAberta}
              resumo={enderecoDoResumo ?? null}
              onAbrir={abrirEndereco}
            />
          ) : undefined
        }
        combinado={
          realizador ? (
            <QuemVeOSeuResumo
              retrato={retrato}
              api={resumoApi ?? null}
              origem={origemDoLink}
              onFala={estado.setFala}
              computacao={computacao}
            />
          ) : visionario ? (
            <SeletorDeNivel
              retrato={retrato}
              nivel={plano.shareLevel}
              aviso={doPlano.aviso}
              computacao={computacao}
              onNivel={
                planoApi
                  ? (shareLevel) => {
                      doPlano.mudar({ shareLevel })
                      estado.setFala('Anotado. Dá para mudar quando quiser, na sua área.')
                    }
                  : null
              }
            />
          ) : undefined
        }
      />
    ) : corr && unidade.itens ? (
      <TelaCorrecaoDosItensDoArquiteto
        retrato={retrato}
        rotulo={`Correção · Questão ${unidade.numero} de ${M}`}
        itens={itensCorrigidos}
        outroCaminho={itemC ? caminhosDaCorrecao(itemC.correcao).outro : null}
        comparacao={
          itemC?.correcao.comparacao
            ? {
                respostas: itemC.correcao.comparacao.answers,
                melhor: itemC.correcao.comparacao.better,
                porque: itemC.correcao.comparacao.why,
                escolhida: comparadas[itemC.questao.stepId] ?? null,
                onEscolher: (k) =>
                  setComparadas((antes) => ({ ...antes, [itemC.questao.stepId]: k })),
              }
            : null
        }
        eSe={itemC ? eSeDe(itemC.questao.stepId, itemC.correcao) : null}
        nota={
          indiceDoC < 0
            ? null
            : realizador
              ? (explicacoes[indiceDoC]?.nota ?? null)
              : (notas[indiceDoC] ?? null)
        }
        revisao={
          realizador || !itemC
            ? null
            : {
                emBranco: !explicacaoFeita(itemC.explicacao),
                onNota: (nota) => {
                  revisao.mudar(itemC.questao.stepId, nota)
                  estado.setFala(`Anotado: você se deu ${nota}. O seu resultado já conta com ela.`)
                },
              }
        }
        treino={treinoDa(corr)}
        midia={midia}
        onTreinar={onTreinar}
        investigue={(() => {
          const com = itensCorrigidos.find((it) => it.correcao.investigue)
          return com ? investigueDe(com.questao.stepId, com.correcao) : null
        })()}
        realizador={realizador}
        depoisDoESe={ondeDe(
          itensCorrigidos.find((it) => it.correcao.ondeAparece)?.correcao.ondeAparece,
        )}
      />
    ) : corr ? (
      (() => {
        const { um, outro } = caminhosDaCorrecao(corr)
        return (
          <TelaCorrecaoDoArquiteto
            retrato={retrato}
            estreita={estreita}
            questao={questao}
            rotulo={`Correção · Questão ${unidade.numero} de ${M}`}
            correcao={corr}
            suaResposta={suaRespostaNoArquiteto(questao, corr)}
            conferiu={comoConferiuNaCorrecao(
              metodos[q] ?? null,
              marcadas[q] === true,
              metodosDaProva(simulado),
            )}
            um={um}
            outro={outro}
            outras={porQueAsOutras(questao, corr)}
            eSe={eSeDe(questao.stepId, corr)}
            treino={treinoDa(corr)}
            onTreinar={onTreinar}
            depoisDoESe={ondeDe(corr.ondeAparece)}
            extra={
              visionario ? (
                <>
                  {(() => {
                    const texto = estimativaNaCorrecao(questao, corr, estado.estimativas[q] ?? null)
                    return texto ? <LinhaDaEstimativa texto={texto} retrato={retrato} /> : null
                  })()}
                  {investigueDe(questao.stepId, corr)}
                </>
              ) : undefined
            }
          />
        )
      })()
    ) : null

  // O fim da volta: na segunda, a última pendente; na primeira, a última questão.
  const ultimaDaVolta = volta === 2 ? !estado.pendentes().some((i) => i > q) : q >= ultima
  const semResposta = !resp[q]
  const itemC_ = questao.item?.letra === 'c' && questao.tipo === 'explicacao'
  const revisandoAqui = !!revisando[questao.stepId]
  const proxima = itemC_
    ? revisandoAqui
      ? retrato
        ? 'Seguir'
        : 'Guardar e seguir'
      : 'Revisar com os critérios'
    : ultimaDaVolta
      ? retrato
        ? 'Ver o plano'
        : 'Ir para o plano'
      : questao.item
        ? 'Próximo item'
        : retrato && semResposta
          ? 'Pular'
          : rotuloDeSeguir(simulado, !semResposta, retrato)
  const seguir = () => {
    if (itemC_ && !revisandoAqui) {
      setRevisando((antes) => ({ ...antes, [questao.stepId]: true }))
      estado.setFala('Passe pelos três critérios e diga quanto acha que a sua resposta vale.')
      // Os critérios abrem embaixo do que foi escrito: na tela baixa, ficariam fora da vista.
      requestAnimationFrame(() => criteriosNaTela.current?.scrollIntoView?.({ block: 'center' }))
      return
    }
    if (!questao.item && semResposta && retrato && !ultimaDaVolta) return pular()
    estado.avancar()
  }
  const verificar = (
    <BotaoVerificar
      retrato={retrato}
      ligado={!semResposta && marcadas[q] === true}
      disabled={entrega.enviando}
      onClick={() => estado.marcarConfianca('verificar')}
    />
  )
  const corrUnidade = (d: number) => {
    const k = Math.min(M - 1, Math.max(0, unidadeAtual + d))
    estado.verCorrecao(unidades[k]?.passos[0])
  }
  const botoes =
    tela === 'questao' && pedindoMotivo ? (
      <BarraDeMotivo
        retrato={retrato}
        disabled={entrega.enviando}
        motivos={motivosDaProva(simulado)}
        onMotivo={pularPor}
        onVoltar={() => {
          setMotivoDe(null)
          estado.setFala('Tudo bem. A questão continua aqui.')
        }}
      />
    ) : tela === 'questao' ? (
      retrato ? (
        <>
          {verificar}
          <BotaoC onClick={seguir} altura={52} fonte={17} style={{ flex: 1, padding: '0 10px' }}>
            {proxima}
          </BotaoC>
        </>
      ) : (
        <>
          {verificar}
          <div className="flex-1" />
          {questao.item ? null : (
            <BotaoC
              tipo="branco"
              onClick={pular}
              disabled={entrega.enviando}
              altura={52}
              fonte={17}
            >
              Pular por agora
            </BotaoC>
          )}
          <BotaoC onClick={seguir} altura={52} fonte={17} largura={itemC_ ? undefined : 190}>
            {proxima}
          </BotaoC>
        </>
      )
    ) : tela === 'correcao' ? (
      <>
        {retrato ? null : <div className="flex-1" />}
        {(
          [
            ['Anterior', () => corrUnidade(-1), unidadeAtual === 0, 'branco'],
            ['Resultado', estado.irResultado, false, 'branco'],
            ['Próxima', () => corrUnidade(1), unidadeAtual >= M - 1, 'acao'],
          ] as const
        ).map(([rotulo, onClick, disabled, tipo]) => (
          <BotaoC
            key={rotulo}
            tipo={tipo}
            onClick={onClick}
            disabled={disabled}
            altura={52}
            fonte={retrato ? 15 : 17}
            style={retrato ? { flex: 1, padding: '0 6px' } : undefined}
          >
            {rotulo}
          </BotaoC>
        ))}
      </>
    ) : null

  const sair = () => {
    if (quadroAberto !== null) enviarQuadro(quadroAberto)
    void estado.sair()
  }
  // Visionário: a folha de consulta no lugar do plano (computador), por cima do enunciado (itens)
  // ou cobrindo a tela (celular).
  const lugarDaConsulta: LugarDaConsulta = retrato
    ? 'tela'
    : tela === 'questao' && questao.item
      ? 'sobre'
      : 'lado'
  const doRealizador = realizador
    ? {
        titulo: nomeDaConsulta(calculadoraLigada),
        aviso: avisoDaConsultaDoRealizador(calculadoraLigada),
        avisoSobre: avisoDaConsultaSobre(calculadoraLigada),
        cartoes: CONSULTA_DO_REALIZADOR,
        calculadora: calculadoraLigada ? (
          <CalculadoraDoRealizador
            visor={visor}
            onVisor={setVisor}
            onCalculou={estado.usarCalculadora}
            retrato={retrato}
          />
        ) : undefined,
      }
    : {}
  const folha = consultaNaTela ? (
    <FolhaDeConsulta
      lugar={lugarDaConsulta}
      lembrete={
        tela === 'questao'
          ? `Questão ${unidade.numero}: ${questao.item?.contexto ?? questao.enunciado}`
          : null
      }
      onFechar={alternarConsulta}
      {...doRealizador}
      {...(educacaoFinanceira ? { cartoes: CONSULTA_DE_EDUCACAO_FINANCEIRA } : {})}
      {...(computacao
        ? { cartoes: CONSULTA_DE_COMPUTACAO, aviso: AVISO_DA_CONSULTA_DE_COMPUTACAO }
        : {})}
    />
  ) : null
  /** A questão em itens no computador estreito: o plano recolhe e as duas colunas cabem. */
  const semPlano = !retrato && itensEstreitos && tela === 'questao' && !!questao.item
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela={tela}
      semPlano={semPlano}
      fala={fala}
      aviso={estado.aviso ?? outra.erro}
      botoes={botoes}
      visionario={visionario}
      realizador={realizador}
      lado={lugarDaConsulta === 'lado' ? folha : null}
      sobre={lugarDaConsulta === 'lado' ? null : folha}
      barra={
        <BarraDoInventor
          retrato={retrato}
          faixa={nomeDaFaixa}
          extra={
            visionario && comQuestao ? (
              <BotaoDaConsulta
                retrato={retrato}
                aberta={consultaAberta}
                onClick={alternarConsulta}
                rotulo={realizador ? nomeDaConsulta(calculadoraLigada) : undefined}
              />
            ) : null
          }
          titulo={simulado.titulo}
          estados={estados}
          inicios={inicios}
          contador={!encerrada && tela !== 'inicio' ? `${unidade.numero}/${M}` : null}
          estreita={estreita || semPlano}
          semPlano={semPlano}
          contadorLongo={
            comQuestao
              ? `Questão ${unidade.numero} de ${M}`
              : `${M} ${M === 1 ? 'questão' : 'questões'}`
          }
          onPlano={entrega.enviando ? undefined : estado.irRevisar}
          tempo={
            encerrada
              ? null
              : {
                  ...tempo,
                  minutos: tempoAVista && tela !== 'inicio' ? minutosNaBarra : null,
                }
          }
          ouvir={ouvir}
          ouvirChave={`${tela}:${q}:${confirmar}:${partesAbertas}`}
          onOuvir={estado.ouviu}
          onSair={sair}
          saindo={estado.saindo}
        />
      }
      plano={
        <PlanoDoInventor
          trechos={trechosDoPlano}
          estados={estados}
          encerrada={!!encerrada}
          fala={fala}
          legendaConferi="conferida"
          comPulada={visionario}
          onAbrir={entrega.enviando ? undefined : abrirUnidade}
        />
      }
    >
      {telaAtual}
    </Casca>
  )
}

/**
 * A ficha do simulado do Arquiteto (a abertura fora da tentativa): os cartões e a ação de quem
 * hospeda (Começar, Continuar ou Ver o resultado). O plano (estratégia e meta) é escolhido dentro
 * da tentativa, na primeira tela. `faixa: 'visionario'`: a ficha do Visionário (os cartões dele).
 */
export function AberturaDoArquiteto({
  content,
  acao,
  outraProva,
  mensagem,
  onSair,
  faixa = 'arquiteto',
  rodape,
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
  faixa?: 'arquiteto' | 'visionario' | 'realizador'
  /** Realizador: "Não sabe por onde começar? Faça a sondagem" (embaixo do Começar). */
  rodape?: ReactNode
}>) {
  const [ref, retrato] = useRetrato(LARGURA_ARQUITETO)
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  const realizador = faixa === 'realizador'
  const visionario = faixa === 'visionario' || realizador
  const computacao = ehDeComputacao(simulado)
  const unidades = unidadesDaProva(simulado)
  const M = unidades.length
  const abertura = realizador
    ? textosDaAberturaDoRealizador(simulado, temPlanoDoDia(simulado))
    : visionario
      ? aberturaDoArquiteto(simulado, textosDaAberturaDoVisionario(simulado))
      : { ...aberturaDoArquiteto(simulado), adulto: undefined }
  const matematica = !realizador && !computacao && !ehDeFinancas(simulado)
  const valores = matematica ? pontosPorTrecho(simulado) : null
  const metaMarcada = matematica
    ? metasDoArquiteto(simulado).padrao
    : metasDaProva({ realizador, financas: ehDeFinancas(simulado) }).padrao
  const estados: EstadoDaUnidade[] = unidades.map((u) => ({
    numero: u.numero,
    estado: 'sem resposta',
    conferi: false,
    verificar: false,
    atual: false,
    aria: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, sem resposta`,
  }))
  const fala = 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.'
  const inicios = new Set(
    unidades.flatMap((u, k) => (k > 0 && unidades[k - 1]?.trecho !== u.trecho ? [k] : [])),
  )
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela="ficha"
      fala={fala}
      aviso={null}
      botoes={null}
      visionario={visionario}
      realizador={realizador}
      barra={
        <BarraDoInventor
          retrato={retrato}
          faixa={
            realizador
              ? 'Simulado do Realizador'
              : visionario
                ? 'Simulado do Visionário'
                : 'Simulado do Arquiteto'
          }
          titulo={simulado.titulo}
          estados={estados}
          inicios={inicios}
          contador={null}
          contadorLongo={`${M} ${M === 1 ? 'questão' : 'questões'}`}
          tempo={null}
          ouvir={abertura.ouvir}
          ouvirChave="ficha"
          onSair={onSair}
          saindo={false}
        />
      }
      plano={
        <PlanoDoInventor
          trechos={simulado.trechos.map((_, t) => ({
            nome: simulado.trechos.length > 1 ? `Trecho ${t + 1}` : 'Questões',
            lado: computacao
              ? questoesDoTrecho(unidades, t)
              : realizador
                ? 'sem meta'
                : `${valores ? `vale ${valores[t]} · ` : ''}meta ${metaMarcada} min`,
            atual: false,
            unidades: unidades.flatMap((u, k) => (u.trecho === t ? [k] : [])),
          }))}
          estados={estados}
          encerrada={false}
          fala={fala}
          legendaConferi="conferida"
        />
      }
    >
      <TelaInicioDoArquiteto
        retrato={retrato}
        titulo={
          realizador
            ? tituloDaAberturaDoRealizador(simulado, retrato)
            : tituloDaAberturaDoArquiteto(simulado, retrato)
        }
        subtitulo={retrato ? abertura.subtituloCurto : abertura.subtitulo}
        cartoes={abertura.cartoes}
        guardado={abertura.guardado}
        adulto={abertura.adulto}
        // A sondagem do rodapé é de Matemática.
        rodape={computacao ? undefined : rodape}
        semPlano={
          computacao
            ? `Ao começar, você escolhe o seu plano: na ordem ou em duas voltas${
                visionario && temPlanoDoDia(simulado) ? ', e quanto faz hoje' : ''
              }.`
            : realizador
              ? PLANO_NA_FICHA_DO_REALIZADOR
              : visionario && temPlanoDoDia(simulado)
                ? 'Ao começar, você escolhe o seu plano: na ordem ou em duas voltas, a meta de cada trecho e quanto faz hoje.'
                : undefined
        }
        plano={null}
        tempo={null}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
      />
    </Casca>
  )
}
