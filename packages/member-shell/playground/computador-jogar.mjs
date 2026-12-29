/**
 * Joga cada rodada da página solta com toques de verdade: primeiro confere sem fazer nada, depois
 * confere pela metade, e por fim faz o caminho certo e confere. Falha se um toque não existe, se a
 * tela guarda outra ação, se o errado passa ou se o certo não passa.
 * `node playground/computador-jogar.mjs [largura]x[altura] [filtro da chave]`
 */
import { abrir, emLotes } from './computador-navegador.mjs'

const [medida = '1280x800', filtro = ''] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
const { chrome, base, fechar } = await abrir()
const contexto = await chrome.newContext({ viewport: { width, height }, locale: 'pt-BR' })
contexto.setDefaultTimeout(2500)
contexto.setDefaultNavigationTimeout(20_000)

const jogador = (p) => {
  const pc = () => p.evaluate(() => window.PC)
  const janela = () => p.locator('.kz-programa[data-em-uso="true"]:not([hidden])').last()
  /** O nome de cada programa na barra, aprendido quando ele abre. */
  const NOMES = {}
  const naFrente = async () => {
    const atual = p.locator('.kz-barra-do-pc button[aria-current]')
    return (await atual.count()) ? atual.first().getAttribute('aria-label') : null
  }
  const programa = async (app) => {
    const atual = await naFrente()
    if (atual && NOMES[app] === atual) return
    const { config } = await pc()
    const mesa = p.locator('.kz-programas button')
    if (!(await mesa.count())) await p.locator('.kz-barra-do-pc button').first().click()
    await mesa.nth(config.apps.indexOf(app)).click()
    NOMES[app] = await naFrente()
  }
  /** O comando da janela; no celular, os últimos moram em "Mais comandos". */
  const comando = async (nome) => {
    const alvo = janela().getByRole('button', { name: nome }).first()
    if (!(await alvo.isVisible()))
      await janela().getByRole('button', { name: 'Mais comandos' }).click()
    await alvo.click()
  }
  const arquivo = async (id) => {
    const { s } = await pc()
    return s.files.find((f) => f.id === id)
  }
  const nomeDe = async (lugar) =>
    lugar === 'pc' ? 'Este PC' : lugar === 'nuvem' ? 'Nuvem' : (await arquivo(lugar)).name
  /** Toca no arquivo pela posição dele na pasta aberta. */
  const tocarArquivo = async (id) => {
    const { s } = await pc()
    const f = s.files.find((x) => x.id === id)
    const n = s.files.filter((x) => x.folder === f.folder).indexOf(f)
    await janela().locator('.kz-arquivos button, .kz-lista-de-arquivos tbody button').nth(n).click()
  }
  const irPara = async (lugar) => {
    await programa('Arquivos')
    const voltar = janela().getByRole('button', { name: /^Voltar (para|aos arquivos)/ })
    if (await voltar.count()) await voltar.first().click()
    if (lugar === 'pc' || lugar === 'nuvem')
      return janela()
        .locator('.kz-lugares-do-pc button')
        .nth(lugar === 'pc' ? 0 : 1)
        .click()
    const pasta = await arquivo(lugar)
    await janela()
      .locator('.kz-lugares-do-pc button')
      .nth(pasta.folder === 'nuvem' ? 1 : 0)
      .click()
    await tocarArquivo(lugar)
    await comando('Abrir')
  }
  const escolher = async (valor) => {
    const ids = valor.split(',')
    await irPara((await arquivo(ids[0])).folder)
    if (ids.length > 1) await comando('Escolher vários')
    for (const id of ids) await tocarArquivo(id)
  }
  const escrever = (rotulo, texto) => janela().getByLabel(rotulo, { exact: true }).fill(texto)
  const levarAte = async (rotulo, valor) => {
    const grupo = janela().getByRole('group', { name: rotulo, exact: true })
    for (let n = 0; n < 60; n++) {
      const agora = Number((await grupo.locator('output').textContent()).replace(/\D/g, ''))
      if (agora === Number(valor)) return
      await grupo.getByRole('button', { name: agora < valor ? /^Aumentar/ : /^Diminuir/ }).click()
    }
    throw new Error(`${rotulo} não chegou a ${valor}`)
  }
  const EDITOR = { texto: 'Texto', projeto: 'Desenho', imagem: 'Desenho', slides: 'Slides' }
  const desenhar = async (folha) => {
    const { s } = await pc()
    const antes = s.values['rascunho:Desenho'] ?? '0'.repeat(folha.length)
    const cores = janela().getByRole('group', { name: 'Cores' }).getByRole('button')
    const quantas = await cores.count()
    for (const cor of new Set(folha)) {
      const casas = [...folha].flatMap((x, i) => (x === cor && antes[i] !== cor ? [i] : []))
      if (!casas.length) continue
      await cores.nth(cor === '0' ? quantas - 1 : Number(cor) - 1).click()
      for (const i of casas) await janela().locator('[data-casa]').nth(i).click()
    }
  }
  const slides = async (textos) => {
    for (const [i, texto] of textos.split('~').entries()) {
      await janela().getByRole('list', { name: 'Slides' }).getByRole('button').nth(i).click()
      await janela().locator('.kz-slides-do-pc textarea').fill(texto)
    }
  }
  /** As linhas que a missão já começa ("Vantagem:"), cada uma com o seu campo. */
  const texto = async (corpo) => {
    const { config } = await pc()
    const comecos = config.write?.lines
    if (!comecos) return escrever('Texto', corpo)
    for (const [i, linha] of corpo.split('\n').entries())
      await janela()
        .locator('.kz-folha-do-pc textarea')
        .nth(i)
        .fill(linha.slice(comecos[i].length).trim())
  }
  const painel = async () => {
    const { config } = await pc()
    await programa(config.apps.find((a) => !['Calculadora', 'Arquivos'].includes(a)))
  }
  const doPainel = (seletor) => async (valor) => {
    await painel()
    await janela().locator(seletor).nth(Number(valor)).click()
  }
  const naTabela = async (nome) => {
    await painel()
    await comando(nome)
  }
  const FAZER = {
    abrir: async (id) => {
      await escolher(id)
      await comando('Abrir')
    },
    copiar: async (ids) => {
      await escolher(ids)
      await comando('Copiar')
    },
    recortar: async (ids) => {
      await escolher(ids)
      await comando('Recortar')
    },
    colar: async (lugar) => {
      const nome = await nomeDe(lugar)
      const onde = p.getByRole('navigation', { name: 'Para onde vai' })
      if (await onde.count()) await onde.getByRole('button', { name: nome, exact: true }).click()
      const lugares = janela().locator('.kz-dois-lugares button')
      if (await lugares.count()) return lugares.nth(lugar === 'pc' ? 0 : 1).click()
      await comando('Colar')
      const repetido = p.getByRole('button', { name: 'Ficar com os dois' })
      if (await repetido.count()) await repetido.click()
    },
    trocar: async (lugar) => {
      const nome = await nomeDe(lugar)
      const onde = p.getByRole('navigation', { name: 'Para onde vai' })
      if (await onde.count()) await onde.getByRole('button', { name: nome, exact: true }).click()
      await comando('Colar')
      await p.getByRole('button', { name: 'Trocar o antigo' }).click()
    },
    versao: async (qual, id) => {
      await escolher(id)
      await comando('Versões')
      const { versions } = await arquivo(id)
      await janela()
        .locator('.kz-versoes aside li button')
        .nth(versions.findIndex((v) => v.id === qual))
        .click()
      await comando('Restaurar esta versão')
    },
    nova: async (nome, lugar) => {
      await irPara(lugar)
      await comando('Nova pasta')
      await escrever('Nome da pasta', nome)
      await p.keyboard.press('Enter')
    },
    acesso: async (valor, id) => {
      await escolher(id)
      await comando('Compartilhar')
      const frase = { 'Só eu': 'Só eu', Leitura: 'A equipe só lê', Edição: 'A equipe pode mudar' }
      await janela().getByRole('button', { name: frase[valor], exact: true }).click()
    },
    saida: async (qual) => {
      await programa((await pc()).config.apps.includes('Música') ? 'Música' : 'Ajustes')
      await janela()
        .getByRole('group', { name: 'De onde sai o som' })
        .getByRole('button')
        .nth(qual === 'Fones' ? 0 : 1)
        .click()
    },
    renomear: async (nome, id) => {
      await escolher(id)
      await comando('Renomear')
      await escrever('Novo nome', nome)
      await p.keyboard.press('Enter')
    },
    excluir: async (ids) => {
      await escolher(ids)
      await comando('Excluir')
    },
    restaurar: async (id) => {
      await programa('Lixeira')
      await tocarArquivo(id)
      await comando('Restaurar')
    },
    busca: async (texto) => {
      await programa('Navegador')
      await janela().locator('.kz-busca-do-pc input').fill(texto)
      await p.keyboard.press('Enter')
    },
    pagina: async (id) => {
      await programa('Navegador')
      const { config } = await pc()
      const { title } = config.pages.find((x) => x.id === id)
      const voltar = janela().getByRole('button', { name: 'Voltar', exact: true })
      if (!(await janela().getByRole('button', { name: title }).count())) await voltar.click()
      await janela().getByRole('button', { name: title }).first().click()
    },
    citar: () => comando('Citar esta fonte'),
    net: async () => {
      await programa('Ajustes')
      await janela().getByRole('switch').click()
    },
    anexo: async (id) => {
      await programa('Mensagens')
      const { config } = await pc()
      const { name } = config.files.find((f) => f.id === id)
      await janela().getByRole('button', { name }).first().click()
    },
    enviar: async (texto) => {
      await programa('Mensagens')
      await escrever('Recado', texto)
      await comando('Enviar')
    },
    salvar: async (tudo, lugar) => {
      const [tipo, nome, ...resto] = tudo.split('|')
      const corpo = resto.join('|')
      await programa(EDITOR[tipo])
      if (tipo === 'texto') await texto(corpo)
      else if (tipo === 'slides') await slides(corpo)
      else await desenhar(corpo)
      await escrever('Nome do arquivo', tipo === 'imagem' ? nome.replace(/\.png$/, '') : nome)
      await janela().getByLabel('Guardar em').selectOption(lugar)
      await comando(tipo === 'imagem' ? 'Exportar imagem' : /^Salvar/)
    },
    rascunho: async (corpo, editor) => {
      await programa(editor)
      if (editor === 'Texto') await texto(corpo)
      else if (editor === 'Slides') await slides(corpo)
      else if (editor === 'Desenho') await desenhar(corpo)
      else await escrever('Recado', corpo)
    },
    apresentar: async (textos) => {
      await programa('Slides')
      await slides(textos)
      await comando('Apresentar')
      await p.getByRole('button', { name: 'Sair da apresentação' }).click()
    },
    lado: async (n) => {
      await painel()
      await levarAte('Largura', n)
    },
    altura: async (n) => {
      await painel()
      await levarAte('Altura', n)
    },
    periodos: async (n) => {
      await painel()
      await levarAte(await janela().locator('.kz-valor-do-pc').getAttribute('aria-label'), n)
    },
    linha: doPainel('.kz-bancada-do-pc [aria-label="O que abrir"] button, .kz-edicao-do-pc'),
    voto: doPainel('.kz-opcoes-de-voto button, .kz-fila-de-votos'),
    produto: doPainel('.kz-carrinho-do-pc'),
    mes: async (n) => {
      await painel()
      await janela()
        .locator('.kz-momentos-do-pc button')
        .nth(n - 1)
        .click()
    },
    pago: async (valor) => {
      await painel()
      await escrever('Valor em reais', valor)
    },
    pix: () => comando('Pagar'),
    outroPix: () => comando('Fazer outro Pix'),
    contato: doPainel('.kz-contatos-do-pc button'),
    teste: () => comando('Guardar este teste'),
    quantidade: async (n) => {
      await painel()
      const { config } = await pc()
      await levarAte(config.panel.quantidade.nome, n)
    },
    ordem: () => naTabela('Maior primeiro'),
    soma: () => naTabela('Somar'),
    media: () => naTabela('Média'),
    filtro: () => naTabela(/^Só /),
    planta: doPainel('.kz-canteiro-do-pc button'),
    marca: doPainel('.kz-semana-do-pc button'),
    moeda: doPainel('.kz-moedas-do-pc button'),
    nota: doPainel('.kz-bancada-do-pc .kz-linha button'),
    porcento: () => comando(/porcento|%/i),
    cel: async (valor, i) => {
      await painel()
      await janela().locator('.kz-planilha-do-pc input').nth(i).fill(valor)
    },
    grafico: async (qual) => {
      await painel()
      await comando({ 1: 'Somar', 2: 'Gráfico de barras', 3: 'Média' }[qual])
    },
    campo: async (texto, id) => {
      const { config } = await pc()
      const fora = config.fields.filter((f) => !f.inside)
      const i = fora.findIndex((f) => f.id === id)
      const { choices } = fora[i]
      await p
        .locator('.kz-pergunta-do-pc')
        .nth(i)
        .locator('button')
        .nth(choices.indexOf(texto))
        .click()
    },
  }
  return async ([chave, valor]) => {
    const [acao, alvo = ''] = chave.split(':')
    if (!FAZER[acao]) throw new Error(`o jogador não conhece ${chave}`)
    await FAZER[acao](valor, alvo).catch((e) => {
      throw new Error(`${chave}=${valor}: ${e.message.split('\n').slice(0, 3).join(' ')}`)
    })
  }
}

const inicio = await contexto.newPage()
await inicio.goto(base)
const rodadas = await inicio.evaluate(() =>
  window.MISSOES.map(({ arquivo, chave, rodada, solution }) => ({
    arquivo,
    chave,
    rodada,
    caminho: solution.example,
  })),
)
await inicio.close()
const escolhidas = rodadas.filter((r) => `${r.arquivo} ${r.chave} r${r.rodada}`.includes(filtro))
const falhas = []
await emLotes(escolhidas, 6, async ({ arquivo, chave, rodada, caminho }) => {
  const p = await contexto.newPage()
  const onde = `${arquivo} ${chave} r${rodada}`
  const errar = (o) => falhas.push(`${onde}: ${o}`)
  p.on('pageerror', (e) => errar(`erro de execução: ${e.message}`))
  try {
    await p.goto(`${base}?${new URLSearchParams({ m: arquivo, a: chave, r: rodada })}`)
    await p.waitForSelector('.kz-computador')
    const conferir = () => p.getByRole('button', { name: 'Conferir', exact: true }).click()
    const passou = () => p.evaluate(() => window.PC.passou)
    const balao = () => p.locator('.kz-balao__resposta').textContent()
    await conferir()
    if (await passou()) errar('conferiu sem nenhuma ação')
    if (!/Falta/.test(await balao())) errar(`sem jogar, o balão disse: ${await balao()}`)
    const fazer = jogador(p)
    const metade = Math.max(1, Math.floor(caminho.length / 2))
    for (const [i, c] of caminho.entries()) {
      if (i === metade) {
        await conferir()
        if ((await passou()) === 'passed') errar(`passou na ação ${i} de ${caminho.length}`)
        else if ((await balao()).length < 12) errar(`dica curta: ${await balao()}`)
        await p.getByRole('button', { name: 'Tentar de novo' }).click()
      }
      await fazer(c)
    }
    await conferir()
    if ((await passou()) !== 'passed')
      errar(`o caminho certo não passou: ${await balao().catch(() => 'sem balão')}`)
  } catch (e) {
    errar(e.message.split('\n')[0])
  }
  await p.close()
})
await fechar()
console.log(`${medida}: ${escolhidas.length} rodadas jogadas, ${falhas.length} falhas`)
for (const f of falhas.slice(0, 40)) console.log(`- ${f}`)
process.exitCode = falhas.length ? 1 : 0
