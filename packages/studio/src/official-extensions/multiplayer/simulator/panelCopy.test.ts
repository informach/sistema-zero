import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { simulatorCopyKeys } from './panelCopy'

/**
 * Contrato com o BFF da sala online (`member-shell/src/routes/multiplayer.ts`), lido pelo caminho:
 * todo código que ele escreve na resposta tem texto no painel, nunca o "recusou (CÓDIGO)" genérico.
 */
const BFF = readFileSync(
  new URL('../../../../../member-shell/src/routes/multiplayer.ts', import.meta.url),
  'utf8',
)
/** Literais em maiúsculas do BFF que não são código devolvido ao navegador. */
const NOT_RETURNED = new Set([
  'GET',
  'POST',
  'DELETE',
  // Só lido: fora do canônico o BFF segue pelo V1 ou fecha com `SERVICE_UNAVAILABLE`.
  'CREATION_REOPEN_REQUIRED',
])

function bffCodes(): string[] {
  const codes = new Set<string>()
  for (const match of BFF.matchAll(/'([A-Z][A-Z0-9_]{2,})'/g)) {
    const code = match[1] as string
    if (!NOT_RETURNED.has(code)) codes.add(code)
  }
  return [...codes].sort()
}

describe('texto do painel para os códigos da sala online', () => {
  test('a leitura do BFF acha os códigos que ele devolve', () => {
    // Guarda contra uma leitura vazia (arquivo movido ou regex quebrada) passar calada.
    expect(bffCodes()).toEqual(
      expect.arrayContaining([
        'FORBIDDEN',
        'NOT_FOUND',
        'SERVICE_UNAVAILABLE',
        'CREATION_SOURCE_MIGRATING',
        'STUDIO_STORAGE_PROTOCOL_REQUIRED',
      ]),
    )
  })

  test('todo código que o BFF pode devolver tem texto nas duas línguas', () => {
    for (const locale of ['pt-BR', 'en'] as const) {
      const keys = new Set(simulatorCopyKeys(locale))
      const missing = bffCodes().filter((code) => !keys.has(`online.problem.${code}`))
      expect(missing, locale).toEqual([])
    }
  })
})
