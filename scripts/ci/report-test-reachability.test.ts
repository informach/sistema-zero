import { afterEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { analyzeReachability, type ReachabilityScope } from './report-test-reachability'

const roots: string[] = []
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'sz-reachability-'))
  roots.push(root)
  const kids: ReachabilityScope = {
    name: 'kids',
    packageRoot: join(root, 'kids'),
    criticalFiles: ['gate.ts'],
  }
  const familia: ReachabilityScope = {
    name: 'familia',
    packageRoot: join(root, 'familia'),
    criticalFiles: ['gate.ts'],
  }
  function file(scope: ReachabilityScope, path: string, content = '') {
    const target = join(scope.packageRoot, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  for (const scope of [kids, familia]) {
    file(scope, 'src/gate.ts', 'export const gate = true')
    file(scope, 'tests/entry.test.ts', '')
  }
  return { kids, familia, file, scopes: [kids, familia] }
}
afterEach(() => {
  for (const root of roots.splice(0)) {
    expect(dirname(resolve(root))).toBe(resolve(tmpdir()))
    expect(basename(root).startsWith('sz-reachability-')).toBe(true)
    rmSync(root, { recursive: true, force: true })
  }
})

test('each application needs its own tests for its critical module', () => {
  const f = fixture()
  f.file(f.kids, 'tests/entry.test.ts', "import '../src/gate'")
  expect(analyzeReachability(f.kids, f.scopes).missingCritical).toEqual([])
  expect(analyzeReachability(f.familia, f.scopes).missingCritical).toEqual(['gate.ts'])
  f.file(f.familia, 'tests/entry.test.ts', "import '@/gate'")
  expect(analyzeReachability(f.familia, f.scopes).missingCritical).toEqual([])
})

test('an alias belongs to the application of the imported file, not the application being reported', () => {
  const f = fixture()
  f.file(f.kids, 'tests/entry.test.ts', "import '../../familia/src/view'")
  f.file(f.familia, 'src/view.ts', "import '@/gate'")
  expect(analyzeReachability(f.kids, f.scopes).missingCritical).toEqual(['gate.ts'])
})

test('critical files that disappeared stay failures; dotted modules and directory indexes resolve', () => {
  const f = fixture()
  f.file(f.kids, 'src/gate.ts', "export * from './name.client'; export * from './folder'")
  f.file(f.kids, 'src/name.client.ts', 'export const name = true')
  f.file(f.kids, 'src/folder/index.ts', 'export const folder = true')
  f.file(f.kids, 'tests/entry.test.ts', "import '@/gate'")
  const result = analyzeReachability(
    { ...f.kids, criticalFiles: ['gate.ts', 'missing.ts'] },
    f.scopes,
  )
  expect(result.missingCritical).toEqual(['missing.ts'])
  expect(result.reachedCount).toBe(3)
})

test('o módulo compartilhado exige import pelo aplicativo e um arquivo presente', () => {
  const f = fixture()
  const sharedCriticalFiles = ['components/creator/stage.tsx']
  const kids = { ...f.kids, criticalFiles: [], sharedCriticalFiles }
  const shared = { ...kids, packageRoot: join(kids.packageRoot, '../member-shell') }
  f.file(shared, 'src/components/creator/stage.tsx', 'export const Stage = true')
  const entry = "import '@sistemazero/member-shell/components/creator/stage'"
  f.file(f.familia, 'tests/entry.test.ts', entry)
  expect(analyzeReachability(kids, f.scopes).missingCritical).toHaveLength(1)
  f.file(kids, 'tests/entry.test.ts', entry)
  const result = analyzeReachability(kids, f.scopes)
  expect(result.missingCritical).toEqual([])
  expect(result.reachedCount).toBe(0)
  expect(
    analyzeReachability({ ...kids, sharedCriticalFiles: ['components/creator/gone.tsx'] }, f.scopes)
      .missingCritical,
  ).toHaveLength(1)
})
