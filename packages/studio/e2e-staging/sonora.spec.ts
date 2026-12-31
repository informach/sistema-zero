import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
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
const nomes = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
for (const [i, faixa] of nomes.entries())
  test('Sonora ' + faixa, async ({ browser }) => {
    const contas = lerContas()
    if (
      !contas.admin.email.endsWith('@teste.invalid') ||
      contas.kids !== 'https://community-kids-staging.up.railway.app' ||
      contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
    )
      throw Error('Ambiente diferente do esperado')
    const pessoa = await novaPessoa(browser, faixa)
    const p = pessoa.page
    const nome = 'Sonora QA ' + faixa + ' ' + String(process.env.GITHUB_RUN_ID).slice(-4)
    let perfil = '',
      token = '',
      etapa = 'login'
    const b = (t: string) => p.getByRole('button', { name: t, exact: true }).first()
    const hit = async (t: string) => {
      etapa = t
      await b(t).click({ timeout: 5500 })
    }
    const tab = async (t: string) => {
      etapa = t
      await p.getByRole('tab', { name: t, exact: true }).first().click({ timeout: 5500 })
    }
    const editor = p.locator('.sonora[data-band],.sonora-piano').first()
    const modelos = ['Laser', 'Pulo', 'Moeda', 'Bolha', 'Estrela', 'Robô', 'Impacto']
    const gravar = async (arquivo: Buffer, som: string) => {
      const k = modelos.indexOf(som)
      await writeFile(RAIZ + '/' + faixa + '-som' + k + '.wav', arquivo)
      const amostras = (arquivo.length - 44) / 4
      expect(amostras).toBe([55566, 16758, 22932, 12348, 62622, 21168, 18963][k])
      return amostras
    }
    const registro = (evento: string, extra = {}) =>
      registrar('sonora', { faixa, evento, ...extra })
    const foto = async (nome: string) => {
      await p.waitForTimeout(420)
      if (await editor.isVisible()) {
        await editor.screenshot({
          path: RAIZ + '/' + faixa + '-' + nome + '.png',
          animations: 'disabled',
          timeout: 8000,
        })
        registro(
          nome,
          await p.evaluate(() => ({
            largura: innerWidth,
            excesso: document.documentElement.scrollWidth - innerWidth,
            abas: [...document.querySelectorAll('[role=tab]')]
              .map((t) => t.textContent?.trim())
              .filter((x) => x && x.length < 20),
            modo: document.querySelector<HTMLSelectElement>('[aria-label=Modo]')?.value,
            grade: document.querySelector<HTMLSelectElement>('[aria-label=Grade]')?.value,
          })),
        )
      }
    }
    const rotaLista = /\/api\/(?:criacoes\/livres|creations)\/sonora(?:\?.*)?$/
    const iniciar = /^(Fazer música|Começar do zero|Nova música|Novo projeto)/
    let pendente = false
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
            publicNickname: 'Som ' + faixa,
            birthDate: ano + '-01-01',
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
        await p.route(
          rotaLista,
          async (rota) => {
            if (rota.request().method() !== 'GET') return rota.continue()
            pendente = true
            await new Promise((r) => setTimeout(r, 2400))
            pendente = false
            await rota.continue().catch(() => {})
          },
          { times: 1 },
        )
        await p.goto(contas.kids + '/sonora')
        const campo = p.getByRole('textbox', { name: 'Código de acesso' })
        await campo.fill(codigo, { timeout: 30000 })
        await hit('Entrar')
        etapa = 'voltar para o Sonora'
        await p.waitForURL((url) => url.pathname === '/sonora', { timeout: 30000 })
        registro('retorno', { destino: new URL(p.url()).pathname })
      }
      etapa = 'galeria'
      const acoes = p.getByRole('button', {
        name: /^(Fazer música|Começar do zero|Nova música|Novo projeto)/,
      })
      await acoes
        .first()
        .waitFor({ timeout: 15000 })
        .catch(() => {})
      const avisos = await p
        .getByRole('status')
        .filter({ hasText: 'Buscando suas músicas' })
        .count()
      const disponivel = await acoes.first().isEnabled({ timeout: 3500 })
      const durante = pendente
      registro('espera', { avisos, disponivel, durante })
      if (durante)
        await p.screenshot({ path: RAIZ + '/' + faixa + '-galeria.png', animations: 'disabled' })
      registro('galeria', {
        opcoes: await acoes.count(),
        dialogos: await p.getByRole('dialog').count(),
        titulo: await p.getByText('Minhas músicas', { exact: false }).first().isVisible(),
      })
      const modal = p.getByRole('dialog').first()
      if (await modal.isVisible()) {
        const fechar = modal
          .getByRole('button', { name: /^(Fechar|Agora não|Entendi|Pular|Mais tarde)$/ })
          .first()
        if (await fechar.isVisible()) await fechar.click()
      }
      await p
        .getByRole('button', { name: /^(Fazer música|Começar do zero|Nova música|Novo projeto)/ })
        .first()
        .click({ timeout: 18000 })
      if (i > 1) {
        await p.getByRole('textbox', { name: 'Nome da música' }).fill(nome, { timeout: 5000 })
        await hit('Criar')
      }
      etapa = 'editor'
      await editor.waitFor({ timeout: 12000 })
      registro('abertura', { antesDaLista: pendente })
      await p.waitForTimeout(2700)
      const band = await editor.getAttribute('data-band')
      registro('abriu', { band })
      expect(band).toBe(faixa)
      await foto('entrada')
      await p.setViewportSize({ width: 390, height: 844 })
      await foto('celular')
      await p.setViewportSize({ width: 1440, height: 900 })
      if (i < 2) {
        await p
          .getByRole('button', { name: /^Efeitos, casa 1,/ })
          .first()
          .click({ timeout: 5000 })
        await hit('Pôr Pulo')
        if (await b('Usar Pulo').isVisible()) await hit('Usar Pulo')
        await hit('Pôr Bolha')
        await foto('efeitos')
        if (i === 1) {
          await hit('Antes · Pulo')
          await hit('Depois · Bolha')
          await hit('Usar Bolha')
        }
        await hit('Desfazer')
      } else if (i === 2) {
        if (await b('Ouvir o pulso').isVisible()) await hit('Ouvir o pulso')
        await hit('Dó, passo 1')
        await hit('Alongar nota')
        await tab('Efeitos')
        await foto('efeitos')
        await p.getByRole('slider', { name: 'Eco' }).first().press('ArrowRight', { timeout: 4000 })
        await hit('Ouvir original')
        await hit('Meu ajuste')
        await tab('Juntar')
      } else {
        if (i >= 5) await hit('16 passos e força')
        const grade = p.locator('.sheet').first()
        await grade.click({
          position: { x: 9, y: (await grade.evaluate((el) => el.clientHeight)) - 16 },
        })
        await hit('Alongar nota')
        await foto('duracao')
        await hit('Encurtar nota')
        await tab('Efeitos')
        await foto('efeitos')
        if (i === 3) {
          await p.evaluate(() => {
            const proto = AudioBufferSourceNode.prototype
            const original = proto.start
            proto.start = function (...args: Parameters<AudioBufferSourceNode['start']>) {
              if (this.buffer)
                (window as unknown as Window & { previaSonora: number[] }).previaSonora =
                  Array.from(this.buffer.getChannelData(0))
              return original.apply(this, args)
            }
          })
          const ouvir = async () => {
            await p.evaluate(() => Reflect.deleteProperty(window, 'previaSonora'))
            await hit('Ouvir')
            await p.waitForFunction(() => 'previaSonora' in window, null, { timeout: 5000 })
            return await p.evaluate(
              () =>
                (window as unknown as Window & { previaSonora: number[] }).previaSonora as number[],
            )
          }
          for (const som of ['Laser', 'Pulo', 'Moeda', 'Bolha', 'Estrela', 'Robô', 'Impacto']) {
            await p
              .locator('select[aria-label="Sons desta música"]')
              .selectOption({ label: som }, { timeout: 5000 })
            const original = await ouvir()
            const download = p.waitForEvent('download', { timeout: 8500 })
            await hit('Baixar efeito')
            const arquivo = await readFile(await (await download).path())
            await gravar(arquivo, som)
            const wav = Array.from(
              { length: (arquivo.length - 44) / 4 },
              (_, j) => arquivo.readInt16LE(44 + j * 4) / 32768,
            )
            const comparar = (a: number[], b: number[]) => {
              const soma = (x: number[], y: number[]) =>
                x.reduce((acc, v, j) => acc + v * (y[j] || 0), 0)
              return +(soma(a, b) / Math.sqrt(soma(a, a) * soma(b, b))).toFixed(5)
            }
            await hit('Criar variação')
            const copia = await ouvir()
            const igual =
              original.length === copia.length && original.every((v, j) => v === copia[j])
            const similaridade = comparar(original, wav)
            registro('audio', {
              som,
              amostras: original.length,
              wav: wav.length,
              similaridade,
              igual,
            })
            expect(igual).toBe(true)
            expect(original.length).toBe(wav.length)
            expect(similaridade).toBeGreaterThan(0.9999)
            if (som === 'Laser') {
              expect(original.length).toBe(55566)
              await foto('variacao')
            }
          }
        }
        if (i >= 4) {
          for (const som of modelos) {
            if (som !== 'Laser') await hit(som)
            const download = p.waitForEvent('download', { timeout: 8500 })
            await hit('Baixar efeito WAV')
            const arquivo = await readFile(await (await download).path())
            const amostras = await gravar(arquivo, som)
            const eco = await editor
              .locator('input[aria-label="Eco"]')
              .first()
              .inputValue({ timeout: 3000 })
            registro('modelo', { som, amostras, eco })
            if (som === 'Laser') expect(eco).toBe('15')
            if (som === 'Estrela') expect(eco).toBe('28')
          }
          await hit('Laser')
          await hit('Do zero')
          await hit('Inserir na música')
          await hit('Duplicar parte')
          await hit('Editar som')
          await hit('Opções de Efeito 1')
          await hit('Duplicar')
          await foto('copia')
          await hit('Opções de Efeito 1 · cópia')
          await hit('Renomear')
          await p.getByRole('textbox', { name: 'Nome do efeito' }).fill('Sinal', { timeout: 5500 })
          await hit('Salvar nome')
          await p.waitForTimeout(3000)
          etapa = 'reabertura'
          await p.reload()
          if (!(await editor.isVisible()))
            await p
              .getByRole('button', { name: 'Abrir ' + nome })
              .first()
              .click({ timeout: 13000 })
          await tab('Efeitos')
          await hit('Sinal')
          etapa = 'atalho'
          await b('Usar na parte A').waitFor({ timeout: 5000 })
          await foto('reaberto')
          if (i >= 5) {
            await tab('Mixagem')
            await foto('mixagem')
          }
        }
      }
      etapa = 'confirmação na conta'
      const gravacao = () =>
        p.evaluate(() => {
          const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
          if (!chave) return null
          const banco = JSON.parse(localStorage.getItem(chave) ?? '{}')
          const id = banco.lista?.[0]?.id
          const estado = banco.nuvem?.[id]
          return estado?.revisao && estado.pendente === false ? estado.revisao : null
        })
      await expect.poll(gravacao, { timeout: 30000, intervals: [250, 500, 1000] }).toBeTruthy()
      const revisao = await gravacao()
      registro('confirmada', { revisao })
      etapa = 'abrir pelo link em outro navegador'
      const id = await p.evaluate(() => {
        const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
        return chave ? JSON.parse(localStorage.getItem(chave) ?? '{}').lista?.[0]?.id : undefined
      })
      if (!id) throw Error('Música ausente')
      const semCopia = await browser.newContext({
        storageState: { cookies: await p.context().cookies(), origins: [] },
      })
      try {
        const outra = await semCopia.newPage()
        let botoes = -1
        await outra.route(
          rotaLista,
          async (rota) => {
            await new Promise((r) => setTimeout(r, 1000))
            botoes = await outra.getByRole('button', { name: iniciar }).count()
            await rota.continue().catch(() => {})
          },
          { times: 1 },
        )
        await outra.goto(contas.kids + '/sonora?musica=' + encodeURIComponent(id))
        const mesa = outra.locator('.sonora[data-band],.sonora-piano').first()
        const abriu = await mesa
          .waitFor({ timeout: 14000 })
          .then(() => true)
          .catch(() => false)
        const selecionada =
          abriu &&
          (await outra.evaluate((anterior) => {
            const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
            return (
              !!chave && JSON.parse(localStorage.getItem(chave) ?? '{}').lista?.[0]?.id === anterior
            )
          }, id))
        const revisaoBaixada =
          abriu &&
          (await outra.evaluate((id) => {
            const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
            return chave && JSON.parse(localStorage.getItem(chave) ?? '{}').nuvem?.[id]?.revisao
          }, id))
        if (abriu)
          await mesa.screenshot({ path: RAIZ + '/' + faixa + '-link.png', animations: 'disabled' })
        registro('link', {
          revisaoBaixada,
          botoes,
          abriu,
          selecionada,
          caminho: new URL(outra.url()).pathname === '/sonora',
        })
        expect(botoes).toBe(0)
        expect(selecionada).toBe(true)
        expect(revisaoBaixada).toBe(revisao)
        if (i === 0) {
          const pulo = outra.getByRole('button', { name: /^Efeitos, casa 1,.*Pulo/i }).first()
          registro('edicao', { pulo: await pulo.isVisible() })
        }
      } finally {
        await semCopia.close()
      }
      expect(avisos).toBe(1)
      expect(durante && disponivel).toBe(true)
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
      if (await editor.isVisible()) await foto('ponto')
      throw Error('Ver etapa no registro')
    } finally {
      await pessoa.contexto.close()
      if (perfil) {
        const res = await fetch(contas.gateway + '/auth/profiles/' + perfil, {
          method: 'DELETE',
          headers: { authorization: 'Bearer ' + token },
        })
        registro('arquivado', { status: res.status })
        expect(res.ok).toBeTruthy()
      }
    }
  })
