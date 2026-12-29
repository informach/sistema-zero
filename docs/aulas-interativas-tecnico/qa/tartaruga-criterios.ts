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
  compare: 'greaterThan',
  value: number,
): SectionPythonProjectCheck['rule'] => ({
  type: 'behavior',
  steps: [{ action: 'wait', ms: 1000 }],
  expect: { target: { kind: 'value', path }, compare, value },
})

/**
 * Aula 1 · Mude a estrela: um número ímpar de pontas maior que 5 e um ponto no fim do desenho.
 * A regra de execução compara um número só: "maior que 5" recusa o 5 da entrada e também o 1 (uma
 * linha) e o 3 (um triângulo); o "ímpar" fica na fala e na dica, porque nenhuma regra confere.
 * As regras de estrutura não sabem a ordem dos blocos: `ponto-no-fim` confere que o programa usa
 * desenhar ponto, e a dica diz onde ele fica.
 */
export const tartarugaChecksAula1: SectionPythonProjectCheck[] = [
  objetivo(
    'pontas-mudou',
    'Em Configurações, PONTAS guarda um número maior que 5.',
    'Clique no 5 do bloco guardar PONTAS, escreva um número ímpar maior que 5, como 7 ou 9, e rode de novo. Se aparecer um erro com as palavras bad color, escreva o nome da cor em inglês, ou volte para gold.',
    lerValor('PONTAS', 'greaterThan', 5),
  ),
  objetivo(
    'ponto-no-fim',
    'A tartaruga desenha um ponto com o bloco desenhar ponto.',
    'Abra Turtle e Caneta e cores e encaixe desenhar ponto logo abaixo do repetir, fora dele, para o ponto ficar no fim do desenho.',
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

/**
 * Aula 2 · O meu spinner: o repetir com o braço inteiro (andar, ponto, voltar) e mais de dois
 * braços. Um quadrado (andar e virar) não passa: falta voltar e o ponto. A virada não é objetivo:
 * `t.left` recusaria quem vira com `t.right`, que também faz o spinner.
 */
export const tartarugaChecksAula2: SectionPythonProjectCheck[] = [
  objetivo(
    'usa-repetir',
    'O programa usa o bloco repetir.',
    'Abra Programação e Repetições e encaixe repetir em Ao iniciar, logo abaixo de espessura da caneta e acima de manter a janela aberta.',
    { type: 'usesLoop' },
  ),
  objetivo(
    'anda',
    'A tartaruga anda para frente.',
    'Abra Turtle e Movimento e encaixe andar para frente dentro do repetir. Arraste uma variável para cima do 100, clique em valor e escreva TAMANHO, com letras maiúsculas.',
    { type: 'callsFunction', name: 't.forward' },
  ),
  objetivo(
    'ponto',
    'A tartaruga desenha um ponto na ponta do braço.',
    'Abra Turtle e Caneta e cores e encaixe desenhar ponto dentro do repetir, logo abaixo do andar para frente.',
    { type: 'callsFunction', name: 't.dot' },
  ),
  objetivo(
    'volta',
    'A tartaruga anda para trás, de volta ao centro.',
    'Abra Turtle e Movimento e encaixe andar para trás logo abaixo do desenhar ponto. Arraste uma variável para cima do 100, clique em valor e escreva TAMANHO, com letras maiúsculas.',
    { type: 'callsFunction', name: 't.back' },
  ),
  objetivo(
    'bracos',
    'Em Configurações, REPETICOES guarda um número maior que 2.',
    'Clique no 1 do bloco guardar REPETICOES e escreva quantos braços o seu spinner vai ter, como 6. Se aparecer um erro com a palavra NameError, confira se REPETICOES e TAMANHO estão escritos igualzinho, com letras maiúsculas.',
    lerValor('REPETICOES', 'greaterThan', 2),
  ),
  objetivo(
    'braco-extra',
    'Extra: o braço virou a função braco.',
    'Em Meus moldes, coloque definir a função, clique em minha_funcao e escreva braco. Leve para dentro dela os três blocos do braço. No repetir, coloque chamar, clique em minha_funcao e escreva braco.',
    { type: 'definesFunction', name: 'braco' },
    true,
  ),
]

export const TARTARUGA_CHECKS = {
  'aula-1': tartarugaChecksAula1,
  'aula-2': tartarugaChecksAula2,
} as const
