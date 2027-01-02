import { expect, test } from 'bun:test'
import { applyActivity, type Inputs, readActivity } from '../src/course-tools/crises'

const source = new URL(
  '../../../docs/propostas/frustracoes-e-crises-2027-01-02/atividades/textos.mjs',
  import.meta.url,
)
const { A2, A4, A5, A6 } = await import(source.href)
const empty: Inputs = { entries: [] }
const send = (input: unknown) => applyActivity(empty, 'lesson', readActivity(input))
test('aceita os códigos da anotação da proposta sem duplicar opções do diário', () => {
  for (const [b] of A2.casa.passos[0][2])
    for (const [a] of A2.casa.passos[1][2])
      for (const [d] of A2.casa.passos[2][2]) {
        const [entry] = send({
          kind: 'firstEntry',
          date: '2027-01-01',
          time: '10:00',
          before: [b],
          action: [a],
          after: [d],
        }).entries
        expect(entry).toMatchObject({
          body: b === 'dor' ? ['dor'] : [],
          before: b === 'dor' ? [] : [b === 'naopode' ? 'nao' : b],
          action: [a === 'fugiu' ? 'correu' : a],
          after: [d === 'sair' ? 'saiu' : d === 'igual' ? 'nada' : d],
        })
      }
})
test('recebe as opções da proposta sem preencher as respostas desconhecidas', () => {
  for (const request of A5.casa.l1)
    for (const method of A5.casa.l2) {
      expect(send({ kind: 'request', request, method }).request).toBe(request.toLowerCase())
    }
  for (const size of A4.casa.l1)
    expect(send({ kind: 'firstWait', size }).wait === undefined).toBe(size === 'Não sei')
  for (const sign of A6.casa.l1)
    for (const help of A6.casa.l2) {
      const saved = send({ kind: 'signals', signs: [sign], help: [help] })
      expect(saved.signs === undefined).toBe(sign === 'Não sei ainda')
      expect(saved.help === undefined).toBe(help === 'Não sei ainda')
    }
})
