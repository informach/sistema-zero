import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { quoteView } from './fixtures/family-subscribe.ts'

// Conta, Compras e assinatura, Assinar e Pacote da Mesa da família (lote 6), com o CSS e as
// fontes reais, a 1440, 390 e 320 px. Confere os blocos de cada prancha: na Conta, o cartão marinho
// com o apelido e "Tenho um código", o menu na ordem da prancha, "Como prefiro usar", a cor, "Você
// no Sistema Zero" (com falha e sem resposta) e as gavetas; em Compras, a assinatura da família
// para quem paga e para o outro adulto (as rotas da família, sem "Trocar o cartão" para quem não
// paga), "De onde vem a vaga", as crianças extras com a inclusão, o crédito, as bolsas e o
// histórico com "Quem pagou", e a falha parcial (cada parte diz que não deu, nenhuma vira zero);
// no Assinar, fora da moldura, com "Voltar"; no Pacote, com e sem "Só este curso".
// Letra de no mínimo 15 px, alvos de 44 px e a página sem rolagem para o lado. As fotos ficam em
// `.cache/familia-mesa/conta/`, ao lado das fotos das pranchas abertas no mesmo navegador.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const FAMILIA = '77777777-aaaa-4777-8777-777777777777'
const ASSINATURA = '11111111-aaaa-4111-8111-111111111111'
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)

/** A página não rola para o lado; se rolar, diz quem passou da janela. */
async function semRolagemLateral(page, onde) {
  const { cabe, largura, quem } = await page.evaluate(() => {
    const janela = window.innerWidth
    const quem = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.right > janela + 1 && quem.length < 5) {
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          pai = pai.parentElement
        }
        if (!rola)
          quem.push(
            `${el.tagName.toLowerCase()}.${el.className} ${Math.round(rect.right)}`.slice(0, 160),
          )
      }
    }
    return {
      cabe: document.documentElement.scrollWidth <= janela,
      largura: document.documentElement.scrollWidth,
      quem,
    }
  })
  assert.equal(cabe, true, `${onde}: a página rola para o lado (${largura}px): ${quem.join(' | ')}`)
}

/**
 * Nenhum alvo de toque menor que 44 px de altura (botões e links fora do texto corrido). A caixa
 * de marcar e o rádio valem pelo rótulo inteiro, que é o alvo.
 */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-btn-quiet, main a.sz-filtro, main input, main select, main [role="switch"], header a.sz-btn-quiet',
      ),
    ]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        const alvo =
          el.type === 'checkbox' || el.type === 'radio' ? (el.closest('label') ?? el) : el
        return alvo.getBoundingClientRect().height < 43.5
      })
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} "${(el.textContent || el.ariaLabel || el.name || '').trim()}"`,
      )
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px no conteúdo (`main`), fora das peças da moldura que são menores por
 * desenho: `sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`.
 */
async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const fora = (el) =>
      el.closest('.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"]')
    const achadas = []
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const texto = walker.currentNode
      const el = texto.parentElement
      if (!el || !texto.textContent.trim() || fora(el)) continue
      const rect = el.getBoundingClientRect()
      if (!rect.width) continue
      const tamanho = Number.parseFloat(getComputedStyle(el).fontSize)
      if (tamanho < 14.9) achadas.push(`${tamanho}px "${texto.textContent.trim().slice(0, 40)}"`)
    }
    return achadas.slice(0, 5)
  })
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}

// ── A API falsa ───────────────────────────────────────────────────────────────────────────────

/** O cenário de Compras: `pagador`, `outro-adulto`, `com-extra` ou `falha`. */
let cenario = 'pagador'
const pedidos = []
let falhaPreferencias = false
let falhaGravar = false
let salvas = []
let cadastro = []

const pacote = {
  id: ASSINATURA,
  status: 'ACTIVE',
  amountInCents: '29700',
  currency: 'BRL',
  card: { brand: 'visa', last4: '4242' },
  intervalMonths: 1,
  repeats: null,
  cyclesCompleted: 1,
  lastChargeAt: null,
  description: 'Pacote da família · mensal',
  createdAt: '2026-11-15T12:00:00.000Z',
  canceledAt: null,
  cancelRequestedAt: null,
  pendingOperation: null,
  billing: {
    nextExecution: '2027-01-15',
    scheduleObservedAt: new Date().toISOString(),
    paidPeriod: null,
  },
  pause: { available: true, reminder: null },
}
const daFamilia = (pagaEla) => ({
  items: [{ ...pacote, payerFirstName: 'Mariana', isMine: pagaEla, canManageCard: pagaEla }],
  adults: [
    { firstName: 'Mariana', isYou: pagaEla },
    { firstName: 'Rafael', isYou: !pagaEla },
  ],
  principalFirstName: 'Mariana',
  callerCanManageBilling: pagaEla,
})
const pagamento = (n, kind, description, amountInCents, payerFirstName, dia) => ({
  id: `2222222${n}-aaaa-4222-8222-22222222222${n}`,
  consumerId: 'c',
  status: 'PAID',
  method: n === 3 ? 'PIX' : 'CREDIT_CARD',
  amountInCents,
  currency: 'BRL',
  description,
  metadata: {},
  createdAt: `2026-${dia}T12:00:00.000Z`,
  paidAt: `2026-${dia}T12:00:00.000Z`,
  kind,
  payerFirstName,
})
const HISTORICO = [
  pagamento(1, 'subscription', 'Pacote da família · mensal', '29700', 'Mariana', '12-15'),
  pagamento(2, 'subscription', 'Pacote da família · mensal', '29700', 'Mariana', '11-15'),
  pagamento(3, 'course', 'Transformando o vilão em aliado', '6700', 'Rafael', '10-02'),
]
const terms = {
  version: 'termos-familia-2026-12',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://sistemazero.example/termos/familia',
}
const cotacaoDaExtra = (extras) => ({
  plano: 'mensal',
  quoteId: `88888888-bbbb-4888-8888-88888888888${extras}`,
  checkoutContextId: '99999999-bbbb-4999-8999-999999999999',
  expiresAt: '2099-12-31T15:00:00.000Z',
  base: { endsAt: '2027-01-15T03:00:00.000Z', extrasActive: 1, extrasAvailable: 2 },
  components: Array.from({ length: extras }, (_, n) => ({
    componentId: `aaaaaaa${n}-bbbb-4aaa-8aaa-aaaaaaaaaaaa`,
    description: 'Criança extra até a próxima mensalidade',
    grossCents: 4990,
    discountCents: 0,
    netCents: 4990,
    endsAt: '2027-01-15T03:00:00.000Z',
    remainingDays: 30,
    referenceDays: 30,
    terms,
    guaranteeDays: 7,
    paymentMethods: ['pix', 'card'],
  })),
  totalCents: 4990 * extras,
  paymentMethods: ['pix', 'card'],
  monthlyCents: 4990,
  joinsMonthly: true,
})

async function corpo(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

async function api(request, url, send) {
  const caminho = url.pathname
  const falha = cenario === 'falha'
  const erro = () => send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
  if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
  if (caminho.includes('unread')) return send({ count: 1 })
  if (caminho === '/api/familia/openrouter')
    return send({
      account: {
        available: true,
        connected: false,
        source: 'platform',
        externalDailyLimitMicroUsd: null,
        externalMonthlyLimitMicroUsd: null,
      },
    })
  if (caminho === '/api/auth/me' && request.method === 'PATCH') {
    cadastro.push(await corpo(request))
    return send({ ok: true })
  }
  if (caminho === '/api/members/adult/profile' && request.method === 'PUT') {
    const prefs = await corpo(request)
    salvas.push(prefs)
    return send(prefs)
  }
  if (caminho === '/api/members/preferences') {
    if (falhaPreferencias) return erro()
    if (falhaGravar && request.method === 'PUT') return erro()
    if (request.method === 'PUT') {
      salvas.push(await corpo(request))
      return send({ ok: true })
    }
    return send({
      palette: 'blue',
      platform: null,
      leagueVisibility: { selfOnly: true, chosen: false },
    })
  }
  // Compras e assinatura.
  if (caminho === '/api/payments/my/subscriptions')
    return falha
      ? erro()
      : send({ items: ['outro-adulto', 'avulso'].includes(cenario) ? [] : [pacote] })
  if (caminho === '/api/payments/my/family-subscriptions')
    return falha
      ? erro()
      : send(
          cenario === 'avulso'
            ? { ...daFamilia(true), items: [], adults: [] }
            : cenario === 'depois'
              ? { ...daFamilia(true), adults: [{ firstName: 'Mariana', isYou: true }] }
              : daFamilia(cenario !== 'outro-adulto'),
        )
  if (caminho === '/api/payments/my') {
    if (falha) return erro()
    pedidos.push(url.search)
    const tipo = url.searchParams.get('kind')
    const items = (
      cenario === 'avulso'
        ? [{ ...HISTORICO[2], payerFirstName: 'Mariana' }]
        : cenario === 'depois'
          ? HISTORICO.slice(0, 2)
          : HISTORICO
    ).filter((item) => !tipo || item.kind === tipo)
    return send({ items, total: items.length, limit: 20, offset: 0 })
  }
  if (caminho === '/api/familia/conta/extras')
    return send(
      cenario === 'outro-adulto'
        ? { managesBilling: false, riders: [] }
        : {
            managesBilling: true,
            riders:
              cenario === 'com-extra'
                ? [
                    {
                      orderId: '55555555-bbbb-4555-8555-555555555555',
                      componentId: '66666666-bbbb-4666-8666-666666666666',
                      state: 'active',
                      monthlyCents: 4990,
                      coveredUntil: '2027-01-15T03:00:00.000Z',
                      joinedAt: '2026-12-02T10:00:00.000Z',
                      leftAt: null,
                      leaveRequestedAt: null,
                    },
                  ]
                : [],
          },
    )
  if (caminho === '/api/familia/conta/extras/cotacao') {
    assert.equal(request.headers['x-sz-viewer'], MARIANA)
    const { extras } = await corpo(request)
    return send(cotacaoDaExtra(extras))
  }
  if (caminho === '/api/familia/conta/creditos-de-curso')
    return send({
      otherAdult: cenario !== 'avulso',
      courses: ['outro-adulto', 'depois'].includes(cenario)
        ? []
        : [
            {
              sourcePaymentId: '22222223-aaaa-4222-8222-222222222223',
              name: 'Transformando o vilão em aliado',
              accessEndsAt: '2027-04-02T03:00:00.000Z',
              authorized: false,
            },
          ],
    })
  if (caminho === '/api/familia/familias/criacao')
    return send({
      families: [
        {
          familyId: FAMILIA,
          version: 1,
          label: 'Família Lima',
          createdAt: '2026-11-15T12:00:00.000Z',
        },
      ],
      page: { limit: 50, nextCursor: null },
    })
  if (caminho === `/api/familia/familias/${FAMILIA}/vagas`) {
    if (falha) return erro()
    const profileId = url.searchParams.get('profileId')
    const vaga = (n, kind, startsAt) => ({
      id: `bbbbbbb${n}-aaaa-4bbb-8bbb-bbbbbbbbbbbb`,
      version: 1,
      source: { kind, id: `ccccccc${n}-aaaa-4ccc-8ccc-cccccccccccc`, version: 1 },
      startsAt,
    })
    return send({
      familyId: FAMILIA,
      profileId,
      allocations:
        profileId === THEO
          ? [vaga(1, 'purchase', '2026-11-15T12:00:00.000Z')]
          : [
              vaga(2, 'purchase', '2026-11-15T12:00:00.000Z'),
              vaga(3, 'institution_link', '2026-08-03T12:00:00.000Z'),
            ],
      page: { limit: 50, nextCursor: null },
    })
  }
  if (caminho === `/api/familia/familias/${FAMILIA}/bolsas`) return send({ items: [] })
  if (caminho === '/api/commerce/pending') return send({ items: [] })
  // Assinar.
  if (caminho === '/api/payments/my/card-config')
    return send({ available: false, accountIdentifier: null, environment: 'sandbox' })
  if (caminho === '/api/familia/conta/assinatura/familia') return send({ state: 'present' })
  if (caminho === '/api/familia/conta/assinatura/cotacao') {
    const { extras } = await corpo(request)
    const base = quoteView().components[0]
    return send(
      quoteView({
        quoteId: `77777777-cccc-4777-8777-77777777777${extras}`,
        components: [
          base,
          ...Array.from({ length: extras }, (_, n) => ({
            ...base,
            componentId: `ddddddd${n}-aaaa-4ddd-8ddd-dddddddddddd`,
            kind: 'extra',
            description: 'Criança extra por 12 meses',
            grossCents: 53900,
            netCents: 53900,
          })),
        ],
        totalCents: 319000 + 53900 * extras,
      }),
    )
  }
  return send({ error: { code: 'NOT_FOUND' } }, 404)
}

// ── As telas ──────────────────────────────────────────────────────────────────────────────────

const TELAS_DA_PROVA = [
  ['conta', '/conta', 'Mariana Lima'],
  ['conta-avulso', '/conta?variacao=avulso', 'Mariana Lima'],
  ['conta-depois', '/conta?variacao=depois', 'Mariana Lima'],
  ['conta-suporte', '/conta?variacao=suporte', 'Mariana Lima'],
  ['conta-cadastro', '/conta?variacao=cadastro', 'Mariana Lima'],
  ['conta-falha', '/conta?variacao=falha', 'Mariana Lima'],
  ['conta-sem-resposta', '/conta?variacao=sem-resposta', 'Mariana Lima'],
  ['compras-pagador', '/conta/compras', 'Compras e assinatura', 'pagador'],
  ['compras-outro-adulto', '/conta/compras', 'Compras e assinatura', 'outro-adulto'],
  ['compras-com-extra', '/conta/compras', 'Compras e assinatura', 'com-extra'],
  ['compras-falha', '/conta/compras', 'Compras e assinatura', 'falha'],
  ['compras-avulso', '/conta/compras?variacao=avulso', 'Compras e assinatura', 'avulso'],
  ['compras-depois', '/conta/compras?variacao=depois', 'Compras e assinatura', 'depois'],
  ['assinar', '/conta/assinar', 'Assinatura da família'],
  ['pacote', '/pacote', 'Este curso faz parte do pacote da família'],
  ['pacote-geral', '/pacote?variacao=geral', 'Isto faz parte do pacote da família'],
]

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-conta-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'conta',
    sessionId: MARIANA,
    api,
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    // `MESA_CONTA_SO=compras` passa só as telas cujo nome começa assim (para olhar uma de cada vez).
    const so = process.env.MESA_CONTA_SO
    for (const [nome, caminho, titulo, qual] of TELAS_DA_PROVA) {
      if (so && !nome.startsWith(so)) continue
      const larguras = nome === 'conta' ? [1440, 1024, 768, 390, 320] : [1440, 390, 320]
      for (const largura of larguras) {
        cenario = qual ?? 'pagador'
        falhaPreferencias = nome === 'conta-falha'
        salvas = []
        cadastro = []
        await page.setViewportSize({
          width: largura,
          height: largura === 320 ? 568 : largura === 390 ? 844 : 1000,
        })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: titulo }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')

        if (nome.startsWith('conta')) {
          const suporte = nome === 'conta-suporte'
          const menu = main.getByRole('navigation', { name: 'Partes da conta' })
          const opcoes = menu.getByRole('button', { name: 'Opções da conta' })
          if (largura < 1024) await opcoes.click()
          assert.equal(
            await menu.getByRole('link', { name: 'Código da escola' }).count(),
            suporte ? 0 : 1,
          )
          assert.equal(
            await main
              .getByRole('link', { name: 'Compras e assinatura' })
              .first()
              .getAttribute('href'),
            '/conta/compras',
          )
          const rotulos = await menu.getByRole('link').allTextContents()
          assert.deepEqual(rotulos, [
            ...(suporte ? [] : ['Meu Início']),
            'Dados pessoais',
            'Na Comunidade',
            ...(nome === 'conta-avulso' ? [] : ['Créditos e voz']),
            'Senha',
            'Como prefiro usar',
            'Cor da plataforma',
            ...(suporte ? [] : ['Assistentes no Estúdio']),
            ...(['conta-falha', 'conta-suporte'].includes(nome) ? [] : ['Indicações']),
            'Compras e assinatura',
            ...(suporte ? [] : ['Código da escola']),
            'Ajuda e chamados',
          ])
          await main.getByRole('heading', { name: 'Como prefiro usar' }).waitFor()
          if (nome !== 'conta-falha')
            await main.getByRole('switch', { name: 'Texto maior' }).waitFor()
          if (largura < 1024) await opcoes.click()
          if (nome === 'conta-avulso') {
            await main.getByText(/sem cadastrar uma criança/).waitFor()
            assert.equal(await main.locator('#voce a[href="/minha-familia"]').count(), 0)
          }
          if (nome === 'conta-depois')
            await main.getByText(/Você deixou o Kids para depois/).waitFor()
          if (nome === 'conta-suporte') {
            assert.equal(await main.locator('#voce').count(), 0)
            assert.equal(await main.getByRole('button', { name: 'Salvar dados' }).count(), 0)
            assert.equal(await main.locator('#firstName').isDisabled(), true)
            assert.equal(await main.locator('#currentPassword').count(), 0)
          }
          if (nome === 'conta-cadastro') assert.equal(await main.locator('#phone').count(), 0)
        }
        if (nome === 'conta') {
          await page.evaluate(() => document.fonts.ready)
          const cores = main.locator('#cor [role=radiogroup] label')
          assert.equal(await cores.count(), 6)
          for (const caixas of [cores, main.locator('#dados #phone, #dados #email')]) {
            assert.deepEqual(
              await caixas.evaluateAll((itens) =>
                itens
                  .filter((el) => el.scrollWidth > el.clientWidth + 1)
                  .map((el) => el.id || el.textContent),
              ),
              [],
              `${onde}: o conteúdo deve caber dentro de cada caixa`,
            )
          }
          await main.getByText('1 · Acompanhar no Kids').waitFor()
          await main.getByText('2 · Criar').waitFor()
          await main.getByRole('link', { name: 'Mudar minhas escolhas' }).waitFor()
          await main.getByRole('heading', { name: 'Indicações' }).waitFor()
        }
        if (nome === 'conta-falha') {
          await main.getByText(/Não foi possível consultar suas preferências/).waitFor()
          assert.equal(await main.getByRole('switch').count(), 0)
          await main.getByRole('button', { name: 'Tentar de novo' }).first().waitFor()
          assert.equal(await main.getByRole('link', { name: 'Mudar minhas escolhas' }).count(), 0)
          assert.equal(await main.getByRole('link', { name: 'Personalizar meu Início' }).count(), 0)
        }
        if (nome === 'conta-sem-resposta')
          await main.getByRole('link', { name: 'Personalizar meu Início' }).waitFor()

        if (nome === 'compras-avulso') {
          await main.getByRole('link', { name: 'Conhecer os planos' }).waitFor()
          await main.getByText(/Acesso ao curso até/).waitFor()
          assert.equal(await main.getByText('Crédito não compartilhado').count(), 0)
        }
        if (nome === 'compras-depois') {
          await main.getByText(/mesmo sem criar um perfil no Kids/).waitFor()
          assert.equal(
            await main.getByRole('button', { name: 'Incluir uma criança extra' }).count(),
            0,
          )
        }
        if (nome.startsWith('compras')) {
          assert.equal(
            await main.getByRole('link', { name: 'Ver meus cursos' }).getAttribute('href'),
            '/aprender?acesso=liberados',
          )
          const caminhoDaPagina = main.getByRole('navigation', { name: 'Caminho' })
          assert.equal(
            await caminhoDaPagina.getByRole('link', { name: 'Conta' }).getAttribute('href'),
            '/conta',
          )
        }
        if (
          nome === 'compras-pagador' ||
          nome === 'compras-com-extra' ||
          nome === 'compras-outro-adulto'
        ) {
          await main.getByText('Sua assinatura', { exact: true }).waitFor()
          await main.getByRole('heading', { name: 'Pacote da família · mensal' }).waitFor()
          await main.getByText('Próxima cobrança, no cartão final 4242').waitFor()
          await main.getByText('2 adultos').waitFor()
          await main.getByText('2 de 2').waitFor()
          await main.getByText('Crianças no plano: Theo e Sofia').waitFor()
          await main.getByRole('button', { name: 'Pausar' }).waitFor()
          await main.getByRole('button', { name: 'Cancelar a renovação' }).waitFor()
          // De onde vem a vaga: a compra da família e a escola, cada uma com o "Desde".
          const vagas = main.getByRole('table').first()
          await vagas.getByText('Compra da família').first().waitFor()
          await vagas.getByText('Escola').waitFor()
          // A segunda vaga da Sofia (a da escola) diz de quem é: o nome em cada linha dela.
          assert.equal(await vagas.getByRole('row').filter({ hasText: 'Sofia' }).count(), 2)
          await vagas.getByText('2ª vaga').waitFor()
          // "Trocar o cartão" e "Pausar" com o ícone da prancha.
          assert.equal(await main.getByRole('button', { name: 'Pausar' }).locator('svg').count(), 1)
          await main.getByText('sem cobrar duas vezes', { exact: false }).waitFor()
          // O histórico da família, com quem pagou.
          await main.getByText('Quem pagou', { exact: true }).waitFor({ state: 'attached' })
          if (largura === 390)
            await main
              .getByText(/· Mariana ·/)
              .first()
              .waitFor()
          await main.getByRole('button', { name: 'Ver detalhes' }).first().waitFor()
          for (const filtro of ['Tudo', 'Assinatura', 'Cursos'])
            await main.getByRole('button', { name: filtro, exact: true }).waitFor()
          assert.equal(pedidos.at(-1), '?limit=20&offset=0&scope=family')
        }
        if (nome === 'compras-pagador' || nome === 'compras-com-extra') {
          await main.getByRole('button', { name: 'Trocar o cartão' }).waitFor()
          // As três ações da prancha com a mesma altura (o `Button` do ui vence a receita sem `!`).
          const alturas = await Promise.all(
            ['Trocar o cartão', 'Pausar'].map(async (rotulo) =>
              Math.round(
                (await main.getByRole('button', { name: rotulo }).boundingBox())?.height ?? 0,
              ),
            ),
          )
          assert.ok(
            Math.abs((alturas[0] ?? 0) - (alturas[1] ?? 0)) <= 2,
            `${nome} ${largura}: Trocar o cartão (${alturas[0]} px) e Pausar (${alturas[1]} px) com alturas diferentes`,
          )
          await main.getByText('Rafael também vê o que a família contratou').waitFor()
          await main.getByRole('heading', { name: 'Crianças extras' }).waitFor()
          await main.getByRole('heading', { name: 'Crédito de curso' }).waitFor()
          await main.getByText('Transformando o vilão em aliado').first().waitFor()
          await main.getByRole('heading', { name: 'Bolsas e compras pendentes' }).waitFor()
        }
        if (nome === 'compras-pagador') {
          await main.getByText('Nenhuma criança extra agora.').waitFor()
          if (largura === 1440) {
            // O filtro pede um tipo só ao Payments.
            await main.getByRole('button', { name: 'Cursos', exact: true }).click()
            await page.waitForFunction(() =>
              [...document.querySelectorAll('main button[aria-pressed="true"]')].some(
                (el) => el.textContent?.trim() === 'Cursos',
              ),
            )
            await main.getByText('Rafael', { exact: true }).first().waitFor()
            assert.equal(pedidos.at(-1), '?limit=20&offset=0&kind=course&scope=family')
            await main.getByRole('button', { name: 'Tudo', exact: true }).click()
            // Pausar: a consequência no diálogo, e os dois adultos recebem o aviso.
            await main.getByRole('button', { name: 'Pausar' }).click()
            const dialogo = page.getByRole('dialog')
            await dialogo.getByText(/Os adultos da família recebem o aviso\./).waitFor()
            await page.screenshot({ path: join(artifacts, 'compras-pausar-1440.png') })
            await page.keyboard.press('Escape')
            await dialogo.waitFor({ state: 'detached' })
          }
        }
        if (nome === 'compras-outro-adulto') {
          await main.getByText('Mariana paga a assinatura da família.').waitFor()
          assert.equal(await main.getByRole('button', { name: 'Trocar o cartão' }).count(), 0)
          assert.equal(await main.getByRole('heading', { name: 'Crianças extras' }).count(), 0)
          assert.equal(
            await main.getByRole('button', { name: 'Incluir uma criança extra' }).count(),
            0,
          )
        }
        if (nome === 'compras-com-extra') {
          await main.getByText('Criança extra 1').waitFor()
          await main.getByRole('button', { name: 'Retirar da mensalidade' }).waitFor()
          await main.getByRole('button', { name: 'Incluir uma criança extra' }).click()
          await main.getByText('Total hoje').waitFor()
          await main.getByRole('button', { name: 'Mais uma' }).click()
          await main.getByRole('button', { name: /Incluir e pagar R\$\s99,80/ }).waitFor()
          await main.getByRole('checkbox', { name: /Li e aceito/ }).waitFor()
        }
        if (nome === 'compras-falha') {
          await main.getByText('Não deu para ler as suas assinaturas agora.').waitFor()
          await main.getByRole('button', { name: 'Tentar de novo' }).first().waitFor()
          await main.getByText('Não deu para ler o histórico agora.').waitFor()
          await main.getByRole('heading', { name: 'Crédito de curso' }).waitFor()
          // As vagas que não vieram não viram "Sem vaga agora".
          assert.equal(
            (await main.getByRole('button', { name: 'Tentar de novo' }).count()) >= 2,
            true,
          )
          assert.equal(await main.getByText('Sem vaga agora').count(), 0)
          assert.equal(await main.getByText('Nenhuma compra', { exact: false }).count(), 0)
        }

        if (nome === 'assinar') {
          // Fora da moldura: sem o menu nem o bloco das crianças.
          assert.equal(await page.getByRole('navigation', { name: 'Crianças' }).count(), 0)
          assert.equal(
            await page.getByRole('link', { name: 'Voltar', exact: true }).getAttribute('href'),
            '/conta/compras',
          )
          await main.getByText('Pacote da família por 12 meses', { exact: true }).first().waitFor()
          await main.getByRole('checkbox', { name: 'Não usar o crédito agora' }).waitFor()
          await main.getByRole('button', { name: 'Mais uma' }).click()
          await main.getByText('Criança extra por 12 meses').first().waitFor()
          await main.getByRole('checkbox', { name: /Li e aceito/ }).waitFor()
          await main.getByRole('button', { name: /Assinar e pagar/ }).waitFor()
        }

        if (nome.startsWith('pacote')) {
          await main.getByText('Assinatura do Sistema Zero').waitFor()
          await main
            .getByText('Cancelamento pela conta, quando quiser.', { exact: false })
            .waitFor()
          await main.getByText(/Criança extra: R\$\s49,90 por mês/).waitFor()
          // Os cinco itens da prancha, do core (`itensDoPacote`), sem "pais".
          const itens = main.getByRole('list', { name: 'O que o pacote inclui' })
          assert.equal(await itens.getByRole('listitem').count(), 5)
          await itens.getByText('Todo o catálogo digital').waitFor()
          await itens.getByText('2 adultos e 2 crianças').waitFor()
          assert.doesNotMatch(await main.innerText(), /\bpais\b/i)
          assert.match(
            await main.getByRole('link', { name: 'Ver planos e pagamento' }).getAttribute('href'),
            /^\/conta\/assinar\?de=%2Fpacote/,
          )
        }
        if (nome === 'pacote') {
          await main.getByRole('heading', { name: 'Prefere só este curso?' }).waitFor()
          await main.getByText(/R\$\s67 · acesso por 6 meses/).waitFor()
          await main.getByRole('button', { name: 'Só este curso' }).waitFor()
          await main.getByText('Curso · 12 aulas').waitFor()
          await main.getByText('com Júlio Sousa').waitFor()
          // O outro adulto pelo nome, quando a leitura dos adultos deu certo.
          await main.getByText('para você e para Rafael.', { exact: false }).waitFor()
        }
        if (nome === 'pacote-geral')
          assert.equal(
            await main.getByRole('heading', { name: 'Prefere só este curso?' }).count(),
            0,
          )

        if (largura <= 390 || nome === 'conta') await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        // A foto de página inteira com a página no alto (o menu e o trilho são `sticky`).
        // Sem o anel de foco que um diálogo fechado devolve ao botão (a foto é da tela em repouso).
        await page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          window.scrollTo(0, 0)
        })
        // Na foto de página inteira, o menu fixo do celular fica no fim, sem cobrir o conteúdo.
        const janela = page.viewportSize()
        if (largura <= 768)
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
        if (largura <= 768) await page.setViewportSize(janela)
        const detalhe = async (id, arquivo) => {
          await semRolagemLateral(page, arquivo)
          await alvosDeToque(page, arquivo)
          await letraMinima(page, arquivo)
          // O recorte da seção aberta pode ser maior do que a janela do telefone.
          const altura = await main.locator(id).evaluate((el) => el.scrollHeight)
          if (altura > janela.height - 240)
            await page.setViewportSize({ width: largura, height: altura + 300 })
          await main.locator(id).scrollIntoViewIfNeeded()
          await main.locator(id).evaluate((el) => el.scrollIntoView({ block: 'center' }))
          await main.locator(id).screenshot({ path: join(artifacts, `${arquivo}-${largura}.png`) })
          if (altura > janela.height - 240) await page.setViewportSize(janela)
        }
        const uso = main.locator('#como-prefiro-usar')
        if (nome === 'conta-falha') {
          falhaPreferencias = false
          await uso.getByRole('button', { name: 'Tentar de novo' }).click()
          await uso.getByRole('switch', { name: 'Texto maior' }).waitFor()
        }
        if (nome === 'conta-avulso') {
          await main.locator('#senha summary').click()
          await main.locator('#senha a[href="/esqueci-senha"]').waitFor()
          assert.equal(await main.locator('#currentPassword').count(), 0)
          await detalhe('#senha', 'codigo')
        }
        if (nome === 'conta') {
          const menu = main.getByRole('navigation', { name: 'Partes da conta' })
          const abrirSenha = async () => {
            if (largura < 1024) await menu.getByRole('button', { name: 'Opções da conta' }).click()
            await menu.getByRole('link', { name: 'Senha', exact: true }).click()
            await main.locator('#currentPassword').waitFor()
          }
          await abrirSenha()
          await detalhe('#senha', 'senha')
          await main.locator('#senha summary').click()
          await abrirSenha()
          await main.locator('#senha summary').click()
          const dados = main.locator('#dados')
          await dados.locator('#firstName').fill('   ')
          await dados.getByRole('button', { name: 'Salvar dados' }).click()
          await dados.getByText('Informe seu nome.').waitFor()
          assert.equal(cadastro.length, 0)
          await dados.locator('#firstName').fill(' Mariana ')
          await dados.getByRole('button', { name: 'Salvar dados' }).click()
          await dados.getByText('Dados salvos.').waitFor()
          assert.deepEqual(cadastro, [
            { firstName: 'Mariana', lastName: 'Lima', phone: '11987654321' },
          ])
          await dados.getByRole('button', { name: 'Ver o que aparece na Comunidade' }).click()
          const perfil = main.locator('#identidade')
          await perfil.getByRole('checkbox').uncheck()
          await perfil.getByRole('button', { name: 'Salvar preferências' }).click()
          await perfil.getByText('Seu perfil está oculto para outros membros.').waitFor()
          await detalhe('#identidade', 'privacidade')
          await perfil.locator('summary').click()
          const voz = main.locator('#creditos')
          await voz.locator('summary').click()
          await detalhe('#creditos', 'voz')
          await voz.getByRole('checkbox').check()
          await voz.getByRole('button', { name: 'Salvar preferência' }).click()
          await voz.getByText('Ligada', { exact: true }).waitFor()
          assert.equal(salvas.at(-1).publicEnabled, false)
          assert.equal(salvas.at(-1).voiceEnabled, true)
          await voz.locator('summary').click()
          await main.locator('#assistentes summary').click()
          await detalhe('#assistentes', 'assistentes')
          await main.locator('#assistentes summary').click()
          const trocar = async (name) => {
            await uso.getByRole('switch', { name }).click()
            await uso.getByText('Preferência salva.').waitFor()
          }
          await trocar('Legendas nos vídeos')
          assert.equal(
            await page.evaluate(() => {
              const video = document.createElement('video')
              const faixa = video.addTextTrack('captions', 'Português', 'pt-BR')
              faixa.mode = 'disabled'
              document.body.append(video)
              video.dispatchEvent(new Event('loadedmetadata'))
              video.remove()
              return faixa.mode
            }),
            'showing',
          )
          await trocar('Mostrar o botão Ouvir')
          await trocar('Falar em vez de escrever')
          assert.deepEqual(
            await page.evaluate(() => {
              const botao = document.createElement('button')
              document.body.append(botao)
              botao.className = 'sz-zappy-ouvir'
              const ouvir = getComputedStyle(botao).display
              botao.className = ''
              botao.dataset.szVoiceInput = ''
              const ditado = getComputedStyle(botao).display
              botao.remove()
              return [ouvir, ditado]
            }),
            ['none', 'none'],
          )
          falhaGravar = true
          const movimento = uso.getByRole('switch', { name: 'Menos movimento' })
          await movimento.click()
          await uso.getByText(/Restauramos a opção anterior/).waitFor()
          assert.equal(await movimento.getAttribute('aria-checked'), 'false')
          await detalhe('#como-prefiro-usar', 'erro-salvar')
          falhaGravar = false
          await trocar('Menos movimento')
          await trocar('Texto maior')
          assert.equal(
            await page.evaluate(() => document.documentElement.dataset.szTextoMaior),
            'true',
          )
          await detalhe('#como-prefiro-usar', 'preferencias')
        }
      }
    }

    // As pranchas abertas no mesmo navegador, para olhar lado a lado (numa aba à parte: os scripts
    // do canvas não rodam fora dele e não contam como erro da tela).
    if (process.env.QA_COMPARAR_PRANCHA !== '0') {
      const prancha = await page.context().newPage()
      for (const nome of ['Conta', 'Compras', 'Assinar', 'Pacote']) {
        await prancha.setViewportSize({ width: 1440, height: 1000 })
        await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
          waitUntil: 'domcontentloaded',
        })
        await prancha.waitForTimeout(300)
        await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
      }
      await prancha.close()
    }
  },
)
console.log('mesa-conta: ok')
