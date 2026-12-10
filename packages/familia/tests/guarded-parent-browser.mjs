import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Real pages' client components, navigation, fonts and CSS. Controlled transport is NOT Auth/SQL acceptance.
const profileId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const requests = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/guarded-parent-browser.tsx',
    artifacts: 'acompanhamento-parental-por-guarda',
    sessionId,
    async api(request, url, send) {
      requests.push({ path: url.pathname, method: request.method })
      assert.equal(request.headers['x-sz-session'], sessionId, `${request.method} ${url.pathname}`)
      if (url.pathname === '/api/familia/learners')
        return send({
          profiles: [
            {
              kind: 'guarded_profile',
              profile: {
                profileId,
                label: 'Lua',
                avatarUrl: null,
                admission: 'ready',
                custodyKind: 'family_account',
                guardian: {
                  role: 'companion',
                  permissions: ['read_progress'],
                  authorizationVersion: 2,
                },
              },
            },
          ],
          nextCursor: null,
        })
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    async function capture(name) {
      for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 })
        await assertFonts()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        )
        await page.screenshot({
          path: join(artifacts, `${name}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    }
    await page.goto(`${origin}/minha-familia/criancas`)
    await page.getByRole('link', { name: 'Ver a página de Lua', exact: true }).waitFor()
    assert.equal(await page.getByText(/Seu plano tem|Você usa|Nenhum perfil liberado/).count(), 0)
    await capture('familia')
    await page.getByRole('link', { name: 'Ver a página de Lua', exact: true }).click()
    await page.getByRole('heading', { name: 'Lua', level: 1 }).waitFor()
    await page
      .getByText('XP e dias seguidos ainda não têm registro neste perfil.', { exact: true })
      .waitFor()
    assert.equal(await page.getByRole('tab', { name: 'Aparelhos', exact: true }).count(), 0)
    assert.equal(await page.getByRole('tab', { name: 'Limites', exact: true }).count(), 0)
    assert.equal(await page.getByLabel('Nome completo da criança', { exact: true }).count(), 0)
    await capture('progresso')
    const progress = page.getByRole('tab', { name: 'Progresso', exact: true })
    await progress.focus()
    await page.keyboard.press('End')
    await page.getByRole('heading', { name: 'Seu acompanhamento', exact: true }).waitFor()
    assert.equal(
      await page.getByRole('tab', { name: 'Perfil', exact: true }).getAttribute('aria-selected'),
      'true',
    )
    assert.equal(
      await page.getByRole('button', { name: 'Arquivar perfil', exact: true }).count(),
      0,
    )
    await capture('permissoes')
    await page.goto(`${origin}/minha-familia`)
    // Quem acompanha o progresso vê a mesma linha do formato antigo (07/12/2026).
    await page.getByRole('link', { name: /Lua/ }).first().waitFor()
    assert.equal(
      await page.getByText(/Vamos preparar a primeira entrada|Comece criando/).count(),
      0,
    )
    await capture('inicio')
    assert.equal(
      requests.some((request) => /\/cadastro$|\/usage$|\/grants|arquipelago/.test(request.path)),
      false,
    )
    assert.equal(
      requests.some((request) => request.path === '/api/familia/children-stats'),
      true,
    )
    assert.equal(
      requests.some((request) => request.method !== 'GET'),
      false,
    )
  },
)
