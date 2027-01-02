import { randomUUID } from 'node:crypto'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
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
      await p.addInitScript(() => {
        const original = AudioNode.prototype.connect
        AudioNode.prototype.connect = function (this: AudioNode, ...args: any[]) {
          if (this instanceof DynamicsCompressorNode && args[0] instanceof AudioDestinationNode)
            (window as any).master = this
          return (original as any).apply(this, args)
        } as typeof original
      })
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
      await p.locator('.son-midi input[type=file]').setInputFiles('e2e-staging/sonora-lmms.mid')
      await p.getByText(/31 notas ·/).waitFor()
      const destinos = await p
        .locator('.son-midi .mappings select')
        .evaluateAll((items) => items.map((el) => (el as HTMLSelectElement).value))
      const bpm = await p.getByLabel('BPM', { exact: true }).inputValue()
      registrar('origem', { audience, destinos, bpm })
      expect(destinos).toEqual(['0', '1', '3'])
      expect(bpm).toBe('140')
      await p.getByLabel('BPM', { exact: true }).fill('116')
      await p.getByLabel('Nome da nova música').fill(nome + ' teste')
      await p.screenshot({
        path: RAIZ + '/' + audience + '-automatico.png',
        animations: 'disabled',
      })
      step('capturar a saída do compressor durante a prévia')
      await p.evaluate(() => {
        const proto = AudioBufferSourceNode.prototype
        const original = proto.start
        proto.start = function (...args: Parameters<typeof original>) {
          const w = window as any
          if (!w.recording) {
            const ctx = this.context as AudioContext
            const dst = ctx.createMediaStreamDestination()
            const recorder = new MediaRecorder(dst.stream, {
              mimeType: 'audio/webm;codecs=opus',
              audioBitsPerSecond: 192000,
            })
            const chunks: Blob[] = []
            recorder.ondataavailable = (e) => chunks.push(e.data)
            w.recording = new Promise((resolve) => {
              recorder.onstop = async () =>
                resolve(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer())))
            })
            const master = w.master
            if (master) master.connect(dst)
            w.hasMaster = !!master
            recorder.start()
            setTimeout(() => recorder.stop(), 2850)
          }
          return original.apply(this, args)
        }
      })
      await b('Ouvir prévia').click()
      await p.waitForTimeout(3500)
      const capture = await p.evaluate(async () => {
        const w = window as any
        return w.hasMaster ? await w.recording : null
      })
      if (capture) writeFileSync(RAIZ + '/' + audience + '.webm', Buffer.from(capture))
      registrar('audio', { audience, capturou: !!capture })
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
          nova?.partes[0]?.piano?.notes?.length === 31 &&
          lista.some((m: { nome: string }) => m.nome === nome)
        )
      }, nome)
      registrar('galeria', { audience, conferido })
      step('exportar')
      if (!(await b('Baixar').isVisible()) && (await b('Mais opções').isVisible()))
        await b('Mais opções').click()
      await b('Baixar').click()
      const [wav] = await Promise.all([
        p.waitForEvent('download'),
        b('Baixar música em WAV').click(),
      ])
      copyFileSync(await wav.path(), RAIZ + '/' + audience + '.wav')
      await b('Baixar música em MIDI').click()
      await p.screenshot({ path: `${RAIZ}/${audience}-saida.png`, animations: 'disabled' })
      const [download] = await Promise.all([p.waitForEvent('download'), b('Baixar MIDI').click()])
      const path = await download.path()
      if (!path || readFileSync(path).toString('ascii', 0, 4) !== 'MThd') throw Error('MIDI')
      copyFileSync(path, RAIZ + '/' + audience + '.mid')
      step('reabrir')
      await p.getByRole('tab', { name: 'Importar' }).click()
      await p.locator('.son-midi input[type=file]').setInputFiles(path)
      await p.getByText(/31 notas ·/).waitFor()
      await p.setViewportSize({ width: 390, height: 844 })
      const janela = p.getByRole('dialog', { name: 'Preparar importação' })
      expect(await janela.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy()
      await p.screenshot({ path: `${RAIZ}/${audience}-movel.png`, animations: 'disabled' })
      await b('Cancelar').click()
      const snapshot = async (page: typeof p) =>
        page.evaluate((nome) => {
          const key = Object.keys(localStorage).find(
            (k) =>
              k.startsWith('sz-sonora-v1:') &&
              k.endsWith(':realizador') &&
              localStorage.getItem(k)?.includes(nome),
          )
          if (!key) return null
          const db = JSON.parse(localStorage.getItem(key) ?? '{}')
          const music = db.lista.find((m: { nome: string }) => m.nome === nome + ' teste')
          if (!music) return null
          const state = db.nuvem?.[music.id]
          return {
            id: music.id,
            partes: music.partes,
            bpm: music.bpm,
            ok: !!state?.revisao && state?.pendente === false,
          }
        }, nome)
      step('aguardando envio A')
      await expect.poll(async () => (await snapshot(p))?.ok, { timeout: 60000 }).toBeTruthy()
      const primeira = await snapshot(p)
      if (!primeira) throw Error('sem música')
      const link =
        (audience === 'Kids' ? contas.kids : site) +
        '/sonora?musica=' +
        encodeURIComponent(primeira.id)
      const segundo = await browser.newContext({ viewport: { width: 1280, height: 840 } })
      try {
        const q = await segundo.newPage()
        step('login independente B')
        if (audience === 'Kids') {
          const codigo = await codigoDeAcesso(
            contas,
            token,
            { name: nome, profileId: perfil },
            'realizador',
          )
          await q.goto(contas.kids + '/sonora')
          await q.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
          await q.getByRole('button', { name: 'Entrar', exact: true }).first().click()
          await q.waitForURL((url) => url.pathname === '/sonora')
        } else {
          await q.goto(site + '/login')
          if (new URL(q.url()).origin !== site) throw Error('origem')
          const status = await q.evaluate(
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
        }
        step('conferir notas A para B')
        await q.goto(link)
        await q.locator('.sonora-piano').waitFor()
        await expect.poll(() => snapshot(q)).toEqual(primeira)
        registrar('sincronia', {
          audience,
          sentido: 'A-B',
          notas: primeira.partes[0].piano.notes.length,
          bpm: primeira.bpm,
        })
        await q.getByRole('button', { name: 'Mais devagar', exact: true }).click()
        step('aguardando envio B')
        await expect
          .poll(() => snapshot(q), { timeout: 60000 })
          .toEqual({ ...primeira, bpm: primeira.bpm - 1 })
        step('reabrir em A')
        await p.setViewportSize({ width: 1440, height: 960 })
        await p.goto(link)
        await p.locator('.sonora-piano').waitFor()
        await p.waitForTimeout(6000)
        const linkBpm = (await snapshot(p))?.bpm
        registrar('link', {
          audience,
          linkBpm,
          tela115: await b('115 BPM').isVisible(),
          tela116: await b('116 BPM').isVisible(),
        })
        expect(linkBpm).toBe(115)
        await b('115 BPM').waitFor()
        expect(await snapshot(p)).toEqual({ ...primeira, bpm: 115 })
        step('reler a galeria de A')
        await p.goto(link.split('?')[0])
        await expect
          .poll(() => snapshot(p), { timeout: 40000 })
          .toEqual({ ...primeira, bpm: primeira.bpm - 1 })
        await p.goto(link)
        await p.locator('.sonora-piano').waitFor()
        await b('115 BPM').waitFor()
        registrar('sincronia', { audience, sentido: 'B-A', bpm: 115 })
      } finally {
        await segundo.close()
      }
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
