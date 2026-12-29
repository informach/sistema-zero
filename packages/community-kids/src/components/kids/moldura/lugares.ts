import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { type CorDeFuncao, desde } from '@sistemazero/member-shell/components/kids'
import {
  Award,
  BedDouble,
  Blocks,
  Box,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  CircleUserRound,
  Compass,
  House,
  Image,
  Lightbulb,
  ListChecks,
  type LucideIcon,
  Mail,
  Map as Mapa,
  MessagesSquare,
  Monitor,
  Music,
  Palette,
  Route,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  CREATORS_WALL_HREF,
  HELP_NAV,
  isNavActive,
  navSectionOf,
  platformNavItems,
  voltarPara,
} from '../nav'

/** Um lugar da plataforma para as telas que só sabem o endereço: a que chega e a que não abriu. */
export type Lugar = Readonly<{
  /** O título da página. Sem ele, só a página sabe (o nome do curso, da criança, da atividade). */
  titulo?: string | ((faixa: AgeBand | null) => string)
  /** "O Meu espaço": o começo de "não abriu agora". */
  nome: string
  /** "o seu espaço": o fim de "Abrindo". */
  abrindo: string
  cor: CorDeFuncao
  icone: LucideIcon
  /** Para onde o Voltar leva, quando o menu desta faixa não diz. */
  dentroDe?: string
  /** As páginas de dentro voltam para esta, e não para a parte do menu. */
  comDentro?: boolean
}>

const lugar = (
  cor: CorDeFuncao,
  icone: LucideIcon,
  nome: string,
  { abrindo = nome.charAt(0).toLowerCase() + nome.slice(1), ...resto }: Partial<Lugar> = {},
): Lugar => ({ cor, icone, nome, abrindo, ...resto })

const CURSO = lugar('verde', Route, 'Este curso', { abrindo: 'o curso' })
const LUGARES: Readonly<Record<string, Lugar>> = {
  '/trilhas': lugar('verde', Route, 'O Aprender'),
  '/cursos': CURSO,
  '/bibliotecas': lugar('verde', Mapa, 'A biblioteca'),
  '/atividades': lugar('verde', ListChecks, 'A sua lista', { titulo: 'Para fazer' }),
  '/oficinas': lugar('teal', CalendarDays, 'A parte das oficinas', {
    titulo: (faixa) => (faixa === 'inventor' ? 'Oficinas' : 'Oficinas ao vivo'),
    abrindo: 'as oficinas',
    dentroDe: '/',
    comDentro: true,
  }),
  '/criar': lugar('roxo', Sparkles, 'O Criar'),
  '/estudio': lugar('azul', Blocks, 'O Estúdio', { titulo: 'Estúdio' }),
  '/pinta': lugar('roxo', Palette, 'O Pinta', { titulo: 'Pinta' }),
  '/sonora': lugar('amarelo', Music, 'O Sonora', { titulo: 'Sonora', dentroDe: '/criar' }),
  '/meu-computador': lugar('azul', Monitor, 'O Meu Computador', {
    titulo: 'Meu Computador',
    dentroDe: '/criar',
  }),
  '/molda': lugar('teal', Box, 'O Molda', { titulo: 'Molda' }),
  '/pensa': lugar('laranja', Lightbulb, 'O Pensa', { titulo: 'Pensa' }),
  '/comunidade': lugar('rosa', Users, 'A Comunidade', {
    titulo: (faixa) => (!faixa || desde(faixa, 'arquiteto') ? 'Comunidade' : 'Nossa turma'),
  }),
  [CREATORS_WALL_HREF]: lugar('rosa', Image, 'O Mural', {
    titulo: (faixa) => (!faixa || desde(faixa, 'construtor') ? 'Mural dos Criadores' : 'Mural'),
  }),
  '/clube-dos-criadores': lugar('rosa', MessagesSquare, 'O Clube', {
    titulo: 'Clube dos Criadores',
  }),
  '/crianca': lugar('rosa', CircleUserRound, 'Este perfil', {
    abrindo: 'o perfil',
    dentroDe: '/comunidade',
  }),
  '/perfil': lugar('laranja', CircleUserRound, 'O Meu espaço', { abrindo: 'o seu espaço' }),
  '/quarto': lugar('laranja', BedDouble, 'O seu quarto', { titulo: 'Meu quarto' }),
  '/meu-avatar': lugar('laranja', CircleUserRound, 'O seu personagem', {
    titulo: 'Meu personagem',
  }),
  '/certificados': lugar('laranja', Award, 'A parte dos certificados', {
    titulo: 'Meus certificados',
    abrindo: 'os seus certificados',
    dentroDe: '/perfil',
  }),
  '/ranking': lugar('amarelo', ChartColumn, 'A Liga', {
    titulo: 'Ranking e liga',
    dentroDe: '/perfil',
  }),
  '/recados': lugar('azul', Mail, 'A parte dos recados', {
    titulo: 'Recados',
    abrindo: 'os seus recados',
    comDentro: true,
  }),
}
/** O título das páginas que ficam dentro de uma parte e têm endereço fixo. */
const DE_DENTRO: Readonly<Record<string, string>> = {
  '/trilhas/desafio': 'Quer ir além?',
  '/criar/acervo': 'Minhas criações',
  '/perfil/conquistas': 'Minhas conquistas',
  '/perfil/diario': 'Meu diário',
  '/perfil/dias': 'Dias seguidos',
  '/perfil/do-meu-jeito': 'Do meu jeito',
}
/** Do Construtor em diante, o Mural e o Clube estão no menu aberto da Comunidade: sem Voltar. */
const NO_MENU_DA_COMUNIDADE = [CREATORS_WALL_HREF, '/clube-dos-criadores']
const INICIO = lugar('azul', House, 'O Início')
const OUTRO = lugar('azul', Compass, 'Esta página', { abrindo: 'a página' })

const dentro = (caminho: string, de: string) => caminho === de || caminho.startsWith(`${de}/`)

/** O endereço de uma aula, com o do curso dela. */
export function aulaDoCaminho(caminho: string): string | null {
  return /^(\/cursos\/[^/]+)\/aulas\/[^/]+/.exec(caminho)?.[1] ?? null
}

export function lugarDoCaminho(caminho: string, faixa: AgeBand | null): Lugar {
  if (caminho === '/' || caminho === '') return INICIO
  if (aulaDoCaminho(caminho)) return { ...CURSO, nome: 'Esta aula', abrindo: 'a aula' }
  if (dentro(caminho, '/como-fazer')) {
    const { helpLabel } = kidsPlatformPresentation(faixa)
    return lugar('amarelo', CircleHelp, `O ${helpLabel}`)
  }
  return LUGARES[`/${caminho.split('/')[1]}`] ?? OUTRO
}

/**
 * O alto de uma página pelo endereço dela: o título, a parte da plataforma em que ela fica e para
 * onde o Voltar leva. As partes do menu desta faixa não têm Voltar; o que está dentro de uma delas
 * volta para ela.
 */
export function altoDoCaminho(caminho: string, faixa: AgeBand | null) {
  const raiz = `/${caminho.split('/')[1]}`
  const { titulo, dentroDe, comDentro } = lugarDoCaminho(caminho, faixa)
  const nome = typeof titulo === 'function' ? titulo(faixa) : titulo
  const partes = [
    ...platformNavItems(faixa),
    { ...HELP_NAV, label: kidsPlatformPresentation(faixa).helpLabel },
  ]
  const parte = partes.find(({ href }) => href === caminho)
  if (parte) return { titulo: nome ?? parte.label, parte: nome ?? parte.label, voltar: null }

  const noMenu = partes.find(({ href }) => isNavActive(caminho, href))
  const secao = navSectionOf(caminho)?.href
  const href =
    comDentro && caminho !== raiz
      ? raiz
      : (noMenu?.href ?? (secao === caminho ? undefined : secao) ?? dentroDe ?? null)
  const dona =
    partes.find((item) => item.href === href) ??
    // Até o Explorador, o Mural faz o papel da Comunidade no menu.
    (href === '/comunidade' ? partes.find((item) => item.href === CREATORS_WALL_HREF) : undefined)
  const destino = dona?.href ?? (href === '/comunidade' ? null : href)
  const semVoltar = destino === '/comunidade' && NO_MENU_DA_COMUNIDADE.includes(caminho)
  return {
    titulo: DE_DENTRO[caminho] ?? (LUGARES[caminho] ? (nome ?? null) : null),
    parte: nome ?? null,
    voltar:
      !destino || destino === caminho || semVoltar
        ? null
        : voltarPara(destino, destino === HELP_NAV.href ? dona?.label : undefined),
  }
}
