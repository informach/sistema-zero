import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { compileStatements } from '../../../generators/js'
import { parseJS } from '../../../parsers/js'
import { cenaVivaRuntime } from '../runtime'

/**
 * O palco 2D da Cena Viva (prancha P1) com o motor INTEIRO da prévia (Jogo 2D + linguagem +
 * palco), no happy-dom. Aqui vale a parte de interface: a barra, o placar, as fileiras e os
 * pedidos ao Estúdio. O desenho no canvas (o happy-dom não tem) é conferido em navegador.
 */
interface CenaApi {
  runProject(fn: () => void): void
  restart(): void
  stop(): void
  disposeAll(): void
  estado(): { estrelas: number; rodando: number; personagens: { quem: string; coluna: number }[] }
}
type Win = Window & {
  SZCenaViva?: CenaApi
  SZGame2D?: unknown
  __SZProjectLifecycle?: unknown
  __szCenaVivaReport?: (info: Record<string, unknown>) => void
  __szCenaVivaParado?: boolean
}
const win = window as unknown as Win

const reports: Record<string, unknown>[] = []

beforeEach(() => {
  document.body.innerHTML = ''
  reports.length = 0
  for (const key of ['SZCenaViva', 'SZGame2D', '__SZProjectLifecycle', '__szCenaVivaParado'])
    delete (win as unknown as Record<string, unknown>)[key]
  win.__szCenaVivaReport = (info) => reports.push(info)
})
afterEach(() => {
  win.SZCenaViva?.disposeAll()
  delete win.__szCenaVivaReport
})

const SOURCE = `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  escolhido: "pronta:peixe",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 4, linha: 0 },
  ],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.estrela(); eu.andar("direita", 1); } },
    { quando: "cena", quem: "pronta:gato", com: ["pronta:floresta"], fazer: function (eu) { eu.pular(); } },
  ],
});`

function boot(): CenaApi {
  new Function(cenaVivaRuntime)()
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', compileStatements(parseJS(SOURCE), 0))
  api.runProject(() => program(api))
  return api
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const byLabel = (label: string) =>
  document.querySelector(`[aria-label="${label}"]`) as HTMLElement | null

describe('palco 2D da Cena Viva', () => {
  test('a barra tem Rodar e Parar grandes e o placar de três estrelas', async () => {
    boot()
    expect(byLabel('Rodar')).not.toBeNull()
    expect(byLabel('Parar')).not.toBeNull()
    // Sem o título "Cena Viva · palco 2D" (C4): o canvas se chama só "Palco".
    expect(document.body.textContent).not.toContain('Cena Viva · palco')
    expect(byLabel('Palco')?.tagName).toBe('CANVAS')
    await wait(50)
    // O "começar" ganhou uma estrela: o placar acende uma das três.
    expect(byLabel('Placar: 1 de 3 estrelas')).not.toBeNull()
  })

  test('a fileira mostra quem está em cena (o escolhido marcado), o + e as cenas', () => {
    boot()
    const cat = byLabel('gato')
    const fish = byLabel('peixe')
    expect(cat?.getAttribute('aria-pressed')).toBe('false')
    expect(fish?.getAttribute('aria-pressed')).toBe('true')
    expect(byLabel('Trazer do Pinta')).not.toBeNull()
    // As três cenas prontas (a floresta também é a que o programa usa), com a do começo marcada.
    expect(byLabel('cena praia')?.getAttribute('aria-pressed')).toBe('true')
    expect(byLabel('cena floresta')).not.toBeNull()
    expect(byLabel('cena noite')).not.toBeNull()
  })

  test('tocar na fileira faz os pedidos ao Estúdio', () => {
    boot()
    // Com o jogo rodando, a fileira não troca o escolhido (arrumar é com o palco parado).
    byLabel('gato')?.click()
    expect(reports).toEqual([])
    byLabel('Parar')?.click()
    byLabel('gato')?.click()
    byLabel('Trazer do Pinta')?.click()
    byLabel('cena noite')?.click()
    expect(reports).toEqual([
      { acao: 'parar' },
      { acao: 'escolhido', quem: 'pronta:gato' },
      { acao: 'trazer' },
      { acao: 'inicio', cena: 'pronta:noite' },
    ])
    expect(byLabel('gato')?.getAttribute('aria-pressed')).toBe('true')
    expect(byLabel('cena noite')?.getAttribute('aria-pressed')).toBe('true')
  })

  test('o documento que nasceu de arrumar o palco abre parado; o Rodar roda', async () => {
    win.__szCenaVivaParado = true
    const api = boot()
    await wait(600)
    expect(api.estado().estrelas).toBe(0)
    expect(api.estado().personagens[0]?.coluna).toBe(1)
    byLabel('Rodar')?.click()
    await wait(600)
    expect(api.estado().estrelas).toBe(1)
    expect(api.estado().personagens[0]?.coluna).toBe(2)
  })

  test('Parar congela a cena', async () => {
    const api = boot()
    byLabel('Parar')?.click()
    await wait(600)
    expect(api.estado().rodando).toBe(0)
    expect(api.estado().personagens[0]?.coluna).toBe(1)
  })
})
