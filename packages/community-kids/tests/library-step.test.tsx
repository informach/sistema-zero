import { afterEach, describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { cleanup, render, screen } from '@testing-library/react'
import { LibraryStep } from '../src/components/kids/band-tracks/library-step'
import { naFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

await fingirNavegacao({})
afterEach(cleanup)

/** A etapa biblioteca inteira aberta (Marco B, prancha XX-3). */
const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const LIB = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'
const item: LearnerTrackItemView = {
  kind: 'library',
  id: LIB,
  slug: null,
  title: 'Regras de jogo',
  subtitle: null,
  coverImageUrl: null,
  ageBand: 'construtor',
  done: false,
  lessons: null,
  activity: null,
  library: {
    libraryId: LIB,
    activities: [
      { id: 'a1', title: 'Contar moedas', revisionId: 'r1', done: true },
      { id: 'a2', title: 'Placar na tela', revisionId: 'r2', done: false },
      { id: 'a3', title: 'Tempo acabando', revisionId: 'r3', done: false },
    ],
    done: 1,
    total: 3,
  },
}

const tela = (faixa: AgeBand, o = item) =>
  render(<LibraryStep trackId={TRACK} trackName="Criação de Jogos" item={o} />, {
    wrapper: naFaixa(faixa),
  })

describe('a etapa biblioteca inteira', () => {
  test('o andamento, a ordem, o botão da atividade de agora e a volta para a trilha', () => {
    tela('construtor')
    expect(screen.getByRole('heading', { level: 1, name: 'Regras de jogo' })).toBeDefined()
    expect(screen.getByRole('progressbar', { name: '3 atividades · 1 feita' })).toBeDefined()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Contar moedas',
      'Placar na tela',
      'Tempo acabando',
    ])
    // As estrelas da feita vêm da trilha, mesmo sem as tentativas.
    expect(screen.getAllByRole('img', { name: '3 de 3 estrelas' })).toHaveLength(1)
    const deAgora = screen.getByRole('link', { name: 'Ver a atividade: Placar na tela' })
    expect(deAgora.getAttribute('href')).toContain(`de=trilha-${TRACK}`)
    // Só a de agora é amarela; a feita e a seguinte também abrem.
    expect(document.querySelectorAll('.kz-botao--seguir')).toHaveLength(1)
    expect(deAgora.className).toContain('kz-botao--seguir')
    expect(screen.getByRole('link', { name: 'Ver a atividade: Contar moedas' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Ver a atividade: Tempo acabando' })).toBeDefined()
    expect(
      screen
        .getByRole('link', { name: 'Voltar para a trilha Criação de Jogos' })
        .getAttribute('href'),
    ).toBe(`/trilhas/${TRACK}`)
  })

  test('o nome do simulado se divide, e a Faísca lê "Brincar"', () => {
    const simulados = {
      ...item,
      library: {
        libraryId: LIB,
        activities: [
          { id: 'a1', title: 'Canguru P · 3º–4º anos', revisionId: 'r1', done: false },
          { id: 'a2', title: 'Mirim 1 · 1ª fase', revisionId: 'r2', done: false },
        ],
        done: 0,
        total: 2,
      },
    }
    tela('faisca', simulados)
    expect(screen.getByRole('heading', { level: 2, name: 'Canguru P' })).toBeDefined()
    expect(screen.getByText('3º–4º anos')).toBeDefined()
    expect(screen.getByRole('link', { name: 'Brincar: Canguru P · 3º–4º anos' }).textContent).toBe(
      'Brincar',
    )
  })

  test('sem a biblioteca, nada', () => {
    tela('construtor', { ...item, library: null })
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
