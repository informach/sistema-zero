import { describe, expect, test } from 'bun:test'
import { isAulaExploradorMechanic, isAulaFaiscaMechanic } from '../src/activity-games/explorador'
import { xok } from '../src/activity-games/explorador/base'
import {
  K_FRONTEIRA_PEDIDO,
  K_LACUNA_OUTRO,
  K_REVISAO_PEDIDO,
  K_SITUACAO_PEDIDO,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kEscolheuFronteira,
  kEscolheuPorque,
  kEscolheuRevisao,
  kEscolheuSituacao,
  kfronteira,
  kfronteiraSolucao,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  klacunaSolucao,
  kprevisao,
  ksituacao,
  ksituacaoSolucao,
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

describe('kit: a revisão do Arquiteto', () => {
  const revisao = {
    titulo: 'A solução de um colega para 0, 3 e 4',
    linhas: [
      'O 4 vai na centena.',
      'Depois o 0 na dezena.',
      'O 3 na unidade: 403.',
      'Resposta: 403.',
    ],
    pergunta: 'Como fica a linha 2 certa?',
    itens: ['Depois o 3 na dezena.', 'O zero não muda nada.', 'Somar 4 + 3 + 0.'],
  } as const
  const revisaoSolucao = {
    errada: 1,
    falasLinhas: ['A centena vale mais.', '', 'Repete o erro de antes.', 'Vem do erro de antes.'],
    certo: 0,
    falas: ['Isso! 430.', 'Muda: 403 é menor que 430.', 'A soma não diz a ordem.'],
  } as const
  const config = { previsao, revisao }
  const solution = { previsao: 0, revisao: revisaoSolucao }

  test('jogada inicial e erros editoriais', () => {
    expect(kitJogadaInicial(config)).toEqual({
      previsao: null,
      revisaoLinha: null,
      revisaoCorrecao: null,
    })
    expect(kitIssue(config, solution)).toBeNull()
    expect(kitIssue(config, { previsao: 0 })).toContain('revisão')
    expect(kitIssue({ ...config, porque }, { ...solution, porque: porqueSolucao })).toContain(
      'não os dois',
    )
    expect(kitIssue(config, { ...solution, revisao: { ...revisaoSolucao, errada: 3 } })).toContain(
      'linha certa',
    )
    expect(
      kitIssue(
        { ...config, revisao: { ...revisao, linhas: revisao.linhas.slice(0, 3) } },
        solution,
      ),
    ).toContain('linha')
    expect(
      kitIssue(config, {
        ...solution,
        revisao: { ...revisaoSolucao, falasLinhas: ['', '', '', ''] },
      }),
    ).toContain('linha certa')
    expect(kitPlayIssue({}, { revisaoLinha: 0 })).toContain('não tem revisão')
    expect(kitPlayIssue(config, { revisaoLinha: 3 })).toBeNull()
  })

  test('pede a linha, fala das linhas certas, pede a correção e passa com a certa', () => {
    const base = { previsao: 1, revisaoLinha: null, revisaoCorrecao: null }
    const pede = kAvalia(config, solution, base, jogoOk)
    expect(pede.result).toBe('not_yet')
    expect(pede.feedback).toBe(K_REVISAO_PEDIDO)
    expect(pede.marks).toEqual(['revisao', 'previsao-diferente'])
    const certa = kAvalia(config, solution, { ...base, revisaoLinha: 0 }, jogoOk)
    expect(certa.feedback).toBe('A centena vale mais.')
    expect(certa.marks).toEqual(['revisao', 'revisao-linha-0', 'previsao-diferente'])
    const achou = kAvalia(config, solution, { ...base, revisaoLinha: 1 }, jogoOk)
    expect(achou.feedback).toBe('Como fica a linha 2 certa?')
    expect(achou.marks).toEqual(['revisao', 'revisao-corrigir', 'previsao-diferente'])
    const errada = kAvalia(
      config,
      solution,
      { ...base, revisaoLinha: 1, revisaoCorrecao: 2 },
      jogoOk,
    )
    expect(errada.feedback).toBe('A soma não diz a ordem.')
    expect(errada.marks).toEqual([
      'revisao',
      'revisao-corrigir',
      'revisao-correcao-2',
      'previsao-diferente',
    ])
    const ok = kAvalia(config, solution, { ...base, revisaoLinha: 1, revisaoCorrecao: 0 }, jogoOk)
    expect(ok.result).toBe('passed')
    expect(ok.feedback).toBe('Isso! 430.')
  })

  test('o pedido da config, o brinquedo errado antes e a decisão na hora', () => {
    const comPedido = { ...config, revisao: { ...revisao, pedido: 'Revise a solução.' } }
    const play = { previsao: 0, revisaoLinha: null, revisaoCorrecao: null }
    expect(kAvalia(comPedido, solution, play, jogoOk).feedback).toBe('Revise a solução.')
    expect(kAvalia(comPedido, solution, play, jogoOk).marks).toEqual(['revisao', 'previsao-certa'])
    const jogoNao = { ...jogoOk, result: 'not_yet' as const, feedback: 'Ainda não.' }
    expect(kAvalia(config, solution, { ...play, revisaoLinha: 1 }, jogoNao)).toBe(jogoNao)
    expect(kEscolheuRevisao(play, { ...play, revisaoLinha: 2 })).toBe(true)
    expect(kEscolheuPorque(play, { ...play, revisaoCorrecao: 0 })).toBe(true)
    expect(kEscolheuPorque(play, play)).toBe(false)
  })
})

describe('kit: a fronteira do Visionário', () => {
  const fronteira = kfronteira.parse({
    afirmacao: 'Para formar o maior número, o zero sempre vai na unidade.',
    casos: ['2, 5 e 8', '0, 3 e 7', '0, 0 e 4'],
    pergunta: 'Para a afirmação valer, o que precisa estar nos dados?',
    condicoes: [
      'Os cartões não podem ter o 7.',
      'Há um só zero entre os 3 cartões.',
      'Os cartões chegam em ordem.',
    ],
  })
  const fronteiraSolucao = kfronteiraSolucao.parse({
    caso: 2,
    falasCasos: [
      'Sem zero, este caso nem testa a afirmação.',
      '730: o zero vai na unidade. Este caso só confirma.',
      '400: um zero vai na dezena. A afirmação cai!',
    ],
    certa: 1,
    falas: [
      'Com 0, 0 e 4 não tem 7, e mesmo assim cai.',
      'Isso! Com um só zero, ela vale.',
      'A ordem de chegada não muda o maior número.',
    ],
  })
  const config = { previsao, fronteira }
  const solution = { previsao: 0, fronteira: fronteiraSolucao }

  test('jogada inicial e erros editoriais', () => {
    expect(kitJogadaInicial(config)).toEqual({
      previsao: null,
      fronteiraCaso: null,
      fronteiraCondicao: null,
    })
    expect(kitIssue(config, solution)).toBeNull()
    expect(kitIssue(config, { previsao: 0 })).not.toBeNull()
    expect(kitIssue({ ...config, porque }, { ...solution, porque: porqueSolucao })).not.toBeNull()
    expect(kitIssue({ previsao }, { previsao: 0 })).not.toBeNull()
    expect(kitPlayIssue({}, { fronteiraCaso: 0 })).not.toBeNull()
    expect(kitPlayIssue(config, { previsao: 0, fronteiraCaso: 2, fronteiraCondicao: 1 })).toBeNull()
    expect(() => kfronteira.parse({ ...fronteira, casos: ['a', 'a', 'b'] })).toThrow()
  })

  test('pede o caso, fala dos que não testam, pede a condição e passa com a certa', () => {
    const base = { previsao: 1, fronteiraCaso: null, fronteiraCondicao: null }
    const pede = kAvalia(config, solution, base, jogoOk)
    expect(pede.result).toBe('not_yet')
    expect(pede.feedback).toBe(K_FRONTEIRA_PEDIDO)
    expect(pede.marks).toEqual(['fronteira', 'previsao-diferente'])
    const confirma = kAvalia(config, solution, { ...base, fronteiraCaso: 1 }, jogoOk)
    expect(confirma.feedback).toBe('730: o zero vai na unidade. Este caso só confirma.')
    expect(confirma.marks).toEqual(['fronteira', 'fronteira-caso-1', 'previsao-diferente'])
    const achou = kAvalia(config, solution, { ...base, fronteiraCaso: 2 }, jogoOk)
    expect(achou.feedback).toBe('400: um zero vai na dezena. A afirmação cai!')
    expect(achou.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-diferente'])
    const errada = kAvalia(
      config,
      solution,
      { ...base, fronteiraCaso: 2, fronteiraCondicao: 0 },
      jogoOk,
    )
    expect(errada.feedback).toBe('Com 0, 0 e 4 não tem 7, e mesmo assim cai.')
    expect(errada.marks).toEqual([
      'fronteira',
      'fronteira-condicao',
      'fronteira-condicao-0',
      'previsao-diferente',
    ])
    const ok = kAvalia(
      config,
      solution,
      { ...base, fronteiraCaso: 2, fronteiraCondicao: 1 },
      jogoOk,
    )
    expect(ok.result).toBe('passed')
    expect(ok.feedback).toBe('Isso! Com um só zero, ela vale.')
  })

  test('o pedido da config, a previsão antes, o brinquedo errado antes e a decisão na hora', () => {
    const comPedido = { ...config, fronteira: { ...fronteira, pedido: 'Isso vale sempre?' } }
    const play = { previsao: 0, fronteiraCaso: null, fronteiraCondicao: null }
    expect(kAvalia(comPedido, solution, play, jogoOk).feedback).toBe('Isso vale sempre?')
    expect(kAvalia(comPedido, solution, play, jogoOk).marks).toEqual([
      'fronteira',
      'previsao-certa',
    ])
    expect(kAvalia(config, solution, { ...play, previsao: null }, jogoOk).marks).toEqual([
      'previsao',
    ])
    const jogoNao = { ...jogoOk, result: 'not_yet' as const, feedback: 'Ainda não.' }
    expect(kAvalia(config, solution, { ...play, fronteiraCaso: 2 }, jogoNao)).toBe(jogoNao)
    expect(kEscolheuFronteira(play, { ...play, fronteiraCaso: 1 })).toBe(true)
    expect(kEscolheuPorque(play, { ...play, fronteiraCondicao: 0 })).toBe(true)
    expect(kEscolheuPorque(play, play)).toBe(false)
  })
})

describe('kit: a situação nova do Realizador', () => {
  const situacao = ksituacao.parse({
    contexto: 'Um aplicativo pede um código de 3 dígitos usando 2, 7 e 0. Qual é o maior?',
    metodos: [
      'Somar os dígitos: 2 + 7 + 0',
      'Pôr o maior dígito na casa que vale mais',
      'Usar um código fácil de lembrar',
    ],
    pergunta: 'Por que esse caminho dá o maior código?',
    razoes: [
      'Cada casa vale 10 vezes a da direita.',
      'Porque códigos sempre começam pelo maior dígito.',
      'Porque o zero não conta em nenhuma casa.',
    ],
  })
  const situacaoSolucao = ksituacaoSolucao.parse({
    metodo: 1,
    falasMetodos: [
      'A soma dá 9 para qualquer ordem: não escolhe o código.',
      'Isso: é a mesma ideia da aula, o valor da casa.',
      'Faz sentido na vida, mas não é a matemática da aula.',
    ],
    certa: 0,
    falas: [
      'Isso! 720 é o maior: o 7 vale 700 na centena.',
      'Nem todo código começa assim: é a casa que decide.',
      'O zero conta: ele segura a casa vazia.',
    ],
  })
  const config = { previsao, situacao }
  const solution = { previsao: 0, situacao: situacaoSolucao }

  test('jogada inicial e erros editoriais', () => {
    expect(kitJogadaInicial(config)).toEqual({
      previsao: null,
      situacaoMetodo: null,
      situacaoRazao: null,
    })
    expect(kitIssue(config, solution)).toBeNull()
    expect(kitIssue(config, { previsao: 0 })).not.toBeNull()
    expect(kitIssue({ ...config, porque }, { ...solution, porque: porqueSolucao })).not.toBeNull()
    expect(kitIssue({ previsao }, { previsao: 0 })).not.toBeNull()
    expect(kitPlayIssue({}, { situacaoMetodo: 0 })).not.toBeNull()
    expect(kitPlayIssue(config, { previsao: 0, situacaoMetodo: 1, situacaoRazao: 0 })).toBeNull()
    expect(() => ksituacao.parse({ ...situacao, metodos: ['a', 'a', 'b'] })).toThrow()
  })

  test('pede o caminho, fala dos que não servem, pede a razão e passa com a certa', () => {
    const base = { previsao: 1, situacaoMetodo: null, situacaoRazao: null }
    const pede = kAvalia(config, solution, base, jogoOk)
    expect(pede.result).toBe('not_yet')
    expect(pede.feedback).toBe(K_SITUACAO_PEDIDO)
    expect(pede.marks).toEqual(['situacao', 'previsao-diferente'])
    const vida = kAvalia(config, solution, { ...base, situacaoMetodo: 2 }, jogoOk)
    expect(vida.feedback).toBe('Faz sentido na vida, mas não é a matemática da aula.')
    expect(vida.marks).toEqual(['situacao', 'situacao-metodo-2', 'previsao-diferente'])
    const achou = kAvalia(config, solution, { ...base, situacaoMetodo: 1 }, jogoOk)
    expect(achou.feedback).toBe('Isso: é a mesma ideia da aula, o valor da casa.')
    expect(achou.marks).toEqual(['situacao', 'situacao-razao', 'previsao-diferente'])
    const errada = kAvalia(
      config,
      solution,
      { ...base, situacaoMetodo: 1, situacaoRazao: 2 },
      jogoOk,
    )
    expect(errada.feedback).toBe('O zero conta: ele segura a casa vazia.')
    expect(errada.marks).toEqual([
      'situacao',
      'situacao-razao',
      'situacao-razao-2',
      'previsao-diferente',
    ])
    const ok = kAvalia(config, solution, { ...base, situacaoMetodo: 1, situacaoRazao: 0 }, jogoOk)
    expect(ok.result).toBe('passed')
    expect(ok.feedback).toBe('Isso! 720 é o maior: o 7 vale 700 na centena.')
  })

  test('o pedido da config, a previsão antes, o brinquedo errado antes e a decisão na hora', () => {
    const comPedido = { ...config, situacao: { ...situacao, pedido: 'E no dia a dia?' } }
    const play = { previsao: 0, situacaoMetodo: null, situacaoRazao: null }
    expect(kAvalia(comPedido, solution, play, jogoOk).feedback).toBe('E no dia a dia?')
    expect(kAvalia(comPedido, solution, play, jogoOk).marks).toEqual(['situacao', 'previsao-certa'])
    expect(kAvalia(config, solution, { ...play, previsao: null }, jogoOk).marks).toEqual([
      'previsao',
    ])
    const jogoNao = { ...jogoOk, result: 'not_yet' as const, feedback: 'Ainda não.' }
    expect(kAvalia(config, solution, { ...play, situacaoMetodo: 1 }, jogoNao)).toBe(jogoNao)
    expect(kEscolheuSituacao(play, { ...play, situacaoMetodo: 1 })).toBe(true)
    expect(kEscolheuPorque(play, { ...play, situacaoRazao: 0 })).toBe(true)
    expect(kEscolheuPorque(play, play)).toBe(false)
  })
})
