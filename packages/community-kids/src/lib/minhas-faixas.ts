import { AGE_BANDS, type AgeBand, ageBandIndex, nextAgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { bandName } from './band-tracks'

export interface FaixaDoCaminho {
  faixa: AgeBand
  nome: string
  estado: 'passou' | 'agora' | 'proxima'
  frase: string
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/**
 * As faixas por onde a pessoa já passou (com as trilhas completas de cada uma), a de agora e a
 * próxima (com os desafios dela já feitos). As outras à frente não aparecem, nem a anterior em que
 * ela não fez nada (quem chegou já no Construtor).
 */
export function minhasFaixas(
  trilhas: LearnerTracksView,
  catalogo: AgeBandsCatalog | null,
): FaixaDoCaminho[] {
  const agora = trilhas.band.band
  if (!agora) return []
  const completas = (faixa: AgeBand) =>
    [...trilhas.review, ...trilhas.official].filter(
      (trilha) => trilha.ageBand === faixa && trilha.total > 0 && trilha.done === trilha.total,
    ).length
  const comecadas = trilhas.official.filter((trilha) => trilha.done > 0).length
  const desafios = trilhas.challenges?.items.filter((item) => item.done).length ?? 0
  const proxima = nextAgeBand(agora)
  const passou = AGE_BANDS.slice(0, ageBandIndex(agora)).filter((faixa) =>
    trilhas.review.some((trilha) => trilha.ageBand === faixa && trilha.done > 0),
  )
  // A contagem de trilhas entra no Construtor.
  const conta = ageBandIndex(agora) >= ageBandIndex('construtor') && comecadas > 0
  return [
    ...passou.map((faixa) => ({
      faixa,
      nome: bandName(faixa, catalogo),
      estado: 'passou' as const,
      frase: contar(completas(faixa), 'trilha completa', 'trilhas completas'),
    })),
    {
      faixa: agora,
      nome: bandName(agora, catalogo),
      estado: 'agora' as const,
      frase: conta
        ? `Você está aqui, com ${contar(comecadas, 'trilha começada', 'trilhas começadas')}`
        : 'Você está aqui',
    },
    ...(proxima
      ? [
          {
            faixa: proxima,
            nome: bandName(proxima, catalogo),
            estado: 'proxima' as const,
            frase: desafios
              ? `A próxima faixa, com ${contar(desafios, 'desafio feito', 'desafios feitos')}`
              : 'A próxima faixa',
          },
        ]
      : []),
  ]
}
