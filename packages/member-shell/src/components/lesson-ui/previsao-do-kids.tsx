'use client'

import {
  falaDaExplicacaoDoQuiz,
  falaDaQuestaoDoQuiz,
  letraDaAlternativa,
  type SceneVozes,
} from '@sistemazero/core/learning/scene'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  desde,
  FaixaDeResposta,
  Linha,
  Lista,
  Numero,
  Recado,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { ArrowRight, Check, Play, RotateCcw } from 'lucide-react'
import { type ReactNode, type RefCallback, useId } from 'react'
import { figuraDaAlternativa } from '../../lib/figura-da-alternativa'
import { renderInline, renderMarkdown } from '../../lib/markdown'
import type { QuizQuestion, QuizQuestionResultView } from '../../lib/types'
import { RespostaNoPe } from '../atividade/resposta-no-pe'
import { DialogueBlockView } from '../dialogue-block'
import { useLessonPlayer } from '../lesson-player-context'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ZappyStill } from './mascot'
import { ZappyAnimated } from './mascot-animated'
import { AlternativasDoQuiz, ContagemDoQuiz } from './quiz-do-kids'

/**
 * A previsão no Kids, com as peças do design system: a cena parada ao lado da pergunta, as
 * alternativas e, depois de conferir, "Você achou / Aconteceu" com a resposta no pé da aula. Quem
 * guarda as respostas e fala com o servidor é o `prediction-quiz.tsx`.
 */
export function PrevisaoDoKids({
  pergunta,
  passo,
  total,
  vozes,
  cena,
  textos,
  escolhida,
  correcao,
  ocupada,
  animando,
  erro,
  lugarDaPergunta,
  lugarDaCena,
  onEscolher,
  onVer,
  onSeguir,
  onTestarDeNovo,
}: {
  pergunta: QuizQuestion
  passo: number
  total: number
  vozes?: SceneVozes
  cena: ReactNode
  textos: { titulo: string; legenda: string }
  escolhida: string | null
  /** `null`: ainda não conferiu. */
  correcao: QuizQuestionResultView | null
  ocupada: boolean
  /** A cena está mostrando o resultado: espera ela acabar para seguir. */
  animando: boolean
  erro: string
  /** Para onde o foco vai: a pergunta nova e, na tela estreita, a cena com o resultado. */
  lugarDaPergunta: RefCallback<HTMLElement>
  lugarDaCena: RefCallback<HTMLElement>
  onEscolher: (alternativa: string) => void
  onVer: () => void
  /** A próxima pergunta, o fim da revisão ou, quando aconteceu outra coisa, tentar de novo. */
  onSeguir: () => void
  onTestarDeNovo: () => void
}) {
  const idDaPergunta = useId()
  const fala = falaDaQuestaoDoQuiz(pergunta)
  const certas = correcao?.correctChoiceIds ?? []
  const acertou = correcao?.correct === true
  const alternativas = pergunta.choices.map(({ id, label }) => {
    const { figura, texto } = figuraDaAlternativa(label)
    return {
      id,
      figura,
      texto: renderInline(texto || figura?.alt || '', { plainLinks: true }),
      resposta: !correcao
        ? undefined
        : certas.includes(id)
          ? ('certa' as const)
          : id === escolhida
            ? ('quase' as const)
            : undefined,
    }
  })
  const comLetra = (ids: readonly string[]) =>
    alternativas.flatMap(({ id, texto }, i) =>
      ids.includes(id) ? (
        <b key={id} className="kz-nome">
          {letraDaAlternativa(i)} · {texto}
        </b>
      ) : (
        []
      ),
    )
  return (
    <div
      className="kz-quiz-previsao"
      data-sz-previsao
      data-sz-previsao-retorno={correcao ? (acertou ? 'certo' : 'outro') : undefined}
    >
      <ContagemDoQuiz passo={passo} total={total} jeito="Escolha, teste e compare" />
      <div className="kz-quiz-previsao__lados">
        <Cartao className="kz-quiz-previsao__cena">
          <span ref={lugarDaCena} tabIndex={-1} className="kz-nome outline-none">
            {textos.titulo}
          </span>
          {cena}
          <p className="kz-apoio m-0">{textos.legenda}</p>
        </Cartao>
        <div className="kz-quiz-previsao__pergunta">
          <DialogueBlockView
            key={pergunta.id}
            content={{ kind: 'dialogue', text: pergunta.prompt }}
            speech={{
              texts: [fala?.visibleText ?? pergunta.prompt],
              roteiros: fala ? [fala.speechText] : undefined,
              vozes,
              fallbackToBrowser: true,
            }}
            mascot={
              <ZappyAnimated
                expression={!correcao ? 'speaking' : acertou ? 'celebrating' : 'thinking'}
              />
            }
          >
            <h3
              ref={lugarDaPergunta}
              tabIndex={-1}
              id={idDaPergunta}
              className="lesson-prose m-0 outline-none"
            >
              {renderMarkdown(pergunta.prompt)}
            </h3>
          </DialogueBlockView>
          {correcao ? (
            <>
              <dl className="kz-quiz-par">
                <div data-certa={acertou || undefined}>
                  <dt className="kz-apoio">Você achou</dt>
                  <dd>{comLetra(escolhida ? [escolhida] : [])}</dd>
                </div>
                <div data-certa>
                  <dt className="kz-apoio">Aconteceu</dt>
                  <dd>{comLetra(certas)}</dd>
                </div>
              </dl>
              {acertou ? null : (
                <p className="m-0">
                  Errar a previsão também ensina: você descobre o que o bloco faz.
                </p>
              )}
            </>
          ) : (
            <div>
              <h4 className="kz-nome m-0">Sua previsão</h4>
              <p className="m-0">
                Toque no que você acha que vai acontecer. Errar a previsão também ensina.
              </p>
            </div>
          )}
        </div>
      </div>
      <AlternativasDoQuiz
        rotuloEm={idDaPergunta}
        opcoes={alternativas}
        escolhida={escolhida}
        desligadas={correcao !== null || ocupada}
        onEscolher={onEscolher}
      />
      {erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null}
      {correcao ? (
        <Resposta
          correcao={correcao}
          acertou={acertou}
          rotuloDoOuvir={`Ouvir a explicação da pergunta ${passo + 1}`}
          ultima={passo === total - 1}
          parada={ocupada || animando}
          onSeguir={onSeguir}
          onTestarDeNovo={onTestarDeNovo}
        />
      ) : (
        <div className="kz-acoes justify-center">
          <Botao
            papel="terminar"
            grande
            icone={Play}
            ocupado={ocupada && 'Conferindo'}
            disabled={escolhida === null || animando}
            onClick={onVer}
          >
            Ver o que acontece
          </Botao>
        </div>
      )}
    </div>
  )
}

function Resposta({
  correcao,
  acertou,
  rotuloDoOuvir,
  ultima,
  parada,
  onSeguir,
  onTestarDeNovo,
}: {
  correcao: QuizQuestionResultView
  acertou: boolean
  rotuloDoOuvir: string
  ultima: boolean
  parada: boolean
  onSeguir: () => void
  onTestarDeNovo: () => void
}) {
  const player = useLessonPlayer()
  const porque = correcao.explanation
  // Até o Explorador a faixa é uma frase só. Do Construtor em diante o porquê ganha a linha dele.
  const numaFraseSo = !desde(player?.creatorBand ?? 'construtor', 'construtor')
  const frase = acertou ? 'Isso! Você previu certo.' : 'Aconteceu outra coisa. Compare.'
  return (
    <RespostaNoPe dentroDoBloco>
      <FaixaDeResposta
        certa={acertou}
        titulo={
          numaFraseSo && porque ? (
            <>
              {frase} {renderInline(porque, { plainLinks: true })}
            </>
          ) : (
            frase
          )
        }
        ouvir={
          porque ? (
            <ZappyOuvirButton
              compacto
              textos={[falaDaExplicacaoDoQuiz(porque)]}
              audioUrl={correcao.explanationAudioUrl}
              rotulo={rotuloDoOuvir}
            />
          ) : null
        }
        acao={
          acertou ? (
            <span className="kz-acoes">
              <Botao papel="outro" icone={RotateCcw} disabled={parada} onClick={onTestarDeNovo}>
                Testar de novo
              </Botao>
              <Botao
                papel={ultima || player?.creatorBand === 'explorador' ? 'terminar' : 'seguir'}
                icone={ultima ? Check : ArrowRight}
                iconeNoFim={!ultima}
                disabled={parada}
                onClick={onSeguir}
              >
                {ultima ? 'Concluir revisão' : 'Próxima pergunta'}
              </Botao>
            </span>
          ) : (
            <Botao papel="denovo" disabled={parada} onClick={onSeguir}>
              Tentar de novo
            </Botao>
          )
        }
      >
        {porque && !numaFraseSo ? (
          <div className="lesson-prose">{renderMarkdown(porque)}</div>
        ) : null}
      </FaixaDeResposta>
    </RespostaNoPe>
  )
}

/** O fim da revisão: o que a pessoa relembrou e o caminho de volta para a aula. */
export function FimDaPrevisao({
  doJardim,
  acabouDePassar,
  titulo,
  onRefazer,
}: {
  /** A revisão do Cadê: as duas regras do jogo aparecem escritas. */
  doJardim: boolean
  acabouDePassar: boolean
  titulo: RefCallback<HTMLElement>
  onRefazer: () => void
}) {
  const frase = 'Revisão concluída. Use o botão da aula para continuar.'
  return (
    <div className="kz-quiz-previsao">
      <Recado
        titulo={
          <span ref={titulo} tabIndex={-1} className="outline-none">
            Você relembrou as regras.
          </span>
        }
        nivel="h3"
        figura={
          acabouDePassar ? (
            <ZappyDaCasa jeito="celebrating" />
          ) : (
            <ZappyStill expression="celebrating" className="size-full" />
          )
        }
        ouvir={<ZappyOuvirButton compacto textos={['Você relembrou as regras.', frase]} />}
        acoes={
          <Botao papel="outro" icone={RotateCcw} onClick={onRefazer}>
            Refazer revisão
          </Botao>
        }
      >
        {frase}
      </Recado>
      {doJardim ? (
        <Lista>
          <Linha
            figura={<Numero numero={1} suave />}
            nome="O toque executa a reação no esconderijo escolhido."
          />
          <Linha
            figura={<Numero numero={2} suave />}
            nome="Achados guarda um valor. Cada novo personagem soma 1."
            frase="O toque vazio e o repetido não somam. Uma nova busca começa em 0."
          />
        </Lista>
      ) : null}
    </div>
  )
}
