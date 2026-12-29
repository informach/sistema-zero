/**
 * Consulta (não escreve nada): para cada momento do Realizador, os momentos de outras faixas (e dos protótipos de
 * onde as faixas partem) com a mesma mecânica e o mesmo caso (a configuração sem o que é só da faixa: tema, plano,
 * previsão, revisão, fronteira, situação, porquê, momento). Usado na revisão de 22/12/2026 para achar os jogos que
 * repetem o caso de outra faixa com os mesmos números.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/repetidos.ts [--base] [--falhar] [--aulas 1-6]
 *
 * Com `--base`, olha o catálogo de partida (`AULAS_REALIZADOR_BASE`), não o do curso. Lista também os momentos do
 * Realizador com o mesmo caso entre si. Com `--falhar`, sai com erro se houver repetição (nas aulas pedidas).
 */
import {
  AULAS_ARQUITETO,
  AULAS_ARQUITETO_BASE,
} from '../../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../../../../../../packages/core/src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../../../../../../packages/core/src/activity-games/aulas-inventor'
import {
  AULAS_REALIZADOR,
  AULAS_REALIZADOR_BASE,
} from '../../../../../../packages/core/src/activity-games/aulas-realizador'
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
  'situacao',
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

const i = process.argv.indexOf('--aulas')
const [de, ate] = i < 0 ? [1, 68] : (process.argv[i + 1] ?? '1-68').split('-').map(Number)
const dentroDoPedido = (aula: number) => aula >= (de ?? 1) && aula <= (ate ?? de ?? 68)
const realizador = (process.argv.includes('--base')
  ? AULAS_REALIZADOR_BASE
  : AULAS_REALIZADOR) as unknown as Record<number, Momento[]>
const outras: Record<string, Record<number, readonly unknown[]>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
  visionario: AULAS_VISIONARIO,
  'visionario-prototipo': AULAS_VISIONARIO_BASE,
  'realizador-prototipo': AULAS_REALIZADOR_BASE,
}
const indice = new Map<string, string[]>()
for (const [faixa, aulas] of Object.entries(outras))
  for (const [aula, momentos] of Object.entries(aulas))
    (momentos as Momento[]).forEach((m, k) => {
      const chave = caso(m)
      indice.set(chave, [...(indice.get(chave) ?? []), `${faixa}/${aula}/${k + 1}`])
    })
let repetidos = 0
for (const [aula, momentos] of Object.entries(realizador)) {
  if (!dentroDoPedido(Number(aula))) continue
  momentos.forEach((m, k) => {
    // O protótipo do próprio momento não conta como repetição só quando ele é próprio (aula_rea_* e os casos novos).
    const iguais = (indice.get(caso(m)) ?? []).filter(
      (x) =>
        x !== `realizador-prototipo/${aula}/${k + 1}` ||
        (indice.get(caso(m)) ?? []).some((y) => !y.startsWith('realizador-prototipo/')),
    )
    const deFora = iguais.filter((x) => !x.startsWith('realizador-prototipo/'))
    if (deFora.length) repetidos++
    console.log(
      `R${aula}/${k + 1} ${String(m.config.mechanic)} ${deFora.length ? `REPETE ${deFora.join(' ')}` : 'próprio'} · ${m.prompt}`,
    )
  })
}
console.log(`${repetidos} momentos repetem o caso de outra faixa ou de um protótipo.`)
// Dentro do próprio Realizador: dois momentos com a mesma mecânica e o mesmo caso.
const dentro = new Map<string, string[]>()
for (const [aula, momentos] of Object.entries(realizador))
  momentos.forEach((m, k) => {
    const chave = caso(m)
    dentro.set(chave, [...(dentro.get(chave) ?? []), `R${aula}/${k + 1}`])
  })
const iguais = [...dentro.values()].filter(
  (lista) =>
    lista.length > 1 && lista.some((x) => dentroDoPedido(Number(x.slice(1).split('/')[0]))),
)
for (const lista of iguais) console.log(`Mesmo caso dentro do Realizador: ${lista.join(' ')}`)
if (process.argv.includes('--falhar') && (repetidos || iguais.length)) process.exit(1)
