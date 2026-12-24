import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Mural, Clube e Recados do Explorador no Chromium (24/12/2026): cada tela e janela aparece, as
 * imagens existem, nada passa da largura, os botões têm 44 px e há no máximo um botão amarelo por
 * tela. `--fotos` guarda tudo em `.cache/fase1-familias/explorador-convivio/`; `--so=clube` roda só
 * uma tela.
 */
const fotos = process.argv.includes('--fotos')
const so = process.argv.find((a) => a.startsWith('--so='))?.slice(5)
const LARGURAS = [1280, 768, 390]

const botao = (p, name) => p.getByRole('button', { name, exact: true })
const abrirJogo = (nome) => (p) => botao(p, nome).click()
const depois =
  (...passos) =>
  async (p) => {
    for (const passo of passos) await passo(p)
  }
const tocar = (nome) => (p) => botao(p, nome).click()
const opcao = (nome) => (p) => p.locator('label', { hasText: nome }).first().click()
const esperar = (texto) => (p) => p.getByText(texto).first().waitFor()
const abrirConversa = tocar('Meu peixe não para de pular!')

/** Cada roteiro: [tela, cena, nome da foto, toques]. */
const ROTEIROS = [
  ['mural', 'cheia', 'Mural', esperar('O sapo feliz')],
  ['mural', 'vazia', 'MuralVazio', esperar('O Mural está esperando o primeiro jogo.')],
  ['mural', 'falha', 'MuralFalha', esperar('Os jogos não vieram agora.')],
  ['mural-fechado', 'cheia', 'MuralFechado'],
  ['mural', 'cheia', 'MuralJogo', depois(abrirJogo('O sapo feliz'), esperar('Diga o que achou'))],
  [
    'mural',
    'cheia',
    'MuralVersao',
    depois(abrirJogo('O sapo feliz'), tocar('Fazer a minha versão')),
  ],
  [
    'mural',
    'cheia',
    'MuralIncomodou',
    depois(abrirJogo('O sapo feliz'), tocar('Algo me incomodou')),
  ],
  [
    'mural',
    'cheia',
    'MuralAvisado',
    depois(
      abrirJogo('O sapo feliz'),
      tocar('Algo me incomodou'),
      opcao('Me deu medo'),
      tocar('Avisar a equipe'),
      esperar('Obrigado por avisar.'),
    ),
  ],
  ['mural', 'cheia', 'MuralCartao', depois(abrirJogo('Gato na praia'), tocar('Fazer o cartão'))],
  ['mural', 'cheia', 'MuralMostrar', tocar('Mostrar uma criação')],
  [
    'mural',
    'cheia',
    'MuralCombinar',
    depois(tocar('Mostrar uma criação'), tocar('O robô e o foguete'), tocar('Continuar')),
  ],
  [
    'mural',
    'cheia',
    'MuralPedido',
    depois(
      tocar('Mostrar uma criação'),
      tocar('O robô e o foguete'),
      tocar('Continuar'),
      tocar('Está combinado'),
      esperar('Pedido enviado!'),
    ),
  ],
  ['pedidos', 'cheia', 'MuralPedidos'],
  ['pedidos', 'falha', 'MuralPedidosFalha'],
  ['avisos', 'cheia', 'MuralAvisos', esperar('Saiu do Mural')],
  [
    'avisos',
    'cheia',
    'MuralRevisao',
    depois(esperar('Saiu do Mural'), tocar('Pedir para olhar de novo')),
  ],
  ['clube', 'cheia', 'Clube', esperar('Meu peixe não para de pular!')],
  ['clube', 'vazia', 'ClubeVazio', esperar('Ninguém começou ainda.')],
  [
    'clube',
    'cheia',
    'ClubeCombinados',
    depois(esperar('Meu peixe não para de pular!'), tocar('Combinados')),
  ],
  ['clube', 'cheia', 'ClubeConversa', depois(abrirConversa, esperar('Eu também! Coloquei'))],
  [
    'clube',
    'cheia',
    'ClubeMenu',
    depois(abrirConversa, tocar('Opções da mensagem de Téo'), esperar('Avisar a equipe')),
  ],
  [
    'clube',
    'cheia',
    'ClubeNova',
    depois(esperar('Meu peixe não para de pular!'), tocar('Mostrar um jogo')),
  ],
  ['clube-fechado', 'cheia', 'ClubeFechado'],
  ['clube-desligado', 'cheia', 'ClubeDesligado'],
  ['recados', 'cheia', 'Recados'],
  ['recados', 'vazia', 'RecadosVazio'],
  ['recados', 'falha', 'RecadosFalha'],
  ['recados', 'guardado', 'PedidoGuardado', esperar('Meu robô não anda')],
  ['recado', 'cheia', 'RecadoAberto', esperar('Testei! Ele passou do foguete.')],
  ['recado', 'cheia', 'RecadoEscrever', tocar('Escrever')],
  ['ajuda', 'cheia', 'PedirAjuda', opcao('Meu jogo')],
  [
    'ajuda',
    'cheia',
    'PedidoFoi',
    depois(opcao('Meu jogo'), tocar('Enviar'), esperar('Seu pedido foi!')),
  ],
  ['incomodo', 'cheia', 'ContarIncomodo', opcao('Algo que vi aqui')],
  [
    'incomodo',
    'cheia',
    'ContarFoi',
    depois(
      opcao('Algo que vi aqui'),
      tocar('Contar para a equipe'),
      esperar('Obrigado por contar.'),
    ),
  ],
  ['incomodo', 'cheia', 'ChamarAdulto', tocar('Chamar um adulto agora')],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-convivio-browser.tsx',
    artifacts: 'explorador-convivio',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    const falhas = []
    page.setDefaultTimeout(8000)
    for (const [tela, cena, nome, toques] of ROTEIROS) {
      if (so && tela !== so) continue
      for (const largura of LARGURAS) {
        try {
          await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
          await page.goto(`${origin}/?tela=${tela}&cena=${cena}`)
          await page.locator('[data-tela] h1').first().waitFor()
          if (toques) await toques(page)
          await page.waitForTimeout(250)
          const medida = await page.evaluate(() => {
            // Com uma janela aberta, só ela conta: a página de trás está coberta.
            const janelas = [...document.querySelectorAll('[role="dialog"]')]
            const caixa = janelas.at(-1) ?? document.querySelector('[data-tela]')
            const visivel = (el) => {
              const r = el.getBoundingClientRect()
              return r.width > 0 && r.height > 0 && !el.closest('.sr-only, [aria-hidden="true"]')
            }
            const nomeDe = (el) =>
              `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent).slice(0, 40)}`
            const passa = [...caixa.querySelectorAll('*')]
              .filter(visivel)
              .find((el) => !el.closest('svg') && el.getBoundingClientRect().right > innerWidth + 1)
            return {
              sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              passa: passa ? nomeDe(passa) : null,
              quebradas: [...document.images]
                .filter((i) => i.complete && i.naturalWidth === 0)
                .map((i) => i.src),
              pequenos: [...caixa.querySelectorAll('button, a')]
                .filter(visivel)
                // O nome do jogo é o alvo do cartão inteiro (o `::after` cobre o cartão).
                .filter((el) => !el.closest('h3'))
                .filter((el) => el.getBoundingClientRect().height < 43.5)
                .map(nomeDe),
              amarelos: [...caixa.querySelectorAll('.fx-botao')].filter(
                (el) =>
                  visivel(el) &&
                  !el.classList.contains('fx-botao--branco') &&
                  getComputedStyle(el).backgroundColor === 'rgb(255, 191, 46)',
              ).length,
            }
          })
          assert.ok(medida.sobra <= 0, `passa ${medida.sobra}px da largura`)
          assert.equal(medida.passa, null, 'um elemento passa da largura')
          assert.deepEqual(medida.quebradas, [], 'imagem quebrada')
          assert.deepEqual(medida.pequenos, [], 'botão com menos de 44 px')
          assert.ok(medida.amarelos <= 1, `${medida.amarelos} botões amarelos`)
        } catch (error) {
          falhas.push(
            `${nome}/${largura}: ${String(error?.message ?? error)
              .split('\n')
              .slice(0, 6)
              .join(' ')}`,
          )
        }
        if (fotos) await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`) })
      }
    }
    assert.deepEqual(falhas, [])
  },
)
console.log('Mural, Clube e Recados do Explorador conferidos no navegador.')
