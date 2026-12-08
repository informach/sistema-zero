import { shortestActivityGridPath, traceActivityGridPath } from './grid'
import { activityPatternTerm } from './pattern'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
  type ActivityInteractionEvaluation,
  ActivityInteractionEvaluationSchema,
  parseActivityInteractionState,
} from './schemas'

/**
 * O chamador fornece a definição da revisão FIXADA no servidor, nunca a recebida da criança.
 * Conferir uma tarefa não diagnostica domínio geral. Texto de reflexão é tratado fora deste motor.
 */
export function evaluateActivityInteraction(
  input: ActivityInteractionDefinition,
  rawState: unknown,
): ActivityInteractionEvaluation {
  const definition = ActivityInteractionDefinitionSchema.parse(input)
  const state = parseActivityInteractionState(definition, rawState)
  const result = (
    passed: boolean,
    feedback: string,
    summary: string,
  ): ActivityInteractionEvaluation =>
    ActivityInteractionEvaluationSchema.parse({
      result: passed ? 'passed' : 'not_yet',
      feedback,
      summary: summary.slice(0, 1_200),
    })

  if (definition.kind === 'ordering' && state.kind === 'ordering') {
    const label = (id: string) =>
      definition.config.steps.find((step) => step.id === id)?.label ?? id
    const summary = state.order.length
      ? state.order.map(label).join(' → ')
      : 'Ainda sem passos organizados.'
    if (state.order.length !== definition.config.steps.length)
      return result(false, 'Organize todos os passos. Cada um precisa aparecer uma vez.', summary)
    const positions = new Map(state.order.map((id, index) => [id, index]))
    const solution = definition.solution
    const passed =
      solution.mode === 'exact'
        ? solution.order.every((id, index) => state.order[index] === id)
        : solution.constraints.every(
            ([before, after]) =>
              (positions.get(before) ?? Infinity) < (positions.get(after) ?? -Infinity),
          )
    if (passed) return result(true, solution.explanation, summary)

    // Reuso de orderingConflict do Missão Saber: aponta uma dependência, sem mandar recomeçar tudo.
    if (solution.mode === 'precedence') {
      const conflict = solution.constraints.find(
        ([before, after]) =>
          (positions.get(before) ?? Infinity) >= (positions.get(after) ?? -Infinity),
      )
      if (conflict)
        return result(
          false,
          `“${label(conflict[0])}” precisa vir antes de “${label(conflict[1])}”. Tente mudar essa parte.`,
          summary,
        )
    } else {
      const expected = new Map(solution.order.map((id, index) => [id, index]))
      for (let first = 0; first < state.order.length; first++)
        for (let second = first + 1; second < state.order.length; second++) {
          const left = state.order[first]
          const right = state.order[second]
          if (left && right && (expected.get(left) ?? 0) > (expected.get(right) ?? 0))
            return result(
              false,
              `“${label(right)}” precisa vir antes de “${label(left)}”. Confira o que cada passo precisa para começar.`,
              summary,
            )
        }
    }
    return result(false, 'Confira quais passos precisam acontecer antes dos outros.', summary)
  }

  if (definition.kind === 'grid_path' && state.kind === 'grid_path') {
    const trace = traceActivityGridPath(definition.config, state.commands)
    const summary = `${state.commands.length} comandos; ${trace.steps} movimentos válidos; posição final (${trace.point.x}, ${trace.point.y}).`
    if (!trace.valid)
      return result(
        false,
        `O comando ${(trace.blockedAt ?? 0) + 1} ${trace.blockedReason === 'obstacle' ? 'encontra um bloqueio' : 'sai do mapa'}. Desfaça essa parte e experimente outra direção.`,
        summary,
      )
    if (!trace.reached)
      return result(
        false,
        'Sua sequência ainda não chegou ao destino. Você pode acrescentar ou desfazer comandos.',
        summary,
      )
    if (
      definition.solution.goal === 'shortest' &&
      trace.steps !== shortestActivityGridPath(definition.config)
    )
      return result(
        false,
        'Você chegou! Agora procure uma rota com menos passos. Compare onde foi preciso desviar.',
        summary,
      )
    return result(true, definition.solution.explanation, summary)
  }

  if (definition.kind === 'pattern' && state.kind === 'pattern') {
    const answer = state.answer.trim()
    const summary = answer
      ? `Resposta registrada: ${answer}. Caso investigado: ${definition.config.targetInput}.`
      : 'Ainda sem resposta para o novo caso.'
    if (!answer)
      return result(false, 'Faça uma previsão para o novo caso antes de conferir.', summary)
    const expected = activityPatternTerm(definition.solution, definition.config.targetInput)
    if (definition.config.answerKind === 'integer' && !/^-?\d{1,7}$/.test(answer))
      return result(false, 'Escreva um número inteiro no campo da resposta.', summary)
    const passed = typeof expected === 'number' ? Number(answer) === expected : answer === expected
    return result(
      passed,
      passed
        ? definition.solution.explanation
        : 'Ainda não corresponde à regra mostrada. Confira cada etapa e tente de novo.',
      summary,
    )
  }
  throw new Error('A resposta não corresponde à atividade fixada.')
}

export { activityPatternTerm } from './pattern'
export type { ActivityInteractionDefinition, ActivityInteractionEvaluation } from './schemas'
export { ActivityInteractionDefinitionSchema } from './schemas'
