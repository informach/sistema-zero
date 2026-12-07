/**
 * Virada geral do armazenamento das criações: a ferramenta do operador.
 *
 *   CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory \
 *     [--json <arquivo>] [--lista <arquivo>]
 *
 * `inventory` (lote V0) só lê, numa transação READ ONLY em REPEATABLE READ (uma fotografia só):
 * o modo da fonte e os cortes abertos, as linhas V1 por tabela e público (lápides, reservas em voo,
 * bytes guardados), os sujeitos V1 por classe (com âncora, com origem `creations`, sem âncora com
 * histórico, perfil da escola, cercado, com apagamento registrado, em conflito), as linhas
 * canônicas por classe do sujeito, os livros do histórico e do corte, e a lista de bloqueios. A
 * tela recebe só um resumo com contagens. `--json` grava o objeto inteiro e `--lista` grava a lista
 * por sujeito (ids e estado, nunca nome, e-mail ou conteúdo), sempre em arquivo novo (não
 * sobrescreve), nunca na tela. Nada lista o R2.
 *
 * Sem a URL explícita não roda. Os próximos subcomandos (qualify, precopy, freeze, capture,
 * classify, import, seal, activate) chegam com os lotes V3, V4 e V7 e vão passar pelo serviço
 * administrativo do Members (rotas `/members/admin/creation-source-cut/*`, com
 * `--expect-environment` e `--actor`), nunca pelo banco direto.
 */
import { existsSync, writeFileSync } from 'node:fs'
import { readCreationCutInventory } from '../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import {
  CRIACOES_CORTE_USAGE,
  CriacoesCorteUsageError,
  formatCreationCutInventorySummary,
  parseCriacoesCorteArgs,
} from './lib/criacoes-corte-cli'

/** Arquivo novo, só para quem roda (a lista tem ids de sujeitos). */
function writePrivate(file: string, value: unknown) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
}

async function main(): Promise<number> {
  let options: ReturnType<typeof parseCriacoesCorteArgs>
  try {
    options = parseCriacoesCorteArgs(process.argv.slice(2), process.env)
  } catch (error) {
    if (!(error instanceof CriacoesCorteUsageError)) throw error
    console.error(error.message)
    return 2
  }
  if (options.command === 'help') {
    console.log(CRIACOES_CORTE_USAGE)
    return 0
  }
  for (const file of [options.json, options.list])
    if (file && existsSync(file)) {
      console.error(`O arquivo ${file} já existe. Escolha um arquivo novo. Nada foi lido.`)
      return 2
    }
  const connection = createDbConnection(options.databaseUrl, {
    max: 1,
    statementTimeoutMs: 120_000,
  })
  try {
    const { inventory, subjects } = await readCreationCutInventory(connection.db, {
      subjects: options.list !== null,
    })
    if (options.json) writePrivate(options.json, inventory)
    if (options.list)
      writePrivate(options.list, {
        version: inventory.version,
        database: inventory.database,
        takenAt: inventory.takenAt,
        subjects: subjects ?? [],
      })
    console.log(formatCreationCutInventorySummary(inventory, options))
    return 0
  } finally {
    await connection.close()
  }
}

process.exitCode = await main()
