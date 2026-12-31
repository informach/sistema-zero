// O primeiro tsc verifica o pacote TS inteiro com strict e noUncheckedIndexedAccess.
// Aqui verificamos também o JavaScript em migração, com resolução dos módulos
// reais e todos os diagnósticos de sintaxe, de tipos inferidos e de nulidade.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const pacote = fileURLToPath(new URL('../', import.meta.url))
const raiz = join(pacote, 'src/aventura')
const arquivos = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.js'))
  .sort()
const lista = readFileSync(new URL('./migracao-aventura.txt', import.meta.url), 'utf8').trim()
if (
  arquivos
    .map((f) => f.replaceAll('\\', '/'))
    .sort()
    .join('\n') !== lista
)
  throw Error('Use TypeScript nos módulos novos. Remova da lista os módulos já migrados.')
const formatar = {
  getCurrentDirectory: () => pacote,
  getNewLine: () => '\n',
  getCanonicalFileName: (n) => n,
}
const config = ts.getParsedCommandLineOfConfigFile(
  join(pacote, 'tsconfig.json'),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(d) {
      throw Error(ts.formatDiagnostics([d], formatar))
    },
  },
)
if (!config || !config.options.strict || !config.options.noUncheckedIndexedAccess)
  throw Error('Mantenha a verificação estrita do pacote.')
const programa = ts.createProgram(
  [...arquivos.map((f) => join(raiz, f)), ...config.fileNames.filter((f) => f.endsWith('.d.ts'))],
  {
    ...config.options,
    checkJs: true,
    // Exceções restritas aos JS enumerados acima. A assinatura de cada módulo
    // migrado e todos os acessos em TS continuam sob o primeiro tsc.
    noImplicitAny: false,
    noUncheckedIndexedAccess: false,
  },
)
const erros = [
  ...config.errors,
  ...programa.getOptionsDiagnostics(),
  ...programa.getGlobalDiagnostics(),
]
for (const arquivo of arquivos) {
  const fonte = programa.getSourceFile(join(raiz, arquivo))
  if (!fonte || fonte.isDeclarationFile || /@ts-(?:nocheck|ignore|expect-error)/.test(fonte.text))
    throw Error('Módulo sem verificação completa: ' + arquivo)
  erros.push(...programa.getSyntacticDiagnostics(fonte), ...programa.getSemanticDiagnostics(fonte))
}
if (erros.length) {
  console.error(ts.formatDiagnostics(erros, formatar))
  process.exitCode = 1
} else console.log(arquivos.length, 'módulos JS da aventura conferidos com checkJs')
