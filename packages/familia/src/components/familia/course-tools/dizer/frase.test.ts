import { expect, test } from 'bun:test'
import { resposta } from './frase'
import { items, topics } from './situacoes.json'

test('26 situações nas três faixas, dois tempos e dois pronomes, com e sem assunto', () => {
  expect(items).toHaveLength(26)
  expect(topics.filter(Boolean)).toHaveLength(84)
  for (const item of items)
    for (const age of [7, 8, 11, 12])
      for (const girl of [true, false])
        for (const short of [true, false])
          for (const topic of [null, 'aviões']) {
            const result = resposta(item, age, girl, short, topic)
            for (const [key, value] of Object.entries(result)) {
              if (typeof value !== 'string' || (key === 'warning' && !item.cuidado)) continue
              expect(value.trim()).toBeTruthy()
              expect(value).not.toMatch(/[{}~]/)
            }
          }
  const start = items.find((s) => s.id === 'por-onde-comecar')!
  expect(resposta(start, 7, false, false).phrase).toBe(
    'Vamos começar com uma coisa que você adora? O que a gente põe primeiro?',
  )
  expect(resposta(start, 8, true, false, 'aviões').phrase).toBe(
    'E se tivesse aviões na sua ideia? O que ia acontecer?',
  )
})
test('dois avisos com acesso à segurança e um sem', () => {
  const warnings = items.filter((s) => s.cuidado)
  expect(warnings.map((s) => [s.id, resposta(s, 13, true, true).safety])).toEqual([
    ['mensagem-chateou', true],
    ['quer-mandar-foto', true],
    ['ia-fez', false],
  ])
})

test('Outro assunto e a escolha em aberto usam a frase sem interesse', () => {
  const start = items.find((s) => s.id === 'por-onde-comecar')!
  for (const index of [7, 8]) {
    expect(topics[index]).toBeNull()
    expect(resposta(start, 8, true, false, topics[index]).phrase).toBe(
      'E se tivesse uma coisa que você adora na sua ideia? O que ia acontecer?',
    )
  }
})
