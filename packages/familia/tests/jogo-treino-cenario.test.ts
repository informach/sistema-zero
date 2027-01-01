import { afterEach, expect, test } from 'bun:test'
import { topicIds } from '@sistemazero/core/course-tools'
import { definition } from '../src/components/familia/course-tools/definition'
import engine from '../src/components/familia/course-tools/engine.generated.json'

type Training = {
  familia: (data: ReturnType<typeof definition>, post: () => void) => boolean
  disposeAll: () => void
}
const gameWindow = window as unknown as { SZTreino?: Training }
function open(age: number, game: 'caminho' | 'lista' | 'historia') {
  const data = definition(
    { version: 1, game, topic: topicIds.indexOf('oceano'), age, answer: 1, seed: 15 },
    'Mariana',
    'Theo',
    'play',
  )
  new Function(engine.code)()
  expect(gameWindow.SZTreino?.familia(data, () => {})).toBe(true)
}
afterEach(() => {
  gameWindow.SZTreino?.disposeAll()
  delete gameWindow.SZTreino
  document.getElementById('szt-style')?.remove()
})
function click(label: string) {
  const button = [...document.querySelectorAll('button')].find(
    (b) => b.getAttribute('aria-label') === label || b.textContent?.trim() === label,
  )
  if (!button) throw Error('Controle ausente ' + label)
  button.click()
}
test('A Bia acompanha o peixe. Corrigir uma seta mantém o cenário e o restante do programa', () => {
  open(8, 'caminho')
  const background = document.querySelector('.jt-back svg'),
    hero = document.querySelector('.family-host svg')
  expect(background).not.toBeNull()
  expect(hero).not.toBeNull()
  click('cima')
  click('direita')
  expect(document.querySelector('.family-host svg')).toBe(hero)
  click('Andar')
  expect(document.querySelector('.jt-hit')?.getAttribute('aria-label')).toContain('Seta 1 de 2')
  click('baixo')
  expect(document.querySelector('.jt-command')?.getAttribute('aria-label')).toContain('para baixo')
  expect(document.querySelector('.jt-command[aria-current]')?.getAttribute('aria-label')).toContain(
    'direita',
  )
  click('Apagar')
  expect(document.querySelectorAll('.jt-command:not(.jt-empty)')).toHaveLength(1)
  expect(document.querySelector('.jt-back svg')).toBe(background)
  click('Recomeçar')
  expect(document.querySelectorAll('.jt-command:not(.jt-empty)')).toHaveLength(0)
})
test('Na história aos 15 anos, o cartão não tem personagem e as escolhas têm ilustração', () => {
  open(15, 'historia')
  expect(document.querySelector<HTMLElement>('.family-host')?.hidden).toBe(true)
  expect(document.querySelectorAll('.exit-choice img')).toHaveLength(3)
})
test('A lista retira os itens do palco antes de pedir a resposta', () => {
  open(8, 'lista')
  expect(document.querySelectorAll('.item-label')).toHaveLength(5)
  click('Some em 8 segundos')
  expect(document.querySelector('.bag')).toBeNull()
  expect(document.querySelectorAll('button.tile')).toHaveLength(8)
})
