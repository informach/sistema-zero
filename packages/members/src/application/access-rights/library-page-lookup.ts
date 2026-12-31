/**
 * Apenas no escopo de uma página. As entradas são pedidos de identidade já
 * validados, sem o recurso. Concluída a leitura, inclusive com erro, a próxima
 * consulta volta ao Auth. Não guarda decisões, licenças ou prazos.
 */
export function libraryPageLookup<I, O>(lookup: (input: I) => Promise<O>) {
  const pending = new Map<string, Promise<O>>()
  return (input: I) => {
    const key = JSON.stringify(input)
    const current = pending.get(key)
    if (current) return current
    const request = lookup(input).finally(() => {
      pending.delete(key)
    })
    pending.set(key, request)
    return request
  }
}
