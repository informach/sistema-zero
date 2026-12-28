import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * As galerias com a ferramenta inteira por trás, no Chromium: a lista, começar uma criação, trazer um
 * arquivo e o que não deu certo; e o lado de dentro do Pinta, do Molda e do Pensa. O desenho comum
 * das sete faixas é conferido em `galerias-browser.mjs`; aqui ficam as janelas próprias de cada
 * ferramenta. `--fotos` guarda tudo em `.cache/fase1-familias/galerias-de-verdade/`; `--so=molda` roda
 * uma ferramenta, `--faixa=faisca`, uma faixa, e `--nome=MoldaCeu`, uma tela (ou várias, com vírgula).
 */
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const [so, soFaixa, soNome] = ['so', 'faixa', 'nome'].map((nome) => valor(nome)?.split(','))
const LARGURAS = [1280, 768, 390]
/** Uma janela não muda de forma no tablet: o computador e o celular bastam. */
const DUAS = [1280, 390]
/** A ferramenta aberta: o computador, o tablet deitado e em pé e o celular. */
const DENTRO = [1280, '900x640', '820x1180', 390]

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
/** No Explorador os quadros de cada ideia são lidos depois que o cartão aparece. */
const quadrosLidos = async (p) => {
  const explorador = await p
    .locator('html[data-band="explorador"], [data-band="explorador"]')
    .count()
  if (explorador) await p.locator('.pz-tres .pz-cena').first().waitFor()
}
const opcoesDaIdeia = async (p) => {
  await quadrosLidos(p)
  await botao(p, 'Mais opções de O sapo e o robô').click()
  await p.getByRole('button', { name: /^Fazer uma cópia/ }).waitFor()
}
const ONDE = 'Onde vai ser o seu jogo?'
const FAZER = 'O que você quer fazer?'
const CRIAR = 'O que você quer criar?'
const CRIANCAS = ['faisca', 'explorador']
const DESENHAR = 'Como você quer desenhar?'
const TODAS = [...CRIANCAS, 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
const JOVENS = ['construtor', 'arquiteto', 'realizador']

const abrirRosto = async (p) => {
  await abrir('Onde vai a carinha?', 'Carinhas')(p)
  await botao(p.getByRole('dialog').last(), 'paredes').click()
  await p.locator('.mld-face-view canvas').waitFor()
}
const falharAoGuardarRosto = async (p) => {
  await abrirRosto(p)
  const janela = p.getByRole('dialog').last()
  await botao(janela, 'Feliz').click()
  // Recusa uma única vez o desenho das cinco expressões. O segundo toque grava de verdade.
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
      if (tipo === '2d' && this.width === 800 && this.height === 160) {
        HTMLCanvasElement.prototype.getContext = original
        return null
      }
      return original.call(this, tipo, ...args)
    }
  })
  await botao(janela, 'Pronto!').click()
  await p.getByRole('heading', { name: 'A carinha não foi guardada' }).waitFor()
}

/** [ferramenta, cena, nome da foto, faixas, toques, larguras] */
const TELAS = [
  ...['estudio', 'pinta', 'molda'].map((ferramenta) => [
    ferramenta,
    'vazia',
    'ApoiosOriginais' + ferramenta,
    ['realizador'],
    async (page) => {
      // O seletor estrito também acusa se a galeria montar o botão duas vezes.
      await page.locator('.kz-galeria__alto').getByRole('button', { name: 'Apoios' }).click()
      await page.getByRole('dialog', { name: 'Apoios' }).waitFor()
    },
    [1440, 834, 390],
  ]),
  ['pinta', 'vetor', 'CarinhaRostos', TODAS, abrir('Carinhas', 'Carinhas'), [1280, 834, 390, 320]],
  ...['Detalhes', 'Desenhar'].map((aba) => [
    'pinta',
    'vetor',
    'Carinha' + aba,
    ['faisca', 'inventor', 'realizador'],
    async (p) => {
      await abrir('Carinhas', 'Carinhas')(p)
      await botao(p.getByRole('dialog').last(), aba).click()
    },
    [1280, 390],
  ]),
  [
    'molda',
    'dentro',
    'CarinhaOnde',
    ['faisca', 'inventor'],
    abrir('Onde vai a carinha?', 'Carinhas'),
    [1280, 390],
  ],
  ['molda', 'dentro', 'CarinhaMolda', ['faisca', 'inventor'], abrirRosto, [1280, 390]],
  ['molda', 'dentro', 'CarinhaNao', ['faisca', 'inventor'], falharAoGuardarRosto, [1280, 390]],
  [
    'molda',
    'dentro',
    'CarinhaNovaTentativa',
    ['inventor'],
    async (p) => {
      await falharAoGuardarRosto(p)
      await botao(p, 'Tentar de novo').click()
      await p.locator('.mld-face-view').waitFor({ state: 'detached' })
      await botao(p, 'Carinhas').click()
      const escolha = p.getByRole('dialog').last()
      if (await botao(escolha, 'paredes').isVisible()) await botao(escolha, 'paredes').click()
      await botao(escolha, 'Tirar carinha').waitFor()
    },
    [1280],
  ],

  ['estudio', 'cheia', 'Estudio', [...CRIANCAS, 'construtor', 'realizador'], null, LARGURAS],
  ...['GalBusca', 'GalSemBusca'].map((nome) => [
    'estudio',
    'muitos',
    nome,
    ['explorador'],
    async (p) => {
      const busca = p.getByRole('searchbox')
      const arquivo = botao(p, /Tem um jogo num arquivo/)
      await arquivo.waitFor()
      await busca.fill('robô')
      await botao(p, /Ouvir 2 jogos com/).waitFor()
      if (nome === 'GalSemBusca') {
        await busca.fill('dinossauro')
        await botao(p, 'Ver todos').waitFor()
      }
      if (await arquivo.isVisible()) throw new Error('A importação ficou no meio da busca')
    },
    LARGURAS,
  ]),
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
  ...['EstudioNovo', 'EstudioTipos'].flatMap((nome) =>
    TODAS.slice(2)
      .filter((faixa) => nome !== 'EstudioTipos' || faixa !== 'realizador')
      .map((faixa) => [
        'estudio',
        'cheia',
        nome,
        [faixa],
        async (p) => {
          await abrir('Novo projeto', /^Novo projeto/)(p)
          const modal = p.getByRole('dialog').last()
          if (['arquiteto', 'visionario', 'realizador'].includes(faixa))
            await modal.getByRole('radio', { name: 'JavaScript' }).click()
          await botao(modal, /^Jogo 2D/).waitFor()
          if (nome === 'EstudioTipos') {
            await botao(modal, /^Mais criações/).click()
            await botao(modal, /^Em branco/).waitFor()
            const pontos = await modal.locator('.kz-escolha .kz-nome').allTextContents()
            if (pontos.slice(0, 4).join('|') !== 'Jogo 2D|Em branco|Cena Viva|Jogo de Treino')
              throw new Error(`Pontos de partida fora de ordem: ${pontos.join(', ')}`)
            await botao(modal, /^Cena Viva/).click()
            await modal.getByRole('radio', { name: 'No palco 2D' }).waitFor()
          }
        },
        LARGURAS,
      ]),
  ),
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
  ['molda', 'dentro', 'MoldaDentro', TODAS, null, DENTRO],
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
    'dentro',
    'EdSem3D',
    ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'],
    async (p) => {
      await p.getByText('Este computador não abre o 3D').waitFor()
      await botao(p.getByRole('dialog'), 'Voltar para o Molda').waitFor()
    },
    LARGURAS,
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
    abrir('Ele já está esperando no Estúdio.', 'Usar num jogo'),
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
  ['pinta', 'vetor', 'PintaDentro', TODAS, null, DENTRO],
  ['pinta', 'pixel', 'PintaPixel', TODAS, null, DENTRO],
  ['pinta', 'mapa', 'PintaMapa', TODAS, null, DENTRO],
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
  ['pensa', 'cheia', 'Pensa', TODAS, quadrosLidos, LARGURAS],
  ['pensa', 'vazia', 'PensaVazio', TODAS, null, LARGURAS],
  ['pensa', 'falha', 'PensaFalha', ['explorador', 'realizador']],
  ['pensa', 'sumiu', 'PensaSumiu', ['explorador', 'construtor']],
  [
    'pensa',
    'cheia',
    'PensaProntas',
    ['explorador'],
    abrir('Qual história você continua?', /^Mudar uma pronta/),
    LARGURAS,
  ],
  [
    'pensa',
    'cheia',
    'PensaProntas',
    ['faisca'],
    abrir('Escolha uma história', /^Começar de uma história/),
    LARGURAS,
  ],
  [
    'pensa',
    'pronta',
    'PensaPronta',
    ['explorador'],
    async (p) => {
      await quadrosLidos(p)
      await abrir('Sua ideia está pronta!', 'Continuar')(p)
    },
  ],
  ['pensa', 'cheia', 'PensaOpcoes', ['faisca', 'explorador'], opcoesDaIdeia, LARGURAS],
  [
    'pensa',
    'cheia',
    'PensaFaltaUm',
    ['explorador'],
    async (p) => {
      await opcoesDaIdeia(p)
      await botao(p, /^Fazer no Estúdio/).click()
      await p.getByRole('heading', { name: 'Falta desenhar o final' }).waitFor()
    },
  ],
  [
    'pensa',
    'cheia',
    'PensaNome',
    ['explorador'],
    async (p) => {
      await opcoesDaIdeia(p)
      await botao(p, /^Mudar o nome/).click()
      await p.getByRole('textbox').waitFor()
    },
  ],
  [
    'pensa',
    'cheia',
    'PensaTrazer',
    ['explorador'],
    abrir('Trazer uma ideia', /^Tem uma ideia num arquivo/),
    LARGURAS,
  ],
  [
    'pensa',
    'cheia',
    'PensaNaoTrouxe',
    ['explorador', 'realizador'],
    async (p) => {
      await p.locator('input[name="pensa-quadro"]').setInputFiles({
        name: 'x.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{}'),
      })
      await botao(p, 'Escolher outro').waitFor()
    },
  ],
  [
    'pensa',
    'naocriou',
    'PensaNaoCriou',
    ['explorador'],
    abrir('Não deu para criar uma ideia nova agora', /^Do começo/),
  ],
  [
    'pensa',
    'dentro',
    'EdPensaVersoes',
    ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'],
    async (p) => {
      const versoes = botao(p, 'Versões')
      await botao(p, 'Mais opções').waitFor()
      if (!(await versoes.isVisible())) await botao(p, 'Mais opções').click()
      await versoes.click()
      await p.getByText('Versão 12', { exact: true }).first().click()
      await p.locator('.pz-versao .pz-de-longe').waitFor()
      const pequenos = await p
        .locator('.pz-ideia:not(.pz-ideia--grupo,.pz-ideia--desenho)')
        .evaluateAll(
          (cards) =>
            cards.filter((el) => {
              const box = el.getBoundingClientRect()
              return box.width > 0 && box.height < 43.5
            }).length,
        )
      if (pequenos) throw new Error('Cartões pequenos ao ajustar o zoom do quadro')
    },
    [1280, 834],
  ],
  [
    'molda',
    'dentro',
    'EdMoldaCor',
    ['realizador'],
    async (p) => {
      await botao(p, 'Pintar').click()
      await p.locator('.mld-color-more summary').first().click()
      await p.getByLabel('Cor hexadecimal').first().fill('#FA8032')
      await p.getByLabel('Cor hexadecimal').first().press('Enter')
      for (const name of ['Matiz', 'Cor hexadecimal']) {
        const box = await p.getByLabel(name, { exact: true }).first().boundingBox()
        const painel = await p.locator('.mld-color-more-panel').first().boundingBox()
        if (
          !box ||
          !painel ||
          box.x < painel.x ||
          box.x + box.width > painel.x + painel.width + 1 ||
          box.height < 44 ||
          box.width < 44
        )
          throw new Error(`Controle de cor cortado ou pequeno: ${name}`)
      }
    },
    [1280, 834, 390, 320],
  ],
  ['pensa', 'dentro', 'PensaDentro', TODAS, null, DENTRO],
  ['pensa', 'comeco', 'PensaComeco', ['faisca'], null, DENTRO],
  ['pensa', 'planos', 'PensaPlanos', TODAS.slice(1), null, LARGURAS],
  [
    'pensa',
    'planos',
    'PensaCodigoNao',
    ['explorador'],
    async (p) => {
      await p.getByLabel('Escreva o código que o amigo passou').fill('ABD 123')
      await botao(p, 'Entrar').click()
      await p.getByRole('heading', { name: 'Esse código não abre nenhum jogo' }).waitFor()
    },
  ],
  [
    'pensa',
    'planos',
    'PensaCodigoNao',
    JOVENS,
    async (p) => {
      await p.getByLabel('Código do jogo').fill('ZAP-ABD123')
      await botao(p, 'Entrar').click()
      await p.getByText('Este código não abriu um projeto.').waitFor()
    },
  ],
  [
    'pensa',
    'desligado',
    'PensaDesligado',
    ['explorador'],
    abrir('A conversa com o Zappy está desligada', 'Começar'),
  ],
  ['pensa', 'desligado', 'PensaDesligado', JOVENS],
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
    await conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      // Quase 400 telas com a ferramenta inteira: uma por vez passava de 15 minutos no CI.
      aoMesmoTempo: 3,
      // "Este computador não abre o 3D": o navegador de verdade responde que não tem o contexto.
      preparar: (contexto) =>
        contexto.addInitScript(() => {
          if (location.protocol === 'about:') return
          if (
            !new URLSearchParams(location.search).has('sem3d') &&
            sessionStorage.getItem('sem3d') !== '1'
          )
            return
          const original = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
            return tipo === 'webgl2' ? null : original.call(this, tipo, ...resto)
          }
        }),
      roteiros: TELAS.filter(
        ({ ferramenta, nome }) =>
          (!so || so.includes(ferramenta)) && (!soNome || soNome.includes(nome)),
      ).flatMap(({ ferramenta, cena, nome, faixas, toques, larguras }) =>
        faixas
          .filter((faixa) => !soFaixa || soFaixa.includes(faixa))
          .map((faixa) => ({
            nome: `${nome}-${faixa}`,
            endereco: `faixa=${faixa}&tela=${ferramenta}&cena=${cena}${nome === 'EdSem3D' ? '&sem3d' : ''}`,
            toques,
            larguras,
          })),
      ),
    })
  },
)
console.log('As galerias de verdade conferidas no navegador.')
