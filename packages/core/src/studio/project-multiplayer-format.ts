import { MULTIPLAYER_COMPILER_VERSION } from '../multiplayer/compiler-contract'

/**
 * As versões do registro Multiplayer do documento (`multiplayer`, formato 3). Este arquivo entra no
 * pacote de abertura do Estúdio: sem Zod, sem o índice do Multiplayer e sem o validador das regras.
 */
export const STUDIO_PROJECT_MULTIPLAYER_VERSION = 1

/**
 * A versão do registro depois de uma troca de motor (MP-31): os campos da versão 1 e mais a troca
 * (`engineSwitch`), com o mapa explícito dos ids e a cópia exata do registro anterior. Um registro
 * sem troca continua na versão 1, byte a byte igual. Um leitor que só conhece a versão 1 lê esta
 * como formato futuro ("atualize a página") e preserva os bytes.
 */
export const STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION = 2

/** A versão do mapa de ids de uma troca de motor. */
export const STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_MAP_VERSION = 1

/**
 * Dados de uma sessão de sala (contratos, seção 7). Vivem só na memória de quem está jogando e
 * nunca pertencem ao documento. São nomes exatos do nível principal: o código do projeto nunca é
 * procurado nem alterado.
 */
export const STUDIO_PROJECT_SESSION_KEYS: ReadonlySet<string> = new Set([
  'accessToken',
  'guestToken',
  'inviteToken',
  'reconnectionToken',
  'refreshToken',
  'roomId',
  'seat',
  'seatReservation',
  'sessionId',
  'upgradeTicket',
])

export interface StudioProjectMultiplayerIssue {
  code: 'future-format' | 'invalid-document'
  path: string
}

type Read = { found: false } | { found: true; value: unknown }

/** Só lê propriedades de dados; um getter nunca é executado. */
function read(source: object, key: string): Read | 'accessor' {
  const descriptor = Object.getOwnPropertyDescriptor(source, key)
  if (!descriptor) return { found: false }
  return 'value' in descriptor ? { found: true, value: descriptor.value } : 'accessor'
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const SEMVER = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/

/**
 * A versão do compilador que gerou a cópia das regras. Compara só os dois primeiros números: uma
 * correção (terceiro número) não muda o formato. Uma versão principal mais nova é formato futuro;
 * uma principal mais antiga não é lida. Valor fora de `x.y.z` é inválido (o compilador só grava
 * versões exatas).
 *
 * ⚠️ Um valor novo de enum (motor, modo) também precisa subir `version` do registro: sem isso, o
 * esquema estrito o lê como dado inválido, não como formato futuro.
 */
function compilerIssue(value: unknown): StudioProjectMultiplayerIssue['code'] | null {
  const found = typeof value === 'string' ? SEMVER.exec(value) : null
  if (!found) return 'invalid-document'
  const known = SEMVER.exec(MULTIPLAYER_COMPILER_VERSION)!
  for (let part = 1; part <= 2; part++) {
    const difference = Number(found[part]) - Number(known[part])
    if (difference > 0) return 'future-format'
    if (difference < 0) return part === 1 ? 'invalid-document' : null
  }
  return null
}

function versionIssue(latest: number) {
  return (value: unknown): StudioProjectMultiplayerIssue['code'] | null => {
    if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= latest)
      return null
    return typeof value === 'number' && Number.isInteger(value) && value > latest
      ? 'future-format'
      : 'invalid-document'
  }
}

const numberIssue = versionIssue(1)
const recordVersionIssue = versionIssue(STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION)

/**
 * `null` quando não há registro ou quando todas as versões são conhecidas. O formato completo é
 * conferido depois, pelo esquema. Uma parte mais nova vence um valor inválido em outra parte: o
 * formato novo pode ter mudado justamente esse valor.
 */
export function studioProjectMultiplayerIssue(
  document: object,
): StudioProjectMultiplayerIssue | null {
  const found = read(document, 'multiplayer')
  if (found === 'accessor') return { code: 'invalid-document', path: '$.multiplayer' }
  if (!found.found || found.value === undefined) return null
  if (!isObject(found.value)) return { code: 'invalid-document', path: '$.multiplayer' }

  const issues: StudioProjectMultiplayerIssue[] = []
  const check = (
    source: object,
    key: string,
    path: string,
    issue: (value: unknown) => StudioProjectMultiplayerIssue['code'] | null,
  ) => {
    const entry = read(source, key)
    const code =
      entry === 'accessor' || !entry.found ? ('invalid-document' as const) : issue(entry.value)
    if (code) issues.push({ code, path })
  }
  const part = (source: object, key: string, path: string): object | null => {
    const entry = read(source, key)
    if (entry !== 'accessor' && (!entry.found || entry.value === undefined)) return null
    if (entry !== 'accessor' && entry.found && isObject(entry.value)) return entry.value
    issues.push({ code: 'invalid-document', path })
    return null
  }

  const record = (source: object, path: string, nested: boolean) => {
    check(source, 'version', `${path}.version`, recordVersionIssue)
    const manifest = part(source, 'manifest', `${path}.manifest`)
    if (manifest) {
      for (const key of ['formatVersion', 'protocolVersion', 'limitsVersion'])
        check(manifest, key, `${path}.manifest.${key}`, numberIssue)
      const engine = part(manifest, 'engine', `${path}.manifest.engine`)
      if (engine)
        check(engine, 'protocolVersion', `${path}.manifest.engine.protocolVersion`, numberIssue)
    }
    const rules = part(source, 'rules', `${path}.rules`)
    if (rules) {
      for (const key of ['version', 'abiVersion', 'protocolVersion', 'limitsVersion'])
        check(rules, key, `${path}.rules.${key}`, numberIssue)
      check(rules, 'compilerVersion', `${path}.rules.compilerVersion`, compilerIssue)
    }
    // A troca de motor (versão 2): o mapa tem versão própria, e o registro anterior guardado nela
    // é conferido pela mesma régua (uma parte mais nova lá dentro também é formato futuro).
    const engineSwitch = part(source, 'engineSwitch', `${path}.engineSwitch`)
    if (engineSwitch) {
      check(engineSwitch, 'version', `${path}.engineSwitch.version`, numberIssue)
      const previous = part(engineSwitch, 'previous', `${path}.engineSwitch.previous`)
      if (previous) {
        // Só um passo de desfazer: o anterior nunca guarda o anterior dele.
        if (nested) issues.push({ code: 'invalid-document', path: `${path}.engineSwitch.previous` })
        else record(previous, `${path}.engineSwitch.previous`, true)
      }
    }
  }
  record(found.value, '$.multiplayer', false)
  return issues.find((issue) => issue.code === 'future-format') ?? issues[0] ?? null
}
