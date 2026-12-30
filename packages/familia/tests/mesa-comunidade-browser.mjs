import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// A Comunidade da Mesa da família (lote 5: Conversas, Conversa e Mural), com o CSS e as fontes
// reais, a 1440 e a 390 px. Confere os blocos de cada prancha (os canais com os não lidos, a lista
// com Recentes, Sem resposta e Minhas, "Novo" e "você", "Carregar mais conversas", os combinados
// OFICIAIS e o aceite, a Ajuda; a conversa com a migalha, a faixa dos combinados, as reações
// curadas, Mais antigas | Mais recentes, Responder, apagar a própria resposta e "Sua resposta"; o
// Mural com "De adultos | Da minha família", o filtro por pessoa, "Jogar no Kids", "Fazer a minha
// versão", o pedido esperando e "De adultos da comunidade"), as variações vazia, com falha,
// fechada e de visitante, as três abas e o Ranking, a letra de no mínimo 15 px, os alvos de 44 px e
// a página sem rolagem para o lado. As fotos ficam em `.cache/familia-mesa/comunidade/`, ao lado
// das fotos das pranchas abertas no mesmo navegador.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const COMBINADOS = JSON.parse(
  execFileSync(
    'bun',
    [
      '-e',
      "import { COMMUNITY_AGREEMENT } from '../core/src/community-agreements/index.ts';process.stdout.write(JSON.stringify(COMMUNITY_AGREEMENT))",
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  ),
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
 * de marcar vale pelo rótulo inteiro, que é o alvo.
 */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-btn-quiet, main a.sz-filtro, main a.sz-aba, main nav[aria-label="Canais"] a, main input, main select, main textarea',
      ),
    ]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        const alvo = el.type === 'checkbox' ? (el.closest('label') ?? el) : el
        return alvo.getBoundingClientRect().height < 43.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.ariaLabel || '').trim()}"`)
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px no conteúdo (`main`), fora das peças da moldura que são menores por
 * desenho: `sz-tag`, `sz-kicker` e o título das colunas (escondido do leitor de tela).
 */
async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const fora = (el) => el.closest('.sz-tag, .sz-kicker, .sr-only, [aria-hidden="true"]')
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

const TELAS_DA_PROVA = [
  ['conversas', '/comunidade', 'Comunidade'],
  ['conversas-vazio', '/comunidade?variacao=vazio', 'Comunidade'],
  ['conversas-falha', '/comunidade?variacao=falha', 'Comunidade'],
  ['conversas-falha-lista', '/comunidade?variacao=falha-lista', 'Comunidade'],
  ['conversas-fechado', '/comunidade?variacao=fechado&solo=1&de=vivi', 'Comunidade'],
  ['conversas-vivi', '/comunidade?canal=dia-a-dia-em-casa&de=vivi&solo=1', 'Comunidade'],
  ['conversas-helena', '/comunidade?canal=telas-e-aparelhos&de=helena&solo=1', 'Comunidade'],
  ['conversas-criar', '/comunidade?canal=criando-jogos&de=criar-helena', 'Comunidade'],
  [
    'conversas-sem-canal',
    '/comunidade?canal=criando-jogos&de=criar-projeto&variacao=sem-canal-do-convite',
    'Comunidade',
  ],
  ['conversas-aceite', '/comunidade?canal=dia-a-dia-em-casa&de=vivi&nova=1&solo=1', 'Comunidade'],
  ['conversas-avulso', '/comunidade?variacao=fechado&solo=1', 'Comunidade'],
  ['conversas-visitante', '/comunidade?variacao=visitante', 'Comunidade'],
  ['conversa-nova', '/comunidade?nova=1', 'Comunidade'],
  ['conversa', '/comunidade/conversas/t1', 'Como vocês combinam o fim do tempo de tela sem briga?'],
  [
    'conversa-curso',
    '/comunidade/conversas/t1?filtro=minhas&de=helena',
    'Como vocês combinam o fim do tempo de tela sem briga?',
  ],
  [
    'conversa-falha',
    '/comunidade/conversas/t1?variacao=falha',
    'Como vocês combinam o fim do tempo de tela sem briga?',
  ],
  ['mural-familia', '/comunidade/mural?aba=familia', 'Comunidade'],
  ['mural-familia-falha', '/comunidade/mural?aba=familia&variacao=falha', 'Comunidade'],
  ['mural-adultos', '/comunidade/mural', 'Comunidade'],
  ['mural-adultos-fechado', '/comunidade/mural?variacao=fechado', 'Comunidade'],
]

const escritas = []
let aceito = false
let muralFechado = false
const jogoDoMural = (n, title) => ({
  id: `m${n}`,
  version: 1,
  channelId: 'p1',
  authorId: null,
  title,
  slug: `m${n}`,
  body: '',
  isPinned: false,
  isLocked: false,
  status: 'visible',
  pending: false,
  commentCount: 0,
  isShowcase: true,
  authorDisplayName: 'Céu de Abril',
  coverImageUrl: null,
  playId: `41111111-aaaa-4111-8111-${String(n).padStart(12, '0')}`,
  playsCount: 10 * n,
  reactions: [],
  attachments: [],
  lastActivityAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  editedAt: null,
})

async function corpo(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const texto = Buffer.concat(chunks).toString('utf8')
  return texto ? JSON.parse(texto) : null
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-comunidade-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'comunidade',
    sessionId: MARIANA,
    async api(request, url, send) {
      const caminho = url.pathname
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (caminho.includes('unread')) return send({ count: 1 })
      if (caminho === '/api/hub/my-moderation') return send({ items: [] })
      if (caminho === '/api/hub/community-agreements') {
        if (request.method === 'POST') {
          const command = await corpo(request)
          assert.deepEqual(Object.keys(command).sort(), ['documentHash', 'operationId', 'version'])
          assert.equal(command.documentHash, COMBINADOS.documentHash)
          escritas.push('aceite')
          aceito = true
          return send({
            document: COMBINADOS,
            receipt: { ...command, acceptedAt: new Date().toISOString() },
          })
        }
        return send({
          document: COMBINADOS,
          receipt: aceito
            ? {
                operationId: '99999999-aaaa-4999-8999-999999999999',
                version: COMBINADOS.version,
                documentHash: COMBINADOS.documentHash,
                acceptedAt: new Date().toISOString(),
              }
            : null,
        })
      }
      if (caminho.endsWith('/seen')) return send({ ok: true })
      // Conversas: a página seguinte do canal e a conversa nova.
      if (caminho === '/api/hub/channels/c3/threads') {
        if (request.method === 'POST') {
          const novo = await corpo(request)
          escritas.push(`nova:${novo.title}`)
          assert.deepEqual(novo.attachmentIds, [])
          return send({ id: 't9', pending: false })
        }
        assert.equal(url.searchParams.get('cursor'), 'p2')
        return send({
          items: [
            {
              id: 't6',
              version: 1,
              channelId: 'c3',
              authorId: null,
              title: 'Videogame no quarto ou na sala?',
              slug: 't6',
              body: '',
              isPinned: false,
              isLocked: false,
              status: 'visible',
              pending: false,
              commentCount: 2,
              isShowcase: false,
              authorDisplayName: 'Mar Calmo',
              coverImageUrl: null,
              playId: null,
              reactions: [],
              attachments: [],
              lastActivityAt: new Date(Date.now() - 9 * 86_400_000).toISOString(),
              createdAt: new Date(Date.now() - 9 * 86_400_000).toISOString(),
              editedAt: null,
            },
          ],
          nextCursor: null,
          hasMore: false,
        })
      }
      // A conversa: respostas, reações, responder e apagar.
      if (caminho === '/api/hub/threads/t1/comments') {
        if (request.method === 'POST') {
          const nova = await corpo(request)
          escritas.push(`resposta:${nova.replyToId}`)
          return send({
            id: 'r9',
            version: 1,
            threadId: 't1',
            authorId: MARIANA,
            authorDisplayName: 'Lua Criadora',
            body: nova.body,
            status: 'visible',
            pending: false,
            reactions: [],
            attachments: [],
            replyToId: nova.replyToId,
            createdAt: new Date().toISOString(),
            editedAt: null,
          })
        }
        escritas.push(`respostas:${url.searchParams.toString()}`)
        return send({ items: [], nextCursor: null, hasMore: false })
      }
      if (caminho.startsWith('/api/hub/threads/t1/reactions')) {
        escritas.push(
          `reacao:${request.method}:${request.method === 'POST' ? (await corpo(request)).emoji : caminho.split('/').at(-1)}`,
        )
        return send({ ok: true })
      }
      if (caminho === '/api/hub/comments/r2' && request.method === 'DELETE') {
        escritas.push('apagar:r2')
        return send({ id: 'r2', deleted: true, body: '', status: 'deleted', reactions: [] })
      }
      // O Mural dos adultos (a aba de adultos, lida no navegador pelo `SpaceViewClient`).
      if (caminho === '/api/hub/spaces/mural-dos-criadores-adulto')
        return send({
          id: 's2',
          slug: 'mural-dos-criadores-adulto',
          name: 'Mural dos Criadores',
          description: null,
          iconUrl: null,
          audience: 'adult',
          locked: muralFechado,
          canInteract: !muralFechado,
        })
      if (caminho === '/api/hub/spaces/mural-dos-criadores-adulto/channels')
        return send({
          items: [
            {
              id: 'p1',
              spaceId: 's2',
              slug: 'parede',
              name: 'Parede',
              topic: null,
              postingPolicy: 'members',
              requiresApproval: false,
              hasUnread: false,
            },
          ],
        })
      if (caminho === '/api/hub/channels/p1/threads')
        return send({
          items: [
            jogoDoMural(1, 'Ponte de palavras'),
            { ...jogoDoMural(2, 'Feira das frutas'), isTeamGame: true, gameOnly: true },
          ],
          nextCursor: null,
          hasMore: false,
        })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [nome, caminho, titulo] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390, 320]) {
        aceito = [
          'conversa-nova',
          'conversas-vivi',
          'conversas-helena',
          'conversas-criar',
        ].includes(nome)
        muralFechado = nome === 'mural-adultos-fechado'
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: titulo }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')
        const abas = main.getByRole('navigation', { name: 'Partes da comunidade' })
        if (!nome.startsWith('conversa-') && nome !== 'conversa') {
          // As três abas e o Ranking discreto à direita, com a atual marcada.
          assert.equal(await abas.getByRole('link').count(), 4, `${onde}: as abas e o Ranking`)
          assert.equal(
            await abas
              .getByRole('link', { name: 'Ranking, se quiser participar' })
              .getAttribute('href'),
            '/ranking',
          )
          assert.equal(
            await abas.getByRole('link', { name: 'Tema do mês' }).getAttribute('href'),
            '/comunidade/tema-do-mes',
          )
          assert.equal(
            await abas.locator('[aria-current="page"]').textContent(),
            nome.startsWith('mural') ? 'Mural' : 'Conversas',
            `${onde}: a aba atual`,
          )
        }

        if (nome === 'conversas') {
          const canais = main.getByRole('navigation', { name: 'Canais' })
          assert.equal(await canais.getByRole('link').count(), 4)
          const telas = canais.getByRole('link', { name: /Telas e aparelhos/ })
          assert.equal(await telas.getAttribute('aria-current'), 'page')
          await canais.getByRole('link', { name: /Dia a dia em casa.*6 conversas novas/ }).waitFor()
          assert.equal(
            await canais.getByRole('link', { name: /Criando jogos/ }).textContent(),
            'Criando jogos',
          )
          await main.getByRole('heading', { level: 2, name: 'Telas e aparelhos' }).waitFor()
          const filtros = main.getByRole('navigation', { name: 'Filtrar as conversas' })
          assert.equal(
            await filtros.getByRole('link', { name: 'Recentes' }).getAttribute('aria-current'),
            'page',
          )
          assert.equal(
            await filtros.getByRole('link', { name: /Sem resposta/ }).getAttribute('href'),
            '/comunidade?canal=telas-e-aparelhos&filtro=sem-resposta',
          )
          await filtros.getByRole('link', { name: /^Minhas.*as que eu abri/ }).waitFor()
          const linhas = main.locator('ol > li a[href^="/comunidade/conversas/"]')
          assert.equal(await linhas.count(), 5)
          assert.equal(await linhas.first().getAttribute('href'), '/comunidade/conversas/t1')
          assert.equal(await main.locator('.sz-tag-estrela', { hasText: 'Novo' }).count(), 1)
          await main.getByText('· você').waitFor()
          await main.getByText(COMBINADOS.text.split('\n')[0]).waitFor()
          assert.equal(
            await main
              .getByRole('link', { name: 'Fale com a gente em Ajuda' })
              .getAttribute('href'),
            '/ajuda',
          )
          assert.equal(
            await main.getByRole('link', { name: 'Nova conversa' }).getAttribute('href'),
            '/comunidade?canal=telas-e-aparelhos&nova=1',
          )
          if (largura === 1440) {
            // "Carregar mais conversas" traz a página seguinte, com o mesmo filtro.
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            await main.getByRole('button', { name: 'Carregar mais conversas' }).click()
            await main.getByText('Videogame no quarto ou na sala?').waitFor()
            assert.equal(
              await main.getByRole('button', { name: 'Carregar mais conversas' }).count(),
              0,
            )
            // O aceite dos combinados, como sempre: marcar e confirmar.
            await main
              .getByRole('checkbox', { name: 'Li e concordo com os combinados da Comunidade.' })
              .check()
            await main.getByRole('button', { name: 'Aceitar os combinados' }).click()
            await main
              .getByRole('status')
              .filter({ hasText: 'Você aceitou os combinados atuais.' })
              .waitFor()
            assert.equal(escritas.includes('aceite'), true)
          }
        }
        if (nome === 'conversas-vazio') {
          await main.getByText('Toda conversa deste canal já tem resposta.').waitFor()
          assert.equal(
            await main
              .getByRole('navigation', { name: 'Filtrar as conversas' })
              .locator('[aria-current="page"]')
              .textContent(),
            'Sem resposta',
          )
        }
        if (nome === 'conversas-falha') {
          await main.getByText('Não deu para ler agora').waitFor()
          await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
          assert.equal(await main.getByRole('navigation', { name: 'Canais' }).count(), 0)
          assert.equal(await main.getByRole('link', { name: 'Nova conversa' }).count(), 0)
        }
        if (nome === 'conversas-falha-lista') {
          await main.getByText('Não deu para ler agora').waitFor()
          await main.getByRole('navigation', { name: 'Canais' }).waitFor()
          assert.equal(await main.getByText(/Nenhuma conversa/).count(), 0)
        }
        if (nome === 'conversas-sem-canal') {
          await main.getByText('O canal desse convite não está aberto aqui.').waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Voltar à ideia em Criar' }).getAttribute('href'),
            '/criar?ideia=projeto',
          )
          assert.equal(await main.getByRole('link', { name: 'Escrever sobre isso' }).count(), 0)
          const href = await main.getByRole('link', { name: 'Nova conversa' }).getAttribute('href')
          assert.equal(href, '/comunidade?canal=geral&nova=1')
        }
        if (nome === 'conversas-aceite') {
          await main.getByRole('button', { name: 'Usar como título' }).click()
          assert.match(
            await main.getByRole('textbox', { name: 'Título' }).inputValue(),
            /brincadeira/,
          )
          const publicar = main.getByRole('button', { name: 'Publicar conversa' })
          assert.equal(await publicar.isDisabled(), true)
          await main.getByRole('combobox').selectOption('c4')
          assert.match(
            await main.getByRole('textbox', { name: 'Título' }).inputValue(),
            /brincadeira/,
          )
          await main.getByRole('combobox').selectOption('c2')
          assert.equal(await main.getByRole('button', { name: 'Usar como título' }).count(), 0)
        }
        if (['conversas-vivi', 'conversas-helena', 'conversas-criar'].includes(nome)) {
          const de = new URL(origin + caminho).searchParams.get('de')
          const volta = await main
            .getByRole('link', { name: /Voltar (ao curso|à ideia)/ })
            .getAttribute('href')
          assert.equal(
            volta,
            de === 'vivi'
              ? '/cursos/como-ajudar-seu-filho-autista-nas-frustracoes'
              : de === 'helena'
                ? '/cursos/transformando-o-vilao-em-aliado'
                : '/criar?ideia=helena',
          )
          const link = new URL(
            await main.getByRole('link', { name: 'Escrever sobre isso' }).getAttribute('href'),
            origin,
          )
          assert.equal(link.searchParams.get('de'), de)
          assert.equal(link.searchParams.get('nova'), '1')
        }
        if (nome === 'conversas-fechado' || nome === 'conversas-avulso') {
          await main
            .getByRole('heading', { name: 'E depois da aula, como foi na prática?' })
            .waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Conhecer a assinatura' }).getAttribute('href'),
            '/pacote?de=comunidade',
          )
          assert.equal(await main.getByRole('navigation', { name: 'Canais' }).count(), 0)
        }
        if (nome === 'conversas-visitante') {
          await main.getByRole('note').filter({ hasText: 'Você pode ler as conversas' }).waitFor()
          assert.equal(await main.getByRole('link', { name: 'Nova conversa' }).count(), 0)
          assert.equal(await main.getByRole('checkbox').count(), 0)
        }
        if (nome === 'conversa-nova') {
          await main.getByRole('heading', { level: 2, name: 'Nova conversa' }).waitFor()
          await main
            .getByText(
              'Escreva sem identificar crianças ou terceiros. Fotos e anexos não são aceitos aqui.',
            )
            .waitFor()
          const canal = main.getByRole('combobox', { name: 'Canal' })
          assert.equal(
            await canal.locator('option').count(),
            3,
            'só os canais em que adultos publicam',
          )
          if (largura === 1440) {
            await main.getByRole('textbox', { name: 'Título' }).fill('Primeira vez na Comunidade')
            await main.getByRole('textbox', { name: 'Mensagem' }).fill('Oi, famílias.')
            await main.getByRole('button', { name: 'Publicar conversa' }).click()
            await page.waitForFunction(() => true)
            await page.waitForTimeout(200)
            assert.equal(escritas.includes('nova:Primeira vez na Comunidade'), true)
          }
        }
        if (nome === 'conversa-curso') {
          assert.equal(
            await main
              .getByRole('link', { name: 'Voltar ao curso da Helena' })
              .getAttribute('href'),
            '/cursos/transformando-o-vilao-em-aliado',
          )
          assert.equal(
            await main
              .getByRole('link', { name: 'Telas e aparelhos · Minhas' })
              .getAttribute('href'),
            '/comunidade?canal=telas-e-aparelhos&filtro=minhas&de=helena',
          )
        }
        if (nome === 'conversa') {
          const migalha = main.getByRole('navigation', { name: 'Você está em' })
          assert.equal(
            await migalha.getByRole('link', { name: 'Comunidade' }).getAttribute('href'),
            '/comunidade',
          )
          await migalha.getByRole('link', { name: 'Telas e aparelhos' }).waitFor()
          await main.getByText('Para participar, aceite os combinados.').waitFor()
          const post = main.getByRole('article')
          await post.getByText('Telas e aparelhos ·', { exact: false }).waitFor()
          await post.getByRole('button', { name: 'Mais ações: denunciar' }).waitFor()
          const tambem = post.getByRole('button', { name: 'Também passo por isso · 9' })
          assert.equal(await tambem.getAttribute('aria-pressed'), 'true')
          await main.getByRole('heading', { level: 2, name: '12 respostas' }).waitFor()
          assert.equal(
            await main.getByRole('button', { name: 'Mais antigas' }).getAttribute('aria-pressed'),
            'true',
          )
          await main.getByRole('button', { name: 'Ver mais 9 respostas' }).waitFor()
          await main.getByRole('button', { name: 'Mais ações: editar ou apagar' }).waitFor()
          assert.equal(await main.getByRole('button', { name: /^Ajudou/ }).count(), 4)
          await main.getByRole('heading', { level: 2, name: 'Sua resposta' }).waitFor()
          await main.getByPlaceholder('O que você já tentou? O que aprendeu com isso?').waitFor()
          await main.getByText('Fotos e anexos não são aceitos aqui.', { exact: false }).waitFor()
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            // Aceitar e participar: o aceite de sempre, na própria faixa.
            assert.equal(await post.getByRole('button', { name: 'Ajudou · 4' }).isDisabled(), true)
            await main.getByRole('button', { name: 'Aceitar e participar' }).click()
            await main
              .getByRole('checkbox', { name: 'Li e concordo com os combinados da Comunidade.' })
              .check()
            await main.getByRole('button', { name: 'Aceitar os combinados' }).click()
            await page.waitForFunction(
              () => !document.body.textContent?.includes('Para participar, aceite os combinados.'),
            )
            // Reagir: a contagem sobe na hora e a chave curada vai ao Hub.
            await post.getByRole('button', { name: 'Ajudou · 4' }).click()
            await post.getByRole('button', { name: 'Ajudou · 5' }).waitFor()
            assert.equal(escritas.includes('reacao:POST:ajudou'), true)
            // Apagar a própria resposta, com confirmação.
            await main.getByRole('button', { name: 'Mais ações: editar ou apagar' }).click()
            await main.getByRole('button', { name: 'Apagar', exact: true }).click()
            const dialogo = page.getByRole('dialog', { name: 'Apagar a sua resposta?' })
            await dialogo.waitFor()
            await page.screenshot({ path: join(artifacts, 'conversa-apagar-1440.png') })
            await dialogo.getByRole('button', { name: 'Apagar a resposta' }).click()
            await main.getByRole('heading', { level: 2, name: '11 respostas' }).waitFor()
            assert.equal(
              await main.getByText('Ligar o “avisar 5 minutos antes”', { exact: false }).count(),
              0,
            )
            assert.equal(escritas.includes('apagar:r2'), true)
            // Responder a uma resposta: o `replyToId` vai junto.
            await main.getByRole('button', { name: /^Responder.*Céu de Abril/ }).click()
            await main.getByText('Respondendo a').waitFor()
            await main
              .getByPlaceholder('O que você já tentou? O que aprendeu com isso?')
              .fill('Vou testar aqui em casa.')
            await main.getByRole('button', { name: 'Publicar resposta' }).click()
            await main.getByText('Vou testar aqui em casa.').waitFor()
            await main.getByText('Em resposta a Céu de Abril').waitFor()
            assert.equal(escritas.includes('resposta:r1'), true)
            await main.getByRole('heading', { level: 2, name: '12 respostas' }).waitFor()
            // Mais recentes: a ordem nova do Hub.
            await main.getByRole('button', { name: 'Mais recentes' }).click()
            await page.waitForTimeout(200)
            assert.equal(escritas.includes('respostas:apagadas=1&order=desc'), true)
            await page.screenshot({
              path: join(artifacts, 'conversa-depois-1440.png'),
              fullPage: true,
            })
          }
        }
        if (nome === 'conversa-falha') {
          await main.getByText('Não deu para ler agora').waitFor()
          await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
          assert.equal(await main.getByText(/Ninguém respondeu/).count(), 0)
        }
        if (nome === 'mural-familia') {
          const seletor = main.getByRole('navigation', { name: 'De quem são os jogos' })
          assert.equal(
            await seletor
              .getByRole('link', { name: 'Da minha família' })
              .getAttribute('aria-current'),
            'page',
          )
          await main.getByRole('heading', { level: 2, name: 'Da minha família' }).waitFor()
          const pessoas = main.getByRole('group', { name: 'Mostrar os jogos de' })
          for (const quem of ['Todos', 'Mariana', 'Rafael', 'Theo', 'Sofia'])
            await pessoas.getByRole('button', { name: quem, exact: true }).waitFor()
          await main.getByText('Criança · Sofia').waitFor()
          await main.getByText('Adulto · Rafael').waitFor()
          await main.getByText('Publicado hoje · abre no Kids').waitFor()
          await main.getByText('Publicado hoje · 14 jogadas').waitFor()
          assert.equal(
            await main
              .getByRole('link', { name: /^Jogar no Kids.*Noite no farol/ })
              .getAttribute('href'),
            'https://kids.exemplo.com/jogar/21111111-aaaa-4111-8111-000000000001',
          )
          assert.equal(await main.getByRole('button', { name: 'Fazer a minha versão' }).count(), 1)
          const pedido = main.getByRole('link', { name: '1 pedido esperando você' })
          assert.match(await pedido.getAttribute('href'), new RegExp(`/crianca/${THEO}\\?pedido=`))
          await main
            .getByText('Aqui aparece só o que já foi autorizado.', { exact: false })
            .waitFor()
          await main.getByRole('heading', { level: 2, name: 'De adultos da comunidade' }).waitFor()
          await main.getByText('Céu de Abril · 58 jogadas').waitFor()
          await main.getByText('Rafa Inventa · Tema do mês').waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Ver o Tema do mês' }).getAttribute('href'),
            '/comunidade/tema-do-mes',
          )
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            // O filtro por pessoa, no navegador, guardado em `?pessoa=`.
            await pessoas.getByRole('button', { name: 'Theo', exact: true }).click()
            await main.getByRole('heading', { name: 'A chave colorida' }).waitFor()
            assert.equal(await main.getByRole('heading', { name: 'Noite no farol' }).count(), 0)
            assert.equal(new URL(page.url()).searchParams.get('pessoa'), `child:${THEO}`)
            await page.screenshot({
              path: join(artifacts, 'mural-familia-theo-1440.png'),
              fullPage: true,
            })
            await pessoas.getByRole('button', { name: 'Todos' }).click()
            await main.getByRole('heading', { name: 'Noite no farol' }).waitFor()
          }
        }
        if (nome === 'mural-familia-falha') {
          assert.equal((await main.getByText('Não deu para ler agora').count()) >= 2, true)
          assert.equal(await main.getByText(/pedido esperando/).count(), 0)
          assert.equal(await main.getByText(/Ainda não há jogos/).count(), 0)
        }
        if (nome === 'mural-adultos') {
          const autoria = main.getByRole('navigation', { name: 'Autoria dos jogos' })
          await autoria.getByRole('link', { name: 'Equipe', exact: true }).waitFor()
          const selo = main.getByText('Equipe Sistema Zero', { exact: true })
          await selo.waitFor()
          await page.evaluate(() => document.fonts.ready.then(() => true))
          const jogo = selo.locator('..')
          const [tag, contador] = await Promise.all([
            selo.boundingBox(),
            jogo.getByText('20 jogadas', { exact: true }).boundingBox(),
          ])
          assert.ok(tag && contador)
          const desvio = Math.abs(tag.y + tag.height / 2 - (contador.y + contador.height / 2))
          assert.ok(
            desvio <= 0.5,
            `Mural a ${largura}px, selo e jogadas desalinhados em ${desvio}px`,
          )
          const filtros = main.getByRole('navigation', { name: 'Filtros do Mural' })
          assert.equal(
            await filtros.getByRole('link', { name: 'Novidades' }).getAttribute('aria-current'),
            'page',
          )
          await filtros.getByRole('link', { name: 'Mais jogados' }).waitFor()
          await filtros.getByRole('link', { name: 'Tema: Luz no escuro' }).waitFor()
          await main.getByRole('heading', { name: 'Ponte de palavras' }).waitFor()
          await main.getByRole('link', { name: 'Publicar um jogo meu' }).waitFor()
        }
        if (nome === 'mural-adultos-fechado') {
          await main
            .getByRole('heading', { name: 'O Mural de adultos não está aberto para a sua conta' })
            .waitFor()
          assert.equal(await main.getByRole('link', { name: 'Publicar um jogo meu' }).count(), 0)
        }
        await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        if (largura < 768) {
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
          await page.evaluate(() => window.scrollTo(0, 0))
        }
        const foto = join(artifacts, `${nome}-${largura}.png`)
        if (!(largura === 1440 && ['conversas', 'conversa', 'mural-familia'].includes(nome)))
          await page.screenshot({ path: foto, fullPage: true })
      }
    }

    // As pranchas abertas no mesmo navegador, para olhar lado a lado (numa aba à parte: os scripts
    // do canvas não rodam fora dele e não contam como erro da tela).
    const prancha = await page.context().newPage()
    for (const nome of ['Comunidade', 'Conversa', 'Mural']) {
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-comunidade: ok')
