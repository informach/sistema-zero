import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { CODIGO_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/codigo'
import { REGRAS_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/regras'
import { arteDaFamilia } from '../../moldura/familia'
import { cenaDaVitoria } from '../../moldura/vitoria-da-faixa'

/**
 * O documento de um jogo que não é React. Ele roda num `<iframe sandbox="allow-scripts">`, com origem
 * opaca: não lê nada da plataforma, e tudo o que mostra (letra, imagem, cor) vai escrito dentro dele.
 * A moldura é a do design system: `moldura.tela` e `moldura.janela`, com as mesmas peças do React.
 */

export async function lerRecurso(endereco: string, signal: AbortSignal): Promise<Response> {
  const resposta = await fetch(endereco, { signal })
  if (!resposta.ok || resposta.redirected) throw new Error(`Recurso do jogo não veio: ${endereco}`)
  return resposta
}

export const lerTexto = async (endereco: string, signal: AbortSignal) =>
  (await lerRecurso(endereco, signal)).text()

export async function lerComoDados(endereco: string, signal: AbortSignal): Promise<string> {
  const blob = await (await lerRecurso(endereco, signal)).blob()
  return new Promise((resolver, recusar) => {
    const leitor = new FileReader()
    leitor.onload = () => resolver(String(leitor.result))
    leitor.onerror = () => recusar(leitor.error)
    leitor.readAsDataURL(blob)
  })
}

/** As duas letras da plataforma: `lerTodos(LETRAS, lerComoDados, signal)`. */
export const LETRAS = {
  baloo: '/computacao-faisca/Baloo2.woff2',
  nunito: '/computacao-faisca/Nunito.woff2',
}

/** Lê vários endereços de uma vez e devolve com os mesmos nomes. */
export async function lerTodos<T extends Record<string, string>>(
  enderecos: T,
  ler: (endereco: string, signal: AbortSignal) => Promise<string>,
  signal: AbortSignal,
): Promise<Record<keyof T, string>> {
  const pares = Object.entries(enderecos)
  const lidos = await Promise.all(pares.map(([, endereco]) => ler(endereco, signal)))
  return Object.fromEntries(pares.map(([nome], i) => [nome, lidos[i] ?? ''])) as Record<
    keyof T,
    string
  >
}

/** As imagens que a moldura mostra: o Zappy nos quatro jeitos, a Helena e a cena do fim. */
export async function imagensDaMoldura(faixa: AgeBand, signal: AbortSignal) {
  const cena = cenaDaVitoria(faixa, null)
  const [zappy, rostos, vitoria] = await Promise.all([
    lerTodos(
      {
        happy: '/zappy/happy.webp',
        speaking: '/zappy/speaking.webp',
        thinking: '/zappy/thinking.webp',
        celebrating: '/zappy/celebrating.webp',
      },
      lerComoDados,
      signal,
    ),
    lerTodos({ helena: arteDaFamilia('rosto-helena', faixa) }, lerComoDados, signal),
    lerTodos(
      'pronta' in cena ? { pronta: cena.pronta } : { dede: cena.dede, debinha: cena.debinha },
      lerComoDados,
      signal,
    ),
  ])
  return {
    zappy,
    helena: rostos.helena,
    cena: 'pronta' in cena ? vitoria : { ...vitoria, zappy: zappy.celebrating },
  }
}
export type ImagensDaMoldura = Awaited<ReturnType<typeof imagensDaMoldura>>

const CORES_PEDIDAS = new Set(
  Array.from(REGRAS_DA_MOLDURA.matchAll(/var\((--sz-[\w-]+)/g), ([, nome = '']) => nome),
)

/** As cores que a pessoa vê agora na plataforma: as da paleta que ela escolheu. */
function coresDaPlataforma(): string {
  const estilo = getComputedStyle(document.body)
  return Array.from(CORES_PEDIDAS, (nome) => [nome, estilo.getPropertyValue(nome).trim()])
    .filter(([, valor]) => valor)
    .map(([nome, valor]) => `${nome}:${valor}`)
    .join(';')
}

/**
 * O CSS do jogo entra na camada `jogo`, antes das peças: uma regra solta dele (`button {…}`) nunca
 * muda um botão da moldura.
 */
const BASE = `@layer base, jogo, components;
@layer base {
*, ::before, ::after { box-sizing: border-box; margin: 0; }
html, body { height: 100%; }
body { background: transparent; color: var(--sz-ink); font-family: Nunito, sans-serif; font-size: var(--fx-texto); font-weight: 700; line-height: 1.4; -webkit-text-size-adjust: 100%; }
button, input, select, textarea { font: inherit; color: inherit; letter-spacing: inherit; }
button { -webkit-tap-highlight-color: transparent; }
img, svg { max-width: 100%; }
[hidden] { display: none !important; }
main { display: flex; min-height: 100%; }
main:empty { display: none; }
.contents { display: contents; }
@media (prefers-reduced-motion: reduce) { *, ::before, ::after { animation: none !important; transition: none !important; } }
[data-sz-reduced-motion="true"] :is(*, ::before, ::after) { animation: none !important; transition: none !important; }
}`

export function documentoDoJogo({
  faixa,
  letras,
  css,
  corpo,
  codigo,
}: {
  faixa: AgeBand
  letras: { baloo: string; nunito: string }
  css: string
  corpo: string
  codigo: string
}): string {
  const { szLargeControls = 'false', szReducedMotion = 'false' } = document.documentElement.dataset
  const fontes = `@font-face{font-family:"Baloo 2";src:url(${letras.baloo});font-weight:200 1000;font-display:swap}
@font-face{font-family:Nunito;src:url(${letras.nunito});font-weight:200 1000;font-display:swap}`
  return `<!DOCTYPE html><html lang="pt-BR" data-band="${faixa}" data-sz-large-controls="${szLargeControls}" data-sz-reduced-motion="${szReducedMotion}" style="${coresDaPlataforma().replaceAll('"', "'")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style id="fontes">${fontes}</style><style>${BASE}
@layer jogo {
${css}
}
${REGRAS_DA_MOLDURA}</style></head><body data-sz-kids="">${corpo}<script>${CODIGO_DA_MOLDURA}</script><script>${codigo}</script></body></html>`
}
