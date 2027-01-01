import type { Survey } from '@sistemazero/core/course-tools'
export const beliefs = [
  'Atrapalham mais do que ajudam.',
  'São diversão. Não mudam muita coisa.',
  'Devem servir pra alguma coisa, mas não sei como usar.',
  'Podem ajudar, e eu sei como usar.',
]
export const recognition = [
  'Ainda não sei dizer',
  'Desconfio de uma coisa ou outra',
  'Consigo dar um exemplo',
]
export const frequency = ['Nenhuma vez', 'Uma vez', 'Duas ou três', 'Quase todo dia']
export function advice(data: Survey, who: string, girl: boolean) {
  const p = girl ? 'ela' : 'ele'
  if (data.belief === 0)
    return {
      lesson: 1,
      text: 'Sua preocupação faz sentido. A aula 1 mostra o que muda quando a gente olha pro uso.',
    }
  if (data.belief === 1)
    return {
      lesson: 5,
      text:
        'Diversão também conta. Na aula 5, dá pra ver quanta coisa ' +
        p +
        ' pensa enquanto se diverte.',
    }
  if (data.belief === 2)
    return {
      lesson: 4,
      text:
        'Você já vê que ela serve pra alguma coisa. A aula 4 mostra um jeito de começar, com um vídeo que ' +
        p +
        ' já gosta.',
    }
  if (data.recognize === 0)
    return {
      lesson: 2,
      text:
        'Você já sabe usar a tela. Pra reconhecer o que ' +
        p +
        ' exercita, a aula 2 tem seis cenas curtas.',
    }
  return { lesson: 0, text: 'A tela é a mesma. Agora você sabe usar ela pra ajudar ' + who + '.' }
}
export function rows(data: Survey = {}) {
  return [
    beliefs[data.belief ?? -1],
    data.idea?.trim(),
    data.recognize === 2 && data.example?.trim() ? data.example : recognition[data.recognize ?? -1],
    frequency[data.times ?? -1],
  ].map((x) => x || 'Você deixou em branco.')
}
