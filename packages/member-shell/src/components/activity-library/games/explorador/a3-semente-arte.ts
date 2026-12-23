import type { SementeFigura } from '@sistemazero/core/activity-games/explorador/a3'
import type { Traco } from './a3-comum'

// Os cartões e a tira de dias usam o mesmo canteiro. Os planos do EdiSVG são
// gerados a partir destes caminhos por scripts/cursos/estudio/arte-semente.ts.
const jardim: readonly Traco[] = [
  ['M0 10Q0 0 10 0H90Q100 0 100 10V76H0Z', '#b4ebff'],
  [
    'M0 32Q5 26 10 32C21 31 21 39 16 39H0Z M78 47Q83 37 91 42Q95 35 100 37V51H78Q73 50 78 47',
    '#effcff',
  ],
  ['M0 58Q14 51 34 67L66 68Q88 47 100 53V80H0Z', '#82d282'],
  ['M0 65Q18 56 37 69L62 70Q83 59 100 62V82H0Z', '#50b979'],
  ['M0 74Q22 66 49 68Q78 65 100 74V90Q100 100 90 100H10Q0 100 0 90Z', '#a45435'],
  ['M0 74Q22 66 49 68Q78 65 100 74V81Q78 77 55 84Q40 88 20 82L0 85Z', '#d88148'],
  ['M0 74Q22 66 49 68Q78 65 100 74', 'none', '#7e422b', 2.2],
  ['M9 79l4 -1M64 76l6 -1M85 79l5 1M37 91l4 1', 'none', '#ffc581', 2.7],
  ['M14 92l5 -1M55 89h3M75 94l6 -2M91 88h2', 'none', '#773822', 3.5],
]
const terra: readonly Traco[] = [
  ['M13 74Q15 68 22 69Q26 61 35 66Q43 63 50 67Q65 65 68 74Q48 81 13 74', '#d88148'],
  ['M18 75C18 67 59 66 60 74C61 82 18 83 18 75Z', '#4c2623'],
  ['M20 77Q35 83 58 77', 'none', '#ffa654', 2.3],
]
// A mão entra pela direita. O indicador e o polegar se abrem em volta do
// feijão. A cicatriz clara identifica a semente até no calendário pequeno.
const plantar: readonly Traco[] = [
  ...jardim,
  ...terra,
  ['M55 18L80 14L78 35Q76 44 68 41Q64 47 57 43L54 34Z', '#eb885f', '#9a442d', 2.1],
  ['M68 40L69 31M58 43L60 33', 'none', '#b85a38', 1.8],
  [
    'M88 1.3H68Q59 1 49 6L28 14Q24 16 23 22L20 35C18 45 30 47 33 38L37 26L48 22Q56 22 53 29L49 35C44 45 55 49 62 41L70 31Q74 24 84 23L90 21Z',
    '#ffbb83',
    '#923f29',
    2.5,
  ],
  [
    'M22 40Q27 44 31 35L35 24L47 19Q59 17 56 26Q55 22 48 23L38 27L34 39Q29 47 22 40M48 40C54 46 61 37 66 31Q72 22 83 21L84 24Q77 25 71 31L62 42Q52 51 48 40',
    '#ec8c61',
  ],
  ['M28 24Q28 21 32 19L46 11', 'none', '#ffddaa', 3.4],
  ['M51 38Q54 32 58 36L60 38Q53 46 51 41Z', '#ffe0bd'],
  ['M73 1.1H89Q99 1 99 10V24L85 28Z', '#2868c9', '#18438d', 2.1],
  ['M68 1.2H77L88 26L79 30Z', '#32c6cc', '#115474', 2.2],
  [
    'M27 55C28 47 36 44 44 46Q52 50 48 55C46 58 42 57 40 60C36 67 25 64 27 55Z',
    '#b93537',
    '#702331',
    2.6,
  ],
  ['M31 55Q33 49 39 49', 'none', '#ff8a62', 3.6],
  ['M39 59Q40 55 45 54', 'none', '#ffe1a6', 2.8],
  ['M18 48L19 55M56 51L55 56', 'none', '#2970ac', 2.4],
]
const regar: readonly Traco[] = [
  ...jardim,
  ['M14 76Q18 68 39 69T64 76Q37 86 14 76Z', '#713a2b'],
  // Alça superior, alça traseira, bico e corpo do regador.
  ['M50 24C57 -2 81 3 79 28M78 32C103 30 99 60 73 53', 'none', '#163b80', 9],
  ['M50 24C57 -2 81 3 79 28M78 32C103 30 99 60 73 53', 'none', '#438ef0', 4.5],
  ['M48 37L24 20L19 27L46 52Z', '#3483ec', '#173d88', 2.6],
  ['M37 20L84 28L78 57Q77 65 68 64L42 59Q34 57 34 49Z', '#2471e2', '#173d88', 2.6],
  ['M41 25L80 32L77 47Q68 57 48 51Q37 48 41 25', '#419efd'],
  ['M37 17L85 25Q89 26 86 33L35 25Q33 18 37 17', '#ffbf30', '#9b4b14', 2.3],
  ['M22 18Q29 21 25 28L20 34L7 27Q11 17 22 18Z', '#ffbf30', '#85471e', 2.3],
  ['M7 27L22 35', 'none', '#173d88', 5],
  ['M7 27L22 35', 'none', '#ffcf48', 3],
  ['M61 33L64 39L71 41L65 46L65 53L58 49L52 52L53 44L48 39L56 39Z', '#fff3ac'],
  [
    'M11 35C9 39 4 43 7 47C12 52 17 45 11 35ZM23 40C21 45 16 49 20 53C26 57 31 50 23 40ZM29 57C27 61 22 66 27 69C33 72 36 65 29 57ZM13 53C11 57 6 62 10 65C15 69 21 63 13 53Z',
    '#099bf1',
    '#075ba9',
    1.6,
  ],
]
const broto: readonly Traco[] = [
  ...jardim,
  ['M21 75Q27 68 34 69Q39 62 48 65Q56 59 63 67Q72 66 78 75Z', '#c47037'],
  ['M36 75Q48 69 64 75Q53 82 36 75Z', '#78391c'],
  ['M49 73Q54 49 42 35M50 53L64 34', 'none', '#075838', 8],
  ['M49 73Q54 49 42 35M50 53L64 34', 'none', '#80cf31', 3.4],
  ['M49 49C24 52 11 38 8 19Q42 12 49 49Z', '#67c937', '#075b36', 2.8],
  ['M12 22Q36 23 45 43Q27 29 19 33Z', '#b5eb4c'],
  ['M51 44C50 21 67 9 92 8Q94 41 51 44Z', '#21ac55', '#075b36', 2.8],
  ['M54 39Q59 17 89 11Q66 34 54 39Z', '#92df38'],
  ['M27 32Q41 39 49 51M50 47Q61 31 76 24', 'none', '#075b36', 2.7],
  [
    'M18 50Q19 56 25 57Q19 58 18 64Q17 58 11 57Q17 56 18 50ZM83 44Q84 50 90 51Q84 52 83 58Q82 52 76 51Q82 50 83 44Z',
    '#fff',
  ],
]
export const FIGURA: Readonly<Record<SementeFigura, readonly Traco[]>> = { plantar, regar, broto }
export const CANTEIRO = jardim
export const SOL: readonly Traco[] = [
  ['M26 50A24 24 0 1 1 74 50A24 24 0 1 1 26 50', '#ffcd28', '#f79014', 4],
  [
    'M50 14V6M50 86V94M14 50H6M86 50H94M24 24L18 18M76 76L82 82M24 76L18 82M76 24L82 18',
    'none',
    '#f9a014',
    7,
  ],
  ['M37 45Q40 37 47 37', 'none', '#fff7ae', 5],
]
