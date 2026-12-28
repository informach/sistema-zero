import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export type ReachabilityScope = {
  name: string
  packageRoot: string
  criticalFiles: readonly string[]
  sharedCriticalFiles?: readonly string[]
}

const repositoryRoot = resolve(import.meta.dir, '../..')
export const memberScopes: readonly ReachabilityScope[] = [
  {
    name: 'kids',
    sharedCriticalFiles: [
      'components/creator/console-controls.tsx',
      'components/creator/public-stage.tsx',
      'components/creator/use-pensa-mission-session.tsx',
    ],
    packageRoot: join(repositoryRoot, 'packages/community-kids'),
    criticalFiles: [
      'components/kids/recados/conversa.tsx',
      'components/kids/kids-space-view-client.tsx',
      'components/kids/mural/jogo.tsx',
      'components/kids/clube/conversa.tsx',
      'components/kids/public-player.tsx',
      'components/kids/room/room-builder.tsx',
      'lib/gamepad-visibility.ts',
      'lib/stage-fit.ts',
      'lib/guide.ts',
      'lib/lesson-block-content.ts',
      'lib/pensa-capabilities.ts',
      'lib/study-access-client.ts',
      'lib/entry-destination.ts',
    ],
  },
  {
    name: 'familia',
    packageRoot: join(repositoryRoot, 'packages/familia'),
    criticalFiles: [
      'components/familia/crianca/crianca-pagina.tsx',
      'server/crianca.ts',
      'app/(app)/minha-familia/parents-client.tsx',
      'server/family-access.ts',
    ],
  },
]

function collectFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name)
    return entry.isDirectory() ? collectFiles(path) : [path]
  })
}

function within(root: string, file: string) {
  const path = relative(root, file)
  return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
}

const shellPrefix = '@sistemazero/member-shell/components/'
const shellSource = (scope: ReachabilityScope) => resolve(scope.packageRoot, '../member-shell/src')

function resolveImport(fromFile: string, specifier: string, scopes: readonly ReachabilityScope[]) {
  const owner = scopes.find((scope) => within(scope.packageRoot, fromFile))
  const base =
    owner && specifier.startsWith(shellPrefix)
      ? join(shellSource(owner), 'components', specifier.slice(shellPrefix.length))
      : specifier.startsWith('@/')
        ? owner && join(owner.packageRoot, 'src', specifier.slice(2))
        : specifier.startsWith('.')
          ? resolve(dirname(fromFile), specifier)
          : null
  if (!base) return null
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
  return (
    candidates.find((candidate) => {
      try {
        return statSync(candidate).isFile()
      } catch (error) {
        if (
          error instanceof Error &&
          'code' in error &&
          typeof error.code === 'string' &&
          ['ENOENT', 'ENOTDIR'].includes(error.code)
        )
          return false
        throw error
      }
    }) ?? null
  )
}

function importsOf(file: string, scopes: readonly ReachabilityScope[]) {
  const source = readFileSync(file, 'utf8')
  const specifiers = new Set<string>()
  const patterns = [
    /(?:import|export)\s+(?:type\s+)?(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const pattern of patterns)
    for (const match of source.matchAll(pattern)) if (match[1]) specifiers.add(match[1])
  return [...specifiers]
    .map((specifier) => resolveImport(file, specifier, scopes))
    .filter((file): file is string => file !== null)
}

/** Static imports only; this is not executed-line coverage or proof of Auth/SQL integration. */
export function analyzeReachability(
  scope: ReachabilityScope,
  scopes: readonly ReachabilityScope[] = [scope],
) {
  const sourceRoot = join(scope.packageRoot, 'src')
  const sourceFiles = collectFiles(sourceRoot).filter((file) => /(?<!\.d)\.tsx?$/.test(file))
  const sourceSet = new Set(sourceFiles.map((file) => resolve(file)))
  const queue = collectFiles(join(scope.packageRoot, 'tests')).filter((file) =>
    /\.test\.tsx?$/.test(file),
  )
  const visited = new Set<string>()
  while (queue.length) {
    const file = queue.pop()
    if (!file) continue
    const absolute = resolve(file)
    if (visited.has(absolute)) continue
    visited.add(absolute)
    queue.push(...importsOf(absolute, scopes))
  }
  const reached = new Set([...visited].filter((file) => sourceSet.has(file)))
  return {
    name: scope.name,
    sourceCount: sourceFiles.length,
    reachedCount: reached.size,
    // O teste precisa partir deste aplicativo mesmo quando a implementação virou compartilhada.
    // O denominador de alcance local continua contando apenas o src do próprio aplicativo.
    missingCritical: [
      ...scope.criticalFiles.filter((file) => !reached.has(resolve(sourceRoot, file))),
      ...(scope.sharedCriticalFiles ?? [])
        .filter((file) => !visited.has(resolve(shellSource(scope), file)))
        .map((file) => `@sistemazero/member-shell/${file}`),
    ],
  }
}

if (import.meta.main) {
  const requested = process.argv.slice(2)
  if (requested.some((name) => !memberScopes.some((scope) => scope.name === name)))
    throw new Error('Aplicativo desconhecido; use kids ou familia, ou nenhum argumento para ambos.')
  const scopes = requested.length
    ? memberScopes.filter((scope) => requested.includes(scope.name))
    : memberScopes
  for (const scope of scopes) {
    const result = analyzeReachability(scope, memberScopes)
    const percent = result.sourceCount ? (result.reachedCount / result.sourceCount) * 100 : 0
    console.log(
      `${result.name}: alcance estático ${result.reachedCount}/${result.sourceCount} módulos (${percent.toFixed(1)}%).`,
    )
    console.log(
      'Grafo de imports; não é cobertura de linhas. Módulos ainda não alcançados:',
      result.sourceCount - result.reachedCount,
    )
    if (result.missingCritical.length) {
      console.error(`${scope.name}: módulos críticos fora do alcance dos testes:`)
      for (const file of result.missingCritical)
        console.error(file.startsWith('@') ? `- ${file}` : `- ${scope.name}/src/${file}`)
      process.exitCode = 1
    } else console.log(`${scope.name}: todos os módulos críticos declarados estão alcançados.`)
  }
}
