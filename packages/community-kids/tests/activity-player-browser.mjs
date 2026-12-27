import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// P1-11: player real da atividade, CSS e fontes reais. A dupla da área dos pais mudou para o
// Família (`packages/familia/tests/pairs-browser.mjs`).
// Transporte controlado e editor do Estúdio por dublê rotulado: NÃO é aceite do SQL, da licença
// ou do Auth (provas próprias no Members). Mesmos ids da fixture `activity-player-view.ts`.
const sessionId = '44444444-aaaa-4444-8444-444444444444'
const id = {
  attempt: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c01',
  profile: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c02',
  activity: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c03',
  library: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c04',
  revision: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c05',
  variant: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c06',
  build: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c07',
  play: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c08',
  close: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c09',
  criterion: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0a',
  family: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0b',
  license: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0c',
  objective: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0d',
}
const PROJECT = JSON.stringify({
  blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } },
})
const sha = (char) => char.repeat(64)
const origin = { kind: 'family_library', familyId: id.family, libraryLicenseId: id.license }
const baseline = {
  kind: 'project',
  tool: 'studio',
  materialId: 'baseline-1',
  sha256: sha('a'),
  formatVersion: 'p111',
}
let played = false
let closed = false
let completed = false
const posts = []

function view() {
  const missing = [
    ...(played ? [] : [{ kind: 'playtest', stepId: id.play, criterionId: null }]),
    ...(closed ? [] : [{ kind: 'learner_declaration', stepId: id.close, criterionId: null }]),
  ]
  return {
    attempt: {
      id: id.attempt,
      profileId: id.profile,
      activityId: id.activity,
      libraryId: id.library,
      revisionId: id.revision,
      variantId: id.variant,
      origin,
      state: completed ? 'completed' : 'in_progress',
      version: 3,
      startedAt: '2027-02-01T13:00:00.000Z',
      completedAt: completed ? '2027-02-01T14:00:00.000Z' : null,
      completionMode: completed ? 'with_support' : null,
      predecessorAttemptId: null,
      sharedSessionId: null,
      continuationEndsAt: null,
      exportEndsAt: null,
    },
    activityTitle: 'Regra que muda o jogo',
    revisionNumber: 1,
    revisionWithdrawn: false,
    content: {
      title: 'Regra que muda o jogo',
      variantId: id.variant,
      variantTitle: 'Construção em casa',
      devices: ['desktop', 'tablet'],
      format: 'complete',
      estimatedMinutes: 25,
      levels: null,
      startingInstructions: 'Abra o projeto base e crie a sua regra.',
      objectives: [{ id: id.objective, observableResult: 'O projeto responde à sua regra.' }],
      criteria: [{ id: id.criterion, statement: 'A regra muda uma ação do jogo.' }],
      baseline,
      steps: [
        {
          id: id.build,
          title: 'Construir a regra',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-1', sha256: sha('b') },
          workspace: {
            kind: 'project',
            tool: 'studio',
            start: { kind: 'material', project: baseline },
            importFromSteps: [],
          },
          criterionIds: [id.criterion],
          assets: [],
        },
        {
          id: id.play,
          title: 'Jogar o que criou',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-2', sha256: sha('c') },
          workspace: { kind: 'playtest', projectStepId: id.build },
          criterionIds: [],
          assets: [],
        },
        {
          id: id.close,
          title: 'Contar o que mudou',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-3', sha256: sha('d') },
          workspace: { kind: 'reflection' },
          criterionIds: [],
          assets: [],
        },
      ],
    },
    steps: [
      { stepId: id.build, stage: 'create', latestRevision: 1, done: true },
      { stepId: id.play, stage: 'play', latestRevision: 1, done: played },
      { stepId: id.close, stage: 'close', latestRevision: 0, done: closed },
    ],
    checks: [{ stepId: id.build, criterionId: id.criterion, revision: 1, result: 'passed' }],
    missing,
    context: {
      kind: 'activity',
      activityId: id.activity,
      revisionId: id.revision,
      variantId: id.variant,
      attemptId: id.attempt,
      origin,
    },
  }
}
async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/activity-player-browser.tsx',
    artifacts: 'player-atividades',
    sessionId,
    async api(request, url, send) {
      if (request.method === 'POST') posts.push({ path: url.pathname, body: await bodyOf(request) })
      const attempt = `/api/bibliotecas/tentativas/${id.attempt}`
      if (url.pathname === attempt) return send(view())
      if (url.pathname === `${attempt}/projetos/${id.build}`)
        return send({ revision: 1, project: JSON.parse(PROJECT), text: PROJECT })
      if (url.pathname === `${attempt}/participation-records`) {
        const last = posts.at(-1)?.body
        if (last?.stepId === id.play) played = true
        if (last?.stepId === id.close) closed = true
        return send(view())
      }
      if (url.pathname === `${attempt}/complete`) {
        completed = true
        return send(view())
      }
      if (url.pathname === `${attempt}/pause`) return send(view())
      return send({ error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } }, 503)
    },
  },
  async ({ page, origin: base, artifacts, assertFonts }) => {
    async function capture(name) {
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 })
        await assertFonts()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `rolagem lateral em ${name} com ${width}px`,
        )
        await page.screenshot({
          path: join(artifacts, `${name}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    }
    await page.goto(`${base}/bibliotecas`)
    await page
      .locator('[data-activity-guidance]')
      .getByText('Jogue a versão mais recente do projeto.', { exact: true })
      .waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Concluir atividade', exact: true }).count(),
      0,
    )
    await capture('player-jogar-pendente')
    await page.getByRole('button', { name: /Montar: Construir a regra/ }).click()
    await page.getByRole('button', { name: 'Próxima etapa', exact: true }).waitFor()
    await capture('player-montar')
    await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
    await capture('player-recomecar')
    await page.getByRole('button', { name: 'Continuar o meu', exact: true }).click()
    await page.getByRole('button', { name: /Jogar: Jogar o que criou/ }).click()
    await page.getByRole('checkbox', { name: 'Tive ajuda de alguém' }).check()
    await page.getByRole('button', { name: 'Joguei esta versão', exact: true }).click()
    await page.getByText('Partida registrada.', { exact: true }).waitFor()
    const declared = posts.find((post) => post.path.endsWith('/participation-records'))
    assert.deepEqual(Object.keys(declared.body).sort(), [
      'criterionId',
      'operationId',
      'projectRevision',
      'statement',
      'stepId',
      'withSupport',
    ])
    assert.equal(declared.body.projectRevision, 1)
    await page.getByRole('button', { name: 'Próxima etapa', exact: true }).click()
    await page.getByLabel(/Conte o que você criou/).fill('Fiz o personagem pular mais alto.')
    await capture('player-fechar')
    await page.getByRole('button', { name: 'Terminei de contar', exact: true }).click()
    await page.getByText('Guardado!', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Concluir atividade', exact: true }).click()
    await page.getByText('Você conseguiu!', { exact: true }).waitFor()
    assert.equal(await page.getByText(/\bXP\b|ranking/i).count(), 0)
    await capture('player-festa')
    await page.getByRole('button', { name: 'Ver meu jogo', exact: true }).click()
    await page.getByText(/Você concluiu esta atividade/).waitFor()
    await capture('player-concluida')

    for (const faixa of [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ]) {
      played = false
      closed = false
      completed = false
      posts.length = 0
      const jovem = ['arquiteto', 'visionario', 'realizador'].includes(faixa)
      const acao = jovem ? 'Testar' : 'Jogar'
      await page.goto(`${base}/bibliotecas?faixa=${faixa}`)
      await page.getByRole('button', { name: /Contar:/ }).click()
      await page.getByLabel(/Conte o que você criou/).fill('Fiz o personagem pular mais alto.')
      await page.getByRole('button', { name: 'Terminei de contar' }).click()
      const dialogo = page.getByRole('dialog')
      await dialogo
        .getByText(jovem ? 'Falta testar uma vez' : 'Falta só jogar uma vez', { exact: true })
        .waitFor()
      assert.equal(completed, false)
      for (const width of [320, 390, 834, 1440]) {
        await page.setViewportSize({ width, height: width <= 390 ? 700 : 900 })
        assert.equal(
          await dialogo.evaluate((el) => el.scrollWidth <= el.clientWidth),
          true,
          `Janela de ${faixa} com ${width}px`,
        )
      }
      await dialogo.getByRole('button', { name: acao, exact: true }).click()
      await page.getByRole('button', { name: /Joguei esta versão|Testei esta versão/ }).click()
      await page.getByRole('button', { name: 'Concluir atividade', exact: true }).click()
      await dialogo.getByRole('button', { name: 'Voltar ao mapa' }).waitFor()
      assert.equal(completed, true)
      assert.equal(await dialogo.getByRole('button', { name: /Ver meu/ }).count(), 0)
    }
    console.log(
      'OK: player (etapas, partida com revisão, contar e concluir sem XP), em cinco larguras sem rolagem lateral.',
    )
  },
)
