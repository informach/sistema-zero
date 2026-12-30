'use client'

import {
  ACTIVITY_JUSTIFICATION_ANSWER_MAX,
  ACTIVITY_NUMERIC_ANSWER_MAX,
  type ActivityInteractionState,
  type LearnerActivityInteraction,
} from '@sistemazero/core/activity-interactions'
import { Alternativas, Folhas } from '@sistemazero/ui/kids/jogo'
import { Campo } from '../../kids'
import { ActivityInteractionFields } from '../activity-interaction-fields'
import { ActivityInteractionFigureView } from '../activity-interaction-figure'
import { CartasDaHistoria } from './cartas-da-historia'
import { cartoesDaSituacao, desenhoDaCarta, SequenciaIlustrada } from './cartoes-da-situacao'

const FORMAS = [
  ['integer', 'número inteiro, como 12'],
  ['decimal', 'decimal, como 1,5'],
  ['fraction', 'fração, como 3/2'],
] as const

/**
 * Onde a pessoa responde. Escolher, escrever um número e explicar usam as peças do design system; os
 * laboratórios, as peças e os caminhos são o próprio jogo e ficam como são. Não recebe a solução.
 */
export function RespostaDaAtividade({
  id,
  interaction,
  state,
  disabled,
  hideResults,
  onChange,
}: Readonly<{
  id: string
  interaction: LearnerActivityInteraction
  state: ActivityInteractionState
  disabled: boolean
  hideResults: boolean
  onChange: (state: ActivityInteractionState) => void
}>) {
  const figura = interaction.figure ? (
    <ActivityInteractionFigureView figure={interaction.figure} />
  ) : null
  if (interaction.kind === 'choice' && state.kind === 'choice') {
    const itens = cartoesDaSituacao(interaction.figure)
    const { choices } = interaction.config
    if (
      itens &&
      interaction.figure &&
      choices.length === 3 &&
      choices.every(({ label }) => desenhoDaCarta(label))
    ) {
      return (
        <div className="kz-historia">
          <SequenciaIlustrada itens={itens} descricao={interaction.figure.description} />
          <CartasDaHistoria
            cartas={choices.map(({ id, label }) => ({
              id,
              fala: label,
              desenho: desenhoDaCarta(label),
              escolhida: state.choiceId === id,
            }))}
            disabled={disabled}
            onEscolher={(i) => {
              const escolha = choices[i]
              if (escolha) onChange({ kind: 'choice', choiceId: escolha.id })
            }}
          />
        </div>
      )
    }
    const alternativas = (
      <Alternativas
        rotulo="Escolha uma resposta"
        desligada={disabled}
        itens={interaction.config.choices.map(({ id: choiceId, label }, i) => {
          const letra = String.fromCharCode(65 + i)
          return {
            id: choiceId,
            letra,
            rotulo: `${letra}: ${label}`,
            conteudo: <span className="whitespace-pre-line">{label}</span>,
            escolhida: state.choiceId === choiceId,
          }
        })}
        onEscolher={(choiceId) => onChange({ kind: 'choice', choiceId })}
      />
    )
    return figura ? (
      <Folhas divisao="abertura">
        {figura}
        {alternativas}
      </Folhas>
    ) : (
      alternativas
    )
  }
  if (interaction.kind === 'numeric' && state.kind === 'numeric') {
    const { acceptedForms, answerLabel, unit } = interaction.config
    const formas = FORMAS.filter(([forma]) => acceptedForms.includes(forma)).map(([, nome]) => nome)
    return (
      <>
        {figura}
        <Campo
          className="mx-auto w-full max-w-lg"
          rotulo={answerLabel}
          ajuda={`Você pode escrever ${formas.join('; ')}.`}
          autoComplete="off"
          spellCheck={false}
          maxLength={ACTIVITY_NUMERIC_ANSWER_MAX}
          value={state.answer}
          disabled={disabled}
          onChange={(evento) => onChange({ kind: 'numeric', answer: evento.target.value })}
          lado={unit ? <b>{unit.symbol}</b> : null}
        />
      </>
    )
  }
  if (interaction.kind === 'justification' && state.kind === 'justification') {
    const teto = Math.min(interaction.config.maxLength, ACTIVITY_JUSTIFICATION_ANSWER_MAX)
    return (
      <>
        {figura}
        <Campo
          rotulo={interaction.config.answerLabel}
          ajuda={`Conte como você pensou. A sua explicação fica guardada para você rever. ${state.answer.length} de ${teto} letras.`}
          linhas={6}
          maxLength={teto}
          value={state.answer}
          disabled={disabled}
          onChange={(evento) => onChange({ kind: 'justification', answer: evento.target.value })}
        />
      </>
    )
  }
  return (
    <ActivityInteractionFields
      id={id}
      interaction={interaction}
      state={state}
      disabled={disabled}
      hideResults={hideResults}
      onChange={onChange}
    />
  )
}
