import { z } from 'zod'
import { fraseDoAcervo } from '@/lib/acervo-explorador'
import { getAcervoDoExplorador } from '@/server/acervo-explorador'
import { shell } from '@/server/shell-context'

/** Só o que a contagem precisa da lista de certificados. */
const ListaDeCertificados = z.object({
  certificates: z.array(z.object({ revokedAt: z.string().nullable() })),
  nextCursor: z.unknown().nullish(),
})

/** A frase da porta "Minhas criações". É uma leitura à parte, que não segura a página. */
export async function FraseDasCriacoes() {
  const acervo = await getAcervoDoExplorador().catch(() => null)
  return acervo ? fraseDoAcervo(acervo) : 'Tudo o que você fez'
}

export async function FraseDosCertificados() {
  const lida = await shell.gateway
    .gatewayFetchReadonly<unknown>('/members/certificates', { timeoutMs: 1500 })
    .catch(() => null)
  const lista = ListaDeCertificados.safeParse(lida?.status === 200 ? lida.body : null)
  if (!lista.success) return 'Dos cursos que você terminou'
  const total = lista.data.certificates.filter((item) => !item.revokedAt).length
  if (!total) return 'O primeiro está perto'
  if (lista.data.nextCursor) return `Mais de ${total} cursos`
  return total === 1 ? '1 curso' : `${total} cursos`
}
