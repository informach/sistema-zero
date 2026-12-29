import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type ActivityAssessmentReport,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ComputingAssessmentReview } from '../src/components/activity-library/computing-assessment-review'
import {
  corrigir,
  faixaDoSimulado,
  leituraDaQuestao,
  lerSimulado,
  valeTreinar,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  avisoDeEntregaDoArquiteto,
  comoConferiuNoResultado,
  enganosDoResultado,
  metodosDaProva,
  suaRespostaNoArquiteto,
  textosDaAberturaDoArquiteto,
  textosDaPausaDoArquiteto,
  valeTreinarNoArquiteto,
} from '../src/components/activity-library/explorador-simulado/modelo-arquiteto-telas'
import {
  CONSULTA_DE_COMPUTACAO,
  lembreteDeComputacao,
} from '../src/components/activity-library/explorador-simulado/modelo-computacao'
import {
  suaRespostaNoConstrutor,
  textosDaAberturaDoConstrutor,
  valeTreinarNoConstrutor,
} from '../src/components/activity-library/explorador-simulado/modelo-construtor'
import {
  textoDaSuaResposta,
  textosDaAbertura,
} from '../src/components/activity-library/explorador-simulado/modelo-explorador'
import {
  textosDaAberturaDoInventor,
  valeTreinarNoInventor,
} from '../src/components/activity-library/explorador-simulado/modelo-inventor-telas'
import {
  textoDoNivelDoResumo,
  textosDaAberturaDoRealizador,
} from '../src/components/activity-library/explorador-simulado/modelo-realizador'
import {
  textoDaPrimeiraVoltaDoVisionario,
  textoDoNivel,
  textosDaAberturaDoVisionario,
} from '../src/components/activity-library/explorador-simulado/modelo-visionario'
import {
  materiaDoResumo,
  ResumoDoRealizador,
} from '../src/components/activity-library/explorador-simulado/resumo-do-realizador'
import { tentativaDoSimulado } from './support/simulado-falso'

test('a correção de Computação só aparece após a entrega e diferencia acerto de branco', () => {
  const file = resolve(
    import.meta.dir,
    '../../../docs/aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json',
  )
  const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
  if (manifest.kind !== 'library') throw Error('Simulado sem biblioteca')
  const content = materializeActivityManifestContent(manifest.activities[0]!.content, () =>
    randomUUID(),
  )
  const workspace = content.variants[0]?.steps[0]?.workspace
  if (workspace?.kind !== 'interactive' || workspace.interaction.kind !== 'choice')
    throw Error('Primeira questão sem alternativas')
  const publicacao = ActivityPublicationContentSchema.parse(content)
  const inProgress = tentativaDoSimulado(publicacao).view()
  const second = publicacao.variants[0]?.steps[1]?.workspace
  if (second?.kind !== 'interactive' || second.interaction.kind !== 'choice')
    throw Error('Segunda questão sem alternativas')
  const { answerId } = second.interaction.solution
  const wrong = second.interaction.config.choices.find(
    ({ id }) => id !== answerId && id !== 'blank',
  )
  expect(wrong).toBeDefined()
  const done = tentativaDoSimulado(publicacao, {
    respostas: [workspace.interaction.solution.answerId, wrong!.id],
  }).view()
  expect(inProgress.content.assessmentSubject).toBe('computacao')
  // A publicação sem classificação não manda a faixa: valem os anos dos códigos da BNCC.
  const comCodigos = (codigo: (atual: string, i: number) => string) => ({
    ...inProgress.content,
    criteria: inProgress.content.criteria.map((c, i) => ({
      ...c,
      statement: c.statement.replace(/EF0\dCO/, (atual) => codigo(atual, i)),
    })),
  })
  expect(inProgress.content.ageBand).toBeUndefined()
  expect(faixaDoSimulado(inProgress.content)).toBe('explorador')
  expect(faixaDoSimulado(comCodigos(() => 'EF05CO'))).toBe('construtor')
  // O EF15 (1º ao 5º ano) acompanha os outros; sozinho não diz a faixa.
  expect(faixaDoSimulado(comCodigos((atual, i) => (i ? atual : 'EF15CO')))).toBe('explorador')
  expect(faixaDoSimulado(comCodigos(() => 'EF15CO'))).toBeNull()
  // Anos de faixas diferentes: sem saber a faixa, a prova fica no player geral.
  expect(lerSimulado(comCodigos((atual, i) => (i ? atual : 'EF05CO')))).toBeNull()
  const simulado = lerSimulado(inProgress.content)
  if (!simulado) throw Error('O simulado de Computação não abriu na tela do Explorador')
  expect(simulado.materia).toBe('computacao')
  expect(simulado.questoes).toHaveLength(15)
  expect(simulado.trechos).toEqual([{ inicio: 0, fim: 14 }])
  expect(simulado.questoes.every((q) => q.emFrases && q.alternativas.length === 4)).toBe(true)
  // O código da BNCC é do adulto: a criança vê só o tema.
  expect(new Set(simulado.questoes.map((q) => q.tema)).size).toBe(15)
  expect(simulado.questoes.map((q) => q.tema).join(' ')).not.toMatch(/CO\d\d/)
  expect(simulado.questoes[1]?.tema).toBe('Repetir os passos')
  // Os desenhos das questões entram na tela da prova.
  expect(simulado.questoes.filter((q) => q.figura?.kind === 'illustration')).toHaveLength(6)
  const abertura = textosDaAbertura(simulado)
  expect(abertura.cartoes[0]).toEqual(['15 questões', 'Você vai no seu tempo.'])
  expect(abertura.relogio).toBe('Não tem relógio na tela. Leva uns 45 minutos.')
  expect(abertura.convite).not.toContain('olimpíada')
  expect(corrigir(simulado, inProgress)).toBeNull()
  const correcao = corrigir(simulado, done)
  if (!correcao) throw Error('O simulado entregue ficou sem correção')
  expect(correcao.map((c) => c.acertou)).toEqual([
    true,
    ...Array(simulado.questoes.length - 1).fill(false),
  ])
  expect(correcao[1]?.escolha).toBe(wrong!.id)
  expect(correcao[2]?.escolha).toBeNull()
  expect(correcao.every((c) => c.certa && c.comoPensar && c.aula === null)).toBe(true)
  // "Treinar" leva ao jogo que treina aquela habilidade.
  expect(correcao[1]?.jogo).toEqual({
    chave: 201,
    nivel: 'intermediario',
    numero: 1,
    titulo: 'O trem dos carimbos',
  })
  expect(valeTreinar(simulado, correcao, 3)).toContain(
    '2. Repetir os passos · jogo O trem dos carimbos',
  )
  // Em Matemática o destino já traz "jogo 19 do Intermediário": a palavra não se repete.
  const deMatematica = correcao.map((c) => ({
    ...c,
    jogo: c.jogo && { ...c.jogo, curto: 'jogo 19 do Intermediário' },
  }))
  expect(valeTreinar(simulado, deMatematica, 3).split('\n')).toEqual([
    '2. Repetir os passos · jogo 19 do Intermediário',
    expect.stringMatching(/^3\. .+ · jogo 19 do Intermediário$/),
    expect.stringMatching(/^4\. .+ · jogo 19 do Intermediário$/),
    'e mais 11: veja na correção',
  ])
  // O porquê é o da alternativa marcada, e não o "como pensar".
  const porque = second.interaction.solution.feedbackByChoiceId?.[wrong!.id]
  expect(porque).toBeTruthy()
  expect(porque).not.toBe(second.interaction.solution.explanation)
  expect(textoDaSuaResposta(simulado.questoes[1]!, correcao[1]!)).toContain(porque!)
  const html = (view: typeof done) =>
    renderToStaticMarkup(createElement(ComputingAssessmentReview, { view }))
  expect(html(inProgress)).toBe('')
  expect(html(done)).toContain('Resultado do simulado')
  expect(html(done).replaceAll('<!-- -->', '')).toContain('Acertou 1 de 15 questões.')
  expect(html(done)).toContain('Em branco')
  expect(html(done)).toContain('Para rever')
  expect(html(done)).toContain(workspace.interaction.solution.explanation)
  expect(html({ ...done, attempt: { ...done.attempt, state: 'in_progress' } })).toBe('')
})

function publicacaoDaFaixa(faixa: string) {
  const manifest = parseActivityManifestJson(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../docs/aulas-interativas/${faixa}/computacao/avaliacoes/computacao-${faixa}-simulado-final.json`,
      ),
      'utf8',
    ),
  )
  if (manifest.kind !== 'library') throw Error('Simulado sem biblioteca')
  return ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifest.activities[0]!.content, () => randomUUID()),
  )
}

/** Frases que só valem na prova de Matemática. */
const DE_MATEMATICA = /olimpíada|OBMEP|Canguru|\bconta\b|calculadora|fórmula|estim|cinco/i

test.each([
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const)('o simulado de Computação do %s abre na casca da faixa, com quatro alternativas e sem Matemática', (faixa) => {
  const publicacao = publicacaoDaFaixa(faixa)
  const aberta = tentativaDoSimulado(publicacao).view()
  // O servidor não manda a faixa quando a publicação não tem classificação.
  expect(aberta.content.ageBand).toBeUndefined()
  expect(faixaDoSimulado(aberta.content)).toBe(faixa)
  const simulado = lerSimulado(aberta.content)
  if (!simulado) throw Error('O simulado não abriu')
  const total = simulado.questoes.length
  expect(simulado.materia).toBe('computacao')
  expect(simulado.trechos.length).toBeGreaterThan(1)
  expect(simulado.trechos.at(-1)?.fim).toBe(total - 1)
  for (const questao of simulado.questoes) {
    expect(questao.emFrases).toBe(true)
    expect([4, 5]).toContain(questao.alternativas.length)
    // "Deixar em branco" é pular: não aparece como alternativa nem na leitura do Zappy.
    expect(leituraDaQuestao(questao).join(' ')).not.toContain('Deixar em branco')
    // O código da BNCC é do adulto.
    expect(questao.tema).toBeTruthy()
    expect(questao.tema).not.toMatch(/CO\d\d/)
  }
  const abertura =
    faixa === 'construtor'
      ? textosDaAberturaDoConstrutor(simulado)
      : faixa === 'inventor'
        ? textosDaAberturaDoInventor(simulado)
        : faixa === 'arquiteto'
          ? textosDaAberturaDoArquiteto(simulado)
          : faixa === 'visionario'
            ? textosDaAberturaDoVisionario(simulado)
            : textosDaAberturaDoRealizador(simulado, true)
  expect(abertura.ouvir.join(' ')).toContain('com quatro alternativas')
  expect(JSON.stringify(abertura)).not.toMatch(DE_MATEMATICA)

  // A primeira certa, a segunda errada e o resto em branco.
  const passos = publicacao.variants[0]!.steps
  const daQuestao = (i: number) => {
    const workspace = passos[i]?.workspace
    if (workspace?.kind !== 'interactive' || workspace.interaction.kind !== 'choice')
      throw Error('Questão sem alternativas')
    return workspace.interaction
  }
  const errada = daQuestao(1).config.choices.find(
    ({ id }) => id !== daQuestao(1).solution.answerId && id !== 'blank',
  )!.id
  const entregue = tentativaDoSimulado(publicacao, {
    respostas: [daQuestao(0).solution.answerId, errada],
  }).view()
  const correcao = corrigir(simulado, entregue)
  if (!correcao) throw Error('Sem correção')
  expect(correcao.map((c) => c.acertou)).toEqual([true, ...Array(total - 1).fill(false)])
  expect(correcao.every((c) => c.certa && c.comoPensar && c.aula === null)).toBe(true)
  // O porquê é o da alternativa marcada.
  const sua = daQuestao(1).solution.feedbackByChoiceId![errada]!
  expect(sua).not.toBe(daQuestao(1).solution.explanation)
  expect(suaRespostaNoConstrutor(simulado.questoes[1]!, correcao[1]!)).toContain(sua)
  expect(suaRespostaNoArquiteto(simulado.questoes[1]!, correcao[1]!)).toContain(sua)
  // Toda questão tem o seu jogo, e "Vale treinar" diz qual é.
  expect(correcao.every((c) => c.jogo)).toBe(true)
  const vale = valeTreinarNoArquiteto(simulado, correcao, 4)
  expect(valeTreinarNoConstrutor(simulado, correcao, 4)).toEqual(vale)
  expect(valeTreinarNoInventor(simulado, correcao, 4)).toEqual(vale)
  expect(vale[0]).toBe(`2. ${simulado.questoes[1]!.tema} · jogo ${correcao[1]!.jogo!.titulo}`)
  expect(vale).toHaveLength(5)
  expect(vale[4]).toBe(`e mais ${total - 5}: veja na correção`)
  expect(
    valeTreinarNoArquiteto(
      simulado,
      correcao.map((c) => ({ ...c, acertou: true })),
      4,
    ),
  ).toEqual(['Nada. Você acertou todas!'])
  expect(enganosDoResultado(simulado, correcao)[0]).toBe('Para rever: questão 2')
})

test.each([
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const)('a segunda prova do %s é outra forma da mesma atividade e abre na mesma casca, em quatro trechos de cinco, com o jogo de cada questão', (faixa) => {
  const publicacao = publicacaoDaFaixa(faixa)
  expect(publicacao.variants.map(({ audience }) => audience)).toEqual([
    'home',
    'home',
    'professional',
  ])
  const aberta = tentativaDoSimulado(publicacao, { variante: 1 }).view()
  // O EF05CO011 tem três dígitos na BNCC: ele também diz a faixa e também some do tema.
  expect(faixaDoSimulado(aberta.content)).toBe(faixa)
  const simulado = lerSimulado(aberta.content)
  if (!simulado) throw Error('A segunda prova não abriu')
  // O nome da forma diz qual prova é.
  expect(simulado.titulo).toBe('Segunda prova de Computação')
  expect(simulado.trechos.map(({ inicio, fim }) => [inicio, fim])).toEqual([
    [0, 4],
    [5, 9],
    [10, 14],
    [15, 19],
  ])
  expect(simulado.questoes.map(({ tema }) => tema).join(' ')).not.toMatch(/CO\d/)
  const primeira = lerSimulado(tentativaDoSimulado(publicacao).view().content)
  expect(primeira?.questoes).toHaveLength(20)
  expect(primeira?.questoes.map(({ enunciado }) => enunciado)).not.toEqual(
    simulado.questoes.map(({ enunciado }) => enunciado),
  )
  const entregue = tentativaDoSimulado(publicacao, { variante: 1, respostas: ['blank'] }).view()
  expect(corrigir(simulado, entregue)?.every(({ jogo }) => jogo)).toBe(true)
})

test('Computação do Arquiteto ao Realizador: sem conta, sem meta e com a consulta das palavras', () => {
  const simulado = lerSimulado(tentativaDoSimulado(publicacaoDaFaixa('visionario')).view().content)
  if (!simulado) throw Error('O simulado não abriu')
  const nada = simulado.questoes.map(() => null)
  expect(avisoDeEntregaDoArquiteto(simulado, nada, 0)).toBe(
    'Faltam 20 questões. Quer entregar mesmo assim? Aqui, errar não desconta: nas que faltam, risque o que não faz sentido e escolha entre as que sobram.',
  )
  expect(metodosDaProva(simulado).map(([id]) => id)).toEqual(['back', 'other-way', 'case'])
  const correcao = simulado.questoes.map(() => ({
    escolha: 'opcao-1',
    certa: 'opcao-1',
    certaTexto: null,
    acertou: true,
    porque: '',
    comoPensar: 'x',
    aula: null,
  }))
  expect(
    comoConferiuNoResultado(
      simulado,
      correcao,
      simulado.questoes.map((_, i) => (i ? null : 'back')),
      [],
      [],
    ).linhas,
  ).toEqual(['Refiz o raciocínio: acertou 1 de 1'])
  expect(
    textosDaPausaDoArquiteto({
      meta: 0,
      estrategia: 'order',
      tempoDoTrecho: 125_000,
      semResposta: 0,
      verificar: 0,
      comMeta: false,
    }).plano,
  ).toBe('Você levou 2 min. Estratégia: na ordem.')
  for (const motivo of ['start', 'long', 'think', 'none'] as const) {
    const { titulo, dica } = lembreteDeComputacao(motivo)
    expect(`${titulo} ${dica}`).not.toMatch(DE_MATEMATICA)
  }
  expect(textoDaPrimeiraVoltaDoVisionario(simulado, [1], [null, 'long'])).toBe(
    '1 questão ficou para a segunda volta: 2 (o texto é longo).',
  )
  expect(JSON.stringify(CONSULTA_DE_COMPUTACAO)).not.toMatch(DE_MATEMATICA)
  for (const nivel of ['done', 'scores', 'process'] as const)
    expect(textoDoNivel(nivel, true)).not.toMatch(DE_MATEMATICA)
  for (const nivel of ['me', 'scores', 'process'] as const)
    expect(textoDoNivelDoResumo(nivel, true)).not.toMatch(DE_MATEMATICA)
  expect(materiaDoResumo('Simulado final de Computação')).toBe('Computação')
  expect(materiaDoResumo('Prova intermediária')).toBe('Matemática')
})

test('o resumo do Realizador em Computação: a matéria certa, o que rever e nada de conta', () => {
  const publicacao = publicacaoDaFaixa('realizador')
  const report = activityAssessmentReport({
    startedAt: '2026-12-24T12:00:00.000Z',
    completedAt: '2026-12-24T12:30:00.000Z',
    audience: 'owner',
    plan: { strategy: 'two_passes', goalMinutes: 0, shareProcess: false },
    steps: publicacao.variants[0]!.steps.map((step, i) => {
      if (step.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== 'choice')
        throw Error('Questão sem alternativas')
      const { config, solution } = step.workspace.interaction
      const errada = config.choices.find(({ id }) => id !== solution.answerId && id !== 'blank')!.id
      const choiceId = i === 1 ? errada : i === 2 ? 'blank' : solution.answerId
      return {
        title: step.title,
        criterion: publicacao.criteria[i]?.statement ?? null,
        skillKey: null,
        problemFamilyKey: `simulado-realizador:computacao:q-${i + 1}`,
        kind: 'choice',
        choices: config.choices,
        answerId: solution.answerId,
        feedbackByChoiceId: solution.feedbackByChoiceId ?? null,
        response: {
          result: choiceId === solution.answerId ? 'passed' : 'failed',
          submitted: true,
          choiceId,
          summary: '',
          feedback: '',
          checked: i === 0,
          checkMethod: i === 0 ? 'back' : null,
        },
      }
    }),
  })
  if (!report) throw Error('Sem relatório')
  const html = renderToStaticMarkup(
    createElement(ResumoDoRealizador, {
      titulo: 'Simulado final de Computação',
      completedAt: '2026-12-24T12:30:00.000Z',
      report: report as ActivityAssessmentReport,
    }),
  )
  expect(html).toContain('Computação · Realizador')
  expect(html).toContain('refiz o raciocínio')
  expect(html).toContain('As questões 2 e 3. A correção mostra a resposta certa e como pensar.')
  expect(html).not.toContain('Acertou todas')
  expect(html.replace(/<[^>]*>/g, ' ')).not.toMatch(DE_MATEMATICA)
})
