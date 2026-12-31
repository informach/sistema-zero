import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const sessionId = randomUUID()
const data = '2026-05-18T12:00:00.000Z'
const skills = [
  'EF01CO03',
  'f-operar',
  'ef-escolher',
  'f-medida',
  'f-chance',
  'f-contar',
  'EF01CO02',
  'construtor-aula-03',
].map((key, i) => ({
  sourceNamespace: key.startsWith('EF')
    ? 'sistemazero.computacao.avaliacoes'
    : key.startsWith('ef-')
      ? 'informach.educacao-financeira'
      : 'sistemazero.matematica.olimpica',
  skillKey: key,
  label: key,
  lastActivityAt: data.replace('-18T', `-${18 - i}T`),
  startedAttempts: i === 2 ? 0 : 4,
  completedAttempts: i === 2 ? 0 : 3,
  answeredItems: 12,
  submittedResponses: 14,
  supportedResponses: 2,
  accessSupportedResponses: 1,
  openedHints: 3,
  recordedExplanations: 1,
  independentItems: 5,
  independentFamilies: 3,
  independentDays: 2,
  assessmentItems: 1,
  correctAssessmentItems: 1,
  observation: 'varied_practice',
  mastery: 'not_inferred',
}))
const report = {
  format: 'assessment',
  total: 1,
  correct: 0,
  wrong: 1,
  blank: 0,
  recorded: 0,
  durationSeconds: 100,
  canguru: null,
  questions: [
    {
      number: 1,
      theme: 'Comparar chances',
      lesson: null,
      outcome: 'wrong',
      answer: { letter: 'B', text: 'Amarela' },
      correctLetter: 'A',
      errorHint: 'Observe a quantidade de bolas de cada cor.',
      points: null,
      activeSeconds: 18,
      readAloud: 1,
      flagged: null,
      checked: null,
      clockShown: null,
      grade: null,
      explained: null,
    },
  ],
  practice: [],
  sections: [{ number: 1, from: 1, to: 1, activeSeconds: 18 }],
  readQuestions: 1,
  readAloudTotal: 1,
  markedQuestions: null,
  markedCorrect: null,
  checkedQuestions: null,
  checkedCorrect: null,
  clockShownQuestions: null,
  obmep: null,
}
const exam = {
  attemptId: randomUUID(),
  activityId: randomUUID(),
  libraryId: randomUUID(),
  revisionId: randomUUID(),
  revisionNumber: 1,
  mode: 'exam',
  title: 'Simulado de Matemática',
  startedAt: data,
  completedAt: data,
  state: 'completed',
  items: 1,
  submittedItems: 1,
  correctItems: 0,
  recordedExplanations: 0,
  openedHints: 0,
  withSupport: false,
  withAccessSupport: false,
  novelty: 'fresh',
  report,
}
const items = [
  exam,
  {
    ...exam,
    title: 'Diagnóstico de Computação',
    attemptId: randomUUID(),
    state: 'active',
    completedAt: null,
    correctItems: null,
    recordedExplanations: null,
    report: null,
  },
  {
    ...exam,
    title: 'Entrega reservada',
    attemptId: randomUUID(),
    report: {
      ...report,
      total: 0,
      wrong: 0,
      questions: [],
      sections: [],
      shareLevel: 'done',
      processShared: false,
    },
  },
]
const next = { before: data, beforeId: randomUUID() }
let falha = false
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/acompanhamento-browser.tsx',
    artifacts: 'acompanhamento-familia',
    sessionId,
    css: 'generated',
    api(request, url, send) {
      assert.equal(request.headers['x-sz-viewer'], '99999999-aaaa-4999-8999-999999999999')
      assert.equal(request.headers['x-sz-session'], sessionId)
      assert.equal(request.method, 'GET')
      if (falha) {
        falha = false
        return send({}, 503)
      }
      const empty = url.pathname.includes('/22222222-'),
        old = url.searchParams.has('before')
      return send({
        generatedAt: data,
        notice:
          'Participar, concluir e acertar são registros diferentes. Este acompanhamento mostra o que foi observado nas atividades; não certifica domínio nem faz diagnóstico clínico.',
        skills: empty ? [] : skills,
        assessments: {
          items: empty
            ? []
            : old
              ? [
                  {
                    ...exam,
                    title: 'Simulado anterior',
                    report: {
                      ...report,
                      readQuestions: 0,
                      readAloudTotal: 0,
                      questions: report.questions.map((q) => ({
                        ...q,
                        theme: 'Questão 1',
                        readAloud: 0,
                      })),
                    },
                  },
                ]
              : items,
          next: empty || old ? null : next,
        },
      })
    },
  },
  async ({ page, origin, artifacts }) => {
    const path = `${origin}/aprender/bibliotecas?visao=acompanhamento`
    const button = (name) => page.getByRole('button', { name })
    const fits = async () =>
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const snap = async (name) => {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: join(artifacts, `${name}.png`), fullPage: true })
      await fits()
    }
    for (const width of [1322, 390, 768, 1024, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto(path)
      await button(/Criar e reorganizar/).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await snap(`lista${width}`)
      await button(/Criar e reorganizar/).click()
      await page.getByText(/Na prática individual, Lipe/).waitFor()
      await snap(`ficha${width}`)
      await page.getByText('Referência da BNCC', { exact: true }).click()
      await page.getByText(/1º ano · EF01CO03/).waitFor()
      await page.getByText('Ver todos os registros').click()
      await snap(`detalhes${width}`)
      const back = async () => {
        if (await button(/Voltar às habilidades|Voltar ao histórico/).isVisible())
          await button(/Voltar às habilidades|Voltar ao histórico/).click()
      }
      await back()
      await page.getByRole('searchbox').fill('sequencia')
      assert.equal(await button(/Calcular e comparar/).count(), 0)
      await page.getByRole('combobox').selectOption({ label: 'Matemática' })
      await page.getByText(/Nenhum resultado/).waitFor()
      await button('Limpar filtros').click()
      await button(/Comparar opções/).click()
      await page.getByText('Ver todos os registros').click()
      await page.getByText(/registrada nas questões/).waitFor()
      await button('Diagnósticos e simulados').click()
      await button(/Simulado de Matemática/).click()
      await page.getByText('1. Comparar chances', { exact: false }).first().click()
      await page.getByText(/Observe a quantidade/).waitFor()
      await snap(`prova${width}`)
      await back()
      await button(/Diagnóstico de Computação/).click()
      await page.getByText(/depois que a atividade termina/).waitFor()
      await back()
      await button(/Entrega reservada/).click()
      const text = await page.getByRole('article').innerText()
      assert.match(text, /Prova entregue/)
      assert.doesNotMatch(
        text,
        /[0-9] (acertos?|de [0-9])|alternativa|Amarela|Tempo total|respostas enviadas|questão por questão|pista de solução/i,
      )
      await back()
      await button(/Ver anteriores/).click()
      await button(/Simulado anterior/).click()
      const item = page.getByRole('article').locator('summary').first()
      assert.match(await item.innerText(), /^Questão 1/)
      await page.getByText(/sem pedir a leitura/).waitFor()
      await back()
      await button('Mais recentes').click()
      await button(/Entrega reservada/).waitFor()
      console.log('OK', width)
    }
    const href = await page.getByRole('link', { name: 'Lia', exact: true }).getAttribute('href')
    assert.ok(href.includes('visao=acompanhamento'))
    await page.goto(origin + href)
    await page.getByText(/Quando Lia fizer/).waitFor()
    falha = true
    await page.goto(path)
    await button('Tentar novamente').click()
    await button(/Criar e reorganizar/).waitFor()
    await page.evaluate(() =>
      window.dispatchEvent(new StorageEvent('storage', { key: 'sz:familia:session-change' })),
    )
    await page.getByText(/A sessão mudou/).waitFor()
    assert.equal(await button(/Criar e reorganizar/).count(), 0)
  },
)
