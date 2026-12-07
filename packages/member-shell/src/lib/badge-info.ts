import {
  Armchair,
  Award,
  BrainCircuit,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Lightbulb,
  type LucideIcon,
  MapIcon,
  Medal,
  MessageCircle,
  MessagesSquare,
  Mountain,
  PiggyBank,
  Play,
  Radio,
  Rocket,
  Route,
  Shirt,
  Shuffle,
  Sparkles,
  Star,
  Swords,
  Target,
} from 'lucide-react'
import type { BadgeSlug } from './types'

/**
 * Apresentação das badges (copy kids + ícone) — o CATÁLOGO (slugs/detecção)
 * vive no members (`domain/gamification/badges.ts`); aqui é só como exibir.
 */
export interface BadgeInfo {
  title: string
  description: string
  icon: LucideIcon
}

export const BADGE_INFO: Record<BadgeSlug, BadgeInfo> = {
  'first-lesson': {
    title: 'Primeiro passo',
    description: 'Você concluiu a sua primeira aula!',
    icon: Sparkles,
  },
  'first-showcase': {
    title: 'Meu primeiro jogo',
    description: 'Você publicou o seu primeiro jogo no Mural! Tem até troféu no seu quarto.',
    icon: Gamepad2,
  },
  'plays-10': {
    title: 'Sucesso do Mural',
    description: 'Um jogo seu foi jogado 10 vezes!',
    icon: Play,
  },
  'plays-100': {
    title: 'Estrela do Mural',
    description: 'Um jogo seu foi jogado 100 vezes! Tem até troféu no seu quarto.',
    icon: Star,
  },
  'streak-7': {
    title: 'Semana em chamas',
    description: '7 dias seguidos aprendendo!',
    icon: Flame,
  },
  'streak-30': {
    title: 'Mês lendário',
    description: '30 dias seguidos aprendendo!',
    icon: Flame,
  },
  'streak-60': {
    title: '60 dias de fogo',
    description: '60 dias seguidos aprendendo!',
    icon: Flame,
  },
  'streak-180': {
    title: 'Meio ano em chamas',
    description: '6 meses seguidos aprendendo!',
    icon: Flame,
  },
  'streak-365': {
    title: 'Um ano lendário',
    description: '365 dias seguidos aprendendo!',
    icon: Flame,
  },
  'course-complete': {
    title: 'Curso concluído',
    description: 'Você terminou um curso!',
    icon: MapIcon,
  },
  'course-complete-2': {
    title: 'Dupla de cursos',
    description: 'Você terminou dois cursos!',
    icon: Medal,
  },
  'course-complete-3': {
    title: 'Trio de cursos',
    description: 'Você terminou três cursos!',
    icon: Crown,
  },
  'quiz-perfect': {
    title: 'Na mosca!',
    description: 'Acertou tudo em um quiz!',
    icon: Target,
  },
  'quiz-perfect-10': {
    title: '10 vezes na mosca',
    description: 'Acertou tudo em 10 quizzes!',
    icon: Medal,
  },
  'quiz-perfect-30': {
    title: '30 vezes na mosca',
    description: 'Acertou tudo em 30 quizzes. Mestre!',
    icon: Crown,
  },
  'studio-first': {
    title: 'Criador de jogos',
    description: 'Você mandou bem no seu primeiro projeto do Estúdio!',
    icon: Gamepad2,
  },
  'studio-master-3': {
    title: 'Oficina de jogos',
    description: 'Você cumpriu os objetivos do Estúdio em três aulas!',
    icon: Gamepad2,
  },
  'studio-master-10': {
    title: 'Mestre do Estúdio',
    description: 'Você cumpriu os objetivos do Estúdio em dez aulas. Você é um game designer!',
    icon: Crown,
  },
  'coins-saver-300': {
    title: 'Cofrinho cheio',
    description: 'Você já juntou 300 moedas Zappy!',
    icon: Coins,
  },
  'coins-saver-1000': {
    title: 'Magnata Zappy',
    description: 'Mil moedas Zappy conquistadas. Uau!',
    icon: PiggyBank,
  },
  'pensa-first-idea': {
    title: 'Ideia brilhante',
    description: 'Você clareou a sua primeira ideia no Pensa!',
    icon: Lightbulb,
  },
  'pensa-first-launch': {
    title: 'Plano aprovado',
    description: 'Você concluiu o seu primeiro projeto com o Pensa!',
    icon: Rocket,
  },
  'pensa-creator-3': {
    title: 'Cabeça de criador',
    description: 'Três projetos concluídos com o Pensa. Você pensa como gente grande!',
    icon: BrainCircuit,
  },
  'challenge-first': {
    title: 'Criador do tema',
    description: 'Você topou o Tema do mês e mostrou o seu jogo!',
    icon: Swords,
  },
  'clube-primeiro-post': {
    title: 'Voz da turma',
    description: 'Você começou a sua primeira conversa no Clube dos Criadores!',
    icon: MessagesSquare,
  },
  'challenge-3': {
    title: 'Criador de temas',
    description: 'Você participou de 3 Temas do mês. Que garra!',
    icon: Swords,
  },
  'remix-first': {
    title: 'Remixador(a)',
    description: 'Você fez a sua versão de um jogo do Mural!',
    icon: Shuffle,
  },
  'room-decorator-5': {
    title: 'Decorador(a)',
    description: 'Cinco itens novos no seu quarto. Tá ficando lindo!',
    icon: Armchair,
  },
  'avatar-style-5': {
    title: 'Cheio de Estilo',
    description: 'Cinco peças novas no seu avatar. Que visual!',
    icon: Shirt,
  },
  'mural-commenter-10': {
    title: 'Bom de Papo',
    description: 'Dez comentários seus aprovados no Mural. Os colegas adoram!',
    icon: MessageCircle,
  },
  'live-first-encounter': {
    title: 'Primeiro encontro ao vivo',
    description: 'Você entrou no seu primeiro encontro ao vivo de uma oficina!',
    icon: Radio,
  },
  'live-course-complete': {
    title: 'Oficina completa',
    description:
      'Você terminou todas as aulas de uma oficina ao vivo! Tem até troféu no seu quarto.',
    icon: Award,
  },
  // Trilhas por faixa (G2).
  'track-complete': {
    title: 'Trilha completa',
    description: 'Você fez todos os itens de uma trilha!',
    icon: Route,
  },
  'track-complete-3': {
    title: 'Três trilhas',
    description: 'Três trilhas completas. Que caminhada!',
    icon: Route,
  },
  'went-beyond': {
    title: 'Foi além',
    description: 'Você fez o seu primeiro desafio da faixa seguinte!',
    icon: Mountain,
  },
  'went-beyond-3': {
    title: 'Foi além 3',
    description: 'Três desafios feitos. Você não para!',
    icon: Mountain,
  },
  'went-beyond-10': {
    title: 'Foi além 10',
    description: 'Dez desafios feitos. Que coragem!',
    icon: Mountain,
  },
}

/**
 * Conquista de dias seguidos (`streak-7` … `streak-365`). Com a sequência escondida pelos pais
 * (Famílias e Escolas, lote 3) ela não aparece nem é anunciada: mostrar "7 dias seguidos" traria de
 * volta a contagem que eles esconderam. Fica guardada e volta quando a chave liga.
 */
export function isStreakBadge(slug: string): boolean {
  return slug.startsWith('streak-')
}

/** Slug desconhecido (badge nova do backend antes do deploy daqui) → `null` = a UI ignora. */
export function badgeInfo(slug: string): BadgeInfo | null {
  return (BADGE_INFO as Record<string, BadgeInfo | undefined>)[slug] ?? null
}

/** Fundo e tinta do ladrilho de uma conquista. */
export interface BadgeTone {
  fundo: string
  tinta: string
}

const TOM_AZUL: BadgeTone = { fundo: 'var(--tool-estudio)', tinta: 'var(--tool-estudio-fg)' }
const TOM_AMBAR: BadgeTone = { fundo: 'var(--tool-pensa)', tinta: 'var(--tool-pensa-fg)' }
const TOM_ROXO: BadgeTone = { fundo: 'var(--tool-molda)', tinta: 'var(--tool-molda-fg)' }
const TOM_CORAL: BadgeTone = { fundo: 'var(--tool-pinta)', tinta: 'var(--tool-pinta-fg)' }
const TOM_VERDE: BadgeTone = {
  fundo: 'var(--sz-kids-verde-profundo)',
  tinta: 'var(--sz-tool-on-sig)',
}

const TOM_DO_MURAL = new Set(['first-showcase', 'remix-first', 'mural-commenter-10'])

/**
 * A cor do LADRILHO de uma conquista nos "Feitos da jornada" do Meu perfil (telas-modelo
 * de 11/09/2026: cada feito com o seu quadrado colorido). Os pares são os das oficinas,
 * que já passam AA (tinta escura no âmbar), e o verde é o profundo da paleta, fundo que
 * não segue o tema. A cor sai da FAMÍLIA do slug, para uma conquista nova já nascer
 * colorida sem ninguém lembrar de pintá-la: fogo em coral, nota e ideia em âmbar, Mural e
 * enfeites em roxo, Clube e oficinas ao vivo em verde, aula, curso e Estúdio em azul.
 */
export function badgeTone(slug: string): BadgeTone {
  if (slug.startsWith('streak-')) return TOM_CORAL
  if (slug.startsWith('quiz-') || slug.startsWith('pensa-') || slug.startsWith('coins-')) {
    return TOM_AMBAR
  }
  if (slug.startsWith('clube-') || slug.startsWith('live-')) return TOM_VERDE
  if (
    TOM_DO_MURAL.has(slug) ||
    slug.startsWith('plays-') ||
    slug.startsWith('challenge-') ||
    slug.startsWith('room-') ||
    slug.startsWith('avatar-')
  ) {
    return TOM_ROXO
  }
  return TOM_AZUL
}
