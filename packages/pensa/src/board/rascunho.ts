import { type PensaBoardNode, PensaBoardNodeSchema } from '@sistemazero/core/pensa'

/** O que está escrito no painel de uma ideia e ainda não foi para o quadro. */
export interface Rascunho {
  id: string
  text: string
  labels: string
  reference: string
  role: PensaBoardNode['role']
}

export const doRegistro = (node: PensaBoardNode): Rascunho => ({
  id: node.id,
  text: node.text,
  labels: node.labels.join(', '),
  reference: node.reference ?? '',
  role: node.role,
})

export const igualAoRegistro = (rascunho: Rascunho, node: PensaBoardNode) => {
  const guardado = doRegistro(node)
  return (['text', 'labels', 'reference', 'role'] as const).every(
    (campo) => rascunho[campo] === guardado[campo],
  )
}

export const NAO_SERVE = 'Confira o texto, as etiquetas e o endereço que começa com https://.'

/** O que muda no registro, ou `null` quando algo do que foi escrito não serve. */
export function mudancaDoRascunho(
  rascunho: Rascunho,
  node: PensaBoardNode,
): Partial<PensaBoardNode> | null {
  const { text, labels, reference, role } = rascunho
  try {
    if (reference && new URL(reference).protocol !== 'https:') return null
  } catch {
    return null
  }
  const mudanca = {
    text,
    role,
    reference: reference || null,
    // Uma etiqueta antiga pode ter vírgula: sem mexer nelas, ficam como estão.
    labels:
      labels === doRegistro(node).labels
        ? node.labels
        : labels
            .split(',')
            .map((etiqueta) => etiqueta.trim())
            .filter(Boolean)
            .slice(0, 8),
  }
  return PensaBoardNodeSchema.safeParse({ ...node, ...mudanca }).success ? mudanca : null
}
