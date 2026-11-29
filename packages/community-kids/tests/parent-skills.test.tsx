import { afterEach, describe, expect, test } from 'bun:test'
import type { ChildSkillsView } from '@sistemazero/core/skills'
import { cleanup, render, screen } from '@testing-library/react'
import { SkillOfTheWeekCard, SkillsMonthCard } from '../src/app/pais/_components/child-skills'
import { weekWithPractice } from '../src/app/pais/_components/use-children-stats'
import type { ChildDashboardView, ProfileView } from '../src/lib/types'

// Mapa de habilidades na área dos pais (Famílias e Escolas, lote 6; telas B5 e B6).

afterEach(cleanup)

const THEO = '11111111-1111-4111-8111-111111111111'
const LIA = '22222222-2222-4222-8222-222222222222'

function child(
  profileId: string,
  name: string,
  skills: ChildSkillsView | null,
): ChildDashboardView {
  return {
    profileId,
    name,
    avatarUrl: null,
    xp: 0,
    streak: { current: 0, best: 0 },
    badgesCount: 0,
    coursesInProgress: 0,
    coursesCompleted: 0,
    projectsCount: 0,
    rankingPosition: null,
    week: {
      xpEarned: 0,
      lessonsCompleted: 2,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
      projectsSubmitted: 0,
    },
    skills,
  }
}

const profile = (id: string, name: string) => ({ id, name }) as ProfileView

const THEO_SKILLS: ChildSkillsView = {
  week: [
    { skill: 'testar', count: 2 },
    { skill: 'passos', count: 1 },
  ],
  month: [
    { skill: 'passos', count: 9 },
    { skill: 'testar', count: 7 },
    { skill: 'criar', count: 1 },
  ],
  highlight: {
    skill: 'testar',
    kind: 'objective',
    label: 'Faça a nave atirar',
    attempts: 4,
    lessonTitle: 'Nave Contra Asteroides, aula 5',
  },
}

describe('Mapa de habilidades na área dos pais', () => {
  test('a página do filho mostra o mês em barras, com o nome e sem prometer medir o que sabe', () => {
    render(<SkillsMonthCard child={child(THEO, 'Theo', THEO_SKILLS)} />)
    expect(screen.getByRole('heading', { name: 'O que Theo praticou neste mês' })).toBeTruthy()
    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual([
      'Pensar em passos9 vezes',
      'Testar e corrigir7 vezes',
      'Criar e mostrar1 vez',
    ])
    expect(
      screen.getByText(
        'Theo tem praticado mais pensar em passos e testar e corrigir. Este registro mostra o que Theo fez, e não mede o quanto sabe.',
      ),
    ).toBeTruthy()
  })

  test('sem nada marcado praticado (ou com a leitura falha), o bloco do mês some', () => {
    const vazio = render(
      <SkillsMonthCard child={child(THEO, 'Theo', { week: [], month: [], highlight: null })} />,
    )
    expect(vazio.container.innerHTML).toBe('')
    vazio.unmount()
    const falhou = render(<SkillsMonthCard child={child(THEO, 'Theo', null)} />)
    expect(falhou.container.innerHTML).toBe('')
  })

  test('o Início conta a habilidade da semana do primeiro filho com um fato, com a dica e a aula', () => {
    render(
      <SkillOfTheWeekCard
        profiles={[profile(LIA, 'Lia'), profile(THEO, 'Theo')]}
        stats={{
          state: 'ready',
          children: [
            child(LIA, 'Lia', { week: [], month: [], highlight: null }),
            child(THEO, 'Theo', THEO_SKILLS),
          ],
        }}
        ownedParentCourseSlugs={['transformando-o-vilao-em-aliado']}
        parentLessonIds={{ 'transformando-o-vilao-em-aliado:5': 'aula-5-id' }}
      />,
    )
    expect(screen.getByText('Habilidade da semana de Theo')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Testar e corrigir' })).toBeTruthy()
    expect(
      screen.getByText(
        'Theo verificou o projeto 4 vezes até cumprir “Faça a nave atirar”, e conseguiu.',
      ),
    ).toBeTruthy()
    const link = screen.getByRole('link')
    expect(link.textContent).toBe('Ver a aula 5 do seu curso: Será que meu filho consegue?')
    expect(link.getAttribute('href')).toBe(
      '/pais/cursos/transformando-o-vilao-em-aliado/aulas/aula-5-id',
    )
  })

  test('sem o curso para pais, a aula diz de qual curso é; sem fato, o cartão some', () => {
    const { rerender, container } = render(
      <SkillOfTheWeekCard
        profiles={[profile(THEO, 'Theo')]}
        stats={{ state: 'ready', children: [child(THEO, 'Theo', THEO_SKILLS)] }}
        ownedParentCourseSlugs={[]}
      />,
    )
    expect(screen.getByRole('link').textContent).toBe(
      'Ver a aula 5 de Transformando o vilão em aliado: Será que meu filho consegue?',
    )
    rerender(
      <SkillOfTheWeekCard
        profiles={[profile(THEO, 'Theo')]}
        stats={{ state: 'failed' }}
        ownedParentCourseSlugs={[]}
      />,
    )
    expect(container.innerHTML).toBe('')
  })

  test('a frase da semana junta o que a criança fez e o que praticou', () => {
    expect(weekWithPractice(child(THEO, 'Theo', THEO_SKILLS))).toBe(
      '2 aulas concluídas. Praticou testar e corrigir e pensar em passos.',
    )
    expect(weekWithPractice(child(THEO, 'Theo', null))).toBe('2 aulas concluídas.')
  })
})
