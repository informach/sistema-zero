import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Criar e as quatro galerias do Explorador no Chromium (24/12/2026): cada tela aparece, as imagens
 * existem, nada passa da largura, os botões têm 44 px e há no máximo um botão amarelo. Os toques
 * levam às janelas. `--fotos` guarda cada tela em `.cache/fase1-familias/explorador-criar/`;
 * `--so=criar,porta` roda só essas telas; `--so=EstudioCelular`, só essa foto.
 */
const fotos = process.argv.includes('--fotos')
const so = process.argv
  .find((a) => a.startsWith('--so='))
  ?.slice(5)
  .split(',')
const LARGURAS = [1280, 768, 390]

const botao = (page, name, exact = true) => page.getByRole('button', { name, exact })
/** Cada roteiro: [tela, cena, nome da foto, toques, larguras]. */
const ROTEIROS = [
  ['estudio', 'cheia', 'Estudio', null, LARGURAS],
  ['estudio', 'vazia', 'EstudioVazio', null, LARGURAS],
  ['estudio', 'cheia', 'EstudioOpcoes', async (p) => p.locator('.xg-mais').first().click()],
  [
    'estudio',
    'cheia',
    'EstudioCaixa',
    async (p) => botao(p, 'Ver e trazer de volta').click(),
    LARGURAS,
  ],
  [
    'estudio',
    'cheia',
    'EstudioCelular',
    async (p) => {
      // No celular o jogo abre para jogar; mudar os blocos fica para a tela maior.
      await botao(p, /^Continuar/).click()
      await botao(p, 'Jogar').waitFor()
      await p.getByText('abra no computador ou no tablet').waitFor()
    },
    [390],
  ],
  ['estudio', 'cheia', 'EstudioOnde', async (p) => botao(p, 'Começar do zero').click(), LARGURAS],
  [
    'estudio',
    'cheia',
    'EstudioTipos',
    async (p) => {
      await botao(p, 'Começar do zero').click()
      await botao(p, 'Outro jogo', false).click()
    },
  ],
  [
    'estudio',
    'cheia',
    'EstudioNomeNovo',
    async (p) => {
      await botao(p, 'Começar do zero').click()
      await botao(p, 'No palco', false).click()
      await p.getByRole('dialog').waitFor()
    },
    LARGURAS,
  ],
  [
    'estudio',
    'cheia',
    'EstudioProntos',
    async (p) => botao(p, 'Mudar um pronto').click(),
    LARGURAS,
  ],
  [
    'estudio',
    'cheia',
    'EstudioTrazer',
    async (p) => botao(p, 'Tem um jogo num arquivo?', false).click(),
  ],
  ['pinta', 'cheia', 'Pinta', null, LARGURAS],
  ['pinta', 'vazia', 'PintaVazio', null, LARGURAS],
  ['pinta', 'falha', 'PintaFalha', null, LARGURAS],
  ['pinta', 'sumiu', 'PintaSumiu', null, LARGURAS],
  ['pinta', 'missao', 'PintaMissao', null, LARGURAS],
  ['pinta', 'cheia', 'PintaOpcoes', async (p) => p.locator('.xg-mais').first().click(), LARGURAS],
  [
    'pinta',
    'cheia',
    'PintaNome',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Mudar o nome', false).click()
    },
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaNomeJaTem',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Mudar o nome', false).click()
      await p.locator('.xg-campo > input').fill('gato  LARANJA')
      await botao(p, 'Guardar o nome').click()
      await p.getByRole('alert').first().waitFor()
    },
  ],
  [
    'pinta',
    'cheia',
    'PintaTirei',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Tirar daqui', false).click()
      await p.locator('.xg-aviso').waitFor()
    },
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaCaixa',
    async (p) => {
      await botao(p, 'Ver e trazer de volta').click()
      await botao(p, 'Trazer de volta', false).first().waitFor()
    },
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaUsado',
    async (p) => {
      await botao(p, 'Opções de Peças da fase').click()
      await botao(p, 'Tirar daqui', false).click()
      await p.getByText('Este desenho está numa fase sua.').waitFor()
    },
  ],
  [
    'pinta',
    'cheia',
    'PintaLevou',
    async (p) => {
      await botao(p, 'Usar num jogo').first().click()
      await p.getByText('Pronto! Ele já está no Estúdio.').waitFor()
    },
  ],
  [
    'pinta',
    'cheia',
    'PintaOque',
    async (p) => botao(p, 'Quer fazer o chão ou uma fase?', false).click(),
    LARGURAS,
  ],
  ['pinta', 'cheia', 'PintaJeito', async (p) => botao(p, 'Um personagem').click(), LARGURAS],
  [
    'pinta',
    'cheia',
    'PintaTamanho',
    async (p) => {
      await botao(p, 'Um personagem').click()
      await botao(p, 'Escolher: Com quadradinhos').click()
      await botao(p, 'Do meu tamanho', false).waitFor()
    },
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaMedida',
    async (p) => {
      await botao(p, 'Um personagem').click()
      await botao(p, 'Escolher: Com quadradinhos').click()
      await botao(p, 'Do meu tamanho', false).click()
      await botao(p, 'Aumentar Largura').click()
    },
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaPecas',
    async (p) => {
      await botao(p, 'Quer fazer o chão ou uma fase?', false).click()
      await botao(p, 'Uma fase', false).click()
    },
    LARGURAS,
  ],
  ['pinta', 'cheia', 'PintaModelos', async (p) => botao(p, 'Mudar um pronto').click(), LARGURAS],
  [
    'pinta',
    'cheia',
    'PintaNomeNovo',
    async (p) => {
      await botao(p, 'Um personagem').click()
      await botao(p, 'Escolher: Com formas').click()
      await p.getByRole('dialog').waitFor()
    },
    LARGURAS,
  ],
  ...[
    ['naocriou', 'PintaNaoCriou', 'Não deu para criar o desenho agora.'],
    ['cheio', 'PintaCheio', 'Seu espaço está cheio.'],
  ].map(([cena, foto, frase]) => [
    'pinta',
    cena,
    foto,
    async (p) => {
      await botao(p, 'Um personagem').click()
      await botao(p, 'Escolher: Com formas').click()
      await botao(p, 'Começar a desenhar').click()
      await p.getByText(frase).waitFor()
    },
  ]),
  [
    'pinta',
    'muitos',
    'PintaSemBusca',
    async (p) => {
      await p.getByRole('searchbox').fill('girafa')
      await botao(p, 'Ver todos').waitFor()
    },
    LARGURAS,
  ],
  ['criar', 'cheia', 'Criar', null, LARGURAS],
  ['criar', 'vazia', 'CriarPrimeira', null, LARGURAS],
  ['criar', 'fechada', 'CriarFechada', null, LARGURAS],
  ['criar', 'falha', 'CriarFalha'],
  ['criar', 'algumas', 'CriarAlgumas'],
  [
    'criar',
    'cheia',
    'CriarOpcoes',
    async (p) => p.locator('article button').nth(1).click(),
    LARGURAS,
  ],
  ['porta', 'fechada', 'FerramentaFechada', null, LARGURAS],
  [
    'porta',
    'fechada',
    'FerramentaMostrar',
    async (p) => botao(p, 'Mostrar para um adulto').click(),
  ],
  ['porta', 'guardada', 'FerramentaGuardada'],
  ['porta', 'faixa', 'FerramentaFaixa', null, LARGURAS],
  ['porta', 'naoabriu', 'FerramentaNaoAbriu', null, LARGURAS],
  ['porta', 'pensa', 'PensaNaoAbriu'],
  ['porta', 'semblocos', 'EstudioSemBlocos'],
  ['pensa', 'cheia', 'Pensa', async (p) => p.locator('.xg-cena').first().waitFor(), LARGURAS],
  ['pensa', 'vazia', 'PensaVazio', null, LARGURAS],
  ['pensa', 'falha', 'PensaFalha'],
  ['pensa', 'sumiu', 'PensaSumiu'],
  ['pensa', 'cheia', 'PensaProntas', async (p) => botao(p, 'Mudar uma pronta').click(), LARGURAS],
  [
    'pensa',
    'pronta',
    'PensaPronta',
    async (p) => {
      await p.locator('.xg-quadros .xg-cena').nth(2).waitFor()
      await botao(p, 'Continuar Festa dos peixes').click()
      await botao(p, 'Fazer no Estúdio').waitFor()
    },
    LARGURAS,
  ],
  [
    'pensa',
    'cheia',
    'PensaOpcoes',
    async (p) => {
      await p.locator('.xg-tira .xg-cena').first().waitFor()
      await p.locator('.xg-mais').first().click()
    },
    LARGURAS,
  ],
  [
    'pensa',
    'cheia',
    'PensaFaltaUm',
    async (p) => {
      await p.locator('.xg-tira .xg-cena').first().waitFor()
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Fazer no Estúdio', false).click()
    },
  ],
  [
    'pensa',
    'cheia',
    'PensaNome',
    async (p) => {
      await p.locator('.xg-tira .xg-cena').first().waitFor()
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Mudar o nome', false).click()
    },
  ],
  [
    'pensa',
    'cheia',
    'PensaTirei',
    async (p) => {
      await p.locator('.xg-mais').nth(1).click()
      await botao(p, 'Tirar daqui', false).click()
      await p.locator('.xg-aviso').waitFor()
    },
  ],
  ['pensa', 'cheia', 'PensaCaixa', async (p) => botao(p, 'Ver e trazer de volta').click()],
  [
    'pensa',
    'cheia',
    'PensaTrazer',
    async (p) => botao(p, 'Tem uma ideia num arquivo?', false).click(),
    LARGURAS,
  ],
  [
    'pensa',
    'cheia',
    'PensaNaoTrouxe',
    async (p) => {
      await botao(p, 'Tem uma ideia num arquivo?', false).click()
      await p
        .getByLabel('Arquivo da ideia')
        .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
      await botao(p, 'Escolher outro').waitFor()
    },
  ],
  [
    'pensa',
    'naocriou',
    'PensaNaoCriou',
    async (p) => {
      await botao(p, 'Do começo').click()
      await p.getByText('Não deu para criar a ideia agora.').waitFor()
    },
  ],
  ['pensa', 'planos', 'PensaPlanos', null, LARGURAS],
  [
    'pensa',
    'planos',
    'PensaCodigoNao',
    async (p) => {
      await p.getByLabel('Escreva o código que o amigo passou').fill('ABD 123')
      await botao(p, 'Entrar').click()
      await p.getByText('Esse código não abre nenhum jogo.').waitFor()
    },
  ],
  ['pensa', 'desligado', 'PensaDesligado', async (p) => botao(p, 'Começar').click()],
  ['molda', 'cheia', 'Molda', null, LARGURAS],
  ['molda', 'vazia', 'MoldaVazio', null, LARGURAS],
  ['molda', 'falha', 'MoldaFalha'],
  ['molda', 'sumiu', 'MoldaSumiu'],
  [
    'molda',
    'guardadas',
    'MoldaRecuperar',
    async (p) => p.getByText('Estas criações continuam guardadas.').waitFor(),
  ],
  ['molda', 'versao', 'MoldaVersaoNova', async (p) => p.getByText('O Molda mudou!').waitFor()],
  [
    'molda',
    'cheia',
    'MoldaSem3D',
    async (p) => {
      await p.evaluate(() => sessionStorage.setItem('sem3d', '1'))
      await p.reload()
      await p.getByText('Este computador não abre o 3D.').waitFor()
      await p.evaluate(() => sessionStorage.removeItem('sem3d'))
    },
  ],
  ['molda', 'cheia', 'MoldaOpcoes', async (p) => p.locator('.xg-mais').first().click(), LARGURAS],
  [
    'molda',
    'cheia',
    'MoldaNoJogo',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Usar num jogo', false).click()
      await botao(p, 'Abrir o Estúdio').waitFor()
    },
  ],
  [
    'molda',
    'cheia',
    'MoldaNome',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Mudar o nome', false).click()
    },
  ],
  [
    'molda',
    'cheia',
    'MoldaTirei',
    async (p) => {
      await p.locator('.xg-mais').first().click()
      await botao(p, 'Tirar daqui', false).click()
      await p.locator('.xg-aviso').waitFor()
    },
  ],
  ['molda', 'cheia', 'MoldaCaixa', async (p) => botao(p, 'Ver e trazer de volta').click()],
  ['molda', 'cheia', 'MoldaOque', async (p) => botao(p, 'Começar do zero').click(), LARGURAS],
  [
    'molda',
    'cheia',
    'MoldaTextura',
    async (p) => {
      await botao(p, 'Começar do zero').click()
      await botao(p, 'Uma pintura', false).click()
    },
    LARGURAS,
  ],
  [
    'molda',
    'cheia',
    'MoldaCeu',
    async (p) => {
      await botao(p, 'Começar do zero').click()
      await botao(p, 'Um céu', false).click()
    },
    LARGURAS,
  ],
  ['molda', 'cheia', 'MoldaModelos', async (p) => botao(p, 'Mudar um pronto').click(), LARGURAS],
  [
    'molda',
    'cheia',
    'MoldaNomeNovo',
    async (p) => {
      await botao(p, 'Mudar um pronto').click()
      await botao(p, 'Usar este: Casa').click()
      await p.getByRole('dialog').waitFor()
    },
    LARGURAS,
  ],
  [
    'molda',
    'naocriou',
    'MoldaNaoCriou',
    async (p) => {
      await botao(p, 'Começar do zero').click()
      await botao(p, 'Um modelo', false).click()
      await botao(p, 'Começar a montar').click()
      await p.getByText('Não deu para criar o modelo agora.').waitFor()
    },
  ],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-criar-browser.tsx',
    artifacts: 'explorador-criar',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    // "Este computador não abre o 3D": o navegador de verdade responde que não tem o contexto.
    await page.addInitScript(() => {
      if (sessionStorage.getItem('sem3d') !== '1') return
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
        return tipo === 'webgl2' ? null : original.call(this, tipo, ...resto)
      }
    })
    const falhas = []
    for (const [tela, cena, nome, toques, larguras = [1280, 390]] of ROTEIROS) {
      if (so && !so.includes(tela) && !so.includes(nome)) continue
      for (const largura of larguras) {
        const onde = `${nome}/${largura}`
        try {
          await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
          await page.goto(`${origin}/?tela=${tela}&cena=${cena}`)
          await page.locator('[data-tela] h1, [data-tela] h2').first().waitFor()
          if (toques) await toques(page)
          await page.waitForTimeout(250)
          const medida = await page.evaluate(() => {
            const caixa =
              document.querySelector('.xg-janela__caixa') ??
              document.querySelector('.xg') ??
              document
            const visivel = (el) => {
              const r = el.getBoundingClientRect()
              return r.width > 0 && r.height > 0
            }
            const passa = [...document.querySelectorAll('.xg *, .xg-janela *')]
              .filter(visivel)
              .find((el) => {
                if (el.closest('svg, .xg-figura, .xg-desenho, [aria-hidden="true"], .sr-only'))
                  return false
                return el.getBoundingClientRect().right > innerWidth + 1
              })
            return {
              sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              passa: passa ? `${passa.tagName}.${passa.className}` : null,
              quebradas: [...document.images]
                .filter((i) => i.complete && i.naturalWidth === 0)
                .map((i) => i.src),
              pequenos: [...document.querySelectorAll('.xg button, .xg a, .xg-janela button')]
                .filter(visivel)
                .filter((el) => el.getBoundingClientRect().height < 43.5)
                .map((el) => el.getAttribute('aria-label') ?? el.textContent),
              // O aviso preso embaixo ("Trazer de volta") é passageiro e fica fora da conta.
              amarelos: [...caixa.querySelectorAll('.fx-botao--amarelo')].filter(
                (el) => visivel(el) && !el.closest('.xg-aviso'),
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
            `${onde}: ${String(error?.message ?? error)
              .split('\n')
              .slice(0, 4)
              .join(' ')}`,
          )
        }
        if (fotos) {
          // A ferramenta rola por dentro: a foto pega a página inteira esticando a janela.
          const alto = await page
            .evaluate(() =>
              document.querySelector('.xg-janela, .xg-cheia')
                ? 0
                : Math.max(
                    ...[...document.querySelectorAll('.xg')].map((e) => e.scrollHeight + 120),
                    0,
                  ),
            )
            .catch(() => 0)
          if (alto > 900)
            await page.setViewportSize({ width: largura, height: Math.min(alto, 4200) })
          await page.waitForTimeout(150)
          await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`) })
        }
      }
    }
    assert.deepEqual(falhas, [])
  },
)
console.log('Criar e as galerias do Explorador conferidos no navegador.')
