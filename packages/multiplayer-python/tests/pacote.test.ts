/**
 * MP-49: o conteúdo do pacote local, sem Python (roda em toda suíte de pacotes). As provas com o
 * CPython, o wasmtime e os motores de verdade estão em `scripts/testar-nativo.ts` e no
 * `scripts/test-local-multiplayer.ts` (job `multiplayer-pacote-local`, Windows/macOS/Linux).
 */
import { expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import {
  currentRelease,
  dependencyList,
  licensesText,
  localPackageVersion,
  readLock,
} from '../../../scripts/multiplayer/sdk-release-deps'

const raiz = join(import.meta.dir, '../../..')
const pacote = join(import.meta.dir, '../pacote')

function arquivos(pasta: string): string[] {
  return readdirSync(pasta)
    .filter((nome) => nome !== '__pycache__')
    .flatMap((nome) => {
      const caminho = join(pasta, nome)
      return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho]
    })
}

const LICENCAS = join('sistemazero_multiplayer', 'LICENCAS.txt')

test('os arquivos do pacote são texto LF, sem endereço nenhum', () => {
  const lista = arquivos(pacote)
  expect(lista.length).toBeGreaterThan(15)
  for (const caminho of lista) {
    const texto = readFileSync(caminho, 'utf8')
    const nome = relative(pacote, caminho)
    expect({ nome, crlf: texto.includes('\r') }).toEqual({ nome, crlf: false })
    expect({ nome, fim: texto.endsWith('\n') }).toEqual({ nome, fim: true })
    // As licenças de terceiros citam os endereços das próprias licenças: o arquivo é conferido
    // inteiro contra o gerado do lock (abaixo) e nunca tem endereço da plataforma.
    if (nome === LICENCAS) {
      expect(/sistemazero\.com|railway|workers\.dev/i.test(texto)).toBe(false)
      continue
    }
    expect({ nome, url: /:\/\//.test(texto) }).toEqual({ nome, url: false })
  }
})

test('MP-53: versão, dependências e licenças são as do lançamento atual e do mesmo lock', () => {
  const lancamento = currentRelease().manifest
  const lock = readLock()
  const ler = (nome: string) => readFileSync(join(pacote, 'sistemazero_multiplayer', nome), 'utf8')
  const versao = JSON.parse(ler('versao.json'))
  expect(versao).toEqual(localPackageVersion(lancamento))
  expect(versao.python.qualificados).toContain(versao.python.minimo)
  expect(JSON.parse(ler('DEPENDENCIAS.json'))).toEqual(
    JSON.parse(JSON.stringify(dependencyList(lancamento, lock, { python: true }))),
  )
  expect(ler('LICENCAS.txt')).toBe(licensesText(lancamento, lock, { python: true }))
  const protocolo = ler('protocolo.py')
  expect(/^VERSAO = (\d+)$/m.exec(protocolo)?.[1]).toBe(String(lancamento.localProtocolVersion))
  const aceitas = /^VERSOES_ACEITAS = frozenset\(\(([^)]*)\)\)$/m.exec(protocolo)?.[1]
  expect(
    aceitas
      ?.split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map(Number)
      .sort(),
  ).toEqual([...lancamento.acceptedProtocolVersions.local].sort())
})

test('o sz e os contratos são cópias exatas dos da plataforma (gerar.ts)', () => {
  const copias: [string, string][] = [
    [
      'packages/studio/src/runtime/python/multiplayer/authoring.py',
      'sistemazero_multiplayer/autoria.py',
    ],
    [
      'packages/multiplayer-sim/python/bindings_generated.py',
      'sistemazero_multiplayer/contratos.py',
    ],
    ['packages/multiplayer-sim/python/wire.py', 'sistemazero_multiplayer/wire.py'],
  ]
  for (const [origem, copia] of copias)
    expect(readFileSync(join(pacote, copia), 'utf8')).toBe(
      readFileSync(join(raiz, origem), 'utf8').replace(/\r\n/g, '\n'),
    )
})

test('o wasmtime e os hashes são os da qualificação de paridade do kernel', () => {
  const paridade = readFileSync(
    join(raiz, 'packages/multiplayer-sim/python/requirements-parity.txt'),
    'utf8',
  ).replace(/\r\n/g, '\n')
  const requisitos = readFileSync(join(pacote, 'requisitos-multiplayer.txt'), 'utf8')
  expect(requisitos.endsWith(paridade)).toBe(true)
  expect(requisitos).toContain('wasmtime==51.0.0')
})

test('o jogador só manda as mensagens do jogo, com os nomes da sala online', () => {
  const protocolo = readFileSync(join(pacote, 'sistemazero_multiplayer/protocolo.py'), 'utf8')
  const tipos = /TIPOS_DO_JOGADOR = frozenset\(\(([^)]*)\)\)/.exec(protocolo)?.[1]
  expect(tipos?.split(',').map((tipo) => tipo.trim().replace(/'/g, ''))).toEqual([
    'oi',
    ROOM_CLIENT_MESSAGES.input,
    ROOM_CLIENT_MESSAGES.command,
    ROOM_CLIENT_MESSAGES.leave,
  ])
})
