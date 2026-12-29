/**
 * Consulta (não escreve nada): o jogo do Faça você das aulas pedidas do Arquiteto, como o curso usa
 * (`AULAS_ARQUITETO`), e a lista dos casos que as outras faixas usam com a mesma mecânica (a fala do
 * começo de cada momento), para escolher um caso próprio que não repete nenhum.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/jogo.ts 1,2,3
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/registros/jogo.ts 1 --sem-outras
 */
import { AULAS_ARQUITETO } from '../../../../../../packages/core/src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../../../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../../../../../../packages/core/src/activity-games/aulas-explorador'
import { AULAS_INVENTOR } from '../../../../../../packages/core/src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../../../../../../packages/core/src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../../../../../../packages/core/src/activity-games/aulas-visionario'

type Momento = { prompt: string; config: { mechanic: string } }
const outras: Record<string, Record<number, readonly unknown[]>> = {
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
}
const aulas = (process.argv[2] ?? '').split(',').filter(Boolean).map(Number)
for (const aula of aulas) {
  const par = AULAS_ARQUITETO[aula]
  if (!par) throw new Error(`Aula ${aula} não existe no Arquiteto.`)
  console.log(`##### Arquiteto, aula ${aula}`)
  console.log(JSON.stringify(par, null, 2))
  if (process.argv.includes('--sem-outras')) continue
  const mecanica = par[0].config.mechanic
  console.log(`----- Outras faixas com ${mecanica}:`)
  for (const [faixa, catalogo] of Object.entries(outras))
    for (const [a, momentos] of Object.entries(catalogo))
      (momentos as Momento[]).forEach((m, i) => {
        if (m.config.mechanic === mecanica) console.log(`  ${faixa}/${a}/${i + 1}: ${m.prompt}`)
      })
}
