import { sha256Base64 } from '@sistemazero/core/security/sha256'

export { sha256Base64 }

export function scriptIntegrity(code: string): `sha256-${string}` {
  return `sha256-${sha256Base64(code)}`
}
