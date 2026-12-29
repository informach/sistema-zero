import { describe, expect, test } from 'bun:test'
import { falasDosObjetivos } from '../src/lib/falas-dos-objetivos'
import { COMMON_LESSON_COPY } from '../src/lib/lesson-copy'

const { verificacao } = COMMON_LESSON_COPY
const objetivos = [
  { id: 'extra', label: 'O robô comemora.', hint: 'Use o Pular.', optional: true },
  { id: 'chega', label: 'O robô chegou ao foguete.', hint: 'Confira a seta.' },
]
const falar = (over: Partial<Parameters<typeof falasDosObjetivos>[0]> = {}) =>
  falasDosObjetivos({
    verificacao,
    objetivos,
    estadoDe: (id) => (id === 'chega' ? 'passed' : 'failed'),
    vencido: false,
    retorno: verificacao.cumprido,
    ...over,
  })

describe('o Ouvir dos objetivos diz o que a tela mostra', () => {
  test('primeiro os da parte; o desafio extra vem depois, avisado como opcional', () => {
    expect(falar()).toEqual([
      verificacao.objetivos,
      `O robô chegou ao foguete. ${verificacao.estadoCumprido}.`,
      `${verificacao.extras}.`,
      verificacao.extrasNota,
      `O robô comemora. ${verificacao.estadoFalta}. ${verificacao.dica}: Use o Pular.`,
      verificacao.cumprido,
    ])
  })

  test('com o projeto mexido depois de verificar, o resultado antigo não é lido', () => {
    expect(falar({ vencido: true })).toEqual([
      verificacao.objetivos,
      verificacao.mudou,
      'O robô chegou ao foguete.',
      `${verificacao.extras}.`,
      verificacao.extrasNota,
      'O robô comemora.',
    ])
  })
})
