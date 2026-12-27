import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { MULTIPLAYER_ERRORS } from '@sistemazero/core/multiplayer'
import { ADMIN_REPORT_REASONS } from '@sistemazero/core/multiplayer/admin-rooms'
import { HOSTING_DENIAL_REASONS } from '@sistemazero/core/multiplayer/hosting-decision'
import { ADMISSION_REFUSAL_REASONS } from '@sistemazero/core/multiplayer/invitation'
import { PROFILE_REVOCATION_REASONS } from '@sistemazero/core/multiplayer/profile-revocation'
import { PUBLICATION_WITHDRAWAL_REASONS } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { ROOM_CLOSE_REASONS } from '@sistemazero/core/multiplayer/room-close-reasons'
import { SCHOOL_ROOM_LOG_REASONS } from '@sistemazero/core/multiplayer/school-rooms'
import {
  GATEWAY_CLOSE_CODES,
  ROOM_CLOSE_CODES,
} from '@sistemazero/multiplayer-client/room-protocol'

/**
 * MP-63: os runbooks do Multiplayer (`docs/operacao/multiplayer/`) acompanham o contrato. Cada
 * motivo de encerramento ou recusa vem da FONTE (Core e protocolo do socket), nunca de uma lista
 * copiada aqui: motivo novo sem linha no índice reprova, e linha de motivo que sumiu também.
 */
const ROOT = resolve(import.meta.dir, '../../../..')
const DOCS = join(ROOT, 'docs/operacao/multiplayer')
const RUNBOOKS = ['incidentes', 'suporte', 'rotacao-chaves', 'atualizacoes', 'exclusao'].map(
  (name) => join(DOCS, `${name}.md`),
)
const read = (path: string) => readFileSync(path, 'utf8')

/** Todos os motivos, por família, das listas reais. */
function expectedReasons(): string[] {
  const socketCodes = new Set<number>([
    ...Object.values(ROOM_CLOSE_CODES),
    ...Object.values(GATEWAY_CLOSE_CODES),
  ])
  return [
    ...Object.keys(MULTIPLAYER_ERRORS).map((code) => `erro:${code}`),
    ...ROOM_CLOSE_REASONS.map((reason) => `sala:${reason}`),
    ...HOSTING_DENIAL_REASONS.map((reason) => `hospedagem:${reason}`),
    ...ADMISSION_REFUSAL_REASONS.map((reason) => `entrada:${reason}`),
    ...PROFILE_REVOCATION_REASONS.map((reason) => `aviso:${reason}`),
    ...PUBLICATION_WITHDRAWAL_REASONS.map((reason) => `retirada:${reason}`),
    ...SCHOOL_ROOM_LOG_REASONS.map((reason) => `escola:${reason}`),
    ...ADMIN_REPORT_REASONS.map((reason) => `denuncia:${reason}`),
    ...[...socketCodes].map((code) => `socket:${code}`),
  ].sort()
}

interface RunbookEntry {
  operatorAction: string
  userCopy: string
}

/** O "Índice dos motivos" de `incidentes.md`: uma linha de tabela por motivo. */
function runbookIndex(): Record<string, RunbookEntry> {
  const text = read(join(DOCS, 'incidentes.md'))
  const start = text.indexOf('<!-- indice-dos-motivos:inicio -->')
  const end = text.indexOf('<!-- indice-dos-motivos:fim -->')
  if (start < 0 || end < start) return {}
  const index: Record<string, RunbookEntry> = {}
  for (const line of text.slice(start, end).split('\n')) {
    const match = /^\| `([a-z]+:[A-Za-z0-9_.-]+)` \| (.+) \| (.+) \|$/.exec(line.trim())
    if (!match) continue
    const [, reason, operatorAction, userCopy] = match as unknown as [
      string,
      string,
      string,
      string,
    ]
    if (index[reason]) throw new Error(`motivo repetido no índice: ${reason}`)
    index[reason] = { operatorAction: operatorAction.trim(), userCopy: userCopy.trim() }
  }
  return index
}

/** As frases de tela citadas: `caminho`: "frase" (a frase existe no arquivo, como está). */
function cited(userCopy: string) {
  const core = [...userCopy.matchAll(/Core `([A-Z_]+)`/g)].map((m) => m[1] as string)
  const screens = [...userCopy.matchAll(/`([\w@./[\]()-]+\.(?:ts|tsx))`: "([^"]+)"/g)].map((m) => ({
    path: m[1] as string,
    phrase: m[2] as string,
  }))
  return { core, screens }
}

describe('MP-63: todo motivo de encerramento tem orientação operacional e de usuário', () => {
  test('o índice cobre exatamente os motivos do Core e do protocolo do socket', () => {
    const index = runbookIndex()
    expect(Object.keys(index).sort()).toEqual(expectedReasons())
  })

  test('cada motivo diz o que a operação faz e o que a pessoa vê, com texto que existe', () => {
    const index = runbookIndex()
    for (const reason of expectedReasons()) {
      const entry = index[reason]
      const { core, screens } = cited(entry?.userCopy ?? '')
      // Texto para a pessoa: do contrato do Core ou da tela de verdade, nunca inventado aqui.
      expect({
        reason,
        operatorAction: (entry?.operatorAction.length ?? 0) > 20,
        userCopy: core.length + screens.length > 0,
      }).toEqual({ reason, operatorAction: true, userCopy: true })
      for (const code of core) {
        const definition = MULTIPLAYER_ERRORS[code as keyof typeof MULTIPLAYER_ERRORS]
        expect(definition?.child).toBeTruthy()
        expect(definition?.guardian).toBeTruthy()
      }
      for (const { path, phrase } of screens) {
        const file = join(ROOT, path)
        expect({
          reason,
          path,
          phrase,
          found: existsSync(file) && read(file).includes(phrase),
        }).toEqual({ reason, path, phrase, found: true })
      }
    }
  })

  test('o texto do contrato para a criança e o responsável segue a régua da linguagem', () => {
    for (const definition of Object.values(MULTIPLAYER_ERRORS))
      for (const text of [definition.child, definition.guardian, definition.operator]) {
        expect(text.includes('—')).toBe(false)
        expect(/\bpais\b/i.test(text)).toBe(false)
      }
  })
})

describe('MP-63: links, arquivos e comandos citados nos runbooks existem', () => {
  const scripts = (packageDir: string) =>
    Object.keys(
      (JSON.parse(read(join(ROOT, packageDir, 'package.json'))) as { scripts?: object }).scripts ??
        {},
    )
  const packageByName = (name: string) => {
    const dir = `packages/${name.replace('@sistemazero/', '')}`
    expect(existsSync(join(ROOT, dir, 'package.json'))).toBe(true)
    return dir
  }

  test('os cinco runbooks existem', () => {
    for (const path of RUNBOOKS) expect(existsSync(path)).toBe(true)
  })

  test('links relativos apontam para arquivos do repositório', () => {
    for (const path of RUNBOOKS) {
      for (const match of read(path).matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = (match[1] as string).split('#')[0] as string
        if (!target || /^[a-z]+:/.test(target)) continue
        expect({ doc: path, target, exists: existsSync(resolve(dirname(path), target)) }).toEqual({
          doc: path,
          target,
          exists: true,
        })
      }
    }
  })

  test('caminhos em código existem', () => {
    for (const path of RUNBOOKS) {
      for (const match of read(path).matchAll(
        /`((?:packages|scripts|docs|\.github|\.railway)\/[^`\s]+)`/g,
      )) {
        const target = (match[1] as string).replace(/[#:].*$/, '')
        if (/[<>*{}]/.test(target)) continue
        expect({ doc: path, target, exists: existsSync(join(ROOT, target)) }).toEqual({
          doc: path,
          target,
          exists: true,
        })
      }
    }
  })

  test('scripts e workflows dos comandos existem', () => {
    for (const path of RUNBOOKS) {
      const text = read(path)
      for (const m of text.matchAll(/bun run --cwd (packages\/[\w-]+) ([\w:-]+)/g))
        expect({ command: m[0], ok: scripts(m[1] as string).includes(m[2] as string) }).toEqual({
          command: m[0],
          ok: true,
        })
      for (const m of text.matchAll(/bun run --filter (@sistemazero\/[\w-]+) ([\w:-]+)/g))
        expect({
          command: m[0],
          ok: scripts(packageByName(m[1] as string)).includes(m[2] as string),
        }).toEqual({ command: m[0], ok: true })
      for (const m of text.matchAll(
        /\bbun (?:--no-env-file )?((?:scripts|packages)\/[\w./-]+\.ts)/g,
      ))
        expect({ command: m[0], exists: existsSync(join(ROOT, m[1] as string)) }).toEqual({
          command: m[0],
          exists: true,
        })
      for (const m of text.matchAll(/gh workflow run ([\w.-]+\.yml)/g))
        expect({
          command: m[0],
          exists: existsSync(join(ROOT, '.github/workflows', m[1] as string)),
        }).toEqual({ command: m[0], exists: true })
    }
  })
})

describe('MP-63: régua dos runbooks', () => {
  test('sem travessão, sem "pais", sem e-mail de pessoa, alerta por papel', () => {
    for (const path of RUNBOOKS) {
      const text = read(path)
      expect({ doc: path, dash: text.includes('—') }).toEqual({ doc: path, dash: false })
      expect({ doc: path, pais: /\bpais\b/i.test(text) }).toEqual({ doc: path, pais: false })
      expect({ doc: path, email: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text) }).toEqual({
        doc: path,
        email: false,
      })
    }
    expect(read(join(DOCS, 'incidentes.md'))).toContain('responsável pela operação da plataforma')
  })

  test('o suporte nunca pede segredo nem põe criança em contato com estranho', () => {
    const text = read(join(DOCS, 'suporte.md'))
    const at = text.indexOf('## O que o suporte nunca faz')
    expect(at).toBeGreaterThanOrEqual(0)
    const never = text.slice(at)
    for (const word of ['token', 'senha', 'código-fonte', 'contato'])
      expect(never.includes(word)).toBe(true)
  })
})
