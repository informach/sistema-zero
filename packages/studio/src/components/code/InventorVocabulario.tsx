import type { JSX } from 'react'
import { useStudioConfig } from '../../studio/config'
import { INVENTOR_COPY } from '../inventor/inventorCopy'

/**
 * O vocabulário do texto na Ponte, na ordem em que aparece num jogo de blocos: o sinal e o que ele
 * quer dizer em palavras. O guia do Inventor: "traduzir vocabulário e destacar o trecho necessário";
 * ler e modificar um trecho curto, nunca passagem obrigatória para texto.
 */
export const VOCABULARIO_DA_PONTE = [
  { sinal: 'let pontos = 0', chave: 'let' },
  { sinal: 'if ( … )', chave: 'if' },
  { sinal: '>   <   ===', chave: 'compare' },
  { sinal: 'drone.x', chave: 'property' },
  { sinal: 'function patrulhar(v)', chave: 'function' },
  { sinal: '{ … }', chave: 'braces' },
] as const

/**
 * "O que o texto quer dizer" embaixo do código da Ponte, só no Inventor (proposta visual de
 * 11/12/2026, prancha F3). Fechado por padrão, para o código ficar com o espaço.
 */
export function InventorVocabulario(): JSX.Element | null {
  if (!useStudioConfig().inventor) return null
  return (
    <details
      className="shrink-0 border-sz-border border-t bg-sz-panel px-3 py-2 text-sm text-sz-fg"
      data-sz-inventor-vocabulario=""
    >
      <summary className="cursor-pointer font-semibold">{INVENTOR_COPY.ponte.titulo}</summary>
      <dl className="m-0 mt-2 grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5">
        {VOCABULARIO_DA_PONTE.map(({ sinal, chave }) => (
          <div key={chave} className="contents">
            <dt className="font-mono text-xs text-sz-accent">{sinal}</dt>
            <dd className="m-0">{INVENTOR_COPY.ponte.palavras[chave]}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-sz-fg-soft">{INVENTOR_COPY.ponte.dica}</p>
    </details>
  )
}
