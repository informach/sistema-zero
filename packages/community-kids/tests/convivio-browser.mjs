import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O Mural da Faísca e do Explorador, e o Clube e os Recados do Explorador, no Chromium: cada tela e
 * janela aparece, as imagens existem, nada passa da largura, os botões têm 44 px e há no máximo um
 * botão amarelo por tela. `--fotos` guarda tudo em `.cache/fase1-familias/convivio/`; `--so=clube`
 * roda só uma tela e `--faixa=faisca` só uma faixa.
 */
const fotos = process.argv.includes('--fotos')
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const so = valor('so')
const soFaixa = valor('faixa')
const LARGURAS = [1280, 768, 390]

const botao = (p, name) => p.getByRole('button', { name, exact: true })
const tocar = (nome) => (p) => botao(p, nome).click()
const abrirJogo = (nome) => tocar(`Abrir ${nome}`)
const depois =
  (...passos) =>
  async (p) => {
    for (const passo of passos) await passo(p)
  }
const opcao = (nome) => (p) => p.locator('label', { hasText: nome }).first().click()
const esperar = (texto) => (p) => p.getByText(texto).first().waitFor()
const abrirConversa = tocar('Meu peixe não para de pular!')

const mostrar = (convite, ...resto) =>
  depois(tocar(convite), tocar('O robô e o foguete'), tocar('Continuar'), ...resto)

/** Cada roteiro: [tela, cena, nome da foto, toques]. O Mural das duas faixas menores. */
const MURAL = ({ convite, vazio, falha, motivo, avisar, obrigado }) => [
  ['mural', 'cheia', 'Mural', esperar('O sapo feliz')],
  ['mural', 'vazia', 'MuralVazio', esperar(vazio)],
  ['mural', 'falha', 'MuralNao', esperar(falha)],
  ['mural-fechado', 'cheia', 'MuralFechado'],
  ['mural', 'cheia', 'MuralJogo', depois(abrirJogo('O sapo feliz'), esperar('Algo me incomodou'))],
  [
    'mural',
    'cheia',
    'MuralIncomodou',
    depois(abrirJogo('O sapo feliz'), tocar('Algo me incomodou'), tocar(motivo)),
  ],
  [
    'mural',
    'cheia',
    'MuralIncomodouFoi',
    depois(
      abrirJogo('O sapo feliz'),
      tocar('Algo me incomodou'),
      tocar(motivo),
      tocar(avisar),
      esperar(obrigado),
    ),
  ],
  ['mural', 'cheia', 'MuralCartao', depois(abrirJogo('Gato na praia'), tocar('Fazer o cartão'))],
  ['mural', 'cheia', 'MostrarEscolher', depois(tocar(convite), tocar('O robô e o foguete'))],
  ['mural', 'cheia', 'MostrarCombinar', mostrar(convite)],
  [
    'mural',
    'cheia',
    'MostrarPedido',
    mostrar(convite, tocar('Está combinado'), esperar('Pedido enviado!')),
  ],
  ['pedidos', 'cheia', 'PedidosTodos'],
  ['pedidos', 'vazia', 'PedidosVazio'],
  ['pedidos', 'falha', 'PedidosNao'],
  ['avisos', 'cheia', 'MuralAvisos', esperar('Saiu do Mural')],
  ['avisos', 'vazia', 'MuralAvisosVazio', esperar('Nenhum aviso por aqui')],
  [
    'avisos',
    'cheia',
    'MuralRevisao',
    depois(esperar('Saiu do Mural'), tocar('Pedir para olhar de novo')),
  ],
  ['perfil', 'cheia', 'PerfilPublico'],
  ['perfil', 'vazia', 'PerfilPublicoVazio'],
  ['perfil-fechado', 'cheia', 'PerfilPublicoFechado'],
  ['clube-fechado', 'cheia', 'ClubeFechado'],
  ['clube-desligado', 'cheia', 'ClubeDesligado'],
]
const ROTEIROS = {
  faisca: MURAL({
    convite: 'Mostrar o meu',
    vazio: 'Os jogos vão aparecer aqui',
    falha: 'O Mural não veio agora',
    motivo: 'Outra criança',
    avisar: 'Enviar',
    obrigado: 'Você fez bem em contar',
  }),
  explorador: [
    ...MURAL({
      convite: 'Mostrar uma criação',
      vazio: 'O Mural está esperando o primeiro jogo',
      falha: 'Os jogos não vieram agora',
      motivo: 'Me deu medo',
      avisar: 'Avisar a equipe',
      obrigado: 'Obrigado por avisar',
    }),
    [
      'mural',
      'cheia',
      'MuralVersao',
      depois(abrirJogo('O sapo feliz'), tocar('Fazer a minha versão')),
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
      'ClubeNova',
      depois(esperar('Meu peixe não para de pular!'), tocar('Mostrar um jogo')),
    ],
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
  ],
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/convivio-browser.tsx',
    artifacts: 'convivio',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    const falhas = []
    page.setDefaultTimeout(8000)
    const roteiros = Object.entries(ROTEIROS)
      .filter(([faixa]) => !soFaixa || faixa === soFaixa)
      .flatMap(([faixa, lista]) => lista.map((roteiro) => [faixa, ...roteiro]))
    for (const [faixa, tela, cena, nome, toques] of roteiros) {
      if (so && tela !== so) continue
      for (const largura of LARGURAS) {
        try {
          await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
          await page.goto(`${origin}/?faixa=${faixa}&tela=${tela}&cena=${cena}`)
          await page.locator('[data-tela] h1').first().waitFor()
          if (toques) await toques(page)
          await page.waitForTimeout(250)
          const medida = await page.evaluate(() => {
            // Com uma janela aberta, só ela conta: a página de trás está coberta.
            const janelas = [...document.querySelectorAll('[role="dialog"], dialog[open]')]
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
                // O título da conversa é o alvo da linha inteira (o `::after` cobre a linha).
                .filter((el) => !el.closest('h3'))
                .filter((el) => el.getBoundingClientRect().height < 43.5)
                .map(nomeDe),
              amarelos: [
                ...caixa.querySelectorAll('.kz-botao--seguir, .fx-botao:not(.fx-botao--branco)'),
              ].filter(
                (el) => visivel(el) && getComputedStyle(el).backgroundColor === 'rgb(255, 191, 46)',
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
            `${faixa}/${nome}/${largura}: ${String(error?.message ?? error)
              .split('\n')
              .slice(0, 6)
              .join(' ')}`,
          )
        }
        if (fotos)
          await page.screenshot({ path: join(artifacts, `${faixa}-${nome}-${largura}.png`) })
      }
    }
    assert.deepEqual(falhas, [])
  },
)
console.log('O Mural das duas faixas menores, o Clube e os Recados conferidos no navegador.')
