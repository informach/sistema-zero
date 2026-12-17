import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = (name) => readFile(new URL(name, import.meta.url), 'utf8')

export async function familyAuthorshipSql(batch) {
  const candidates = await read('./family-authorship.sql')
  if (!batch) {
    return [
      "begin read only; set local statement_timeout='15s';",
      candidates,
      await read('./family-authorship-audit.sql'),
      'rollback;',
    ].join('\n')
  }
  assert(Number.isSafeInteger(batch.count) && batch.count > 0 && batch.count <= 100)
  assert(/^[0-9a-f]{64}$/.test(batch.digest))
  const write = (await read('./family-authorship-apply.sql'))
    .replace('__COUNT__', String(batch.count))
    .replace('__DIGEST__', batch.digest)
  return [
    "begin isolation level serializable; set local lock_timeout='2s'; set local statement_timeout='15s';",
    'create temporary table mural_batch on commit drop as',
    candidates,
    'select candidates.*, batch.digest from candidates cross join batch;',
    write,
    'commit;',
  ].join('\n')
}
