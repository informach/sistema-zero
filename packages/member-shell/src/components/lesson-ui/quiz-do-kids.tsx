'use client'

import { falaDaExplicacaoDoQuiz } from '@sistemazero/core/learning/scene'
import {
  Botao,
  Cartao,
  Desenho,
  Figura,
  Foto,
  Ladrilho,
  Recado,
  Selo,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Check, Clock, List, Play, RotateCcw, Target, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import { badgeInfo, isStreakBadge } from '../../lib/badge-info'
import { renderInline, renderMarkdown } from '../../lib/markdown'
import { acertosDaMeta, acertosDaNota, contaPorAcertos } from '../../lib/meta-do-quiz'
import type { QuizAttemptResultView, QuizQuestion } from '../../lib/types'
import { useLessonPlayer } from '../lesson-player-context'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ZappyStill } from './mascot'

/**
 * As telas do quiz da aula no Kids, com as peças do design system: a abertura, a contagem, o
 * resultado com a revisão e a pausa. Quem guarda as respostas e fala com o servidor é o `quiz.tsx`.
 */

const daFaixa = (player: ReturnType<typeof useLessonPlayer>) => player?.creatorBand ?? 'construtor'
const Ouvir = ({ textos }: { textos: readonly string[] }) => (
  <ZappyOuvirButton compacto textos={textos} />
)

/** "Você acertou 1 de 3. A meta é acertar 2." ou, do Inventor em diante, em porcentagem. */
export function fraseDaNotaDoQuiz(
  porAcertos: boolean,
  total: number,
  nota: number,
  meta: number | null,
): string {
  if (porAcertos) {
    const acertou = `Você acertou ${acertosDaNota(total, nota)} de ${total}.`
    return meta === null ? acertou : `${acertou} A meta é acertar ${acertosDaMeta(total, meta)}.`
  }
  return meta === null
    ? `Você acertou ${nota}%.`
    : `Você acertou ${nota}%, e a meta é ${meta}% de acertos.`
}

/** Com a capa do curso ao lado, quando há uma. */
function ComCapa({ children }: { children: ReactNode }) {
  const capa = useLessonPlayer()?.doCurso?.capa
  if (!capa) return children
  return (
    <Cartao className="kz-quiz-com-capa">
      <Foto src={capa} className="aspect-video" />
      {children}
    </Cartao>
  )
}

export function AberturaDoQuiz({
  total,
  meta,
  ultima,
  onComecar,
}: {
  total: number
  /** `null`: só para treinar. */
  meta: number | null
  /** A nota da última vez. */
  ultima: number | null
  onComecar: () => void
}) {
  const porAcertos = contaPorAcertos(daFaixa(useLessonPlayer()))
  const perguntas = `${total} ${total === 1 ? 'pergunta' : 'perguntas'}`
  const alvo =
    meta === null
      ? 'Só para treinar'
      : porAcertos
        ? `Meta: acertar ${acertosDaMeta(total, meta)}`
        : `Meta: ${meta}% de acertos`
  return (
    <ComCapa>
      <Recado
        titulo="Hora do desafio!"
        figura={<ZappyDaCasa jeito="happy" />}
        ouvir={
          <Ouvir
            textos={[
              'Hora do desafio!',
              'Mostre o que você aprendeu nesta aula.',
              `${perguntas}. ${alvo}.`,
            ]}
          />
        }
        acoes={
          <Botao papel="seguir" icone={Play} grande onClick={onComecar}>
            Começar
          </Botao>
        }
      >
        Mostre o que você aprendeu nesta aula.
        <span className="kz-linha mt-[0.6em] flex-wrap">
          <Selo icone={List}>{perguntas}</Selo>
          <Selo icone={Target}>{alvo}</Selo>
        </span>
        {ultima === null ? null : (
          <span className="kz-apoio mt-[0.6em] block">
            Na última vez:{' '}
            {porAcertos ? `${acertosDaNota(total, ultima)} de ${total}` : `${ultima}%`}
          </span>
        )}
      </Recado>
    </ComCapa>
  )
}

/** Um pedaço por pergunta, com a de agora em azul. */
export function ContagemDoQuiz({ passo, total }: { passo: number; total: number }) {
  return (
    <div className="kz-quiz-contagem">
      <ol aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das perguntas é fixa
            key={i}
            data-estado={i < passo ? 'feito' : i === passo ? 'agora' : undefined}
          />
        ))}
      </ol>
      <span className="kz-apoio">
        Pergunta {passo + 1} de {total}
      </span>
    </div>
  )
}

/** O fim: o resultado em cima e, embaixo, cada pergunta com a resposta certa e o porquê. */
export function ResultadoDoQuiz({
  perguntas,
  respostas,
  resultado,
  nota,
  passou,
  meta,
  espera,
  linkDaAjuda,
  onDeNovo,
}: {
  perguntas: QuizQuestion[]
  respostas: Record<string, string>
  /** `null`: passou em outro dia, e a revisão não aparece de novo. */
  resultado: QuizAttemptResultView | null
  nota: number | null
  passou: boolean
  meta: number | null
  /** Quanto falta para poder tentar de novo: "01:12". */
  espera: string | null
  linkDaAjuda: { helpReturnPath?: string; helpLinks: boolean }
  onDeNovo: () => void
}) {
  const player = useLessonPlayer()
  const porAcertos = contaPorAcertos(daFaixa(player))
  const conta =
    nota === null
      ? null
      : porAcertos || !passou
        ? fraseDaNotaDoQuiz(porAcertos, perguntas.length, nota, meta)
        : null
  const titulo = !passou
    ? 'Quase lá!'
    : porAcertos || nota === null
      ? 'Quiz concluído!'
      : `Quiz concluído com ${nota}%!`
  const frase = conta ?? (resultado ? 'Mandou bem demais!' : null)
  const ganhos = resultado?.gamification
  return (
    <div className="grid gap-[calc(var(--fx-vao)*0.6)]" role="status" aria-live="polite">
      <Cartao className={passou ? 'kz-quiz-alto' : 'kz-quiz-alto bg-(--kz-quase-suave)'}>
        <Figura vezes={1.25}>
          {/* O Zappy só festeja quem acabou de passar. Reabrindo a aula, ele fica parado. */}
          {passou && !resultado ? (
            <ZappyStill expression="celebrating" className="size-full" />
          ) : (
            <ZappyDaCasa jeito={passou ? 'celebrating' : 'thinking'} />
          )}
        </Figura>
        <div className="min-w-0">
          <h3 className="kz-secao m-0">{titulo}</h3>
          {frase ? <p className="m-0">{frase}</p> : null}
        </div>
        <Ouvir textos={[titulo, frase ?? '']} />
        <span className="kz-quiz-alto__fim">
          {passou ? (
            <>
              {ganhos && ganhos.xpAwarded > 0 ? (
                <Selo tipo="feito" icone={Zap}>
                  +{ganhos.xpAwarded} XP
                </Selo>
              ) : null}
              {ganhos?.badgesUnlocked.map(({ slug }) => {
                const info = badgeInfo(slug)
                if (!info || (player?.streakHidden && isStreakBadge(slug))) return null
                return (
                  <Selo key={slug} tipo="premio" icone={info.icon}>
                    {info.title}
                  </Selo>
                )
              })}
            </>
          ) : espera ? (
            <Relogio espera={espera} />
          ) : (
            <Botao papel="denovo" icone={RotateCcw} grande onClick={onDeNovo}>
              Tentar de novo
            </Botao>
          )}
        </span>
      </Cartao>
      {espera && !passou ? (
        <p className="m-0">
          Enquanto o relógio corre, leia as respostas aqui embaixo. Assim fica mais fácil na próxima
          vez.
        </p>
      ) : null}
      {resultado ? (
        <Revisao
          perguntas={perguntas}
          respostas={respostas}
          resultado={resultado}
          linkDaAjuda={linkDaAjuda}
        />
      ) : null}
    </div>
  )
}

function Revisao({
  perguntas,
  respostas,
  resultado,
  linkDaAjuda,
}: Pick<Parameters<typeof ResultadoDoQuiz>[0], 'perguntas' | 'respostas' | 'linkDaAjuda'> & {
  resultado: QuizAttemptResultView
}) {
  const correcoes = new Map(resultado.questions.map((uma) => [uma.questionId, uma]))
  return (
    <ul className="kz-quiz-revisao">
      {perguntas.map((pergunta, i) => {
        const correcao = correcoes.get(pergunta.id)
        if (!correcao) return null
        const { correct: certa, explanation: porque } = correcao
        const nomes = (escolhas: readonly string[]) =>
          pergunta.choices
            .filter((escolha) => escolhas.includes(escolha.id))
            .map((escolha) => (
              <span key={escolha.id}>{renderInline(escolha.label, linkDaAjuda)} </span>
            ))
        const marcada = respostas[pergunta.id]
        return (
          <Cartao key={pergunta.id} como="li">
            <Ladrilho icone={certa ? Check : RotateCcw} cor={certa ? 'verde' : 'laranja'} />
            <div className="grid min-w-0 flex-1 gap-[0.35em]">
              <h4 className="kz-nome m-0">{renderInline(pergunta.prompt, linkDaAjuda)}</h4>
              {certa || !marcada ? null : (
                <p className="kz-apoio m-0">Você respondeu: {nomes([marcada])}</p>
              )}
              <p className="m-0">
                <b>Resposta certa:</b> {nomes(correcao.correctChoiceIds)}
              </p>
              {porque ? (
                <div className="kz-quiz-porque" data-certa={certa || undefined}>
                  <b>{certa ? 'Isso! Por quê:' : 'Por quê:'}</b>
                  <div className="lesson-prose">{renderMarkdown(porque, linkDaAjuda)}</div>
                </div>
              ) : null}
            </div>
            {/* A explicação na voz do Zappy: o MP3 chega só aqui, porque ele conta a resposta. */}
            {porque ? (
              <ZappyOuvirButton
                compacto
                textos={[falaDaExplicacaoDoQuiz(porque)]}
                audioUrl={correcao.explanationAudioUrl}
                rotulo={`Ouvir a explicação da pergunta ${i + 1}`}
              />
            ) : null}
          </Cartao>
        )
      })}
    </ul>
  )
}

function Relogio({ espera }: { espera: string }) {
  return (
    <span className="kz-linha kz-nome" role="timer">
      <Desenho icone={Clock} />
      Você pode tentar de novo em {espera}.
    </span>
  )
}

/** A pausa de quem voltou à aula antes de poder tentar de novo. */
export function PausaDoQuiz({
  total,
  nota,
  meta,
  espera,
}: {
  total: number
  nota: number | null
  meta: number | null
  espera: string
}) {
  const porAcertos = contaPorAcertos(daFaixa(useLessonPlayer()))
  const frase = [
    nota === null ? '' : fraseDaNotaDoQuiz(porAcertos, total, nota, meta),
    'Respire fundo e pense nas perguntas. Já já dá para tentar!',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <ComCapa>
      <Recado
        titulo="Pausa rápida!"
        figura={<ZappyDaCasa jeito="sleeping" />}
        ouvir={<Ouvir textos={['Pausa rápida!', frase]} />}
        acoes={<Relogio espera={espera} />}
      >
        {frase}
      </Recado>
    </ComCapa>
  )
}
