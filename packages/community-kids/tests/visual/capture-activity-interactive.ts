import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { EXPLORADOR_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'

// Execute o serve-activity-interactive-preview.ts antes. Somente um servidor local de ensaio.
const base = 'http://127.0.0.1:4328'
const output = resolve(import.meta.dir, '../../tmp/activity-interactive-captures')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.ACTIVITY_CHROMIUM_PATH,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const errors: string[] = []
const templates = [
  ['ordering', 'missao-saber-explorador-explicar-caminho', 'blue'],
  ['grid', 'missao-saber-explorador-de-as-instrucoes', 'blue'],
  ['cycle', 'missao-saber-explorador-bloco-repete', 'blue'],
  ['squares', 'missao-saber-construtor-figuras-crescem', 'blue'],
  ['machine', 'missao-saber-inventor-maquina-instrucoes', 'pink'],
  ['obstacles', 'missao-saber-inventor-desvie-bloqueio', 'pink'],
] as const
try {
  for (const viewport of [
    { width: 1440, height: 1100 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    for (const [name, template, palette] of templates) {
      await page.goto(`${base}/?template=${template}&palette=${palette}`, {
        waitUntil: 'networkidle',
      })
      await page.getByRole('button', { name: 'Conferir resposta' }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      if (overflows) throw new Error(`Conteúdo sai da tela: ${name}, ${viewport.width}px`)
      const actions = await page
        .getByRole('button', {
          name: /Subir:|Descer:|Salvar resposta|Conferir resposta|Para cima|Para baixo|Para a direita|Para a esquerda/,
        })
        .all()
      for (const action of actions) {
        const box = await action.boundingBox()
        if (box && (box.height < 44 || box.width < 44))
          throw new Error(`Alvo de toque menor que 44px: ${name}`)
      }
      await page.screenshot({
        path: resolve(output, `${name}-${viewport.width}-${palette}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    // Caminho e padrão rodam com os componentes e o avaliador reais no servidor de ensaio.
    await page.goto(`${base}/?template=missao-saber-explorador-de-as-instrucoes`, {
      waitUntil: 'networkidle',
    })
    await page.getByRole('button', { name: 'Para cima', exact: true }).click({ clickCount: 2 })
    await page.getByRole('button', { name: 'Para a direita', exact: true }).click({ clickCount: 2 })
    await page.getByRole('button', { name: 'Conferir resposta' }).click()
    await page.getByText('Sua sequência levou o personagem ao destino.', { exact: false }).waitFor()
    await page.getByRole('button', { name: 'Concluir atividade' }).click()
    await page
      .getByText('Você concluiu esta atividade. Suas respostas continuam guardadas.')
      .waitFor()
    await page.close()
  }
  // Jogos da Faísca (Básico, Intermediário e Avançado): rodadas iniciais, cartões, abertura e trilha, em três tamanhos.
  let faisca = 0
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    const int = '&nivel=intermediario'
    const av = '&nivel=avancado'
    const screens = [
      ['faisca-abertura', '/?tela=abertura&jogo=5'],
      ['faisca-trilha', '/?tela=trilha'],
      ...Array.from({ length: 13 }, (_, index) => [
        `faisca-jogo-${index + 1}`,
        `/?jogo=${index + 1}`,
      ]),
      // Intermediário: a abertura com o cartão, a trilha verde, a rodada 1 e o cartão de cada jogo.
      ['faisca-int-abertura', `/?tela=abertura&jogo=2${int}`],
      ['faisca-int-trilha', `/?tela=trilha${int}`],
      ...Array.from({ length: 13 }, (_, index) => [
        `faisca-int-jogo-${index + 1}`,
        `/?jogo=${index + 1}${int}`,
      ]),
      ...Array.from({ length: 13 }, (_, index) => [
        `faisca-int-cartao-${index + 1}`,
        `/?jogo=${index + 1}${int}&rodada=3`,
      ]),
      // Avançado: a abertura, a trilha lilás, a rodada 1 e o cartão de cada jogo.
      ['faisca-av-abertura', `/?tela=abertura&jogo=7${av}`],
      ['faisca-av-trilha', `/?tela=trilha${av}&feitas=6`],
      ...Array.from({ length: 13 }, (_, index) => [
        `faisca-av-jogo-${index + 1}`,
        `/?jogo=${index + 1}${av}`,
      ]),
      ...Array.from({ length: 13 }, (_, index) => [
        `faisca-av-cartao-${index + 1}`,
        `/?jogo=${index + 1}${av}&rodada=3`,
      ]),
    ] as const
    for (const [name, path] of screens) {
      await page.goto(`${base}${path}`, { waitUntil: 'networkidle' })
      if (
        name.startsWith('faisca-jogo') ||
        name.startsWith('faisca-int-jogo') ||
        name.startsWith('faisca-int-cartao') ||
        name.startsWith('faisca-av-jogo') ||
        name.startsWith('faisca-av-cartao')
      )
        await page.locator('.fg-stage').waitFor()
      await page.evaluate(() => document.fonts.ready)
      // A área do jogo se mede de novo quando as fontes e o desenho assentam.
      await page.waitForTimeout(400)
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
        throw new Error(`Conteúdo sai da tela: ${name}, ${viewport.width}px`)
      // Nem escondido dentro do jogo: uma área que rola ou corta de lado também conta.
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.fg-stage *:not(.sr-only)')].some((element) => {
          const overflow = getComputedStyle(element).overflowX
          return overflow !== 'visible' && element.scrollWidth > element.clientWidth + 1
        }),
      )
      if (clipped) throw new Error(`Conteúdo cortado dentro do jogo: ${name}, ${viewport.width}px`)
      // A tela de jogo cabe na altura: nunca rola (o desenho diminui quando falta lugar).
      if (
        name.includes('jogo') || name.includes('cartao')
          ? await page.evaluate(
              () => document.documentElement.scrollHeight > window.innerHeight + 1,
            )
          : false
      )
        throw new Error(`A tela de jogo rola: ${name}, ${viewport.width}px`)
      // A prévia e as rodadas desenhadas da abertura são figuras (inertes, fora do toque). Os 44 px
      // valem onde o desenho não diminuiu (em tela baixa ele encolhe para caber sem rolar).
      const escala = await page.evaluate(() =>
        Number(document.querySelector('[data-fg-escala]')?.getAttribute('data-fg-escala') ?? 1),
      )
      const alvos = ':is(.fg-stage button, .fx-botao):not([inert] *, [aria-hidden="true"] *)'
      for (const action of escala < 1 ? [] : await page.locator(alvos).all()) {
        const box = await action.boundingBox()
        if (box && box.width > 0 && (box.height < 44 || box.width < 44))
          throw new Error(`Alvo de toque menor que 44px: ${name}, ${viewport.width}px`)
      }
      await page.screenshot({
        path: resolve(output, `${name}-${viewport.width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
      faisca++
    }
    await page.close()
  }
  // Explorador Básico: o mapa da expedição, a abertura e as 3 rodadas de cada jogo do catálogo, em
  // oito tamanhos. A tela de jogo nunca rola nem sai de lado; o mapa pode rolar no celular.
  let explorador = 0
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 375, height: 667 },
    { width: 360, height: 640 },
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    const ex = '&perfil=explorador'
    const screens = [
      ['explorador-trilha', `/?tela=trilha${ex}`],
      ['explorador-trilha-feitas', `/?tela=trilha${ex}&feitas=8`],
      ...EXPLORADOR_BASICO_ACTIVITIES.flatMap((jogo) => [
        [`explorador-abertura-${jogo.number}`, `/?tela=abertura&jogo=${jogo.number}${ex}`],
        ...jogo.rounds.map((_, index) => [
          `explorador-jogo-${jogo.number}-r${index + 1}`,
          `/?jogo=${jogo.number}${ex}&rodada=${index + 1}`,
        ]),
      ]),
    ] as const
    for (const [name, path] of screens) {
      await page.goto(`${base}${path}`, { waitUntil: 'networkidle' })
      const jogo = name.startsWith('explorador-jogo')
      if (jogo) await page.locator('.fg-stage').waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
        throw new Error(`Conteúdo sai da tela: ${name}, ${viewport.width}×${viewport.height}`)
      if (jogo) {
        const clipped = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('.fg-stage *:not(.sr-only)')].some(
            (element) => {
              // No retrato há também rótulos sr-only ativados por consulta de contêiner.
              if (
                element.clientWidth === 1 &&
                element.clientHeight === 1 &&
                [...element.classList].some((name) => name.endsWith(':sr-only'))
              )
                return false
              const overflow = getComputedStyle(element).overflowX
              return overflow !== 'visible' && element.scrollWidth > element.clientWidth + 1
            },
          ),
        )
        if (clipped)
          throw new Error(`Conteúdo cortado dentro do jogo: ${name}, ${viewport.width}px`)
        if (
          await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 1)
        )
          throw new Error(`A tela de jogo rola: ${name}, ${viewport.width}×${viewport.height}`)
      }
      await page.screenshot({
        path: resolve(output, `${name}-${viewport.width}x${viewport.height}.png`),
        fullPage: true,
        animations: 'disabled',
      })
      if (viewport.width === 360 && name === 'explorador-jogo-2-r2') {
        // O desenho antes de encolher não deve contar como conteúdo abaixo do palco.
        const alvo = await page.getByRole('button', { name: 'Buraco 1: vazio' }).boundingBox()
        if (!alvo || Math.min(alvo.width, alvo.height) < 38)
          throw new Error('O vagão ficou pequeno demais para o toque')
      }
      if (viewport.width === 360 && name.endsWith('-r3')) {
        const testar = page.getByRole('button', { name: 'Testar no brinquedo' })
        // Um instantâneo não revela a oscilação entre a escala do jogo e o mínimo do tema.
        const estavel = await testar.evaluate(async (button) => {
          const initial = button.getBoundingClientRect()
          for (let i = 0; i < 8; i++) {
            await new Promise(requestAnimationFrame)
            const rect = button.getBoundingClientRect()
            if (rect.height < 44 || rect.height !== initial.height || rect.y !== initial.y)
              return false
          }
          return true
        })
        if (!estavel) throw new Error(`Botão do cartão pequeno ou instável: ${name}`)
        await testar.click()
        await page.getByRole('button', { name: 'Voltar ao cartão' }).click()
      }
      explorador++
    }
    await page.close()
  }
  // O texto do Ouvir não pode espremer a pergunta a ponto de o ônibus sumir abaixo da dobra.
  const pequeno = await browser.newPage({
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  })
  await pequeno.goto(`${base}/?jogo=2&nivel=intermediario`, { waitUntil: 'networkidle' })
  const viagemPequena = pequeno.getByRole('button', { name: 'Ver a viagem' })
  await viagemPequena.waitFor()
  const alvo = await viagemPequena.boundingBox()
  if (!alvo || alvo.height < 44 || alvo.y + alvo.height > 568)
    throw new Error('Ver a viagem precisa ficar visível com pelo menos 44px em 320 × 568')
  if (await pequeno.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1))
    throw new Error('A rodada do ônibus rola em 320 × 568')
  // O palco pode caber na janela e ainda cortar as cores e as contas nas laterais.
  await pequeno.setViewportSize({ width: 320, height: 640 })
  await pequeno.goto(`${base}/?jogo=4&nivel=avancado&rodada=2`, { waitUntil: 'networkidle' })
  const contas = pequeno.getByRole('group', { name: 'O bloco do colar' }).getByRole('button')
  const cores = pequeno.getByRole('group', { name: 'Cores', exact: true }).getByRole('button')
  await contas.first().waitFor()
  await cores.first().waitFor()
  for (const botao of [...(await contas.all()), ...(await cores.all())]) {
    const visivel = await botao.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return [r.left + 1, r.right - 1].every((x) =>
        el.contains(document.elementFromPoint(x, r.top + r.height / 2)),
      )
    })
    if (!visivel) throw new Error('O bloco do colar ou as cores estão cortados em 320 × 640')
  }
  for (const rodada of [1, 2]) {
    await pequeno.goto(`${base}/?jogo=5&nivel=intermediario&rodada=${rodada}`, {
      waitUntil: 'networkidle',
    })
    const celulas = pequeno.locator('[data-fg-cell]')
    await celulas.last().waitFor()
    const cabe = await celulas.evaluateAll((alvos) =>
      alvos.every((alvo) => {
        const r = alvo.getBoundingClientRect()
        return (
          r.width >= 44 &&
          r.height >= 44 &&
          alvo.contains(document.elementFromPoint(r.right - 1, r.y + r.height / 2))
        )
      }),
    )
    if (!cabe) throw new Error(`A asa direita não cabe em 320 × 640 na rodada ${rodada}`)
  }
  await pequeno.setViewportSize({ width: 320, height: 568 })
  // A grade da formiga oscilava entre duas alturas com a redução de movimento.
  // Verifica vários quadros seguidos: uma única leitura podia pegar o que coube.
  for (const jogo of FAISCA_AVANCADO_ACTIVITIES) {
    for (const rodada of [1, 2, 3]) {
      await pequeno.goto(`${base}/?jogo=${jogo.number}&nivel=avancado&rodada=${rodada}`)
      await pequeno.locator('[data-fg-escala]').waitFor()
      await pequeno.evaluate(() => document.fonts.ready)
      await pequeno.waitForTimeout(400)
      const cabe = await pequeno.evaluate(async () => {
        const raiz = document.documentElement
        for (let i = 0; i < 8; i++) {
          await new Promise(requestAnimationFrame)
          if (raiz.scrollWidth > innerWidth || raiz.scrollHeight > innerHeight + 1) return false
        }
        return true
      })
      if (!cabe)
        throw new Error(`Avançado rola em 320 × 568, jogo ${jogo.number}, rodada ${rodada}`)
      if (jogo.number === 3 && rodada === 1) {
        for (const nome of ['Pôr no prato: maçã', 'Tirar do prato: maçã']) {
          const botao = pequeno.getByRole('button', { name: nome })
          const area = await botao.boundingBox()
          if (!area || Math.min(area.width, area.height) < 44)
            throw new Error(`Botão da balança menor que 44px: ${nome}`)
          await botao.click()
        }
        await pequeno.getByRole('img', { name: 'Maçã no prato: 0' }).waitFor()
      }
    }
  }
  // Simulado do Arquiteto. A pausa precisa acomodar os dois comandos mesmo no retrato estreito.
  await pequeno.goto(`${base}/?simulado=arquiteto/exemplo`)
  await pequeno.getByRole('button', { name: 'Começar', exact: true }).click()
  for (let i = 0; i < 3; i++)
    await pequeno.getByRole('button', { name: 'Pular', exact: true }).click()
  const pausa = pequeno.locator('[data-simulado-arquiteto][data-tela="pausa"]')
  await pausa.waitFor()
  await pequeno.evaluate(() => document.fonts.ready)
  for (const name of ['Ver o plano', 'Mostrar o tempo']) {
    const area = await pausa.getByRole('button', { name, exact: true }).boundingBox()
    if (!area || area.x < 0 || area.x + area.width > 320 || area.height < 44)
      throw new Error(
        `Pausa do Arquiteto em 320 px: botão fora da tela ou pequeno demais (${name})`,
      )
  }
  await pequeno.close()

  // Os 13 cartões do Intermediário e os 13 do Avançado no celular: testar no brinquedo, voltar, errar (ouve o porquê
  // daquela alternativa, vindo do avaliador) e acertar até poder concluir.
  let cartoes = 0
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  phone.on('pageerror', (error) => errors.push(error.message))
  for (const [nivel, prefixo, activity] of [
    ...FAISCA_INTERMEDIARIO_ACTIVITIES.map((each) => ['intermediario', 'int', each] as const),
    ...FAISCA_AVANCADO_ACTIVITIES.map((each) => ['avancado', 'av', each] as const),
  ]) {
    const card = activity.rounds[2]?.solution.card
    if (!card) throw new Error(`Jogo ${activity.number} sem cartão`)
    await phone.goto(`${base}/?jogo=${activity.number}&nivel=${nivel}&rodada=3`, {
      waitUntil: 'networkidle',
    })
    await phone.getByRole('button', { name: 'Testar no brinquedo' }).click()
    await phone.getByRole('button', { name: 'Voltar ao cartão' }).click()
    const wrong = card.answer === 0 ? 1 : 0
    const option = (index: number) => phone.locator(`[data-fg-option="${index}"]`)
    // Como no canvas: tocar a alternativa já responde (sem Conferir).
    await option(wrong).click()
    await phone
      .getByText(card.reasons[wrong] ?? '', { exact: false })
      .first()
      .waitFor()
    await option(card.answer).click()
    // Uma rodada só (a do cartão): o acerto já é a última estrela.
    await phone.getByRole('button', { name: 'Ver as estrelas' }).waitFor()
    await phone.keyboard.press('Escape')
    if (await phone.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
      throw new Error(`Conteúdo sai da tela: cartão ${prefixo} ${activity.number}, 390px`)
    await phone.screenshot({
      path: resolve(output, `faisca-${prefixo}-cartao-${activity.number}-conferido-390.png`),
      fullPage: true,
      animations: 'disabled',
    })
    cartoes++
  }
  await phone.close()
  // A tela de jogo inteira (proposta "A tela é o jogo"): abertura com a gaveta do adulto, as três
  // rodadas com a festa de cada estrela, o Sair que guarda e a tela de fim com a próxima parada.
  let telas = 0
  const jogos = [
    ['b02', FAISCA_BASICO_ACTIVITIES[1], ''],
    ['i02', FAISCA_INTERMEDIARIO_ACTIVITIES[1], '&nivel=intermediario'],
  ] as const
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    const shot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
        throw new Error(`Conteúdo sai da tela: ${name}, ${viewport.width}px`)
      await page.screenshot({
        path: resolve(output, `faisca-tela-${name}-${viewport.width}.png`),
        fullPage: false,
        animations: 'disabled',
      })
      telas++
    }
    for (const [nome, jogo, nivel] of jogos) {
      if (!jogo) throw new Error(`Jogo ausente: ${nome}`)
      await page.goto(`${base}/?tela=abertura&jogo=2${nivel}`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Vamos!' }).waitFor()
      await shot(`${nome}-abertura`)
      await page.getByRole('button', { name: 'Para o adulto' }).click()
      await page.getByRole('dialog', { name: 'Para o adulto' }).waitFor()
      await shot(`${nome}-abertura-adulto`)

      await page.goto(`${base}/?jogo=2${nivel}`, { waitUntil: 'networkidle' })
      await page.getByRole('navigation', { name: 'Rodadas' }).waitFor()
      if (nome === 'i02') await page.getByText('Quantas pessoas no fim?', { exact: true }).waitFor()
      await shot(`${nome}-rodada-1`)
      for (const [index, round] of jogo.rounds.entries()) {
        const card = 'card' in round.solution ? round.solution.card : undefined
        if (card) await page.locator(`[data-fg-option="${card.answer}"]`).click()
        else
          await page
            .getByRole('button', {
              name: String('answer' in round.solution ? round.solution.answer : ''),
              exact: true,
            })
            .click()
        // A viagem do ônibus decide no fim (o Zappy conta junto); as cartas, no toque.
        const viagem = page.getByRole('button', { name: 'Ver a viagem' })
        if (await viagem.count()) await viagem.click()
        const festa = page.getByRole('dialog', { name: `Rodada ${index + 1} feita` })
        await festa.waitFor()
        // A festa fala o acerto da rodada (a devolutiva do jogo), não uma frase de enfeite.
        if (await festa.getByText('Você ganhou uma estrela!').count())
          throw new Error(`Festa sem a fala da rodada: ${nome}, rodada ${index + 1}`)
        if (index === 0) await shot(`${nome}-festa`)
        if (index < jogo.rounds.length - 1) {
          if (index === 0) {
            // O Sair no meio do jogo: a pergunta e o Continuar jogando.
            await festa.getByRole('button', { name: 'Próxima rodada' }).click()
            await page.getByRole('button', { name: 'Voltar ao mapa da trilha' }).click()
            await page.getByRole('dialog', { name: /Quer parar agora/ }).waitFor()
            await shot(`${nome}-sair`)
            await page.getByRole('button', { name: 'Continuar jogando' }).click()
          } else await festa.getByRole('button', { name: 'Próxima rodada' }).click()
        } else {
          await shot(`${nome}-ultima-estrela`)
          await festa.getByRole('button', { name: 'Ver as estrelas' }).click()
        }
      }
      await page.getByRole('heading', { name: 'Você fez o jogo todo!' }).waitFor()
      await page.getByRole('link', { name: /Próxima parada · 3/ }).waitFor()
      await shot(`${nome}-fim`)
      // Jogar de novo volta direto à rodada 1, sem passar pela abertura.
      await page.getByRole('button', { name: /Jogar de novo|De novo/ }).click()
      await page.getByRole('button', { name: 'Rodada 1, agora' }).waitFor()
      if (await page.getByRole('button', { name: 'Vamos!' }).count())
        throw new Error(`Jogar de novo voltou à abertura: ${nome}`)
    }
    await page.close()
  }
  // Com 13 jogos completos e um em andamento ainda falta a oitava parada.
  // Com 14 completos, a estrela do 15º jogo já abre o baú (17º jogo).
  const planos = await browser.newPage({
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  })
  planos.on('pageerror', (error) => errors.push(error.message))
  for (const feitas of [13, 14]) {
    await planos.goto(`${base}/?tela=trilha&nivel=financas-intermediario&feitas=${feitas}`)
    const bau = planos.getByRole('button', { name: /^Parada 9, Baú da Faísca/ })
    await bau.click()
    const imagem = bau.locator('img')
    await imagem.evaluate((node: HTMLImageElement) => node.decode())
    const aberto = feitas === 14
    if ((await imagem.getAttribute('src'))?.includes('/chestOpen.') !== aberto)
      throw new Error('A imagem do baú não acompanha as estrelas do mapa.')
    const painel = planos.getByRole('region', { name: 'Escolha um jogo' })
    await painel.waitFor()
    if (aberto !== (await painel.getByRole('link').count()) > 0)
      throw new Error('O baú deve liberar o jogo com uma estrela por parada.')
  }
  // Em 320 px, a numeração não pode deixar a última letra sozinha em outra linha.
  for (const [jogo, titulo] of [
    [1, 'Mercadinho'],
    [12, 'O combinado'],
    [16, 'Dois combinados'],
  ] as const) {
    await planos.goto(`${base}/?tela=abertura&nivel=financas-avancado&jogo=${jogo}`)
    const nome = planos.locator('[data-faisca-bar]').getByText(titulo, { exact: true })
    await nome.waitFor()
    const cortou = await nome.evaluate(async (element) => {
      await document.fonts.ready
      const text = element.firstChild
      if (!(text instanceof Text)) throw new Error('Título ausente')
      for (const word of text.data.matchAll(/\S+/gu)) {
        const range = document.createRange()
        range.setStart(text, word.index)
        range.setEnd(text, word.index + word[0].length)
        if (range.getClientRects().length > 1) return true
      }
      return document.documentElement.scrollWidth > innerWidth
    })
    if (cortou) throw new Error(`O título não cabe no celular: ${titulo}`)
  }
  await planos.close()
  if (errors.length) throw new Error(errors.join('\n'))
  console.log(
    `12 capturas; desktop e celular; paletas azul e rosa; sem transbordamento ou erros de página; caminho conferido e concluído nos dois tamanhos. Faísca: ${faisca} capturas (Básico: 13 jogos, abertura e trilha; Intermediário e Avançado: 13 jogos e 13 cartões cada, abertura e trilha; em 1440, 820 e 390), sem transbordamento e com alvos de 44px em escala natural. Cartões do Intermediário e do Avançado jogados no celular: ${cartoes} (testar, errar com o porquê, acertar). Tela de jogo: ${telas} capturas (abertura, adulto, rodada, festa com a fala da rodada, Sair, última estrela, fim e Jogar de novo direto na rodada; Básico e Intermediário; 1440 e 390). Explorador: ${explorador} capturas (mapa da expedição, abertura e as 3 rodadas de ${EXPLORADOR_BASICO_ACTIVITIES.length} jogos, em 8 tamanhos), sem transbordamento e sem rolar no jogo.`,
  )
} finally {
  await browser.close()
}
