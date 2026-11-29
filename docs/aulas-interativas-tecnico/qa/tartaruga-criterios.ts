/**
 * Os objetivos das partes de entrega do extra "A Tartaruga" (Construtor). São objetivos de projeto
 * Python (`SectionPythonProjectCheck`), conferidos no servidor: os de estrutura leem o `main.py`
 * pelo analisador CPython do executor (nada roda), e os de execução rodam o programa no executor
 * do Estúdio e leem uma variável do módulo.
 *
 * O projeto de entrada de cada aula NÃO cumpre nenhum obrigatório, e a referência cumpre todos,
 * inclusive o extra (`tartaruga.test.ts`). A conferência real da execução é o "Testar agora" do
 * Admin, com o executor (`project-missions-v1` na release Python ativa).
 */
import type { SectionPythonProjectCheck } from '../../../packages/core/src/learning/python-project-checks'
import { AMBIENTE_PYTHON_C02 } from '../../desafios-do-jogo/ambiente-python'

const objetivo = (
  id: string,
  label: string,
  hint: string,
  rule: SectionPythonProjectCheck['rule'],
  optional = false,
): SectionPythonProjectCheck => ({
  id,
  label,
  hint,
  ...(optional ? { optional: true as const } : {}),
  programmingLanguage: 'python',
  profileId: AMBIENTE_PYTHON_C02.profileId,
  rule,
})

/** Roda o programa por 1 s e lê uma variável do módulo (as configurações nascem logo no começo). */
const lerValor = (
  path: string,
  compare: 'notEquals' | 'greaterThan',
  value: number,
): SectionPythonProjectCheck['rule'] => ({
  type: 'behavior',
  steps: [{ action: 'wait', ms: 1000 }],
  expect: { target: { kind: 'value', path }, compare, value },
})

/** Aula 1 · Mude a estrela: outro número de pontas e um ponto no fim do desenho. */
export const tartarugaChecksAula1: SectionPythonProjectCheck[] = [
  objetivo(
    'pontas-mudou',
    'Em Configurações, PONTAS guarda um número diferente de 5.',
    'Clique no 5 do bloco guardar PONTAS e escreva outro número ímpar, como 7 ou 9. Depois, rode de novo.',
    lerValor('PONTAS', 'notEquals', 5),
  ),
  objetivo(
    'ponto-no-fim',
    'Depois de repetir, a tartaruga desenha um ponto.',
    'Abra Turtle e Caneta e cores e encaixe desenhar ponto logo abaixo do repetir, fora dele.',
    { type: 'callsFunction', name: 't.dot' },
  ),
  objetivo(
    'circulo-extra',
    'Extra: a tartaruga também desenha um círculo.',
    'Abra Turtle e Caneta e cores e encaixe desenhar círculo onde quiser. Teste para ver onde ele aparece.',
    { type: 'callsFunction', name: 't.circle' },
    true,
  ),
]

/** Aula 2 · O meu spinner: repetir, andar, virar e mais de dois braços. */
export const tartarugaChecksAula2: SectionPythonProjectCheck[] = [
  objetivo(
    'usa-repetir',
    'O programa usa o bloco repetir.',
    'Abra Programação e Repetições e encaixe repetir em Ao iniciar, acima de manter a janela aberta.',
    { type: 'usesLoop' },
  ),
  objetivo(
    'anda',
    'A tartaruga anda para frente.',
    'Abra Turtle e Movimento e encaixe andar para frente dentro do repetir.',
    { type: 'callsFunction', name: 't.forward' },
  ),
  objetivo(
    'vira',
    'A tartaruga vira à esquerda.',
    'Abra Turtle e Movimento e encaixe virar à esquerda dentro do repetir, depois de voltar ao centro.',
    { type: 'callsFunction', name: 't.left' },
  ),
  objetivo(
    'bracos',
    'Em Configurações, REPETICOES guarda um número maior que 2.',
    'Clique no 1 do bloco guardar REPETICOES e escreva quantos braços o seu spinner vai ter, como 6.',
    lerValor('REPETICOES', 'greaterThan', 2),
  ),
  objetivo(
    'braco-extra',
    'Extra: o braço virou a função braco.',
    'Em Meus moldes, defina a função braco com andar para frente, desenhar ponto e andar para trás. No repetir, chame braco.',
    { type: 'definesFunction', name: 'braco' },
    true,
  ),
]

export const TARTARUGA_CHECKS = {
  'aula-1': tartarugaChecksAula1,
  'aula-2': tartarugaChecksAula2,
} as const
