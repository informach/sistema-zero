export type Material = typeof import('./situacoes.json')
export type Item = Material['items'][number]
export function pronome(text: string, girl: boolean) {
  return (
    girl ? text.replace(/(?<!~)\b([Dd]?)ele\b/g, '$1ela').replace(/(?<!~)\bEle\b/g, 'Ela') : text
  )
    .replace(/\{([^/{}]*)\/([^{}]*)\}/g, girl ? '$2' : '$1')
    .replaceAll('~', '')
}
export function resposta(
  item: Item,
  age: number,
  girl: boolean,
  short: boolean,
  topic?: string | null,
) {
  const index = short ? 1 : 0
  const t = (text: string) => pronome(text, girl)
  const warning = t(item.cuidado?.[0] ?? '')
  return {
    name: t(item.nome),
    phrase: t(item[age <= 7 ? 7 : age <= 11 ? 8 : 12][index]!).replace(
      '{assunto}',
      topic || 'uma coisa que você adora',
    ),
    after: t(item.depois[index]!),
    condition: t(item.senao[0]!),
    alternative: t(item.senao[1]!),
    warning,
    safety: warning.includes('Aconteceu algo estranho'),
    allows: t(item.permite[0]!),
    skill: t(item.exercita[0]!),
    meaning: t(item.oque),
    helps: t(item.exercita[1]!),
  }
}
