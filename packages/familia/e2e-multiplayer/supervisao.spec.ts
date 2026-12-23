import { expect, type Page, test } from '@playwright/test'

/**
 * MP-47 e MP-48 no navegador, com o serviço de salas, a borda e os BFFs de verdade
 * (`multiplayer/tests/e2e/supervision-stack.ts`): o responsável encerra a sala de Ana e tira Leo da
 * sala de Tigre Azul 12; a equipe acha a sala pela busca no servidor, decide a denúncia de Leo com
 * motivo e encerra a sala que sobrou. O banco confirma cada passo (`/ensaio/estado`).
 */

interface Estado {
  ids: { ana: string; leo: string; anaRoom: string; tigreRoom: string }
  rooms: { id: string; title: string | null; status: string; reason: string | null }[]
  seats: { room: string; profile: string; status: string }[]
  reports: { id: string; status: string }[]
}

async function estado(page: Page): Promise<Estado> {
  const response = await page.request.get('/ensaio/estado')
  return (await response.json()) as Estado
}

test.describe
  .serial('supervisão das salas de jogo', () => {
    test('o responsável encerra a sala que Ana abriu', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(String(error)))
      await page.goto('/familia/ana')
      await expect(page.getByRole('heading', { name: 'Salas de jogo de Ana' })).toBeVisible()
      await expect(page.getByText('Abertas por Ana (1 de 3)')).toBeVisible()
      // O nome do jogo vem da sala (guardado na criação).
      await expect(page.getByText('Coleta na floresta', { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Encerrar a sala "Coleta na floresta"' }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByText('Encerrar a sala "Coleta na floresta"?')).toBeVisible()
      await dialog.getByRole('button', { name: 'Encerrar a sala' }).click()
      await expect(
        page.getByText('Pronto: a sala "Coleta na floresta" foi encerrada.'),
      ).toBeVisible()
      const agora = await estado(page)
      expect(agora.rooms.find((room) => room.id === agora.ids.anaRoom)).toMatchObject({
        status: 'closed',
        reason: 'guardian-closed',
      })
      expect(errors).toEqual([])
    })

    test('o responsável tira Leo da sala de Tigre Azul 12; a sala continua', async ({ page }) => {
      await page.goto('/familia/leo')
      await expect(page.getByText('Na sala de Tigre Azul 12')).toBeVisible()
      await page.getByRole('button', { name: 'Tirar Leo da sala de Tigre Azul 12' }).click()
      const dialog = page.getByRole('dialog')
      await expect(
        dialog.getByText('Leo sai da partida agora. Os outros continuam jogando.'),
      ).toBeVisible()
      await dialog.getByRole('button', { name: 'Tirar Leo da sala' }).click()
      await expect(page.getByText('Pronto: Leo saiu da sala de Tigre Azul 12.')).toBeVisible()
      const agora = await estado(page)
      expect(
        agora.seats.find(
          (seat) => seat.room === agora.ids.tigreRoom && seat.profile === agora.ids.leo,
        )?.status,
      ).toBe('left')
      expect(agora.rooms.find((room) => room.id === agora.ids.tigreRoom)?.status).not.toBe('closed')
    })

    test('a equipe decide a denúncia de Leo com motivo', async ({ page }) => {
      await page.goto('/admin/denuncias')
      await expect(page.getByRole('link', { name: 'Denúncias (1)' })).toBeVisible()
      await expect(
        page.getByRole('heading', { name: 'Tem alguém aqui que eu não conheço' }),
      ).toBeVisible()
      await expect(page.getByText('Leo · Família Souza', { exact: false }).first()).toBeVisible()
      await page
        .getByLabel('Motivo (vai para a Auditoria)')
        .fill('Conversei com a família; tudo certo.')
      await page.getByRole('button', { name: 'Resolver sem encerrar' }).click()
      await expect(page.getByText('Nenhuma denúncia esperando a equipe.')).toBeVisible()
      const agora = await estado(page)
      expect(agora.reports.map((report) => report.status)).toEqual(['closed'])
    })

    test('a equipe acha a sala pela busca no servidor e encerra com motivo', async ({ page }) => {
      await page.goto('/admin/salas')
      await expect(page.getByText('Corrida no espaço')).toBeVisible()
      // A busca pelo nome de quem abriu vai ao servidor (Auth de mentira → ids → serviço de salas).
      await page.getByLabel('Buscar por sala, jogo ou família').fill('Família Prado')
      await expect(page.getByText('Nenhuma sala com essa busca.')).toBeVisible()
      await page.getByLabel('Buscar por sala, jogo ou família').fill('Prado')
      await expect(page.getByText('1 sala aberta com essa busca.', { exact: false })).toBeVisible()
      await page.getByRole('button', { name: /^Encerrar a sala / }).click()
      const dialog = page.getByRole('dialog')
      await dialog
        .getByLabel('Motivo (vai para a Auditoria)')
        .fill('Encerrada no ensaio da equipe.')
      await dialog.getByRole('button', { name: 'Encerrar a sala' }).click()
      await expect(page.getByText('Nenhuma sala com essa busca.')).toBeVisible()
      const agora = await estado(page)
      expect(agora.rooms.find((room) => room.id === agora.ids.tigreRoom)).toMatchObject({
        status: 'closed',
        reason: 'admin-closed',
      })
    })
  })
