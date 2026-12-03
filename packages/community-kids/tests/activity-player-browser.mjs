import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// P1-11: player real da atividade e dupla real na área dos pais, CSS e fontes reais.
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
const lua = '11111111-1111-4111-8111-111111111111'
const teo = '22222222-2222-4222-8222-222222222222'
const pairId = '55555555-5555-4555-8555-555555555555'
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
let pairWithdrawn = false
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
const pair = () => ({
  id: pairId,
  libraryId: id.library,
  activityId: id.activity,
  activityTitle: 'Regra que muda o jogo',
  revisionId: id.revision,
  variantId: id.variant,
  owner: { kind: 'family', familyId: null },
  operatorProfileId: null,
  version: pairWithdrawn ? 2 : 1,
  participants: [
    { profileId: lua, attemptId: null, status: 'invited' },
    { profileId: teo, attemptId: null, status: pairWithdrawn ? 'withdrawn' : 'invited' },
  ],
  createdAt: '2027-02-01T13:00:00.000Z',
})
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
      if (url.pathname === '/api/parents/duplas/opcoes')
        return send([
          {
            libraryId: id.library,
            libraryTitle: 'Biblioteca de jogos',
            activities: [
              {
                activityId: id.activity,
                revisionId: id.revision,
                title: 'Regra que muda o jogo',
                variants: [{ id: id.variant, title: 'Construção em casa' }],
              },
            ],
          },
        ])
      if (url.pathname === '/api/parents/duplas') return send(pair())
      if (url.pathname.endsWith('/duplas') && url.pathname.startsWith('/api/parents/children/'))
        return send(posts.some((post) => post.path === '/api/parents/duplas') ? [pair()] : [])
      if (url.pathname.endsWith('/retirar')) {
        pairWithdrawn = true
        return send(pair())
      }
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
    await page.getByText('Jogue a versão mais recente do projeto.').waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Concluir atividade', exact: true }).isDisabled(),
      true,
    )
    await capture('player-jogar-pendente')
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
    await page.getByRole('button', { name: /Fechar: Contar o que mudou/ }).click()
    await page.getByLabel(/Conte o que você criou/).fill('Fiz o personagem pular mais alto.')
    await capture('player-fechar')
    await page.getByRole('button', { name: 'Terminei de contar', exact: true }).click()
    await page.getByText('Tudo pronto. Você pode concluir a atividade.').waitFor()
    await page.getByRole('button', { name: 'Concluir atividade', exact: true }).click()
    await page.getByText(/Você concluiu esta atividade/).waitFor()
    assert.equal(await page.getByText(/\bXP\b|ranking/i).count(), 0)
    await capture('player-concluida')

    await page.getByRole('button', { name: 'Área dos pais', exact: true }).click()
    await page.getByRole('button', { name: 'Ver atividades das duas', exact: true }).click()
    await page.getByRole('radio', { name: /Regra que muda o jogo/ }).check()
    await capture('pais-nova-dupla')
    await page.getByRole('button', { name: 'Criar a dupla', exact: true }).click()
    await page.getByText(/Dupla criada/).waitFor()
    const created = posts.find((post) => post.path === '/api/parents/duplas')
    assert.deepEqual(created.body.profileIds, [lua, teo])
    assert.equal(created.body.revisionId, id.revision)
    await page.getByText(/Teo: Ainda não entrou/).waitFor()
    await page.getByRole('button', { name: 'Tirar da dupla', exact: true }).nth(1).click()
    await page.getByText(/Teo: Saiu da dupla/).waitFor()
    await capture('pais-duplas')
    console.log(
      'OK: player (jogar pendente bloqueia, partida com revisão, fechar e concluir sem XP) e dupla dos pais (criar e tirar), em cinco larguras sem rolagem lateral.',
    )
  },
)
