'use client'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  CloudRain,
  Eye,
  Fan,
  Flower2,
  FolderClosed,
  LampDesk,
  MessageCircleQuestion,
  Moon,
  PersonStanding,
  Plus,
  Power,
  Send,
  Star,
  Sun,
  TreeDeciduous,
} from 'lucide-react'
import type { ReactNode } from 'react'

const figuras = {
  flor: 'Flor',
  abelha: 'Abelha',
  estrela: 'Estrela',
  lua: 'Lua',
  peixe: 'Peixe',
  arvore: 'Árvore',
  borboleta: 'Borboleta',
  caracol: 'Caracol',
  semente: 'Semente no vaso',
  agua: 'Regador',
  laranja: 'Laranja',
  suco: 'Copo de suco',
  espremer: 'Espremedor',
  direita: 'Direita',
  esquerda: 'Esquerda',
  cima: 'Cima',
  pedra: 'Pedra',
  chuva: 'Chuva',
  sol: 'Sol',
  chapeu: 'Chapéu',
  guarda: 'Guarda-chuva',
  casa: 'Casinha',
  grama: 'Gramado',
  ligar: 'Ligar ou desligar',
  mais: 'Aumentar',
  lampada: 'Luminária',
  vento: 'Ventilador',
  perguntar: 'Pedir permissão',
  enviar: 'Mostrar o desenho',
  guardar: 'Guardar na pasta',
  foto: 'Tirar foto',
  adulto: 'Chamar um adulto',
  longe: 'Olhar longe',
  esticar: 'Espreguiçar',
  album: 'Álbum',
  caixa: 'Caixa',
  planta: 'Planta',
}
export type Figura = keyof typeof figuras
export const nome = (f: Figura) => figuras[f]
const icones = {
  direita: ArrowRight,
  esquerda: ArrowLeft,
  cima: ArrowUp,
  chuva: CloudRain,
  sol: Sun,
  lua: Moon,
  estrela: Star,
  ligar: Power,
  mais: Plus,
  lampada: LampDesk,
  vento: Fan,
  arvore: TreeDeciduous,
  perguntar: MessageCircleQuestion,
  enviar: Send,
  guardar: FolderClosed,
  foto: Camera,
  longe: Eye,
  esticar: PersonStanding,
  planta: Flower2,
}
const coral = '#ff7581',
  mel = '#ffcb36',
  azul = '#77d9ff',
  verde = '#70da8c',
  tinta = '#182b4f'
function desenho(f: Figura): ReactNode {
  switch (f) {
    case 'adulto':
      return (
        <>
          <path d="M39 93V73a27 27 0 0 1 54 0v20Z" fill={verde} />
          <circle cx="65" cy="31" r="23" fill="#c17d56" />
          <path d="M41 29Q38 4 64 5Q91 4 89 32Q76 28 68 17Q60 29 41 29Z" fill={tinta} />
          <path d="M57 32v2m16-2v2m-12 8q4 4 8 0" />
          <path d="M7 93q0-21 19-21t19 21Z" fill={mel} />
          <circle cx="26" cy="58" r="17" fill="#ffd3aa" />
          <path d="M9 55q2-21 24-13l9 12-16-5Z" fill="#813c32" />
          <path d="M20 58v1m12-1v1m-10 6q4 4 8 0" />
          <path d="M64 85Q45 69 57 65Q61 64 64 69Q70 60 76 68Q78 75 64 85Z" fill={coral} />
        </>
      )
    case 'flor':
      return (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse
              key={a}
              cx="50"
              cy="25"
              rx="16"
              ry="21"
              transform={'rotate(' + a + ' 50 50)'}
              fill={coral}
            />
          ))}
          <circle cx="50" cy="50" r="22" fill={mel} />
          <path d="M42 46v3m16-3v3m-12 8q4 4 8 0" />
        </>
      )
    case 'abelha':
      return (
        <>
          <ellipse cx="33" cy="27" rx="16" ry="22" fill="#9ceafe" transform="rotate(-35 33 27)" />
          <ellipse cx="56" cy="27" rx="15" ry="21" fill="#d5f7ff" transform="rotate(28 56 27)" />
          <path d="m18 52-14 8 17 7" fill={tinta} />
          <ellipse cx="50" cy="59" rx="38" ry="28" fill={mel} />
          <path d="M35 35Q21 57 36 84M49 32Q35 58 50 86" strokeWidth="8" />
          <path d="M60 54v4m16-4v4m-13 9q6 6 11 0M67 34l7-12" />
          <circle cx="76" cy="20" r="4" fill={tinta} />
          <circle cx="56" cy="64" r="4" fill={coral} stroke="none" />
        </>
      )
    case 'borboleta':
      return (
        <>
          {[1, -1].map((k) => (
            <g key={k} transform={k < 0 ? 'translate(100 0) scale(-1 1)' : undefined}>
              <path d="M49 52C20-18-16 25 20 55 2 81 35 99 49 63Z" fill="#be9dff" />
              <circle cx="25" cy="33" r="10" fill={coral} />
              <circle cx="30" cy="68" r="8" fill={mel} />
              <path d="M50 41 40 19" />
            </g>
          ))}
          <rect x="43" y="36" width="14" height="43" rx="7" fill={mel} />
        </>
      )
    case 'peixe':
      return (
        <>
          <path d="M33 50 7 30v44Z" fill={azul} />
          <path d="M38 34q12-34 27-4" fill={mel} />
          <ellipse cx="57" cy="51" rx="36" ry="25" fill="#ff955e" />
          <path d="M46 30q-16 21 0 42m10-44q-15 22 0 45" stroke="white" />
          <circle cx="72" cy="47" r="3" fill={tinta} />
          <path d="M72 58q5 6 9 0" />
        </>
      )
    case 'caracol':
      return (
        <>
          <path
            d="M75 40 66 18m14 21 7-22M7 78Q46 70 61 59V46a15 15 0 0 1 30 0q0 38-24 38H10Z"
            fill={verde}
          />
          <circle cx="36" cy="51" r="29" fill={mel} />
          <path d="M37 51c17-9 12 24-6 13S20 25 50 33M72 44v3m10-3v3" />
        </>
      )
    case 'semente':
      return (
        <>
          <path d="M20 50h60L70 89H30Z" fill="#fc8962" />
          <rect x="14" y="41" width="72" height="16" rx="6" fill="#ffbd84" />
          <path d="M36 19q34-24 27 1-6 22-27-1Z" fill="#dd9458" />
        </>
      )
    case 'agua':
      return (
        <>
          <circle cx="23" cy="50" r="17" fill={azul} />
          <path d="M27 29h32v20l26-22 8 10-34 38H27Z" fill={azul} />
          <path d="M75 62q-12 14 0 18 12-4 0-18Z" fill="#5888ed" />
        </>
      )
    case 'laranja':
      return (
        <>
          <circle cx="50" cy="57" r="36" fill="#ff9926" />
          <path d="M48 23Q48 0 80 9q-10 21-32 14Z" fill={verde} />
          <path d="M25 48q2-9 12-12" stroke="#fff3cd" strokeWidth="7" />
        </>
      )
    case 'espremer':
      return (
        <>
          <path d="M10 54H90L80 87H20Z" fill={azul} />
          <path d="M30 54q20-69 40 0Z" fill="#fff" />
          <path d="M19 34a31 27 0 1 1 62 0Z" fill="#ff9526" />
          <path d="M35 66h30" stroke="#fff" />
        </>
      )
    case 'suco':
      return (
        <>
          <path d="M19 24h61L70 90H29Z" fill="#ebf8ff" />
          <path d="M24 43H76L69 89H30Z" fill="#ffb21e" />
          <path d="m52 68 8-54 18-6" stroke={tinta} strokeWidth="7" />
          <circle cx="31" cy="28" r="18" fill={mel} />
        </>
      )
    case 'chapeu':
      return (
        <>
          <path d="M20 60Q22 10 50 14q29 1 30 46" fill={mel} />
          <path d="M22 45h56v17H22Z" fill={coral} />
          <ellipse cx="50" cy="65" rx="46" ry="15" fill={mel} />
        </>
      )
    case 'guarda':
      return (
        <>
          <path d="M50 16V82q0 11 11 11t11-11" strokeWidth="6" />
          <path
            d="M6 54Q10 14 50 12q40 2 44 42-11-9-22 0-11-9-22 0-11-9-22 0-11-9-22 0Z"
            fill={coral}
          />
          <path d="M28 54q2-32 22-42 20 10 22 42" />
        </>
      )
    case 'casa':
      return (
        <>
          <path d="M18 46h64v46H18Z" fill="#fff0cc" />
          <path d="M50 10 6 48h88Z" fill={coral} />
          <path d="M42 92V68q0-9 8-9t8 9v24Z" fill="#c98a55" />
          <rect x="64" y="58" width="11" height="12" rx="2" fill={azul} />
        </>
      )
    case 'grama':
      return (
        <>
          <path d="M4 88Q14 50 50 50t46 38Z" fill={verde} />
          <path d="M22 80 34 62h34l12 18Z" fill="#fff" />
          <path d="M45 62 40 80m17-18 5 18M29 71h44" stroke={coral} />
          <path d="M36 46h30l-4 20H40Z" fill="#e0a35f" />
          <path d="M38 46q13-26 26 0" />
        </>
      )
    case 'caixa':
      return (
        <>
          <path d="M12 38h76v48q0 6-6 6H18q-6 0-6-6Z" fill="#ffbd63" />
          <rect x="6" y="20" width="88" height="22" rx="7" fill="#ffd894" />
          <path d="M42 42h16v14H42Z" fill="#fff3d6" />
        </>
      )
    case 'album':
      return (
        <>
          <path d="M8 22q22-10 42 2 20-12 42-2v58q-22-9-42 3-20-12-42-3Z" fill="#fff" />
          <path d="M50 24v59" />
          <rect x="17" y="34" width="23" height="28" rx="4" fill={azul} />
          <path d="m18 58 8-11 6 7 4-4 4 6" fill={verde} />
          <rect x="60" y="34" width="23" height="28" rx="4" fill="none" strokeDasharray="5 6" />
        </>
      )
    case 'pedra':
      return <path d="M6 77 18 43 47 23 80 36 94 76 75 85H22Z" fill="#9daabe" />
  }
}
export function Arte({ f }: { f: Figura }) {
  const Icon = f in icones ? icones[f as keyof typeof icones] : null
  const cor = ['sol', 'lua', 'estrela', 'guardar', 'lampada'].includes(f)
    ? mel
    : ['arvore', 'planta'].includes(f)
      ? verde
      : ['foto', 'esticar'].includes(f)
        ? coral
        : ['ligar', 'mais', 'direita', 'esquerda', 'cima'].includes(f)
          ? 'none'
          : azul
  return Icon ? (
    <Icon aria-hidden="true" color={tinta} fill={cor} strokeWidth={cor === 'none' ? 3 : 1.8} />
  ) : (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="none"
      stroke={tinta}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="4"
    >
      {desenho(f)}
    </svg>
  )
}
