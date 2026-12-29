/** Autoria privada. Usa os motores reais, sem alterar o acervo certificado. */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityInteractionDefinitionSchema } from '../../../../packages/core/src/activity-interactions'
import { createActivityLabInteraction } from '../../../../packages/core/src/activity-labs/editorial'

const root = resolve(import.meta.dir, '../../../..')
const common = resolve(root, 'docs/aulas-interativas-tecnico/educacao-financeira')
type Source = { key: string; family: string; ageBand: string; difficultyWithinBand: string }
const sources = JSON.parse(
  readFileSync(resolve(common, 'experiencias/atividades-experimentais.json'), 'utf8'),
) as Source[]
const grades: Record<string, number> = { inventor: 6, arquiteto: 8, visionario: 10, realizador: 12 }
const modes: Record<string, readonly [string, string, string]> = {
  orcamento: ['entradas-e-saidas', 'meta-prazo-contribuicao', 'justificar-replanejamento'],
  juros: ['juros-simples', 'juros-compostos', 'linear-exponencial'],
  cesta: ['cesta-e-poder-compra', 'nominal-real', 'indice-ponderado'],
  liquidez: ['prazo-carencia-liquidez', 'risco-liquidez-prazo', 'comparar-objetivos'],
  ofertas: ['preco-unitario', 'pacotes-sobras-e-total', 'frete-perdas-e-condicoes'],
  contratos: ['credito-garantias', 'preco-retorno', 'oscilacao-perdas'],
}
const result: Record<string, unknown> = {}
for (const source of sources) {
  const grade = grades[source.ageBand]
  if (grade === undefined) continue
  const index = ['basico', 'intermediario', 'avancado'].indexOf(source.difficultyWithinBand)
  const mode = modes[source.family]?.[index]
  if (!mode) throw new Error(`Experiência sem correspondência: ${source.key}`)
  const definition = createActivityLabInteraction({
    family: source.family === 'orcamento' || source.family === 'ofertas' ? 'L16' : 'L17',
    mode,
    grade,
    variant: 0,
  })
  result[source.key] = ActivityInteractionDefinitionSchema.parse(definition)
}
if (Object.keys(result).length !== 72) throw new Error('Esperados 72 laboratórios nativos.')
writeFileSync(
  resolve(common, '_producao/laboratorios-nativos.json'),
  JSON.stringify(result, null, 2),
)
console.log(
  '72 investigações com motores nativos e dois casos cada; limites e montagens validados.',
)
