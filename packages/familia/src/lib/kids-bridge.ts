/**
 * A ponte do Família para o que ainda mora no Kids (proposta Família, 1.6): planos e compras da
 * família (até a Etapa 2), cursos para pais (até a Etapa 3) e a entrada da criança. Todo link
 * passa por `/kids/<caminho>`, que confere a lista (`isKidsBridgePath`) e leva ao endereço do Kids
 * configurado no servidor. Sem `'server-only'`: o caminho é montado também nas telas de cliente.
 */
export const KIDS_BRIDGE_PREFIX = '/kids'

export function kidsHref(path: string): string {
  return `${KIDS_BRIDGE_PREFIX}/${path.replace(/^\/+/, '')}`
}

/** Os únicos destinos do Kids que a ponte abre (sem `..`, sem outra origem). */
const ALLOWED: readonly RegExp[] = [
  /^pais\/cursos(\/[A-Za-z0-9_-]+(\/aulas\/[A-Za-z0-9_-]+)?)?$/,
  /^pais\/conta(\/planos)?$/,
  /^perfis$/,
  /^login\/aluno$/,
]

export function isKidsBridgePath(path: string): boolean {
  return ALLOWED.some((rule) => rule.test(path))
}

/** O `next` da entrada da criança só pode ser um caminho interno do Kids. */
export function safeKidsNext(value: string | null | undefined): string | null {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  return value.length <= 512 ? value : null
}
