import { spawnSync } from 'node:child_process'

/** Fresh processes preserve Blockly isolation; collect failures without approving any of them. */
export function runStudioTestGroups(groups, { cwd, execute = spawnSync, log = console.log }) {
  const failures = []
  for (const [name, paths] of groups) {
    log(`Studio tests: ${name} (${paths.length} files)`)
    const result = execute('bun', ['test', ...paths], { cwd, stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0)
      failures.push({ group: name, status: result.status, signal: result.signal ?? null })
  }
  if (failures.length) log(`Studio failed groups: ${JSON.stringify(failures)}`)
  return failures.length ? 1 : 0
}
