/**
 * Jornada única (J5): conversão do histórico dos adultos das cópias `-adulto` para os cursos
 * canônicos, pela prova de equivalência (J1).
 *
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica-historico.ts preview [--course <id>]...
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica-historico.ts apply \
 *     --expect-database <nome> --actor <quem> [--aceitar-pendencias sim]
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica-historico.ts revert \
 *     --expect-database <nome> --run <id>
 *
 * `preview` só lê: por tabela, quantos fatos seriam convertidos, quantos já estão no canônico e
 * quantos ficariam pendentes (sem mapa, ambíguos ou já existentes no canônico), com a lista. Sem
 * `--course`, considera todas as equivalências gravadas, e diz o que acontece com o currículo da
 * Jornada adulta.
 * `apply` converte TODAS as equivalências numa transação só, com as tabelas de fatos travadas para
 * escrita, troca o currículo da Jornada adulta para os cursos canônicos e deixa o registro da
 * execução. Fato sem mapa ou ambíguo, ou cópia citada pela Jornada adulta sem prova, recusa a
 * conversão, salvo com `--aceitar-pendencias sim` (fica na cópia e deixa de contar na Jornada).
 * Sem revisão na fonte única ou sem política adulta, recusa.
 * `revert` desfaz uma execução pelo registro, da mais recente para a mais antiga, e preserva os
 * fatos novos; se ela trocou o currículo e não há outra aplicada, a Jornada adulta volta a citar
 * as cópias.
 *
 * ⚠️ Num ambiente, `apply` só roda junto com os leitores únicos (J7): antes deles o Família ainda
 * lista as cópias, e o adulto veria o progresso sumir. Sem URL explícita não roda; sem
 * `--expect-database` igual ao banco da URL não escreve nada.
 */
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleJourneyHistoryConversionRepository } from '../src/infrastructure/persistence/drizzle/journey-history-conversion.repository'

const args = process.argv.slice(2)
const command = args.shift() ?? 'preview'
if (!['preview', 'apply', 'revert'].includes(command))
  throw new Error('Use preview | apply | revert.')
const courses: string[] = []
const options = new Map<string, string>()
while (args.length) {
  const name = args.shift()!
  const value = args.shift()
  if (!value || value.startsWith('--')) throw new Error(`Falta o valor de ${name}`)
  if (name === '--course') courses.push(value)
  else if (
    ['--expect-database', '--actor', '--run', '--aceitar-pendencias'].includes(name) &&
    !options.has(name)
  )
    options.set(name, value)
  else throw new Error(`Argumento inválido: ${name}`)
}

const databaseUrl = process.env.JORNADA_UNICA_DATABASE_URL?.trim()
if (!databaseUrl) throw new Error('Defina JORNADA_UNICA_DATABASE_URL explicitamente.')
const target = new URL(databaseUrl)
if (!['postgres:', 'postgresql:'].includes(target.protocol))
  throw new Error('A URL deve ser PostgreSQL.')
const databaseName = decodeURIComponent(target.pathname.slice(1))
if (command !== 'preview' && options.get('--expect-database') !== databaseName)
  throw new Error(
    'Confirme o nome exato do banco com --expect-database. Nenhuma escrita foi feita.',
  )
if (command === 'apply' && !options.get('--actor'))
  throw new Error('Informe --actor (quem faz a conversão).')
if (command === 'revert' && !options.get('--run')) throw new Error('Informe --run (a execução).')
if (command !== 'preview' && courses.length)
  throw new Error('--course vale só na prévia: a conversão leva todas as equivalências juntas.')
const acceptPending = options.get('--aceitar-pendencias')
if (acceptPending !== undefined && acceptPending !== 'sim')
  throw new Error('Use --aceitar-pendencias sim.')

const connection = createDbConnection(databaseUrl, { max: 1 })
try {
  const repository = new DrizzleJourneyHistoryConversionRepository(connection.db)
  const at = new Date()
  const result =
    command === 'preview'
      ? await repository.preview(courses.length ? courses : undefined)
      : command === 'apply'
        ? await repository.apply({
            actor: options.get('--actor')!,
            at,
            allowPending: acceptPending === 'sim',
          })
        : await repository.revert({ runId: options.get('--run')!, at })
  console.log(JSON.stringify({ command, database: databaseName, at, result }, null, 2))
} finally {
  await connection.close()
}
