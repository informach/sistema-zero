import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * As galerias com a ferramenta inteira por trás, no Chromium: a lista, começar uma criação, trazer um
 * arquivo e o que não deu certo. O desenho comum das sete faixas é conferido em
 * `galerias-browser.mjs`; aqui ficam as janelas próprias de cada ferramenta. `--fotos` guarda tudo em
 * `.cache/fase1-familias/galerias-de-verdade/`; `--so=molda` roda uma ferramenta, `--faixa=faisca`,
 * uma faixa, e `--nome=MoldaCeu`, uma tela.
 */
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const [so, soFaixa, soNome] = ['so', 'faixa', 'nome'].map(valor)
const LARGURAS = [1280, 768, 390]
/** Uma janela não muda de forma no tablet: o computador e o celular bastam. */
const DUAS = [1280, 390]

const botao = (page, name, exact = true) => page.getByRole('button', { name, exact }).first()
/**
 * O primeiro toque é na página; os outros, dentro da janela que abriu. No fim, espera o `titulo` da
 * janela: algumas são carregadas só na hora.
 */
const abrir =
  (titulo, daPagina, ...daJanela) =>
  async (p) => {
    await botao(p, daPagina).click()
    for (const nome of daJanela) await botao(p.getByRole('dialog').last(), nome).click()
    await p.getByRole('heading', { name: titulo }).waitFor()
  }
/** Abre "O que você quer criar?", escolhe e continua. */
const criarNoMolda = (titulo, oque, ...depois) =>
  abrir(titulo, /^(Criar novo|Novo projeto)/, oque, 'Continuar', ...depois)
const CRIAR_DESENHO = /^(Criar novo|Novo projeto)/
/** Escolhe "Pixel art", continua e segue pelos toques. */
const criarNoPinta = (titulo, ...depois) =>
  abrir(titulo, CRIAR_DESENHO, /^Pixel art/, 'Continuar', ...depois)
/** Um PNG de um pontinho: basta para a janela abrir. */
const PONTINHO =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='
const trazerFoto =
  (titulo, ...daJanela) =>
  async (p) => {
    await p.locator('input[name="pinta-foto"]').setInputFiles({
      name: 'foto.png',
      mimeType: 'image/png',
      buffer: Buffer.from(PONTINHO, 'base64'),
    })
    for (const nome of daJanela) await botao(p.getByRole('dialog').last(), nome).click()
    await p.getByRole('heading', { name: titulo }).waitFor()
  }
const ONDE = 'Onde vai ser o seu jogo?'
const FAZER = 'O que você quer fazer?'
const CRIAR = 'O que você quer criar?'
const CRIANCAS = ['faisca', 'explorador']
const DESENHAR = 'Como você quer desenhar?'
const TODAS = [...CRIANCAS, 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
const JOVENS = ['construtor', 'arquiteto', 'realizador']

/** [ferramenta, cena, nome da foto, faixas, toques, larguras] */
const TELAS = [
  ['estudio', 'cheia', 'Estudio', [...CRIANCAS, 'construtor', 'realizador'], null, LARGURAS],
  ['estudio', 'vazia', 'EstudioVazio', ['explorador', 'realizador']],
  ['estudio', 'cheia', 'EstudioOnde', ['faisca'], abrir(ONDE, /^Criar um jogo/)],
  ['estudio', 'cheia', 'EstudioOnde', ['explorador'], abrir(ONDE, /^Começar do zero/), LARGURAS],
  [
    'estudio',
    'cheia',
    'EstudioTipos',
    ['explorador'],
    abrir('Outros tipos de jogo', /^Começar do zero/, /^Outro jogo/, 'Continuar'),
  ],
  [
    'estudio',
    'cheia',
    'EstudioNomeNovo',
    ['explorador'],
    abrir('Seu jogo novo', /^Começar do zero/, 'Continuar'),
  ],
  [
    'estudio',
    'cheia',
    'EstudioProntos',
    ['explorador'],
    abrir('Qual você quer mudar?', /^Mudar um pronto/),
    LARGURAS,
  ],
  [
    'estudio',
    'cheia',
    'EstudioProntos',
    ['faisca'],
    abrir('Começar de um modelo', /^Começar de um modelo/),
  ],
  [
    'estudio',
    'cheia',
    'EstudioTrazer',
    ['explorador'],
    abrir('Trazer um jogo', /^Tem um jogo num arquivo/),
  ],
  ['estudio', 'cheia', 'EstudioNovo', JOVENS, abrir('Novo projeto', /^Novo projeto/), LARGURAS],
  [
    'estudio',
    'cheia',
    'EstudioCelular',
    ['explorador'],
    async (p) => {
      // No celular o jogo abre para jogar; mudar os blocos fica para a tela maior.
      await botao(p, /^Continuar/).click()
      await botao(p, 'Jogar').waitFor()
      await p.getByText('abra no computador ou no tablet').waitFor()
    },
    [390],
  ],
  ['molda', 'cheia', 'Molda', [...CRIANCAS, ...JOVENS], null, LARGURAS],
  ['molda', 'vazia', 'MoldaVazio', ['explorador', 'realizador']],
  ['molda', 'falha', 'MoldaFalha', ['explorador', 'realizador']],
  ['molda', 'sumiu', 'MoldaSumiu', ['explorador', 'construtor']],
  [
    'molda',
    'guardadas',
    'MoldaNaoAbriu',
    ['explorador', 'realizador'],
    (p) => p.getByText('Estas criações continuam guardadas').waitFor(),
  ],
  [
    'molda',
    'cheia',
    'MoldaSem3D',
    ['explorador'],
    async (p) => {
      await p.evaluate(() => sessionStorage.setItem('sem3d', '1'))
      await p.reload()
      await p.getByText('Este computador não abre o 3D').waitFor()
      await p.evaluate(() => sessionStorage.removeItem('sem3d'))
    },
  ],
  [
    'molda',
    'cheia',
    'MoldaNoJogo',
    ['explorador'],
    abrir('Pronto! Ele já está no Estúdio', 'Usar num jogo'),
  ],
  ['molda', 'cheia', 'MoldaOque', ['explorador'], abrir(FAZER, /^Começar do zero/), LARGURAS],
  ['molda', 'cheia', 'MoldaOque', JOVENS, abrir(CRIAR, /^(Criar novo|Novo projeto)/), LARGURAS],
  [
    'molda',
    'cheia',
    'MoldaDetalhe',
    ['construtor'],
    abrir('Configurar modelo', /^Novo projeto/, 'Mais opções para começar'),
  ],
  [
    'molda',
    'cheia',
    'MoldaPintura',
    ['explorador'],
    abrir('Que tamanho vai ter a pintura?', /^Começar do zero/, /^Uma pintura/, 'Continuar'),
  ],
  ['molda', 'cheia', 'MoldaPintura', ['construtor'], criarNoMolda('Como vai ser?', /^Textura/)],
  [
    'molda',
    'cheia',
    'MoldaCeu',
    ['explorador'],
    abrir('Como vai ser o céu?', /^Começar do zero/, /^Um céu/, 'Continuar'),
  ],
  ['molda', 'cheia', 'MoldaCeu', JOVENS, criarNoMolda('Como vai ser?', /^Céu/)],
  [
    'molda',
    'cheia',
    'MoldaProntos',
    ['faisca'],
    abrir('Começar de um modelo', /^Começar de um modelo/),
  ],
  [
    'molda',
    'cheia',
    'MoldaProntos',
    ['explorador'],
    abrir('Qual você quer mudar?', /^Mudar um pronto/),
    LARGURAS,
  ],
  [
    'molda',
    'cheia',
    'MoldaProntos',
    JOVENS,
    criarNoMolda('Escolha um modelo para começar', /^Modelos prontos/),
    LARGURAS,
  ],
  [
    'molda',
    'cheia',
    'MoldaNome',
    ['explorador'],
    abrir('Que nome vai ter?', /^Mudar um pronto/, /^Casa/, 'Usar este'),
  ],
  [
    'molda',
    'cheia',
    'MoldaNome',
    ['construtor'],
    criarNoMolda('Qual o nome?', /^Céu/, 'Continuar'),
  ],
  [
    'molda',
    'cheia',
    'MoldaNaoTrouxe',
    ['arquiteto'],
    async (p) => {
      await p
        .locator('input[name="molda-backup"]')
        .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
      await p.getByRole('heading', { name: 'Este arquivo não é do Molda' }).waitFor()
    },
  ],
  [
    'molda',
    'naocriou',
    'MoldaNaoCriou',
    ['explorador'],
    abrir('Não deu para criar o modelo agora', /^Começar do zero/, 'Continuar', 'Começar a montar'),
  ],
  ['pinta', 'cheia', 'Pinta', TODAS, null, LARGURAS],
  ['pinta', 'vazia', 'PintaVazio', TODAS],
  ['pinta', 'falha', 'PintaFalha', ['explorador', 'realizador']],
  ['pinta', 'sumiu', 'PintaSumiu', ['explorador', 'construtor']],
  [
    'pinta',
    'versao',
    'PintaVersao',
    ['explorador', 'arquiteto'],
    (p) => p.getByRole('heading', { name: 'Chegou uma versão nova!' }).waitFor(),
  ],
  [
    'pinta',
    'mudancas',
    'PintaMudancas',
    ['explorador', 'realizador'],
    (p) =>
      p
        .getByText(/guardad[ao]s? neste aparelho/)
        .first()
        .waitFor(),
  ],
  [
    'pinta',
    'cheia',
    'PintaPresa',
    ['explorador', 'construtor'],
    async (p) => {
      if (new URL(p.url()).searchParams.get('faixa') === 'explorador') {
        await botao(p, 'Ver mais').click()
        await botao(p, 'Mais opções de Peças da fase').click()
        await botao(p.getByRole('dialog').last(), /^Tirar daqui/).click()
      } else await botao(p, 'Tirar daqui pecas-da-fase').click()
      await p.getByRole('dialog').getByRole('button', { name: 'Entendi' }).waitFor()
    },
  ],
  [
    'pinta',
    'cheia',
    'PintaNoJogo',
    ['explorador'],
    abrir('Pronto! Ele já está no Estúdio', 'Usar num jogo'),
  ],
  ['pinta', 'missao', 'PintaMissao', ['explorador'], null, LARGURAS],
  [
    'pinta',
    'missao',
    'PintaMissaoQual',
    ['explorador'],
    abrir('Qual vai entrar no jogo?', /^Usar um que já fiz/),
  ],
  ['pinta', 'missao', 'PintaMissao', ['construtor'], (p) => p.getByRole('dialog').waitFor()],
  [
    'pinta',
    'cheia',
    'PintaOque',
    ['faisca'],
    abrir('O que você vai desenhar?', /^Desenhar/),
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaOque',
    ['explorador'],
    abrir('O que você quer desenhar?', /^Quer fazer o chão ou uma fase/),
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaJeito',
    ['explorador'],
    abrir('Como você quer desenhar?', /^Um personagem/),
    LARGURAS,
  ],
  ['pinta', 'cheia', 'PintaJeito', JOVENS, abrir(DESENHAR, CRIAR_DESENHO), LARGURAS],
  ['pinta', 'cheia', 'PintaOque', JOVENS, criarNoPinta('O que você quer criar?'), LARGURAS],
  [
    'pinta',
    'cheia',
    'PintaTamanho',
    ['explorador'],
    abrir('Que tamanho ele vai ter?', /^Um personagem/, /^Com quadradinhos/, 'Continuar'),
    LARGURAS,
  ],
  ['pinta', 'cheia', 'PintaTamanho', JOVENS, criarNoPinta('Qual o tamanho?', 'Continuar')],
  [
    'pinta',
    'cheia',
    'PintaTamanhoFase',
    ['construtor'],
    criarNoPinta('Qual conjunto de peças o mapa vai usar?', /^Mapa/, 'Continuar'),
  ],
  [
    'pinta',
    'cheia',
    'PintaMedida',
    ['explorador'],
    abrir(
      'Escolha o tamanho',
      /^Um personagem/,
      /^Com quadradinhos/,
      'Continuar',
      /^Do meu tamanho/,
      'Aumentar Largura',
    ),
  ],
  [
    'pinta',
    'cheia',
    'PintaPecas',
    ['explorador'],
    abrir(
      'Quais peças a fase vai usar?',
      /^Quer fazer o chão ou uma fase/,
      /^Uma fase/,
      'Continuar',
    ),
  ],
  [
    'pinta',
    'cheia',
    'PintaProntos',
    ['faisca'],
    abrir('Começar de um modelo', /^Começar de um modelo/),
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaProntos',
    ['explorador'],
    abrir('Qual você quer mudar?', /^Mudar um pronto/),
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaProntos',
    JOVENS,
    abrir('Escolha um modelo para começar', CRIAR_DESENHO, /^Modelos prontos/, 'Continuar'),
    LARGURAS,
  ],
  [
    'pinta',
    'cheia',
    'PintaNome',
    ['explorador'],
    abrir('Que nome vai ter?', /^Um personagem/, 'Continuar'),
  ],
  [
    'pinta',
    'cheia',
    'PintaNome',
    ['construtor'],
    criarNoPinta('Qual o nome?', 'Continuar', 'Continuar'),
  ],
  [
    'pinta',
    'cheia',
    'PintaNaoTrouxe',
    ['inventor'],
    async (p) => {
      await p
        .locator('input[name="pinta-backup"]')
        .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
      await p.getByRole('heading', { name: 'Este arquivo não é do Pinta' }).waitFor()
    },
  ],
  ['pinta', 'cheia', 'PintaCredito', ['inventor'], trazerFoto('De onde veio esta foto?')],
  ['pinta', 'cheia', 'PintaFoto', ['arquiteto'], trazerFoto('O que essa imagem vira?')],
  [
    'pinta',
    'cheia',
    'PintaFotoTamanho',
    ['arquiteto'],
    trazerFoto('Escolha o tamanho', 'Continuar'),
    LARGURAS,
  ],
  ...[
    ['naocriou', 'PintaNaoCriou', 'Não deu para criar o desenho agora'],
    ['cheio', 'PintaCheio', 'Seu espaço está cheio'],
  ].map(([cena, foto, titulo]) => [
    'pinta',
    cena,
    foto,
    ['explorador'],
    abrir(titulo, /^Um personagem/, 'Continuar', 'Começar a desenhar'),
  ]),
  [
    'pinta',
    'muitos',
    'PintaSemBusca',
    ['explorador'],
    async (p) => {
      await p.getByRole('searchbox').fill('girafa')
      await botao(p, 'Ver todos').waitFor()
    },
  ],
  // O Pensa ainda com a galeria própria do Explorador.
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
].map(([ferramenta, cena, nome, ...resto]) =>
  Array.isArray(resto[0])
    ? { ferramenta, cena, nome, faixas: resto[0], toques: resto[1], larguras: resto[2] ?? DUAS }
    : {
        ferramenta,
        cena,
        nome,
        faixas: ['explorador'],
        toques: resto[0],
        larguras: resto[1] ?? DUAS,
      },
)

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/galerias-de-verdade-browser.tsx',
    artifacts: 'galerias-de-verdade',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async (navegador) => {
    // "Este computador não abre o 3D": o navegador de verdade responde que não tem o contexto.
    await navegador.page.context().addInitScript(() => {
      if (location.protocol === 'about:' || sessionStorage.getItem('sem3d') !== '1') return
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
        return tipo === 'webgl2' ? null : original.call(this, tipo, ...resto)
      }
    })
    await conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      roteiros: TELAS.filter(
        ({ ferramenta, nome }) => (!so || ferramenta === so) && (!soNome || nome === soNome),
      ).flatMap(({ ferramenta, cena, nome, faixas, toques, larguras }) =>
        faixas
          .filter((faixa) => !soFaixa || faixa === soFaixa)
          .map((faixa) => ({
            nome: `${nome}-${faixa}`,
            endereco: `faixa=${faixa}&tela=${ferramenta}&cena=${cena}`,
            toques,
            larguras,
          })),
      ),
    })
  },
)
console.log('As galerias de verdade conferidas no navegador.')
