import { parseArgs } from 'node:util'
import { z } from 'zod'

const help = `Consolida somente bibliotecas do piloto que nunca foram publicadas.

Prévia (padrão, transação somente leitura):
  bun --no-env-file scripts/missao-saber/consolidate-pilot.ts --database-env=ZERO_CATALOG_DATABASE_URL

Aplicar a prévia conferida:
  bun --no-env-file scripts/missao-saber/consolidate-pilot.ts --database-env=ZERO_CATALOG_DATABASE_URL --apply --fingerprint=<sha256> --actor=<uuid> --operation-id=<uuid>

Opções:
  --bands=explorador,construtor,inventor   Padrão: as três faixas. Use a mesma seleção ao aplicar.
  --tls                                Exige TLS na conexão.
  --help                               Mostra esta ajuda sem abrir conexão.

A URL deve vir da variável de ambiente explicitamente nomeada; este comando não lê arquivos .env.
A prévia lista pendências. Bibliotecas publicadas, histórico ou direitos impedem a operação.
Nenhum curso, resposta, licença ou revisão publicada é copiado ou removido.
`

const optionsSchema = z.object({
  databaseEnv: z.string().regex(/^[A-Z][A-Z0-9_]*$/),
  bands: z
    .array(z.enum(['explorador', 'construtor', 'inventor']))
    .min(1)
    .max(3),
  actor: z.string().uuid().optional(),
  operationId: z.string().uuid().optional(),
  fingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
})

async function main() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    strict: true,
    allowPositionals: false,
    options: {
      'database-env': { type: 'string' },
      bands: { type: 'string' },
      apply: { type: 'boolean', default: false },
      actor: { type: 'string' },
      'operation-id': { type: 'string' },
      fingerprint: { type: 'string' },
      tls: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  })
  if (values.help) {
    console.log(help)
    return
  }
  // Bun carrega .env antes de iniciar o script. A flag é obrigatória para impedir isso.
  if (!process.execArgv.includes('--no-env-file'))
    throw new Error('Execute com bun --no-env-file; a escolha do banco deve ser explícita.')
  const options = optionsSchema.safeParse({
    databaseEnv: values['database-env'],
    bands: (values.bands ?? 'explorador,construtor,inventor').split(','),
    actor: values.actor,
    operationId: values['operation-id'],
    fingerprint: values.fingerprint,
  })
  if (!options.success)
    throw new Error('Opções inválidas. Use --help para conferir os argumentos exigidos.')
  const config = options.data
  if (new Set(config.bands).size !== config.bands.length)
    throw new Error('Cada faixa deve aparecer uma única vez.')
  if (values.apply && (!config.actor || !config.operationId || !config.fingerprint))
    throw new Error('--apply exige --actor, --operation-id e --fingerprint da prévia conferida.')
  if (!values.apply && (config.actor || config.operationId || config.fingerprint))
    throw new Error('Ator, operação e impressão são usados somente junto de --apply.')
  const connectionString = process.env[config.databaseEnv]
  if (!connectionString)
    throw new Error(
      `A variável ${config.databaseEnv} não está definida. Nenhuma conexão foi aberta.`,
    )
  let validUrl = false
  try {
    validUrl = ['postgres:', 'postgresql:'].includes(new URL(connectionString).protocol)
  } catch {
    // Não imprimir a URL: pode conter credenciais.
  }
  if (!validUrl) throw new Error('A variável escolhida precisa conter uma URL PostgreSQL válida.')
  const [{ createDbConnection }, { DrizzleMissaoSaberConsolidationRepository }] = await Promise.all(
    [
      import('../../packages/members/src/infrastructure/persistence/drizzle/db'),
      import(
        '../../packages/members/src/infrastructure/persistence/drizzle/missao-saber-consolidation.repository'
      ),
    ],
  )
  const connection = createDbConnection(connectionString, { max: 1, ssl: values.tls })
  try {
    const repo = new DrizzleMissaoSaberConsolidationRepository(connection.db, () => new Date())
    const result = values.apply
      ? await repo.apply(config.actor!, {
          operationId: config.operationId!,
          expectedFingerprint: config.fingerprint!,
          bands: config.bands,
        })
      : await repo.preview({ bands: config.bands })
    console.log(JSON.stringify({ mode: values.apply ? 'apply' : 'preview', ...result }, null, 2))
    if ('canApply' in result && !result.canApply) process.exitCode = 2
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'MissaoSaberConsolidationError' &&
      'code' in error &&
      'blockers' in error
    ) {
      console.error(
        JSON.stringify(
          { code: error.code, message: error.message, blockers: error.blockers },
          null,
          2,
        ),
      )
      process.exitCode = 2
      return
    }
    // Falhas do driver podem conter a URL ou dados do servidor. Não publicar detalhes.
    throw new Error(
      'A operação no banco não foi concluída. Confira a conexão e os registros privados do servidor.',
    )
  } finally {
    await connection.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Não foi possível concluir o comando.')
  process.exitCode = 1
})
