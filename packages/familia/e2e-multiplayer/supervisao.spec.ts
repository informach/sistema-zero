import { expect, type Page, test } from '@playwright/test'

/**
 * MP-47 e MP-48 no navegador, com o serviço de salas, a borda e os BFFs de verdade
 * (`multiplayer/tests/e2e/supervision-stack.ts`): o responsável encerra a sala de Ana e tira Leo da
 * sala de Tigre Azul 12; a equipe acha a sala pela busca no servidor, decide a denúncia de Leo com
 * motivo e encerra a sala que sobrou. O banco confirma cada passo (`/ensaio/estado`).
 */

interface Estado {
  ids: { ana: string; leo: string; anaRoom: string; tigreRoom: string; caioRoom: string }
  rooms: { id: string; title: string | null; status: string; reason: string | null }[]
  seats: { room: string; profile: string; status: string }[]
  reports: { id: string; status: string }[]
  /** MP-47/48 (28/12): o direito como o Members de mentira resolve e o Hub de mentira da fila. */
  rights: Record<
    string,
    | { state: 'covered'; accessEnd: string | null; sources: string[] }
    | { state: 'ended'; endedAt: string; saveUntil: string; openUntil: string; sources: string[] }
  >
  hub: {
    posts: Record<string, { playId: string; status: string }>
    decisions: { action: string; threadId: string; reason: string | null }[]
  }
}

/** A data como a tela escreve (fuso de São Paulo): "31/03/2027" ou "10/01". */
function data(iso: string, ano: boolean): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    ...(ano ? { year: 'numeric' as const } : {}),
  })
    .format(new Date(iso))
    .replace(/\s/g, '')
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
      // MP-47 (28/12): o prazo e a origem, com a data que o Members decidiu.
      const antes = await estado(page)
      const direito = antes.rights[antes.ids.ana]
      if (direito?.state !== 'covered' || !direito.accessEnd) throw new Error('direito de Ana')
      await expect(
        page.getByText(
          `Pode abrir salas até ${data(direito.accessEnd, true)}, pelo plano da família.`,
          { exact: true },
        ),
      ).toBeVisible()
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
      // MP-47 (28/12): o direito de Leo acabou; as carências de salvar e abrir os jogos.
      const antes = await estado(page)
      const direito = antes.rights[antes.ids.leo]
      if (direito?.state !== 'ended') throw new Error('direito de Leo')
      await expect(
        page.getByText(
          `Salas encerradas em ${data(direito.endedAt, false)}. Os jogos ficam guardados até ${data(direito.openUntil, false)}.`,
          { exact: true },
        ),
      ).toBeVisible()
      await expect(
        page.getByText(
          `Até ${data(direito.saveUntil, false)}, Leo ainda pode salvar mudanças nos jogos.`,
          { exact: true },
        ),
      ).toBeVisible()
      await expect(page.getByText('O direito vinha pela escola.', { exact: true })).toBeVisible()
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

    test('a equipe vê a sala encerrada com a causa gravada e o direito de quem abriu', async ({
      page,
    }) => {
      await page.goto('/admin/encerradas')
      const linha = page.getByRole('row').filter({ hasText: 'Coleta na floresta' })
      await expect(linha.getByText('O responsável encerrou pelo Família')).toBeVisible()
      await linha.getByRole('button', { name: /^Ver o direito de quem abriu a sala / }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('heading', { name: 'O que a sala gravou' })).toBeVisible()
      // O que o Members resolve agora para Ana (o Members de mentira do ensaio).
      await expect(dialog.getByText('Plano da família')).toBeVisible()
      await expect(dialog.getByText('Versão 1 da regra')).toBeVisible()
    })

    test('a equipe retira do Mural a publicação de Caio pela fila; a sala dela fecha', async ({
      page,
    }) => {
      await page.goto('/admin/publicacoes')
      const linha = page.getByRole('row').filter({ hasText: 'Pulo do sapo' })
      await expect(linha.getByText('No Mural (aprovada)')).toBeVisible()
      await linha.getByRole('button', { name: /^Retirar do Mural o jogo da sala / }).click()
      const dialog = page.getByRole('dialog')
      await dialog
        .getByLabel('Motivo (vai para a Auditoria)')
        .fill('Jogo retirado no ensaio da equipe.')
      await dialog.getByRole('button', { name: 'Retirar do Mural' }).click()
      // O aviso do Admin sai pelo `Toaster` do layout, que o ensaio não monta: a janela fecha
      // quando o Hub responde, e o Hub de mentira grava a decisão.
      await expect(dialog).toBeHidden()
      await expect.poll(async () => (await estado(page)).hub.decisions.length).toBe(1)
      const depois = await estado(page)
      expect(depois.hub.decisions).toEqual([
        {
          action: 'hide',
          threadId: expect.any(String),
          reason: 'Jogo retirado no ensaio da equipe.',
        },
      ])
      // O aviso de retirada (MP-25) faz a sala reconferir e fechar pelo motivo próprio.
      await expect
        .poll(async () => {
          const agora = await estado(page)
          return agora.rooms.find((room) => room.id === agora.ids.caioRoom)
        })
        .toMatchObject({ status: 'closed', reason: 'publication-withdrawn' })
      await page.goto('/admin/encerradas')
      await expect(
        page
          .getByRole('row')
          .filter({ hasText: 'Pulo do sapo' })
          .getByText('A publicação saiu do Mural'),
      ).toBeVisible()
      // Na fila, entre as encerradas: a causa e o post retirado no Mural.
      await page.goto('/admin/publicacoes')
      await page.getByLabel('Salas', { exact: true }).selectOption('closed')
      const encerrada = page.getByRole('row').filter({ hasText: 'Pulo do sapo' })
      await expect(encerrada.getByText('Retirada do Mural')).toBeVisible()
      await expect(encerrada.getByText('Encerrada: A publicação saiu do Mural')).toBeVisible()
    })
  })
