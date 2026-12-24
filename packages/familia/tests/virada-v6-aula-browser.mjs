import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  AULA,
  BLOCO_PINTA as BLOCO,
  COURSE_SLUG,
  HOME_LESSON,
  HOME_LESSON_PATH,
} from '../../community-kids/tests/fixtures/school-origin-lesson-data.mjs'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Virada, lote V6: a porta dos clientes na aula do ADULTO no Família, com o player real do Família e
// o bloco do Pinta (a mesma aula da prova do Kids). Três fases, na mesma página (o mesmo aparelho, as mesmas marcas):
// 1. `legacy` (sem o campo na leitura da aula): o rascunho sobe pela nuvem V1 de sempre
//    (`/api/creations/lesson-pinta/...`), nada vai ao canônico, e o envio do desenho vai à entrega de
//    sempre. É o comportamento de hoje.
// 2. A pausa (`migrating`): reabrir não sobe nada (as marcas deste aparelho dizem que o desenho já
//    está na conta); quem põe o desenho na fila é o "Enviar", que guarda na conta o que está na tela
//    antes de enviar. O V1 responde 503 `CREATION_SOURCE_MIGRATING`; a pílula diz, com calma, que o
//    trabalho está guardado neste aparelho; quando a pausa acaba desfeita (o descongelamento), a fila
//    esvazia no V1 sozinha, sai o aviso de migração e o envio segue pela entrega de
//    sempre.
// 3. `canonical_subject` (a virada simulada): o rascunho vai ao transporte de todo sujeito
//    (`/api/criacoes/aulas/...`), com o MESMO bloco e a base que este aparelho já conhecia (as marcas
//    da nuvem V1 valem: a importação mantém a revisão). O envio do desenho segue pela rota de sempre
//    (o Members lê o canônico). Nada vai à nuvem V1.
// A conta e a sessão regular da montagem do adulto (as mesmas da página da prova).
const CONTA = '55555555-ffff-4555-8555-555555555555'
const SESSAO = '66666666-ffff-4666-8666-666666666666'
const V1 = `/api/creations/lesson-pinta/${BLOCO}`
const CANONICO = `/api/criacoes/aulas/${AULA}/rascunhos/lesson-pinta/${BLOCO}`
const ENTREGA = `/api/members/lessons/${AULA}/blocks/${BLOCO}/pinta-document-delivery`
const MIGRANDO = 'Estamos organizando as criações. Está guardado neste aparelho'

async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

/** O estado do "servidor": onde as criações moram e a revisão confirmada do bloco (uma só). */
const state = {
  mode: 'legacy',
  revision: 0,
  fingerprint: null,
  pending: null,
  pauses: 0,
}
const calls = []
const lessonFor = () =>
  state.mode === 'canonical'
    ? { ...withoutSource(), lessonDraftSource: 'canonical_subject' }
    : state.mode === 'frozen'
      ? { ...withoutSource(), lessonDraftSource: 'migrating' }
      : withoutSource()
function withoutSource() {
  const { lessonDraftSource: _school, ...family } = HOME_LESSON
  return family
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/virada-v6-lesson-browser.tsx',
    artifacts: 'virada-v6-aula-familia',
    // O CSS de produção: a lista de aulas aberta à direita reserva o espaço dela (tema da aula).
    css: 'generated',
    api: async (request, url, send) => {
      const body = request.method === 'GET' ? null : await bodyOf(request)
      calls.push({
        method: request.method,
        path: url.pathname,
        body,
        mode: state.mode,
        revision: state.revision,
        session: request.headers['x-sz-session'] ?? null,
        viewer: request.headers['x-sz-viewer'] ?? null,
      })
      if (url.pathname === HOME_LESSON_PATH && request.method === 'GET') return send(lessonFor())
      if (url.pathname.endsWith('/navigation')) return send({ sectionId: null })
      // ── A nuvem V1 de sempre (o rascunho do Pinta completo, formato 8).
      if (url.pathname.startsWith(V1)) {
        // A leitura V1 do rascunho: a revisão confirmada (a entrega confere o desenho selado). Fora
        // de `legacy` ela não acha nada (a reabertura fica com o que está neste aparelho).
        if (url.pathname === `${V1}/download`) {
          if (state.mode !== 'legacy' || state.revision === 0)
            return send({ error: { code: 'CREATION_NOT_FOUND' } }, 404)
          const at = new Date().toISOString()
          return send({
            downloadUrl: `/r2/get/v1/${state.revision}`,
            revision: state.revision,
            bytes: state.pending?.bytes ?? 1,
            parts: [],
            pintaLessonStorage: 'pinta-lesson-sealed-v1',
            serverNow: at,
            item: {
              itemId: BLOCO,
              name: 'Meu farol',
              kind: 'tileset',
              itemUpdatedAt: at,
              revision: state.revision,
              bytes: state.pending?.bytes ?? 1,
              thumb: null,
              syncedAt: at,
              formatVersion: 8,
              contentFingerprint: state.fingerprint,
            },
          })
        }
        if (state.mode === 'frozen') {
          state.pauses += 1
          return send({ error: { code: 'CREATION_SOURCE_MIGRATING' } }, 503, { 'retry-after': '1' })
        }
        if (state.mode === 'canonical')
          return send(
            {
              error: { code: 'CREATION_REOPEN_REQUIRED' },
              details: { creationSource: 'canonical_subject' },
            },
            409,
          )
        if (url.pathname === `${V1}/upload`) {
          state.pending = { bytes: body.bytes, fingerprint: body.fingerprint ?? null }
          return send({
            revision: state.revision + 1,
            formatVersion: 8,
            maxReadFormatVersion: 8,
            pintaLessonStorage: 'pinta-lesson-sealed-v1',
            bytes: body.bytes,
            uploadUrl: `/r2/put/v1/${state.revision + 1}`,
            method: 'PUT',
            headers: { 'content-type': 'application/gzip' },
            parts: [],
          })
        }
        if (url.pathname === `${V1}/commit`) {
          state.revision += 1
          state.fingerprint = state.pending?.fingerprint ?? null
          return send({
            item: {
              tool: 'lesson-pinta',
              itemId: BLOCO,
              revision: state.revision,
              formatVersion: 8,
              contentFingerprint: state.fingerprint,
              bytes: state.pending?.bytes,
            },
          })
        }
      }
      // ── O transporte canônico de todo sujeito (V5).
      if (url.pathname.startsWith(CANONICO)) {
        if (state.mode === 'legacy')
          return send(
            { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource: 'legacy' } },
            409,
          )
        if (state.mode === 'frozen')
          return send({ error: { code: 'CREATION_SOURCE_MIGRATING' } }, 503, { 'retry-after': '1' })
        if (url.pathname === CANONICO && request.method === 'GET')
          return send(
            state.revision
              ? {
                  item: {
                    revision: state.revision,
                    name: 'Meu farol',
                    formatVersion: 8,
                    syncedAt: new Date().toISOString(),
                    contentFingerprint: state.fingerprint,
                  },
                  pintaLessonStorage: 'pinta-lesson-sealed-v1',
                }
              : { item: null },
          )
        if (url.pathname === `${CANONICO}/reservar`) {
          state.pending = { fingerprint: body.contentFingerprint }
          return send({
            operationId: body.operationId,
            revision: state.revision + 1,
            expiresAt: new Date(Date.now() + 600_000).toISOString(),
            method: 'PUT',
            uploadUrl: `/r2/put/canonico/${state.revision + 1}`,
            headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
            parts: [],
          })
        }
        if (url.pathname === `${CANONICO}/confirmar`) {
          state.revision += 1
          state.fingerprint = state.pending?.fingerprint ?? null
          return send({ item: { revision: state.revision } })
        }
      }
      // A entrega de sempre só é simulada em `legacy` (o BFF de hoje); com a fonte canônica ela
      // não responde sucesso aqui (a rota de verdade é provada no member-shell).
      if (url.pathname === ENTREGA)
        return state.mode === 'legacy'
          ? send({ submittedAt: '2026-12-07T13:00:00.000Z' })
          : send({ error: { code: 'NOT_EXERCISED_HERE' } }, 503)
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts }) => {
    const waitForCall = async (what, found, timeout = 45_000) => {
      const deadline = Date.now() + timeout
      while (!found() && Date.now() < deadline) await page.waitForTimeout(250)
      assert.ok(found(), what)
    }
    const open = async (fonte) => {
      await page.goto(
        `${origin}/cursos/${COURSE_SLUG}/aulas/${AULA}${fonte ? `?fonte=${fonte}` : ''}`,
      )
      await page.getByText('Desenhe a luz do farol do seu jeito.').waitFor()
      await page.getByRole('button', { name: 'Enviar meu desenho' }).waitFor({ timeout: 60_000 })
    }

    // ── 1. legacy: a nuvem V1 de sempre.
    await open(null)
    await waitForCall('o desenho subiu pela nuvem V1', () =>
      calls.some((c) => c.path === `${V1}/commit` && c.mode === 'legacy'),
    )
    const upload = calls.find((c) => c.path === `${V1}/upload`)
    assert.ok(upload, 'a reserva foi para a nuvem V1')
    assert.equal(upload.viewer, CONTA)
    assert.equal(upload.session, SESSAO)
    assert.equal(upload.body.formatVersion, 8)
    assert.equal(upload.body.baseRevision, 0)
    assert.equal(
      calls.some((c) => c.path.startsWith('/api/criacoes/')),
      false,
      'em legacy nada vai ao transporte canônico',
    )
    await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText(/^Desenho enviado!/).waitFor({ timeout: 60_000 })
    assert.ok(
      calls.some((c) => c.path === ENTREGA && c.method === 'POST'),
      'o envio do desenho foi à entrega de sempre',
    )
    const legacyRevision = state.revision
    assert.ok(legacyRevision >= 1, 'a revisão confirmada no V1')
    await page.screenshot({ path: join(artifacts, 'legacy.png'), fullPage: true })

    // ── 2. A pausa: o "migrando" e a fila que esvazia depois do descongelamento.
    state.mode = 'frozen'
    const before = calls.length
    await open('migrating')
    // Reabrir não sobe nada (o desenho deste aparelho já está na conta): sem trabalho na fila, a
    // pílula não diz nada. A criança aperta Enviar na pausa: o desenho entra na fila e espera.
    assert.equal(
      calls.slice(before).some((c) => c.path === `${V1}/upload`),
      false,
      'reabrir na pausa não sobe o desenho que já está na conta',
    )
    await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText(MIGRANDO).first().waitFor({ timeout: 45_000 })
    assert.equal(await page.getByText(/Não consegui guardar|Não deu para guardar/).count(), 0)
    await waitForCall('a fila tentou de novo na pausa', () => state.pauses >= 2)
    await page.screenshot({ path: join(artifacts, 'migrando.png'), fullPage: true })
    // O descongelamento: a virada volta atrás; a fila esvazia no V1 sozinha.
    state.mode = 'legacy'
    await waitForCall(
      'depois da pausa a fila esvaziou no V1',
      () => calls.slice(before).some((c) => c.path === `${V1}/commit` && c.mode === 'legacy'),
      60_000,
    )
    // No Pinta da aula só avisos da nuvem ficam na barra. O "Salvo" local não
    // prova sincronização. Confira a retirada do aviso e a revisão gravada na conta.
    await page.getByText(MIGRANDO).first().waitFor({ state: 'hidden', timeout: 60_000 })
    assert.ok(state.revision > legacyRevision, 'a conta confirmou a revisão depois da pausa')
    // O envio apertado na pausa termina sozinho, pela entrega de sempre.
    await page.getByText(/^Desenho enviado!/).waitFor({ timeout: 60_000 })
    assert.ok(
      calls.slice(before).some((c) => c.path === ENTREGA && c.method === 'POST'),
      'depois da pausa o envio foi à entrega de sempre',
    )
    assert.equal(
      calls.slice(before).some((c) => c.path.startsWith('/api/criacoes/')),
      false,
      'na pausa nada vai ao transporte canônico',
    )
    const thawedRevision = state.revision

    // ── 3. canonical_subject: o transporte de todo sujeito, a mesma base.
    state.mode = 'canonical'
    const after = calls.length
    await open('canonical_subject')
    await waitForCall('o bloco leu o rascunho no transporte de todo sujeito', () =>
      calls.slice(after).some((c) => c.path === CANONICO && c.method === 'GET'),
    )
    const read = calls.slice(after).find((c) => c.path === CANONICO && c.method === 'GET')
    assert.equal(read.session, SESSAO)
    assert.equal(read.viewer, CONTA)
    // Enviar sobe o que está na tela antes (a fila do bloco): a subida vai ao transporte de todo
    // sujeito com a base que este aparelho conhecia do V1 (as marcas valem dos dois lados).
    await page.getByRole('button', { name: 'Enviar meu desenho' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click()
    await waitForCall('a subida foi ao transporte de todo sujeito', () =>
      calls.slice(after).some((c) => c.path === `${CANONICO}/confirmar`),
    )
    const reserves = calls.slice(after).filter((c) => c.path === `${CANONICO}/reservar`)
    assert.ok(reserves.length >= 1, 'houve ao menos uma reserva no transporte de todo sujeito')
    for (const reserve of reserves) {
      assert.equal(reserve.body.blockId, BLOCO)
      assert.equal(reserve.body.tool, 'lesson-pinta')
      assert.equal(reserve.session, SESSAO)
    }
    assert.equal(
      reserves[0].body.baseRevision,
      thawedRevision,
      'a base é a revisão das marcas do V1',
    )
    // A entrega com a fonte canônica NÃO é simulada aqui: a rota de verdade confere o endereço
    // canônico do desenho (`member-shell/tests/pinta-lesson-delivery.test.ts`, a régua do core).
    await page.screenshot({ path: join(artifacts, 'canonico.png'), fullPage: true })
    console.log(
      'OK: virada, lote V6, a aula do adulto no Família: legacy como hoje, a pausa com o texto calmo e a fila no V1, e o canônico com a mesma base.',
    )
  },
)
