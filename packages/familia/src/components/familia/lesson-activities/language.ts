export function feminine(text: string) {
  return text
    .replace(
      /\b(do|no|pro|o) seu filho/g,
      (_, prep: string) => ({ do: 'da', no: 'na', pro: 'pra', o: 'a' })[prep] + ' sua filha',
    )
    .replaceAll('seu filho', 'sua filha')
    .replace(/\bele\b/g, 'ela')
    .replace(/\bdele\b/g, 'dela')
    .replace(/\bsozinho\b/g, 'sozinha')
    .replace(/\bbravo\b/g, 'brava')
}
export { lessons } from '@sistemazero/core/course-tools'
