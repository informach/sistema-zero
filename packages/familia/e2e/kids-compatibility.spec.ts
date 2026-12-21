import { randomBytes } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'

/** A conta adulta entra pelo próprio Família (o login de responsável do Kids saiu com o #32). */
async function loginParent(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Com senha', exact: true }).click()
  await page.getByLabel('E-mail', { exact: true }).fill('qa-adult@example.invalid')
  await page.getByLabel('Senha', { exact: true }).fill('Local-QA-adult-2026!')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test('the old Kids responsible login now leads to the Família login', async ({ page }) => {
  await page.goto('http://127.0.0.1:43108/login/responsavel')
  await expect(page).toHaveURL(/127\.0\.0\.1:43107\/login/)
})

test('a real child profile token cannot inherit the adult course purchased by its account', async ({
  page,
  context,
}) => {
  await loginParent(page)
  const parentToken = (await context.cookies()).find((cookie) =>
    cookie.name.endsWith('sz_member_access'),
  )?.value
  expect(parentToken).toBeTruthy()
  const listed = await page.request.get('http://127.0.0.1:43100/auth/profiles', {
    headers: { authorization: `Bearer ${parentToken}` },
  })
  expect(listed.status()).toBe(200)
  const { profiles } = (await listed.json()) as {
    profiles: { id: string; admissionState: string }[]
  }
  expect(profiles).toHaveLength(1)
  const profile = profiles[0]
  if (profile?.admissionState !== 'ready') throw new Error('Perfil QA não admitido')
  const profileId = profile.id
  const deviceToken = randomBytes(32).toString('base64url')
  const authorized = await page.request.post('http://127.0.0.1:43100/auth/kids/grants', {
    headers: { authorization: `Bearer ${parentToken}` },
    data: {
      profileId,
      deviceToken,
      label: 'Isolated QA browser',
      durationDays: 0,
      mode: 'current',
    },
  })
  expect(authorized.status()).toBe(200)
  const entered = await page.request.post('http://127.0.0.1:43100/auth/kids/enter', {
    data: { profileId, deviceToken },
  })
  expect(entered.status()).toBe(200)
  const body = (await entered.json()) as { tokens: { accessToken: string } }
  expect(body.tokens.accessToken).toBeTruthy()
  for (const route of ['gamification/me', 'avatar', 'room', 'house', 'certificates']) {
    const own = await page.request.get(`http://127.0.0.1:43100/members/${route}`, {
      headers: { authorization: `Bearer ${body.tokens.accessToken}` },
    })
    expect(own.status(), route).toBe(200)
  }
  const course = await page.request.get('http://127.0.0.1:43100/members/courses/qa-jogos', {
    headers: { authorization: `Bearer ${body.tokens.accessToken}` },
  })
  expect(course.status()).toBe(403)
})

test('uma sessão anônima não pode gerenciar os perfis da família', async ({ page }) => {
  await page.goto('/login')
  const statuses = await page.evaluate(async () => {
    const send = async (path: string, method: string) =>
      (await fetch(path, { method, body: method === 'DELETE' ? undefined : '{}' })).status
    return Promise.all([
      send('/api/profiles', 'POST'),
      send('/api/profiles/id-invalido', 'PATCH'),
      send('/api/profiles/id-invalido', 'DELETE'),
    ])
  })
  expect(statuses).toEqual([401, 401, 401])
})
