import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Os momentos do Explorador no Chromium (proposta de 24/12/2026): a entrada (de todas as faixas), as
 * festas, o tempo de uso, a página chegando, a que não abriu e a troca de criança. Confere que nada
 * passa da largura, que não há imagem quebrada, um só botão amarelo e alvos de 44px. `--fotos`
 * guarda cada tela em `.cache/fase1-familias/explorador-momentos/`.
 */
const fotos = process.argv.includes('--fotos')
const TELAS = [
  'quem',
  'codigo',
  'ajuda',
  'aniversario',
  'faixa',
  'trilha',
  'alem',
  'ferramenta',
  'curso',
  'conquista',
  'tempo-aviso',
  'tempo-fim',
  'nao-abriu',
  'nao-existe',
  'versao-nova',
  'outra-crianca',
  'chegando-inicio',
  'chegando-criar',
  'chegando-mural',
  'chegando-aula',
  'chegando-outra',
]
const LARGURAS = [1440, 820, 390]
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
    entry: 'tests/fixtures/explorador-momentos-browser.tsx',
    artifacts: 'explorador-momentos',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, url, send) => {
      if (url.pathname.startsWith('/api/usage')) return send(tempo, 200)
      if (url.pathname === '/api/study/device')
        return send({ profiles: [perfil(1, 'Lia'), perfil(2, 'Theo')] }, 200)
      if (url.pathname.endsWith('/redeem'))
        return send({ error: { code: 'STUDY_ACCESS_REQUIRED' } }, 403)
      if (url.pathname.endsWith('/enter'))
        return send({ error: { code: 'STUDY_PIN_INVALID' } }, 403)
      return send({ ok: true }, 200)
    },
  },
  async ({ page, origin, artifacts }) => {
    // O aviso do tempo aparece uma vez por dia em cada aba: cada tela da prova começa do zero.
    await page.addInitScript(() => sessionStorage.clear())
    const foto = async (nome) => {
      if (!fotos) return
      await page.waitForTimeout(400)
      await page.screenshot({ path: join(artifacts, `${nome}.png`) })
    }
    const conferir = async (nome) => {
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.getAttribute('src')?.slice(0, 80)),
        amarelos: document.querySelectorAll('.fx-botao--amarelo').length,
        pequenos: [...document.querySelectorAll('button, a.fx-botao, nav a')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44)
          })
          .map((el) => (el.getAttribute('aria-label') ?? el.textContent)?.trim().slice(0, 40)),
        texto: document.body.textContent ?? '',
      }))
      assert.ok(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      assert.deepEqual(medida.quebradas, [], `${nome}: imagem quebrada`)
      assert.ok(medida.amarelos <= 1, `${nome}: ${medida.amarelos} botões amarelos`)
      assert.deepEqual(medida.pequenos, [], `${nome}: alvo menor que 44px`)
      assert.ok(!medida.texto.includes('—'), `${nome}: travessão na tela`)
      await foto(nome)
    }
    const abrir = async (tela, largura) => {
      tempo =
        tela === 'tempo-aviso'
          ? { ...TEMPO, blocked: false, warn: true, remainingSeconds: 290 }
          : TEMPO
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?tela=${tela}`)
      await page.locator(`[data-tela="${tela}"]`).waitFor({ state: 'attached' })
      await page.waitForLoadState('networkidle')
    }
    for (const tela of TELAS)
      for (const largura of LARGURAS) {
        await abrir(tela, largura)
        if (tela === 'tempo-aviso') await page.getByText('Faltam 5 minutos.').waitFor()
        await conferir(`${tela}-${largura}`)
      }

    for (const largura of LARGURAS) {
      // O número secreto: o teclado da tela, o número recusado e a volta com o campo vazio.
      await abrir('quem', largura)
      await page.getByRole('button', { name: /Lia/ }).click()
      for (const tecla of ['1', '2', '3']) await page.getByRole('button', { name: tecla }).click()
      assert.equal(await page.getByRole('button', { name: 'Entrar' }).isDisabled(), true)
      await conferir(`numero-${largura}`)
      await page.keyboard.press('4')
      await page.getByRole('button', { name: 'Entrar' }).click()
      await page.getByRole('heading', { name: 'Não foi esse número.' }).waitFor()
      await conferir(`numero-errado-${largura}`)
      await page.keyboard.press('Enter')
      assert.equal(await page.getByRole('textbox', { name: 'Seu número secreto' }).inputValue(), '')

      // O código colado com o hífen: o erro fica nas casas e o que foi digitado não se perde.
      await abrir('codigo', largura)
      await page.getByRole('textbox', { name: 'Código de acesso' }).fill('abcde-fghjk')
      await conferir(`codigo-cheio-${largura}`)
      await page.getByRole('button', { name: 'Entrar' }).click()
      await page.getByRole('heading', { name: 'Esse código não abriu.' }).waitFor()
      assert.equal(
        await page.getByRole('textbox', { name: 'Código de acesso' }).inputValue(),
        'ABCDE-FGHJK',
      )
      await conferir(`codigo-errado-${largura}`)
    }

    // O presente do aniversário abre a faixa nova, e o aviso do tempo some no "Certo".
    await abrir('aniversario', 1440)
    await page.getByRole('button', { name: 'Abrir o presente' }).click()
    await page.getByRole('heading', { name: 'Agora você é Explorador!' }).waitFor()
    await conferir('presente-aberto')
    await abrir('tempo-aviso', 1440)
    await page.getByRole('button', { name: 'Certo' }).click()
    await page.getByText('Faltam 5 minutos.').waitFor({ state: 'detached' })

    // A internet cai e volta com a página aberta.
    await abrir('sem-internet', 1440)
    assert.equal(await page.getByText('Sem internet agora.').count(), 0)
    await page.context().setOffline(true)
    await page.getByText('Sem internet agora.').waitFor()
    await conferir('sem-internet-1440')
    await page.context().setOffline(false)
    await page.getByText('Sem internet agora.').waitFor({ state: 'detached' })
  },
)
console.log('Entrada, festas, tempo de uso e estados do Explorador conferidos no navegador.')
