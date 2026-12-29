import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import { badgeColor, badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import type { BadgeSlug } from '@sistemazero/member-shell/lib/types'
import type { LucideIcon } from 'lucide-react'
import type { GamificationMeView } from '@/lib/types'

/**
 * As conquistas nas palavras de quem ganha: o que a pessoa fez (`ganhou`) e o que falta fazer
 * (`como`), com um número que dá para contar. As regras são as do members; aqui é só texto.
 * Conquista nova sem linha aqui aparece com o texto comum.
 */
export const CONQUISTAS: Record<BadgeSlug, { ganhou: string; como: string }> = {
  'first-lesson': { ganhou: 'Você terminou uma aula.', como: 'Termine a sua primeira aula.' },
  'first-showcase': { ganhou: 'Você pôs um jogo no Mural.', como: 'Ponha um jogo no Mural.' },
  'plays-10': { ganhou: 'Seu jogo foi jogado 10 vezes.', como: 'Um jogo seu é jogado 10 vezes.' },
  'plays-100': {
    ganhou: 'Seu jogo foi jogado 100 vezes.',
    como: 'Um jogo seu é jogado 100 vezes.',
  },
  'streak-7': { ganhou: 'Você veio 7 dias seguidos.', como: 'Faça uma parte por 7 dias.' },
  'streak-30': { ganhou: 'Você veio 30 dias seguidos.', como: 'Faça uma parte por 30 dias.' },
  'streak-60': { ganhou: 'Você veio 60 dias seguidos.', como: 'Faça uma parte por 60 dias.' },
  'streak-180': { ganhou: 'Você veio 180 dias seguidos.', como: 'Faça uma parte por 180 dias.' },
  'streak-365': { ganhou: 'Você veio 365 dias seguidos.', como: 'Faça uma parte por 365 dias.' },
  'course-complete': { ganhou: 'Você terminou um curso.', como: 'Termine um curso.' },
  'course-complete-2': { ganhou: 'Você terminou 2 cursos.', como: 'Termine 2 cursos.' },
  'course-complete-3': { ganhou: 'Você terminou 3 cursos.', como: 'Termine 3 cursos.' },
  'quiz-perfect': { ganhou: 'Você acertou um quiz inteiro.', como: 'Acerte um quiz inteiro.' },
  'quiz-perfect-10': {
    ganhou: 'Você acertou 10 quizzes inteiros.',
    como: 'Acerte 10 quizzes inteiros.',
  },
  'quiz-perfect-30': {
    ganhou: 'Você acertou 30 quizzes inteiros.',
    como: 'Acerte 30 quizzes inteiros.',
  },
  'studio-first': {
    ganhou: 'Você fez um projeto no Estúdio.',
    como: 'Faça o projeto do Estúdio numa aula.',
  },
  'studio-master-3': {
    ganhou: 'Você fez o projeto de 3 aulas.',
    como: 'Faça o projeto do Estúdio em 3 aulas.',
  },
  'studio-master-10': {
    ganhou: 'Você fez o projeto de 10 aulas.',
    como: 'Faça o projeto do Estúdio em 10 aulas.',
  },
  'coins-saver-300': { ganhou: 'Você juntou 300 moedas.', como: 'Junte 300 moedas.' },
  'coins-saver-1000': { ganhou: 'Você juntou 1.000 moedas.', como: 'Junte 1.000 moedas.' },
  'pensa-first-idea': {
    ganhou: 'Você montou uma ideia no Pensa.',
    como: 'Monte uma ideia no Pensa.',
  },
  'pensa-first-launch': {
    ganhou: 'Você terminou um plano do Pensa.',
    como: 'Termine um plano do Pensa.',
  },
  'pensa-creator-3': {
    ganhou: 'Você terminou 3 planos do Pensa.',
    como: 'Termine 3 planos do Pensa.',
  },
  'challenge-first': { ganhou: 'Você fez o Tema do mês.', como: 'Faça um jogo do Tema do mês.' },
  'clube-primeiro-post': {
    ganhou: 'Você começou uma conversa no Clube.',
    como: 'Comece uma conversa no Clube.',
  },
  'challenge-3': { ganhou: 'Você fez 3 Temas do mês.', como: 'Faça 3 Temas do mês.' },
  'remix-first': {
    ganhou: 'Você fez a sua versão de um jogo.',
    como: 'Faça a sua versão de um jogo do Mural.',
  },
  'room-decorator-5': {
    ganhou: 'Você escolheu 5 peças para o quarto.',
    como: 'Escolha 5 peças novas para o quarto.',
  },
  'avatar-style-5': {
    ganhou: 'Você escolheu 5 roupas novas.',
    como: 'Escolha 5 roupas novas para o personagem.',
  },
  'mural-commenter-10': {
    ganhou: 'Você fez 10 comentários no Mural.',
    como: 'Faça 10 comentários no Mural.',
  },
  'live-first-encounter': {
    ganhou: 'Você entrou numa oficina ao vivo.',
    como: 'Entre numa oficina ao vivo.',
  },
  'live-course-complete': {
    ganhou: 'Você terminou uma oficina.',
    como: 'Termine uma oficina ao vivo.',
  },
  'track-complete': { ganhou: 'Você terminou uma trilha.', como: 'Termine uma trilha.' },
  'track-complete-3': { ganhou: 'Você terminou 3 trilhas.', como: 'Termine 3 trilhas.' },
  'went-beyond': { ganhou: 'Você fez um desafio.', como: 'Faça um desafio da faixa seguinte.' },
  'went-beyond-3': { ganhou: 'Você fez 3 desafios.', como: 'Faça 3 desafios da faixa seguinte.' },
  'went-beyond-10': {
    ganhou: 'Você fez 10 desafios.',
    como: 'Faça 10 desafios da faixa seguinte.',
  },
}

export interface Conquista {
  slug: string
  nome: string
  icone: LucideIcon
  cor: CorDeFuncao
  frase: string
  ganhaEm: string | null
}

export interface QuaisConquistas {
  /** A família escondeu os dias seguidos: as conquistas deles saem. */
  comDias: boolean
  /** Quem nunca foi a uma oficina ao vivo não vê as que faltam delas. */
  comOficina?: boolean
  /** No Realizador não há faixa seguinte: as de desafio que faltam saem. */
  comProximaFaixa?: boolean
}

/** As ganhas, da mais nova para a mais antiga, e as que faltam, na ordem do catálogo. */
export function lerConquistas(
  badges: GamificationMeView['badges'],
  { comDias, comOficina = false, comProximaFaixa = true }: QuaisConquistas,
): { ganhas: Conquista[]; faltam: Conquista[]; total: number } {
  const aparece = ({ slug, unlockedAt }: (typeof badges)[number]) =>
    (comDias || !slug.startsWith('streak-')) &&
    (unlockedAt !== null ||
      ((comOficina || !slug.startsWith('live-')) &&
        (comProximaFaixa || !slug.startsWith('went-beyond'))))
  const todas = badges.filter(aparece).flatMap(({ slug, unlockedAt }): Conquista[] => {
    const info = badgeInfo(slug)
    if (!info) return []
    const texto = CONQUISTAS[slug as BadgeSlug]
    return [
      {
        slug,
        nome: info.title,
        icone: info.icon,
        cor: badgeColor(slug),
        frase: (unlockedAt === null ? texto?.como : texto?.ganhou) ?? info.description,
        ganhaEm: unlockedAt,
      },
    ]
  })
  return {
    ganhas: todas
      .filter((item) => item.ganhaEm !== null)
      .sort((a, b) => (b.ganhaEm ?? '').localeCompare(a.ganhaEm ?? '')),
    faltam: todas.filter((item) => item.ganhaEm === null),
    total: todas.length,
  }
}

const DIAS_DAS_CONQUISTAS = [7, 30, 60, 180, 365] as const
const TRILHAS_DAS_CONQUISTAS: Readonly<Record<string, number>> = { 'track-complete-3': 3 }

/**
 * Quanto já foi de uma conquista que falta. Só para o que esta tela sabe contar, os dias seguidos e
 * as trilhas; as outras contas moram no servidor, que ainda não as manda.
 */
export function andamentoDa(
  slug: string,
  { dias, trilhas }: { dias: number | null; trilhas: number | null },
): { feito: number; total: number } | null {
  const total = DIAS_DAS_CONQUISTAS.find((n) => slug === `streak-${n}`)
  if (total) return dias === null ? null : { feito: Math.min(dias, total), total }
  const deTrilhas = TRILHAS_DAS_CONQUISTAS[slug]
  return deTrilhas && trilhas !== null
    ? { feito: Math.min(trilhas, deTrilhas), total: deTrilhas }
    : null
}

/** "Falta pouco para a próxima": só quando a conta é certa e falta até 3 dias. */
export function faltaPoucoPara(
  gamification: Pick<GamificationMeView, 'streak' | 'badges'>,
  comDias: boolean,
): string | null {
  if (!comDias || gamification.streak.current < 1) return null
  const proxima = DIAS_DAS_CONQUISTAS.find((dias) => {
    const badge = gamification.badges.find((item) => item.slug === `streak-${dias}`)
    return badge && badge.unlockedAt === null && dias > gamification.streak.current
  })
  if (!proxima) return null
  const faltam = proxima - gamification.streak.current
  return faltam > 3
    ? null
    : `Falta pouco para a próxima: mais ${faltam === 1 ? '1 dia seguido' : `${faltam} dias seguidos`}!`
}
