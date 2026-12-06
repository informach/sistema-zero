import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola. O player real
// do Kids recebe da leitura da aula `lessonDraftSource: 'canonical'` e o bloco do Pinta guarda o
// rascunho pelo BFF do escritor canônico (`/api/aulas/:aula/rascunhos/lesson-pinta/:bloco`), o
// mesmo do tablet, com a prova da sessão do perfil e o perfil da fila. Nada vai para a nuvem de
// sempre (`/api/creations/*`) nem para o BFF do tablet. O envio do desenho, que ainda lê a nuvem
// de sempre, mostra o texto no lugar do botão; o recado antigo "ainda não fica guardado na conta"
// não aparece mais na aula.
const AULA = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
const BLOCO = 'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'
const PERFIL = '22222222-cccc-4222-8222-222222222222'
const SESSAO = '44444444-cccc-4444-8444-444444444444'
const RASCUNHO = `/api/aulas/${AULA}/rascunhos/lesson-pinta/${BLOCO}`
const ENVIO =
  'Com o perfil que veio da escola, o envio deste desenho ainda não abre em casa. O desenho continua guardado nesta aula.'

async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

const posts = []
let revision = 0
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/school-origin-lesson-browser.tsx',
    artifacts: 'escola-c3b-casa',
    sessionId: SESSAO,
    api: async (request, url, send) => {
      const body = request.method === 'GET' ? null : await bodyOf(request)
      posts.push({
        method: request.method,
        path: url.pathname,
        body,
        session: request.headers['x-sz-session'] ?? null,
        viewer: request.headers['x-sz-viewer'] ?? null,
      })
      if (url.pathname === RASCUNHO && request.method === 'GET') return send({ item: null })
      if (url.pathname === `${RASCUNHO}/reservar`) {
        revision += 1
        return send({
          operationId: body.operationId,
          revision,
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
          method: 'PUT',
          // Mesma origem: o servidor da prova responde 200 a qualquer PUT fora de `/api/`.
          uploadUrl: `/r2/put/lesson-pinta/${revision}`,
          headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
          parts: [],
        })
      }
      if (url.pathname === `${RASCUNHO}/confirmar`) return send({ item: { revision } })
      if (url.pathname.endsWith('/navigation')) return send({ sectionId: null })
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/cursos/ensaio/aulas/${AULA}`)
    await page.getByText('Desenhe a luz do farol do seu jeito.').waitFor()
    await page.getByText(ENVIO).waitFor()
    // O desenho novo sobe pelo escritor canônico: reservar, PUT e confirmar.
    const deadline = Date.now() + 45_000
    while (!posts.some((p) => p.path === `${RASCUNHO}/confirmar`) && Date.now() < deadline)
      await page.waitForTimeout(250)
    const leitura = posts.find((p) => p.path === RASCUNHO && p.method === 'GET')
    assert.ok(leitura, 'o bloco leu o rascunho no BFF do escritor canônico')
    assert.equal(leitura.session, SESSAO)
    assert.equal(leitura.viewer, PERFIL)
    const reserva = posts.find((p) => p.path === `${RASCUNHO}/reservar`)
    assert.ok(reserva, 'o desenho foi reservado no BFF do escritor canônico')
    assert.equal(reserva.session, SESSAO)
    assert.equal(reserva.viewer, PERFIL)
    assert.equal(reserva.body.tool, 'lesson-pinta')
    assert.equal(reserva.body.blockId, BLOCO)
    assert.equal(reserva.body.baseRevision, 0)
    assert.equal(reserva.body.formatVersion, 8)
    const confirmacao = posts.find((p) => p.path === `${RASCUNHO}/confirmar`)
    assert.ok(confirmacao, 'a subida foi confirmada no BFF do escritor canônico')
    assert.deepEqual(confirmacao.body, { request: reserva.body })
    assert.equal(
      posts.some((p) => p.path.startsWith('/api/creations/') || p.path.startsWith('/api/escola/')),
      false,
      'nada vai para a nuvem de sempre nem para o BFF do tablet',
    )
    assert.equal(await page.getByText(/ainda não fica guardado na conta/).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Enviar meu desenho' }).count(), 0)
    // O editor do Pinta é do computador e do tablet (a largura do celular fica fora da prova).
    for (const width of [1440, 1024, 768]) {
      await page.setViewportSize({ width, height: 1000 })
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `rolagem lateral na aula de casa com ${width}px`,
      )
      await page.screenshot({
        path: join(artifacts, `aula-casa-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    console.log(
      'OK: C3b aula de casa do perfil da escola pelo escritor canônico; envio com o texto.',
    )
  },
)
