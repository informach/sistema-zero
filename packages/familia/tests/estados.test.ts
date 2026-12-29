import { describe, expect, test } from 'bun:test'
import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
import {
  ateQuando,
  estadoDaLeitura,
  fraseDaFalha,
  fraseDoAcessoPreparado,
  frasesDaFaixaDaEquipe,
  limiteDoDia,
  numeroLido,
  primeiroNome,
  SALVO_DURACAO_MS,
  textoDoPacote,
} from '../src/lib/estados'
import { FALHOU, lido } from '../src/lib/home-data'

// Mesa da família, lote 7 (prancha Estados): as regras puras dos oito padrões. A que manda: falha
// de leitura nunca vira zero, vazio nem "sem limite".
describe('estados: falha nunca vira zero', () => {
  test('a frase da parte que falhou', () => {
    expect(fraseDaFalha('o tempo de hoje')).toBe('Não deu para ler o tempo de hoje agora.')
    // Sem a parte, o rótulo curto dos lotes 2 a 6 (sem ponto).
    expect(fraseDaFalha()).toBe('Não deu para ler agora')
    expect(fraseDaFalha('  ')).toBe('Não deu para ler agora')
  })

  test('estadoDaLeitura: falhou nunca é vazio', () => {
    expect(estadoDaLeitura(FALHOU)).toEqual({ tipo: 'falhou' })
    expect(estadoDaLeitura(lido([]))).toEqual({ tipo: 'vazio' })
    expect(estadoDaLeitura(lido([1]))).toEqual({ tipo: 'ok', valor: [1] })
    expect(estadoDaLeitura(lido({ n: 0 }), (v) => v.n === 0)).toEqual({ tipo: 'vazio' })
  })

  test('limiteDoDia: a falha não é "sem limite"', () => {
    expect(limiteDoDia(FALHOU)).toEqual({ tipo: 'falhou' })
    expect(limiteDoDia(lido({ dailyLimitMinutes: null }))).toEqual({ tipo: 'sem-limite' })
    expect(limiteDoDia(lido({ dailyLimitMinutes: 90 }))).toEqual({ tipo: 'limite', minutos: 90 })
  })

  test('numeroLido: a falha é null, nunca 0', () => {
    expect(numeroLido(FALHOU)).toBeNull()
    expect(numeroLido(lido(0))).toBe(0)
  })

  test('o "salvo" fica 8 segundos', () => {
    expect(SALVO_DURACAO_MS).toBe(8000)
  })
})

describe('estados: frases', () => {
  test('o pacote vem do Core, com o preço real', () => {
    const mensal = FAMILY_PACKAGE_BOARD_TEXT.planos.find((plano) => plano.plano === 'mensal')
    const texto = textoDoPacote()
    expect(texto).toContain(FAMILY_PACKAGE_BOARD_TEXT.capacidade)
    expect(texto).toContain(`${mensal?.preco} ${mensal?.periodo}.`)
    expect(texto).toContain('Cancela quando quiser, pela Conta.')
    expect(texto).not.toMatch(/\bpais\b|\bIA\b|—/)
  })

  test('acesso preparado: com a data, contínuo e sem data', () => {
    expect(
      fraseDoAcessoPreparado({
        aparelho: 'Tablet da sala',
        nome: 'Theo',
        ate: '2027-03-15T12:00:00.000Z',
      }),
    ).toBe(
      'Tablet da sala já pode abrir o Kids de Theo até 15 de mar. de 2027. Se perder este aparelho, encerre o acesso em Limites e aparelhos.',
    )
    expect(
      fraseDoAcessoPreparado({ aparelho: 'PC', nome: 'Sofia', continuo: true, ate: 'x' }),
    ).toContain('já pode abrir o Kids de Sofia, sem data para acabar.')
    expect(fraseDoAcessoPreparado({ aparelho: 'PC', nome: 'Sofia' })).toContain(
      'já pode abrir o Kids de Sofia. Se perder',
    )
  })

  test('a faixa da equipe fala com quem olha; sem nome, "desta pessoa"', () => {
    expect(primeiroNome('  Mariana Souza ')).toBe('Mariana')
    expect(primeiroNome('')).toBeNull()
    const comNome = frasesDaFaixaDaEquipe('Mariana Souza')
    expect(`${comNome.olhar.forte} ${comNome.olhar.resto}`).toBe(
      'Você está vendo a área de Mariana só para olhar. Nada muda sem Mariana.',
    )
    expect(`${comNome.mudar.forte}${comNome.mudar.resto}`).toBe(
      'Você pode fazer mudanças agora, como Mariana autorizou.',
    )
    const semNome = frasesDaFaixaDaEquipe(null)
    expect(semNome.olhar.forte).toBe('Você está vendo a área desta pessoa só para olhar.')
    expect(semNome.mudar.resto).toBe(', como esta pessoa autorizou.')
  })

  test('"até HH:MM" só com a data válida, no horário de São Paulo', () => {
    expect(ateQuando('2026-12-17T18:42:00.000Z')).toBe('até 15:42')
    expect(ateQuando('amanhã')).toBeNull()
    expect(ateQuando(undefined)).toBeNull()
  })
})
