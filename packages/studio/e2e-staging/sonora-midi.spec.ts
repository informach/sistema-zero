import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import {
  borda,
  codigoDeAcesso,
  entrarNaBorda,
  lerContas,
  mascarar,
  novaPessoa,
  RAIZ,
  registrar,
} from './staging'

const site = 'https://community-staging-66f2.up.railway.app'
for (const audience of ['Kids', 'Família'])
  test(`Sonora MIDI ${audience}`, async ({ browser }) => {
    const contas = lerContas()
    if (
      !contas.admin.email.endsWith('@teste.invalid') ||
      contas.kids !== 'https://community-kids-staging.up.railway.app' ||
      contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
    )
      throw Error('Ambiente inesperado')
    const pessoa = await novaPessoa(browser, audience)
    const p = pessoa.page
    const nome = `MIDI QA ${String(process.env.GITHUB_RUN_ID).slice(-6)}`
    const step = (etapa: string) => registrar('midi', { audience, etapa })
    const b = (name: string) => p.getByRole('button', { name, exact: true }).first()
    let perfil = '',
      token = ''
    try {
      await p.setViewportSize({ width: 1440, height: 960 })
      step('entrar')
      if (audience === 'Kids') {
        token = await entrarNaBorda(contas, contas.admin, 'equipe')
        const r = await borda(
          contas,
          'POST',
          '/auth/profiles',
          {
            requestId: randomUUID(),
            name: nome,
            publicNickname: 'Som realizador',
            birthDate: `${new Date().getUTCFullYear() - 19}-01-01`,
          },
          token,
        )
        if (r.status !== 201 || !r.dados?.profile?.id) throw Error('perfil')
        perfil = r.dados.profile.id
        mascarar(perfil)
        const codigo = await codigoDeAcesso(
          contas,
          token,
          { name: nome, profileId: perfil },
          'realizador',
        )
        await p.goto(`${contas.kids}/sonora`)
        await p.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
        await b('Entrar').click()
        await p.waitForURL((url) => url.pathname === '/sonora')
      } else {
        await p.goto(`${site}/login`)
        if (new URL(p.url()).origin !== site) throw Error('origem')
        const status = await p.evaluate(
          async (corpo) =>
            (
              await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify(corpo),
                cache: 'no-store',
                redirect: 'error',
              })
            ).status,
          { email: contas.admin.email, password: contas.admin.password },
        )
        expect(status).toBe(200)
        await p.goto(`${site}/sonora`)
      }
      step('galeria')
      const nova = p
        .getByRole('button', { name: /^(Fazer música|Começar do zero|Nova música|Novo projeto)/ })
        .first()
      await nova.waitFor()
      const fechar = p
        .getByRole('dialog')
        .getByRole('button', { name: /^(Fechar|Agora não|Entendi|Pular|Mais tarde)$/ })
        .first()
      if (await fechar.isVisible()) await fechar.click()
      await nova.click()
      await p.getByRole('textbox', { name: 'Nome da música' }).fill(nome)
      await b('Criar').click()
      const editor = p.locator('.sonora-piano')
      await editor.waitFor()
      expect(await editor.getAttribute('data-band')).toBe('realizador')
      step('importar')
      await p.waitForTimeout(750)
      if (!(await b('MIDI').isVisible()) && (await b('Mais opções').isVisible()))
        await b('Mais opções').click()
      await b('MIDI').click()
      await p.getByRole('button', { name: /Experimentar com um exemplo/ }).click()
      await p.getByText(/31 notas ·/).waitFor()
      await p.getByLabel('Nome da nova música').fill(`${nome} teste`)
      await p.getByLabel('Destino de Ritmo').selectOption('-1')
      await p.getByText(/20 notas ·/).waitFor()
      await b('Ouvir prévia').click()
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${RAIZ}/${audience}-entrada.png`, animations: 'disabled' })
      await expect(
        p.locator('.son-midi').getByRole('button', { name: 'Parar', exact: true }),
      ).toBeVisible()
      await b('Importar música').click()
      await p.locator('.son-midi').waitFor({ state: 'detached' })
      await p.waitForTimeout(1600)
      const conferido = await p.evaluate((nome) => {
        const key = Object.keys(localStorage).find(
          (k) =>
            k.startsWith('sz-sonora-v1:') &&
            k.endsWith(':realizador') &&
            localStorage.getItem(k)?.includes(nome),
        )
        if (!key) return false
        const lista = JSON.parse(localStorage.getItem(key) ?? '{}').lista
        const nova = lista.find((m: { nome: string }) => m.nome === `${nome} teste`)
        return (
          nova?.partes[0]?.piano?.notes?.length === 20 &&
          lista.some((m: { nome: string }) => m.nome === nome)
        )
      }, nome)
      registrar('galeria', { audience, conferido })
      step('exportar')
      if (!(await b('Baixar').isVisible()) && (await b('Mais opções').isVisible()))
        await b('Mais opções').click()
      await b('Baixar').click()
      await b('Baixar música em MIDI').click()
      await p.screenshot({ path: `${RAIZ}/${audience}-saida.png`, animations: 'disabled' })
      const [download] = await Promise.all([p.waitForEvent('download'), b('Baixar MIDI').click()])
      const path = await download.path()
      if (!path || readFileSync(path).toString('ascii', 0, 4) !== 'MThd') throw Error('MIDI')
      step('reabrir')
      await p.getByRole('tab', { name: 'Importar' }).click()
      await p.locator('.son-midi input[type=file]').setInputFiles(path)
      await p.getByText(/20 notas ·/).waitFor()
      await p.setViewportSize({ width: 390, height: 844 })
      const janela = p.getByRole('dialog', { name: 'Preparar importação' })
      expect(await janela.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy()
      await p.screenshot({ path: `${RAIZ}/${audience}-movel.png`, animations: 'disabled' })
      await b('Cancelar').click()
      expect(pessoa.erros.filter((e) => !e.startsWith('console:')).length).toBe(0)
      expect(conferido).toBeTruthy()
      step('concluido')
    } catch {
      throw Error('Consulte a etapa no registro de QA')
    } finally {
      await pessoa.contexto.close()
      if (perfil) {
        const r = await fetch(`${contas.gateway}/auth/profiles/${perfil}`, {
          method: 'DELETE',
          headers: { authorization: `Bearer ${token}` },
        })
        expect(r.ok).toBeTruthy()
      }
    }
  })
