/**
 * Consulta (não escreve nada): para cada momento do Arquiteto, os momentos de outras faixas com a mesma
 * mecânica e o mesmo caso (a configuração sem o que é só da faixa: tema, plano, previsão, revisão,
 * porquê, momento). Foi usado na revisão de 22/12/2026 para achar os jogos que repetem o caso de outra
 * faixa com os mesmos números.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/repetidos.ts [--base]
 *
 * Com `--base`, olha o catálogo de partida (`AULAS_ARQUITETO_BASE`, se existir), não o do Arquiteto. Lista também os
 * momentos do Arquiteto com o mesmo caso entre si. Com `--falhar`, sai com erro se houver repetição.
 */
import * as ARQ from '../../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../../../../../../packages/core/src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../../../../../../packages/core/src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../../../../../../packages/core/src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../../../../../../packages/core/src/activity-games/aulas-visionario'

const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
])
type Momento = { config: Record<string, unknown>; prompt: string }
const caso = (m: Momento) =>
  JSON.stringify(Object.fromEntries(Object.entries(m.config).filter(([k]) => !SO_DA_FAIXA.has(k))))

const arquiteto = (
  process.argv.includes('--base') && 'AULAS_ARQUITETO_BASE' in ARQ
    ? (ARQ as Record<string, unknown>).AULAS_ARQUITETO_BASE
    : ARQ.AULAS_ARQUITETO
) as Record<number, Momento[]>
const outras: Record<string, Record<number, readonly unknown[]>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  visionario: AULAS_VISIONARIO,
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
for (const [aula, momentos] of Object.entries(arquiteto))
  momentos.forEach((m, i) => {
    const iguais = indice.get(caso(m)) ?? []
    if (iguais.length) repetidos++
    console.log(
      `A${aula}/${i + 1} ${String(m.config.mechanic)} ${iguais.length ? `REPETE ${iguais.join(' ')}` : 'próprio'} · ${m.prompt}`,
    )
  })
console.log(`${repetidos} momentos repetem o caso de outra faixa.`)
// Dentro do próprio Arquiteto: dois momentos com a mesma mecânica e o mesmo caso.
const dentro = new Map<string, string[]>()
for (const [aula, momentos] of Object.entries(arquiteto))
  momentos.forEach((m, i) => {
    const k = caso(m)
    dentro.set(k, [...(dentro.get(k) ?? []), `A${aula}/${i + 1}`])
  })
const iguais = [...dentro.values()].filter((lista) => lista.length > 1)
for (const lista of iguais) console.log(`Mesmo caso dentro do Arquiteto: ${lista.join(' ')}`)
if (process.argv.includes('--falhar') && (repetidos || iguais.length)) process.exit(1)
