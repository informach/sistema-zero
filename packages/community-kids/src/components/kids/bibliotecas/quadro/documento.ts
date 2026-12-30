import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { CONTROLES_DO_PALCO } from '@sistemazero/member-shell/lib/controles-do-palco'
import { CODIGO_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/codigo'
import { REGRAS_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/regras'

export {
  type ImagensDaMoldura,
  imagensDaMoldura,
  LETRAS,
  lerComoDados,
  lerRecurso,
  lerTexto,
  lerTodos,
} from './recursos'

/**
 * O documento de um jogo que não é React. Ele roda num `<iframe sandbox="allow-scripts">`, com origem
 * opaca: não lê nada da plataforma, e tudo o que mostra (letra, imagem, cor) vai escrito dentro dele.
 * A moldura é a do design system: `moldura.tela` e `moldura.janela`, com as mesmas peças do React.
 */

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
${REGRAS_DA_MOLDURA}
@layer components {${CONTROLES_DO_PALCO}}</style></head><body data-sz-kids="">${corpo}<script>${CODIGO_DA_MOLDURA}</script><script>${codigo}</script></body></html>`
}
