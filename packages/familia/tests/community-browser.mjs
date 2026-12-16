import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Um espaço da Comunidade em `/comunidade/[slug]` (o `SpaceViewClient`): canais, tópicos, combinados,
// a conversa ao lado, 390 px e fechado; e o Mural de adultos fechado. Desde a Mesa da família, lote 5,
// o fórum dos adultos é a própria Comunidade, lida no servidor (`mesa-comunidade-browser.mjs`); aqui
// fica o espaço genérico. Dados fictícios.
const COMMUNITY_AGREEMENT = JSON.parse(
  execFileSync(
    'bun',
    [
      '-e',
      "import { COMMUNITY_AGREEMENT } from '../core/src/community-agreements/index.ts';process.stdout.write(JSON.stringify(COMMUNITY_AGREEMENT))",
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  ),
)
const SPACE = 'clube-dos-criadores-adulto'
const space = (locked) => ({
  id: 's1',
  slug: SPACE,
  name: 'Clube dos Criadores',
  description: 'Troque ideias.',
  iconUrl: null,
  audience: 'adult',
  locked,
  canInteract: !locked,
})
const channel = (id, slug, name, postingPolicy, topic) => ({
  id,
  spaceId: 's1',
  slug,
  name,
  topic,
  postingPolicy,
  requiresApproval: false,
  hasUnread: false,
})
const CHANNELS = [
  channel('c1', 'recados-da-equipe', 'Recados da equipe', 'staff_only', null),
  channel(
    'c2',
    'dia-a-dia-em-casa',
    'Dia a dia em casa',
    'members',
    'Rotina, combinados e o dia a dia com as crianças',
  ),
  channel(
    'c3',
    'telas-e-aparelhos',
    'Telas e aparelhos',
    'members',
    'Configurações, jogos e usos digitais da família',
  ),
  channel(
    'c4',
    'criando-jogos',
    'Criando jogos',
    'members',
    'Dúvidas, ideias e projetos de quem está criando jogos',
  ),
]
const thread = (id, channelId, title, author, commentCount) => ({
  id,
  version: 1,
  channelId,
  authorId: null,
  title,
  slug: id,
  body: 'Texto de exemplo.',
  isPinned: false,
  isLocked: false,
  status: 'visible',
  pending: false,
  commentCount,
  isShowcase: false,
  authorDisplayName: author,
  coverImageUrl: null,
  playId: null,
  reactions: [],
  attachments: [],
  lastActivityAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  editedAt: null,
})
let locked = false
let acceptedReceipt = null

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/community-browser.tsx',
    artifacts: 'comunidade',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, url, send) {
      if (url.pathname === '/api/hub/community-agreements') {
        if (_request.method === 'POST') {
          const chunks = []
          for await (const chunk of _request) chunks.push(chunk)
          const command = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          assert.deepEqual(Object.keys(command).sort(), ['documentHash', 'operationId', 'version'])
          assert.equal(command.version, COMMUNITY_AGREEMENT.version)
          assert.equal(command.documentHash, COMMUNITY_AGREEMENT.documentHash)
          acceptedReceipt = { ...command, acceptedAt: new Date().toISOString() }
        }
        return send({ document: COMMUNITY_AGREEMENT, receipt: acceptedReceipt })
      }
      if (url.pathname === `/api/hub/spaces/${SPACE}`) return send(space(locked))
      if (url.pathname === `/api/hub/spaces/${SPACE}/channels`) {
        assert.equal(locked, false, 'fechado, os canais não são pedidos')
        return send({ items: CHANNELS })
      }
      if (url.pathname === '/api/hub/channels/c3/threads')
        return send({
          items: [
            thread('t1', 'c3', 'Controle parental no videogame: como vocês fazem?', 'Pessoa A', 3),
            thread('t2', 'c3', 'Celular na hora de dormir', 'Pessoa B', 1),
          ],
          nextCursor: null,
          hasMore: false,
        })
      if (/^\/api\/hub\/channels\/c\d\/threads$/.test(url.pathname))
        return send({ items: [], nextCursor: null, hasMore: false })
      if (url.pathname === '/api/hub/threads/t1/comments')
        return send({ items: [], nextCursor: null, hasMore: false })
      if (url.pathname.endsWith('/seen')) return send({ ok: true })
      if (url.pathname === '/api/hub/my-moderation') return send({ items: [] })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/?canal=telas-e-aparelhos`)
    await page.getByRole('heading', { level: 1, name: 'Clube dos Criadores' }).waitFor()
    await page.getByText('Troque ideias.').waitFor()
    const nav = page.getByRole('navigation', { name: 'Canais' })
    for (const name of [
      'Recados da equipe',
      'Dia a dia em casa',
      'Telas e aparelhos',
      'Criando jogos',
    ])
      await nav.getByRole('button', { name: new RegExp(name) }).waitFor()
    await nav.getByText('Só a equipe publica').waitFor()
    assert.equal(
      await nav.getByRole('button', { name: /Telas e aparelhos/ }).getAttribute('aria-current'),
      'true',
    )
    await page.getByRole('heading', { level: 2, name: 'Telas e aparelhos' }).waitFor()
    await page.getByText('Controle parental no videogame: como vocês fazem?').waitFor()
    await page.getByText('Pessoa A').first().waitFor()
    await page.getByRole('note').filter({ hasText: 'Combinados da Comunidade' }).waitFor()
    assert.equal(await page.getByRole('link', { name: 'Ajuda' }).getAttribute('href'), '/ajuda')
    const newTopic = page.getByRole('button', { name: 'Novo tópico' })
    await newTopic.waitFor()
    assert.equal(await newTopic.isDisabled(), true)
    await page
      .getByRole('checkbox', { name: 'Li e concordo com os combinados da Comunidade.' })
      .check()
    await page.getByRole('button', { name: 'Aceitar os combinados' }).click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Você aceitou os combinados atuais.' })
      .waitFor()
    assert.equal(await newTopic.isEnabled(), true)
    // O espaço volta à Comunidade (a lista de conversas).
    assert.equal(
      await page
        .getByRole('link', { name: /Comunidade/ })
        .first()
        .getAttribute('href'),
      '/comunidade',
    )
    await assertFonts()
    await page.screenshot({ path: `${artifacts}/comunidade-1280.png`, fullPage: true })

    // Abrir um tópico: a conversa ocupa o lugar da lista (duas colunas) e "Tópicos" volta.
    await page.getByText('Controle parental no videogame: como vocês fazem?').click()
    const conversa = page.getByRole('article', { name: 'Conversa aberta' })
    await conversa
      .getByRole('heading', { name: 'Controle parental no videogame: como vocês fazem?' })
      .waitFor()
    assert.equal(await page.getByRole('region', { name: 'Tópicos do canal' }).isVisible(), false)
    await page.screenshot({ path: `${artifacts}/comunidade-conversa-1280.png`, fullPage: true })
    await conversa.getByRole('button', { name: 'Tópicos' }).click()
    await page.getByText('Celular na hora de dormir').waitFor()

    // Recados: só a equipe publica, então não há "Novo tópico" para quem não é da equipe? O Hub
    // decide; a tela mostra o canal e a lista vazia.
    await nav.getByRole('button', { name: /Recados da equipe/ }).click()
    await page.getByRole('heading', { level: 2, name: 'Recados da equipe' }).waitFor()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/?canal=telas-e-aparelhos`)
    await page.getByText('Controle parental no videogame: como vocês fazem?').waitFor()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    assert.ok(overflow <= 0, `sem rolagem lateral no celular (${overflow}px)`)
    await page.screenshot({ path: `${artifacts}/comunidade-390.png`, fullPage: true })

    // Fechada: a tela diz que a Comunidade não está aberta, sem pedir canais.
    locked = true
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/`)
    await page
      .getByRole('heading', { name: 'A Comunidade ainda não está aberta para a sua conta' })
      .waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Ver o pacote da família' }).getAttribute('href'),
      '/pacote?de=comunidade',
    )
    await page.screenshot({ path: `${artifacts}/comunidade-fechada-1280.png` })
    await page.goto(`${origin}/?mural=1`)
    await page
      .getByRole('heading', { name: 'O Mural de adultos não está aberto para a sua conta' })
      .waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Compras e assinatura' }).getAttribute('href'),
      '/conta/compras',
    )
    assert.equal(await page.getByText('Comunidade não encontrada.').count(), 0)
  },
)
console.log('Espaço da Comunidade do Família: ok')
