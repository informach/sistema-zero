import { expect, test } from 'bun:test'
import {
  arquitetoTitle,
  realizadorTitle,
  visionarioTitle,
} from '../src/activity-games/arquiteto-financas'
import { constructorTitle } from '../src/activity-games/construtor-financas'
import { inventorTitle } from '../src/activity-games/inventor-financas'
import { activityLearnerTitle } from '../src/activity-library/activity-title'

test('quem joga lê só o nome do jogo, sem a matéria e o nível que o mapa usa', () => {
  for (const nivel of [undefined, 'intermediario', 'avancado'] as const)
    for (const titulo of [
      arquitetoTitle,
      realizadorTitle,
      visionarioTitle,
      constructorTitle,
      inventorTitle,
    ])
      expect(activityLearnerTitle(titulo('A ação caiu. E daí?', nivel))).toBe('A ação caiu. E daí?')
  expect(activityLearnerTitle('A feira da vila · Vila das Moedas · Intermediário')).toBe(
    'A feira da vila',
  )
  expect(activityLearnerTitle('Mercadinho · Moedinhas e planos')).toBe('Mercadinho')
  expect(activityLearnerTitle('Oficina de peças · Básico')).toBe('Oficina de peças')
})

test('nome que já é só o nome fica igual', () => {
  for (const nome of ['O bloco escondido', 'Simulado · OBMEP 2 · 1ª fase', 'Básico'])
    expect(activityLearnerTitle(nome)).toBe(nome)
})

test('a missão do computador perde o marcador da equipe', () => {
  expect(activityLearnerTitle('Laboratório · Compras na feira')).toBe('Compras na feira')
  expect(activityLearnerTitle('Laboratório 1 · Compras na feira')).toBe('Compras na feira')
  expect(activityLearnerTitle('Laboratório')).toBe('Laboratório')
})
