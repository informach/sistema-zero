import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { prepararEstudio } from '../../src/components/kids/computacao/estudio'
import { textosDoJogo } from '../../src/components/kids/computacao/falas'
import { prepararMissao } from '../../src/components/kids/computacao/pacote'
import { nomeDaBiblioteca } from '../../src/components/kids/computacao/tela'

// Abre os jogos de Computação como a `tela.ts` monta o iframe, sem navegador, mídia nem conta.
const pasta = resolve(import.meta.dirname, '../../public')
const ler = (arquivo: string) => readFileSync(resolve(pasta, arquivo), 'utf8')
const NA_RAIZ = ['faisca', 'explorador', 'construtor']
export const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
export const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
export type Faixa = (typeof FAIXAS)[number]
export type Nivel = (typeof NIVEIS)[number]

interface Mensagem {
  type: string
  texts?: string[]
  id?: number
  game?: number
  round?: number
  answer?: unknown
}

export function abrirTela(faixa: Faixa, nivel: Nivel, inicio: { stars?: number; auto?: boolean }) {
  const base = 'computacao-' + faixa + '/'
  const local = base + (nivel === 'basico' && NA_RAIZ.includes(faixa) ? '' : nivel + '/')
  const roteiro = JSON.parse(ler(local + 'roteiro.json'))
  // O nome da biblioteca é o que a criança lê, como a página faz ao abrir a tela.
  const nome = nomeDaBiblioteca(faixa === 'faisca' ? nivel : `${faixa}-${nivel}`)
  roteiro.title = nome.title
  roteiro.label = nome.label
  const icons =
    faixa === 'realizador' ? {} : JSON.parse(ler(local + 'icons.json').replace(/^\uFEFF/, ''))
  const fala = ler('computacao-comum/fala.js')
  const rodadas =
    faixa === 'inventor' ||
    faixa === 'realizador' ||
    (faixa === 'arquiteto' && nivel !== 'basico') ||
    (faixa === 'visionario' && nivel === 'intermediario')
      ? ler('computacao-comum/rodadas.js')
      : ''
  const ilhas = faixa === 'faisca' ? ler(base + 'ilhas.js') : ''
  const jogos = ler((faixa === 'realizador' ? base : local) + 'jogos.js')
  const page = document.implementation.createHTMLDocument()
  page.body.innerHTML = '<main></main><dialog></dialog>'
  Object.assign(page, { fonts: { ready: Promise.resolve() } })
  const falas = new Set<string>(textosDoJogo(fala, rodadas, ilhas, jogos))
  JSON.stringify(roteiro, (_, v) => {
    if (typeof v === 'string') falas.add(v)
    return v
  })
  const enviadas: Mensagem[] = []
  const espera: (() => void)[] = []
  const port: { onmessage?: (e: { data: unknown }) => void; postMessage(m: Mensagem): void } = {
    postMessage: (m) => enviadas.push(m),
  }
  const erros: unknown[] = []
  const stars = roteiro.games.map(() => inicio.stars ?? 0)
  const janela = {
    scrollTo() {},
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    innerWidth: 1280,
    innerHeight: 800,
  }
  runInNewContext(`(()=>{${fala}\n${rodadas}\n${ilhas}\n${jogos}\n})()`, {
    ...janela,
    window: janela,
    document: page,
    roteiro,
    icons,
    images: {},
    arquivo:
      local === 'computacao-inventor/intermediario/'
        ? prepararMissao(ler(local + 'mapa.svg')).dados
        : undefined,
    estudo: local === 'computacao-arquiteto/intermediario/' ? prepararEstudio('').dados : undefined,
    port,
    console,
    structuredClone,
    queueMicrotask,
    requestAnimationFrame: (f: () => void) => espera.push(f),
    cancelAnimationFrame() {},
    setTimeout: (f: () => void) => espera.push(f),
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    performance,
    navigator: { maxTouchPoints: 0 },
    HTMLElement,
    Event,
    initial: {
      stars,
      drafts: {},
      last: 0,
      storage: true,
      narracao: true,
      auto: inicio.auto ?? false,
      slow: false,
      vila: { plan: [], stamp: 'star' },
      estacao: { event: 'party', theme: 'blue' },
      parque: { fruit: 'apple', verb: '', light: 'pinklight' },
      signs: {},
    },
  })
  return {
    page,
    roteiro,
    falas,
    enviadas,
    erros,
    /** Os relógios do jogo andam na hora, até a tela parar. */
    async esperar() {
      for (let volta = 0, parada = 0; volta < 400 && parada < 3; volta++) {
        await new Promise<void>((ok) => queueMicrotask(ok))
        await Promise.resolve()
        const f = espera.shift()
        parada = f ? 0 : parada + 1
        f?.()
      }
    },
    responder(data: unknown) {
      port.onmessage?.({ data })
    },
    botao(acao: string) {
      return page.querySelector<HTMLButtonElement>(
        `main [data-go="${acao}"],main [data-action="${acao}"]`,
      )
    },
  }
}
export type Tela = ReturnType<typeof abrirTela>

/** Do mapa até a rodada, pelo caminho da criança. */
export async function abrirRodada(tela: Tela, faixa: Faixa, jogo: number) {
  const abrir = [
    ...tela.page.querySelectorAll<HTMLButtonElement>('main [data-go],main [data-action]'),
  ].find((b) => ['open:' + jogo, 'open' + jogo].includes(b.dataset.go ?? b.dataset.action ?? ''))
  if (!abrir) throw Error('sem o botão do jogo ' + (jogo + 1))
  abrir.click()
  if (faixa === 'faisca') tela.botao('play')?.click()
  await tela.esperar()
}
