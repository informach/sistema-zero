import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { qualifyRuntime } from '../../packages/multiplayer/src/qualification/runtime'

const report = await qualifyRuntime()
console.log(JSON.stringify(report, null, 2))
if (!report.success) process.exitCode = 1
else if (process.argv.includes('--write-lock')) {
  await writeFile(
    resolve(import.meta.dir, '../../packages/multiplayer/compatibility.lock.json'),
    `${JSON.stringify({ formatVersion: 1, ...report }, null, 2)}\n`,
  )
}
