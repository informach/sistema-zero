/**
 * Consulta (não escreve nada): para cada momento do Visionário, os momentos de outras faixas com a mesma
 * mecânica e o mesmo caso (a configuração sem o que é só da faixa: tema, plano, previsão, revisão,
 * fronteira, porquê, momento). Usado na revisão de 22/12/2026 para achar os jogos que repetem o caso de
 * outra faixa com os mesmos números.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/registros/repetidos.ts [--base] [--falhar]
 *
 * Com `--base`, olha o catálogo de partida (`AULAS_VISIONARIO_BASE`), não o do curso. Lista também os
 * momentos do Visionário com o mesmo caso entre si. Com `--falhar`, sai com erro se houver repetição.
 */
import { AULAS_ARQUITETO } from '../../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../../../../../../packages/core/src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../../../../../../packages/core/src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../../../../../../packages/core/src/activity-games/aulas-realizador'
import {
  AULAS_VISIONARIO,
  AULAS_VISIONARIO_BASE,
} from '../../../../../../packages/core/src/activity-games/aulas-visionario'

const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
])
type Momento = { config: Record<string, unknown>; prompt: string }
const caso = (m: Momento) =>
  JSON.stringify(Object.fromEntries(Object.entries(m.config).filter(([k]) => !SO_DA_FAIXA.has(k))))

const visionario = (process.argv.includes('--base')
  ? AULAS_VISIONARIO_BASE
  : AULAS_VISIONARIO) as unknown as Record<number, Momento[]>
const outras: Record<string, Record<number, readonly unknown[]>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  realizador: AULAS_REALIZADOR,
}
const indice = new Map<string, string[]>()
for (const [faixa, aulas] of Object.entries(outras))
  for (const [aula, momentos] of Object.entries(aulas))
    (momentos as Momento[]).forEach((m, i) => {
      const k = caso(m)
      indice.set(k, [...(indice.get(k) ?? []), `${faixa}/${aula}/${i + 1}`])
    })
let repetidos = 0
for (const [aula, momentos] of Object.entries(visionario))
  momentos.forEach((m, i) => {
    const iguais = indice.get(caso(m)) ?? []
    if (iguais.length) repetidos++
    console.log(
      `V${aula}/${i + 1} ${String(m.config.mechanic)} ${iguais.length ? `REPETE ${iguais.join(' ')}` : 'próprio'} · ${m.prompt}`,
    )
  })
console.log(`${repetidos} momentos repetem o caso de outra faixa.`)
// Dentro do próprio Visionário: dois momentos com a mesma mecânica e o mesmo caso.
const dentro = new Map<string, string[]>()
for (const [aula, momentos] of Object.entries(visionario))
  momentos.forEach((m, i) => {
    const k = caso(m)
    dentro.set(k, [...(dentro.get(k) ?? []), `V${aula}/${i + 1}`])
  })
const iguais = [...dentro.values()].filter((lista) => lista.length > 1)
for (const lista of iguais) console.log(`Mesmo caso dentro do Visionário: ${lista.join(' ')}`)
if (process.argv.includes('--falhar') && (repetidos || iguais.length)) process.exit(1)
