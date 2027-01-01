import type { Game } from '@sistemazero/core/course-tools'
import { topicIds } from '@sistemazero/core/course-tools'
import games from './games.json'
import rawLexicon from './lexicon.json'
import themes from './themes.json'

export { games, themes }
export type Theme = (typeof themes)[number]
export const lexicon: Record<string, { name: string; clues: string[]; traits: string[] }> =
  rawLexicon
export function article(id: string) {
  return lexicon[id]?.name ?? ''
}
export function themeOf(n: number) {
  return themes.find((t) => t.key === topicIds[n]) ?? themes[84]!
}
export function topicOf(t: Theme) {
  return (topicIds as readonly (string | null)[]).indexOf(t.key)
}
const aliases: Record<string, string> = {
  gato: 'gato cachorro cão cadela',
  oceano: 'peixe tubarão',
  boneca: 'boneca casinha',
  espaco: 'foguete astronauta',
  bola: 'bola gol futebol',
  jogar: 'videogame minecraft roblox',
  blocos: 'minecraft roblox',
  criador: 'youtube vídeo',
  edicao: 'vídeo',
  serie: 'novela',
  pipa: 'pipa',
  argila: 'massinha',
  cozinha: 'bolo',
  maquiagem: 'maquiagem',
}
function searchWords(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => {
      if (word === 'caes') return 'cao'
      if (word === 'gols') return 'gol'
      return word
        .replace(/oes$/, 'ao')
        .replace(/ais$/, 'al')
        .replace(/zes$/, 'z')
        .replace(/([^s])s$/, '$1')
    })
}
const searchIndex = themes.map((t) => {
  const ids = new Set([...t.items, t.hero, t.goal, t.wall, t.find, t.confuse, ...t.stepArt])
  const title = searchWords(t.name + ' ' + t.group)
  const tags = searchWords([aliases[t.key], ...Array.from(ids, article)].join(' '))
  return { title, tags }
})
export function matchingThemes(query: string) {
  const words = searchWords(query)
  if (!words.length) return themes
  return themes.filter((_, i) => {
    const { title, tags } = searchIndex[i]!
    return words.every(
      (word) => title.some((x) => x.includes(word)) || tags.some((x) => x.startsWith(word)),
    )
  })
}
export function titleFor(game: Game['game'], t: Theme) {
  const base = games[game]
  const saved = (base.titles as Record<string, string>)[t.key]
  if (
    saved &&
    !['O caminho', 'A história', 'Só quando for blocos', 'Só quando for futebol'].includes(saved) &&
    (game !== 'pousa' || t.key === 'janelas')
  )
    return saved
  switch (game) {
    case 'lista':
      return t.bag === 'caixa'
        ? 'A caixa de ' + t.who
        : t.bag === 'mochila'
          ? 'A mochila de ' + t.who
          : 'A mala de ' + t.who
    case 'aviao':
      return (/^(os|as) /.test(article(t.hero)) ? 'Só valem ' : 'Só vale ') + article(t.hero)
    case 'pousa':
      return 'Mira no alvo de ' + t.who
    case 'caminho':
      return 'Até ' + article(t.goal)
    case 'historia':
      return t.who + ' e ' + t.event
    default:
      return base.title
  }
}
export const ages = [4, 6, 9, 12, 17]
export const band = (age: number) => ages.findIndex((max) => age <= max)
export function levelFor(age: number, answer: number) {
  return [1, 2, 3, 5, 6][band(age)]! + answer
}
export function situations(t: Theme, age: number) {
  const first = [
    'Você quer brincar agora. Tem que esperar.',
    'Você escolheu uma brincadeira. A turma quer outra.',
    'Você tinha um plano pra hoje. Mudou na última hora.',
    'A turma mudou o combinado sem te avisar.',
    'Você mandou uma ideia no grupo. Ninguém respondeu.',
  ]
  const rows = [
    [
      'Você derrubou a torre.',
      'Chegou a sua vez!',
      'A música acabou.',
      'Seu brinquedo sumiu atrás do sofá.',
    ],
    [
      'Você montou tudo e faltou uma peça.',
      'Um amigo guardou um lugar pra você.',
      'Está chovendo no dia do passeio.',
      'É sua vez de escolher o jogo.',
    ],
    [
      'Sua dupla esqueceu a parte dela.',
      'Alguém chamou você pra brincar.',
      'O jogo travou na última fase.',
      'Sua ideia virou a brincadeira de hoje.',
    ],
    [
      'Um amigo contou o final da história.',
      'A equipe escolheu seu plano.',
      'Seu desenho ficou diferente do que imaginou.',
      'Você vai apresentar primeiro.',
    ],
    [
      'O jogo online caiu na final.',
      'Seus amigos toparam seu convite.',
      'A prova mudou de dia.',
      'O grupo elogiou sua parte do trabalho.',
    ],
  ]
  const i = band(age)
  return [
    first[i]!,
    ...rows[i]!.map((text, j) =>
      j === 1 ? 'Você chamou alguém pra ver ' + t.event + '. A pessoa veio!' : text,
    ),
  ]
}
export function material(t: Theme, age: number) {
  const subject = (t.pronoun === 'ela' ? 'A ' : 'O ') + t.who
  const stories = t.narratives.map((story, i) => ({
    text: subject + ' ' + (age >= 13 ? story.older : t.stories[i]),
    art: story.art,
    options: story.options,
    outcomes: story.outcomes,
    feeling: ['Que impaciência!', 'Que frustração!', 'Que medo de começar!'][i]!,
  }))
  const { yes, label } = t.sortBy
  const others = t.items.filter((x) => !yes.includes(x))
  const items = Array.from({ length: Math.max(yes.length, others.length) }, (_, i) => [
    ...yes.slice(i, i + 1),
    ...others.slice(i, i + 1),
  ]).flat()
  const situationArt = [
    ['relogio', 'blocos', t.hero, 'musica', 'boneca'],
    ['tabuleiro', 'puzzle', t.hero, 'chuva', 'jogar'],
    ['relogio', 'escrita', t.hero, 'jogar', 'amizade'],
    ['fala', 'livro', t.hero, 'desenho', 'palco'],
    ['chamada', 'jogar', t.hero, 'aulas', 'fala'],
  ][band(age)]!
  return {
    ...t,
    stories,
    alternate: t.steps,
    situations: situations(t, age),
    situationArt,
    rule: { yes, items, label: label + '? Vai pra caixa A.' },
    planes: t.key === 'janelas',
    football: t.key === 'bola',
  }
}
