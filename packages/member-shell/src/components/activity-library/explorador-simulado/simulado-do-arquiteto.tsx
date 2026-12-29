'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type {
  ActivityEstimateBand,
  ActivitySkipReason,
} from '@sistemazero/core/activity-interactions'
import { ASSESSMENT_PLAN_DEFAULT } from '@sistemazero/core/activity-learning'
import { Botao, BotaoComFigura } from '@sistemazero/ui/kids'
import { Folha, Pilulas, Topico } from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronRight,
  Flag,
  Grid3x3,
  Link,
  List,
  type LucideIcon,
  Map as Mapa,
  Moon,
  NotebookPen,
  RotateCcw,
  Users,
} from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { percursoDoErro } from '../../pratica-realizador'
import { RetomadaRealizador } from '../../retomada-profissional'
import type { ResumoDoSimulado } from './api-do-realizador'
import { type PropsDoSimulado, useSimulado } from './estado'
import { falasDoArquiteto } from './falas-do-arquiteto'
import type { MidiaDaExplicacao } from './midia-da-explicacao'
import {
  type Correcao,
  lerSimulado,
  type NotaDoItem,
  type Questao,
  type Simulado,
  textoDosPontos,
} from './modelo'
import { jogoDaAulaDoArquiteto } from './modelo-arquiteto'
import {
  aberturaDoArquiteto,
  avisoDeEntregaDoArquiteto,
  caminhosDaCorrecao,
  comoConferiuNaCorrecao,
  comoConferiuNoResultado,
  ehCanguru,
  ehSegundaFase,
  enganosDoResultado,
  estrategiasDaProva,
  faltaEscolha,
  fraseDaMeta,
  leituraDaCorrecaoDoArquiteto,
  type Meta,
  metasDoArquiteto,
  metodosDaProva,
  type NotasDaRevisao,
  naOBMEP,
  planoEOQueAconteceu,
  pontosNoCanguru,
  pontosPorTrecho,
  porQueAsOutras,
  regraDasQueFaltam,
  resumoDosItensC,
  rotuloDoTreinoDoArquiteto,
  rotulosDosPassos,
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
  CONSULTA_DO_REALIZADOR,
  CRITERIOS_DO_REALIZADOR,
  calculadoraEConsulta,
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
  metasDaProva,
  nomeDaConsulta,
  PLANO_NA_FICHA_DO_REALIZADOR,
  QUEM_ACOMPANHA_DEU,
  RUBRICA_E_SUA,
  rotuloDoTreinoDoRealizador,
  SO_SE_COMPARTILHAR,
  simuladoSemQuebra,
  tempoFinalDoRealizador,
  textosDaAberturaDoRealizador,
  tituloDaAberturaDoRealizador,
} from './modelo-realizador'
import {
  AVISO_DA_CONSULTA,
  CONSULTA_DE_EDUCACAO_FINANCEIRA,
  CONSULTA_DO_VISIONARIO,
  CRITERIOS_DO_VISIONARIO,
  escoposDoDia,
  estimativaNaCorrecao,
  estimativasEConsulta,
  jogoDaAulaDoVisionario,
  lembreteDaSegundaVolta,
  motivosDaProva,
  nomeDoMotivo,
  partesEmBranco,
  planoDeHojeCumprido,
  puladasPorMotivo,
  RESPIRE_DO_VISIONARIO,
  rotuloDoTreinoDoVisionario,
  type TrechosDeHoje,
  temPlanoDoDia,
  textoDaPrimeiraVoltaDoVisionario,
  textosDaAberturaDoVisionario,
} from './modelo-visionario'
import { useNotasDaRevisao } from './notas-da-revisao'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import type { PlanoDoSimulado } from './plano-do-simulado'
import { usePlanoDaProva } from './plano-na-tela'
import {
  CompareDuasRespostas,
  ESe,
  Investigue,
  OndeAparece,
  PorQueAsOutras,
} from './prova/assuntos'
import { type CalculadoraDaConsulta, FolhaDeConsulta } from './prova/consulta'
import { CorrecaoDaQuestao, PeDaCorrecao, treinoDaCorrecao } from './prova/correcao'
import { ProvaNaoAbriu, SeguirDeLa } from './prova/erros'
import { RespostaExplicada, useExplicacao } from './prova/explicacao'
import {
  CorrecaoDosItens,
  type ItemCorrigido,
  type ItemNaAba,
  NotaDoItemC,
  QuestaoEmItens,
  RevisaoComCriterios,
} from './prova/itens'
import {
  AberturaDaProva,
  BotaoDoTempo,
  JanelaDeEntrega,
  PausaDaProva,
  PeDaEntrega,
  PeDoResultado,
  PlanoInteiro,
  ResultadoDaProva,
  SegundaVolta,
} from './prova/momentos'
import {
  LEGENDA_COM_CONFERI,
  questoesDoTrecho,
  trechosNoPlano,
  unidadesNoPlano,
  useMinutosDaProva,
} from './prova/plano'
import { AjusteDaMeta, PlanoDaPessoa } from './prova/plano-da-pessoa'
import { GavetaDeQuemVe, MostrarOProcesso, OQueOAdultoVe, QuemVeOSeuResumo } from './prova/quem-ve'
import {
  AlternativasDaQuestao,
  BalaoDaProva,
  FolhaDaFigura,
  PalcoDaQuestao,
  PlanoAoLado,
  RespostaEmNumero,
} from './prova/questao'
import {
  type Leitura,
  lugarDaProva,
  PeDaProva,
  QuestaoDaVez,
  type TamanhoDaTela,
  TelaDaProva,
  useTamanhoDaTela,
} from './prova/tela'

/**
 * A prova do Arquiteto (13 e 14 anos), do Visionário (15 a 17) e do Realizador (18 ou mais). Cada
 * faixa é a anterior um degrau acima; as peças são as da `prova/` e os textos, os dos `modelo-*`.
 *
 * - Arquiteto: "O seu plano" na abertura (na ordem ou em duas voltas, a meta por trecho), riscar
 *   alternativas, "Conferi por" e "Vou verificar", a pausa com o tempo do trecho, a segunda volta só
 *   pelas que ficaram, o item c em três partes com a revisão pelos critérios, a correção com os dois
 *   caminhos, "Por que as outras não" e o "E se…?".
 * - Visionário: a folha de consulta, a estimativa, pular com motivo, o plano do dia, "O que o adulto
 *   vê" em três níveis e o Investigue.
 * - Realizador: a calculadora na folha, "Ler em partes", a meta opcional, "Onde isso aparece" e
 *   "Quem vê o seu resumo".
 *
 * Privacidade: como a pessoa conferiu, o que riscou e o que deixou para verificar vão só no apoio de
 * cada resposta; o servidor esconde isso do adulto enquanto ela não escolhe mostrar.
 */

const RESPIRE =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'
const DIRETO =
  'Na segunda volta, você vai direto às que pulou e às que deixou para verificar, na ordem da prova.'

type FaixaDoPlano = 'arquiteto' | 'visionario' | 'realizador'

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

/** Os textos da abertura de cada faixa, com os números da prova. */
function aberturaDaFaixa(simulado: Simulado, faixa: FaixaDoPlano, celular: boolean) {
  const realizador = faixa === 'realizador'
  const textos = realizador
    ? textosDaAberturaDoRealizador(simulado, temPlanoDoDia(simulado))
    : faixa === 'visionario'
      ? aberturaDoArquiteto(simulado, textosDaAberturaDoVisionario(simulado))
      : { ...aberturaDoArquiteto(simulado), adulto: undefined }
  const titulo = realizador
    ? tituloDaAberturaDoRealizador(simulado, celular)
    : tituloDaAberturaDoArquiteto(simulado, celular)
  return {
    convite: `${titulo}. ${celular ? textos.subtituloCurto : textos.subtitulo}`,
    cartoes: textos.cartoes,
    apoio: [textos.guardado, textos.adulto].filter(Boolean).join(' '),
    ouvir: textos.ouvir,
  }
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
}: PropsDoArquiteto & Readonly<{ simulado: Simulado; faixa?: FaixaDoPlano }>) {
  const realizador = faixa === 'realizador'
  // O Realizador liga todas as peças do Visionário e as dele.
  const visionario = faixa === 'visionario' || realizador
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
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const grande = tamanho === 'grande'
  const celular = tamanho === 'celular'
  const lugar = lugarDaProva(simulado, faixa)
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
    metodos,
    riscadas,
    volta,
    tempoDosTrechos,
    explicacoes,
    quantasMarcadas,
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
  const explicacao = useExplicacao({ simulado, estado, midia, gravarFala })
  const M = unidades.length
  const questao = simulado.questoes[q] as Questao
  const unidadeAtual = daUnidade[q] ?? 0
  const unidade = unidades[unidadeAtual] as Unidade
  const trechos = simulado.trechos.length
  // As metas (30 min ou mais por trecho) são das provas longas: a de Computação inteira leva 35.
  const metas = computacao ? [] : regua.metas
  const meta = computacao ? 0 : plano.goalMinutes
  const duas = plano.strategy === 'two_passes'
  const canguru = ehCanguru(simulado)
  // Arquiteto e Visionário: a nota do item c é a da própria pessoa e entra no resultado. No
  // Realizador, a tela só mostra a que a pessoa se deu.
  const revisao = useNotasDaRevisao(props.initial.attempt.id, simulado, explicacoes)
  const notas: NotasDaRevisao = realizador ? simulado.questoes.map(() => null) : revisao.notas

  // ── Realizador: a calculadora, "Ler em partes" e a questão aberta ──
  const provaFinanceira = realizador && educacaoFinanceira
  const calculadoraLigada =
    realizador && !provaFinanceira && !computacao && !(olimpica && plano.calculator === 'off')
  const [partesAbertas, setPartesAbertas] = useState(false)
  const [visor, setVisor] = useState('')
  /** Onde abre a questão aberta (lido uma vez, no resultado). */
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
  const consultaNaTela =
    visionario && !provaFinanceira && consultaAberta && (tela === 'questao' || tela === 'correcao')
  // Abrir a folha com a questão na tela manda `consulted` uma vez.
  const consultaNaQuestao = consultaNaTela && tela === 'questao' && !encerrada ? q : null
  const consultarRef = useRef(estado.consultar)
  consultarRef.current = estado.consultar
  useEffect(() => {
    if (consultaNaQuestao !== null) consultarRef.current()
  }, [consultaNaQuestao])
  const abrirConsulta = (abrir: boolean) => {
    setConsultaAberta(abrir)
    estado.setFala(
      realizador
        ? falaDaConsulta(abrir, calculadoraLigada)
        : abrir
          ? computacao
            ? FALA_DA_CONSULTA_DE_COMPUTACAO
            : 'A folha de consulta: fórmulas e convenções. Consultar não tira ponto.'
          : 'Fechei a folha. Ela continua aqui.',
    )
  }
  const [motivoDe, setMotivoDe] = useState<number | null>(null)
  const pedindoMotivo = visionario && tela === 'questao' && !encerrada && motivoDe === q
  const pedirMotivo = () => {
    setMotivoDe(q)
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
  /** Quem vê o resultado (o adulto ou o link do resumo). */
  const [quemVeAberto, setQuemVeAberto] = useState(false)
  /** Na correção: o valor do Investigue, o "E se…?" aberto e a resposta escolhida na comparação. */
  const [investigados, setInvestigados] = useState<Record<string, number>>({})
  const [eSesAbertos, setESesAbertos] = useState<Record<string, boolean>>({})
  const [comparadas, setComparadas] = useState<Record<string, 0 | 1>>({})
  /** Os critérios marcados na revisão do item c (só do aparelho) e se a revisão está aberta. */
  const [criterios, setCriterios] = useState<Record<string, boolean[]>>({})
  const [revisando, setRevisando] = useState<Record<string, boolean>>({})
  const criteriosNaTela = useRef<HTMLDivElement>(null)

  // ── O tempo ──
  const minutos = useMinutosDaProva(estado)
  const tempo = (
    <BotaoDoTempo
      aVista={tempoAVista}
      minutos={tela === 'inicio' ? null : minutos}
      de={realizador ? undefined : simulado.minutos}
      tamanho={tamanho}
      onAlternar={estado.alternarTempo}
    />
  )
  const msDasQuestoes = estado.tempoDasQuestoesMs()
  const msDoTrecho = (t: number) => {
    const trecho = simulado.trechos[t]
    if (!trecho) return 0
    let soma = 0
    for (let i = trecho.inicio; i <= trecho.fim; i++) soma += msDasQuestoes[i] ?? 0
    return soma
  }

  // ── O plano ──
  const noPlano = unidadesNoPlano(unidades, estado, tela === 'questao' ? unidadeAtual : null)
  // No Canguru: quanto vale cada questão do trecho, junto da meta.
  const valores = matematica ? pontosPorTrecho(simulado) : null
  const ladoDoTrecho = (t: number): string | null => {
    const vale = valores ? `vale ${valores[t]} · ` : ''
    if (tempoAVista && tela === 'questao' && questao.trecho === t) {
      const passaram = Math.floor(msDoTrecho(t) / 60_000)
      return meta ? `${vale}${passaram} de ${meta} min` : `${passaram} min`
    }
    if (meta) return `${vale}meta ${meta} min`
    if (trechos === 1) return null
    return computacao ? questoesDoTrecho(unidades, t) : 'sem meta'
  }
  const trechosDoPlano = trechosNoPlano(trechos, noPlano, (t) => {
    const lado = ladoDoTrecho(t)
    return lado ? <span data-ritmo="">{lado}</span> : null
  })
  const abrirUnidade = (k: number) => {
    const u = unidades[k]
    if (u) estado.irQuestao(u.passos.find((i) => !resp[i]) ?? (u.passos[0] as number))
  }
  const abrir = entrega.enviando ? undefined : abrirUnidade
  const mudarMeta = (goalMinutes: Meta) => {
    doPlano.mudar({ goalMinutes })
    estado.setFala(falaDaMeta(goalMinutes))
  }

  // ── A abertura, a pausa, a segunda volta e o plano em tela cheia ──
  const abertura = aberturaDaFaixa(simulado, faixa, celular)
  const oSeuPlano = (
    <PlanoDaPessoa
      // Uma questão só (a questão aberta do Realizador): sem estratégia de voltas.
      estrategias={M > 1 ? estrategiasDaProva(M) : []}
      estrategia={plano.strategy}
      onEstrategia={(strategy) => {
        doPlano.mudar({ strategy })
        estado.setFala(
          strategy === 'two_passes'
            ? 'Duas voltas: na primeira, pule sem medo.'
            : 'Na ordem: uma de cada vez.',
        )
      }}
      metas={metas}
      meta={meta}
      onMeta={mudarMeta}
      metaOpcional={realizador}
      fraseDaMeta={matematica ? fraseDaMeta(simulado, meta) : undefined}
      calculadora={
        olimpica
          ? {
              valor: plano.calculator ?? 'on',
              onEscolher: (calculator) => {
                doPlano.mudar({ calculator })
                estado.setFala(falaDaEscolhaDaCalculadora(calculator))
              },
            }
          : null
      }
      hoje={
        planoDoDia
          ? {
              escopos: realizador ? escoposDoDiaDoRealizador(simulado) : escoposDoDia(simulado),
              valor: hoje,
              onHoje: (todaySections) => {
                doPlano.mudar({ todaySections })
                estado.setFala(
                  todaySections === null
                    ? 'A prova toda hoje.'
                    : `Hoje, ${todaySections === 1 ? '1 trecho' : `${todaySections} trechos`}. Na pausa, dá para parar com tudo guardado.`,
                )
              },
            }
          : null
      }
    />
  )
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = unidades.filter((u) => u.trecho <= pausaDoTrecho).length
  const hojeCumprido = tela === 'pausa' && cumprido(pausaDoTrecho)
  const pausaTitulo = hojeCumprido
    ? 'Plano de hoje cumprido'
    : `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}`
  const respire = visionario ? RESPIRE_DO_VISIONARIO : RESPIRE
  const pausaFeitas = `Você já passou por ${vistas} das ${M} questões.`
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
  const regraDaProva = faltaEscolha(simulado, resp) ? regraDasQueFaltam(simulado) : null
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
  const rotuloDoTreino = realizador
    ? rotuloDoTreinoDoRealizador
    : visionario
      ? rotuloDoTreinoDoVisionario
      : rotuloDoTreinoDoArquiteto
  const treinos = correcao
    ? valeTreinarNoArquiteto(simulado, correcao, 4, jogoDaAula, realizador ? undefined : notas)
    : []
  const verAte = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)
  /** O botão que abre a gaveta de quem vê o resultado. Sem o servidor, não há o que escolher. */
  const quemVe = realizador
    ? resumoApi && {
        nome: 'Quem vê o seu resumo',
        icone: Link,
        gaveta: (
          <QuemVeOSeuResumo
            api={resumoApi}
            origem={origemDoLink}
            onFala={estado.setFala}
            computacao={computacao}
          />
        ),
      }
    : planoApi && {
        nome: visionario ? 'O que o adulto vê' : 'Mostrar o processo ao adulto',
        icone: Users,
        gaveta: visionario ? (
          <OQueOAdultoVe
            nivel={plano.shareLevel}
            computacao={computacao}
            aviso={doPlano.aviso}
            onNivel={(shareLevel) => {
              doPlano.mudar({ shareLevel })
              estado.setFala('Anotado. Dá para mudar quando quiser, na sua área.')
            }}
          />
        ) : (
          <MostrarOProcesso
            mostra={plano.shareProcess}
            comRisco={!!conferiu.riscou}
            aviso={doPlano.aviso}
            onMostrar={(shareProcess) => {
              doPlano.mudar({ shareProcess })
              estado.setFala(
                shareProcess ? 'O adulto vai ver o processo.' : 'O processo fica só com você.',
              )
            }}
          />
        ),
      }

  // ── A correção ──
  const corr = correcao?.[q]
  const treinoDa = (c: Correcao) => treinoDaCorrecao(c, treino, jogoDaAula, rotuloDoTreino)
  /** O Investigue, a comparação, o "E se…?" e onde a conta aparece, na ordem de sempre. */
  const assuntosDa = (
    itens: readonly Readonly<{ stepId: string; c: Correcao }>[],
    outras?: ReactNode,
  ) => {
    const com = <C extends keyof Correcao>(campo: C) => itens.find(({ c }) => c[campo])
    const investigue = visionario ? com('investigue') : undefined
    const comparacao = com('comparacao')
    const eSe = com('eSe')
    const onde = realizador ? com('ondeAparece') : undefined
    return (
      <>
        {outras}
        {investigue?.c.investigue ? (
          <Investigue
            spec={investigue.c.investigue}
            valor={investigados[investigue.stepId] ?? null}
            onMexer={(v) => setInvestigados((antes) => ({ ...antes, [investigue.stepId]: v }))}
          />
        ) : null}
        {comparacao?.c.comparacao ? (
          <CompareDuasRespostas
            respostas={comparacao.c.comparacao.answers}
            melhor={comparacao.c.comparacao.better}
            porque={comparacao.c.comparacao.why}
            escolhida={comparadas[comparacao.stepId] ?? null}
            onEscolher={(k) => setComparadas((antes) => ({ ...antes, [comparacao.stepId]: k }))}
          />
        ) : null}
        {eSe?.c.eSe ? (
          <ESe
            {...eSe.c.eSe}
            aberto={!!eSesAbertos[eSe.stepId]}
            onAbrir={() => {
              setESesAbertos((antes) => ({ ...antes, [eSe.stepId]: true }))
              estado.setFala('Confira com o caminho da questão: o que mudou e o que ficou igual?')
            }}
          />
        ) : null}
        {onde?.c.ondeAparece ? <OndeAparece texto={onde.c.ondeAparece} /> : null}
      </>
    )
  }
  const itensCorrigidos: ItemCorrigido[] =
    correcao && unidade.itens
      ? unidade.passos.map((i) => {
          const x = simulado.questoes[i] as Questao
          const c = correcao[i] as Correcao
          return {
            questao: x,
            correcao: c,
            suaResposta: x.tipo === 'explicacao' ? '' : suaRespostaNoArquiteto(x, c),
            comoPensar: separarSimbolos(c.comoPensar).comoPensar,
            explicacao: explicacoes[i] ?? null,
          }
        })
      : []
  const itemC = itensCorrigidos.find((it) => it.questao.tipo === 'explicacao')

  // ── O que o Ouvir lê ──
  const lendoPartes = realizador && partesAbertas && !!questao.leitura && !questao.item
  const leitura: Leitura = {
    chave: `${tela}:${q}:${confirmar}:${partesAbertas}`,
    aoOuvir: estado.ouviu,
    textos:
      tela === 'inicio'
        ? [...abertura.ouvir, ...(matematica ? [fraseDaMeta(simulado, meta)] : [])]
        : tela === 'questao'
          ? lendoPartes
            ? leituraDasPartes(questao)
            : leituraDaQuestaoDoInventor(questao, explicacao.comFala)
          : tela === 'pausa'
            ? [`${pausaTitulo}.`, pausaFeitas, pausa.plano, pausa.ficaram, pausa.dica, respire]
            : tela === 'volta'
              ? ['Primeira volta feita.', textoDaVolta, DIRETO]
              : tela === 'revisar'
                ? confirmar
                  ? [aviso]
                  : [
                      'O plano da prova.',
                      explicacaoDoPlano,
                      ...(regraDaProva ? [regraDaProva] : []),
                    ]
                : tela === 'resultado'
                  ? [
                      'Você entregou o simulado.',
                      `${resultadoTxt}.`,
                      ...(adulto ? [adulto] : []),
                      ...planoReal,
                      ...conferiu.linhas,
                      ...(conferiu.riscou ? [conferiu.riscou] : []),
                      ...enganos,
                      'Vale treinar:',
                      ...treinos,
                    ]
                  : !corr
                    ? []
                    : unidade.itens
                      ? [
                          questao.item?.contexto ?? '',
                          ...itensCorrigidos.flatMap((it) =>
                            leituraDaCorrecaoDoArquiteto(it.questao, it.correcao),
                          ),
                        ]
                      : leituraDaCorrecaoDoArquiteto(questao, corr),
  }

  // ── A questão ──
  const respondida = !!resp[q]
  /** O item c escrito com uma parte em branco (do Visionário em diante). */
  const emBrancoNo = (i: number) =>
    visionario && explicacao.modoDe(i) === 'escrever'
      ? partesEmBranco(simulado.questoes[i] as Questao, explicacoes[i]?.partes)
      : null
  // O fim da volta: na segunda, a última pendente; na primeira, a última questão.
  const ultimaDaVolta = volta === 2 ? !pendentes.some((i) => i > q) : q >= ultima
  const explicando = questao.item?.letra === 'c' && questao.tipo === 'explicacao'
  const revisandoAqui = !!revisando[questao.stepId]
  const proxima = explicando
    ? revisandoAqui
      ? 'Guardar e seguir'
      : 'Revisar com os critérios'
    : ultimaDaVolta
      ? celular
        ? 'Ver o plano'
        : 'Ir para o plano'
      : questao.item
        ? 'Próximo item'
        : rotuloDeSeguir(simulado, respondida, !grande)
  const seguir = () => {
    if (!explicando || revisandoAqui) return estado.avancar()
    setRevisando((antes) => ({ ...antes, [questao.stepId]: true }))
    estado.setFala('Passe pelos três critérios e diga quanto acha que a sua resposta vale.')
    // Os critérios abrem embaixo do que foi escrito: na tela baixa, ficariam fora da vista.
    requestAnimationFrame(() => criteriosNaTela.current?.scrollIntoView?.({ block: 'center' }))
  }
  const abas = unidade.passos.map((i): ItemNaAba => {
    const x = simulado.questoes[i] as Questao
    const daExplicacao = x.tipo === 'explicacao'
    return {
      letra: x.item?.letra ?? 'a',
      passo: i,
      estado: !resp[i]
        ? 'falta'
        : marcadas[i]
          ? 'verificar'
          : daExplicacao && emBrancoNo(i) !== null
            ? 'em parte'
            : daExplicacao && explicacoes[i]?.nota !== undefined
              ? 'revisado'
              : 'feito',
    }
  })
  /** O item c: as três partes e, no fim, a revisão pelos critérios. */
  const explicar = () => {
    const { stepId } = questao
    const marcados = criterios[stepId] ?? [false, false, false]
    return (
      <>
        <RespostaExplicada
          questao={questao}
          item={explicacao.doItem(q)}
          desligada={entrega.enviando}
          emPartes
          comAdulto={!realizador}
        />
        {revisandoAqui ? (
          <RevisaoComCriterios
            ref={criteriosNaTela}
            criterios={
              realizador && !olimpica
                ? CRITERIOS_DO_REALIZADOR
                : visionario
                  ? CRITERIOS_DO_VISIONARIO
                  : undefined
            }
            vazias={emBrancoNo(q)}
            marcados={marcados}
            onCriterio={(i) =>
              setCriterios((antes) => ({
                ...antes,
                [stepId]: marcados.map((m, k) => (k === i ? !m : m)),
              }))
            }
            nota={explicacoes[q]?.nota ?? null}
            desligada={entrega.enviando}
            onNota={(nota: NotaDoItem) => {
              estado.explicar(q, (e) => ({ ...e, nota }))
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
  const emNumero = () => (
    <RespostaEmNumero
      key={questao.stepId}
      valor={resp[q] ?? ''}
      unidade={questao.unidade}
      desligada={entrega.enviando}
      onMudar={(novo) => estado.responder(novo || null)}
    />
  )
  // Visionário: na segunda volta, a questão lembra por que foi pulada e traz uma dica.
  const motivoAqui = volta === 2 ? (estado.motivos[q] ?? null) : null
  const lembrete =
    visionario && motivoAqui
      ? computacao
        ? lembreteDeComputacao(motivoAqui)
        : realizador
          ? lembreteDaSegundaVoltaDoRealizador(motivoAqui, canguru)
          : lembreteDaSegundaVolta(motivoAqui, canguru, naOBMEP(simulado))
      : null
  const estimativa =
    visionario && questao.estimativa ? (
      <Folha>
        <Pilulas
          titulo={
            calculadoraLigada
              ? 'Antes da calculadora: quanto deve dar?'
              : 'Antes da conta: quanto deve dar?'
          }
          apoio="(opcional)"
          rotulo="Estimativa"
          data-estimativa=""
          itens={questao.estimativa.map((nome, id) => ({ id: id as ActivityEstimateBand, nome }))}
          valor={estado.estimativas[q] ?? undefined}
          desligada={entrega.enviando}
          onEscolher={(banda) => {
            const repetida = estado.estimativas[q] === banda
            estado.estimar(banda)
            estado.setFala(
              repetida
                ? 'Essa já é a sua estimativa. Dá para trocar de faixa até entregar.'
                : 'Estimativa anotada. Na correção você vê se acertou a faixa.',
            )
          }}
        />
      </Folha>
    ) : null
  const figura =
    questao.figura || (realizador && questao.leitura) ? (
      <FolhaDaFigura
        key={questao.stepId}
        questao={questao}
        rabisco={!computacao}
        emPartes={
          realizador
            ? {
                aberta: partesAbertas,
                onAlternar: () => {
                  setPartesAbertas(!partesAbertas)
                  estado.setFala(falaDasPartes(!partesAbertas))
                },
              }
            : undefined
        }
      />
    ) : null

  // ── O que aparece ──
  const sair = () => {
    explicacao.guardarDesenho()
    void estado.sair()
  }
  const daQuestao = (trecho: string | null) => (
    <QuestaoDaVez
      trecho={trecho}
      questao={unidade.numero}
      total={M}
      tamanho={tamanho}
      mais={volta === 2 && !encerrada ? 'segunda volta' : null}
    />
  )
  const trechoDaVez = trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos}` : null
  // As duas falas que pedem uma ação aparecem no balão; as outras ficam para o leitor de tela.
  const dica = [falas.semResposta, falas.tirouConferi].includes(fala) ? fala : null
  const verPlano = (nome: string) => (
    <Botao papel="outro" icone={Grid3x3} onClick={estado.irRevisar}>
      {nome}
    </Botao>
  )
  const nomeDaFolha = realizador ? nomeDaConsulta(calculadoraLigada) : 'Folha de consulta'
  const consulta =
    visionario && !provaFinanceira ? (
      <Botao
        papel="outro"
        icone={calculadoraLigada ? Calculator : BookOpen}
        aria-label={nomeDaFolha}
        aria-haspopup="dialog"
        onClick={() => abrirConsulta(true)}
      >
        {celular ? 'Consulta' : nomeDaFolha}
      </Botao>
    ) : null
  const [meio, miolo, pe] = ((): readonly [ReactNode, ReactNode, ReactNode] => {
    if (tela === 'inicio')
      return [
        null,
        <AberturaDaProva
          key="inicio"
          leitura={leitura}
          convite={abertura.convite}
          cartoes={abertura.cartoes}
          apoio={abertura.apoio}
          tempo={tempo}
          plano={oSeuPlano}
          acao={{
            rotulo: celular ? 'Começar' : 'Começar o simulado',
            onClick: () => {
              // A meta marcada desta prova não é a que o servidor supõe: grava a que está na tela.
              if (matematica && regua.padrao !== ASSESSMENT_PLAN_DEFAULT.goalMinutes)
                doPlano.mudar({ goalMinutes: plano.goalMinutes })
              estado.irQuestao(0)
            },
          }}
        />,
        null,
      ]
    if (tela === 'questao') {
      const aoLado = grande ? (
        <PlanoAoLado trechos={trechosDoPlano} legenda={LEGENDA_COM_CONFERI} abrir={abrir} />
      ) : null
      return [
        daQuestao(trechoDaVez),
        questao.item ? (
          <QuestaoEmItens
            key="itens"
            leitura={leitura}
            aviso={estado.aviso}
            dica={dica}
            lugar={lugar}
            plano={aoLado}
            questao={questao}
            itens={abas}
            aberto={q}
            onAbrir={estado.irQuestao}
          >
            {questao.tipo === 'explicacao' ? explicar() : emNumero()}
          </QuestaoEmItens>
        ) : (
          <>
            <BalaoDaProva leitura={leitura} aviso={estado.aviso} dica={dica}>
              {questao.enunciado}
            </BalaoDaProva>
            <PalcoDaQuestao
              lugar={lugar}
              plano={aoLado}
              esquerda={
                figura || estimativa ? (
                  <>
                    {figura}
                    {estimativa}
                  </>
                ) : null
              }
            >
              {lembrete ? (
                <Topico icone={Flag} cor="amarelo" titulo={lembrete.titulo} data-segunda-volta="">
                  <p>{lembrete.dica}</p>
                </Topico>
              ) : null}
              {questao.tipo === 'numero' ? (
                emNumero()
              ) : (
                <AlternativasDaQuestao
                  questao={questao}
                  valor={resp[q] ?? null}
                  desligada={entrega.enviando}
                  onEscolher={estado.responder}
                  riscadas={riscadas[q] ?? []}
                  onRiscar={estado.riscar}
                />
              )}
              {respondida ? (
                <Pilulas
                  titulo="Conferi por"
                  itens={metodosDaProva(simulado).map(([id, nome]) => ({ id, nome }))}
                  valor={metodos[q] ?? undefined}
                  desligada={entrega.enviando}
                  onEscolher={estado.marcarMetodo}
                />
              ) : null}
            </PalcoDaQuestao>
          </>
        ),
        pedindoMotivo ? (
          <PeDoMotivo
            key="motivo"
            tamanho={tamanho}
            motivos={motivosDaProva(simulado)}
            desligada={entrega.enviando}
            onMotivo={pularPor}
            onVoltar={() => {
              setMotivoDe(null)
              estado.setFala('Tudo bem. A questão continua aqui.')
            }}
          />
        ) : (
          <PeDaProva
            key="pe"
            tamanho={tamanho}
            saida={
              questao.item ? null : (
                <Botao
                  papel="outro"
                  icone={ChevronRight}
                  disabled={entrega.enviando}
                  onClick={visionario ? pedirMotivo : estado.pular}
                >
                  {celular ? 'Pular' : 'Pular por agora'}
                </Botao>
              )
            }
            acao={
              estado.aviso ? (
                <Botao papel="denovo" grande onClick={estado.guardarDeNovo}>
                  Tentar de novo
                </Botao>
              ) : (
                <Botao papel="terminar" icone={ArrowRight} iconeNoFim grande onClick={seguir}>
                  {proxima}
                </Botao>
              )
            }
          >
            <BotaoComFigura
              icone={Flag}
              cor="amarelo"
              aria-label="Vou verificar depois"
              aria-pressed={respondida && marcadas[q] === true}
              disabled={entrega.enviando}
              onClick={() => estado.marcarConfianca('verificar')}
            >
              Vou verificar
            </BotaoComFigura>
            {grande ? null : (
              <>
                {verPlano(celular ? 'Plano' : 'Plano da prova')}
                {consulta}
                {tempo}
              </>
            )}
          </PeDaProva>
        ),
      ]
    }
    if (tela === 'pausa')
      return [
        daQuestao(`Trecho ${pausaDoTrecho + 1} de ${trechos}`),
        <PausaDaProva
          key="pausa"
          titulo={pausaTitulo}
          feitas={pausaFeitas}
          feitos={pausaDoTrecho + 1}
          trechos={trechos}
          texto={respire}
        >
          <Topico icone={NotebookPen} cor="azul" titulo="O seu plano">
            <p data-plano-da-pausa="">{pausa.plano}</p>
            <p>{pausa.ficaram}</p>
            <p data-dica-da-pausa="">{pausa.dica}</p>
          </Topico>
          <AjusteDaMeta metas={metas} meta={meta} onMeta={mudarMeta} />
        </PausaDaProva>,
        <PeDaProva
          key="pe"
          tamanho={tamanho}
          emPilha
          acao={
            <Botao papel="seguir" grande onClick={() => estado.irQuestao(q + 1)}>
              Continuar
            </Botao>
          }
        >
          {verPlano('Ver o plano da prova')}
          {hojeCumprido ? (
            <Botao
              papel="outro"
              icone={Moon}
              onClick={() => {
                estado.setFala('Até a próxima. Tudo guardado.')
                void estado.pararPorHoje()
              }}
            >
              Parar por hoje
            </Botao>
          ) : null}
          {tempo}
        </PeDaProva>,
      ]
    if (tela === 'volta') {
      const rotulos = rotulosDosPassos(simulado)
      return [
        daQuestao(trechoDaVez),
        <SegundaVolta
          key="volta"
          titulo="Primeira volta feita"
          frase={`${textoDaVolta.split(':')[0]}:`}
          pendentes={pendentes.map((i) => ({
            numero: rotulos[i] ?? i + 1,
            estado: resp[i] ? 'marcada' : 'pulada',
            rotulo: `Questão ${rotulos[i]}, ${resp[i] ? 'para verificar' : 'sem resposta'}`,
          }))}
          porque={pendentes.flatMap((i) => {
            const motivo = estado.motivos[i]
            return motivo && motivo !== 'none'
              ? [`${rotulos[i]}: ${nomeDoMotivo(motivo, motivosDaProva(simulado)).toLowerCase()}`]
              : []
          })}
          texto={DIRETO}
        />,
        <PeDaProva
          key="pe"
          tamanho={tamanho}
          emPilha
          acao={
            <Botao papel="seguir" grande onClick={estado.segundaVolta}>
              Começar a segunda volta
            </Botao>
          }
        >
          {verPlano('Ver o plano')}
        </PeDaProva>,
      ]
    }
    if (tela === 'revisar')
      return [
        <h2 key="plano" className="kz-nome">
          O plano da prova
        </h2>,
        <PlanoInteiro
          key="plano"
          leitura={leitura}
          frase={explicacaoDoPlano}
          aviso={entrega.erro ?? estado.aviso}
          lugar="lab"
          trechos={trechosDoPlano}
          legenda={LEGENDA_COM_CONFERI}
          rotulo={`As ${M} questões`}
          abrir={abrir}
          dica={regraDaProva}
        />,
        <PeDaEntrega
          key="pe"
          tamanho={tamanho}
          entrega={entrega}
          onEntregar={estado.entregar}
          onTentar={() => void estado.enviarTudo()}
        >
          {podeSegundaVolta ? (
            <Botao papel="outro" icone={RotateCcw} onClick={estado.segundaVolta}>
              Começar a segunda volta
            </Botao>
          ) : null}
        </PeDaEntrega>,
      ]
    if (tela === 'resultado' && correcao)
      return [
        null,
        <ResultadoDaProva
          key="resultado"
          tamanho={tamanho}
          emFila
          titulo="Você entregou o simulado"
          conta={resultadoTxt}
          apoio={
            <>
              {adulto ? <p>{adulto}</p> : null}
              {tempoFinal ? (
                <p className="kz-apoio" data-tempo-final="">
                  {tempoFinal}
                </p>
              ) : null}
            </>
          }
          notas={simulado.questoes.map((x, i) => {
            const n = unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
            const nota = notas[i] ?? null
            const [certa, dito] =
              x.tipo !== 'explicacao'
                ? correcao[i]?.acertou
                  ? ([true, 'acertou'] as const)
                  : ([false, 'vale treinar'] as const)
                : realizador
                  ? ([null, 'você confere pela rubrica'] as const)
                  : nota === null
                    ? ([null, 'falta a sua nota'] as const)
                    : ([nota > 2, `você se deu ${nota}`] as const)
            return {
              numero: x.item ? `${n}${x.item.letra}` : n,
              certa,
              rotulo: `Questão ${n}${x.item ? `, item ${x.item.letra}` : ''}, ${dito}`,
            }
          })}
          abrir={estado.verCorrecao}
          frase="Verde é a que você acertou. Toque numa questão para ver a correção."
          folhas={[
            { titulo: 'O plano e o que aconteceu', frases: planoReal },
            {
              titulo: 'Como você conferiu',
              frases: conferiu.riscou ? [...conferiu.linhas, conferiu.riscou] : conferiu.linhas,
            },
            { titulo: 'O que os enganos indicam', frases: enganos },
            { titulo: 'Vale treinar', frases: treinos },
          ].filter(({ frases }) => frases.length)}
          falha={outra.erro}
        />,
        <PeDoResultado
          key="pe"
          tamanho={tamanho}
          onVer={() => estado.verCorrecao()}
          outraProva={outra.acao}
          onMapa={sair}
        >
          {quemVe ? (
            <BotaoComFigura
              icone={quemVe.icone}
              cor="cinza"
              aria-haspopup="dialog"
              onClick={() => setQuemVeAberto(true)}
            >
              {quemVe.nome}
            </BotaoComFigura>
          ) : null}
          {realizador && (enderecoDoResumo || questaoAberta) ? (
            <nav aria-label="Depois" data-depois="" className="contents">
              {enderecoDoResumo ? (
                <LinkDoPe href={enderecoDoResumo} icone={List} onAbrir={verAte}>
                  Ver o seu resumo
                </LinkDoPe>
              ) : null}
              {questaoAberta ? (
                <LinkDoPe href={questaoAberta} icone={Mapa} onAbrir={verAte}>
                  A questão aberta
                </LinkDoPe>
              ) : null}
            </nav>
          ) : null}
        </PeDoResultado>,
      ]
    if (corr) {
      const recuperar = realizador ? (
        <RetomadaRealizador
          key={questao.stepId}
          tema={questao.tema}
          id={percursoDoErro(computacao, educacaoFinanceira, q, corr.aula, corr.missao)}
        />
      ) : null
      const comum = { leitura, lugar, treino: treinoDa(corr), onTreinar: verAte }
      const { um, outro } = caminhosDaCorrecao(corr)
      const daEstimativa = visionario
        ? estimativaNaCorrecao(questao, corr, estado.estimativas[q] ?? null)
        : null
      return [
        daQuestao('Correção'),
        unidade.itens ? (
          <CorrecaoDosItens
            key={unidade.numero}
            {...comum}
            titulo="Dois jeitos de resolver"
            itens={itensCorrigidos}
            caminhos={({ questao: x, correcao: c }) => {
              const segundo = x.tipo === 'explicacao' ? caminhosDaCorrecao(c).outro : null
              return segundo ? [[`Outro caminho, ${segundo.label}:`, segundo.text]] : []
            }}
            midia={midia}
            nota={
              itemC ? (
                <NotaDoItemC
                  titulo="Os critérios e as notas"
                  item={itemC}
                  nota={
                    (realizador
                      ? itemC.explicacao?.nota
                      : notas[simulado.questoes.indexOf(itemC.questao)]) ?? null
                  }
                  onNota={
                    realizador
                      ? undefined
                      : (nota) => {
                          revisao.mudar(itemC.questao.stepId, nota)
                          estado.setFala(
                            `Anotado: você se deu ${nota}. O seu resultado já conta com ela.`,
                          )
                        }
                  }
                >
                  {realizador ? (
                    <p data-quem-acompanha="">
                      {QUEM_ACOMPANHA_DEU}: {SO_SE_COMPARTILHAR}
                    </p>
                  ) : null}
                  <p className="kz-apoio">
                    {realizador
                      ? RUBRICA_E_SUA
                      : 'Você confere pela rubrica, e a nota entra no seu resultado. Confira a resposta e se cada passo explica o seguinte. Outro método também vale se o argumento funcionar.'}
                  </p>
                </NotaDoItemC>
              ) : null
            }
          >
            {itensCorrigidos.some((it) => !it.correcao.acertou) && recuperar}
            {assuntosDa(
              itensCorrigidos.map((it) => ({ stepId: it.questao.stepId, c: it.correcao })),
            )}
          </CorrecaoDosItens>
        ) : (
          <CorrecaoDaQuestao
            key={questao.stepId}
            {...comum}
            questao={questao}
            correcao={corr}
            suaResposta={suaRespostaNoArquiteto(questao, corr)}
            comoPensar={um}
            rotuloDoCaminho={questao.emFrases ? 'Como pensar:' : 'Um caminho: pelo caso'}
            simbolos={outro?.text}
            rotuloDosSimbolos={outro ? `Outro caminho: ${outro.label}` : undefined}
            antes={
              <>
                <p className="kz-apoio">
                  {comoConferiuNaCorrecao(
                    metodos[q] ?? null,
                    marcadas[q] === true,
                    metodosDaProva(simulado),
                  )}
                </p>
                {!corr.acertou && recuperar}
                {daEstimativa ? (
                  <p className="kz-apoio" data-estimativa-na-correcao="">
                    {daEstimativa}
                  </p>
                ) : null}
              </>
            }
          >
            {assuntosDa(
              [{ stepId: questao.stepId, c: corr }],
              <PorQueAsOutras {...porQueAsOutras(questao, corr)} />,
            )}
          </CorrecaoDaQuestao>
        ),
        <PeDaCorrecao
          key="pe"
          tamanho={tamanho}
          primeira={unidadeAtual === 0}
          ultima={unidadeAtual >= M - 1}
          onPasso={(d) => estado.verCorrecao(unidades[unidadeAtual + d]?.passos[0])}
          onResultado={estado.irResultado}
        >
          {grande ? null : consulta}
        </PeDaCorrecao>,
      ]
    }
    return [null, null, null]
  })()

  const janela = estado.emOutroLugar ? (
    <SeguirDeLa faixa={faixa} onSeguir={estado.seguirDeLa} />
  ) : confirmar ? (
    <JanelaDeEntrega
      leitura={leitura}
      aviso={aviso}
      faltam={noPlano.filter((x) => x.estado !== 'respondida' && x.estado !== 'conferida')}
      abrir={(k) => {
        setConfirmar(false)
        abrirUnidade(k)
      }}
      onVoltar={() => setConfirmar(false)}
      onEntregar={() => void estado.enviarTudo()}
    />
  ) : consultaNaTela ? (
    <FolhaDeConsulta
      titulo={nomeDaFolha}
      {...(computacao
        ? { cartoes: CONSULTA_DE_COMPUTACAO, aviso: AVISO_DA_CONSULTA_DE_COMPUTACAO }
        : {
            cartoes: educacaoFinanceira
              ? CONSULTA_DE_EDUCACAO_FINANCEIRA
              : realizador
                ? CONSULTA_DO_REALIZADOR
                : CONSULTA_DO_VISIONARIO,
            aviso: realizador ? avisoDaConsultaDoRealizador(calculadoraLigada) : AVISO_DA_CONSULTA,
          })}
      lembrete={
        tela === 'questao'
          ? `Questão ${unidade.numero}: ${questao.item?.contexto ?? questao.enunciado}`
          : null
      }
      calculadora={
        calculadoraLigada
          ? ({
              visor,
              onVisor: setVisor,
              onCalculou: estado.usarCalculadora,
            } satisfies CalculadoraDaConsulta)
          : null
      }
      onFechar={() => abrirConsulta(false)}
    />
  ) : quemVe && quemVeAberto && tela === 'resultado' ? (
    <GavetaDeQuemVe resumo={realizador} onFechar={() => setQuemVeAberto(false)}>
      {quemVe.gaveta}
    </GavetaDeQuemVe>
  ) : null

  return (
    <TelaDaProva
      faixa={faixa}
      simulado={simulado}
      tela={tela}
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={sair}
      saindo={estado.saindo}
      meio={meio}
      apoios={
        grande && (tela === 'questao' || tela === 'correcao') ? (
          <>
            {consulta}
            {tela === 'questao' ? tempo : null}
          </>
        ) : null
      }
      // Sem balão na tela, o Ouvir fica na barra.
      leitura={tela === 'pausa' || tela === 'volta' || tela === 'resultado' ? leitura : null}
      fala={dica ? undefined : fala}
      pe={pe}
      janela={janela}
    >
      {miolo}
    </TelaDaProva>
  )
}

/** "Por que vai pular?", no lugar do pé da questão: o motivo guia a segunda volta. */
function PeDoMotivo({
  tamanho,
  motivos,
  desligada,
  onMotivo,
  onVoltar,
}: Readonly<{
  tamanho: TamanhoDaTela
  /** "Só pular" por último. */
  motivos: readonly (readonly [ActivitySkipReason, string])[]
  desligada: boolean
  onMotivo: (motivo: ActivitySkipReason) => void
  onVoltar: () => void
}>) {
  return (
    <PeDaProva
      tamanho={tamanho}
      emPilha
      saida={
        <Botao papel="outro" icone={ArrowLeft} onClick={onVoltar}>
          Voltar
        </Botao>
      }
      acao={
        <Botao
          papel="terminar"
          icone={ArrowRight}
          iconeNoFim
          grande
          disabled={desligada}
          onClick={() => onMotivo('none')}
        >
          Só pular
        </Botao>
      }
    >
      <div role="group" aria-label="Por que vai pular?" data-motivo="" className="kz-acoes">
        <b>Por que vai pular?</b>
        {motivos.map(([id, nome]) =>
          id === 'none' ? null : (
            <Botao
              key={id}
              papel="outro"
              icone={null}
              disabled={desligada}
              onClick={() => onMotivo(id)}
            >
              {nome}
            </Botao>
          ),
        )}
      </div>
    </PeDaProva>
  )
}

/** Um caminho para depois da prova. O clique vai pelo host, que guarda a tentativa antes de sair. */
function LinkDoPe({
  href,
  icone,
  onAbrir,
  children,
}: Readonly<{
  href: string
  icone: LucideIcon
  onAbrir: (href: string) => void
  children: string
}>) {
  return (
    <Botao
      como="a"
      papel="outro"
      icone={icone}
      href={href}
      onClick={(e) => {
        e.preventDefault()
        onAbrir(href)
      }}
    >
      {children}
    </Botao>
  )
}

/**
 * A ficha do simulado: os cartões e a ação de quem hospeda (Começar, Continuar ou Ver o resultado).
 * O plano é escolhido dentro da tentativa, na primeira tela.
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
  faixa?: FaixaDoPlano
  /** Realizador: "Não sabe por onde começar? Faça a sondagem". */
  rodape?: ReactNode
}>) {
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <ProvaNaoAbriu faixa={faixa} onSair={onSair} />
  const abertura = aberturaDaFaixa(simulado, faixa, tamanho === 'celular')
  const computacao = ehDeComputacao(simulado)
  const comHoje = faixa !== 'arquiteto' && temPlanoDoDia(simulado)
  return (
    <TelaDaProva
      faixa={faixa}
      simulado={simulado}
      tela="ficha"
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={onSair}
    >
      <AberturaDaProva
        leitura={{ textos: abertura.ouvir, chave: 'ficha' }}
        convite={abertura.convite}
        cartoes={abertura.cartoes}
        apoio={abertura.apoio}
        plano={
          <p>
            {computacao
              ? `Ao começar, você escolhe o seu plano: na ordem ou em duas voltas${comHoje ? ', e quanto faz hoje' : ''}.`
              : faixa === 'realizador'
                ? PLANO_NA_FICHA_DO_REALIZADOR
                : comHoje
                  ? 'Ao começar, você escolhe o seu plano: na ordem ou em duas voltas, a meta de cada trecho e quanto faz hoje.'
                  : 'Ao começar, você escolhe o seu plano: na ordem ou em duas voltas, e a meta de cada trecho.'}
          </p>
        }
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
        // A sondagem é de Matemática.
        rodape={computacao ? undefined : rodape}
      />
    </TelaDaProva>
  )
}
