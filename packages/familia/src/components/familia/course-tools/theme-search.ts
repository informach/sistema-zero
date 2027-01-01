import rawLexicon from './lexicon.json'
import rawAliases from './theme-search-aliases.json'
import themes from './themes.json'

const aliases: Record<string, string> = rawAliases
const lexicon: Record<string, { name: string }> = rawLexicon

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
        .replace(/res$/, 'r')
        .replace(/ns$/, 'm')
        .replace(/([^s])s$/, '$1')
    })
}
const names = (ids: string[]) => searchWords(ids.map((id) => lexicon[id]?.name ?? '').join(' '))
function buildIndex() {
  return themes.map((theme) => ({
    theme,
    name: searchWords(theme.name),
    alias: searchWords(aliases[theme.key] ?? ''),
    group: searchWords(theme.group),
    // Os adereços só entram quando nada mais serve.
    items: names(theme.items),
    props: names([theme.hero, theme.goal, theme.wall, theme.find, theme.confuse, ...theme.stepArt]),
  }))
}
type SearchEntry = ReturnType<typeof buildIndex>[number]
let index: SearchEntry[] | undefined
const PROPS = 8
const NONE = 9

/** Quanto menor, mais perto do que foi escrito: primeiro o nome do assunto, por último o adereço. */
function distance(word: string, t: SearchEntry): number {
  const starts = (x: string) => x.startsWith(word)
  if (t.name[0] === word) return t.name.length === 1 ? 0 : 1
  if (t.alias.includes(word)) return 2
  if (t.name.some(starts)) return 3
  if (t.alias.some(starts)) return 4
  if (word.length > 2 && t.name.some((x) => x.includes(word))) return 5
  if (t.group.some(starts)) return 6
  if (t.items.some(starts)) return 7
  return t.props.some(starts) ? PROPS : NONE
}
const LINKING = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'com', 'no', 'na'])

export function matchingThemes(query: string) {
  const all = searchWords(query)
  const meaningful = all.filter((word) => !LINKING.has(word))
  const words = meaningful.length ? meaningful : all
  if (!words.length) return themes
  index ??= buildIndex()
  const ranked = index.map((entry) => {
    let far = 0
    let near = NONE
    let sum = 0
    for (const word of words) {
      const score = distance(word, entry)
      far = Math.max(far, score)
      near = Math.min(near, score)
      sum += score
    }
    return { theme: entry.theme, far, near, sum }
  })
  let found = ranked.filter((x) => x.far < NONE)
  // Frase comprida: vale a palavra que o catálogo conhece ("boneca da Moana").
  if (!found.length) found = ranked.filter((x) => x.near < 5)
  if (found.some((x) => x.far < PROPS)) found = found.filter((x) => x.far !== PROPS)
  return found.sort((a, b) => a.far - b.far || a.sum - b.sum).map((x) => x.theme)
}
