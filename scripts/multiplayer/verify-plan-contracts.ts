import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export async function verifyPlanContracts(): Promise<{
  tasks: number
  documents: number
  localLinks: number
  failures: string[]
}> {
  const workspace = resolve(import.meta.dir, '../..')
  const directory = resolve(workspace, 'docs/superpowers/plans/2026-11-29-multiplayer-completo')
  const files = [
    resolve(directory, '../2026-11-29-multiplayer-completo.md'),
    ...(await readdir(directory))
      .filter((name) => name.endsWith('.md'))
      .map((name) => resolve(directory, name)),
  ]
  const ids: number[] = []
  const failures: string[] = []
  let localLinks = 0
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    for (const match of text.matchAll(/^## MP-(\d{2})\s/gm)) ids.push(Number(match[1]))
    if ((text.match(/^```/gm)?.length ?? 0) % 2 !== 0) failures.push(`Cerca de código: ${file}`)
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1]?.split('#')[0]
      if (!target || /^[a-z]+:/i.test(target)) continue
      localLinks++
      if (!existsSync(resolve(dirname(file), target))) failures.push(`Referência local: ${target}`)
    }
  }
  for (let id = 1; id <= 64; id++) {
    if (ids.filter((item) => item === id).length !== 1)
      failures.push(`Tarefa duplicada/ausente: MP-${id}`)
  }
  const matrix = await readFile(resolve(directory, '09-matriz-de-cobertura.md'), 'utf8')
  const dependencies = new Map<number, number[]>()
  for (const row of matrix.matchAll(/^\| MP-(\d{2}) \|[^|]+\| ([^|]+)\| \[(?: |x)\][^|]*\|$/gm)) {
    const values: number[] = []
    for (const match of (row[2] ?? '').matchAll(/(\d{2})(?:-(\d{2}))?/g)) {
      for (let value = Number(match[1]); value <= Number(match[2] ?? match[1]); value++)
        values.push(value)
    }
    dependencies.set(Number(row[1]), values)
  }
  const visited = new Set<number>()
  const visiting = new Set<number>()
  const visit = (id: number) => {
    if (visiting.has(id)) {
      failures.push(`Ciclo em MP-${id}`)
      return
    }
    if (visited.has(id)) return
    visiting.add(id)
    for (const dependency of dependencies.get(id) ?? []) {
      if (!dependencies.has(dependency)) failures.push(`Dependência ausente: MP-${dependency}`)
      else visit(dependency)
    }
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of dependencies.keys()) visit(id)
  if (dependencies.size !== 64) failures.push('A matriz precisa das 64 tarefas.')
  return { tasks: ids.length, documents: files.length, localLinks, failures }
}

if (import.meta.main) {
  const result = await verifyPlanContracts()
  console.log(JSON.stringify(result, null, 2))
  if (result.failures.length > 0) process.exitCode = 1
}
