/** Só para a primeira página de listas, sem abrir nem alterar uma criação.
 * O gateway traduz falhas de transporte em 503. Pausas da fonte, recusa de
 * acesso e conflitos de geração devem chegar intactos ao leitor. */
export async function retryCreationList<T extends { status: number; body?: unknown }>(
  read: () => Promise<T>,
): Promise<T> {
  const result = await read()
  if (![502, 503, 504].includes(result.status)) return result
  const error = (result.body as { error?: { code?: unknown } } | null)?.error
  if (
    error?.code &&
    !['SERVICE_UNAVAILABLE', 'NATIVE_FREE_UNAVAILABLE', 'BAD_GATEWAY', 'GATEWAY_TIMEOUT'].includes(
      String(error.code),
    )
  )
    return result
  if (result.status === 503 && !error?.code) return result
  // Uma única nova consulta, com a autorização corrente. Espalhar a retomada
  // das ferramentas para não repetir a rajada que sobrecarregou o serviço.
  await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 150))
  return read()
}
