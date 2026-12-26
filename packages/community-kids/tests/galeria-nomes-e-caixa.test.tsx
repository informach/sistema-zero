import { describe, expect, test } from 'bun:test'
import { DIAS_NA_CAIXA, diasNaCaixa, useCaixaDosTirados } from '@sistemazero/ui/kids/galeria/caixa'
import {
  nomeDaCopia,
  nomeDaSugestao,
  nomeEmUso,
  nomeLivre,
  nomesParecidos,
  sugestoesDeNome,
} from '@sistemazero/ui/kids/galeria/nomes'
import { act, renderHook } from '@testing-library/react'

/** O que as quatro galerias dividem fora da tela: os nomes e a caixa "Tirei daqui". */
const DIA = 86_400_000

describe('os nomes', () => {
  test('a sugestão da plataforma volta com acento a partir do nome do arquivo', () => {
    expect(nomeDaSugestao('ceu-da-manha')).toBe('Céu da manhã')
    expect(nomeDaSugestao('ceu-da-manha-2')).toBe('Céu da manhã 2')
    expect(nomeDaSugestao('minha-nave')).toBeNull()
  })

  test('maiúscula, espaço e acento não fazem um nome diferente', () => {
    expect(nomeEmUso('  gato   HEROI ', ['Gato herói'])).toBe(true)
    expect(nomeLivre('Gato', ['gato', 'Gato 2'])).toBe('Gato 3')
    expect(nomeDaCopia('Gato 2', ['Gato', 'Gato 2'])).toBe('Gato 3')
  })

  test('três sugestões livres, e sortear troca as três', () => {
    const antes = sugestoesDeNome('ideia', [])
    expect(new Set(antes).size).toBe(3)
    expect(sugestoesDeNome('ideia', [], 1).some((nome) => antes.includes(nome))).toBe(false)
    expect(sugestoesDeNome('ideia', antes).some((nome) => nomeEmUso(nome, antes))).toBe(false)
    const parecidos = nomesParecidos('Gato', ['Gato'])
    expect(parecidos).toHaveLength(3)
    expect(parecidos.some((nome) => nomeEmUso(nome, ['Gato']))).toBe(false)
  })
})

describe('a caixa', () => {
  test('a caixa conta de 1 a 30 dias, mesmo com o relógio torto', () => {
    const agora = Date.parse('2026-12-24T12:00:00.000Z')
    expect(diasNaCaixa(new Date(agora + 30 * DIA).toISOString(), agora)).toBe(30)
    expect(diasNaCaixa(new Date(agora + 1).toISOString(), agora)).toBe(1)
    expect(diasNaCaixa(new Date(agora - DIA).toISOString(), agora)).toBe(1)
    expect(diasNaCaixa('torta', agora)).toBe(DIAS_NA_CAIXA)
  })

  test('trazer de volta logo depois de tirar relê a marca no servidor', async () => {
    const resolvidas: string[] = []
    const { result } = renderHook(() =>
      useCaixaDosTirados({
        list: async () => ({
          removed: [{ id: 'marca-1', itemId: 'gato', expiresAt: '2027-01-23T12:00:00.000Z' }],
        }),
        resolve: async (id, como) => {
          resolvidas.push(`${id}:${como}`)
        },
      }),
    )
    act(() => result.current.guardar('gato'))
    expect(result.current.hidden.has('gato')).toBe(true)
    await act(() => result.current.trazer?.('gato'))
    expect(resolvidas).toEqual(['marca-1:restored'])
    expect(result.current.hidden.has('gato')).toBe(false)
  })
})
