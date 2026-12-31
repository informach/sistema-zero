// O tsc verifica o pacote inteiro. Impedir o retorno de exceções por arquivo.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { verificarFontes } from './fronteiras.mjs'

const pacote = fileURLToPath(new URL('../', import.meta.url))
const raiz = join(pacote, 'src/aventura')
const arquivos = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
const legado = arquivos.filter((f) => /\.[cm]?jsx?$/.test(f))
if (legado.length) throw Error('A Aventura exige TypeScript. Revise ' + legado.join(', '))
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
if (!config?.options.strict || !config.options.noUncheckedIndexedAccess)
  throw Error('Mantenha a verificação estrita do pacote.')
if (config.options.noImplicitAny === false || config.errors.length)
  throw Error('Confira os tipos implícitos e o tsconfig do pacote')
const verificados = new Set(config.fileNames)
const fontes = arquivos.filter((f) => /\.tsx?$/.test(f))
for (const arquivo of fontes) {
  const caminho = join(raiz, arquivo)
  if (
    !verificados.has(caminho) ||
    /@ts-(?:nocheck|ignore|expect-error)/.test(readFileSync(caminho, 'utf8'))
  )
    throw Error('Módulo fora da verificação estrita ' + arquivo)
}
console.log(fontes.length, 'módulos da Aventura sob verificação estrita')
verificarFontes(pacote, verificados)
