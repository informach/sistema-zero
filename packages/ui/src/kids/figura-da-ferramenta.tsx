import { clsx } from 'clsx'
import type { ComponentProps, ReactNode } from 'react'

export type FerramentaDeCriar = 'estudio' | 'pinta' | 'molda' | 'pensa'
/** As que têm desenho próprio: as de cima, o Sonora e o Meu Computador. */
export type FerramentaComFigura = FerramentaDeCriar | 'sonora' | 'computador'

const ARTE: Readonly<Record<FerramentaComFigura, ReactNode>> = {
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
  estudio: (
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
  sonora: (
    <>
      <path
        d="M36 22 84 10v14L36 36z"
        fill="#c8246f"
        stroke="#c8246f"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M36 24v52M84 12v50" stroke="#f0529a" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="25" cy="78" rx="15.5" ry="12.5" transform="rotate(-18 25 78)" fill="#f0529a" />
      <ellipse cx="73" cy="64" rx="15.5" ry="12.5" transform="rotate(-18 73 64)" fill="#f0529a" />
      <circle cx="56" cy="88" r="6" fill="#FEB204" />
      <circle cx="12" cy="40" r="5" fill="#8452ec" />
    </>
  ),
  computador: (
    <>
      <rect x="6" y="12" width="88" height="60" rx="10" fill="#0b7a54" />
      <rect x="14" y="20" width="72" height="44" rx="4" fill="#c9f2df" />
      <path d="M42 72h16l3 12H39z" fill="#075c3f" />
      <rect x="27" y="82" width="46" height="9" rx="4.5" fill="#0b7a54" />
      <rect x="21" y="27" width="13" height="13" rx="3.5" fill="#FEB204" />
      <rect x="21" y="45" width="13" height="13" rx="3.5" fill="#0D64FF" />
      <path
        d="m46 30 26 13-11 4-5 11z"
        fill="#075c3f"
        stroke="#fff"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </>
  ),
}

/** O desenho da ferramenta, com as cores próprias: para entrar nela, em Criar, no Início e na galeria. */
export function FiguraDaFerramenta({
  ferramenta,
  className,
  ...resto
}: { ferramenta: FerramentaComFigura } & Omit<ComponentProps<'svg'>, 'children'>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      {...resto}
      className={clsx('shrink-0', className)}
    >
      {ARTE[ferramenta]}
    </svg>
  )
}

/** Só o desenho (0 0 100 100), para entrar numa cena que já é um SVG. */
export function DesenhoDaFerramenta({ ferramenta }: { ferramenta: FerramentaComFigura }) {
  return ARTE[ferramenta]
}
