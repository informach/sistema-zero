import { ABRACO, type AJUDA, ajuda, OUTRO_JEITO, PEDIDO } from './texts'
export type Agreement = {
  signs?: string[]
  help?: string[]
  hug?: keyof typeof ABRACO
  method?: keyof typeof PEDIDO
  request?: string
  detail?: string
  phrase?: string
  avoid?: string
  contacts?: { name: string; phone: string; primary: boolean }[]
}
export function guidance(data: Agreement, street: boolean, age: number) {
  const method = data.method
  const response = method ?? 'nao'
  const alternative = response === 'nao' && age >= 12 ? 'naoTeen' : response
  const detail = data.detail ?? (method === 'palavra' ? data.request : '') ?? ''
  return {
    help: ajuda(data.help ?? [], street),
    hug: ABRACO[data.hug ?? 'vazio'],
    request: method ? PEDIDO[method](detail) : '',
    after: OUTRO_JEITO[alternative](detail),
  }
}
// Explicit allowlist, including nested fields. Never serialize the entire profile.
export function caregiver(name: string, data: Agreement) {
  return {
    name,
    signs: data.signs ?? [],
    help: data.help ?? [],
    request: data.request ?? '',
    method: data.method,
    detail: data.detail ?? '',
    phrase: data.phrase ?? '',
    avoid: data.avoid ?? '',
    contacts: (data.contacts ?? []).map(({ name, phone, primary }) => ({ name, phone, primary })),
  }
}
export function invite(key: string, times: number): keyof typeof AJUDA | 'som' | 'colo' | null {
  if (times < 3) return null
  if (key === 'quieto') return 'quarto'
  return key === 'fone' || key === 'som' || key === 'colo' ? key : null
}
