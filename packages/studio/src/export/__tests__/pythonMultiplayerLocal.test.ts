/**
 * MP-49: o pacote local do "Baixar fonte" Python com Multiplayer. A porta de teste entrega regras
 * validadas pelo Core (sem compilar) e o kernel versionado; a compilação real e os motores de
 * verdade são provados no `scripts/test-local-multiplayer.ts` (CI, Windows/macOS/Linux).
 */
import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_HASH,
} from '@sistemazero/multiplayer-sim/committed-kernel'
import { pgzeroRules } from '../../official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { PYTHON_MULTIPLAYER_LIMITS } from '../../runtime/python/multiplayer/backend'
import { documentFixture } from '../../state/fixtures/projectDocuments'
import { MULTIPLAYER_PYTHON_PACKAGE_FILES } from '../multiplayerPythonPackage.generated'
import type { PythonMultiplayerExportPort } from '../pythonMultiplayerLocal'
import { buildPythonSourceFiles } from '../pythonSource'

const KERNEL = new Uint8Array(
  readFileSync(
    new URL(`../../../../multiplayer-sim/kernel/${COMMITTED_KERNEL_FILE}`, import.meta.url),
  ),
)
const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
const text = (bytes: unknown) =>
  typeof bytes === 'string' ? bytes : new TextDecoder().decode(bytes as Uint8Array)

const SOURCE = `sz.rules.configure({})
import pgzrun

nave = Actor("nave")
sz.bind_player(nave, sz.my_player())
pgzrun.go()
`

function project(multiplayer: boolean, engine = 'python-pgzero') {
  const raw = documentFixture('python', 'classic')
  if (raw.programmingLanguage !== 'python' || raw.kind !== 'classic') throw new Error('fixture')
  raw.assets = []
  raw.files = { 'main.py': SOURCE, 'ajuda.py': 'VALOR = 1\n' }
  raw.installedExtensions = [
    { id: engine, version: '1.0.0', installedAt: raw.createdAt },
    ...(multiplayer ? [{ id: 'multiplayer', version: '1.0.0', installedAt: raw.createdAt }] : []),
  ]
  return raw
}

const rules = (() => {
  const checked = validateRules(pgzeroRules('cooperative'))
  if (!checked.ok) throw new Error('fixture')
  return checked.value
})()
const rulesHash = sha(canonicalRulesBytes(rules))

function port(calls: string[] = []): PythonMultiplayerExportPort {
  return {
    async compile(raw) {
      calls.push(`compile:${(raw as { id: string }).id}`)
      return { engineId: 'python-pgzero', rules, rulesHash }
    },
    async kernel() {
      calls.push('kernel')
      return { bytes: KERNEL, hash: COMMITTED_KERNEL_HASH }
    },
  }
}

test('download sem Multiplayer: a porta nunca é chamada e nada do pacote local entra', async () => {
  const calls: string[] = []
  const without = await buildPythonSourceFiles(project(false))
  const offered = await buildPythonSourceFiles(project(false), null, {
    multiplayer: async () => port(calls),
  })
  expect(calls).toEqual([])
  expect(Object.keys(offered.files).sort()).toEqual(Object.keys(without.files).sort())
  for (const [path, content] of Object.entries(without.files))
    expect(text(offered.files[path])).toBe(text(content))
  expect(offered.warnings).toEqual(without.warnings)
  const paths = Object.keys(offered.files)
  expect(
    paths.some((path) => /sistemazero_multiplayer|jogar_em_rede|servidor_da_sala/.test(path)),
  ).toBe(false)
  expect(text(offered.files['LEIA-ME-Sistema-Zero.txt'])).not.toContain('rede de casa')
})

test('com Multiplayer: a biblioteca, o kernel qualificado, as regras e o hash de cada .py', async () => {
  const calls: string[] = []
  const { files, warnings } = await buildPythonSourceFiles(project(true), null, {
    multiplayer: async () => port(calls),
  })
  expect(calls).toEqual(['compile:python-classic', 'kernel'])
  for (const [path, content] of Object.entries(MULTIPLAYER_PYTHON_PACKAGE_FILES))
    expect(text(files[path])).toBe(content)
  const kernel = files[`sistemazero_multiplayer/kernel/${COMMITTED_KERNEL_FILE}`] as Uint8Array
  expect(sha(kernel)).toBe(COMMITTED_KERNEL_HASH)
  const game = JSON.parse(text(files['sistemazero_multiplayer/partida.json']))
  expect(game.formato).toBe(1)
  expect(game.motor).toBe('python-pgzero')
  expect(game.entrada).toBe('main.py')
  expect(game.kernel).toEqual({ sha256: COMMITTED_KERNEL_HASH })
  expect(game.regras.sha256).toBe(rulesHash)
  expect(sha(game.regras.texto)).toBe(rulesHash)
  expect(game.minimoDeJogadores).toBe(2)
  expect(game.apresentacao.unitsPerKernelUnit).toBe(32)
  expect(game.apresentacao.verticalAxis).toBe('y-down')
  expect(game.apresentacao.channels.move).toBe('movement')
  expect(game.apresentacao.channels.turbo).toBe('command')
  // Cada .py do zip (da criança e os que a exportação acrescenta), menos a própria biblioteca.
  const python = Object.keys(files)
    .filter((path) => path.endsWith('.py') && !(path in MULTIPLAYER_PYTHON_PACKAGE_FILES))
    .sort()
  expect(game.fontes.map((item: { caminho: string }) => item.caminho)).toEqual(python)
  for (const item of game.fontes as { caminho: string; sha256: string }[])
    expect(item.sha256).toBe(sha(text(files[item.caminho])))
  expect(python).toContain('main.py')
  expect(python).toContain('ajuda.py')
  const readme = text(files['LEIA-ME-Sistema-Zero.txt'])
  expect(readme).toContain('python -m pip install --require-hashes -r requisitos-multiplayer.txt')
  expect(readme).toContain('python servidor_da_sala.py')
  expect(readme).toContain('python jogar_em_rede.py 192.168.0.12:47900')
  expect(readme).toContain('A sala já tem quatro pessoas')
  const manifest = JSON.parse(text(files['.sistemazero/export-manifest.json']))
  expect(manifest.multiplayerLocal).toEqual({
    engine: 'python-pgzero',
    kernelSha256: COMMITTED_KERNEL_HASH,
    rulesSha256: rulesHash,
    minimumPlayers: 2,
    maximumPlayers: 4,
    requirementsPath: 'requisitos-multiplayer.txt',
    server: 'servidor_da_sala.py',
    launcher: 'jogar_em_rede.py',
    network: 'home-lan-only',
  })
  expect(manifest.generatedFiles).toContain('sistemazero_multiplayer/partida.json')
  expect(warnings.some((warning) => warning.includes('rede de casa'))).toBe(false)
})

test('nenhum endereço da plataforma, credencial ou segredo no zip com Multiplayer', async () => {
  const { files } = await buildPythonSourceFiles(project(true), null, {
    multiplayer: async () => port(),
  })
  const forbidden = [
    /:\/\//,
    /sistemazero\.com/i,
    /railway/i,
    /workers\.dev/i,
    /cloudflare/i,
    /x-internal-token|x-auth-|x-mp-upgrade/i,
    /INTERNAL_API_TOKEN|MP_JOURNAL_KEYS|MP_[A-Z_]*SECRET|R2_[A-Z_]+|DATABASE_URL/,
    /\bBearer\s/,
    /-----BEGIN/,
    /upgradeTicket|ticket=/,
  ]
  const licenses = 'sistemazero_multiplayer/LICENCAS.txt'
  // As licenças de terceiros do kernel (MP-53) citam os endereços das próprias licenças: o arquivo
  // precisa ser EXATAMENTE o gerado do lock (nada além dos textos de licença) e passa por todas as
  // outras regras.
  expect(text(files[licenses])).toBe(MULTIPLAYER_PYTHON_PACKAGE_FILES[licenses]!)
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith('.wasm') || path.endsWith('.png')) continue
    const body = text(content)
    for (const pattern of path === licenses ? forbidden.slice(1) : forbidden)
      expect({ path, found: pattern.test(body) ? pattern.source : null }).toEqual({
        path,
        found: null,
      })
    // Sequências longas com cara de chave (maiúsculas, minúsculas e dígitos misturados): nenhuma.
    // Os hashes SHA-256 conferidos são hexadecimais minúsculos e não entram nessa conta.
    for (const match of body.matchAll(/[A-Za-z0-9+/_-]{32,}/g)) {
      const value = match[0]
      if (/[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value))
        expect({ path, value }).toEqual({ path, value: '(nenhuma chave)' })
    }
  }
})

test('sem a porta do editor ou no Pro: a fonte sai e o aviso diz por que o pacote não entrou', async () => {
  const without = await buildPythonSourceFiles(project(true))
  expect(
    Object.keys(without.files).some((path) => path.startsWith('sistemazero_multiplayer/')),
  ).toBe(false)
  expect(
    without.warnings.some((warning) => warning.includes('rede de casa não foi incluído')),
  ).toBe(true)
  expect(text(without.files['main.py'])).toBe(SOURCE)
})

test('um arquivo da criança com o nome de uma peça do pacote é preservado e o pacote não entra', async () => {
  const raw = project(true)
  raw.files['jogar_em_rede.py'] = 'print("meu")\n'
  const calls: string[] = []
  const { files, warnings } = await buildPythonSourceFiles(raw, null, {
    multiplayer: async () => port(calls),
  })
  expect(text(files['jogar_em_rede.py'])).toBe('print("meu")\n')
  expect(files['sistemazero_multiplayer/partida.json']).toBeUndefined()
  expect(calls).toEqual([])
  expect(warnings.some((warning) => warning.includes('Renomeie'))).toBe(true)
})

test('um kernel diferente do qualificado não entra no zip', async () => {
  const altered = Uint8Array.from(KERNEL)
  altered[100] = (altered[100]! + 1) % 256
  const { files, warnings } = await buildPythonSourceFiles(project(true), null, {
    multiplayer: async () => ({
      ...port(),
      async kernel() {
        return { bytes: altered, hash: COMMITTED_KERNEL_HASH }
      },
    }),
  })
  expect(Object.keys(files).some((path) => path.endsWith('.wasm'))).toBe(false)
  expect(warnings.some((warning) => warning.includes('kernel qualificado'))).toBe(true)
})

test('os limites do sz do pacote são os do navegador', () => {
  const limits = MULTIPLAYER_PYTHON_PACKAGE_FILES['sistemazero_multiplayer/limites.py']!
  for (const [key, value] of Object.entries(PYTHON_MULTIPLAYER_LIMITS))
    expect(limits).toContain(`    '${key}': ${value},`)
})

test('MP-53: o zip leva a versão do lançamento, as dependências e as licenças do mesmo lock', async () => {
  const { files } = await buildPythonSourceFiles(project(true), null, {
    multiplayer: async () => port(),
  })
  const version = JSON.parse(text(files['sistemazero_multiplayer/versao.json'])) as {
    versao: string
    kernel: string
    python: { minimo: string; qualificados: string[] }
  }
  const game = JSON.parse(text(files['sistemazero_multiplayer/partida.json'])) as {
    kernel: { sha256: string }
  }
  expect(version.kernel).toBe(COMMITTED_KERNEL_HASH)
  expect(game.kernel.sha256).toBe(version.kernel)
  expect(version.python.qualificados).toContain(version.python.minimo)
  const dependencies = JSON.parse(text(files['sistemazero_multiplayer/DEPENDENCIAS.json'])) as {
    lancamento: string
    kernel: { sha256: string; crates: { name: string; license: string }[] }
    python: { name: string; version: string }[]
  }
  expect(dependencies.lancamento).toBe(version.versao)
  expect(dependencies.kernel.sha256).toBe(COMMITTED_KERNEL_HASH)
  expect(dependencies.kernel.crates.some((crate) => crate.name === 'rapier3d')).toBe(true)
  expect(dependencies.python.map((item) => `${item.name} ${item.version}`)).toEqual([
    'wasmtime 51.0.0',
  ])
  const licenses = text(files['sistemazero_multiplayer/LICENCAS.txt'])
  for (const crate of dependencies.kernel.crates) expect(licenses).toContain(`- ${crate.name} `)
  expect(licenses).toContain('Apache License')
})
