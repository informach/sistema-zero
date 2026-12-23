/**
 * Uma impressão digital (SHA-256 do JSON) de cada momento de cada catálogo de Matemática, por faixa.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/catalogos.ts > antes.json
 *   (muda o core)
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/catalogos.ts --comparar antes.json
 *
 * Serve para mudar um jogo do Visionário sem mexer, sem querer, na faixa que parte dele (o Realizador, que parte
 * de `AULAS_VISIONARIO_BASE` e de `AULAS_ARQUITETO_BASE`) nem nas de antes (Faísca a Arquiteto). Com `--comparar`,
 * lista os momentos que mudaram e sai com erro se algum for de outra faixa que não o Visionário. O
 * `registros/catalogos-antes.json` é o retrato de antes da revisão do Visionário (22/12/2026).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { AULAS_ARQUITETO } from '../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../../../../../packages/core/src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../../../../../packages/core/src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../../../../../packages/core/src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../../../../../packages/core/src/activity-games/aulas-visionario'

const CATALOGOS: Readonly<Record<string, Readonly<Record<number, readonly unknown[]>>>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
}

const sha = (valor: unknown): string =>
  createHash('sha256').update(JSON.stringify(valor)).digest('hex').slice(0, 16)

/** `faixa/aula/momento` → impressão digital. */
function impressoes(): Record<string, string> {
  const saida: Record<string, string> = {}
  for (const [faixa, aulas] of Object.entries(CATALOGOS))
    for (const [aula, momentos] of Object.entries(aulas))
      momentos.forEach((momento, i) => {
        saida[`${faixa}/${aula}/${i + 1}`] = sha(momento)
      })
  return saida
}

const agora = impressoes()
const indice = process.argv.indexOf('--comparar')
if (indice < 0) {
  console.log(JSON.stringify(agora, null, 2))
} else {
  const antes = JSON.parse(readFileSync(process.argv[indice + 1] ?? '', 'utf8')) as Record<
    string,
    string
  >
  const chaves = [...new Set([...Object.keys(antes), ...Object.keys(agora)])]
  const mudaram = chaves.filter((chave) => antes[chave] !== agora[chave])
  const fora = mudaram.filter((chave) => !chave.startsWith('visionario/'))
  console.log(`${chaves.length} momentos; mudaram ${mudaram.length}:`)
  for (const chave of mudaram) console.log(`  ${chave}`)
  if (fora.length) {
    console.log(`Mudaram momentos de outras faixas: ${fora.join(', ')}`)
    process.exit(1)
  }
}
