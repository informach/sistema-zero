import assert from 'node:assert/strict'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { comApoiosAmpliados, conferirOuvirNaJanela } from './fixtures/medir-apoios.mjs'
import { conferirBotaoGrande } from './fixtures/medir-atalho.mjs'
import { depois, esperar, percorrerTelas, tocar } from './fixtures/percorrer-telas.mjs'

/**
 * O Mural, os Recados e a ajuda nas sete faixas, o Clube do Explorador em diante e a Comunidade do
 * Construtor em diante, no Chromium. Confere o de sempre (`fixtures/percorrer-telas.mjs`) e, com
 * `--fotos`, guarda tudo em `.cache/fase1-familias/convivio/`.
 */
async function conferirOrigemDoRecado(page) {
  const conferir = async () => {
    const titulo = page
      .getByRole('link', { name: /^(Abrir o jogo|Abrir a aula|Voltar à parte)$/ })
      .first()
      .locator('..')
      .locator('b.kz-nome')
    await titulo.waitFor()
    const largura = await titulo.evaluate((el) => el.clientWidth)
    assert.ok(largura >= 96, 'o botão do recado espreme o título da aula ou do jogo')
  }
  await conferir()
  await comApoiosAmpliados(page, conferir)
}

const combinados = depois(
  esperar('Meu peixe não para de pular!'),
  tocar('Combinados'),
  async (p) => {
    await p.locator('dialog[open]').waitFor()
    await comApoiosAmpliados(p, () => conferirOuvirNaJanela(p))
  },
)
const abrirJogo = (nome) => tocar(`Abrir ${nome}`)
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
  for (const caixa of await p.getByRole('checkbox').all()) {
    // A barra fixa pode cobrir o fim da tela. Rolar antes do toque e exigir que a caixa o receba.
    await caixa.evaluate((campo) => campo.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await caixa.check()
  }
}

const muralVazio = (titulo) =>
  depois(esperar(titulo), async (p) => {
    const tela = p.viewportSize()
    if (tela.width < 1024 || tela.height < 900) return
    const medidas = await p.locator('.kz-mural-vazio').evaluate((el) => ({
      faixa: el.closest('[data-band]').dataset.band,
      altura: el.getBoundingClientRect().height,
      foto: el.querySelector('img').getBoundingClientRect().width,
      texto: el.querySelector('.kz-recado__texto').getBoundingClientRect().width,
    }))
    const minimo = { faisca: 520, explorador: 600, construtor: 560, inventor: 560 }
    assert.ok(medidas.altura >= (minimo[medidas.faixa] ?? 460))
    assert.ok(medidas.foto > 0 && medidas.texto > 0)
  })

/** Cada roteiro: [tela, cena, nome da foto, toques]. O Mural das duas faixas menores. */
const MURAL = ({ convite, vazio, falha, motivo, avisar, obrigado }) => [
  [
    'mural',
    'cheia',
    'Mural',
    depois(esperar('O sapo feliz'), async (p) => {
      if (convite !== 'Mostrar o meu' || p.viewportSize()?.width !== 1440) return
      const alvo = p.getByRole('button', { name: convite, exact: true })
      await p.evaluate(() => document.fonts.ready)
      assert.equal((await alvo.boundingBox()).height, 84)
      await conferirBotaoGrande(alvo, convite, '28px', 30, 12, 42)
    }),
  ],
  ['mural', 'vazia', 'MuralVazio', muralVazio(vazio)],
  ['mural', 'falha', 'MuralNao', esperar(falha)],
  ['mural-fechado', 'cheia', 'MuralFechado'],
  [
    'mural',
    'cheia',
    'MuralJogo',
    depois(abrirJogo('O sapo feliz'), esperar('Algo me incomodou'), async (page) => {
      if (page.viewportSize().width >= 368) return
      const escolhas = page.locator('[aria-labelledby="o-que-achou"] .kz-escolha')
      const conferir = async () => {
        assert.ok(await escolhas.count())
        const cabe = await escolhas.evaluateAll((itens) =>
          itens.every((item) => item.scrollWidth <= item.clientWidth),
        )
        assert.ok(cabe, 'A reação deve caber no cartão do Mural')
      }
      await conferir()
      await comApoiosAmpliados(page, conferir)
    }),
  ],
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
    muralVazio('Os projetos dos criadores vão aparecer aqui!'),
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
  const relatar = depois(tocar(/^Algo me incomodou/), contar, async (page) => {
    const opcoes = page.locator('dialog[open] .kz-escolha')
    const conferir = async () => {
      const cabem = await opcoes.evaluateAll((itens) =>
        itens.every((el) => el.scrollWidth <= el.clientWidth + 1),
      )
      assert.ok(cabem, 'o texto ficou fora da opção em Algo me incomodou')
    }
    await conferir()
    await comApoiosAmpliados(page, conferir)
  })
  return [
    ['recados', 'cheia', 'Recados'],
    [
      'recados',
      'vazia',
      'RecadosVazio',
      async (p) => {
        const dicas = p.locator('.kz-recados-acoes .kz-item__texto > .kz-apoio')
        const faixa = await p.locator('html').getAttribute('data-band')
        if (faixa === 'faisca' || faixa === 'explorador') return
        const estilos = await dicas.evaluateAll((itens) =>
          itens.map((dica) => {
            const estilo = getComputedStyle(dica)
            return [estilo.fontWeight, estilo.lineHeight]
          }),
        )
        assert.deepEqual(estilos, [
          ['400', 'normal'],
          ['400', 'normal'],
        ])
      },
    ],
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
    ['recado', 'cheia', 'RecadoJogo', depois(esperar(/Um som curto/), conferirOrigemDoRecado)],
    [
      'recado',
      'aula',
      'Recado',
      depois(esperar(/Tire um e teste de novo/), conferirOrigemDoRecado),
    ],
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
    [
      'ajuda',
      'cheia',
      'MeAjuda',
      async (p) => {
        if (!faisca && faixa !== 'explorador') return
        await p.locator('#ajuda-gente').waitFor()
        const conferir = async () => {
          const fora = await p
            .locator('[aria-labelledby="ajuda-gente"] .kz-linha, .kz-porta--mao .kz-nome')
            .evaluateAll((itens) =>
              itens.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
            )
          assert.deepEqual(fora, [], 'O título com Ouvir ou o nome da opção ultrapassou a coluna')
        }
        await p.evaluate(() => document.fonts.ready)
        await conferir()
        await comApoiosAmpliados(p, conferir)
      },
    ],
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
    ['clube', 'cheia', 'ClubeCombinados', combinados],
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

const responderRecado = async (p) => {
  const campo = p.locator('main textarea').first()
  if (await campo.isVisible()) {
    await campo.fill('Fiz o teste. Obrigado!')
    await tocar('Enviar')(p)
  } else {
    await p
      .getByRole('button', { name: /Consegui|Entendi|Obrigado|Testei/ })
      .first()
      .click()
  }
}
const OUTROS_ESTADOS = [
  ['clube', 'terminou', 'ClubeTerminou', depois(abrirConversa, esperar('Ver outras conversas'))],
  [
    'recado',
    'abrindo',
    'RecadoAbrindo',
    depois(esperar('Abrindo o recado'), (p) => p.waitForTimeout(750)),
  ],
  [
    'recado',
    'enviando',
    'RecadoEnviando',
    depois(esperar(/Um som curto/), responderRecado, esperar('Enviando')),
  ],
  [
    'recado',
    'aula',
    'RecadoRespostaNao',
    depois(esperar(/Tire um e teste de novo/), responderRecado, esperar(/Não foi agora/)),
  ],
]
for (const [faixa, lista] of Object.entries(ROTEIROS)) {
  if (faixa === 'faisca') continue
  lista.push(...OUTROS_ESTADOS)
  if (faixa !== 'explorador') lista.push(['clube', 'cheia', 'ClubeCombinados', combinados])
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/convivio-browser.tsx',
    cacheEstatico: true,
    artifacts: 'convivio',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    percorrerTelas(
      navegador,
      Object.entries(ROTEIROS).flatMap(([faixa, lista]) =>
        [...lista, ...AJUDA(faixa)].map((roteiro) => [faixa, ...roteiro]),
      ),
    ),
)
console.log('O Mural, o Clube, a Comunidade e os Recados conferidos no navegador.')
