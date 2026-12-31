import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Minha família da Mesa da família (lote 3), com o CSS e as fontes reais, a 1440 e a 390 px: a
// visão geral com decisões, em dia, com uma criança só e com a leitura que falhou; Adultos da casa;
// Adicionar uma criança (o passo 2, como na prancha); e Fazer junto. Confere os blocos de cada
// prancha, a linha verde sem decisões, "Não deu para ler" na falha, os chips das crianças no
// celular e a página sem rolagem para o lado. As fotos ficam em `.cache/familia-mesa/familia/`, ao
// lado das fotos das pranchas abertas no mesmo navegador.
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const RAFAEL = '77777777-aaaa-4777-8777-777777777777'
const FAMILIA = '88888888-aaaa-4888-8888-888888888888'
const COHORT = '99999999-aaaa-4999-8999-999999999991'
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const TODAS = ['read_progress', 'communicate', 'organize_activities', 'manage_consents']
const sha = 'a'.repeat(64)
const daqui = (dias, hora = 15) => {
  const at = new Date(Date.now() + dias * 86_400_000)
  at.setUTCHours(hora + 3, 0, 0, 0)
  return at.toISOString()
}

const perfil = (profileId, label) => ({
  profileId,
  label,
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'principal', permissions: TODAS, authorizationVersion: 1 },
})
const guardas = (profileId) => ({
  profileId,
  authorizationVersion: 1,
  guardians: [
    {
      userId: MARIANA,
      label: 'Mariana',
      role: 'principal',
      state: 'active',
      current: true,
      permissions: TODAS,
      authorizationVersion: 1,
      acceptedAt: '2026-11-01T12:00:00.000Z',
    },
    {
      userId: RAFAEL,
      label: 'Rafael',
      role: 'companion',
      state: 'active',
      current: true,
      permissions: ['read_progress', 'organize_activities'],
      authorizationVersion: 1,
      acceptedAt: '2026-12-10T15:00:00.000Z',
    },
  ],
  guardiansNextCursor: null,
  invitations:
    profileId === SOFIA
      ? [
          {
            id: '99999999-aaaa-4999-8999-999999999999',
            recipientEmail: 'vo.helena@exemplo.com',
            permissions: ['read_progress'],
            state: 'pending',
            expiresAt: daqui(5),
            version: 1,
          },
        ]
      : [],
  invitationsNextCursor: null,
})
const termos = {
  guardianship: {
    id: '99999999-aaaa-4999-8999-999999999992',
    policyVersion: 'v1',
    textVersion: 'v1',
    bodySha256: sha,
    textBody:
      'Ao criar este perfil, você confirma que é responsável pela criança e que pode decidir por ela aqui: autorizar aparelhos, publicações e o que a escola pode saber de casa. Não pedimos documentos para criar o perfil. Se existe uma decisão da Justiça sobre quem cuida da criança, fale com a equipe em Ajuda.',
    rules: {
      declarationResult: 'accept_scoped_declaration',
      permissions: ['read_progress'],
      validitySeconds: null,
    },
  },
  ageDeclaration: {
    policyId: '99999999-aaaa-4999-8999-999999999993',
    policyVersion: 'v1',
    methodRef: '99999999-aaaa-4999-8999-999999999994',
    bodySha256: sha,
    rationale: 'Declaração de nascimento para a participação educativa.',
  },
}
const oficinas = {
  nextCursor: null,
  programs: [],
  courses: [],
  cohorts: [
    {
      id: COHORT,
      programId: '',
      title: 'Jogo de plataforma ao vivo',
      timeZone: 'America/Sao_Paulo',
      capacity: 8,
      accessDays: 30,
      teacherIds: [],
      status: 'open',
      createdAt: '2026-12-01T12:00:00.000Z',
    },
  ],
  sessions: [
    {
      id: '99999999-aaaa-4999-8999-999999999995',
      cohortId: COHORT,
      order: 1,
      title: 'Jogo de plataforma ao vivo',
      startsAt: daqui(3),
      endsAt: daqui(3, 16),
      accessEndsAt: daqui(33),
      occurrenceId: '99999999-aaaa-4999-8999-999999999996',
    },
  ],
  enrollments: [
    {
      id: '99999999-aaaa-4999-8999-999999999997',
      cohortId: COHORT,
      accountId: MARIANA,
      learnerId: THEO,
      learnerName: 'Theo',
      status: 'active',
      source: 'purchase',
      createdAt: '2026-12-02T12:00:00.000Z',
    },
  ],
}
const sugestao = (profileId, titulo, mine, nome, progresso) => ({
  suggestionId: `${profileId.slice(0, 8)}-cccc-4ccc-8ccc-${String(titulo.length).padStart(12, '0')}`,
  profileId,
  libraryId: '99999999-aaaa-4999-8999-99999999999a',
  activityId: '99999999-aaaa-4999-8999-99999999999b',
  revisionId: '99999999-aaaa-4999-8999-99999999999c',
  variantId: null,
  activityTitle: titulo,
  state: 'open',
  progress: progresso,
  mine,
  suggestedByName: nome,
  suggestedAt: '2026-12-12T12:00:00.000Z',
})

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
        if (!rola) quem.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120))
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

/** Nenhum alvo de toque menor que 44 px de altura (botões e links fora do texto corrido). */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [...document.querySelectorAll('main button, main a.sz-btn, main a.sz-btn-outline, main input')]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        if (el.type === 'checkbox' || el.type === 'radio') {
          const label = el.closest('label')
          return label ? label.getBoundingClientRect().height < 43.5 : rect.height < 20
        }
        return rect.height < 43.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.ariaLabel || '').trim()}"`)
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

const TELAS_DA_PROVA = [
  ...['avulso', 'primeira', 'lotado', 'pendente', 'guarda'].map((caso) => [
    `visao-${caso}`,
    `/minha-familia/criancas?variacao=${caso}`,
    null,
  ]),
  ['junto-um', '/minha-familia/fazer-junto?variacao=uma-crianca', null],
  ['visao-decisoes', '/minha-familia/criancas?variacao=decisoes', 'Familia'],
  ['visao-em-dia', '/minha-familia/criancas?variacao=em-dia', null],
  ['visao-uma-crianca', '/minha-familia/criancas?variacao=uma-crianca', null],
  ['visao-falha', '/minha-familia/criancas?variacao=falha', null],
  ['adultos', '/minha-familia/responsaveis', 'Responsaveis'],
  ['nova-crianca', '/minha-familia/criancas/nova', 'NovaCrianca'],
  ['fazer-junto', '/minha-familia/fazer-junto', 'FazerJunto'],
]

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-familia-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'familia',
    sessionId: MARIANA,
    async api(request, url, send) {
      const caminho = url.pathname
      if (caminho === '/api/familia/pendencias') {
        const variacao = new URL(request.headers.referer ?? url).searchParams.get('variacao')
        return send({ count: variacao === 'decisoes' ? 3 : 0, items: [] })
      }
      if (caminho.includes('unread')) return send({ count: 1 })
      if (caminho === '/api/familia/exclusoes') return send({ removals: [] })
      if (caminho === '/api/familia/arquipelago/limite')
        return send({ limiteDiarioMinutos: 60, algumaCriancaVe: true })
      if (caminho === '/api/familia/arquipelago/permissoes')
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      // Adultos da casa.
      if (caminho === '/api/familia/guardians')
        return send({ profiles: [perfil(THEO, 'Theo'), perfil(SOFIA, 'Sofia')], nextCursor: null })
      const guardiao = /^\/api\/familia\/children\/([^/]+)\/guardians$/.exec(caminho)
      if (guardiao && request.method === 'GET') return send(guardas(guardiao[1]))
      // Adicionar uma criança.
      if (caminho === '/api/familia/profile-requests')
        return send({
          kind: url.searchParams.get('kind'),
          requests: [],
          page: { limit: 20, nextCursor: null },
        })
      if (caminho === '/api/familia/familias/criacao')
        return send({
          families: [
            {
              familyId: FAMILIA,
              version: 1,
              label: 'Família de Mariana',
              createdAt: '2026-11-01T12:00:00.000Z',
            },
          ],
          page: { limit: 20, nextCursor: null },
        })
      if (caminho === '/api/familia/familias/termos') return send(termos)
      if (caminho === `/api/familia/familias/${FAMILIA}/fontes`)
        return send({
          familyId: FAMILIA,
          sources: [
            {
              source: { kind: 'purchase', id: '99999999-aaaa-4999-8999-99999999999d', version: 1 },
              profileCapacity: 2,
              allocated: 2,
              endsAt: null,
              resources: [{ kind: 'journey', audience: 'kids' }],
            },
            {
              source: {
                kind: 'scholarship',
                id: '99999999-aaaa-4999-8999-99999999999e',
                version: 1,
              },
              profileCapacity: 1,
              allocated: 0,
              endsAt: daqui(180, 9),
              resources: [{ kind: 'journey', audience: 'kids' }],
            },
          ],
          page: { limit: 50, nextCursor: null },
        })
      // Fazer junto.
      if (caminho === '/api/familia/live/enrollments') return send(oficinas)
      if (caminho === '/api/familia/live/groups') return send({ groups: [] })
      if (caminho === '/api/familia/duplas/opcoes')
        return send({ kind: 'libraries', page: { items: [], hasMore: false, nextCursor: null } })
      if (/\/api\/familia\/children\/[^/]+\/duplas$/.test(caminho))
        return send({ sessions: [], hasMore: false, nextCursor: null })
      const sugestoes = /^\/api\/familia\/children\/([^/]+)\/bibliotecas\/sugestoes$/.exec(caminho)
      if (sugestoes)
        return send({
          suggestions:
            sugestoes[1] === THEO
              ? [
                  sugestao(THEO, 'Labirinto com chave', true, 'Mariana', 'in_progress'),
                  sugestao(THEO, 'Contador de moedas', false, 'Rafael', 'completed'),
                ]
              : [sugestao(SOFIA, 'Jardim que cresce', false, null, 'not_started')],
          nextCursor: null,
          hasMore: false,
        })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [nome, caminho] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390, 320]) {
        await page.setViewportSize({ width: largura, height: largura < 768 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')

        if (nome === 'visao-avulso') {
          assert.equal(await main.getByText(/R\$/).count(), 0)
          assert.equal(
            await main.getByRole('link', { name: 'Conhecer a assinatura' }).getAttribute('href'),
            '/pacote',
          )
          await main.getByRole('link', { name: 'Continuar em Aprender' }).waitFor()
        }
        if (nome === 'visao-primeira')
          assert.equal(await main.getByRole('link', { name: 'Adicionar uma criança' }).count(), 1)
        if (nome === 'visao-lotado')
          assert.equal(
            await main.getByRole('link', { name: 'Ver vagas e compras' }).getAttribute('href'),
            '/conta/compras',
          )
        if (nome === 'visao-guarda')
          assert.equal(await main.getByRole('link', { name: /Permissões/ }).count(), 0)
        if (nome === 'visao-pendente')
          await main.getByText('Entrada em preparação', { exact: true }).first().waitFor()
        if (nome === 'junto-um') {
          assert.equal(await main.getByRole('heading', { name: 'Duplas', exact: true }).count(), 0)
          assert.equal(
            await main.getByRole('link', { name: 'Ver a ideia em Criar' }).getAttribute('href'),
            '/criar?ideia=juntos',
          )
          const link = await main
            .getByRole('link', { name: 'Explorar o assunto na Comunidade' })
            .getAttribute('href')
          assert.match(link, /^\/comunidade/)
          assert.ok(!link.includes(THEO) && !link.includes('Theo'))
        }
        if (nome === 'visao-decisoes') {
          await main.getByRole('heading', { name: 'Precisa de você' }).waitFor()
          await main
            .getByRole('article', { name: 'Theo' })
            .getByText('Sem aparelho autorizado')
            .waitFor()
          await main
            .getByRole('article', { name: 'Sofia' })
            .getByText(/Autorização do aparelho termina em/)
            .waitFor()
          await main.getByText(/Uma criança a mais custa R\$ 49,90 por mês/).waitFor()
          await main.getByText('Mariana · você').waitFor()
          await main.getByRole('heading', { name: 'Arquipélago: tempo livre por dia' }).waitFor()
          assert.equal(await main.getByText(/Exclusões marcadas: nenhuma/).count(), 0)
          if (largura < 768) {
            // No celular, as crianças viram chips na cor da faixa, e o botão do cabeçalho some.
            const chips = main.getByRole('navigation', { name: 'Abrir a página de uma criança' })
            await chips.getByRole('link', { name: 'Theo' }).waitFor()
            assert.equal(
              await chips.getByRole('link', { name: 'Adicionar uma criança' }).count(),
              0,
            )
            assert.equal(await main.locator('h1').innerText(), 'Theo, Sofia e os adultos da casa')
          } else {
            assert.equal(
              await main
                .getByRole('navigation', { name: 'Abrir a página de uma criança' })
                .isVisible(),
              false,
            )
            assert.equal(await main.locator('h1').innerText(), 'Theo, Sofia e os adultos da casa')
          }
        }
        if (nome === 'visao-em-dia') {
          assert.equal(await main.getByRole('heading', { name: 'Precisa de você' }).count(), 0)
          await main.getByText('Nenhuma decisão esperando por você.').waitFor()
        }
        if (nome === 'visao-uma-crianca') {
          assert.equal(await main.getByRole('article').count(), 1)
          await main.getByText(/Ainda cabe mais uma criança/).waitFor()
        }
        if (nome === 'visao-falha') {
          await main.getByText('Não deu para ler as decisões agora.').waitFor()
          await main.getByText('Não deu para ler a semana agora.').waitFor()
          await main.getByText('Não deu para ler os adultos agora.').waitFor()
          assert.equal(await main.getByText('Tudo em dia').count(), 0)
        }
        if (nome === 'adultos') {
          const rafael = main.getByRole('article', { name: 'Rafael' })
          await rafael.getByText(/aceitou o convite em 10 de dezembro/).waitFor()
          await rafael.getByRole('button', { name: 'Encerrar o acesso de Rafael' }).waitFor()
          await main.getByText('vo.helena@exemplo.com').waitFor()
          await main.getByRole('heading', { name: 'Convites e acessos' }).waitFor()
          await main.getByRole('group', { name: 'Para qual criança' }).waitFor()
          await main.getByRole('heading', { name: 'Mariana · você' }).waitFor()
          if (largura === 1440) {
            // Encerrar é confirmado na própria linha, sem diálogo.
            await rafael.getByRole('button', { name: 'Encerrar o acesso de Rafael' }).click()
            await rafael.getByText('Encerrar o acesso de Rafael?').waitFor()
            assert.equal(await page.getByRole('dialog').count(), 0)
            await page.screenshot({
              path: join(artifacts, 'adultos-encerrar-1440.png'),
              fullPage: true,
            })
            await rafael.getByRole('button', { name: 'Agora não' }).click()
          }
        }
        if (nome === 'nova-crianca') {
          await main
            .getByLabel('Nome completo (só a família e o certificado veem)')
            .fill('Lia Almeida Prado')
          await main.getByLabel('Apelido (o que aparece para os colegas)').fill('Céu de Lia')
          await main.getByLabel('Data de nascimento', { exact: true }).fill('2017-05-02')
          await main.getByText(/^Faixa .+ \(9 e 10 anos\)/).waitFor()
          const janela = page.viewportSize()
          if (largura < 768) {
            await semRolagemLateral(page, onde)
            await page.setViewportSize({
              width: largura,
              height: await page.evaluate(() => document.documentElement.scrollHeight),
            })
            await page.evaluate(() => window.scrollTo(0, 0))
          }
          await page.screenshot({
            path: join(artifacts, `nova-crianca-passo-1-${largura}.png`),
            fullPage: true,
          })
          await page.setViewportSize(janela)
          await main.getByRole('button', { name: 'Continuar para o passo 2' }).click()
          await main
            .getByRole('heading', { name: 'O acesso de Lia ao Kids', exact: true })
            .waitFor()
          assert.equal(
            await main.getByRole('radio', { name: /Compra da família/ }).isDisabled(),
            true,
          )
          const bolsa = main.getByRole('radio', { name: /Bolsa do Sistema Zero/ })
          // A bolsa é a única opção disponível e já vem selecionada.
          assert.equal(await bolsa.isEnabled(), true)
          assert.equal(await bolsa.isChecked(), true)
          // Com uma vaga na bolsa, o cadastro não oferece outra compra.
          assert.equal(await main.getByText('Criança extra no pacote da família').count(), 0)
          assert.equal(await main.getByText(/Uma criança a mais custa/).count(), 0)
          await main.getByRole('link', { name: 'Usar o código' }).waitFor()
          await main
            .getByRole('heading', { name: 'Como entrar no Kids depois do cadastro' })
            .waitFor()
        }
        if (nome === 'fazer-junto') {
          await main.getByRole('heading', { name: 'Oficinas ao vivo' }).waitFor()
          await main.getByRole('heading', { name: 'Duplas', exact: true }).waitFor()
          await main.getByText('Labirinto com chave').waitFor()
          await main.getByText(/Sugerida por Rafael/).waitFor()
          assert.equal(await main.getByRole('button', { name: /Comprar/ }).count(), 0)
          if (largura < 768) {
            // Sem o nome de quem sugeriu, a tela não inventa um.
            await main
              .getByRole('group', { name: 'Sugestões de qual criança' })
              .getByRole('button', { name: 'Sofia' })
              .click()
            await main.getByText(/Sugerida por outro adulto/).waitFor()
            await page.screenshot({
              path: join(artifacts, 'fazer-junto-sofia-390.png'),
              fullPage: true,
            })
            await main
              .getByRole('group', { name: 'Sugestões de qual criança' })
              .getByRole('button', { name: 'Theo' })
              .click()
          }
        }
        if (largura < 768) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        const tamanho = page.viewportSize()
        if (largura < 768 && !(await page.getByRole('dialog').count())) {
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
          await page.evaluate(() => window.scrollTo(0, 0))
        }
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
        await page.setViewportSize(tamanho)
      }
    }

    // As pranchas abertas no mesmo navegador (com a folha da proposta), para olhar lado a lado.
    // Numa aba à parte: os scripts do canvas não rodam fora dele e não contam como erro da tela.
    const prancha = await page.context().newPage()
    for (const [nome, largura] of [
      ['Familia', 1440],
      ['Responsaveis', 1440],
      ['NovaCrianca', 1440],
      ['FazerJunto', 1440],
      ['FamiliaCelular', 1440],
    ]) {
      await prancha.setViewportSize({ width: largura, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-familia: ok')
