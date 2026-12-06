import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import {
  AULA,
  BLOCO_PINTA as BLOCO,
  BLOCO_GALERIA,
  COURSE_SLUG,
  HOME_LESSON,
  HOME_LESSON_PATH,
  PERFIL,
} from './fixtures/school-origin-lesson-data.mjs'

// C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola. O player real
// do Kids recebe da leitura da aula `lessonDraftSource: 'canonical'` e o bloco do Pinta guarda o
// rascunho pelo BFF do escritor canônico (`/api/aulas/:aula/rascunhos/lesson-pinta/:bloco`), o
// mesmo do tablet, com a prova da sessão do perfil e o perfil da fila. Nada vai para a nuvem de
// sempre (`/api/creations/*`) nem para o BFF do tablet. O recado antigo "ainda não fica guardado na
// conta" não aparece mais na aula. Revisão do C3b: o envio do desenho abriu em casa, do objeto
// canônico, pelo BFF de casa (`/api/aulas/:aula/entregas/pinta/:bloco`), nunca pela entrega de
// sempre (`/api/members/lessons/.../pinta-document-delivery`).
// D3: a galeria da aula escolhe entre os trabalhos DESTA aula (o desenho guardado no bloco do Pinta)
// e entrega pelo BFF de casa (`/api/aulas/:aula/entregas/galeria/:bloco`), nunca pela galeria de
// sempre (as criações livres, `/api/members/lessons/.../gallery-delivery`).
const SESSAO = '44444444-cccc-4444-8444-444444444444'
const RASCUNHO = `/api/aulas/${AULA}/rascunhos/lesson-pinta/${BLOCO}`
const ENTREGA = `/api/aulas/${AULA}/entregas/pinta/${BLOCO}`
const GALERIA = `/api/aulas/${AULA}/entregas/galeria/${BLOCO_GALERIA}`
const ENVIADO_EM = '2026-12-05T13:00:00.000Z'

async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

const posts = []
let revision = 0
/** A impressão do último desenho reservado: a leitura do rascunho confirma a mesma. */
let fingerprint = null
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
        // A última revisão confirmada quando o pedido chegou.
        revision,
      })
      // O player relê a aula ao montar para recuperar o progresso: a mesma leitura da página
      // (`fixtures/school-origin-lesson-data.mjs`), com `lessonDraftSource: 'canonical'`.
      if (url.pathname === HOME_LESSON_PATH && request.method === 'GET') return send(HOME_LESSON)
      if (url.pathname === RASCUNHO && request.method === 'GET')
        return send(
          revision
            ? {
                item: {
                  revision,
                  name: 'Meu farol',
                  formatVersion: 8,
                  syncedAt: new Date().toISOString(),
                  contentFingerprint: fingerprint,
                },
                pintaLessonStorage: 'pinta-lesson-sealed-v1',
              }
            : { item: null },
        )
      if (url.pathname === `${RASCUNHO}/reservar`) {
        revision += 1
        fingerprint = body.contentFingerprint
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
      if (url.pathname === ENTREGA) return send({ submittedAt: ENVIADO_EM })
      if (url.pathname === GALERIA) return send({ submittedAt: ENVIADO_EM })
      if (url.pathname.endsWith('/navigation')) return send({ sectionId: null })
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/cursos/${COURSE_SLUG}/aulas/${AULA}`)
    await page.getByText('Desenhe a luz do farol do seu jeito.').waitFor()
    /** Espera o sinal de verdade (um pedido gravado pelo BFF falso), com folga para o CI lento. */
    const waitForCall = async (what, found, timeout = 90_000) => {
      const deadline = Date.now() + timeout
      while (!found() && Date.now() < deadline) await page.waitForTimeout(250)
      assert.ok(found(), what)
    }
    // O bloco do Pinta monta (o desenho inicial está numa forma publicável) e lê o rascunho.
    await page.getByRole('button', { name: 'Enviar meu desenho' }).waitFor({ timeout: 60_000 })
    await waitForCall('o bloco leu o rascunho no BFF do escritor canônico', () =>
      posts.some((p) => p.path === RASCUNHO && p.method === 'GET'),
    )
    // O desenho novo sobe pelo escritor canônico: reservar, PUT e confirmar.
    await waitForCall('a subida foi confirmada no BFF do escritor canônico', () =>
      posts.some((p) => p.path === `${RASCUNHO}/confirmar`),
    )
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
    assert.equal(await page.getByText(/o envio deste desenho ainda não abre em casa/).count(), 0)
    // Revisão do C3b: o envio do desenho vai ao BFF de casa, do objeto canônico confirmado.
    await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText(/^Desenho enviado!/).waitFor({ timeout: 60_000 })
    const entrega = posts.find((p) => p.path === ENTREGA)
    assert.ok(entrega, 'o desenho foi enviado pelo BFF de casa do perfil da escola')
    assert.equal(entrega.method, 'POST')
    assert.equal(entrega.session, SESSAO)
    assert.equal(entrega.viewer, PERFIL)
    assert.equal(entrega.body.revision, 'p'.repeat(32))
    assert.equal(entrega.body.sourceRevision, entrega.revision)
    assert.equal(typeof entrega.body.requestId, 'string')
    assert.equal(
      posts.some((p) => p.path.endsWith('/pinta-document-delivery')),
      false,
      'nada vai para a entrega de sempre',
    )
    // D3: a galeria da aula lista o desenho guardado no bloco do Pinta desta aula e entrega pelo
    // BFF de casa, só com o bloco e a revisão confirmada.
    await page.getByRole('button', { name: 'Escolher nesta aula' }).click()
    const janela = page.getByRole('dialog').filter({ hasText: 'Meus trabalhos desta aula' })
    await janela.getByText('Meu farol').waitFor({ timeout: 60_000 })
    await janela.getByRole('radio').first().check()
    await janela.getByRole('button', { name: 'Enviar (1)' }).click()
    await page.getByText('Recebido!').waitFor({ timeout: 60_000 })
    const galeria = posts.find((p) => p.path === GALERIA)
    assert.ok(galeria, 'a galeria foi entregue pelo BFF de casa do perfil da escola')
    assert.equal(galeria.method, 'POST')
    assert.equal(galeria.session, SESSAO)
    assert.equal(galeria.viewer, PERFIL)
    assert.equal(galeria.body.revision, 'g'.repeat(32))
    assert.deepEqual(galeria.body.items, [{ itemId: BLOCO, revision: galeria.revision }])
    assert.equal(typeof galeria.body.requestId, 'string')
    assert.equal(
      posts.some(
        (p) => p.path.endsWith('/gallery-delivery') || p.path.startsWith('/api/creations'),
      ),
      false,
      'nada vai para a galeria de sempre',
    )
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
      'OK: C3b aula de casa do perfil da escola pelo escritor canônico; envio do desenho e galeria da aula pelo objeto canônico.',
    )
  },
)
