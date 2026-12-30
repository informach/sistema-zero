import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * As festas, as janelas e os avisos nas sete faixas, no Chromium: nada passa da largura, nenhuma
 * imagem quebrada, um só botão amarelo, alvos de 44px e, no computador, a janela inteira à vista.
 * As fotos ficam em `.cache/fase1-familias/avisos/`. Só algumas: `FAIXA=faisca TELA=curso,bau-aberto`.
 */
const lista = (nome, todas) => (process.env[nome] ? process.env[nome].split(',') : todas)
const faixas = lista('FAIXA', [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
])
const TELAS = lista('TELA', [
  'novidades',
  'aniversario',
  'faixa',
  'trilha',
  'alem',
  'ferramenta',
  'ferramentas',
  'curso',
  'conquista',
  'bau-fechado',
  'bau-pronto',
  'bau-abrindo',
  'bau-aberto',
  'bau-nao-abriu',
  'ajuda',
  'ajuda-com-voz',
  'ajuda-escrita',
  'ajuda-foi',
  'ajuda-guardada',
  'ajuda-nao-foi',
  'tempo-aviso',
  'tempo-fim',
  'nao-abriu',
  'nao-existe',
  'versao-nova',
  'entrar-de-novo',
  'perfil-mudou',
])
/** O que só uma faixa tem. */
const SO_NA = {
  'bau-pronto': ['faisca'],
}
const TAMANHOS = [
  [1440, 900],
  [820, 1180],
  [390, 844],
]
const TEMPO = {
  todaySeconds: 3600,
  limitMinutes: 60,
  remainingSeconds: 0,
  warn: false,
  blocked: true,
  counted: true,
}
const perfil = (n, name) => ({
  id: `${n}1111111-1111-4111-8111-111111111111`,
  name,
  available: true,
  expiresAt: null,
  revoked: false,
})
let tempo = TEMPO

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/avisos-browser.tsx',
    artifacts: 'avisos',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, url, send) => {
      if (url.pathname.startsWith('/api/usage')) return send(tempo, 200)
      if (url.pathname === '/api/study/device')
        return send({ profiles: [perfil(1, 'Debinha'), perfil(2, 'Dedé')] }, 200)
      return send({ ok: true }, 200)
    },
  },
  async ({ page, origin, artifacts }) => {
    const falhas = []
    const exigir = (certo, recado) => {
      if (!certo) falhas.push(recado)
    }
    const conferir = async (nome, largura) => {
      const medida = await page.evaluate(async () => {
        const janela = document.querySelector('dialog[open]')
        const palco = janela ?? document.body
        // Mesmo com movimento reduzido, a troca de largura e de tamanho dos controles
        // dispara transições de 0,01 ms. Meça o título e o X no mesmo layout final.
        if (janela?.classList.contains('kz-ajuda--aula')) {
          const transicoes = janela
            .getAnimations({ subtree: true })
            .filter((animacao) => animacao instanceof CSSTransition)
          await Promise.allSettled(transicoes.map((transicao) => transicao.finished))
        }
        const rola = [
          janela,
          janela?.querySelector('.kz-festa'),
          janela?.querySelector('.kz-janela__miolo'),
        ]
          .filter(Boolean)
          .map((el) => el.scrollHeight - el.clientHeight)
        const fechar = janela?.querySelector('.kz-janela__fechar')?.getBoundingClientRect()
        const titulo = janela
          ?.querySelector('.kz-janela__titulo .kz-secao')
          ?.getBoundingClientRect()
        return {
          coberto:
            fechar &&
            titulo &&
            fechar.left < titulo.right &&
            fechar.bottom > titulo.top &&
            fechar.top < titulo.bottom,
          sobra: Math.max(
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
            palco.scrollWidth - palco.clientWidth,
          ),
          altura: Math.max(0, ...rola),
          quebradas: [...document.images]
            .filter((i) => i.complete && i.naturalWidth === 0)
            .map((i) => i.getAttribute('src')?.slice(0, 80)),
          amarelos: [...palco.querySelectorAll('.kz-botao--seguir')].filter(
            (el) => el.getClientRects().length,
          ).length,
          pequenos: [...palco.querySelectorAll('button, a')]
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44)
            })
            .map((el) => (el.getAttribute('aria-label') ?? el.textContent)?.trim().slice(0, 40)),
          travessao: (document.body.textContent ?? '').includes('—'),
        }
      })
      exigir(!medida.coberto, `${nome}: o botão de fechar cobre o título`)
      exigir(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      exigir(largura < 1000 || medida.altura <= 1, `${nome}: rola ${medida.altura}px`)
      exigir(!medida.quebradas.length, `${nome}: imagem quebrada ${medida.quebradas}`)
      exigir(medida.amarelos <= 1, `${nome}: ${medida.amarelos} botões amarelos`)
      exigir(!medida.pequenos.length, `${nome}: alvo menor que 44px ${medida.pequenos}`)
      exigir(!medida.travessao, `${nome}: travessão na tela`)
    }
    /** O aviso do tempo aparece uma vez por dia em cada aba: cada tela começa do zero. */
    const abrir = async (tela) => {
      tempo =
        tela === 'tempo-aviso'
          ? { ...TEMPO, blocked: false, warn: true, remainingSeconds: 290 }
          : TEMPO
      await page.evaluate((nome) => {
        sessionStorage.clear()
        location.hash = nome
      }, tela)
      await page.locator(`[data-tela="${tela}"]`).waitFor({ state: 'attached' })
      if (tela === 'tempo-aviso')
        await page
          .getByText(/Faltam 5 minutos/)
          .first()
          .waitFor()
      if (tela.startsWith('ajuda') || tela === 'perfil-mudou')
        await page.locator('dialog[open]').waitFor()
    }
    for (const faixa of faixas) {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(`${origin}/?faixa=${faixa}`)
      await page.waitForFunction((f) => document.documentElement.dataset.band === f, faixa)
      for (const tela of TELAS) {
        if (SO_NA[tela] && !SO_NA[tela].includes(faixa)) continue
        await abrir(tela)
        for (const [largura, altura] of TAMANHOS) {
          await page.setViewportSize({ width: largura, height: altura })
          await page.waitForTimeout(largura === 1440 ? 700 : 120)
          await conferir(`${faixa} ${tela} ${largura}`, largura)
          if (
            tela === 'ajuda-com-voz' &&
            faixa === 'faisca' &&
            largura === 1440 &&
            altura === 900
          ) {
            await page.evaluate(() => document.fonts.ready)
            const titulo = await page
              .locator('.kz-ajuda--aula .kz-janela__titulo .kz-secao')
              .boundingBox()
            assert.deepEqual([titulo.x, titulo.y, titulo.height].map(Math.round), [470, 221, 39])
            // Com a mesma fonte, a largura do texto no Chromium arredonda para 454
            // ou 455 conforme o sistema. A posição e a altura de uma linha são fixas.
            const larguraDoTexto = Math.round(titulo.width)
            assert.ok(
              larguraDoTexto === 454 || larguraDoTexto === 455,
              `Largura inesperada do título da ajuda: ${titulo.width}px`,
            )
          }
          await page.screenshot({ path: join(artifacts, `${faixa}-${tela}-${largura}.png`) })
        }
        if (tela === 'ajuda') {
          for (const width of [320, 375, 568]) {
            await page.setViewportSize({ width, height: width === 568 ? 320 : 700 })
            await conferir(`${faixa} ajuda ${width}`, width)
            await page.evaluate(() => {
              document.documentElement.dataset.szLargeControls = 'true'
            })
            await conferir(`${faixa} ajuda ampliada ${width}`, width)
            await page.evaluate(() => {
              delete document.documentElement.dataset.szLargeControls
            })
          }
        }
        await page.setViewportSize({ width: 1440, height: 900 })
      }

      if (process.env.TELA) continue
      // O pedido de ajuda só sai com uma resposta, tocada ou escrita.
      await abrir('ajuda')
      const pedir = page.getByRole('button', { name: /^(Pedir ajuda|Enviar para a equipe)$/ })
      assert.equal(await pedir.isDisabled(), true)
      if (['faisca', 'explorador'].includes(faixa)) {
        await page.locator('.kz-escolha').first().click()
        assert.equal(await pedir.isDisabled(), false)
      }
      // O aviso do tempo só some quando a pessoa responde.
      await abrir('tempo-aviso')
      await page
        .getByRole('button', {
          name: faixa === 'faisca' ? 'Terminar o que estou fazendo' : 'Certo',
        })
        .click()
      await page.getByText(/Faltam 5 minutos/).waitFor({ state: 'detached' })

      // A internet cai e volta com a página aberta.
      await abrir('sem-internet')
      const aviso = page.getByText(faixa === 'faisca' ? 'A internet sumiu' : 'Sem internet agora')
      const pagina = page.getByRole('heading', { name: 'Página de exemplo' })
      assert.equal(await aviso.count(), 0)
      await page.context().setOffline(true)
      await aviso.waitFor()
      assert.equal(await pagina.isVisible(), faixa !== 'faisca')
      for (const [largura, altura] of TAMANHOS) {
        await page.setViewportSize({ width: largura, height: altura })
        await conferir(`${faixa} sem-internet ${largura}`, largura)
        await page.screenshot({ path: join(artifacts, `${faixa}-sem-internet-${largura}.png`) })
      }
      await page.context().setOffline(false)
      await aviso.waitFor({ state: 'detached' })
      assert.equal(await pagina.isVisible(), true)
    }
    if (!process.env.TELA && faixas.includes('explorador')) {
      // O presente do aniversário abre a faixa nova.
      await page.goto(`${origin}/?faixa=explorador#aniversario`)
      await page.getByRole('button', { name: 'Abrir o presente' }).click()
      await page.getByRole('heading', { name: 'Agora você é Explorador!' }).waitFor()
      await conferir('explorador presente-aberto 1440', 1440)
      await page.screenshot({ path: join(artifacts, 'explorador-presente-aberto-1440.png') })
    }
    assert.deepEqual(falhas, [])
  },
)
console.log(`Festas, janelas e avisos conferidos no navegador: ${faixas.join(', ')}.`)
