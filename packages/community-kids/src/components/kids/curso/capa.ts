import type { AgeBand } from '@sistemazero/core/age-bands'
import { cenaComposta } from '../faisca/cena-art'

/** As ilustrações dos cursos da proposta. A arte publicada para o curso tem prioridade. */
export function arteDoCurso(faixa: AgeBand, area: string | null, capa: string | null) {
  if (capa) return capa
  if (area !== 'computacao' && area !== 'educacao-financeira' && area !== 'matematica') return null
  if (faixa === 'faisca') return `/ilustra/cursos/${area}-faisca.webp`
  if (area === 'computacao' || (area === 'matematica' && faixa === 'explorador'))
    return `/ilustra/cursos/${area}-${faixa}.svg`
  return `/ilustra/cursos/${area}.svg`
}

// As miniaturas da Faísca têm palavras na imagem. Só cabem na aula correspondente.
const AULAS: ReadonlyMap<string, string> = new Map([
  ['quem vem depois?', 'computacao-faisca-1.webp'],
  ['cada um no seu grupo', 'computacao-faisca-2.webp'],
  ['uma coisa de cada vez', 'computacao-faisca-3.webp'],
  ['um voo até a flor', 'computacao-faisca-4.webp'],
  ['onde o plano parou?', 'computacao-faisca-5.webp'],
  ['e se o tempo mudar?', 'computacao-faisca-6.webp'],
  ['o dinheiro nas trocas', 'educacao-financeira-faisca-1.webp'],
  ['escolhas que cabem', 'educacao-financeira-faisca-2.webp'],
  ['olhar preços e esperar', 'educacao-financeira-faisca-3.webp'],
  ['guardar e poder usar', 'educacao-financeira-faisca-4.webp'],
  ['conhecer um combinado', 'educacao-financeira-faisca-5.webp'],
  ['conhecer uma participação', 'educacao-financeira-faisca-6.webp'],
  ['um lugar para cada peça', 'matematica-faisca-1.webp'],
  ['o que chegou e o que saiu', 'matematica-faisca-2.webp'],
  ['como deixar os grupos iguais', 'matematica-faisca-3.webp'],
  ['a parte que recomeça', 'matematica-faisca-4.webp'],
  ['a forma continua quando gira', 'matematica-faisca-5.webp'],
  ['do começo até o destino', 'matematica-faisca-6.webp'],
])
export function miniaturaDaFaisca(titulo: string, area: string | null) {
  const arquivo = AULAS.get(titulo.trim().toLocaleLowerCase('pt-BR'))
  return area && arquivo?.startsWith(`${area}-`) ? `/ilustra/cursos/${arquivo}` : null
}

export const capaDoCurso = (capa: string | null): string =>
  capa ??
  cenaComposta({
    fundo: 'praia',
    pecas: [
      { id: 'estrela', x: 860, y: 300, escala: 1.6 },
      { id: 'gato', x: 480, y: 440, escala: 2 },
    ],
  })
