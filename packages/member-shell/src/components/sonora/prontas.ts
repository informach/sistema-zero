import { SONORA } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Musica } from './galeria'
import { criar } from './motor'

type Toque = readonly [canal: number, nota: number]
const mel = (notas: string): Toque[] => [...notas].map((nota) => [0, Number(nota)])

/**
 * As músicas prontas para mudar, da Faísca e do Explorador. Cada uma tem doze sons: a Faísca fica
 * com os oito primeiros, que já fecham a frase.
 */
const PRONTAS: readonly { nome: string; som: number; bpm: number; seq: readonly Toque[] }[] = [
  { nome: 'Banda da praia', som: 2, bpm: 132, seq: mel('024542407540') },
  {
    nome: 'Passo do robô',
    som: 3,
    bpm: 100,
    seq: [
      ...mel('00'),
      [1, 0],
      ...mel('44'),
      [1, 1],
      ...mel('5'),
      [2, 5],
      ...mel('42'),
      [1, 0],
      ...mel('0'),
    ],
  },
  { nome: 'Ninar do gato', som: 1, bpm: 72, seq: mel('424254203120') },
  { nome: 'Festa na lua', som: 3, bpm: 132, seq: mel('024764574240') },
  {
    nome: 'Chuva na janela',
    som: 0,
    bpm: 72,
    seq: [...mel('754'), [2, 3], ...mel('754'), [2, 3], ...mel('321'), [2, 3]],
  },
  { nome: 'Voo do besouro', som: 2, bpm: 132, seq: mel('345676543457') },
]

/** As músicas prontas do tamanho da faixa. Cada chamada devolve músicas novas, com id próprio. */
export function musicasProntas(band: AgeBand): Musica[] {
  const cabem = SONORA[band].sequencia
  if (!cabem) return []
  return PRONTAS.map(({ nome, som, bpm, seq }) => ({
    ...criar(band, nome),
    som,
    bpm,
    seq: seq.slice(0, cabem).map(([canal, nota]) => [canal, nota]),
  }))
}
