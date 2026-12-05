/**
 * Para onde o login do Família volta (`/login?next=`). O login leva ao Início; a única volta aceita
 * é o bilhete da escola (revisão do lote F), que a família abre pelo QR antes de entrar. A lista é
 * fechada: nada de outro site, `//`, barra invertida, query ou outro caminho do app. Puro.
 */
export const LOGIN_NEXT_PATHS = ['/bilhete'] as const
export type LoginNextPath = (typeof LOGIN_NEXT_PATHS)[number]

/** O destino depois de entrar, se for um dos aceitos; senão `null` (o Início). */
export function safeLoginNext(value: unknown): LoginNextPath | null {
  return (LOGIN_NEXT_PATHS as readonly unknown[]).includes(value) ? (value as LoginNextPath) : null
}

/** O endereço do login com a volta (`/login?next=%2Fbilhete`). */
export function loginWithNext(next: LoginNextPath): string {
  return `/login?next=${encodeURIComponent(next)}`
}
