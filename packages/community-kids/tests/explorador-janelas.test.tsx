import { expect, test } from 'bun:test'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { comentarioDaAvaliacao } from '@sistemazero/member-shell/components/lesson-ui/avaliar-curso-explorador'
import { janelaDaEtapaNoExplorador } from '../src/components/kids/band-tracks/trail-step'

// O que as janelas da trilha e da avaliação do Explorador dizem (proposta de 24/12/2026).

const etapa = (n: number, extra: Partial<LearnerTrackItemView> = {}): LearnerTrackItemView => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  slug: `curso-${n}`,
  title: `Curso ${n}`,
  subtitle: 'Uma frase',
  coverImageUrl: null,
  kind: 'course',
  ageBand: 'explorador',
  done: false,
  lessons: { done: 0, total: 3 },
  activity: null,
  ...extra,
})

test('a janela da etapa: curso, mapa de atividades e desafio', () => {
  expect(janelaDaEtapaNoExplorador(etapa(1), null)).toEqual({
    tipo: 'Curso',
    frase: 'Uma frase',
    acao: 'Entrar no curso',
  })
  expect(janelaDaEtapaNoExplorador(etapa(1, { kind: 'library' }), null).acao).toBe('Abrir o mapa')
  expect(janelaDaEtapaNoExplorador(etapa(1, { done: true }), null).acao).toBe('Fazer de novo')
  expect(janelaDaEtapaNoExplorador(etapa(1), 'Construtor')).toEqual({
    tipo: 'Desafio',
    frase: 'É da faixa Construtor. Vale XP em dobro.',
    acao: 'Tentar o desafio',
  })
})

test('o comentário da avaliação junta as respostas tocadas e o texto livre', () => {
  expect(comentarioDaAvaliacao([], '')).toBe('')
  expect(comentarioDaAvaliacao(['Foi divertido', 'Gostei do meu jogo'], ' Quero mais ')).toBe(
    'Foi divertido. Gostei do meu jogo. Quero mais',
  )
})
