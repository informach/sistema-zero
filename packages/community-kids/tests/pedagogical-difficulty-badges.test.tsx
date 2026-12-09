import { describe, expect, test } from 'bun:test'
import type { LearnerPedagogicalClassification } from '@sistemazero/core/learning-difficulty'
import { renderToStaticMarkup } from 'react-dom/server'
import { PedagogicalDifficultyBadges } from '../src/components/kids/pedagogical-difficulty-badges'

const reviewed: LearnerPedagogicalClassification = {
  ageBand: 'explorador',
  topic: 'Sequências',
  difficulty: { from: 'basic', to: 'intermediate' },
  status: 'reviewed',
  objective: 'Prever e testar a ordem das ações.',
  prerequisites: ['Reconhecer a ação de cada cartão.'],
  supports: ['Leitura acompanhada.'],
  rubricVersion: 1,
}

describe('dificuldade do conteúdo relativa à faixa', () => {
  test('mostra tema, faixa e intervalo revisado, sem transformar o ano escolar em nível', () => {
    const html = renderToStaticMarkup(
      <PedagogicalDifficultyBadges classifications={[reviewed]} ageBand="explorador" />,
    )
    expect(html).toContain('Sequências: Básico a intermediário')
    expect(html).toContain('Explorador')
    expect(html).not.toContain('Nível 2')
  })

  test('sem revisão ou sem faixa explícita não inventa dificuldade', () => {
    expect(renderToStaticMarkup(<PedagogicalDifficultyBadges ageBand="explorador" />)).toBe('')
    expect(
      renderToStaticMarkup(
        <PedagogicalDifficultyBadges classifications={[reviewed]} ageBand={null} />,
      ),
    ).toBe('')
    expect(
      renderToStaticMarkup(
        <PedagogicalDifficultyBadges classifications={[reviewed]} ageBand="construtor" />,
      ),
    ).toBe('')
    const proposed = {
      ...reviewed,
      status: 'proposed',
    } as unknown as LearnerPedagogicalClassification
    expect(
      renderToStaticMarkup(
        <PedagogicalDifficultyBadges classifications={[proposed]} ageBand="explorador" />,
      ),
    ).toBe('')
  })
})
