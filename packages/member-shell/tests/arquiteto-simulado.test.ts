import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { justificationPartsAnswer } from '@sistemazero/core/activity-interactions'
import { canguruBaseOf, canguruQuestionPoints } from '@sistemazero/core/activity-learning'
import {
  aulaDaHabilidade,
  type Correcao,
  corrigir,
  EXPLICADA,
  estadoDaResposta,
  lerSimulado,
  type NotaDoItem,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  aberturaDoArquiteto,
  avisoDeEntregaDoArquiteto,
  enganosDoResultado,
  fraseDaMeta,
  limiteDaParte,
  metasDoArquiteto,
  notaSugerida,
  planoEOQueAconteceu,
  pontosNoCanguru,
  pontosPorTrecho,
  resumoDosItensC,
  rotuloDoTreinoDoArquiteto,
  textoDaNotaSugerida,
  textosDaPausaDoArquiteto,
  valeTreinarNoArquiteto,
} from '../src/components/activity-library/explorador-simulado/modelo-arquiteto-telas'
import {
  manifestoDoSimulado,
  PROVAS_DO_ARQUITETO,
  simuladoDoArquitetoDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from './support/simulado-falso'

const content = tentativaDoSimulado(simuladoDoArquitetoDeTeste()).view().content

test('lerSimulado: no Arquiteto, escolha, número e a questão em itens; aula do Arquiteto', () => {
  expect(content.ageBand).toBe('arquiteto')
  const simulado = lerSimulado(content)
  expect(simulado?.questoes.map((q) => q.tipo)).toEqual([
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
  expect(simulado?.questoes[5]?.item).toMatchObject({ letra: 'c', primeiro: 3 })
  expect(aulaDaHabilidade('arquiteto-aula-38')).toBe(38)
  expect(rotuloDoTreinoDoArquiteto(19)).toBe('Treinar: jogo 19 · Grupos e duplas')
  // A explicada fora do Inventor e do Arquiteto não abre.
  expect(lerSimulado({ ...content, ageBand: 'construtor' })).toBeNull()
})

test('o item c em partes: a answer é a junção, com a nota; o branco não leva parte nem nota', () => {
  const c = lerSimulado(content)!.questoes[5]!
  const partes = { claim: 'Não.', reason: 'Sempre par.', check: '' }
  const estado = estadoDaResposta(c, EXPLICADA, true, {
    texto: justificationPartsAnswer(partes),
    partes,
    nota: 6,
  })
  expect(estado).toEqual({
    kind: 'justification',
    answer: 'O que vou mostrar: Não.\nPor quê: Sempre par.',
    parts: partes,
    selfGrade: 6,
  })
  const vazias = { claim: ' ', reason: '', check: '' }
  expect(estadoDaResposta(c, null, true, { texto: '', partes: vazias, nota: 2 })).toEqual({
    kind: 'justification',
    answer: '',
    blank: true,
  })
  // A junção sempre cabe no limite da questão (600 aqui).
  const longa = 'x'.repeat(limiteDaParte(600))
  expect(
    justificationPartsAnswer({ claim: longa, reason: longa, check: longa }).length,
  ).toBeLessThanOrEqual(600)
})

test('a correção traz o tipo do engano (da escolha e do erro típico do número), o outro caminho e o E se', () => {
  const tentativa = tentativaDoSimulado(simuladoDoArquitetoDeTeste(), {
    respostas: ['a', '70', null, '10', '19', 'Par.', 'a', '14', null],
  })
  const view = tentativa.view()
  const simulado = lerSimulado(view.content)!
  const correcao = corrigir(simulado, view)!
  expect(correcao[0]).toMatchObject({ acertou: false, tipoDaSua: 'question' })
  expect(correcao[0]?.outroCaminho?.label).toBe('em símbolos')
  expect(correcao[0]?.eSe?.prompt).toContain('E se')
  expect(Object.keys(correcao[0]?.tipoDe ?? {}).sort()).toEqual(['a', 'b', 'd', 'e'])
  expect(correcao[1]).toMatchObject({ acertou: false, tipoDaSua: 'cases' })
  expect(correcao[5]?.comparacao?.better).toBe(1)
  expect(enganosDoResultado(simulado, correcao)).toEqual([
    'Respondeu outra pergunta: questões 1, 5',
    'Contou casos de menos ou de mais: questões 2, 6',
    'Em branco: 2. Na correção, cada uma tem o seu caminho.',
  ])
})

test('o aviso de entrega lembra a regra da prova; a pausa compara com a meta; a nota sugerida', () => {
  const simulado = lerSimulado(content)!
  const resp = simulado.questoes.map((_, i) => (i === 0 ? null : 'x'))
  expect(avisoDeEntregaDoArquiteto(simulado, resp, 0)).toBe(
    'Falta 1 questão. Quer entregar mesmo assim? Na OBMEP, errar não desconta: nas que faltam, risque o que não faz sentido e escolha entre as que sobram.',
  )
  const canguru = lerSimulado(
    tentativaDoSimulado(simuladoDoArquitetoDeTeste({ titulo: 'Canguru B · teste' })).view().content,
  )!
  expect(avisoDeEntregaDoArquiteto(canguru, resp, 1)).toContain(
    'No Canguru, a errada tira um quarto dos pontos da questão: só arrisque se tiver descartado alternativas.',
  )
  // Só falta número: sem o lembrete de riscar.
  const soNumero = simulado.questoes.map((_, i) => (i === 1 ? null : 'x'))
  expect(avisoDeEntregaDoArquiteto(simulado, soNumero, 0)).toBe(
    'Falta 1 questão. Quer entregar mesmo assim?',
  )
  const passou = textosDaPausaDoArquiteto({
    meta: 30,
    estrategia: 'two_passes',
    tempoDoTrecho: 41 * 60_000,
    semResposta: 2,
    verificar: 1,
  })
  expect(passou).toEqual({
    plano: 'Meta deste trecho: 30 min. Você levou 41 min. Estratégia: duas voltas.',
    ficaram: '2 sem resposta e 1 para verificar: entram na segunda volta.',
    dica: 'Passou da meta. No próximo trecho, vale pular mais cedo e deixar a questão para a segunda volta.',
  })
  expect(
    textosDaPausaDoArquiteto({
      meta: 45,
      estrategia: 'order',
      tempoDoTrecho: 20 * 60_000,
      semResposta: 0,
      verificar: 0,
    }).dica,
  ).toBe('Dentro da meta. Se sobrar tempo no fim, ele vai para as que ficaram.')
  expect([0, 1, 2, 3].map(notaSugerida)).toEqual([0, 2, 6, 10])
  expect(textoDaNotaSugerida(2)).toBe(
    'Pelos critérios marcados: 6 pontos (dois critérios). Você decide.',
  )
  expect(
    planoEOQueAconteceu({
      estrategia: 'two_passes',
      meta: 38,
      trechos: [30 * 60_000, 40 * 60_000],
      depois: 12 * 60_000,
    }),
  ).toEqual([
    'Duas voltas, meta de 38 min por trecho.',
    'Trecho 1: meta 38 min · levou 30 min',
    'Trecho 2: meta 38 min · levou 40 min',
    'Segunda volta e revisão: 12 min',
  ])
})

test('as provas v2 do Arquiteto que já existem abrem no player', () => {
  for (const prova of PROVAS_DO_ARQUITETO) {
    if (!manifestoDoSimulado(prova)) continue
    const view = tentativaDoSimulado(simuladoPublicado(prova)).view()
    expect(view.content.ageBand, prova).toBe('arquiteto')
    expect(lerSimulado(view.content), prova).not.toBeNull()
  }
})

const prova = (nome: (typeof PROVAS_DO_ARQUITETO)[number]) => {
  const publicacao = simuladoPublicado(nome)
  const simulado = lerSimulado(tentativaDoSimulado(publicacao).view().content)
  if (!simulado) throw new Error(`Não abriu: ${nome}`)
  return { publicacao, simulado }
}

test('a meta de tempo é a de cada prova e a frase diz quando ela termina', () => {
  const metas = (nome: (typeof PROVAS_DO_ARQUITETO)[number]) => {
    const { simulado } = prova(nome)
    const regua = metasDoArquiteto(simulado)
    return { ...regua, frases: regua.metas.map((m) => fraseDaMeta(simulado, m)) }
  }
  const CALMA = ' A prova de verdade dá menos tempo: essa meta é para treinar com calma.'
  for (const canguru of ['arquiteto/canguru-b', 'arquiteto/canguru-c'] as const)
    expect(metas(canguru)).toEqual({
      metas: [25, 33, 40],
      padrao: 33,
      frases: [
        'Com 25 minutos por trecho, você termina em 1h15.',
        'Com 33 minutos por trecho, você termina em 1h39.',
        `Com 40 minutos por trecho, você termina em 2h.${CALMA}`,
      ],
    })
  expect(metas('arquiteto/obmep-2-fase-1')).toEqual({
    metas: [30, 38, 45],
    padrao: 38,
    frases: [
      'Com 30 minutos por trecho, você termina em 2h.',
      'Com 38 minutos por trecho, você termina em 2h32.',
      `Com 45 minutos por trecho, você termina em 3h.${CALMA}`,
    ],
  })
  expect(metas('arquiteto/obmep-2-fase-2')).toEqual({
    metas: [45, 60, 75],
    padrao: 60,
    frases: [
      'Com 45 minutos por trecho, você termina em 2h15.',
      'Com 60 minutos por trecho, você termina em 3h.',
      `Com 75 minutos por trecho, você termina em 3h45.${CALMA}`,
    ],
  })
})

test('Canguru: quanto vale cada trecho é o que está no banco, e o resultado faz a conta do desconto', () => {
  for (const nome of ['arquiteto/canguru-b', 'arquiteto/canguru-c'] as const) {
    const { publicacao, simulado } = prova(nome)
    const familias = (publicacao.variants[0]?.steps ?? []).map((s) => s.learning?.problemFamilyKey)
    const pontos = pontosPorTrecho(simulado)
    expect(simulado.questoes.map((q) => pontos?.[q.trecho] ?? null)).toEqual(
      familias.map(canguruQuestionPoints),
    )
    expect(canguruBaseOf(familias)).toBe(30)
    const { subtitulo, subtituloCurto, ouvir } = aberturaDoArquiteto(simulado)
    const regra =
      'As 10 primeiras valem 3 pontos, as 10 do meio valem 4 e as 10 últimas valem 5. Errar tira um quarto do valor da questão; deixar em branco não tira nada. Todos começam com 30 pontos.'
    for (const texto of [subtitulo, subtituloCurto, ouvir.join(' ')]) expect(texto).toContain(regra)
    const feita = (erradas: number[], brancos: number[] = []) =>
      simulado.questoes.map(
        (_, i) =>
          ({
            escolha: brancos.includes(i) ? null : 'a',
            acertou: !erradas.includes(i) && !brancos.includes(i),
          }) as Correcao,
      )
    expect(pontosNoCanguru(simulado, feita([]))).toBe(
      'Pelas regras do Canguru: 120 de 120 pontos. Com os 30 que todos ganham no começo, 150 de 150.',
    )
    // Só a 30 errada: 115 − 1,25.
    expect(pontosNoCanguru(simulado, feita([29]))).toBe(
      'Pelas regras do Canguru: 113,75 de 120 pontos. Com os 30 que todos ganham no começo, 143,75 de 150.',
    )
    expect(pontosNoCanguru(simulado, feita([], [29]))).toContain(': 115 de 120 pontos.')
    expect(pontosNoCanguru(simulado, feita(simulado.questoes.map((_, i) => i)))).toBe(
      'Pelas regras do Canguru: −30 de 120 pontos. Com os 30 que todos ganham no começo, 0 de 150.',
    )
  }
  const { simulado } = prova('arquiteto/obmep-2-fase-1')
  expect(pontosPorTrecho(simulado)).toBeNull()
  expect(aberturaDoArquiteto(simulado).subtitulo).not.toContain('valem')
})

test('2ª fase: a abertura fala da explicação, e o item c conta pela nota da própria pessoa', () => {
  const { simulado } = prova('arquiteto/obmep-2-fase-2')
  const nomes = aberturaDoArquiteto(simulado).cartoes.map(([nome]) => nome)
  expect(nomes).toContain('Escrever a explicação')
  expect(nomes).not.toContain('Riscar alternativas')
  expect(
    aberturaDoArquiteto(prova('arquiteto/obmep-2-fase-1').simulado).cartoes.map(([nome]) => nome),
  ).toContain('Riscar alternativas')

  const certas = simulado.questoes.map(
    (q) => ({ escolha: '1', acertou: q.tipo !== 'explicacao', aula: null }) as unknown as Correcao,
  )
  const com = (daVez: (NotaDoItem | null)[]) => {
    let k = 0
    return simulado.questoes.map((q) =>
      q.tipo === 'explicacao' ? (daVez[k++] as NotaDoItem | null) : null,
    )
  }
  const vale = (notas: (NotaDoItem | null)[]) =>
    valeTreinarNoArquiteto(simulado, certas, 4, () => null, notas)
  const semNotas = com([null, null, null, null, null, null])
  expect(resumoDosItensC(simulado, semNotas)).toBe(
    'Falta a sua nota nos 6 itens c: na correção, compare com “Um jeito de resolver”.',
  )
  expect(vale(semNotas)).toEqual([
    'Por enquanto, nada. Falta a sua nota em 1c, 2c, 3c, 4c, 5c e 6c.',
  ])
  const parte = com([10, 6, null, 2, null, 0])
  expect(resumoDosItensC(simulado, parte)).toBe(
    'Itens c: 18 de 60 pontos, pela sua revisão. Falta a sua nota em 3c e 5c: na correção, compare com “Um jeito de resolver”.',
  )
  // Nota 2 ou 0 vale treinar, com o tema da questão.
  expect(vale(parte)).toHaveLength(2)
  expect(vale(parte)[0]).toMatch(/^4c\. /)
  expect(vale(parte)[1]).toMatch(/^6c\. /)
  const quase = com([10, 6, 10, 10, 10, 10])
  expect(resumoDosItensC(simulado, quase)).toBe('Itens c: 56 de 60 pontos, pela sua revisão.')
  expect(vale(quase)).toEqual(['Nada para refazer. Dá para melhorar a explicação em 2c.'])
  expect(vale(com([10, 10, 10, 10, 10, 10]))).toEqual(['Nada. Você acertou todas!'])
})

// HappyDOM só no processo filho, como no Simulado do Inventor.
test('Simulado do Arquiteto: o plano, riscar, conferir, duas voltas, a entrega, o resultado e a correção, só com toques, num DOM isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--timeout',
      '45000',
      resolve(import.meta.dirname, 'fixtures/arquiteto-simulado-dom.fixture.tsx'),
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
    expect(output).toMatch(/\b3 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 55_000)
