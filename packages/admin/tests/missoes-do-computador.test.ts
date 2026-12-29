import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { carregarMissoes, filtrarMissoes, nivelDaMissao } from '../src/lib/missoes-do-computador'
import { conferirMissao } from '../src/lib/missoes-do-computador/conferir'

const TODAS = await Promise.all(AGE_BANDS.map(async (f) => [f, await carregarMissoes(f)] as const))

describe('as missões que o Admin oferece', () => {
  test.each(TODAS)('%s: três matérias, três níveis, três paradas e três rodadas', (_, missoes) => {
    const daBiblioteca = missoes.filter((m) => m.nivel !== 'aula')
    expect(daBiblioteca).toHaveLength(81)
    const grupos = new Map<string, number>()
    for (const { materia, nivel, parada } of daBiblioteca) {
      const chave = `${materia} ${nivel} ${parada}`
      grupos.set(chave, (grupos.get(chave) ?? 0) + 1)
    }
    expect(grupos.size).toBe(27)
    expect([...grupos.values()].every((rodadas) => rodadas === 3)).toBe(true)
    expect(new Set(missoes.map((m) => m.id)).size).toBe(missoes.length)
    expect(new Set(missoes.map((m) => m.nome)).size).toBe(missoes.length)
  })

  test.each(TODAS)('%s: toda missão está pronta e fala em palavras', (faixa, missoes) => {
    for (const { nome, conferencia } of missoes) {
      expect(conferencia, nome).not.toBeNull()
      const { config, pronta, regras, exemplo } = conferencia!
      expect(config.band).toBe(faixa)
      expect(pronta, nome).toBe(true)
      const textos = [...regras.map((r) => r.texto), ...exemplo]
      expect(exemplo.length, nome).toBeGreaterThan(0)
      // Nenhum código (`em:mapa:pc`), identificador ou nome por achar.
      const crus = textos.filter((t) => /^[a-z]|undefined|NaN|novo-\d|\bitem \d/.test(t))
      expect(crus, nome).toEqual([])
      expect(new Set(regras.map((r) => r.texto)).size, nome).toBe(regras.length)
    }
  })
})

test('a busca ignora acento e maiúscula e junta com a matéria e o programa', async () => {
  const missoes = await carregarMissoes('construtor')
  const todas = { busca: '', materia: '', programa: '' } as const
  expect(filtrarMissoes(missoes, todas)).toHaveLength(missoes.length)
  const [primeira] = missoes
  const semAcento = primeira!.nome.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
  expect(filtrarMissoes(missoes, { ...todas, busca: ` ${semAcento} ` })).toContain(primeira!)
  const banco = filtrarMissoes(missoes, { ...todas, materia: 'financas', programa: 'Banco' })
  expect(banco.length).toBeGreaterThan(0)
  expect(banco.every((m) => m.materia === 'financas')).toBe(true)
  expect(filtrarMissoes(missoes, { ...todas, busca: 'não existe isto' })).toEqual([])
  expect(
    missoes.filter((m) => m.nivel === 'aula').every((m) => /^Aula \d+$/.test(nivelDaMissao(m))),
  ).toBe(true)
})

test('a conferência diz qual regra o exemplo não cumpre e o que ele deixou', async () => {
  const [missao] = await carregarMissoes('construtor')
  const { config, solution } = missao!.interaction
  const { rules } = solution as unknown as { rules: { key: string; accept: string[] }[] }
  const errada = {
    ...solution,
    rules: rules.map((r, i) => (i ? r : { ...r, key: 'net', accept: ['desligado'] })),
  }
  const r = conferirMissao(config, errada)!
  expect(r.pronta).toBe(false)
  expect(r.problema).toContain('regra 1')
  expect(r.regras[0]!.certa).toBe(false)
  expect(r.regras[0]!.noExemplo).toStartWith('No exemplo, ')
  expect(r.regras.slice(1).every((x) => x.certa)).toBe(true)
  expect(conferirMissao({ mechanic: 'simulador' }, null)).toBeNull()
})

test('Inventor oferece as práticas das 60 aulas e oito programas executáveis', async () => {
  const missoes = (await carregarMissoes('inventor')).filter((m) => m.nivel === 'aula')
  expect(new Set(missoes.map((m) => `${m.materia} ${m.parada}`)).size).toBe(60)
  expect(missoes.filter((m) => m.interaction.config.apps.includes('Fluxograma'))).toHaveLength(8)
  expect(missoes.every((m) => m.conferencia?.pronta)).toBe(true)
})
