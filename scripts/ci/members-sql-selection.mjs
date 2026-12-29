import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Seleção do CI canônico: nenhum catálogo paralelo de provas SQL. */
export function membersSqlFiles(repository) {
  const workflow = Bun.YAML.parse(
    readFileSync(join(repository, '.github/workflows/ci.yml'), 'utf8'),
  )
  const step = workflow.jobs['ci-banco'].steps.find(
    (entry) => entry.name === 'Testes DB members (Postgres real)',
  )
  assert(step && typeof step.run === 'string', 'Contrato SQL canônico ausente.')
  const commands = step.run.split('\n').filter((line) => line.startsWith('bun test tests/db '))
  assert.equal(commands.length, 1, 'Conferir uma única seleção canônica do Members.')
  const selectors = commands[0].split(/\s+/).slice(2)
  const packageRoot = join(repository, 'packages/members')
  const files = []
  function visit(path) {
    if (statSync(path).isDirectory()) {
      for (const name of readdirSync(path).sort()) visit(join(path, name))
    } else if (/(?:[._](?:test|spec))\.[cm]?[jt]sx?$/.test(path)) {
      files.push(relative(packageRoot, path).replaceAll('\\', '/'))
    }
  }
  for (const selector of selectors) {
    assert(/^tests\/[a-zA-Z0-9_./-]+$/.test(selector) && !selector.includes('..'))
    visit(join(packageRoot, selector))
  }
  assert(files.length > 0, 'A seleção SQL não pode ficar vazia.')
  assert.equal(new Set(files).size, files.length, 'Seletores SQL canônicos sobrepostos.')
  return files
}

export function membersSqlShard(files, shard, total) {
  assert(Number.isInteger(total) && total > 0 && total <= files.length)
  assert(Number.isInteger(shard) && shard >= 0 && shard < total)
  return files.filter((_file, index) => index % total === shard)
}
