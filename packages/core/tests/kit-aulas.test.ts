import { describe, expect, test } from 'bun:test'
import { isAulaExploradorMechanic, isAulaFaiscaMechanic } from '../src/activity-games/explorador'
import { xok } from '../src/activity-games/explorador/base'
import {
  K_LACUNA_OUTRO,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  klacunaSolucao,
  kprevisao,
} from '../src/activity-games/explorador/kit-aulas'

const previsao = { pergunta: 'O maior número muda?', opcoes: ['Muda', 'Não muda'] } as const
const porque = {
  pergunta: 'Por que o 0 não vai na frente?',
  itens: ['Porque vira um número menor.', 'Porque o 0 não vale nada.', 'Testei e deu.'],
} as const
const porqueSolucao = {
  certo: 0,
  falas: ['Isso!', 'O 0 guarda a casa.', 'Testar não prova.'],
} as const
const jogoOk = xok('Isso! 430.', 'Montou 430.')

describe('kit das aulas do Construtor e do Inventor', () => {
  test('as mecânicas aula_con_ e aula_inv_ mostram algarismos', () => {
    expect(isAulaExploradorMechanic('aula_con_casas')).toBe(true)
    expect(isAulaExploradorMechanic('aula_inv_restos')).toBe(true)
    expect(isAulaFaiscaMechanic('aula_con_casas')).toBe(false)
    expect(isAulaFaiscaMechanic('aula_inv_restos')).toBe(false)
    expect(isAulaFaiscaMechanic('aula_ninhos')).toBe(true)
  })

  test('sem previsão nem porquê, o Construtor passa como o brinquedo', () => {
    expect(kAvalia({}, {}, {}, jogoOk)).toBe(jogoOk)
    expect(kitJogadaInicial({})).toEqual({})
    expect(kitIssue({}, {})).toBeNull()
  })

  test('Inventor: falta a previsão, depois o porquê, com a comparação', () => {
    const config = { previsao, porque }
    const solution = { previsao: 1, porque: porqueSolucao }
    expect(kitJogadaInicial(config)).toEqual({ previsao: null, porque: null })
    expect(kAvalia(config, solution, { previsao: null }, jogoOk).marks).toEqual(['previsao'])
    const semPorque = kAvalia(config, solution, { previsao: 0, porque: null }, jogoOk)
    expect(semPorque.result).toBe('not_yet')
    expect(semPorque.marks).toEqual(['porque', 'previsao-diferente'])
    const errado = kAvalia(config, solution, { previsao: 1, porque: 2 }, jogoOk)
    expect(errado.feedback).toBe('Testar não prova.')
    expect(errado.marks).toEqual(['porque', 'porque-2', 'previsao-certa'])
    const certo = kAvalia(config, solution, { previsao: 1, porque: 0 }, jogoOk)
    expect(certo.result).toBe('passed')
    expect(certo.feedback).toBe('Isso!')
  })

  test('o brinquedo errado volta antes do porquê', () => {
    const config = { previsao, porque }
    const solution = { previsao: 1, porque: porqueSolucao }
    const jogoErrado = {
      result: 'not_yet' as const,
      feedback: 'Ainda não.',
      summary: '',
      marks: ['casa-0'],
    }
    expect(kAvalia(config, solution, { previsao: 0, porque: null }, jogoErrado)).toBe(jogoErrado)
  })

  test('erros editoriais do kit', () => {
    expect(kitIssue({ porque }, {})).not.toBeNull()
    expect(kitIssue({ previsao, porque }, { porque: porqueSolucao })).not.toBeNull()
    expect(kitIssue({ previsao, porque }, { previsao: 2, porque: porqueSolucao })).not.toBeNull()
    expect(kitIssue({ previsao }, { previsao: 0 })).not.toBeNull()
    expect(kitPlayIssue({}, { previsao: 0 })).not.toBeNull()
    expect(kitPlayIssue({ previsao }, { previsao: 2 })).not.toBeNull()
    expect(kitPlayIssue({}, { porque: 1 })).not.toBeNull()
    expect(kprevisao.safeParse({ pergunta: 'x', opcoes: ['a', 'a'] }).success).toBe(false)
  })

  test('o registro: falta, errado com o porquê, certo', () => {
    const lacunas = [
      {
        certo: 110,
        erros: [{ valor: 190, fala: 'Uma hora tem 60.' }],
        outro: 'Some os três trechos.',
      },
      { certo: 4 },
    ]
    for (const lacuna of lacunas) expect(klacunaSolucao.safeParse(lacuna).success).toBe(true)
    expect(klacunaSolucao.safeParse({ certo: 4, erros: [{ valor: 4, fala: 'x' }] }).success).toBe(
      false,
    )
    expect(kConfereRegistro(lacunas, [])).toEqual({ tipo: 'falta', indice: 0 })
    const errado = kConfereRegistro(lacunas, [190, null])
    expect(errado.tipo).toBe('errado')
    if (errado.tipo === 'errado') {
      expect(errado.avaliacao.feedback).toBe('Uma hora tem 60.')
      expect(errado.avaliacao.marks).toEqual(['lacuna', 'lacuna-0'])
    }
    const outro = kConfereRegistro(lacunas, [150])
    expect(outro.tipo === 'errado' && outro.avaliacao.feedback).toBe('Some os três trechos.')
    const padrao = kConfereRegistro(lacunas, [110, 5])
    expect(padrao.tipo === 'errado' && padrao.avaliacao.feedback).toBe(K_LACUNA_OUTRO)
    expect(kConfereRegistro(lacunas, [110, null])).toEqual({ tipo: 'falta', indice: 1 })
    expect(kConfereRegistro(lacunas, [110, null], { ate: 1 })).toEqual({ tipo: 'certo' })
    expect(kConfereRegistro(lacunas, [110, 4])).toEqual({ tipo: 'certo' })
    expect(kDigitou([110, null], [110, 4])).toBe(true)
    expect(kDigitou([110, 4], [110, 4])).toBe(false)
  })
})
