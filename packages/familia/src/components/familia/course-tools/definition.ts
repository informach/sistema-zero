import type { Game } from '@sistemazero/core/course-tools'
import drawings from './drawings.json'
import { games, levelFor, lexicon, material, themeOf, titleFor } from './material'
import questions from './questions.json'
import scenes from './scenes.json'

export { questions }

const data = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export const image = (id: string) => data((drawings as Record<string, string>)[id]!)
export const backdrop = (id: string) => data((scenes as Record<string, string>)[id]!)
// O padrão pertence à silhueta do objeto, preservando contorno e traços internos.
export function searchArt(id: string, index: number) {
  if (id === 'ovo' && index < 3) return image(['ovo', 'ovolistra', 'ovoliso'][index]!)
  const base = (drawings as Record<string, string>)[id === 'ovo' ? 'ovoliso' : id]!
  const ink = [
    '<circle cx="8" cy="8" r="4.3"/>',
    '<path d="M-4 4L4-4M-4 20L20-4M12 20L20 12" stroke="#172f57" stroke-width="5"/>',
    '',
    '<path d="m8 0 2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1Z"/>',
  ][index]!
  const fill = ['#92f0cf', '#ffd595', '#a7dcff', '#ffb8d2'][index]
  const pattern =
    '<defs><pattern id="print" patternUnits="userSpaceOnUse" width="16" height="16"><rect width="16" height="16" fill="' +
    fill +
    '"/><g fill="#172f57">' +
    ink +
    '</g></pattern></defs>'
  return data(
    base
      .replaceAll('fill="#fff"', id === 'robo' ? 'fill="#142d53"' : 'fill="#fff"')
      .replace(/fill="(?!#142d53|#183458|#ade6da)(?:#[0-9a-f]+|white)"/gi, 'fill="url(#print)"')
      .replace(/<svg[^>]*>/, (root) => root + pattern),
  )
}

function expression(host: string, i: number) {
  if (host.startsWith('bento') && i !== 2) return image('bentoBravo')
  if (host.startsWith('nina') && i !== 2) return image('ninaBrava')
  if (!host.startsWith('guia')) return image(['cara4', 'cara3', 'cara2'][i]!)
  const face = (drawings as Record<string, string>)[host]!
  const paths = [
    'M45 58Q54 51 63 58M35 34l11 4m16 0 11-4',
    'M46 59Q54 50 62 59M36 38l9-5m18 0 9 5',
    'M49 57a5 6 0 1 0 10 0a5 6 0 1 0-10 0M35 36q5-7 11-3m16 0q6-4 11 3',
  ]
  return data(face.replace('M45 55Q54 63 63 55', paths[i]!))
}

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
    ...(kit.planes ? ['janelas'] : []),
    ...kit.stepArt,
    ...kit.stories.flatMap((st) => st.art),
    ...kit.situationArt,
    ...t.items,
  ])
  const images: Record<string, string> = {
    talk: image('fala'),
    help: image('amizade'),
    wait: image('relogio'),
  }
  const names: Record<string, string> = {},
    clues: Record<string, string[]> = {}
  if (game.game === 'todos') for (let i = 0; i < 4; i++) images['find' + i] = searchArt(t.find, i)
  if (game.game === 'historia')
    for (let i = 0; i < 3; i++) images['emotion' + i] = expression(t.host, i)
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
