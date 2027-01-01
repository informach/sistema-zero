import type { Game } from '@sistemazero/core/course-tools'
import drawings from './drawings.json'
import { games, levelFor, lexicon, material, themeOf, titleFor } from './material'
import questions from './questions.json'
import scenes from './scenes.json'

export { questions }

const data = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export const image = (id: string) => data((drawings as Record<string, string>)[id]!)
// Só desenhos do acervo do jogo. Contornos e áreas claras mantêm os detalhes
// mesmo quando a peça é exibida em miniatura dentro da caixa.
export function paintedItem(id: string, orange: boolean) {
  const svg = (drawings as Record<string, string>)[id]!
  const main = orange ? '#ff8b24' : '#3389ff'
  const pale = orange ? '#ffd3a1' : '#afdfff'
  const dark = orange ? '#cd520b' : '#1652ae'
  return data(
    svg.replace(/(stroke|fill)="(white|#[a-f0-9]{3,6})"/gi, (attr, prop: string, hex: string) => {
      if (/^#(142d53|000000|000)$/i.test(hex)) return attr
      if (hex === 'white' || /^#f{3,6}$/i.test(hex)) return prop + '="' + pale + '"'
      const channel = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16)
      const l = (channel(1) + channel(3) * 2 + channel(5)) / 4
      return prop + '="' + (l < 95 ? dark : main) + '"'
    }),
  )
}
export const backdrop = (id: string) => (scenes as Record<string, string>)[id]!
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
    ...(t.hazard ? [t.hazard] : []),
    t.wall,
    t.goal,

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
  if (game.game === 'regra' || game.game === 'secreta') {
    for (const id of new Set([t.hero, t.goal, ...kit.rule.items, ...t.items])) {
      images['blue:' + id] = paintedItem(id, false)
      images['orange:' + id] = paintedItem(id, true)
    }
  }
  const names: Record<string, string> = {},
    clues: Record<string, string[]> = {}
  if (game.game === 'todos') for (let i = 0; i < 4; i++) images['find' + i] = searchArt(t.find, i)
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
    kit: { ...kit, names, images, clues },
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
