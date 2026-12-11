import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dir, '../..')

for (const group of ['services', 'staging-services']) {
  for (const file of readdirSync(join(root, '.railway', group)).filter((name) =>
    name.endsWith('.json'),
  )) {
    const config = JSON.parse(readFileSync(join(root, '.railway', group, file), 'utf8'))
    const service = file.slice(0, -5)
    const entrypoint = `packages/${service}/src/index.ts`
    if (!existsSync(join(root, entrypoint)) || !config.deploy?.startCommand?.startsWith('bun '))
      continue
    test(`o servidor ${service} recebe sinais no mesmo processo do comando Railway`, () => {
      const command = config.deploy.startCommand.split(/\s+/)
      expect(command[0]).toBe('bun')
      expect(command[1]).not.toBe('run')
      expect(command.at(-1)).toBe(entrypoint)
      if (command.length > 2)
        expect(command).toEqual(['bun', 'scripts/release/start.mjs', entrypoint])
      const dockerfile = readFileSync(join(root, config.build.dockerfilePath), 'utf8')
      const declared = [...dockerfile.matchAll(/^CMD (\[.+\])$/gm)].at(-1)?.[1]
      if (!declared) throw new Error(`CMD ausente: ${service}`)
      expect(JSON.parse(declared)).toEqual(command)
    })
  }
}
