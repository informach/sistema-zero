import { describe, expect, test } from 'bun:test'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { LibraryStep } from '../src/components/kids/band-tracks/library-step'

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

describe('a etapa biblioteca inteira', () => {
  test('o andamento, a ordem, os estados e a volta para a trilha', () => {
    const html = renderToStaticMarkup(
      <LibraryStep trackId={TRACK} trackName="Criação de Jogos" item={item} look="faixa" />,
    )
    expect(html).toContain('Biblioteca inteira')
    expect(html).toContain('3 atividades · 1 feita')
    expect(html.indexOf('Contar moedas')).toBeLessThan(html.indexOf('Placar na tela'))
    expect(html).toContain('Feita')
    expect(html).toContain('Começar: Placar na tela')
    expect(html).toContain('Ainda não')
    expect(html).toContain(`href="/trilhas/${TRACK}"`)
    expect(html).toContain('Fechar e voltar à trilha')
    expect(html).toContain(`de=trilha-${TRACK}`)
  })

  test('sem a biblioteca, nada', () => {
    expect(
      renderToStaticMarkup(
        <LibraryStep
          trackId={TRACK}
          trackName="Criação de Jogos"
          item={{ ...item, library: null }}
          look="kids"
        />,
      ),
    ).toBe('')
  })
})
