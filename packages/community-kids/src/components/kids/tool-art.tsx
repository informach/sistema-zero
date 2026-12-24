import type { CreativeToolId } from '@sistemazero/core/journey'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Marco C (C7, aprovado pela dona): a imagem representativa de cada ferramenta (os SVGs aprovados,
 * viewBox 0 0 100 100, com as cores próprias), inline para sair junto com a página, sem pedido a
 * mais. Vale nos cartões e blocos de ENTRAR nas ferramentas (Criar e Início de todas as faixas) e
 * onde a ferramenta aparece como figura num ladrilho claro. Os ladrilhos coloridos pequenos do
 * menu e os selos de canto continuam com os ícones de linha.
 */
const ARTE: Record<CreativeToolId, ReactNode> = {
  pinta: (
    <>
      <path
        d="M83.6 3.8Q85.3 3.2 87.8 3.5Q90.3 3.9 92.1 5.4Q93.8 6.9 94.5 8.6Q95.2 10.3 95.0 12.7Q94.8 15.0 81.6 33.8Q68.4 52.6 64.3 57.5Q60.2 62.3 56.6 58.6Q52.9 54.9 47.8 52.2Q42.6 49.4 51.0 39.0Q59.4 28.5 69.4 17.5Q79.5 6.5 80.6 5.4Q81.8 4.3 83.6 3.8Z"
        fill="#6C3AF5"
      />
      <path
        d="M37.1 55.9Q39.5 54.9 40.7 55.0Q41.8 55.1 43.8 56.0Q45.8 56.9 50.2 60.6Q54.6 64.4 55.6 66.1Q56.5 67.9 56.2 70.4Q55.9 73.0 54.3 75.5Q52.8 78.1 48.8 81.2Q44.9 84.3 41.0 85.9Q37.0 87.5 32.6 87.5Q28.2 87.5 27.8 86.5Q27.3 85.5 28.2 84.2Q29.0 82.9 29.2 81.7Q29.5 80.6 28.9 75.6Q28.4 70.7 29.1 67.3Q29.8 63.9 30.9 61.7Q32.1 59.4 33.4 58.1Q34.7 56.8 37.1 55.9Z"
        fill="#6C3AF5"
      />
      <path
        d="M5.7 86.3Q7.1 85.5 11.3 86.7Q15.6 88.0 18.8 88.0Q22.1 88.0 23.5 89.9Q25.0 91.8 28.0 92.4Q31.0 93.1 28.2 94.6Q25.3 96.1 19.1 96.1Q12.8 96.1 10.0 95.1Q7.3 94.1 5.6 92.7Q4.0 91.4 3.9 90.0Q3.7 88.6 4.0 87.9Q4.3 87.2 5.7 86.3Z"
        fill="#FB4AA4"
      />
    </>
  ),
  molda: (
    <>
      <g strokeLinejoin="round" strokeWidth="7">
        <path d="M50 7 90 29.5 50 52 10 29.5Z" fill="#3ED1BF" stroke="#3ED1BF" />
        <path d="M10 29.5 50 52v42L10 71.5Z" fill="#07ACB0" stroke="#07ACB0" />
        <path d="M90 29.5 50 52v42l40-22.5Z" fill="#0A7889" stroke="#0A7889" />
      </g>
    </>
  ),
  'estudio-completo': (
    <>
      <rect x="52.5" y="25" width="46" height="50" rx="8" fill="#0D64FF" />
      <circle cx="52.5" cy="50" r="10.5" fill="#fff" />
      <rect x="1.5" y="25" width="48" height="50" rx="8" fill="#FEB204" />
      <circle cx="50" cy="50" r="8.5" fill="#FEB204" />
      <path d="M14.5 38v26" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M14.5 38.5c6-3.3 11.2 2.8 20.5 0v13c-9.3 2.8-14.5-3.3-20.5 0Z" fill="#fff" />
      <path
        d="M66 50h22M79.5 41.5 88 50l-8.5 8.5"
        fill="none"
        stroke="#fff"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  pensa: (
    <>
      <path
        d="M50 3c18.4 0 32 14.2 32 31.6 0 11.3-5.8 18.9-11.7 25.1-3.6 3.8-5.3 7-5.6 10.6H35.3c-.3-3.6-2-6.8-5.6-10.6C23.8 53.5 18 45.9 18 34.6 18 17.2 31.6 3 50 3Z"
        fill="#FCB005"
      />
      <path
        d="M56 15.5 38.5 41.5h12L45.5 61 63.5 33.5H51.5Z"
        fill="#fff"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="33" y="75" width="34" height="8.5" rx="4.25" fill="#BE5F03" />
      <rect x="35.5" y="88" width="29" height="8.5" rx="4.25" fill="#BE5F03" />
    </>
  ),
}

export function ToolArt({ tool, className }: { tool: CreativeToolId; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      data-tool-art={tool}
      className={cn('shrink-0', className)}
    >
      {ARTE[tool]}
    </svg>
  )
}

/** Só o desenho (0 0 100 100), para entrar numa cena que já é um SVG. */
export function ToolArtDesenho({ tool }: { tool: CreativeToolId }) {
  return ARTE[tool]
}
