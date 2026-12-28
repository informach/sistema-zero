import type { SimConfig } from './contrato'

export function norm(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
/** Um número escrito ("-3", "2,5"), ou `null`. */
export function numero(s: string) {
  return /^\s*-?\d+([.,]\d+)?\s*$/.test(s) ? Number(s.replace(',', '.')) : null
}
export function matches(word: string, term: string) {
  if (word.includes(term)) return true
  if (term.length < 4 || Math.abs(word.length - term.length) > 1) return false
  let i = 0,
    j = 0,
    miss = 0
  while (i < word.length && j < term.length) {
    if (word[i] === term[j]) {
      i++
      j++
      continue
    }
    if (++miss > 1) return false
    if (word.length >= term.length) i++
    if (term.length >= word.length) j++
  }
  return miss + Math.abs(word.length - i - (term.length - j)) <= 1
}
/** A busca entende uma letra trocada e palavra sem acento. O acervo é só o da missão. */
export function buscar(c: SimConfig, q: string) {
  const termos = norm(q)
    .split(' ')
    .filter(
      (s) =>
        s.length > 1 &&
        !['de', 'do', 'da', 'na', 'no', 'em', 'que', 'os', 'as', 'para'].includes(s),
    )
  return c.pages
    .map((p) => {
      const words = norm(`${p.title} ${p.tags} ${p.author} ${p.body}`).split(' ')
      return {
        p,
        score: termos.reduce(
          (a, s) =>
            a + (words.some((w) => matches(w, s)) ? (norm(p.title).includes(s) ? 3 : 1) : 0),
          0,
        ),
      }
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p)
}
