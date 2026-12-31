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
const i = 0
for (const faixa of ['normal', 'lenta', 'antes', 'depois', 'durante'])
  test(`Sonora ${faixa}`, async ({ browser }) => {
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
      {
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
      await p
        .getByRole('button', { name: /^Fazer música/ })
        .first()
        .click({ timeout: 20000 })
      await editor.waitFor({ timeout: 14000 })
      expect(await editor.getAttribute('data-band')).toBe('faisca')
      await p.waitForTimeout(2000)
      const ler = () => {
        const k = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
        if (!k) return []
        const banco = JSON.parse(localStorage.getItem(k) ?? '{}')
        return banco.lista.map((m: { id: string; partes: { fx: number[] }[]; nome: string }) => ({
          id: m.id,
          sons: m.partes[0].fx,
          musica: m,
          copia: m.nome.includes('cópia'),
          rev: banco.nuvem?.[m.id]?.revisao ?? 0,
          pendente: banco.nuvem?.[m.id]?.pendente !== false,
        }))
      }
      const ver = () => p.evaluate(ler)
      let liberar!: () => void
      const espera = new Promise<void>((ok) => {
        liberar = ok
      })
      let chegou = false
      let original = 0
      const comAtraso = faixa === 'lenta' || faixa === 'durante'
      if (faixa !== 'normal')
        await p.route(
          '**/api/criacoes/livres/sonora/*/confirmar',
          async (rota) => {
            if (faixa !== 'antes' && faixa !== 'lenta') {
              const r = await rota.fetch({ timeout: 20000, maxRetries: 0 })
              original = r.status()
              if (original !== 200) return rota.fulfill({ response: r })
            }
            chegou = true
            if (comAtraso) await Promise.race([espera, new Promise((ok) => setTimeout(ok, 11000))])
            if (faixa === 'lenta') return rota.continue()
            // Somente este navegador de teste recebe um erro simulado, antes ou depois da gravação.
            return rota.fulfill({
              status: 503,
              json: { error: { code: 'NATIVE_CREATION_UNAVAILABLE' } },
            })
          },
          { times: 1 },
        )
      etapa = 'primeira edição'
      await p
        .getByRole('button', { name: /^Efeitos, casa 1,/ })
        .first()
        .click({ timeout: 7000 })
      await hit('Pôr Pulo')
      let precoce: typeof p | undefined
      if (comAtraso) {
        try {
          await expect.poll(() => chegou, { timeout: 20000 }).toBeTruthy()
          const [musica] = await ver()
          if (faixa === 'lenta') {
            const contexto = await browser.newContext({
              storageState: { cookies: await p.context().cookies(), origins: [] },
            })
            precoce = await contexto.newPage()
            await precoce.goto(`${contas.kids}/sonora?musica=${encodeURIComponent(musica.id)}`)
            await precoce.waitForTimeout(2400)
            registro('precoce', {
              pendente: musica.pendente,
              abriu: await precoce.locator('.sonora[data-band]').first().isVisible(),
              nova: await precoce
                .getByRole('button', { name: /^Fazer música/ })
                .first()
                .isVisible(),
            })
            await precoce.screenshot({ path: `${RAIZ}/espera-faisca.png`, animations: 'disabled' })
          } else {
            await p
              .getByRole('button', { name: /^Efeitos, casa 2,/ })
              .first()
              .click({ timeout: 5000 })
            await hit('Pôr Bolha')
            await p.waitForTimeout(300)
          }
        } finally {
          liberar()
        }
      }
      etapa = 'confirmação'
      const salvas = async () => {
        const lista = await ver()
        return (
          lista.length > 0 &&
          lista.every((m: { pendente: boolean; rev: number }) => !m.pendente && m.rev > 0)
        )
      }
      await expect.poll(salvas, { timeout: 45000, intervals: [300, 500, 1000] }).toBeTruthy()
      await p.waitForTimeout(1200)
      const local = await ver()
      const alvo = local.find(
        (m: { sons: number[] }) => m.sons.length === (faixa === 'durante' ? 2 : 1),
      )
      registro('gravado', {
        original,
        rede,
        tamanho: local.length,
        sequencias: local.map((m: { sons: number[] }) => m.sons),
        copia: alvo?.copia,
        rev: alvo?.rev,
      })
      expect(alvo).toBeTruthy()
      expect(alvo.sons).toEqual(faixa === 'durante' ? [0, 11] : [0])
      expect(local.length).toBe(faixa === 'durante' ? 2 : 1)
      if (faixa === 'durante') expect(alvo.copia).toBeTruthy()
      if (['depois', 'durante'].includes(faixa)) expect(original).toBe(200)
      if (['antes', 'depois', 'durante'].includes(faixa)) expect(rede).toContain(503)
      await editor.screenshot({ path: `${RAIZ}/${faixa}-salvo.png`, animations: 'disabled' })
      if (precoce) {
        etapa = 'galeria após a confirmação'
        const pagina = precoce
        await expect
          .poll(
            async () =>
              (await pagina.evaluate(ler)).some(
                (x: { id: string; rev: number }) => x.id === alvo.id && x.rev === alvo.rev,
              ),
            { timeout: 34000, intervals: [800] },
          )
          .toBe(true)
        await pagina.waitForTimeout(350)
        const aviso = pagina.getByText('Esta música não está mais aqui', { exact: true }).first()
        await pagina.screenshot({ path: `${RAIZ}/aviso-faisca.png`, animations: 'disabled' })
        registro('linkAberto', {
          baixada: true,
          aviso: await aviso.isVisible(),
          abriuSozinho: await precoce.locator('.sonora[data-band]').first().isVisible(),
        })
        if (await aviso.isVisible()) {
          await pagina
            .getByRole('button', { name: /Ver minhas músicas/i })
            .first()
            .click({ timeout: 4000 })
          await pagina
            .getByRole('button', { name: /Continuar/i })
            .first()
            .waitFor({ timeout: 4800 })
          await pagina.screenshot({ path: `${RAIZ}/galeria-faisca.png`, animations: 'disabled' })
          await pagina
            .getByRole('button', { name: /Continuar/i })
            .first()
            .click({ timeout: 4800 })
          await pagina
            .getByRole('button', { name: /^Efeitos, casa 1,.*Pulo/i })
            .first()
            .waitFor({ timeout: 8500 })
          registro('retomada', { pulo: true })
        }
        await precoce.context().close()
      }
      etapa = 'sem cópia local'
      const c = await browser.newContext({
        storageState: { cookies: await p.context().cookies(), origins: [] },
      })
      try {
        const b = await c.newPage()
        await b.goto(`${contas.kids}/sonora?musica=${encodeURIComponent(alvo.id)}`)
        const mesa = b.locator('.sonora[data-band]').first()
        await mesa.waitFor({ timeout: 20000 })
        const recebidas = await b.evaluate(ler)
        const copia = recebidas.find((m: { id: string }) => m.id === alvo.id)
        const mesmoSom = JSON.stringify(copia?.sons) === JSON.stringify(alvo.sons)
        const pulo = await b
          .getByRole('button', { name: /^Efeitos, casa 1,.*Pulo/i })
          .first()
          .isVisible()
        registro('outro', {
          mesmoSom,
          pulo,
          mesmaRevisao: copia?.rev === alvo.rev,
          total: recebidas.length,
        })
        await mesa.screenshot({
          path: `${RAIZ}/${faixa}-recebido.png`,
          animations: 'disabled',
        })
        expect(mesmoSom && pulo && copia?.rev === alvo.rev).toBe(true)
        expect(copia.musica).toEqual(alvo.musica)
        expect(recebidas.length).toBe(local.length)
        if (faixa === 'durante')
          expect(
            recebidas.some((m: { sons: number[] }) => m.sons.length === 1 && m.sons[0] === 0),
          ).toBeTruthy()
      } finally {
        await c.close()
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
