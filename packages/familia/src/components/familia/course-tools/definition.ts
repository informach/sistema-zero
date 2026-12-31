import type { Game } from '@sistemazero/core/course-tools'
import drawings from './drawings.json'
import { games, levelFor, lexicon, material, themeOf, titleFor } from './material'
import questions from './questions.json'
import scenes from './scenes.json'

export { questions }

const data = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export const image = (id: string) => data((drawings as Record<string, string>)[id]!)
export const backdrop = (id: string) => data((scenes as Record<string, string>)[id]!)
export function definition(
  game: Game,
  adult: string,
  child: string,
  mode: 'preview' | 'edit' | 'play' | 'more',
) {
  const t = themeOf(game.topic),
    entry = games[game.game],
    kit = material(t, game.age)
  const level = Math.min(8, levelFor(game.age, game.answer) + Number(mode === 'more'))
  const count =
    game.age <= 6
      ? Math.min(entry.rounds, game.game === 'aviao' ? 8 : game.game === 'contrario' ? 6 : 4)
      : entry.rounds
  const rounds =
    mode === 'more'
      ? 1
      : game.custom || mode === 'edit'
        ? game.game === 'regra'
          ? Math.min(7, count)
          : 1
        : count
  const ids = new Set([
    t.hero,
    t.host,
    t.wall,
    t.goal,
    t.emotion,
    t.bag,
    t.find,
    t.confuse,
    ...kit.rule.items,
    ...t.items,
  ])
  const images: Record<string, string> = {
    talk: image('fala'),
    help: image('amizade'),
    wait: image('relogio'),
  }
  const names: Record<string, string> = {},
    clues: Record<string, string[]> = {}
  for (const id of ids) {
    images[id] = image(id)
    names[id] = lexicon[id]!.name
    clues[id] = lexicon[id]!.clues
  }
  for (let i = 0; i < 5; i++) {
    images['face' + i] = image('cara' + i)
    names['face' + i] = ['Tudo bem', 'Um pouquinho', 'Mais ou menos', 'Bastante', 'Muito'][i]!
  }
  return {
    ...game,
    kit: { ...kit, scene: backdrop(t.scene), names, images, clues },
    mode,
    preview: mode === 'preview',
    level,
    adult,
    child,
    rounds,
    story: game.seed % 3,
    pair: entry.pair,
    title: titleFor(game.game, t),
    question: '',
  }
}
export function adapt(text: string, first: string, girl: boolean, topic: number) {
  const theme = themeOf(topic)
  const words: Record<string, string> = {
    Ele: 'Ela',
    ele: 'ela',
    dele: 'dela',
    nele: 'nela',
    filho: 'filha',
    sozinho: 'sozinha',
    bravo: 'brava',
    pronto: 'pronta',
  }
  let line = text
    .replace(/da Nina/g, (theme.pronoun === 'ela' ? 'da ' : 'do ') + theme.who)
    .replace(/a Nina/g, (theme.pronoun === 'ela' ? 'a ' : 'o ') + theme.who)
  if (girl)
    line = line
      .replace(/\bdo Theo/g, 'da Theo')
      .replace(/\bo Theo/g, 'a Theo')
      .replace(/\bO Theo/g, 'A Theo')
      .replace(/pro meu filho/g, 'pra minha filha')
      .replace(/do seu filho/g, 'da sua filha')
      .replace(/seu filho/g, 'sua filha')
      .replace(/pra ele/g, 'pra ela')
      .replace(/\b(Ele|ele|dele|nele|filho|sozinho|bravo)\b/g, (x) => words[x]!)
  if (theme.key !== 'bola') {
    const object = lexicon[theme.confuse]!.name
    line = line
      .replace(/O goleiro/g, () => object[0]!.toUpperCase() + object.slice(1))
      .replace(/o goleiro/g, () => object)
    if (object.startsWith('a ')) line = line.replace(/fica parado/g, 'fica parada')
  }
  const bag =
    theme.key === 'bola'
      ? 'sacola'
      : theme.bag === 'caixa' || theme.bag === 'mochila'
        ? theme.bag
        : 'mala'
  return line.replace(/\bmala\b/g, bag).replace(/Theo/g, () => first)
}
