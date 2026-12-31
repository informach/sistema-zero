import { randomUUID } from 'node:crypto'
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

// Somente contas de QA da staging, sem dados pessoais no relatório.
for (const faixa of ['inventor', 'arquiteto', 'visionario', 'realizador', 'familia'])
  test(`Sonora ${faixa}`, async ({ browser }) => {
    const i = ['inventor', 'arquiteto', 'visionario', 'realizador'].indexOf(faixa) + 3
    const contas = lerContas()
    if (
      !contas.admin.email.endsWith('@teste.invalid') ||
      contas.kids !== 'https://community-kids-staging.up.railway.app' ||
      contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
    )
      throw Error('Ambiente diferente do esperado')
    const pessoa = await novaPessoa(browser, faixa)
    const p = pessoa.page
    const nome = `Sonora QA ${faixa} ${String(process.env.GITHUB_RUN_ID).slice(-4)}`
    let perfil = '',
      token = '',
      etapa = 'login'
    const b = (t: string) => p.getByRole('button', { name: t, exact: true }).first()
    const hit = async (t: string) => {
      etapa = t
      await b(t).click({ timeout: 5500 })
    }
    const editor = p.locator('.sonora[data-band],.sonora-piano').first()
    const registro = (evento: string, extra = {}) =>
      registrar('sonora', { faixa, evento, ...extra })
    const rede: number[] = []
    p.on('response', (r) => {
      if (r.url().includes('/api/criacoes/') && r.request().method() !== 'GET')
        rede.push(r.status())
    })
    try {
      await p.setViewportSize({ width: 1440, height: 900 })
      if (faixa === 'familia') {
        const site = 'https://community-staging-66f2.up.railway.app'
        await p.goto(`${site}/login`)
        if (new URL(p.url()).origin !== site) throw Error('Ambiente inesperado')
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
        // A conta compartilhada não ganha músicas de teste. A edição do Família fica no contexto descartável.
        await p.route('**/api/criacoes/**', (rota) =>
          rota.request().method() === 'GET' ? rota.continue() : rota.abort(),
        )
        await p.goto(`${site}/sonora`)
      } else {
        token = await entrarNaBorda(contas, contas.admin, 'equipe')
        etapa = 'perfil de QA'
        const ano = new Date().getUTCFullYear() - [5, 7, 9, 11, 13, 15, 19][i]
        const r = await borda(
          contas,
          'POST',
          '/auth/profiles',
          {
            requestId: randomUUID(),
            name: nome,
            publicNickname: `Som ${faixa}`,
            birthDate: `${ano}-01-01`,
          },
          token,
        )
        registro('perfil', {
          status: r.status,
          estado: r.dados?.profile?.admissionState,
          codigo: r.dados?.error?.code,
        })
        if (r.status !== 201 || !r.dados?.profile?.id) throw Error('perfil')
        perfil = r.dados.profile.id
        mascarar(perfil)
        etapa = 'código'
        let codigo = ''
        for (let n = 0; n < 3; n++) {
          try {
            codigo = await codigoDeAcesso(contas, token, { name: nome, profileId: perfil }, faixa)
            break
          } catch (e) {
            registro('acesso', { codigo: String(e).match(/[A-Z_]{4,}/)?.[0] })
            if (n === 2) throw e
            await p.waitForTimeout(6000)
          }
        }
        etapa = 'entrar'
        await p.goto(`${contas.kids}/sonora`)
        const campo = p.getByRole('textbox', { name: 'Código de acesso' })
        await campo.fill(codigo, { timeout: 30000 })
        await hit('Entrar')
        etapa = 'voltar para o Sonora'
        await p.waitForURL((url) => url.pathname === '/sonora', { timeout: 30000 })
        registro('retorno', { destino: new URL(p.url()).pathname })
      }

      etapa = 'galeria'
      const nova = p.getByRole('button', { name: /^(Nova música|Novo projeto)/ }).first()
      await nova.waitFor({ timeout: 24000 })
      await nova.click()
      await p.getByRole('textbox', { name: 'Nome da música' }).fill(nome, { timeout: 7200 })
      await hit('Criar')
      await editor.waitFor({ timeout: 17000 })
      await p.waitForTimeout(1700)
      const band = await editor.getAttribute('data-band')
      registro('abriu', { band })
      expect(band).toBe(faixa === 'familia' ? 'realizador' : faixa)
      if (await b('16 passos e força').isVisible()) await hit('16 passos e força')
      for (const pista of faixa === 'inventor' ? ['Melodia'] : ['Melodia', 'Baixo']) {
        etapa = pista
        await p.getByRole('tab', { name: pista, exact: true }).first().click({ timeout: 6000 })
        const grade = p.locator('.sheet').first()
        await grade.click({
          position: { x: 12, y: (await grade.evaluate((el) => el.clientHeight)) - 16 },
          timeout: 7000,
        })
        const nota = grade.locator('.block').first()
        await nota.scrollIntoViewIfNeeded({ timeout: 5000 })
        const medida = async () =>
          nota.evaluate((el) => {
            const r = el.getBoundingClientRect()
            const alvo = el.querySelector('i')?.getBoundingClientRect()
            return { x: r.x, y: r.y, w: r.width, h: r.height, alca: alvo?.height, topo: alvo?.y }
          })
        const arrastar = async (borda: boolean, altura: number, dx: number) => {
          const r = await medida()
          const x = r.x + (borda ? r.w - 6 : r.w / 2),
            y = r.y + altura * r.h
          await p.mouse.move(x, y)
          await p.mouse.down()
          await p.mouse.move(x + dx, y, { steps: 8 })
          await p.mouse.up()
          await p.waitForTimeout(140)
          return medida()
        }
        const inicial = await medida()
        expect(inicial.topo).toBe(inicial.y)
        expect(inicial.alca).toBe(inicial.h)
        const longa = await arrastar(true, 0.23, 150)
        await editor.screenshot({
          path: `${RAIZ}/${faixa}-${pista.toLowerCase()}.png`,
          animations: 'disabled',
        })
        const curta = await arrastar(true, 0.78, -150)
        expect(longa.w > inicial.w && curta.w < longa.w && curta.w > 0).toBeTruthy()
        expect([longa.x, curta.x, longa.y, curta.y]).toEqual([
          inicial.x,
          inicial.x,
          inicial.y,
          inicial.y,
        ])
        await hit('Desfazer')
        expect((await medida()).w).toBe(longa.w)
        await hit('Desfazer')
        expect((await medida()).w).toBe(inicial.w)
        const movida = await arrastar(false, 0.5, 150)
        expect(movida.x > inicial.x && movida.w === inicial.w).toBeTruthy()
        await hit('Desfazer')
        registro('borda', { pista, antes: inicial.w, maior: longa.w, menor: curta.w, moveu: true })
      }
      registro('fim', { rede, erros: pessoa.erros.filter((x) => !x.startsWith('console:')).length })
    } catch (e) {
      registro('interrompido', {
        etapa,
        rede,
        tipo: (e as Error).name,
        local: ['/sonora', '/perfis', '/login/aluno', '/login', '/inicio', '/'].includes(
          new URL(p.url()).pathname,
        )
          ? new URL(p.url()).pathname
          : 'outro',
        dialogos: await p.getByRole('dialog').count(),
      })
      if (await editor.isVisible())
        await editor
          .screenshot({ path: `${RAIZ}/${faixa}-ponto.png`, animations: 'disabled' })
          .catch(() => {})
      throw Error('Ver etapa no registro')
    } finally {
      await pessoa.contexto.close()
      if (perfil) {
        const res = await fetch(`${contas.gateway}/auth/profiles/${perfil}`, {
          method: 'DELETE',
          headers: { authorization: `Bearer ${token}` },
        })
        registro('arquivado', { status: res.status })
        expect(res.ok).toBeTruthy()
      }
    }
  })
