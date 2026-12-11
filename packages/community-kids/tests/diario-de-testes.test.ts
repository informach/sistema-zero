import { describe, expect, test } from 'bun:test'
import {
  chaveDoDiario,
  DIARIO_MAX,
  type EntradaDoDiario,
  gravarNoDiario,
  hipoteseEmAberto,
  lerDiario,
  numerosDoDiario,
} from '@/lib/diario-de-testes'

function memoria() {
  const dados = new Map<string, string>()
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    dados,
  }
}

function entrada(id: string, quando: string, extra: Partial<EntradaDoDiario> = {}) {
  return {
    id,
    quando,
    onde: 'Investigar o erro · aula 3',
    caso: 'Drone 2 com velocidade 6',
    esperava: 'Que virasse antes da parede',
    hipotese: 'Com 6 ele pula a parede',
    rotulo: 'suponho',
    mudanca: '',
    resultado: '',
    estado: 'aberta',
    ...extra,
  } satisfies EntradaDoDiario
}

describe('o diário de testes do Inventor', () => {
  test('a chave é por perfil e sem perfil não há diário', () => {
    expect(chaveDoDiario('perfil-1')).toBe('sz:diario:perfil-1')
    expect(chaveDoDiario(null)).toBeNull()
    expect(lerDiario(memoria(), null)).toEqual([])
  })

  test('grava, atualiza pelo id e devolve das mais novas às mais velhas', () => {
    const m = memoria()
    const chave = chaveDoDiario('p')
    gravarNoDiario(m, chave, entrada('a', '2026-12-10T10:00:00Z'))
    gravarNoDiario(m, chave, entrada('b', '2026-12-11T10:00:00Z'))
    const depois = gravarNoDiario(
      m,
      chave,
      entrada('a', '2026-12-11T12:00:00Z', { estado: 'confirmada', resultado: 'Virou em 484' }),
    )
    expect(depois.map((e) => e.id)).toEqual(['a', 'b'])
    expect(lerDiario(m, chave)[0]?.estado).toBe('confirmada')
  })

  test('a hipótese em aberto é a mais recente ainda aberta', () => {
    const diario = [
      entrada('c', '2026-12-11T12:00:00Z', { estado: 'confirmada' }),
      entrada('b', '2026-12-11T10:00:00Z', { hipotese: 'O placar soma duas vezes' }),
      entrada('a', '2026-12-10T10:00:00Z'),
    ]
    expect(hipoteseEmAberto(diario)?.id).toBe('b')
    expect(numerosDoDiario(diario)).toEqual({ testes: 1, confirmadas: 1 })
  })

  test('descarta o que não tem o formato e guarda no máximo as mais novas', () => {
    const m = memoria()
    const chave = chaveDoDiario('p') as string
    m.setItem(chave, JSON.stringify([{ id: 'x' }, entrada('ok', '2026-12-01T00:00:00Z')]))
    expect(lerDiario(m, chave).map((e) => e.id)).toEqual(['ok'])
    m.setItem(chave, 'não é json')
    expect(lerDiario(m, chave)).toEqual([])
    for (let i = 0; i < DIARIO_MAX + 5; i++)
      gravarNoDiario(m, chave, entrada(`e${i}`, `2026-12-01T00:00:${String(i).padStart(2, '0')}Z`))
    const tudo = lerDiario(m, chave)
    expect(tudo).toHaveLength(DIARIO_MAX)
    expect(tudo[0]?.id).toBe(`e${DIARIO_MAX + 4}`)
  })

  test('recusa texto maior que o limite em vez de cortar sem avisar', () => {
    expect(() =>
      gravarNoDiario(
        memoria(),
        'k',
        entrada('a', '2026-12-01T00:00:00Z', { caso: 'x'.repeat(281) }),
      ),
    ).toThrow()
  })
})
