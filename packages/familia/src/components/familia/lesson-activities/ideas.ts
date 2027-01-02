import type { ActivityIdeas, Takeaway } from '@sistemazero/core/course-tools'
import { fill, uses } from '@sistemazero/core/course-tools/plan'

export function ideaList(
  topics: number[],
  start: number,
  workshop: boolean,
  lessonId: string,
  partner: number,
) {
  const ids = topics.length ? topics : [null]
  const order = workshop ? [4] : [start, ...uses.map((_, i) => i).filter((i) => i !== start)]
  return ids.flatMap((topic) =>
    order.flatMap((use) =>
      (topic === null && workshop ? [0, 1] : [0]).map((variant) => ({
        topic,
        variant,
        workshop,
        lessonId,
        partner,
        use,
      })),
    ),
  )
}
export function describe(data: ActivityIdeas, idea: Takeaway, girl: boolean, age: number) {
  const use = uses[idea.use] ?? 'Assistir'
  const subject = idea.topic == null ? undefined : data.topics[idea.topic]
  const kind = idea.workshop ? 'corrido' : 'tempo'
  const entry =
    subject?.ideas[use][kind] ?? data.alternatives[use][kind][idea.variant] ?? data.ready[use]
  const ability = entry.habilidade ?? data.ready[use].habilidade ?? ''
  const friend = girl ? 'uma amiga' : 'um amigo'
  const after = [
    'Mostra pra sua avó e pergunta o que ela entendeu.',
    'Mostra pra alguém aqui de casa e pergunta o que a pessoa entendeu.',
    (age >= 12 ? 'Manda' : 'Mostra') +
      ' pra ' +
      friend +
      ' e pergunta o que ' +
      (girl ? 'ela' : 'ele') +
      ' entendeu.',
    'Deixa eu olhar sem você contar nada, e depois você vê se eu entendi.',
  ]
  const who = girl ? 'ela' : 'ele'
  return {
    subject: subject?.name,
    ability,
    help: data.help[ability] ?? '',
    allows: entry.permite ?? data.ready[use].permite ?? '',
    phrase: fill(entry.frase, subject?.name ?? ''),
    after: idea.workshop
      ? 'Quando ' + who + ' te mostrar: “Ficou lindo! ' + after[idea.partner] + '”'
      : (entry.fazer ?? data.ready[use].pergunta ?? ''),
    notice: entry.sinal,
  }
}
