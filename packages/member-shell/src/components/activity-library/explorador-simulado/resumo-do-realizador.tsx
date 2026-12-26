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
import { type CSSProperties, type ReactNode, useState } from 'react'
import { FONTE_BALOO, FONTE_NUNITO, useRetrato } from '../games/explorador/m1-pecas'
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
import { C } from './pecas-construtor'
import { QuemVeOSeuResumo } from './pecas-realizador'
import { Escolha } from './telas-arquiteto'
import { nomeDoJogo } from './treino-matematica'

/**
 * O resumo do simulado do Realizador (canvas do simulado do Realizador, `gen-real/resumo.py`): a
 * pessoa vê tudo, com o processo; "Ver como" mostra o que vai no link se ela compartilhar com quem
 * acompanha (só os acertos, os trechos e o que treinar) e o que o link não leva. Sem o tempo de
 * cada questão (rapidez não mede o que se sabe) e sem marcar quem usou o Ouvir. O mesmo quadro
 * serve à página pública do link (`modo: 'link'`), com o relatório que o servidor já recortou.
 */

// ── As contas do resumo (puras) ───────────────────────────────────────────────────────────

const LETRA_DO_PROCESSO: CSSProperties = { color: C.verdeEscuro, fontWeight: 900 }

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

const cartao: CSSProperties = {
  background: '#fff',
  borderRadius: 18,
  padding: '14px 16px',
  boxShadow: `0 0 0 2px ${C.linha}`,
  display: 'flex',
  flexDirection: 'column',
}
const tituloDoCartao: CSSProperties = { fontFamily: FONTE_BALOO, fontSize: 20, margin: 0 }

function Numeros({ lista }: Readonly<{ lista: readonly (readonly [string, string, string])[] }>) {
  return (
    <div
      className="grid"
      style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}
    >
      {lista.map(([n, texto, cor]) => (
        <div key={texto} style={{ ...cartao, padding: '12px 16px', borderRadius: 18 }}>
          <b style={{ fontFamily: FONTE_BALOO, fontSize: 26, color: cor }}>{n}</b>
          <span style={{ fontSize: 13, color: C.cinza, fontWeight: 700 }}>{texto}</span>
        </div>
      ))}
    </div>
  )
}

function Tabela({
  report,
  comProcesso,
  computacao,
}: Readonly<{ report: ActivityAssessmentReport; comProcesso: boolean; computacao: boolean }>) {
  const td: CSSProperties = {
    padding: '5px 8px',
    borderTop: '1px solid #eef2f7',
    verticalAlign: 'top',
  }
  return (
    <div
      style={{
        flex: '1 1 0',
        minWidth: 0,
        overflow: 'auto',
        borderRadius: 18,
        boxShadow: `0 0 0 2px ${C.linha}`,
        background: '#fff',
      }}
    >
      <table
        data-tabela-do-resumo=""
        style={{
          width: '100%',
          minWidth: comProcesso ? 760 : 600,
          borderCollapse: 'collapse',
          fontSize: 12.5,
          lineHeight: 1.3,
        }}
      >
        <thead>
          <tr style={{ background: '#f3f5f9', textAlign: 'left', color: C.cinza }}>
            {[
              'Nº',
              'Tema',
              'Resposta',
              '',
              'O erro indica',
              ...(comProcesso ? ['Como fez'] : []),
            ].map((h, k) => (
              <th
                // biome-ignore lint/suspicious/noArrayIndexKey: o cabeçalho é fixo
                key={k}
                scope="col"
                style={{ padding: '6px 8px' }}
              >
                {h || <span className="sr-only">Acertou</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.questions.map((q) => {
            const jogo = jogoDaQuestao(q)
            const ok = q.outcome === 'correct'
            const resposta =
              q.outcome === 'blank'
                ? 'em branco'
                : q.answer
                  ? `${q.answer.letter ? `${q.answer.letter} · ` : ''}${q.answer.text}`
                  : ''
            const processo = comoFez(q, computacao)
            return (
              <tr key={q.number}>
                <td style={td}>
                  <b>{q.number}</b>
                </td>
                <td style={td}>
                  {q.theme}
                  {jogo ? <span style={{ color: C.cinza }}>{` · ${nomeDoJogo(jogo)}`}</span> : null}
                </td>
                <td style={td}>{resposta}</td>
                <td style={td}>
                  {q.outcome === 'recorded' ? (
                    <span style={{ color: C.cinza }}>rubrica</span>
                  ) : (
                    <span style={{ fontWeight: 900, color: ok ? C.verdeEscuro : C.vermelhoEscuro }}>
                      <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
                      <span className="sr-only">{ok ? 'acertou' : 'errou'}</span>
                    </span>
                  )}
                </td>
                <td style={{ ...td, color: C.cinza }}>
                  {q.outcome === 'wrong' ? (
                    <>
                      {q.errorKind ? (
                        <b style={{ color: '#4a2a9c' }}>{`${NOME_DO_ENGANO[q.errorKind]}. `}</b>
                      ) : null}
                      {q.errorHint ?? ''}
                    </>
                  ) : null}
                </td>
                {comProcesso ? (
                  <td style={{ ...td, color: C.cinza }} data-como-fez="">
                    {processo.map((p, k) => (
                      <span key={p}>
                        {k ? ' · ' : ''}
                        {k === 0 && (q.checkMethod || q.flagged) ? (
                          <b style={q.checkMethod ? LETRA_DO_PROCESSO : { color: '#7a4a00' }}>
                            {p}
                          </b>
                        ) : (
                          p
                        )}
                      </span>
                    ))}
                  </td>
                ) : null}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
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
  rodape,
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
  rodape?: ReactNode
}>) {
  const [ref, retrato] = useRetrato(900)
  const dono = modo === 'dono'
  const materia = materiaDoResumo(titulo)
  const computacao = materia === 'Computação'
  const [vista, setVista] = useState<VistaDoResumo>('tudo')
  const comProcesso = dono ? vista === 'tudo' : nivelDoLink === 'process'
  const corrigiveis = report.total - report.recorded
  const trechos = minutosDosTrechos(report)
  const plano = report.plan
  const base: [string, string, string][] = [
    [
      `${report.correct} de ${corrigiveis}`,
      report.blank ? `acertos · ${report.blank} em branco` : 'acertos',
      C.acao,
    ],
    ...(trechos
      ? ([
          [
            `${trechos.reduce((s, n) => s + n, 0)} min`,
            `trechos: ${trechos.join(', ')} min`,
            C.tinta,
          ],
        ] as [string, string, string][])
      : []),
    ...(plano
      ? ([
          [
            plano.strategy === 'two_passes' ? 'duas voltas' : 'na ordem',
            `o plano escolhido${
              computacao
                ? ''
                : plano.goalMinutes
                  ? `, meta de ${plano.goalMinutes} min`
                  : ', sem meta de tempo'
            }${
              plano.todaySections
                ? `, ${plano.todaySections === 1 ? '1 trecho' : `${plano.todaySections} trechos`} por dia`
                : ''
            }`,
            C.acaoEscura,
          ],
        ] as [string, string, string][])
      : []),
  ]
  const conferidas = (report.checkMethods ?? []).reduce(
    (s, m) => ({ q: s.q + m.questions, c: s.c + m.correct }),
    { q: 0, c: 0 },
  )
  const processo: [string, string, string][] = [
    ...(report.estimates?.questions
      ? ([
          [
            `${report.estimates.inBand} de ${report.estimates.questions}`,
            'estimativas na faixa certa, antes da conta',
            '#6d3bf5',
          ],
        ] as [string, string, string][])
      : []),
    ...(conferidas.q
      ? ([
          [
            `${conferidas.c} de ${conferidas.q}`,
            'certas entre as que disse ter conferido',
            C.verdeEscuro,
          ],
        ] as [string, string, string][])
      : []),
    ...(report.markedQuestions
      ? ([
          [
            `${report.markedCorrect ?? 0} de ${report.markedQuestions}`,
            'certas entre as que deixou para verificar',
            '#7a4a00',
          ],
        ] as [string, string, string][])
      : []),
  ]
  const jogos = jogosParaTreinar(report)
  const rever = questoesParaRever(report)
  const semCalculadora = (texto: string) =>
    computacao ? semEstimativaNemCalculadora(texto) : texto
  // As ideias do dia a dia ficam só com a pessoa: o link leva o que treinar.
  const comIdeias = dono && vista === 'tudo'
  const treinar = (
    <div style={{ ...cartao, gap: 8 }} data-treinar="">
      <h2 style={tituloDoCartao}>
        {rever.length && !jogos.length
          ? 'Para rever'
          : comIdeias
            ? 'Para treinar e usar no dia a dia'
            : 'Para treinar'}
      </h2>
      {jogos.length ? (
        jogos.slice(0, 3).map((j) => (
          <span key={ordemDoJogo(j)} style={{ fontSize: 13.5, lineHeight: 1.4 }}>
            {comIdeias ? (
              <>
                <b>{`${tituloDoJogo(j)}:`}</b> {j.ideia ?? 'repetir o jogo da aula.'}
              </>
            ) : (
              <b>{tituloDoJogo(j)}</b>
            )}
          </span>
        ))
      ) : (
        <span style={{ fontSize: 13.5, lineHeight: 1.4 }}>
          {rever.length
            ? `${rever.length === 1 ? 'A questão' : 'As questões'} ${emLista(rever)}. A correção mostra a resposta certa e como pensar.`
            : 'Nada. Acertou todas!'}
        </span>
      )}
      {jogos.length > 3 ? (
        <span style={{ fontSize: 13.5, color: C.cinza }}>
          {`E mais ${jogos.length - 3} jogos na correção de cada questão.`}
        </span>
      ) : null}
    </div>
  )
  const quemVe = dono ? (
    <div
      style={{
        ...cartao,
        gap: 4,
        background: '#eaf4ff',
        boxShadow: '0 0 0 2px #bfe3ff',
      }}
    >
      <h2 style={{ ...tituloDoCartao, fontSize: 18 }}>Quem vê este resumo</h2>
      <span style={{ fontSize: 13, lineHeight: 1.4 }}>
        {`Só você, até decidir compartilhar; dá para desfazer o link. ${
          vista === 'tudo'
            ? `Esta é a sua visão, completa. O link “com o processo” leva o mesmo${jogos.length ? ', menos as ideias do dia a dia' : ''}.`
            : semCalculadora(
                'O link leva os acertos, os trechos, o que os enganos indicam e o que treinar. Como você fez, a calculadora e a consulta ficam com você.',
              )
        }`}
      </span>
    </div>
  ) : null
  const lado = (
    <div
      className="flex flex-col"
      style={{ width: retrato ? '100%' : 340, flex: 'none', gap: 12, padding: 2 }}
    >
      {treinar}
      <div style={{ ...cartao, gap: 6 }}>
        <h2 style={tituloDoCartao}>Para ler o resultado</h2>
        <span data-ler-o-resultado="" style={{ fontSize: 13, lineHeight: 1.45, color: C.cinza }}>
          {leituraDoResultado(report, comProcesso, computacao)}
        </span>
      </div>
      {quemVe}
    </div>
  )
  const corpo =
    dono && vista === 'fora' ? (
      <div className="flex justify-center" style={{ paddingTop: retrato ? 12 : 40 }}>
        <div style={{ ...cartao, maxWidth: 760, borderRadius: 24, padding: '26px 30px', gap: 12 }}>
          <h2 style={{ ...tituloDoCartao, fontSize: 28, lineHeight: 1.1 }}>
            O que quem acompanha recebe no link
          </h2>
          <span style={{ fontSize: 16, lineHeight: 1.5 }}>
            {`${titulo}, entregue em ${dataCurta(completedAt)}. Os acertos, os trechos, o que os enganos indicam e o que treinar.`}
          </span>
          <span style={{ fontSize: 16, lineHeight: 1.5, color: C.cinza }}>
            {`Sem como você fez, sem ${computacao ? 'a consulta' : 'a calculadora e a consulta'}, sem as respostas escritas. O link expira em 30 dias, e você pode desfazer antes.`}
          </span>
        </div>
      </div>
    ) : (
      <div className="flex flex-col" style={{ gap: 14 }}>
        <Numeros lista={comProcesso ? [...base, ...processo] : base} />
        <div className={retrato ? 'flex flex-col' : 'flex'} style={{ gap: 16 }}>
          <Tabela report={report} comProcesso={comProcesso} computacao={computacao} />
          {lado}
        </div>
      </div>
    )
  return (
    <div
      ref={ref}
      data-resumo-do-realizador={dono ? vista : `link-${nivelDoLink ?? 'scores'}`}
      className="flex w-full flex-col"
      style={{
        minHeight: '100dvh',
        background: '#f6f8fc',
        color: C.tinta,
        fontFamily: FONTE_NUNITO,
        padding: retrato ? '14px 12px 20px' : '20px 30px 24px',
        boxSizing: 'border-box',
        gap: 14,
      }}
    >
      <header className="flex flex-wrap items-center" style={{ gap: 14 }}>
        {onSair ? (
          <button
            type="button"
            aria-label="Voltar"
            onClick={onSair}
            className="grid cursor-pointer place-items-center"
            style={{
              width: 44,
              height: 44,
              border: 0,
              borderRadius: 14,
              background: 'transparent',
              color: C.cinza,
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        ) : null}
        <div className="flex flex-col" style={{ gap: 2 }}>
          <span
            style={{
              fontWeight: 900,
              fontSize: 13,
              color: C.acaoEscura,
              textTransform: 'uppercase',
              letterSpacing: '.06em',
            }}
          >
            {dono
              ? `Sua área · ${materia} · Realizador`
              : `Resumo compartilhado${primeiroNome ? ` por ${primeiroNome}` : ''}`}
          </span>
          <h1
            style={{
              fontFamily: FONTE_BALOO,
              fontSize: retrato ? 24 : 30,
              lineHeight: 1,
              margin: 0,
            }}
          >
            {dono ? `Seu resumo · ${titulo}` : titulo}
          </h1>
          {dono ? null : (
            <span style={{ fontSize: 13, color: C.cinza, fontWeight: 700 }}>
              {`Entregue em ${dataCurta(completedAt)}${expiraEm ? ` · o link vale até ${dataCurta(expiraEm)}` : ''}`}
            </span>
          )}
        </div>
        <div className="flex-1" />
        <span
          style={{
            fontSize: 13,
            color: C.cinza,
            maxWidth: 300,
            textAlign: retrato ? 'left' : 'right',
          }}
        >
          {NAO_E_PROVA_OFICIAL}
        </span>
      </header>
      {dono ? (
        <div
          role="group"
          aria-label="Ver como"
          className="flex flex-wrap items-center"
          style={{ gap: 8, background: '#eef2f8', borderRadius: 16, padding: '8px 12px' }}
        >
          <b style={{ fontSize: 14, marginRight: 4 }}>Ver como</b>
          {VISTAS_DO_RESUMO.map(([id, nome]) => (
            <Escolha
              key={id}
              rotulo={nome}
              ligado={vista === id}
              onClick={() => setVista(id)}
              fonte={14}
              altura={44}
            />
          ))}
          <span style={{ fontSize: 13, color: C.cinza }}>
            Ninguém recebe nada sem você gerar o link.
          </span>
        </div>
      ) : null}
      {dono && api !== undefined ? (
        <QuemVeOSeuResumo
          retrato={retrato}
          api={api}
          origem={origemDoLink}
          computacao={computacao}
        />
      ) : null}
      {corpo}
      {rodape}
    </div>
  )
}
