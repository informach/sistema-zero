const activities: Record<string, string> = {
  Assistir: 'assiste-comigo',
  Jogar: 'uma-rodada-do-seu-lado',
  Comunicar: 'quem-ta-do-outro-lado',
  Pesquisar: 'da-pra-concluir-isso',
  Criar: 'atelie-de-ideias',
}
export function linkedLesson(
  use: string,
  outline: readonly { id: string; completed: boolean }[],
  links: readonly { id: string; readyId: string }[] = [],
) {
  const index = outline.findIndex((l) =>
    links.some((a) => a.id === l.id && a.readyId === activities[use]),
  )
  const lesson = outline[index]
  return lesson && { ...lesson, number: index + 1 }
}
