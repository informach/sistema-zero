/**
 * MP-51: o que os e2e da tela de cada exemplo de referência fazem no laboratório da equipe (aba
 * "Quatro jogadores"), igual para os motores JavaScript (playground) e Python (bancada do editor
 * com a release de QA): escolher o exemplo na seção "Exemplos de referência", abrir as quatro
 * telas, ler o que a sala confirmou para cada tela (o quadro "O que a sala confirmou" do
 * laboratório) e jogar pelo teclado de cada tela.
 *
 * Nada aqui fala com a sala: as teclas vão para a tela do jogador (o iframe dele), e o que se
 * confere é o estado que a sala local (o kernel qualificado num Worker) mandou para cada tela.
 */
import { expect, type Locator, type Page } from '@playwright/test'
import type { PlanoDoExemplo } from '../../../../../scripts/multiplayer/exemplos-de-referencia'

export type { PlanoDoExemplo }

export interface EstadoDaTela {
  readonly tick: number
  readonly entities: readonly {
    readonly entityId: number
    readonly definitionId: string
    readonly ownerSlot: number | null
    readonly playerBinding: boolean
    readonly position: readonly number[]
    readonly fields: readonly { readonly fieldId: string; readonly value: unknown }[]
  }[]
  readonly globals: readonly { readonly fieldId: string; readonly value: unknown }[]
  readonly teams: readonly { readonly teamId: string; readonly score: number }[]
  readonly objectives: readonly {
    readonly objectiveId: string
    readonly progress: number
    readonly completed: boolean
  }[]
  readonly currentPlayer: number | null
  /** O passo em que a vez atual acaba (o relógio da vez é da sala). */
  readonly turnDeadlineTick: number | null
  readonly finished: boolean
  readonly winner: number | null
  readonly phaseId: string
  readonly mode: string
  readonly players: readonly number[]
}

export interface Sala {
  readonly tick: number
  readonly finished: boolean
  readonly winner: number | null
  readonly failure: string | null
  readonly views: Readonly<
    Record<
      string,
      {
        readonly tick: number
        readonly state: EstadoDaTela | null
        /** Os últimos pedidos da tela e a resposta da sala (`code` diz o motivo da recusa). */
        readonly actions: readonly { action: string; state: string; code: string | null }[]
      }
    >
  >
}

export const VAGAS = [1, 2, 3, 4] as const

/** A seção da equipe: "Ver os exemplos", o exemplo e "Usar este exemplo", com a confirmação. */
export async function usarExemplo(page: Page, plano: PlanoDoExemplo) {
  await page.getByRole('tab', { name: 'Quatro jogadores' }).click()
  const secao = page.getByRole('region', { name: 'Exemplos de referência' })
  await secao.getByRole('button', { name: 'Ver os exemplos' }).click()
  const item = secao.locator(`li[data-example-id="${plano.id}"]`)
  await expect(item).toContainText(plano.nome, { timeout: 30_000 })
  await item.getByRole('button', { name: 'Usar este exemplo' }).click()
  await item.getByRole('button', { name: 'Trocar o código' }).click()
  await expect(secao.getByRole('status')).toHaveText('Pronto! O exemplo está no projeto.')
}

export const fase = (page: Page) => page.getByRole('dialog').locator('[role="status"][data-phase]')

/** O laboratório parou (uma tela falhou): reprova já, com a frase e o detalhe da equipe. */
export async function semFalha(page: Page) {
  if ((await fase(page).getAttribute('data-phase')) !== 'failed') return
  const detalhe = await page
    .getByRole('dialog')
    .locator('details pre')
    .textContent()
    .catch(() => '')
  throw new Error(`O laboratório parou: ${await fase(page).textContent()} ${detalhe}`)
}

/** Abre as quatro telas e espera a partida; um problema reprova já, com a frase e o detalhe. */
export async function abrirQuatroTelas(page: Page, prazo: number, erros: readonly string[]) {
  await page.getByRole('button', { name: 'Abrir as quatro telas' }).click()
  await expect
    .poll(
      async () => {
        const atual = await fase(page).getAttribute('data-phase')
        if (atual !== 'failed') return atual
        const detalhe = await page
          .getByRole('dialog')
          .locator('details pre')
          .textContent()
          .catch(() => '')
        return `failed: ${await fase(page).textContent()} ${detalhe} ${erros.slice(-8).join(' | ')}`
      },
      { timeout: prazo, intervals: [500] },
    )
    .toBe('playing')
  await expect(page.getByRole('dialog').locator('iframe[data-player]')).toHaveCount(4)
  // O quadro "O que a sala confirmou" (da equipe): aberto, ele publica o estado de cada tela.
  const quadro = page.getByRole('dialog').locator('details[data-lab-room]')
  await quadro.locator('summary').click()
  // As quatro telas já com o primeiro estado confirmado pela sala.
  await expect
    .poll(
      async () => {
        const bruto = await page
          .locator('[data-lab-room-state]')
          .getAttribute('data-lab-room-state', { timeout: 1_000 })
          .catch(() => null)
        if (!bruto) return 'sem o quadro da sala'
        const atual = JSON.parse(bruto) as Sala
        const faltam = VAGAS.filter((vaga) => !atual.views[String(vaga)]?.state)
        return faltam.length ? `sem estado nas telas ${faltam.join(', ')}` : 'pronto'
      },
      { timeout: 60_000, intervals: [250] },
    )
    .toBe('pronto')
}

export async function sala(page: Page): Promise<Sala> {
  const bruto = await page.locator('[data-lab-room-state]').getAttribute('data-lab-room-state')
  if (!bruto) throw new Error('O quadro da sala não publicou o estado.')
  return JSON.parse(bruto) as Sala
}

export function estado(atual: Sala, vaga: number): EstadoDaTela {
  const tela = atual.views[String(vaga)]?.state
  if (!tela) throw new Error(`A tela do Jogador ${vaga} ainda não tem estado confirmado.`)
  return tela
}

export function plano2d(plano: PlanoDoExemplo, posicao: readonly number[]): [number, number] {
  return plano.dimensao === '3d'
    ? [posicao[0] ?? 0, posicao[2] ?? 0]
    : [posicao[0] ?? 0, posicao[1] ?? 0]
}

/** O personagem de uma vaga, como a tela `vista` recebeu (plano do kernel). */
export function heroi(atual: Sala, vista: number, dono: number, plano: PlanoDoExemplo) {
  const entidade = estado(atual, vista).entities.find(
    (item) => item.playerBinding && item.ownerSlot === dono,
  )
  if (!entidade) throw new Error(`Sem o personagem do Jogador ${dono} na tela ${vista}.`)
  return plano2d(plano, entidade.position)
}

/** O que a sala decidiu, sem o que muda a cada passo (posições e tick). */
export function decisao(tela: EstadoDaTela) {
  return JSON.stringify({
    fase: tela.phaseId,
    vez: tela.currentPlayer,
    fim: tela.finished,
    vencedor: tela.winner,
    globais: tela.globals,
    equipes: tela.teams,
    metas: tela.objectives,
    pontos: tela.entities
      .filter((item) => item.playerBinding)
      .map((item) => [item.ownerSlot, item.fields]),
  })
}

/** As quatro telas com a mesma decisão da sala (e a sala viva). Devolve a decisão comum. */
export async function mesmaDecisao(page: Page) {
  let comum: EstadoDaTela | null = null
  await expect
    .poll(
      async () => {
        const atual = await sala(page)
        if (atual.failure) return `a sala falhou: ${atual.failure}`
        const decisoes = VAGAS.map((vaga) => decisao(estado(atual, vaga)))
        comum = estado(atual, 1)
        return new Set(decisoes).size === 1 ? 'iguais' : decisoes.join('\n')
      },
      { timeout: 15_000, intervals: [250] },
    )
    .toBe('iguais')
  return comum as unknown as EstadoDaTela
}

/** Espera a condição sobre o que a sala mandou (todas as telas). */
export async function esperarSala(
  page: Page,
  condicao: (atual: Sala) => boolean,
  motivo: string,
  prazo = 20_000,
) {
  await expect
    .poll(
      async () => {
        const atual = await sala(page)
        if (condicao(atual)) return 'ok'
        // Os últimos pedidos de cada tela entram no motivo: aceitos, recusados e por quê.
        const pedidos = VAGAS.map(
          (vaga) => `${vaga}: ${JSON.stringify(atual.views[String(vaga)]?.actions ?? [])}`,
        )
        return `${motivo} (pedidos ${pedidos.join('; ')})`
      },
      { timeout: prazo, intervals: [150] },
    )
    .toBe('ok')
}

/**
 * Dá o foco do teclado à tela de um jogador e confere que ELA ficou com o foco (o documento do
 * quadro diz `hasFocus`). No WebKit, o clique no quadro de outra tela nem sempre leva o foco junto,
 * e a tecla ia para a tela que estava com o foco antes.
 */
export async function focarTela(
  quadro: Locator,
  clicar: () => Promise<void>,
  semClique?: () => Promise<void>,
) {
  const temFoco = async () => {
    const frame = await (await quadro.elementHandle())?.contentFrame()
    return (await frame?.evaluate(() => document.hasFocus()).catch(() => false)) ?? false
  }
  // O foco sem clique vem primeiro e é pedido toda vez: no Python, o clique (ou o toque) no jogo
  // também é um controle e leva o personagem na direção dele. O `hasFocus` só confere depois:
  // sozinho ele não basta (no Firefox a tela de antes ainda recebia a seta com ele verdadeiro).
  if (semClique) {
    await semClique().catch(() => {})
    if (await temFoco()) return
  }
  await expect
    .poll(
      async () => {
        await clicar()
        return temFoco()
      },
      { timeout: 20_000, intervals: [200, 400, 800] },
    )
    .toBe(true)
}

/** A tela de um jogador recebe o foco do teclado (a primeira tela sem botão em cima). */
export type Focar = (page: Page, vaga: number) => Promise<void>

/**
 * Segura uma seta na tela da vaga até o personagem dela andar no estado que a sala mandou
 * (para todas as telas); os outros personagens não mudam. Devolve o vetor que a seta moveu.
 */
export async function andarSo(
  page: Page,
  focar: Focar,
  plano: PlanoDoExemplo,
  vaga: number,
  seta: 'ArrowRight' | 'ArrowLeft' | 'ArrowUp' | 'ArrowDown' = 'ArrowRight',
): Promise<[number, number]> {
  await semFalha(page)
  // O foco primeiro: o que um clique de foco mexer não conta como andar pela seta.
  await focar(page, vaga)
  await page.waitForTimeout(400)
  const antes = await sala(page)
  const inicio = VAGAS.map((dono) => heroi(antes, vaga, dono, plano))
  const andou = (atual: Sala) =>
    VAGAS.every((vista) => {
      const [x, y] = heroi(atual, vista, vaga, plano)
      const [x0, y0] = inicio[vaga - 1]!
      return Math.hypot(x - x0, y - y0) > 0.4
    })
  // A tela só manda as setas depois que o programa pede os controles do personagem (no Python,
  // quando a partida começa): uma seta apertada antes disso não conta, e quem joga aperta de novo.
  // Um toque curto de cada vez: segurar até ver o personagem andar deixa ele correr longe quando
  // a página demora a ler a sala (no WebKit, metros), e ele acaba encostando em outro. O personagem
  // pode girar antes de seguir a seta (a primeira passada sai torta): vale o lugar onde ele PAROU
  // depois de soltar a seta, não um instante no meio do caminho.
  let depois = antes
  for (let tentativa = 0; tentativa < 12; tentativa++) {
    await focar(page, vaga)
    await page.keyboard.down(seta)
    await page.waitForTimeout(150)
    await page.keyboard.up(seta)
    try {
      // Parado: a posição fica (sem inércia).
      await expect
        .poll(async () => andou(await sala(page)), { timeout: 3_000, intervals: [250] })
        .toBe(true)
    } catch {
      await semFalha(page)
    }
    await page.waitForTimeout(400)
    depois = await sala(page)
    if (andou(depois)) break
  }
  if (!andou(depois))
    throw new Error(`o personagem do Jogador ${vaga} não andou com a seta da tela dele`)
  // Nenhum outro personagem mexeu.
  for (const vista of VAGAS)
    for (const dono of VAGAS) {
      if (dono === vaga) continue
      const [x, y] = heroi(depois, vista, dono, plano)
      const [x0, y0] = inicio[dono - 1]!
      expect(
        Math.hypot(x - x0, y - y0),
        `a seta da tela ${vaga} mexeu o personagem do Jogador ${dono} (tela ${vista})`,
      ).toBeLessThan(1e-6)
    }
  const [x, y] = heroi(depois, vaga, vaga, plano)
  const [x0, y0] = inicio[vaga - 1]!
  const tamanho = Math.hypot(x - x0, y - y0)
  return [(x - x0) / tamanho, (y - y0) / tamanho]
}

/**
 * Leva o personagem da vaga até o ponto do kernel pelas setas da tela dele, em toques curtos,
 * conferindo a posição que a sala confirmou a cada toque. `direita` e `cima` são os vetores que as
 * setas moveram (medidos antes), então vale para 2D, 3D e o Mundo 3D.
 */
export async function levarAte(
  page: Page,
  focar: Focar,
  plano: PlanoDoExemplo,
  vaga: number,
  alvo: readonly number[],
  tolerancia: number,
  direita: readonly [number, number],
  cima: readonly [number, number],
  /**
   * O que o arquétipo quer, além de chegar: `pronto` encerra assim que a sala mostra o objetivo
   * (a coleta por contato pode acontecer de passagem), e `perto` age dentro do alcance (o Espaço
   * da bandeira, a tecla do baú). Com quatro telas Python no WebKit a seta solta chega atrasada e
   * cada toque anda metros: parar exatamente no ponto pode não acontecer, passar por perto sim.
   */
  objetivo: {
    pronto?: (atual: Sala) => boolean
    perto?: { alcance: number; agir: () => Promise<void> }
  } = {},
) {
  const [tx, ty] = plano2d(plano, alvo)
  if (plano.motor === 'python-pgzero') {
    await levarPeloToque(page, plano, vaga, [tx, ty], tolerancia, objetivo)
    return
  }
  await focar(page, vaga)
  // O toque se ajusta à tela: com quatro telas Python no WebKit a sala anda devagar e um toque
  // curto às vezes nem chega; numa tela rápida o mesmo toque passa do ponto. A cada toque o e2e
  // mede quanto o personagem andou por milissegundo de seta e calcula o próximo para cobrir uma
  // parte do que falta. O limite é de tempo, não de toques.
  let ritmo = 0
  let tempo = 160
  const limite = Date.now() + 240_000
  while (Date.now() < limite) {
    await semFalha(page)
    const atual = await sala(page)
    // A rodada acabou (a corrida tem vencedor): a sala não aceita mais o andar, e o que a partida
    // pedia já aconteceu. Quem confere o resultado é o passo seguinte do arquétipo.
    if (atual.finished || objetivo.pronto?.(atual)) return
    const [x, y] = heroi(atual, vaga, vaga, plano)
    const dx = tx - x
    const dy = ty - y
    const distancia = Math.hypot(dx, dy)
    if (objetivo.perto && distancia <= objetivo.perto.alcance) {
      await objetivo.perto.agir()
      await page.waitForTimeout(1_000)
      if (objetivo.pronto?.(await sala(page))) return
    }
    if (distancia <= tolerancia) return
    // Uma seta de cada vez, a do eixo que falta mais (duas juntas podem perder uma soltura).
    const lado = dx * direita[0] + dy * direita[1]
    const frente = dx * cima[0] + dy * cima[1]
    const deLado = Math.abs(lado) >= Math.abs(frente)
    const tecla = deLado
      ? lado > 0
        ? 'ArrowRight'
        : 'ArrowLeft'
      : frente > 0
        ? 'ArrowUp'
        : 'ArrowDown'
    const falta = Math.abs(deLado ? lado : frente)
    // A direção da seta apertada, no plano do kernel.
    const eixo = deLado ? direita : cima
    const sinal = (deLado ? lado : frente) > 0 ? 1 : -1
    if (ritmo > 0) tempo = Math.min(800, Math.max(30, (0.6 * falta) / ritmo))
    await page.keyboard.down(tecla)
    await page.waitForTimeout(tempo)
    await page.keyboard.up(tecla)
    // Espera o personagem parar (a sala pode mostrar o fim do movimento um pouco depois).
    let antes = heroi(await sala(page), vaga, vaga, plano)
    for (let espera = 0; espera < 8; espera++) {
      await page.waitForTimeout(200)
      const agora = heroi(await sala(page), vaga, vaga, plano)
      const parado = Math.hypot(agora[0] - antes[0], agora[1] - antes[1]) < 1e-6
      antes = agora
      if (parado) break
    }
    // Conta só o que andou PARA O LADO DA SETA: o personagem gira antes de seguir a seta, e um
    // toque curto depois de trocar de direção ainda o leva para o lado antigo (no Pygame Zero do
    // WebKit ele chegou a se afastar do alvo a cada toque). Sem avanço, o próximo toque é mais longo.
    const andou = sinal * ((antes[0] - x) * eixo[0] + (antes[1] - y) * eixo[1])
    if (andou > 0.05) ritmo = ritmo > 0 ? (ritmo + andou / tempo) / 2 : andou / tempo
    else {
      tempo = Math.min(800, tempo * 2)
      ritmo /= 2
    }
  }
  const [x, y] = heroi(await sala(page), vaga, vaga, plano)
  throw new Error(
    `O Jogador ${vaga} não chegou em ${JSON.stringify(alvo)} pelas setas: está em ${x}, ${y}.`,
  )
}

/**
 * Pygame Zero: o jogador segura o dedo (o ponteiro) no ponto do jogo e o personagem anda até ele e
 * para ali, pelo controle de toque da camada da partida (a direção é recalculada a cada quadro e
 * para a 6 px do dedo). Com quatro telas Pygame Zero no WebKit a soltura da seta chega cerca de um
 * segundo atrasada e cada toque de seta anda metros; o dedo parado no alvo não depende disso. As
 * setas continuam provadas em `andarSo` (cada jogador mexe só o seu).
 */
async function levarPeloToque(
  page: Page,
  plano: PlanoDoExemplo,
  vaga: number,
  [tx, ty]: readonly [number, number],
  tolerancia: number,
  objetivo: {
    pronto?: (atual: Sala) => boolean
    perto?: { alcance: number; agir: () => Promise<void> }
  },
) {
  const quadro = page.locator(`iframe[title="Tela do Jogador ${vaga}"]`)
  const caixa = await quadro.boundingBox()
  const frame = await (await quadro.elementHandle())?.contentFrame()
  if (!caixa || !frame) throw new Error(`Sem a tela do Jogador ${vaga}`)
  // O ponto do kernel em pixels do jogo (32 por unidade, y para baixo, a partir do centro), e daí
  // no canvas da tela, do mesmo jeito que o jogo converte o toque de volta.
  const ponto = await frame.evaluate(
    ([gx, gy]) => {
      const tela = [...document.querySelectorAll('canvas')].find((item) => item.style.aspectRatio)
      if (!tela) return null
      const largura = Number.parseFloat(tela.style.width)
      const altura = (largura * tela.height) / tela.width
      const caixaDaTela = tela.getBoundingClientRect()
      const fit = Math.min(caixaDaTela.width / largura, caixaDaTela.height / altura)
      const esquerda = caixaDaTela.left + (caixaDaTela.width - largura * fit) / 2
      const topo = caixaDaTela.top + (caixaDaTela.height - altura * fit) / 2
      return [esquerda + (largura / 2 + gx) * fit, topo + (altura / 2 + gy) * fit] as const
    },
    [tx * 32, -ty * 32] as const,
  )
  if (!ponto) throw new Error(`A tela do Jogador ${vaga} não tem o jogo do Pygame Zero`)
  await page.mouse.move(caixa.x + ponto[0], caixa.y + ponto[1])
  await page.mouse.down()
  let agiuEm = 0
  try {
    const limite = Date.now() + 180_000
    while (Date.now() < limite) {
      await semFalha(page)
      const atual = await sala(page)
      if (atual.finished || objetivo.pronto?.(atual)) return
      const [x, y] = heroi(atual, vaga, vaga, plano)
      const distancia = Math.hypot(tx - x, ty - y)
      // Dentro do alcance, age; se a sala ainda não mostrou o resultado, tenta de novo em 3 s.
      if (objetivo.perto && distancia <= objetivo.perto.alcance && Date.now() - agiuEm > 3_000) {
        await objetivo.perto.agir()
        agiuEm = Date.now()
      }
      if (distancia <= tolerancia && !objetivo.perto) return
      await page.waitForTimeout(300)
    }
  } finally {
    await page.mouse.up()
  }
  const [x, y] = heroi(await sala(page), vaga, vaga, plano)
  if (Math.hypot(tx - x, ty - y) <= tolerancia) return
  throw new Error(
    `O Jogador ${vaga} não chegou em ${JSON.stringify([tx, ty])} pelo toque: está em ${x}, ${y}.`,
  )
}

/** Espera uma vez com pelo menos 12 s pela frente (o relógio da vez é da sala) e devolve de quem é. */
export async function vezComFolga(page: Page): Promise<number> {
  let vez = 0
  await expect
    .poll(
      async () => {
        const tela = estado(await sala(page), 1)
        if (tela.currentPlayer === null || tela.turnDeadlineTick === null) return 'sem vez'
        vez = tela.currentPlayer
        return tela.turnDeadlineTick - tela.tick >= 360 ? 'folga' : 'acabando'
      },
      { timeout: 30_000, intervals: [250] },
    )
    .toBe('folga')
  return vez
}

/** O item mais perto do personagem que ainda está na partida (o kernel tira o que foi pego). */
export function maisPerto(
  atual: Sala,
  plano: PlanoDoExemplo,
  vaga: number,
  pontos: readonly (readonly number[])[],
) {
  const [x, y] = heroi(atual, vaga, vaga, plano)
  return [...pontos].sort((a, b) => {
    const [ax, ay] = plano2d(plano, a)
    const [bx, by] = plano2d(plano, b)
    return Math.hypot(ax - x, ay - y) - Math.hypot(bx - x, by - y)
  })[0]!
}

export const valor = (tela: EstadoDaTela, campo: string) =>
  tela.globals.find((item) => item.fieldId === campo)?.value
export const meta = (tela: EstadoDaTela) =>
  tela.objectives.find((item) => item.objectiveId === 'meta')
export const placarDa = (tela: EstadoDaTela, equipe: string) =>
  tela.teams.find((item) => item.teamId === equipe)?.score

/**
 * A seta para fora, para o lado do canto de cada um (1 e 3 à esquerda, 2 e 4 à direita): andar não
 * chega perto dos itens, da bandeira nem da chegada, que ficam para o meio.
 */
const paraFora = (vaga: number) => (vaga % 2 === 1 ? 'ArrowLeft' : 'ArrowRight')

/**
 * Joga um pedaço do exemplo pelas telas e confere, a cada passo, o que a sala decidiu:
 * - turnos: a vez passa pelos quatro (cada um anda e soma 1 na sua vez; fora da vez, nada muda);
 * - os outros: cada um anda só o seu personagem; depois o Jogador 1 faz o que o exemplo pede
 *   (pegar o item mais perto, marcar, pegar a bandeira depois de ser recusado longe dela, chegar,
 *   coletar ou abrir o baú) e o placar sobe na tela de todo mundo.
 */
export async function jogarExemplo(page: Page, focar: Focar, plano: PlanoDoExemplo) {
  if (plano.tipo === 'turnos') {
    // A vez dura 20 s (600 passos) e passa sozinha: cada jogada começa numa vez com folga, e a
    // conta é das jogadas feitas (uma vez que acabou pelo relógio não soma).
    let total = 0
    const jogaram = new Set<number>()
    // Andar é só na sua vez, e uma vez basta: quem andou e perdeu a vez pelo relógio (as telas
    // demoram a receber o foco no WebKit) só soma quando a vez voltar.
    const andaram = new Set<number>()
    let recusou = false
    for (let jogada = 0; jogaram.size < VAGAS.length && jogada < 24; jogada++) {
      const vez = await vezComFolga(page)
      if (!recusou) {
        // Fora da vez: outra pessoa aperta e a sala recusa (nada muda em nenhuma tela).
        const fora = VAGAS.find((vaga) => vaga !== vez)!
        await focar(page, fora)
        await page.keyboard.press(plano.teclas.um)
        await page.waitForTimeout(1500)
        const recusada = await mesmaDecisao(page)
        expect(valor(recusada, 'total'), 'a jogada fora da vez mudou o total').toBe(total)
        expect(recusada.currentPlayer, 'a jogada fora da vez mudou a vez').toBe(vez)
        recusou = true
      }
      // Na sua vez, cada um anda só o seu personagem e soma 1.
      if (!andaram.has(vez)) {
        await andarSo(page, focar, plano, vez, paraFora(vez))
        andaram.add(vez)
      }
      await focar(page, vez)
      // Pôr o foco numa tela pode levar segundos (no WebKit): a vez pode ter acabado pelo relógio
      // nesse meio tempo, e aí a jogada fica para a próxima volta.
      const agora = estado(await sala(page), 1)
      if (
        agora.currentPlayer !== vez ||
        agora.turnDeadlineTick === null ||
        agora.turnDeadlineTick - agora.tick < 90
      )
        continue
      // Quem já jogou joga de novo só longe do alvo (a partida não pode acabar antes dos quatro).
      if (jogaram.has(vez) && total + 2 >= plano.alvo) continue
      await page.keyboard.press(plano.teclas.um)
      total += 1
      await esperarSala(
        page,
        (atual) =>
          VAGAS.every(
            (vista) =>
              valor(estado(atual, vista), 'total') === total &&
              estado(atual, vista).currentPlayer !== vez,
          ),
        `a jogada do Jogador ${vez} não levou o total a ${total} em todas as telas`,
      )
      jogaram.add(vez)
    }
    expect([...jogaram].sort(), 'a vez não passou pelos quatro').toEqual([...VAGAS])
    const decidida = await mesmaDecisao(page)
    expect(valor(decidida, 'total')).toBe(total)
    expect(decidida.finished).toBe(false)
    return
  }
  let direita: [number, number] = [1, 0]
  for (const vaga of VAGAS) {
    const vetor = await andarSo(page, focar, plano, vaga, paraFora(vaga))
    // O Jogador 1 andou para a esquerda: a seta da direita é o contrário.
    if (vaga === 1) direita = [-vetor[0], -vetor[1]]
  }
  // A seta de cima se aprende andando PARA LONGE do Jogador 3 (que nasce acima do 1 no plano e
  // atrás dele no 3D): com a seta atrasada no WebKit o Jogador 1 anda metros e encostava nele.
  const longeDo3 = plano.dimensao === '2d' ? 'ArrowDown' : 'ArrowUp'
  const medido = await andarSo(page, focar, plano, 1, longeDo3)
  const cima: [number, number] = longeDo3 === 'ArrowDown' ? [-medido[0], -medido[1]] : medido
  const alcance = plano.alcance
  switch (plano.tipo) {
    case 'cooperacao': {
      const alvo = maisPerto(await sala(page), plano, 1, plano.itens)
      await levarAte(page, focar, plano, 1, alvo, alcance * 0.5, direita, cima, {
        pronto: (atual) => (meta(estado(atual, 1))?.progress ?? 0) >= 1,
      })
      await esperarSala(
        page,
        (atual) => VAGAS.every((vista) => (meta(estado(atual, vista))?.progress ?? 0) >= 1),
        'a meta da turma não subiu em todas as telas',
      )
      break
    }
    case 'desenho': {
      await focar(page, 1)
      await page.keyboard.press(plano.teclas.espaco)
      await esperarSala(
        page,
        (atual) => VAGAS.every((vista) => meta(estado(atual, vista))?.progress === 1),
        'a marca do Jogador 1 não entrou na figura em todas as telas',
      )
      break
    }
    case 'bandeira': {
      // Longe da bandeira, a sala recusa: ninguém vence.
      await focar(page, 1)
      await page.keyboard.press(plano.teclas.espaco)
      await page.waitForTimeout(1500)
      const longe = await mesmaDecisao(page)
      expect(longe.finished, 'o pedido longe da bandeira venceu').toBe(false)
      const venceu = (atual: Sala) => estado(atual, 1).winner === 1
      await levarAte(page, focar, plano, 1, plano.bandeira!, alcance * 0.8, direita, cima, {
        pronto: venceu,
        perto: { alcance: alcance * 0.9, agir: () => page.keyboard.press(plano.teclas.espaco) },
      })
      if (!venceu(await sala(page))) await page.keyboard.press(plano.teclas.espaco)
      await esperarSala(
        page,
        (atual) => VAGAS.every((vista) => estado(atual, vista).winner === 1),
        'o Jogador 1 não venceu na bandeira em todas as telas',
      )
      break
    }
    case 'corrida': {
      await levarAte(page, focar, plano, 1, plano.chegada!, alcance * 0.5, direita, cima)
      await esperarSala(
        page,
        (atual) => VAGAS.every((vista) => estado(atual, vista).winner === 1),
        'o Jogador 1 não venceu a corrida em todas as telas',
      )
      break
    }
    case 'coleta': {
      const alvo = maisPerto(await sala(page), plano, 1, plano.itens)
      const pontos = (atual: Sala, vista: number) =>
        estado(atual, vista)
          .entities.find((item) => item.playerBinding && item.ownerSlot === 1)
          ?.fields.find((item) => item.fieldId === 'pontos')?.value
      await levarAte(page, focar, plano, 1, alvo, alcance * 0.5, direita, cima, {
        pronto: (atual) => pontos(atual, 1) === 1,
      })
      await esperarSala(
        page,
        (atual) =>
          VAGAS.every(
            (vista) =>
              estado(atual, vista)
                .entities.find((item) => item.playerBinding && item.ownerSlot === 1)
                ?.fields.find((item) => item.fieldId === 'pontos')?.value === 1,
          ),
        'o ponto do Jogador 1 não chegou a todas as telas',
      )
      break
    }
    case 'hibrido': {
      // O baú mais perto, pedido pela tecla dele (o número): uma referência por aperto.
      const bau = maisPerto(await sala(page), plano, 1, plano.baus)
      const tecla = plano.teclas.baus[plano.baus.indexOf(bau)]!
      const aberto = (atual: Sala) => (meta(estado(atual, 1))?.progress ?? 0) >= 1
      await levarAte(page, focar, plano, 1, bau, alcance * 0.6, direita, cima, {
        pronto: aberto,
        perto: { alcance: alcance * 0.9, agir: () => page.keyboard.press(tecla) },
      })
      if (!aberto(await sala(page))) await page.keyboard.press(tecla)
      await esperarSala(
        page,
        (atual) => VAGAS.every((vista) => (meta(estado(atual, vista))?.progress ?? 0) >= 1),
        'o baú aberto pelo Jogador 1 não chegou a todas as telas',
      )
      break
    }
  }
  await mesmaDecisao(page)
}
