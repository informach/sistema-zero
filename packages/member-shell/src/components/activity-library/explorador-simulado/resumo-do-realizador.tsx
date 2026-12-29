'use client'

import {
  JOGOS_DE_MATEMATICA,
  NIVEIS_DE_MATEMATICA,
  type TrainingGame,
} from '@sistemazero/core/activity-games/jogos-de-matematica'
import {
  CASA_DO_JOGO_DO_REALIZADOR,
  jogoDaAulaDoRealizador,
} from '@sistemazero/core/activity-games/realizador-basico'
import type {
  ActivityAssessmentQuestion,
  ActivityAssessmentReport,
  AssessmentShareLinkLevel,
} from '@sistemazero/core/activity-learning'
import {
  Botao,
  Cabecalho,
  type CorDeFuncao,
  Escolhas,
  Grade,
  Linha,
  type LinhaDaTabela,
  Selo,
  Tabela,
  Voltar,
} from '@sistemazero/ui/kids'
import { Folha, Folhas } from '@sistemazero/ui/kids/jogo'
import {
  BadgeCheck,
  Check,
  Clock,
  Flag,
  Link,
  ListChecks,
  type LucideIcon,
  RotateCcw,
  Ruler,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import type { ResumoDoSimulado } from './api-do-realizador'
import { METODOS_DE_CONFERIR, NOME_DO_ENGANO, nomeDoMetodo } from './modelo-arquiteto-telas'
import {
  emLista,
  METODOS_DE_COMPUTACAO,
  MOTIVOS_DE_COMPUTACAO,
  semEstimativaNemCalculadora,
} from './modelo-computacao'
import {
  dataCurta,
  NAO_E_PROVA_OFICIAL,
  VISTAS_DO_RESUMO,
  type VistaDoResumo,
} from './modelo-realizador'
import { MOTIVOS_DE_PULAR, nomeDoMotivo } from './modelo-visionario'
import { GavetaDeQuemVe, QuemVeOSeuResumo } from './prova/quem-ve'
import { nomeDoJogo } from './treino-matematica'

/**
 * O resumo do simulado do Realizador: a
 * pessoa vê tudo, com o processo; "Ver como" mostra o que vai no link se ela compartilhar com quem
 * acompanha (só os acertos, os trechos e o que treinar) e o que o link não leva. Sem o tempo de
 * cada questão (rapidez não mede o que se sabe) e sem marcar quem usou o Ouvir. O mesmo quadro
 * serve à página pública do link (`modo: 'link'`), com o relatório que o servidor já recortou.
 */

// ── As contas do resumo (puras) ───────────────────────────────────────────────────────────

/** A matéria da prova, pelo título (o relatório não a traz). */
export function materiaDoResumo(titulo: string): string {
  if (/computação/i.test(titulo)) return 'Computação'
  if (/educação financeira/i.test(titulo)) return 'Educação financeira'
  return 'Matemática'
}

/** As questões erradas e em branco, para rever na correção (a prova sem jogo para treinar). */
export const questoesParaRever = (report: ActivityAssessmentReport): number[] =>
  report.questions
    .filter((q) => q.outcome === 'wrong' || q.outcome === 'blank')
    .map((q) => q.number)

/** O jogo que treina a questão: o escrito nela ou, sem ele, o do Básico da aula. */
export function jogoDaQuestao(q: ActivityAssessmentQuestion): TrainingGame | null {
  const daAula = jogoDaAulaDoRealizador(q.lesson)
  return q.training ?? (daAula ? { level: 'basico', game: daAula } : null)
}

/** Um jogo para treinar e a ideia para o dia a dia (a da aula da questão). */
export type JogoParaTreinar = TrainingGame & Readonly<{ ideia: string | null }>

const ordemDoJogo = ({ level, game }: TrainingGame) =>
  NIVEIS_DE_MATEMATICA.indexOf(level) * 100 + game

/** Os jogos das questões que valem treinar (as erradas e as em branco), do Básico ao Avançado. */
export function jogosParaTreinar(report: ActivityAssessmentReport): JogoParaTreinar[] {
  const jogos = new Map<number, JogoParaTreinar>()
  for (const q of report.questions) {
    if (q.outcome !== 'wrong' && q.outcome !== 'blank') continue
    const jogo = jogoDaQuestao(q)
    if (!jogo || jogos.has(ordemDoJogo(jogo))) continue
    const daAula = jogoDaAulaDoRealizador(q.lesson)
    jogos.set(ordemDoJogo(jogo), {
      ...jogo,
      ideia: (daAula && CASA_DO_JOGO_DO_REALIZADOR[daAula]) || null,
    })
  }
  return [...jogos.values()].sort((a, b) => ordemDoJogo(a) - ordemDoJogo(b))
}

/** "Jogo 03 · Produtos e lotes" / "Jogo 07 do Intermediário · Variações de preço" */
export function tituloDoJogo(jogo: TrainingGame): string {
  const nome = nomeDoJogo(jogo)
  const titulo = JOGOS_DE_MATEMATICA.realizador[jogo.level][jogo.game - 1] ?? ''
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} · ${titulo}`
}

const minutos = (s: number | null) => (s === null ? null : Math.round(s / 60))
const questoes = (n: number) => `${n} ${n === 1 ? 'questão' : 'questões'}`

/** Os minutos de cada trecho (null se faltar medida). */
export function minutosDosTrechos(report: ActivityAssessmentReport): number[] | null {
  const lista = report.sections.map((s) => minutos(s.activeSeconds))
  return lista.every((m) => m !== null) ? (lista as number[]) : null
}

/** "Para ler o resultado": os trechos, os enganos e, com o processo, como fez. */
export function leituraDoResultado(
  report: ActivityAssessmentReport,
  comProcesso: boolean,
  computacao = false,
): string {
  const partes: string[] = []
  const trechos = minutosDosTrechos(report)
  const meta = report.plan?.goalMinutes ?? 0
  if (trechos)
    partes.push(
      `Os trechos levaram ${trechos.join(', ')} min${
        computacao ? '' : meta ? `, com a meta de ${meta} min` : ', sem meta de tempo'
      }.`,
    )
  const enganos = (report.errorKinds ?? []).filter((e) => e.questions > 0)
  if (enganos.length)
    partes.push(
      `O que os enganos indicam: ${enganos
        .map((e) => `${NOME_DO_ENGANO[e.kind].toLowerCase()}, ${e.questions}`)
        .join('; ')}.`,
    )
  partes.push('O resumo não mostra o tempo de cada questão: rapidez não mede o que se sabe.')
  if (comProcesso) {
    if (report.checkMethods?.length)
      partes.push(
        '"Como fez" mostra o método de cada resposta; acertar quase todas as conferidas é o sinal que importa.',
      )
    if (report.struckCorrectQuestions)
      partes.push(
        `Riscou a certa em ${questoes(report.struckCorrectQuestions)}: vale rever o critério de descarte.`,
      )
    if (report.estimates?.questions)
      partes.push(
        `Estimou antes da calculadora em ${report.estimates.questions} e acertou a faixa em ${report.estimates.inBand}.`,
      )
    const calc = report.calculatorQuestions
    const cons = report.consultedQuestions
    if (!computacao && calc !== null && calc !== undefined && cons !== null && cons !== undefined)
      partes.push(`Usou a calculadora em ${calc} e a consulta em ${cons}.`)
    else if (cons !== null && cons !== undefined) partes.push(`Abriu a consulta em ${cons}.`)
    for (const s of report.skipReasons ?? []) {
      if (s.reason === 'none' || !s.questions) continue
      partes.push(
        `Pulou ${s.questions} porque “${nomeDoMotivo(
          s.reason,
          computacao ? MOTIVOS_DE_COMPUTACAO : MOTIVOS_DE_PULAR,
        ).toLowerCase()}” e acertou ${s.correct} na segunda volta.`,
      )
    }
  }
  partes.push('Nada disso entra em ranking.')
  return partes.join(' ')
}

/** "Como fez" de uma questão: o método, a estimativa, a consulta, a calculadora e o pulo. */
export function comoFez(q: ActivityAssessmentQuestion, computacao = false): string[] {
  if (q.outcome === 'blank') return []
  const partes: string[] = []
  const metodo = nomeDoMetodo(
    q.checkMethod ?? null,
    computacao ? METODOS_DE_COMPUTACAO : METODOS_DE_CONFERIR,
  )
  if (metodo) partes.push(metodo.toLowerCase())
  else if (q.flagged) partes.push('vou verificar')
  if (q.estimateInBand === true) partes.push('estimou na faixa')
  if (q.estimateInBand === false) partes.push('estimou fora da faixa')
  if (q.consulted) partes.push('abriu a consulta')
  if (q.calculator) partes.push('usou a calculadora')
  if (q.skipReason && q.skipReason !== 'none')
    partes.push(
      `pulou (${nomeDoMotivo(
        q.skipReason,
        computacao ? MOTIVOS_DE_COMPUTACAO : MOTIVOS_DE_PULAR,
      ).toLowerCase()}), voltou`,
    )
  return partes
}

// ── A tela ────────────────────────────────────────────────────────────────────────────────

/** Um número do resumo: o valor, o que ele conta e o desenho do assunto. */
type Numero = Readonly<{ valor: string; conta: string; icone: LucideIcon; cor: CorDeFuncao }>

/** Os acertos, o tempo dos trechos e o plano: o que o link "só os acertos" também leva. */
function numerosDaProva(report: ActivityAssessmentReport, computacao: boolean): Numero[] {
  const trechos = minutosDosTrechos(report)
  const plano = report.plan
  const meta = plano?.goalMinutes ? `, meta de ${plano.goalMinutes} min` : ', sem meta de tempo'
  const dias = plano?.todaySections
    ? `, ${plano.todaySections === 1 ? '1 trecho' : `${plano.todaySections} trechos`} por dia`
    : ''
  return [
    {
      valor: `${report.correct} de ${report.total - report.recorded}`,
      conta: report.blank ? `acertos · ${report.blank} em branco` : 'acertos',
      icone: Check,
      cor: 'verde',
    },
    ...(trechos
      ? [
          {
            valor: `${trechos.reduce((s, n) => s + n, 0)} min`,
            conta: `trechos: ${trechos.join(', ')} min`,
            icone: Clock,
            cor: 'cinza',
          } as const,
        ]
      : []),
    ...(plano
      ? [
          {
            valor: plano.strategy === 'two_passes' ? 'duas voltas' : 'na ordem',
            conta: `o plano escolhido${computacao ? '' : meta}${dias}`,
            icone: ListChecks,
            cor: 'azul',
          } as const,
        ]
      : []),
  ]
}

/** Como a pessoa fez: só para ela e para o link "com o processo". */
function numerosDoProcesso(report: ActivityAssessmentReport): Numero[] {
  const conferidas = (report.checkMethods ?? []).reduce(
    (s, m) => ({ q: s.q + m.questions, c: s.c + m.correct }),
    { q: 0, c: 0 },
  )
  return [
    ...(report.estimates?.questions
      ? [
          {
            valor: `${report.estimates.inBand} de ${report.estimates.questions}`,
            conta: 'estimativas na faixa certa, antes da conta',
            icone: Ruler,
            cor: 'roxo',
          } as const,
        ]
      : []),
    ...(conferidas.q
      ? [
          {
            valor: `${conferidas.c} de ${conferidas.q}`,
            conta: 'certas entre as que disse ter conferido',
            icone: BadgeCheck,
            cor: 'verde',
          } as const,
        ]
      : []),
    ...(report.markedQuestions
      ? [
          {
            valor: `${report.markedCorrect ?? 0} de ${report.markedQuestions}`,
            conta: 'certas entre as que deixou para verificar',
            icone: Flag,
            cor: 'amarelo',
          } as const,
        ]
      : []),
  ]
}

function respostaDada({ outcome, answer }: ActivityAssessmentQuestion): string {
  if (outcome === 'blank') return 'em branco'
  if (!answer) return ''
  return `${answer.letter ? `${answer.letter} · ` : ''}${answer.text}`
}

const RESULTADO = {
  correct: (
    <Selo tipo="feito" icone={Check}>
      Certa
    </Selo>
  ),
  wrong: <Selo icone={RotateCcw}>Errada</Selo>,
  blank: <Selo>Em branco</Selo>,
  recorded: <Selo tipo="lembrete">Pela rubrica</Selo>,
} as const satisfies Record<ActivityAssessmentQuestion['outcome'], ReactNode>

function QuestaoPorQuestao({
  report,
  comProcesso,
  computacao,
}: Readonly<{ report: ActivityAssessmentReport; comProcesso: boolean; computacao: boolean }>) {
  const linha = (q: ActivityAssessmentQuestion): LinhaDaTabela => {
    const jogo = jogoDaQuestao(q)
    const resposta = respostaDada(q)
    const engano =
      q.outcome === 'wrong'
        ? `${q.errorKind ? `${NOME_DO_ENGANO[q.errorKind]}. ` : ''}${q.errorHint ?? ''}`.trim()
        : ''
    const processo = comProcesso ? comoFez(q, computacao).join(' · ') : ''
    return {
      id: String(q.number),
      nome: `${q.number}. ${q.theme}${jogo ? ` · ${nomeDoJogo(jogo)}` : ''}`,
      resumo: [q.outcome === 'blank' ? '' : resposta, engano, processo]
        .filter(Boolean)
        .map((parte) => parte.replace(/\.$/, ''))
        .join('. '),
      celulas: [resposta, RESULTADO[q.outcome], engano, ...(comProcesso ? [processo] : [])],
    }
  }
  return (
    <Tabela
      rotulo="Questão por questão"
      primeira="Questão"
      colunas={[
        'Resposta',
        { nome: 'Resultado', fica: true },
        'O erro indica',
        ...(comProcesso ? ['Como fez'] : []),
      ]}
      linhas={report.questions.map(linha)}
      estreita="cartao"
    />
  )
}

function ParaTreinar({
  report,
  comIdeias,
}: Readonly<{ report: ActivityAssessmentReport; comIdeias: boolean }>) {
  const jogos = jogosParaTreinar(report)
  const rever = questoesParaRever(report)
  const titulo =
    rever.length && !jogos.length
      ? 'Para rever'
      : comIdeias
        ? 'Para treinar e usar no dia a dia'
        : 'Para treinar'
  return (
    <Folha titulo={titulo} data-treinar="">
      {jogos.slice(0, 3).map((j) => (
        <p key={ordemDoJogo(j)}>
          <b>{`${tituloDoJogo(j)}${comIdeias ? ':' : ''}`}</b>
          {comIdeias ? ` ${j.ideia ?? 'repetir o jogo da aula.'}` : null}
        </p>
      ))}
      {jogos.length ? null : (
        <p>
          {rever.length
            ? `${rever.length === 1 ? 'A questão' : 'As questões'} ${emLista(rever)}. A correção mostra a resposta certa e como pensar.`
            : 'Nada. Acertou todas!'}
        </p>
      )}
      {jogos.length > 3 ? (
        <p className="kz-apoio">
          {`E mais ${jogos.length === 4 ? '1 jogo' : `${jogos.length - 3} jogos`} na correção de cada questão.`}
        </p>
      ) : null}
    </Folha>
  )
}

/** O que o link leva e o que fica com a pessoa, antes de ela gerar um. */
function OQueOLinkNaoLeva({
  titulo,
  completedAt,
  computacao,
}: Readonly<{ titulo: string; completedAt: string; computacao: boolean }>) {
  return (
    <Folhas divisao="uma">
      <Folha titulo="O que quem acompanha recebe no link">
        <p>
          {`${titulo}, entregue em ${dataCurta(completedAt)}. Os acertos, os trechos, o que os enganos indicam e o que treinar.`}
        </p>
        <p className="kz-apoio">
          {`Sem como você fez, sem ${computacao ? 'a consulta' : 'a calculadora e a consulta'}, sem as respostas escritas. O link expira em 30 dias, e você pode desfazer antes.`}
        </p>
      </Folha>
    </Folhas>
  )
}

/** Quem vê: a frase muda com a vista aberta. */
function quemVe(vista: VistaDoResumo, computacao: boolean, comJogos: boolean): string {
  const doLink =
    'O link leva os acertos, os trechos, o que os enganos indicam e o que treinar. Como você fez, a calculadora e a consulta ficam com você.'
  return `Só você, até decidir compartilhar; dá para desfazer o link. ${
    vista === 'tudo'
      ? `Esta é a sua visão, completa. O link “com o processo” leva o mesmo${comJogos ? ', menos as ideias do dia a dia' : ''}.`
      : computacao
        ? semEstimativaNemCalculadora(doLink)
        : doLink
  }`
}

export function ResumoDoRealizador({
  titulo,
  completedAt,
  report,
  modo = 'dono',
  nivelDoLink,
  primeiroNome,
  expiraEm,
  api,
  origemDoLink,
  onSair,
}: Readonly<{
  titulo: string
  completedAt: string
  report: ActivityAssessmentReport
  /** A própria pessoa (as três vistas) ou a página pública do link. */
  modo?: 'dono' | 'link'
  /** No link: o nível que a pessoa escolheu. */
  nivelDoLink?: AssessmentShareLinkLevel
  primeiroNome?: string | null
  expiraEm?: string
  /** Na área da pessoa: gerar e desfazer o link ("Quem vê o seu resumo"). */
  api?: ResumoDoSimulado | null
  origemDoLink?: string
  onSair?: () => void
}>) {
  const [vista, setVista] = useState<VistaDoResumo>('tudo')
  const [gaveta, setGaveta] = useState(false)
  const dono = modo === 'dono'
  const materia = materiaDoResumo(titulo)
  const computacao = materia === 'Computação'
  const comProcesso = dono ? vista === 'tudo' : nivelDoLink === 'process'
  const numeros = [
    ...numerosDaProva(report, computacao),
    ...(comProcesso ? numerosDoProcesso(report) : []),
  ]
  return (
    <div
      data-resumo-do-realizador={dono ? vista : `link-${nivelDoLink ?? 'scores'}`}
      className="flex flex-col gap-(--fx-vao)"
    >
      <Cabecalho
        titulo={dono ? `Seu resumo · ${titulo}` : titulo}
        frase={
          dono
            ? `${materia} · Realizador. ${NAO_E_PROVA_OFICIAL}`
            : `Resumo compartilhado${primeiroNome ? ` por ${primeiroNome}` : ''}. Entregue em ${dataCurta(completedAt)}${expiraEm ? ` · o link vale até ${dataCurta(expiraEm)}` : ''}. ${NAO_E_PROVA_OFICIAL}`
        }
        voltar={
          onSair ? (
            <Voltar como="button" rotulo="Voltar para o simulado" onClick={onSair} />
          ) : undefined
        }
        ladoDesce
      >
        {dono && api ? (
          <Botao papel="outro" icone={Link} onClick={() => setGaveta(true)}>
            Quem vê o seu resumo
          </Botao>
        ) : null}
      </Cabecalho>
      {dono ? (
        <Escolhas
          rotulo="Ver como"
          ladoALado
          opcoes={VISTAS_DO_RESUMO.map(([id, texto]) => ({ id, texto }))}
          escolhidas={[vista]}
          onEscolher={setVista}
        />
      ) : null}
      {dono && vista === 'fora' ? (
        <OQueOLinkNaoLeva titulo={titulo} completedAt={completedAt} computacao={computacao} />
      ) : (
        <>
          <Grade colunas={3}>
            {numeros.map(({ valor, conta, icone, cor }) => (
              <Linha key={conta} icone={icone} cor={cor} nome={valor} frase={conta} />
            ))}
          </Grade>
          <QuestaoPorQuestao report={report} comProcesso={comProcesso} computacao={computacao} />
          <Folhas divisao="fila">
            {/* As ideias do dia a dia ficam só com a pessoa: o link leva o que treinar. */}
            <ParaTreinar report={report} comIdeias={dono && vista === 'tudo'} />
            <Folha titulo="Para ler o resultado">
              <p data-ler-o-resultado="">{leituraDoResultado(report, comProcesso, computacao)}</p>
            </Folha>
            {dono ? (
              <Folha titulo="Quem vê este resumo">
                <p>{quemVe(vista, computacao, jogosParaTreinar(report).length > 0)}</p>
              </Folha>
            ) : null}
          </Folhas>
        </>
      )}
      {gaveta && api ? (
        <GavetaDeQuemVe resumo onFechar={() => setGaveta(false)}>
          <QuemVeOSeuResumo api={api} origem={origemDoLink} computacao={computacao} />
        </GavetaDeQuemVe>
      ) : null}
    </div>
  )
}
