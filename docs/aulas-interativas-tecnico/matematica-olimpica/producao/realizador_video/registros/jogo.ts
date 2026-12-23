/**
 * Consulta (não escreve nada): o jogo do Faça você das aulas pedidas do Realizador, como o curso usa
 * (`AULAS_REALIZADOR`), e a lista dos casos que as outras faixas (e os protótipos) usam com a mesma mecânica (a
 * fala do começo de cada momento), para escolher um caso próprio que não repete nenhum.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/jogo.ts 1,2,3
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/jogo.ts 1 --sem-outras
 */
import {
  AULAS_ARQUITETO,
  AULAS_ARQUITETO_BASE,
} from '../../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../../../../../../packages/core/src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../../../../../../packages/core/src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../../../../../../packages/core/src/activity-games/aulas-realizador'
import {
  AULAS_VISIONARIO,
  AULAS_VISIONARIO_BASE,
} from '../../../../../../packages/core/src/activity-games/aulas-visionario'

type Momento = { prompt: string; config: { mechanic: string } }
const outras: Record<string, Record<number, readonly unknown[]>> = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
  visionario: AULAS_VISIONARIO,
  'visionario-prototipo': AULAS_VISIONARIO_BASE,
}
const aulas = (process.argv[2] ?? '').split(',').filter(Boolean).map(Number)
for (const aula of aulas) {
  const par = AULAS_REALIZADOR[aula]
  if (!par) throw new Error(`Aula ${aula} não existe no Realizador.`)
  console.log(`##### Realizador, aula ${aula}`)
  console.log(JSON.stringify(par, null, 2))
  if (process.argv.includes('--sem-outras')) continue
  const mecanicas = new Set(par.map((m) => m.config.mechanic as string))
  console.log(`----- Outras faixas com ${[...mecanicas].join(', ')}:`)
  for (const [faixa, catalogo] of Object.entries(outras))
    for (const [a, momentos] of Object.entries(catalogo))
      (momentos as Momento[]).forEach((m, i) => {
        if (mecanicas.has(m.config.mechanic)) console.log(`  ${faixa}/${a}/${i + 1}: ${m.prompt}`)
      })
  console.log('----- Outras aulas do Realizador com a mesma mecânica:')
  for (const [a, momentos] of Object.entries(AULAS_REALIZADOR))
    if (Number(a) !== aula)
      (momentos as unknown as Momento[]).forEach((m, i) => {
        if (mecanicas.has(m.config.mechanic)) console.log(`  realizador/${a}/${i + 1}: ${m.prompt}`)
      })
}
