import { expect, test } from 'bun:test'
import { criarHostEmMemoria } from '../src/oficina/host-memoria'
import { abrirBase, conferir, lerMudancas, livre } from '../src/oficina/ilhas'

const pacote = () =>
  Bun.file(
    new URL('../../members/src/application/cenarios/ilhas.generated.json', import.meta.url),
  ).json()
test('o editor rejeita referência alterada', async () => {
  await expect(conferir({ ...(await pacote()), digest: 'outro' })).rejects.toThrow()
})
test('as duas ilhas preservam pontos e estados nas sete faixas', async () => {
  const { d, digest } = await conferir(await pacote())
  expect(lerMudancas(d, digest)).toEqual({})
  expect(d.areas.find((a) => a.id === 'b10')?.z).toBe(-563)
  expect(d.pecas.find((p) => p.modelo === 'toalha' && p.fase === 'festa')?.matriz[14]).toBe(-566)
  expect(d.pecas.filter((p) => p.modelo === 'horta' && p.fase === 'inicio,brotos')).toHaveLength(3)
  expect(d.pecas.filter(livre).every((p) => !p.volume)).toBe(true)
  for (const perfil of d.perfis) {
    expect(perfil.missoes.find((m) => m.id === 'oficina6')?.alvo).toEqual({ x: -100, z: 17 })
    expect(perfil.missoes.find((m) => m.id === 'oficina7')?.alvo).toEqual({ x: 61, z: -555 })
    expect(perfil.missoes.find((m) => m.id === 'festa')?.bloqueio).toBeTruthy()
    for (const k of perfil.tarefa.luzes) expect(d.mirante.ganchos[k]).toBeDefined()
    for (const k of perfil.tarefa.vistas) expect(d.mirante.vistasDoRecanto[k]).toBeDefined()
  }
})
test('rascunho recusa sólidos, mudanças excessivas e concorrência, preservando as três áreas', async () => {
  const h = criarHostEmMemoria({ equipe: true, administrador: true })
  h.referencia = pacote
  const abrir = () => abrirBase(h, 'oficial')
  const b = await abrir()
  const chave = (id: string) => b.d.pecas.find((p) => p.area === id && livre(p))!.id
  const a = chave('f03'),
    r = chave('f17'),
    p = chave('b10')
  await expect(b.guardar({ [a]: { x: 3, z: 0 } })).rejects.toThrow()
  await expect(
    b.guardar({ [b.d.pecas.find((p) => p.volume)!.id]: { x: 1, z: 0 } }),
  ).rejects.toThrow()
  const delta = { x: 0.25, z: 0 }
  await b.guardar({ [a]: delta, [r]: delta, [p]: delta })
  const c = await abrir()
  expect(c.salvo).toEqual({ [a]: delta, [r]: delta, [p]: delta })
  const outra = await abrir()
  await c.guardar({ ...c.salvo, [a]: { x: 0, z: 0 } })
  await expect(outra.guardar({ ...outra.salvo, [p]: { x: 0.5, z: 0 } })).rejects.toThrow()
  expect((await abrir()).salvo[p]).toEqual(delta)
  expect(await h.listarMundos('conta')).toHaveLength(0)
}, 20000)

test('Vila Doce · cais, jardim, ida e volta sem publicar a terceira ilha', async () => {
  const h = criarHostEmMemoria({ equipe: true, administrador: true })
  const ensaio = await Bun.file(
    new URL('../../members/src/application/cenarios/ensaio.generated.json', import.meta.url),
  ).json()
  h.referencia = async () => ({ ...(await pacote()), ensaio })
  const b = await abrirBase(h, 'oficial')
  expect(b.publicacao).toBeUndefined()
  const a = b.atlas!
  expect(a.rota('f05', 'doce-jardim').map((p) => p.id)).toEqual(['f05', 'doce-cais', 'doce-jardim'])
  expect(a.rota('doce-jardim', 'b10').map((p) => p.id)).toEqual(['doce-jardim', 'doce-cais', 'b10'])
  expect(a.local(2, a.buscar('doce-cais'))).toEqual({ x: 0, z: 46 })
  expect(a.mundo(1, { x: 70, z: 134 })).toEqual({ x: 70, z: -566 })
  expect(b.d.pecas.filter((p) => p.area.startsWith('doce-')).some(livre)).toBe(false)
  expect(b.d.pecas.every((p) => b.d.arte[p.modelo])).toBeTrue()
}, 15000)
