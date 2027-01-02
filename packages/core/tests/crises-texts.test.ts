import { expect, test } from 'bun:test'
import * as T from '../src/course-tools/crises/texts'

const reference = new URL(
  '../../../docs/propostas/frustracoes-e-crises-2027-01-02/ferramentas/textos.mjs',
  import.meta.url,
)
test('textos e todas as combinações da conferência, para crianças e adolescentes', async () => {
  const source = await import(reference.href)
  for (const [key, value] of Object.entries(T)) {
    if (
      key !== 'MOMENTOS' &&
      typeof value !== 'function' &&
      !['PEDIDO', 'OUTRO_JEITO'].includes(key)
    )
      expect(value).toEqual(source[key])
  }
  const ids = T.MOMENTOS.flatMap(([, list]) => list)
  expect(ids).toHaveLength(62)
  expect(ids.sort()).toEqual(Object.keys(T.FIGURAS).sort())
  const objects = new Set<string>()
  function use(text: string) {
    for (const child of [
      { nome: 'Theo', ela: false },
      { nome: 'Nina', ela: true },
    ]) {
      const line = T.fala(text, child)
      if (
        !line ||
        /[{}—–]|undefined|null|NaN| {2}|\.\.|!\.|^\s|\s$/.test(line) ||
        line !== source.fala(text, child)
      )
        throw Error(line)
    }
  }
  const all = Object.values(T.FIGURAS)
  for (const f of all) {
    for (const part of [f.dia, f.depois, f.fez, f.em]) use(part)
    for (const age of [11, 12]) {
      const available = f.boas.filter((b) => age < 12 || !b.pequeno)
      expect(available.length).toBeGreaterThan(0)
      for (const b of available) {
        objects.add(b.desenho)
        use(b.texto)
      }
    }
    for (const p of [...f.paradas, T.PARADA_LIVRE]) {
      for (const part of Object.values(p)) use(part)
      for (const g of all) {
        use(T.aviso(5, p, g.depois))
        use(T.conseguiu(p, g.fez))
      }
    }
    for (const g of all) if (g !== f) use(T.mudou('Choveu', f, g, T.FIGURAS.lanche))
  }
  expect(objects.size).toBe(20)
  for (let m = 1; m <= 60; m++) use(T.aviso(m, T.PARADA_LIVRE, 'é o banho'))
  for (const reason of Object.keys(T.MOTIVOS))
    use(T.mudou(reason as keyof typeof T.MOTIVOS, all[0]!, all[1]!))
  use(T.oDia(all.slice(0, 3)))
  for (const id of Object.keys(T.ESPERA))
    for (const seconds of T.TAMANHOS)
      for (const line of Object.values(T.espera(id as keyof typeof T.ESPERA, seconds))) use(line)
  for (const size of Object.values(T.COMECO)) expect(T.TAMANHOS).toContain(size)
  for (const list of [T.CORPO, T.ANTES, T.CERTO])
    for (const lines of Object.values(list)) for (const text of lines) if (text !== null) use(text)
  for (const list of [T.FEZ, T.DEPOIS, T.AJUDOU, T.PEDIU, T.ABRACO, T.ACOLHER, T.EMAIL])
    for (const text of Object.values(list)) use(text)
  for (const id of Object.keys(T.ANTES)) expect(Object.hasOwn(T.ACOLHER, id)).toBe(true)
  for (const list of [T.PEDIDO, T.OUTRO_JEITO])
    for (const fn of Object.values(list)) for (const word of ['', 'pausa']) use(fn(word))
  const help = Object.keys(T.AJUDA)
  for (let n = 1; n < 1 << help.length; n++) use(T.ajuda(help.filter((_, i) => n & (1 << i))))
  expect(T.ajuda(['quarto', 'apertar'], true)).toBe('')
})
