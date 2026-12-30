// O tsc do pacote ainda não cobre os módulos JS em migração. Procure nomes
// órfãos e escritas inválidas dentro dos módulos, inclusive nos ramos de UI.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const raiz = fileURLToPath(new URL('../src/aventura', import.meta.url))
const arquivos = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.js'))
  .map((f) => join(raiz, f))
const programa = ts.createProgram(arquivos, {
  allowJs: true,
  checkJs: true,
  noResolve: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  types: [],
  noEmit: true,
})
const codigos = new Set([
  2304, 2552, 2448, 2454, 2588, 2300, 2451, 2305, 2459, 18004, 2393, 2554, 2308,
])
const erros = []
for (const arquivo of arquivos) {
  const fonte = programa.getSourceFile(arquivo)
  if (!fonte) throw Error(arquivo)
  erros.push(
    ...programa.getSyntacticDiagnostics(fonte),
    ...programa.getSemanticDiagnostics(fonte).filter((d) => codigos.has(d.code)),
  )
}
if (erros.length) {
  console.error(
    ts.formatDiagnostics(erros, {
      getCurrentDirectory: () => process.cwd(),
      getNewLine: () => '\n',
      getCanonicalFileName: (n) => n,
    }),
  )
  process.exitCode = 1
}
