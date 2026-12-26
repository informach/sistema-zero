import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { CODIGO_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/codigo'
import { prepararEstudio } from '../../src/components/kids/computacao/estudio'
import { textosDoJogo } from '../../src/components/kids/computacao/falas'
import { prepararMissao } from '../../src/components/kids/computacao/pacote'
import { naTelaComum, roteiroDaTela } from '../../src/components/kids/computacao/tela'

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

/** O trecho do `jogos.js` que traduz a montagem na resposta que vai para a conta. */
export function trechoDaResposta(js: string) {
  const inicio = js.indexOf('function answer(')
  return js.slice(inicio, js.indexOf('\n}\n', inicio) + 3)
}

interface Mensagem {
  type: string
  jogo?: number
  texts?: string[]
  id?: number
  game?: number
  round?: number
  answer?: unknown
}

export function abrirTela(
  faixa: Faixa,
  nivel: Nivel,
  inicio: { stars?: number; auto?: boolean; narracao?: boolean; drafts?: Record<number, unknown> },
) {
  const base = 'computacao-' + faixa + '/'
  const local = base + (nivel === 'basico' && NA_RAIZ.includes(faixa) ? '' : nivel + '/')
  const nome = faixa === 'faisca' ? nivel : (`${faixa}-${nivel}` as const)
  const naMoldura = naTelaComum(nome)
  const roteiro = roteiroDaTela(JSON.parse(ler(local + 'roteiro.json')), nome)
  // Os três níveis do Realizador dividem os desenhos e o jogo.
  const dosJogos = faixa === 'realizador' ? base : local
  const icons = JSON.parse(ler(dosJogos + 'icons.json').replace(/^\uFEFF/, ''))
  const fala = ler('computacao-comum/fala.js')
  const comum = naMoldura ? ler('computacao-comum/tela.js') : ''
  const rodadas =
    faixa === 'inventor' ||
    faixa === 'realizador' ||
    (faixa === 'arquiteto' && nivel !== 'basico') ||
    (faixa === 'visionario' && nivel === 'intermediario')
      ? ler('computacao-comum/rodadas.js')
      : ''
  const ilhas = faixa === 'faisca' ? ler(base + (naMoldura ? 'ilhas.js' : 'antigo.js')) : ''
  const jogos = ler(dosJogos + 'jogos.js')
  const page = document.implementation.createHTMLDocument()
  page.documentElement.dataset.band = faixa
  page.body.innerHTML = '<main></main><dialog></dialog>'
  Object.assign(page, { fonts: { ready: Promise.resolve() } })
  const falas = new Set<string>(textosDoJogo(fala, comum, rodadas, ilhas, jogos))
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
  const moldura = naMoldura
    ? `${CODIGO_DA_MOLDURA};moldura.imagens={zappy:{},helena:'',cena:{zappy:'',quem:[]}};moldura.onde=onde`
    : ''
  const roteiros = [moldura, fala, comum, rodadas, ilhas, jogos, 'return (codigo) => eval(codigo)']
  const correr = runInNewContext(
    `(()=>{${roteiros.join('\n')}
})()`,
    {
      ...janela,
      window: janela,
      document: page,
      roteiro,
      icons,
      images: {},
      cena: { zappy: '', quem: [] },
      idade: '',
      onde: { materia: 'computacao', faixa, nivel },
      arquivo:
        local === 'computacao-inventor/intermediario/'
          ? prepararMissao(ler(local + 'mapa.svg')).dados
          : undefined,
      estudo:
        local === 'computacao-arquiteto/intermediario/' ? prepararEstudio('').dados : undefined,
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
      Node,
      MessageChannel,
      TextEncoder,
      URL,
      Event,
      initial: {
        stars,
        drafts: inicio.drafts ?? {},
        last: 0,
        storage: true,
        narracao: inicio.narracao ?? true,
        auto: inicio.auto ?? false,
        slow: false,
        vila: { plan: [], stamp: 'star' },
        estacao: { event: 'party', theme: 'blue' },
        parque: { fruit: 'apple', verb: '', light: 'pinklight' },
        signs: {},
      },
    },
  ) as (codigo: string) => unknown
  return {
    page,
    /** Avalia código dentro do jogo. */
    correr,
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
    naMoldura,
    /** O recado do Zappy de agora e, no `tipo`, se é dica, quase ou certa. */
    recado() {
      const caixa =
        page.querySelector('main .kz-balao [role="status"]') ??
        page.querySelector('main span > span[role="status"]') ??
        page.querySelector('main #feedback')
      const marcado = naMoldura ? caixa?.closest('.kz-balao__caixa') : caixa
      return { texto: caixa?.textContent ?? '', tipo: marcado?.getAttribute('data-resposta') }
    },
    /** A pergunta da rodada, sem o recado. */
    pergunta() {
      const balao = page.querySelector('main .kz-balao__texto')
      const recado = page.querySelector('main span > span[role="status"]')
      if (!balao && !recado) return page.querySelector('main .prompt')?.textContent ?? ''
      const caixa = (balao ?? recado?.parentElement)?.cloneNode(true) as HTMLElement
      caixa.querySelector('[role="status"]')?.remove()
      return caixa.textContent ?? ''
    },
    botao(acao: string) {
      return page.querySelector<HTMLButtonElement>(
        `main [data-go="${acao}"],main [data-action="${acao}"]`,
      )
    },
  }
}
export type Tela = ReturnType<typeof abrirTela>

/** O Voltar e, onde a tela pergunta antes de sair, o Parar da janela. Diz se ela perguntou. */
export async function sairDoJogo(tela: Tela) {
  tela.botao('map')?.click()
  await tela.esperar()
  const parar = tela.page.querySelector<HTMLButtonElement>('dialog[open] [data-go="map"]')
  parar?.click()
  await tela.esperar()
  return !!parar
}

/** Do mapa até a rodada, pelo caminho da criança. */
export async function abrirRodada(tela: Tela, faixa: Faixa, jogo: number) {
  // Na tela comum o mapa é da plataforma: é ela que diz qual jogo abrir.
  if (tela.naMoldura) {
    tela.responder({ type: 'jogar', jogo })
    await tela.esperar()
    // Na Faísca a rodada vem depois do "Veja como joga".
    if (faixa !== 'faisca') return
    tela.botao('play')?.click()
    return tela.esperar()
  }
  const abrir = [
    ...tela.page.querySelectorAll<HTMLButtonElement>('main [data-go],main [data-action]'),
  ].find((b) => ['open:' + jogo, 'open' + jogo].includes(b.dataset.go ?? b.dataset.action ?? ''))
  if (!abrir) throw Error('sem o botão do jogo ' + (jogo + 1))
  abrir.click()
  if (faixa === 'faisca') tela.botao('play')?.click()
  await tela.esperar()
}
