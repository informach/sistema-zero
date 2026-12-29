import { expect, test } from 'bun:test'
import { conviteDoJogo, modelosDoMural } from '@sistemazero/core/mural/triagem'
import { createMuralPedidoGate } from '../src/server/mural-pedido-gate'
import { analisarEnvio } from '../src/server/mural-triagem'

const original = {
  titulo: modelosDoMural[0][0],
  descricao: conviteDoJogo,
  origem: null,
  livre: true,
  bytes: Buffer.from(
    JSON.stringify({
      name: modelosDoMural[0][0],
      id: '01MAMDP9JG80M6YWQX7ZJHPJYX',
      createdAt: 1,
      updatedAt: 2,
      files: { 'script.js': 'console.log(1)' },
    }),
  ),
}
test('nome de um modelo e atestado injetado no formulário não liberam código próprio', async () => {
  const form = new FormData()
  form.set('modelo', modelosDoMural[0][1])
  form.set('triagem', JSON.stringify({ pedido: crypto.randomUUID() }))
  const a = await analisarEnvio(original, form)
  expect(a?.modelo).toBeUndefined()
  const v = a?.revisao.versao
  expect(v).toHaveLength(64)
  for (const change of [
    { titulo: 'jogo' },
    { descricao: 'nova descrição' },
    { autoria: { credits: 'ajuda' } },
    { bytes: Buffer.from('{}') },
  ]) {
    expect((await analisarEnvio({ ...original, ...change }, form))?.revisao.versao).not.toBe(v)
  }
  form.set('cover', new File(['imagem'], 'imagem.png'))
  expect((await analisarEnvio(original, form))?.revisao.versao).not.toBe(v)
})
test('contato externo nos textos não vira pedido para a família', async () => {
  for (const descricao of [
    'https://example.test',
    'www.example.test',
    'contato@example.test',
    '(11) 90000-0000',
  ]) {
    expect(await analisarEnvio({ ...original, descricao }, new FormData())).toBeNull()
  }
})
test('um sim da família não vale para outra versão, nem para o protocolo anterior', async () => {
  const id = crypto.randomUUID()
  const versao = 'c'.repeat(64)
  const gate = createMuralPedidoGate(async () => ({
    status: 200,
    body: { liberado: true, pedidoId: id, versao },
  }))
  expect(await gate.pedidoAprovado('jogo', undefined, versao)).toBe(id)
  expect(await gate.pedidoAprovado('jogo', undefined, 'a'.repeat(64))).toBeNull()
  expect(await gate.pedidoAprovado('jogo')).toBeNull()
})
