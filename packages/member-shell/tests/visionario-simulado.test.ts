import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { justificationPartsAnswer } from '@sistemazero/core/activity-interactions'
import {
  aulaDaHabilidade,
  corrigir,
  EXPLICADA,
  estadoDaResposta,
  lerSimulado,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  aberturaDoArquiteto,
  limiteDaParte,
  metasDoArquiteto,
  pontosPorTrecho,
} from '../src/components/activity-library/explorador-simulado/modelo-arquiteto-telas'
import {
  CONSULTA_DO_VISIONARIO,
  escoposDoDia,
  estimativaNaCorrecao,
  estimativasEConsulta,
  lembreteDaSegundaVolta,
  partesEmBranco,
  planoDeHojeCumprido,
  puladasPorMotivo,
  rotuloDoTreinoDoVisionario,
  temPlanoDoDia,
  textoDaPrimeiraVoltaDoVisionario,
  textoDoNivel,
  textosDaAberturaDoVisionario,
} from '../src/components/activity-library/explorador-simulado/modelo-visionario'
import {
  manifestoDoSimulado,
  PROVAS_DO_VISIONARIO,
  simuladoDoVisionarioDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from './support/simulado-falso'

const content = tentativaDoSimulado(simuladoDoVisionarioDeTeste()).view().content

test('lerSimulado: no Visionário, as faixas da estimativa, os rótulos do item c e a aula do Visionário', () => {
  expect(content.ageBand).toBe('visionario')
  const simulado = lerSimulado(content)!
  expect(simulado.questoes.map((q) => q.tipo)).toEqual([
    'escolha',
    'numero',
    'escolha',
    'numero',
    'numero',
    'explicacao',
    'escolha',
    'numero',
    'escolha',
  ])
  expect(simulado.questoes[0]?.estimativa).toEqual(['bem pouco', 'perto do meio', 'muito'])
  expect(simulado.questoes[1]?.estimativa).toBeUndefined()
  expect(simulado.questoes[5]?.partes?.map((p) => p.label)).toEqual([
    'O que o modelo prevê',
    'Por que deixa de valer',
    'O que eu mudaria',
  ])
  expect(simulado.questoes[5]?.item).toMatchObject({ letra: 'c', primeiro: 3 })
  expect(aulaDaHabilidade('visionario-aula-42')).toBe(42)
  expect(rotuloDoTreinoDoVisionario(12)).toBe('Treinar: jogo 12 · Equações e sistemas')
  // O plano do dia só nas objetivas (a 2ª fase segue numa sessão).
  expect(temPlanoDoDia(simulado)).toBe(false)
  const objetiva = lerSimulado(
    tentativaDoSimulado(simuladoDoVisionarioDeTeste({ objetiva: true })).view().content,
  )!
  expect(objetiva.questoes.every((q) => q.tipo !== 'explicacao')).toBe(true)
  expect(temPlanoDoDia(objetiva)).toBe(true)
  expect(escoposDoDia(objetiva).map(([, nome]) => nome)).toEqual([
    'A prova toda (2h30)',
    '2 trechos hoje',
    '1 trecho hoje',
  ])
  expect(textosDaAberturaDoVisionario(objetiva).subtitulo).toContain(
    'Escolha como vai fazer e quanto faz hoje; dá para mudar nas pausas.',
  )
  expect(textosDaAberturaDoVisionario(simulado).cartoes[1]?.[0]).toBe('O item c em três partes')
})

test('o item c com os rótulos da questão: a answer junta com eles e cabe no limite', () => {
  const c = lerSimulado(content)!.questoes[5]!
  const partes = { claim: 'Dia 21.', reason: 'O público acaba.', check: '' }
  const estado = estadoDaResposta(c, EXPLICADA, true, { texto: '', partes, nota: 6 })
  expect(estado).toEqual({
    kind: 'justification',
    answer: 'O que o modelo prevê: Dia 21.\nPor que deixa de valer: O público acaba.',
    parts: partes,
    selfGrade: 6,
  })
  expect(estado.kind === 'justification' && estado.answer).toBe(
    justificationPartsAnswer(partes, c.partes),
  )
  // Rótulos de até 60 caracteres: a junção das três partes cheias cabe no maxLength.
  const rotulos = ['a'.repeat(60), 'b'.repeat(60), 'c'.repeat(60)]
  const prompts = rotulos.map((label) => ({ label, placeholder: 'x' }))
  for (const limite of [600, 1200, 4000]) {
    const longa = 'x'.repeat(limiteDaParte(limite, rotulos))
    expect(
      justificationPartsAnswer({ claim: longa, reason: longa, check: longa }, prompts).length,
    ).toBeLessThanOrEqual(limite)
  }
  expect(partesEmBranco(c, partes)).toBe(
    'Ainda em branco: o que eu mudaria. Dá para guardar assim e voltar depois.',
  )
  expect(partesEmBranco(c, { claim: 'a', reason: 'b', check: 'c' })).toBeNull()
})

test('a correção traz a faixa certa e o Investigue; a estimativa e o resultado em palavras', () => {
  const tentativa = tentativaDoSimulado(simuladoDoVisionarioDeTeste(), {
    respostas: ['a', '70', null, '10', '19', 'Dia 21.', 'a', '14', null],
  })
  const view = tentativa.view()
  const simulado = lerSimulado(view.content)!
  const correcao = corrigir(simulado, view)!
  expect(correcao[0]?.faixaCerta).toBe(1)
  expect(correcao[0]?.investigue?.kind).toBe('linear-vs-factor')
  expect(correcao[5]?.investigue?.kind).toBe('model-vs-data')
  const q0 = simulado.questoes[0]!
  const c0 = correcao[0]!
  expect(estimativaNaCorrecao(q0, c0, 1)).toBe('Sua estimativa: “perto do meio”, na faixa certa.')
  expect(estimativaNaCorrecao(q0, c0, 2)).toBe(
    'Sua estimativa: “muito”. A resposta estava em “perto do meio”.',
  )
  expect(estimativaNaCorrecao(q0, c0, null)).toBe(
    'Você não estimou nesta. A resposta estava em “perto do meio”.',
  )
  expect(estimativaNaCorrecao(simulado.questoes[1]!, correcao[1]!, null)).toBeNull()
  const est = simulado.questoes.map((_, i) => (i === 0 ? 1 : i === 2 ? 0 : null)) as (
    | 0
    | 1
    | 2
    | null
  )[]
  const cons = simulado.questoes.map((_, i) => i === 2)
  expect(estimativasEConsulta(simulado, correcao, est, cons)).toEqual([
    'Estimativas: na faixa certa em 1 de 2.',
    'Abriu a folha de consulta em 1 questão.',
  ])
  expect(
    estimativasEConsulta(
      simulado,
      correcao,
      simulado.questoes.map(() => null),
      simulado.questoes.map(() => false),
    ),
  ).toEqual(['Você não estimou antes da conta.', 'Não abriu a folha de consulta.'])
  const motivos = simulado.questoes.map((_, i) =>
    i === 2 ? 'long' : i === 8 ? 'long' : i === 6 ? 'none' : null,
  ) as ('long' | 'none' | null)[]
  expect(puladasPorMotivo(simulado, correcao, motivos)).toEqual([
    'Pulou (a conta é longa): 3, 7; acertou 0 depois.',
  ])
})

test('a segunda volta lembra o motivo; o plano do dia; o nível do adulto; a folha de consulta', () => {
  const simulado = lerSimulado(content)!
  expect(lembreteDaSegundaVolta('long', false)).toEqual({
    titulo: 'Segunda volta · você pulou: a conta é longa',
    dica: 'Estime antes e risque as que fogem da faixa. Talvez baste a conta que decide entre as que sobram.',
  })
  expect(lembreteDaSegundaVolta('none', false).titulo).toBe('Segunda volta · você pulou esta')
  expect(lembreteDaSegundaVolta('none', false).dica).toContain('na OBMEP, errar não desconta')
  expect(lembreteDaSegundaVolta('none', true).dica).toContain('No Canguru, a errada desconta')
  const motivos = simulado.questoes.map((_, i) =>
    i === 1 ? 'start' : i === 6 ? 'none' : null,
  ) as ('start' | 'none' | null)[]
  expect(textoDaPrimeiraVoltaDoVisionario(simulado, [1, 4, 6], motivos)).toBe(
    '3 questões ficaram para a segunda volta: 2 (não sei por onde começar), 4b, 5.',
  )
  // O plano do dia conta os trechos desta sessão.
  expect(planoDeHojeCumprido(null, 3, 0)).toBe(false)
  expect(planoDeHojeCumprido(1, 0, 0)).toBe(true)
  expect(planoDeHojeCumprido(2, 0, 0)).toBe(false)
  expect(planoDeHojeCumprido(2, 1, 0)).toBe(true)
  expect(planoDeHojeCumprido(1, 1, 1)).toBe(true)
  // Sem a escolha, "Acertos e tempo".
  expect(textoDoNivel(null)).toBe(
    'O adulto vê os acertos, o tempo de cada trecho, o que os enganos indicam e o que treinar. Como você conferiu, as estimativas, a consulta e os motivos de pular ficam com você. Dá para mudar depois.',
  )
  expect(textoDoNivel('done')).toContain('O adulto vê só que você entregou e quando.')
  expect(CONSULTA_DO_VISIONARIO).toHaveLength(12)
  expect(new Set(CONSULTA_DO_VISIONARIO.map((c) => c.id)).size).toBe(12)
})

test('as provas v2 do Visionário que já existem abrem no player', () => {
  for (const prova of PROVAS_DO_VISIONARIO) {
    if (!manifestoDoSimulado(prova)) continue
    const view = tentativaDoSimulado(simuladoPublicado(prova)).view()
    expect(view.content.ageBand, prova).toBe('visionario')
    expect(lerSimulado(view.content), prova).not.toBeNull()
  }
})

test('as metas e a regra dos pontos são as de cada prova, como no Arquiteto', () => {
  const prova = (nome: (typeof PROVAS_DO_VISIONARIO)[number]) => {
    const simulado = lerSimulado(tentativaDoSimulado(simuladoPublicado(nome)).view().content)!
    const abertura = aberturaDoArquiteto(simulado, textosDaAberturaDoVisionario(simulado))
    return { simulado, abertura, ...metasDoArquiteto(simulado) }
  }
  for (const nome of ['visionario/canguru-j', 'visionario/canguru-s'] as const) {
    const { simulado, abertura, metas, padrao } = prova(nome)
    expect([nome, metas, padrao]).toEqual([nome, [25, 33, 40], 33])
    expect(pontosPorTrecho(simulado)).toEqual([3, 4, 5])
    expect(abertura.subtitulo).toContain('As 10 primeiras valem 3 pontos')
    expect(abertura.ouvir.join(' ')).toContain('Errar tira um quarto do valor da questão')
  }
  const primeira = prova('visionario/obmep-3-fase-1')
  expect([primeira.metas, primeira.padrao]).toEqual([[30, 38, 45], 38])
  expect(primeira.abertura.subtitulo).not.toContain('pontos')
  const segunda = prova('visionario/obmep-3-fase-2')
  expect([segunda.metas, segunda.padrao]).toEqual([[45, 60, 75], 60])
  // Na 2ª fase não há alternativa para riscar.
  expect(segunda.abertura.cartoes.map(([nome]) => nome)).toEqual([
    'Folha de consulta',
    'O item c em três partes',
    'Pular com motivo',
    'Correção com Investigue',
  ])
  expect(segunda.abertura.ouvir.join(' ')).not.toMatch(/risc|risqu/i)
})

// HappyDOM só no processo filho, como no Simulado do Arquiteto.
test('Simulado do Visionário: consulta, estimativa, pular com motivo, plano do dia, nível do adulto e Investigue, só com toques, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/visionario-simulado-dom.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 50_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${out}${err}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b4 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 55_000)
