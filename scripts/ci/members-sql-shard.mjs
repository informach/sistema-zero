import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { membersSqlFiles, membersSqlShard } from './members-sql-selection.mjs'

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const files = membersSqlFiles(repository)
const selected = membersSqlShard(files, Number(process.argv[2]), 2)
console.log(`Members SQL: grupo ${process.argv[2]}/2, ${selected.length}/${files.length} arquivos.`)
const child = spawn(process.execPath, ['test', ...selected.map((file) => `./${file}`)], {
  cwd: resolve(repository, 'packages/members'),
  stdio: 'inherit',
  windowsHide: true,
})
child.once('error', () => {
  process.exitCode = 1
})
child.once('exit', (code) => {
  process.exitCode = code ?? 1
})
