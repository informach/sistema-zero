import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O Mural, os Recados e a ajuda nas sete faixas, o Clube do Explorador em diante e a Comunidade do
 * Construtor em diante, no Chromium: cada tela e janela aparece, as imagens existem, nada passa da largura, os botões têm
 * 44 px e há no máximo um botão amarelo por tela. `--fotos` guarda tudo em
 * `.cache/fase1-familias/convivio/`; `--so=clube` roda só uma tela e `--faixa=faisca` só uma faixa.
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
const esperar = (texto) => (p) => p.getByText(texto).first().waitFor()
// O nome do botão leva junto quem começou, do Construtor em diante.
const abrirConversa = (p) =>
  p
    .getByRole('button', { name: /Meu peixe não para de pular!/ })
    .first()
    .click()

const mostrar = (convite, ...resto) =>
  depois(tocar(convite), tocar('O robô e o foguete'), tocar('Continuar'), ...resto)

// A caixa de procurar é `searchbox`; as outras são `textbox`.
const escrever = (campo, texto) => (p) =>
  p
    .getByRole('textbox', { name: campo, exact: true })
    .or(p.getByRole('searchbox', { name: campo, exact: true }))
    .fill(texto)
const marcarTudo = async (p) => {
  for (const caixa of await p.getByRole('checkbox').all()) await caixa.check({ force: true })
}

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

/** O Mural e o Clube do Construtor em diante. Só quem precisa do pedido escolhe a criação aqui. */
const DAS_MAIORES = ({ comPedido, turma = false }) => [
  ['comunidade', 'cheia', 'Comunidade'],
  ...(turma
    ? [
        ['turma', 'cheia', 'NossaTurma'],
        ['turma', 'vazia', 'NossaTurmaVazia'],
      ]
    : []),
  [comPedido ? 'mural' : 'mural-direto', 'cheia', 'Mural', esperar('O sapo feliz')],
  [
    comPedido ? 'mural' : 'mural-direto',
    'vazia',
    'MuralVazio',
    esperar('Os projetos dos criadores vão aparecer aqui!'),
  ],
  ['mural', 'falha', 'MuralNao', esperar('Os jogos não vieram agora')],
  ['mural-fechado', 'cheia', 'MuralFechado'],
  ['mural', 'cheia', 'MuralJogo', depois(abrirJogo('O sapo feliz'), esperar('Boa! Vou testar.'))],
  [
    'mural',
    'cheia',
    'MuralIncomodou',
    depois(abrirJogo('O sapo feliz'), tocar('Algo me incomodou')),
  ],
  [
    'mural',
    'cheia',
    'MuralIncomodouFoi',
    depois(
      abrirJogo('O sapo feliz'),
      tocar('Algo me incomodou'),
      escrever('Conte o que aconteceu', 'Tem o nome de uma pessoa.'),
      tocar('Enviar relato'),
      esperar('Obrigado por avisar'),
    ),
  ],
  ['mural', 'cheia', 'MuralCartao', depois(abrirJogo('Gato na praia'), tocar('Cartão'))],
  [
    'mural',
    'cheia',
    'MuralVersao',
    depois(abrirJogo('O sapo feliz'), tocar('Fazer a minha versão')),
  ],
  ['mural-equipe', 'cheia', 'MuralEquipe', tocar('Publicar seleção da equipe')],
  ...(comPedido
    ? [
        [
          'mural',
          'cheia',
          'MostrarEscolher',
          depois(tocar('Mostrar uma criação'), tocar('O robô e o foguete')),
        ],
        ['mural', 'cheia', 'MostrarCombinar', mostrar('Mostrar uma criação', marcarTudo)],
        [
          'mural',
          'cheia',
          'MostrarPedido',
          mostrar(
            'Mostrar uma criação',
            marcarTudo,
            tocar('Pedir para um adulto'),
            esperar('Pedido enviado!'),
          ),
        ],
      ]
    : []),
  ['avisos', 'cheia', 'MuralAvisos', esperar('Gato na praia')],
  ['avisos', 'vazia', 'MuralAvisosVazio', esperar('Nenhum aviso por aqui')],
  ['avisos', 'cheia', 'MuralRevisao', depois(esperar('Gato na praia'), tocar('Pedir revisão'))],
  ['perfil', 'cheia', 'PerfilPublico'],
  ['perfil', 'vazia', 'PerfilPublicoVazio'],
  ['perfil-fechado', 'cheia', 'PerfilPublicoFechado'],
  ['clube', 'cheia', 'Clube', esperar('Meu peixe não para de pular!')],
  ['clube', 'vazia', 'ClubeVazio', esperar('Nenhuma conversa ainda')],
  ['clube', 'falha', 'ClubeNao', esperar('As conversas não vieram agora')],
  ['clube', 'cheia', 'ClubeConversa', depois(abrirConversa, esperar('Eu também! Coloquei'))],
  [
    'clube',
    'cheia',
    'ClubeNova',
    depois(esperar('Meu peixe não para de pular!'), tocar('Começar conversa')),
  ],
  ['clube-fechado', 'cheia', 'ClubeFechado'],
  ['clube-desligado', 'cheia', 'ClubeDesligado'],
]

/** Os Recados. `contar` responde a janela "Algo me incomodou" do jeito da faixa. */
const RECADOS = ({ assunto, campo, contar, obrigado }) => {
  const pedir = depois(
    tocar(/^Preciso de ajuda/),
    assunto
      ? tocar(assunto)
      : escrever(campo ?? 'Conte o que aconteceu', 'O gato pula duas vezes.'),
  )
  const relatar = depois(tocar(/^Algo me incomodou/), contar)
  return [
    ['recados', 'cheia', 'Recados'],
    ['recados', 'vazia', 'RecadosVazio'],
    ['recados', 'sem-lista', 'RecadosNao'],
    ['recados', 'guardado', 'RecadosGuardado', esperar(/O som do meu jogo sumiu/)],
    ['recados', 'cheia', 'PedirAjuda', pedir],
    ['recados', 'cheia', 'PedirFoi', depois(pedir, tocar('Enviar'), esperar('Seu pedido foi!'))],
    [
      'recados',
      'guardado',
      'PedirGuardado',
      depois(pedir, tocar('Enviar'), esperar('Seu pedido ficou guardado')),
    ],
    [
      'recados',
      'falha',
      'PedirNao',
      depois(pedir, tocar('Enviar'), esperar('O pedido ainda não foi')),
    ],
    ['recados', 'cheia', 'Incomodou', relatar],
    ['recados', 'cheia', 'IncomodouFoi', depois(relatar, tocar('Enviar'), esperar(obrigado))],
    [
      'recados',
      'falha',
      'IncomodouNao',
      depois(relatar, tocar('Enviar'), esperar(/Não deu para enviar agora/)),
    ],
    ['recado', 'cheia', 'RecadoJogo', esperar(/Um som curto/)],
    ['recado', 'aula', 'Recado', esperar(/Tire um e teste de novo/)],
    ['recado', 'sumiu', 'RecadoNao', esperar('Ver meus recados')],
    ['recado', 'falha', 'RecadoFalha', esperar('O recado não abriu agora')],
  ]
}
const contando = (quem) =>
  depois(tocar(quem), escrever('O que aconteceu?', 'Mandaram uma frase feia na conversa.'))
const CONTANDO = { contar: contando('Outra criança'), obrigado: 'Obrigado por contar' }
const RELATANDO = {
  campo: 'Conte o que você já tentou',
  contar: contando('Outro participante'),
  obrigado: 'Recebemos o seu relato',
}

/** A ajuda. A Faísca não tem busca e mostra um passo por tela. */
const AJUDA = (faixa) => {
  const faisca = faixa === 'faisca'
  const buscar = (texto) => escrever('O que você quer fazer?', texto)
  const proximo = tocar('Próximo')
  return [
    ['ajuda', 'cheia', 'MeAjuda'],
    ['ajuda-assunto', 'cheia', 'AjudaAssunto'],
    ['ajuda-assunto', 'vazia', 'AjudaVazia'],
    ['explicacao', 'cheia', 'AjudaPasso'],
    ['explicacao', 'figuras', 'AjudaPassoFiguras'],
    ['explicacao', 'fechada', 'AjudaFerramenta'],
    ...(faisca
      ? [['explicacao', 'figuras', 'AjudaFim', depois(proximo, proximo, proximo)]]
      : [
          ['ajuda', 'cheia', 'AjudaBusca', buscar('balde')],
          ['ajuda', 'cheia', 'AjudaSemBusca', buscar('dinossauro')],
        ]),
  ]
}

const ROTEIROS = {
  faisca: [
    ...MURAL({
      convite: 'Mostrar o meu',
      vazio: 'Os jogos vão aparecer aqui',
      falha: 'O Mural não veio agora',
      motivo: 'Outra criança',
      avisar: 'Enviar',
      obrigado: 'Você fez bem em contar',
    }),
    ...RECADOS({
      assunto: 'Meu jogo',
      contar: tocar('Algo que vi aqui'),
      obrigado: 'Você fez bem em contar',
    }),
  ],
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
    ['clube', 'vazia', 'ClubeVazio', esperar('Ninguém começou ainda')],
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
    ...RECADOS({
      assunto: 'Meu jogo',
      contar: tocar('Algo que vi aqui'),
      obrigado: 'Obrigado por contar',
    }),
    ['recado', 'cheia', 'RecadoEscrever', tocar('Escrever')],
  ],
  construtor: [...DAS_MAIORES({ comPedido: true }), ...RECADOS(CONTANDO)],
  inventor: [
    ...DAS_MAIORES({ comPedido: true }),
    ...RECADOS({ ...CONTANDO, campo: 'O que acontece?' }),
  ],
  arquiteto: [...DAS_MAIORES({ comPedido: false, turma: true }), ...RECADOS(RELATANDO)],
  visionario: [...DAS_MAIORES({ comPedido: false }), ...RECADOS(RELATANDO)],
  realizador: [...DAS_MAIORES({ comPedido: false }), ...RECADOS(RELATANDO)],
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
      .flatMap(([faixa, lista]) =>
        [...lista, ...AJUDA(faixa)].map((roteiro) => [faixa, ...roteiro]),
      )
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
                // O título que abre o cartão inteiro: o `::after` dele cobre o cartão.
                .filter((el) => getComputedStyle(el, '::after').position !== 'absolute')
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
          await page.screenshot({
            fullPage: true,
            path: join(artifacts, `${faixa}-${nome}-${largura}.png`),
          })
      }
    }
    assert.deepEqual(falhas, [])
  },
)
console.log('O Mural, o Clube, a Comunidade e os Recados conferidos no navegador.')
