import { expect, test } from 'bun:test'
import { LeitorDaPrancha } from '../src/leitor-prancha'
import { RecursosDaPrancha } from '../src/prancha'

function simular() {
  const workers: Worker[] = []
  const leitor = new LeitorDaPrancha(() => {
    const w = {
      postMessage() {},
      terminate() {
        encerrados++
      },
    } as unknown as Worker
    workers.push(w)
    return w
  })
  let encerrados = 0
  const responder = (data: unknown) => {
    const w = workers.at(-1)!
    w.onmessage?.call(w, { data } as MessageEvent)
  }
  return { leitor, workers, responder, encerrados: () => encerrados }
}
test('uma área abandonada não pode preencher a próxima e o leitor é liberado', async () => {
  const t = simular(),
    ctrl = new AbortController()
  const antiga = t.leitor.ler([], ctrl.signal)
  ctrl.abort()
  await expect(antiga).rejects.toHaveProperty('name', 'AbortError')
  expect(t.workers[0]!.onmessage).toBeNull()
  const sinal = new AbortController().signal
  const nova = t.leitor.ler([], sinal)
  t.responder([])
  expect(await nova).toEqual([])
  const invalida = t.leitor.ler([], sinal)
  t.responder({ erro: 'Modelo inválido' })
  await expect(invalida).rejects.toThrow('Modelo inválido')
  expect(t.workers).toHaveLength(2)
  t.leitor.liberar()
  expect(t.encerrados()).toBe(2)
})
test('se o navegador bloquear o worker, preserva o caminho local e valida dados corrompidos', async () => {
  const leitor = new LeitorDaPrancha(() => {
    throw Error('indisponível')
  })
  const sinal = new AbortController().signal
  expect(await leitor.ler([], sinal)).toEqual([])
  await expect(leitor.ler([['a', '!']], sinal)).rejects.toThrow()
  leitor.liberar()
})
test('uma falha ao iniciar o módulo recorre ao leitor local sem recriar workers', async () => {
  const t = simular(),
    sinal = new AbortController().signal
  const p = t.leitor.ler([], sinal)
  const w = t.workers[0]!
  w.onerror?.call(w, { preventDefault() {} } as ErrorEvent)
  expect(await p).toEqual([])
  expect(await t.leitor.ler([], sinal)).toEqual([])
  expect(t.encerrados()).toBe(1)
  expect(t.workers).toHaveLength(1)
})
test('área sem modelos pendentes não aguarda outra mensagem', () => {
  const r = new RecursosDaPrancha()
  expect(r.carregar(new Set(), {}, new AbortController().signal)).toBeUndefined()
  r.liberar()
})
