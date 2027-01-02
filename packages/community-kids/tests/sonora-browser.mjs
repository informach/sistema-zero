import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O Sonora nas sete faixas, no Chromium: "Minhas músicas", a mesa, as janelas e o bloco da aula, e o
 * que não pode se perder. `--fotos` guarda tudo em `.cache/fase1-familias/sonora/`; `--so=SonEd` roda
 * uma tela, `--faixa=faisca`, uma faixa, e `--sem-telas`, só o comportamento.
 */
const opcao = (nome) =>
  process.argv.find((arg) => arg.startsWith(`--${nome}=`))?.slice(nome.length + 3)
const so = opcao('so')
const soFaixa = opcao('faixa')

const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const PEQUENOS = FAIXAS.slice(0, 2)
const JOVENS = FAIXAS.slice(2)
const MESA = [1440, '1366x650', '1024x768', 834, 390, 320]
const TRES = [1440, 834, 390]

const botao = (page, name) => page.getByRole('button', { name, exact: true })
const tocar = (name) => (page) => botao(page, name).click()
/** O cartão da galeria também diz a frase dele. */
const cartao = (page, nome) => page.getByRole('button', { name: new RegExp(`^${nome}`) }).first()
const abrir = (nome) => (page) => cartao(page, nome).click()
/** O botão se chama como a música: quem diz o que ele faz é a dica. */
const mudarNome = (page) => page.getByTitle('Mudar o nome').click()
const aba = (name) => (page) => page.getByRole('tab', { name, exact: true }).click()
/** Na tela estreita, o que não cabe na barra fica em "Mais opções". */
const daBarra = (name) => async (page) => {
  // A barra também pode recolher ações em 1024 px, conforme a largura do título.
  const mais = botao(page, 'Mais opções')
  await botao(page, name).or(mais).first().waitFor()
  if (!(await botao(page, name).isVisible())) await mais.click()
  await botao(page, name).click()
}

/** Todas as casas e todos os sons têm o tamanho do dedo, menos no celular de 320. */
async function casasDoDedo(page, cabe = 43.5) {
  if (page.viewportSize().width < 380) return
  const menor = await page
    .locator('.son-casa, .son-barra, .son-guardado, .son-trilho')
    .evaluateAll((casas) =>
      Math.min(
        ...casas.map((casa) => {
          const { width, height } = casa.getBoundingClientRect()
          return Math.min(width, height)
        }),
      ),
    )
  assert.ok(menor >= cabe, `uma casa tem ${menor} px`)
}
/** No celular, a moldura da aula deixa as oito casas com 40 de largura e 44 de altura. */
const casasDaAula = (page) => casasDoDedo(page, page.viewportSize().width < 500 ? 39.5 : 43.5)
/** O Tocar cabe na tela sem rolar no computador, até no notebook baixo. */
async function tocarAVista(page) {
  await casasDoDedo(page)
  if (page.viewportSize().width < 1100) return
  const passou = await page.evaluate(() => {
    const pe = document
      .querySelector('.son-transporte,.sonora-piano footer,.labtitle')
      .getBoundingClientRect()
    const casas = [...document.querySelectorAll('.son-casa, .son-guardado')]
    const ultima = Math.max(0, ...casas.map((casa) => casa.getBoundingClientRect().bottom))
    return Math.round(Math.max(pe.bottom - innerHeight, ultima - pe.top))
  })
  assert.ok(passou <= 1, `o Tocar e as casas passam ${passou} px da dobra`)
}

/** [cena, nome da foto, faixas, toques, larguras] */
const TELAS = [
  ['cheia', 'SonGal', FAIXAS],
  ['vazia', 'SonGalVazia', FAIXAS],
  ['falha', 'SonGalNao', ['faisca', 'construtor']],
  ['aqui', 'SonGalAqui', ['explorador', 'arquiteto']],
  ['cheia', 'SonPronta', ['faisca'], abrir('Começar de uma pronta'), TRES],
  ['cheia', 'SonPronta', ['explorador'], abrir('Mudar uma pronta'), TRES],
  ['mesa', 'SonEd', FAIXAS, tocarAVista, MESA],
  ['mesa', 'SonRitmo', FAIXAS, comAba('Ritmo'), MESA],
  ['mesa', 'SonEfeitos', FAIXAS, comAba('Efeitos'), MESA],
  ['mesa', 'SonGrave', FAIXAS.slice(4), comAba('Baixo'), MESA],
  ['mesa', 'SonMix', FAIXAS.slice(5), comAba('Mixagem'), MESA],
  ['mesa', 'SonFim', FAIXAS, tocar('Pronto!'), TRES],
  ['mesa', 'SonVersoes', JOVENS, daBarra('Versões'), TRES],
  ['mesa', 'SonBaixar', JOVENS, daBarra('Baixar'), TRES],
  ['mesa', 'SonAdulto', PEQUENOS, comFim('Baixar'), TRES],
  ['mesa', 'SonNome', FAIXAS.slice(1, 3), mudarNome, [1440]],
  ['aula', 'SonAula', FAIXAS, casasDaAula, TRES],
]
function comAba(name) {
  return async (page) => {
    await aba(name)(page)
    await tocarAVista(page)
  }
}
function comFim(name) {
  return async (page) => {
    await botao(page, 'Pronto!').click()
    await botao(page, name).click()
  }
}

async function guardarNaoPerde({ novaPagina, origin }) {
  const page = await novaPagina()
  page.setDefaultTimeout(8000)
  await page.addInitScript(() => {
    const gravar = Storage.prototype.setItem
    Storage.prototype.setItem = function (chave, valor) {
      if (window.cheio && chave.startsWith('sz-sonora-v1:'))
        throw new DOMException('Sem espaço', 'QuotaExceededError')
      return gravar.call(this, chave, valor)
    }
  })
  const semEspaco = (cheio) =>
    page.evaluate((valor) => {
      window.cheio = valor
    }, cheio)
  const guardadas = () =>
    page.evaluate(() => {
      const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
      return chave ? JSON.parse(localStorage.getItem(chave)).lista.map((m) => m.nome) : []
    })
  await page.setViewportSize({ width: 1440, height: 960 })

  // Uma música nova, com nome.
  await page.goto(`${origin}/?faixa=realizador&cena=guarda`)
  await botao(page, 'Nova música').first().click()
  await page.getByRole('textbox', { name: 'Nome da música' }).fill('Minha trilha')
  await botao(page, 'Criar').click()
  const grade = page.locator('.sheet')
  const altura = await grade.evaluate((el) => el.clientHeight)
  await grade.click({ position: { x: 8, y: altura - 16 } })
  await botao(page, 'Alongar nota').waitFor()

  // A versão que não coube não aparece como guardada.
  await botao(page, 'Versões').click()
  await semEspaco(true)
  await botao(page, 'Guardar esta versão').click()
  await page.getByText('Esta versão não foi guardada. Tente de novo.').waitFor()
  assert.equal(await botao(page, 'Voltar para esta').count(), 0)
  await semEspaco(false)
  await botao(page, 'Guardar esta versão').click()
  await page.getByText('Versão guardada.').waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir Minha trilha' }).first().click()
  await botao(page, 'Versões').click()
  assert.equal(await botao(page, 'Voltar para esta').count(), 1)
  await page.keyboard.press('Escape')

  // Sem espaço, voltar não pode deixar a única cópia na memória para trás.
  await semEspaco(true)
  await mudarNome(page)
  await page.getByRole('textbox', { name: 'Nome da música' }).fill('Minha edição')
  await botao(page, 'Guardar').click()
  await botao(page, 'Voltar para Minhas músicas').click()
  await page.getByText('A música não foi guardada.').waitFor()
  assert.equal(await page.locator('.son-mesa,.sonora-piano').count(), 1)
  await semEspaco(false)
  await botao(page, 'Voltar para Minhas músicas').click()
  await page.getByRole('button', { name: 'Abrir Minha edição' }).first().waitFor()
  assert.deepEqual(await guardadas(), ['Minha edição'])

  // O endereço que Criar abre leva direto à música.
  const id = await page.evaluate(() => {
    const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
    return JSON.parse(localStorage.getItem(chave)).lista[0].id
  })
  await page.goto(`${origin}/?faixa=realizador&cena=guarda&musica=${id}`)
  await page.locator('.son-mesa,.sonora-piano').waitFor()

  // Na Faísca, quem entra e sai sem pôr nenhum som não deixa uma música vazia para trás.
  await page.goto(`${origin}/?faixa=faisca&cena=vazia`)
  await page.goto(`${origin}/?faixa=faisca&cena=guarda`)
  await cartao(page, 'Fazer música').click()
  await page.locator('.son-mesa,.sonora-piano').waitFor()
  await botao(page, 'Voltar para Minhas músicas').click()
  assert.deepEqual(await guardadas(), [])
  await cartao(page, 'Fazer música').click()
  await botao(page, 'Pôr Dó').click()
  await botao(page, 'Voltar para Minhas músicas').click()
  assert.equal((await guardadas()).length, 1)
  // Só um aviso para o leitor de tela. Os controles de cada faixa já funcionam.
  for (const faixa of FAIXAS) {
    await page.goto(`${origin}/?faixa=${faixa}&cena=vazia&segurarLista`)
    await page.getByRole('status').filter({ hasText: 'Buscando suas músicas' }).waitFor()
    const nome =
      faixa === 'faisca'
        ? 'Fazer música'
        : faixa === 'explorador'
          ? 'Começar do zero'
          : faixa === 'construtor' || faixa === 'inventor'
            ? 'Novo projeto'
            : 'Nova música'
    assert.ok(await cartao(page, nome).isEnabled(), faixa)
    await page.evaluate(() => window.dispatchEvent(new Event('liberar-lista')))
  }
  // Sem cópia local, começar antes da resposta. A lista tardia não fecha a mesa.
  await page.goto(`${origin}/?faixa=faisca&cena=vazia&segurarLista`)
  await page.getByRole('status').filter({ hasText: 'Buscando suas músicas' }).waitFor()
  await cartao(page, 'Fazer música').click()
  await botao(page, 'Pôr Dó').click()
  await page.evaluate(() => window.dispatchEvent(new Event('liberar-lista')))
  await page.locator('html[data-buscando]').waitFor({ state: 'detached' })
  await botao(page, 'Voltar para Minhas músicas').click()
  assert.equal((await guardadas()).length, 1)
  // Com destino explícito, não disputar a mesa com a música que precisa baixar.
  await page.goto(`${origin}/?faixa=faisca&cena=vazia&segurarLista&musica=pendente`)
  await page.locator('html[data-buscando]').waitFor()
  assert.equal(await cartao(page, 'Fazer música').count(), 0)
  await page.evaluate(() => window.dispatchEvent(new Event('liberar-lista')))
  await page.close()
}

async function editarPistas({ novaPagina, origin }) {
  const page = await novaPagina()
  page.setDefaultTimeout(7000)
  const erros = []
  page.on('pageerror', (e) => erros.push(e.message))
  for (const faixa of FAIXAS) {
    await page.setViewportSize({ width: 1366, height: 650 })
    await page.goto(`${origin}/?faixa=${faixa}&cena=mesa`)
    await page.locator('.son-mesa,.sonora-piano').waitFor()
    if (PEQUENOS.includes(faixa)) {
      const casa = (c, i) => page.getByRole('button', { name: new RegExp(`^${c}, casa ${i},`) })
      const longa = faixa === 'faisca' ? 'Comprida' : 'Longa'
      await casa('Melodia', 1).click()
      await botao(page, longa).click()
      await botao(page, 'Pôr Ré').click()
      if (faixa === 'explorador') await botao(page, 'Usar Ré').click()
      assert.equal(await botao(page, longa).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('dialog[open],[role=dialog]').count(), 0)
      await aba('Ritmo')(page)
      await botao(page, 'Pôr Bumbo').click()
      await casa('Efeitos', 1).click()
      await botao(page, 'Pôr Moeda').click()
      await botao(page, 'Tirar').click()
      await botao(page, 'Melodia, casa 1, Ré').waitFor()
      await botao(page, 'Ritmo, casa 1, Bumbo').waitFor()
      await botao(page, 'Efeitos, casa 1, vazia').waitFor()
      await casa('Melodia', 1).click()
      for (const width of [320, 360, 390, 620, 768, 1000, 1024, 1184, 1366]) {
        await page.setViewportSize({ width, height: width < 1000 ? 844 : 650 })
        await page.waitForTimeout(110)
        const quebras = await page
          .locator('.son-duracao button,.son-escolhas[data-instrumentos] span')
          .evaluateAll((els) =>
            els
              .filter((el) => {
                const r = document.createRange()
                r.selectNodeContents(el.lastChild)
                return r.getClientRects().length > 1 || el.scrollWidth > el.clientWidth + 1
              })
              .map((el) => el.innerText),
          )
        assert.deepEqual(quebras, [], `${faixa} ${width} ${quebras}`)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      await page.setViewportSize({ width: 390, height: 844 })
      await botao(page, 'Próximas casas').click()
      await botao(page, 'Casas anteriores').click()
      await botao(page, 'Melodia, casa 1, Ré').waitFor()
    } else if (faixa !== 'construtor') {
      await aba('Melodia')(page)
      const nota = page.locator('.sheet .block').first()
      const largura = () => nota.evaluate((el) => el.getBoundingClientRect().width)
      const inicial = await largura()
      await nota.click()
      await botao(page, 'Alongar nota').click()
      assert.ok((await largura()) > inicial)
      await botao(page, 'Desfazer').click()
      assert.equal(await largura(), inicial)
      // A borda inteira muda a duração. Fora da alça, a nota ainda pode ser movida.
      await nota.scrollIntoViewIfNeeded()
      const arrastar = async (direita, altura, dx) => {
        const r = await nota.boundingBox()
        const x = r.x + (direita ? r.width - 6 : r.width / 2)
        const y = r.y + altura * r.height
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + dx, y, { steps: 5 })
        await page.mouse.up()
        return nota.boundingBox()
      }
      const antes = await nota.boundingBox()
      const longa = await arrastar(true, 0.2, 120)
      assert.equal(longa.x, antes.x, faixa)
      assert.equal(longa.y, antes.y, faixa)
      assert.ok(longa.width > antes.width, faixa)
      const curta = await arrastar(true, 0.8, -120)
      assert.equal(curta.x, antes.x, faixa)
      assert.equal(curta.y, antes.y, faixa)
      assert.ok(curta.width > 0 && curta.width < longa.width, faixa)
      await botao(page, 'Desfazer').click()
      assert.equal(await largura(), longa.width, faixa)
      await botao(page, 'Desfazer').click()
      assert.equal(await largura(), inicial, faixa)
      const movida = await arrastar(false, 0.5, 120)
      assert.ok(movida.x > antes.x, faixa)
      assert.equal(movida.width, antes.width, faixa)
      await botao(page, 'Desfazer').click()
      await botao(page, 'Copiar pista').click()
      await botao(page, 'Copiar para a parte B').click()
      assert.equal(await botao(page, 'B').getAttribute('aria-pressed'), 'true')
      if (['inventor', 'arquiteto'].includes(faixa)) {
        await aba('Arranjo')(page)
        await botao(page, 'Ritmo da parte A').click()
      } else {
        await aba('Mixagem')(page)
        if (faixa === 'visionario') await botao(page, 'Mixagem completa').click()
        await page.getByRole('slider', { name: 'Volume Baixo' }).waitFor()
        await aba('Ritmo')(page)
      }
      await page.locator('.sheet').waitFor()
    } else {
      await aba('Melodia')(page)
      const nota = botao(page, 'Dó, passo 1')
      await nota.click()
      await botao(page, 'Alongar nota').click()
      assert.equal(await botao(page, 'Dó, passo 2').getAttribute('aria-pressed'), 'true')
      const ponta = await botao(page, 'Dó, passo 2').locator('.son-alca').boundingBox()
      const x = ponta.x + ponta.width / 2,
        y = ponta.y + ponta.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 120, y, { steps: 5 })
      await page.mouse.up()
      assert.equal(await botao(page, 'Dó, passo 3').getAttribute('aria-pressed'), 'true')
      const fim = await page.locator('.son-casa[data-selecionada] .son-alca').boundingBox()
      await page.mouse.move(fim.x + fim.width / 2, fim.y + fim.height / 2)
      await page.mouse.down()
      await page.mouse.move(x, y, { steps: 5 })
      await page.mouse.up()
      assert.equal(await botao(page, 'Dó, passo 3').getAttribute('aria-pressed'), 'false')
      assert.equal(await page.locator('.son-casa[data-selecionada]').count(), 2)
      await botao(page, 'Desfazer').click()
      assert.equal(await botao(page, 'Dó, passo 3').getAttribute('aria-pressed'), 'true')
      await botao(page, 'Desfazer').click()
      assert.equal(await botao(page, 'Dó, passo 3').getAttribute('aria-pressed'), 'false')
      await aba('Juntar')(page)
      const comecos = await page
        .locator('.son-trechos > button:first-child')
        .evaluateAll((botoes) => botoes.map((b) => Math.round(b.getBoundingClientRect().left)))
      assert.equal(new Set(comecos).size, 1)
      await botao(page, 'Editar Ritmo, parte A').click()
      await botao(page, 'Bumbo, passo 1').waitFor()
    }
    await botao(page, 'Tocar').click()
    await botao(page, 'Pausar').waitFor()
    await botao(page, 'Parar').click()
  }
  assert.deepEqual(erros, [])
  await page.close()
}

// O Laser de uma música salva usa o motor anterior. O de uma nova inclui a cauda do eco.
async function conferirEfeitos({ novaPagina, origin }) {
  for (const [cena, tamanho] of [
    ['guarda', 55566],
    ['mesa', 18081],
  ]) {
    const page = await novaPagina()
    page.setDefaultTimeout(6000)
    await page.addInitScript(() => {
      const proto = AudioBufferSourceNode.prototype
      const start = proto.start
      proto.start = function (...args) {
        if (this.buffer) window.previaSonora = Array.from(this.buffer.getChannelData(0))
        return start.apply(this, args)
      }
    })
    await page.goto(`${origin}/?faixa=inventor&cena=${cena}`)
    if (cena === 'guarda') {
      await botao(page, 'Novo projeto').first().click()
      await page.getByRole('textbox', { name: 'Nome da música' }).fill('Teste do Laser')
      await botao(page, 'Criar').click()
    }
    await aba('Efeitos')(page)
    async function ouvir() {
      await page.evaluate(() => {
        window.previaSonora = null
      })
      await botao(page, 'Ouvir').first().click()
      await page.waitForFunction(() => !!window.previaSonora)
      return page.evaluate(() => window.previaSonora)
    }
    for (const label of ['Laser', 'Pulo', 'Moeda', 'Bolha', 'Estrela', 'Robô', 'Impacto']) {
      await page.locator('select[aria-label="Sons desta música"]').selectOption({ label })
      const antes = await ouvir()
      if (label === 'Laser') assert.equal(antes.length, tamanho)
      const [arquivo] = await Promise.all([
        page.waitForEvent('download'),
        botao(page, 'Baixar efeito').click(),
      ])
      const wav = readFileSync(await arquivo.path())
      assert.equal(wav.length, 44 + antes.length * 4)
      // O WAV estéreo pode ter um ganho diferente e é quantizado em 16 bits.
      let aa = 0,
        ab = 0,
        bb = 0
      for (const [i, a] of antes.entries()) {
        const b = wav.readInt16LE(44 + i * 4)
        aa += a * a
        ab += a * b
        bb += b * b
      }
      assert.ok(ab / Math.sqrt(aa * bb) > 0.99999)
      await botao(page, 'Criar variação').click()
      assert.deepEqual(await ouvir(), antes, label)
    }
    await page.close()
  }
}

async function duplicarDoZero({ novaPagina, origin }) {
  const page = await novaPagina()
  page.setDefaultTimeout(6000)
  await page.setViewportSize({ width: 1366, height: 900 })
  for (const faixa of FAIXAS.slice(4)) {
    await page.goto(`${origin}/?faixa=${faixa}&cena=mesa`)
    await aba('Efeitos')(page)
    for (const acao of [
      'Do zero',
      'Inserir na música',
      'Duplicar parte',
      'Editar som',
      'Opções de Efeito 1',
      'Duplicar',
    ]) {
      await botao(page, acao).click()
    }
    await botao(page, 'Usar na parte A').waitFor()
    await page.goto(`${origin}/?faixa=${faixa}&cena=guarda&musica=musica-0`)
    await aba('Efeitos')(page)
    await botao(page, 'Efeito 1 · cópia').first().click()
    await botao(page, 'Opções de Efeito 1 · cópia').click()
    await botao(page, 'Renomear').click()
    await page.getByRole('textbox', { name: 'Nome do efeito' }).fill('Sinal')
    await botao(page, 'Salvar nome').click()
    await page.reload()
    await aba('Efeitos')(page)
    await botao(page, 'Sinal').first().click()
    await botao(page, 'Usar na parte A').waitFor()
    assert.equal(await botao(page, 'Usar na parte B').count(), 0)
    await botao(page, 'Usar na parte C').click()
    await botao(page, 'Confirmar troca').click()
    await botao(page, 'Editar som').click()
    await botao(page, 'Usar na parte A').waitFor()
    assert.equal(await botao(page, 'Usar na parte C').count(), 0)
  }
  await page.close()
}

async function conferirMidi({ novaPagina, origin }) {
  const page = await novaPagina()
  page.setDefaultTimeout(10000)
  for (const [faixa, cena] of [
    ['visionario', 'mesa'],
    ['realizador', 'aula'],
    ['realizador', 'mesa'],
  ]) {
    await page.goto(`${origin}/?faixa=${faixa}&cena=${cena}`)
    await page.locator('.sonora-piano').waitFor()
    if (faixa !== 'realizador' || cena === 'aula') {
      const mais = botao(page, 'Mais opções')
      if (await mais.isVisible()) await mais.click()
      assert.equal(await botao(page, 'MIDI').count(), 0)
    }
  }
  await daBarra('MIDI')(page)
  await page.getByRole('button', { name: /Experimentar com um exemplo/ }).click()
  await page.getByLabel('Destino de Ritmo').selectOption('-1')
  await page.getByText(/20 notas ·/).waitFor()
  await botao(page, 'Ouvir prévia').click()
  await botao(page, 'Importar música').click()
  await page.locator('.son-midi').waitFor({ state: 'detached' })
  await daBarra('Baixar')(page)
  await botao(page, 'Baixar música em MIDI').click()
  const download = page.waitForEvent('download')
  await botao(page, 'Baixar MIDI').click()
  const file = await download
  assert.match(file.suggestedFilename(), /\.mid$/)
  await aba('Importar')(page)
  await page.locator('.son-midi input[type=file]').setInputFiles(await file.path())
  await page.getByText(/20 notas ·/).waitFor()
  await botao(page, 'Cancelar').click()
  await page.close()
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/sonora-browser.tsx',
    artifacts: 'sonora',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    emPartes: true,
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async (navegador) => {
    if (!so && !soFaixa) {
      await conferirMidi(navegador)
      await conferirEfeitos(navegador)
      await guardarNaoPerde(navegador)
      await editarPistas(navegador)
      await duplicarDoZero(navegador)
    }
    if (process.argv.includes('--sem-telas')) return
    await conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      aoMesmoTempo: 3,
      roteiros: TELAS.filter(([, nome]) => !so || nome === so).flatMap(
        ([cena, nome, faixas, toques, larguras]) =>
          faixas
            .filter((faixa) => !soFaixa || faixa === soFaixa)
            .map((faixa) => ({
              nome: `${nome}-${faixa}`,
              endereco: `faixa=${faixa}&cena=${cena}`,
              toques,
              larguras,
            })),
      ),
    })
  },
)
