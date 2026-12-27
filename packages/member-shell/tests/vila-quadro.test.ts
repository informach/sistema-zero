import { afterAll, afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import {
  VILA_JOGOS,
  VILA_JOGOS_AVANCADO,
  VILA_JOGOS_INTERMEDIARIO,
} from '@sistemazero/core/activity-games/catalog-vila'
import { carregarMissoesDaVila } from '@sistemazero/core/activity-games/edicoes-vila'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { type VilaPlay, type VilaTier, vilaScene } from '@sistemazero/core/activity-games/vila'
import { vilaSegredo } from '@sistemazero/core/activity-games/vila-recados'

const ligado = GlobalRegistrator.isRegistered
if (!ligado) GlobalRegistrator.register({ url: 'https://app.local/' })
// O happy-dom não anima nem mede: a mesa cai no caminho sem movimento.
const media = window.matchMedia.bind(window)
window.matchMedia = ((q: string) =>
  q.includes('reduced-motion') ? { ...media(q), matches: true } : media(q)) as never

const { mountVila } = await import('../src/components/activity-library/games/vila/board.js')

const NIVEIS = [
  ['basico', VILA_JOGOS],
  ['intermediario', VILA_JOGOS_INTERMEDIARIO],
  ['avancado', VILA_JOGOS_AVANCADO],
] as const
const edicoes = new Map(
  await Promise.all(
    NIVEIS.map(async ([nivel]) => [nivel, await carregarMissoesDaVila(nivel)] as const),
  ),
)
let desmonta = () => {}
afterEach(() => {
  desmonta()
  document.body.innerHTML = ''
})
// Ligado, o happy-dom troca o `Response` do processo, e as rotas dos testes seguintes respondem 200.
afterAll(async () => {
  if (!ligado) await GlobalRegistrator.unregister()
})

/** Uma rodada na tela, com o servidor de verdade respondendo à conferência. */
function rodada(tier: VilaTier, game: number, level: number, draft?: Partial<VilaPlay>) {
  const jogos = NIVEIS.find(([nome]) => nome === tier)?.[1]
  const ficha = jogos?.[game - 1]?.rounds[level]
  if (!ficha) throw new Error('Rodada desconhecida.')
  const inicio = createFaiscaGameState(ficha.config)
  if (inicio.play.mechanic !== 'vila') throw new Error('Esperava a Vila.')
  const base = inicio.play
  const falas: string[][] = []
  const el = document.createElement('div')
  document.body.append(el)
  const progress = {
    won: [`${game}-${level}`],
    drafts: draft
      ? { [`${game}-${level}`]: { touched: 1, play: { ...base, ...draft } as VilaPlay } }
      : {},
  }
  desmonta = mountVila(el, {
    missoes: edicoes.get(tier)!,
    screen: 'attempt',
    tier,
    game,
    level,
    progress,
    speak: (textos: string[]) => falas.push(textos),
    speaking: () => false,
    stop: () => {},
    submit: async (_: number, play: VilaPlay) => {
      const saida = evaluateFaiscaGame(ficha.config, ficha.solution, { ...inicio, play })
      return {
        passed: saida.result === 'passed',
        feedback: saida.feedback,
        retryReason: saida.marks?.includes('justificativa') ?? false,
      }
    },
  })
  const raiz = el.shadowRoot
  if (!raiz) throw new Error('Sem tela.')
  const texto = (s: string) => raiz.querySelector(s)?.textContent ?? ''
  const toca = async (acao: string) => {
    const botao = raiz.querySelector<HTMLButtonElement>(`[data-a="${acao}"]`)
    if (!botao || botao.disabled) throw new Error(`Sem botão ${acao}`)
    botao.click()
    await new Promise((r) => setTimeout(r, 0))
  }
  return {
    ficha,
    cena: vilaScene(ficha.config),
    falas,
    toca,
    texto,
    raiz,
    balao: () => texto('.kz-balao'),
    /** O tipo do recado que está no balão e o que ele diz. */
    recado: () => ({
      tipo: raiz.querySelector('.kz-balao [data-resposta]')?.getAttribute('data-resposta'),
      texto: texto('.kz-balao [role="status"]'),
    }),
  }
}
const TODAS = NIVEIS.flatMap(([tier, jogos]) =>
  jogos.flatMap((_, g) => [0, 1, 2].map((level) => [tier, g + 1, level] as const)),
)
/** Uma rodada de cada tipo de mesa por nível. `VILA_TODAS=1` joga as 396 (cerca de um minuto). */
const vistas = new Set<string>()
const RODADAS = TODAS.filter(([tier, game, level]) => {
  if (process.env.VILA_TODAS) return true
  const cena = vilaScene({
    mechanic: 'vila',
    game,
    round: level + 1,
    ...(tier === 'basico' ? {} : { tier }),
  })
  const tipo = `${tier} ${cena.mode} ${level === 2}`
  if (vistas.has(tipo)) return false
  vistas.add(tipo)
  return true
})

test('vila · a pergunta fica na tela do começo ao acerto e cada recado entra embaixo', async () => {
  for (const [tier, game, level] of RODADAS) {
    const onde = `${tier} ${game}.${level + 1}`
    const vazia = rodada(tier, game, level)
    // O botão nunca fica apagado: sem nada feito, ele diz o que falta.
    await vazia.toca('check')
    expect(`${onde} ${vazia.recado().tipo}`).toBe(`${onde} quase`)
    expect(vazia.balao()).toStartWith(vazia.cena.ask)
    expect(vazia.raiz.querySelector('.playing.wrong') === null).toBe(true)
    desmonta()

    const certo = vazia.ficha.solution.accepted[0]
    if (!certo) throw new Error(onde)
    if (certo.answer < 0) {
      const trocada = rodada(tier, game, level, { links: [1, 0] })
      await trocada.toca('check')
      const primeiro = trocada.recado().texto
      expect(primeiro).toContain('Leia de novo')
      expect(primeiro).not.toMatch(/undefined|troque/i)
      await trocada.toca('check')
      expect(trocada.recado().texto).not.toBe(primeiro)
      desmonta()
      continue
    }
    const { why, ...mesa } = certo
    const jogo = rodada(tier, game, level, { ...mesa, answer: -1 })
    expect(`${onde} ${jogo.balao()}`).toContain('✓ ')
    expect(jogo.balao()).toContain(jogo.cena.q)
    // O caminho de preços mostra "5 → 4" em vez de "?": quem diz se subiu é a criança.
    const mesaPronta = jogo.texto('.table .topline') + jogo.texto('.table .bench')
    if (vilaSegredo({ tier, game, round: level + 1 }))
      expect(`${onde} ${mesaPronta}`).toMatch(/\?|\d → \d/)
    await jogo.toca('check')
    expect(jogo.recado().texto).toBe('Falta escolher a resposta. Toque em uma delas.')
    const errada = jogo.cena.opts.findIndex((_, i) => i !== certo.answer)
    await jogo.toca(`answer:${errada}`)
    await jogo.toca('check')
    const primeiro = jogo.recado().texto
    expect(`${onde} ${primeiro}`).toMatch(/Ainda não\. .{8}/)
    expect(primeiro).not.toMatch(/undefined|NaN/)
    expect(jogo.balao()).toContain(jogo.cena.q)
    await jogo.toca('check')
    const segundo = jogo.recado().texto
    expect(`${onde} ${segundo}`).not.toBe(`${onde} ${primeiro}`)
    await jogo.toca('hint')
    expect(jogo.recado().tipo).toBe('dica')
    // "Ouvir" lê a pergunta, todas as respostas e o recado.
    jogo.falas.length = 0
    await jogo.toca('hear')
    const ouvida = jogo.falas.flat()
    for (const t of [jogo.cena.q, ...jogo.cena.opts, jogo.recado().texto])
      expect(`${onde} ${ouvida.join(' | ')}`).toContain(t)
    await jogo.toca(`answer:${certo.answer}`)
    await jogo.toca('check')
    if (why !== undefined) {
      expect(jogo.recado().tipo).toBe('certa')
      expect(jogo.balao()).toContain(`${jogo.cena.q} ${jogo.cena.opts[certo.answer]}`)
      await jogo.toca('check')
      expect(jogo.recado().texto).toBe('Falta escolher uma das frases. Toque nela.')
      await jogo.toca(`why:${why ? 0 : 1}`)
      await jogo.toca('check')
      expect(jogo.recado().tipo).toBe('quase')
      await jogo.toca(`why:${why}`)
      await jogo.toca('check')
    }
    expect(`${onde} ${jogo.texto('.win h2')}`).toMatch(/completa/)
    expect(jogo.texto('.receipt')).not.toMatch(/undefined|NaN|\?$/)
    desmonta()
  }
}, 240_000)

test('vila · errar em "Jogar de novo" não apaga a estrela', async () => {
  const jogo = rodada('basico', 1, 0, { a: 1 })
  await jogo.toca('answer:1')
  await jogo.toca('check')
  expect(jogo.recado().tipo).toBe('quase')
  expect(jogo.raiz.querySelector('[data-a="round:0"]')?.getAttribute('aria-label')).toBe(
    'Rodada 1, com estrela',
  )
})

test('vila · o "?" some quando a criança acerta, com a conta no lugar', async () => {
  const jogo = rodada('basico', 1, 0, { a: 1 })
  expect(jogo.texto('.topline')).toContain('Sobram ?')
  await jogo.toca('answer:0')
  await jogo.toca('check')
  expect(jogo.texto('.receipt')).toContain('6 − 2 = 4')
})

test('vila · o fio segue o destino sorteado e desaparece ao desfazer', async () => {
  const { toca, raiz } = rodada('basico', 27, 0)
  const linhas = () => raiz.querySelectorAll('.vila-pares [data-fio]')
  const primeiro = raiz.querySelector('.vila-pares [data-drop]')?.getAttribute('data-drop')
  expect(linhas()).toHaveLength(0)
  await toca('pick:0')
  await toca('act:0')
  expect(linhas()).toHaveLength(1)
  expect(linhas()[0]?.getAttribute('d')).toEndWith(primeiro === '0' ? '100 50' : '100 150')
  await toca('pick:1')
  await toca('act:1')
  expect(linhas()).toHaveLength(2)
  await toca('undo')
  expect(linhas()).toHaveLength(1)
  await toca('undo')
  expect(linhas()).toHaveLength(0)
})
