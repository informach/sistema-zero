/**
 * Os projetos do extra "A Tartaruga" (Construtor): o primeiro contato da criança com Python. Ela
 * trabalha nos blocos com o Python ao lado (modo Ponte do Estúdio), com a extensão Turtle.
 *
 * Os blocos Python são uma projeção do `main.py`: cada projeto é só o arquivo, escrito com os
 * comentários de área do Estúdio (`# 📦 Bibliotecas`, `# 🎛️ Configurações`, `# 🧩 Meus moldes`,
 * `# ⚙️ Ao iniciar`), na ordem que o "Organizar blocos" escolheria, para o Estúdio não reescrever o
 * arquivo ao abrir. `tartaruga.test.ts` confere a ida e a volta pelos blocos com o analisador
 * CPython do Estúdio.
 *
 * O ambiente é o dos desafios Python do Arquipélago (`docs/desafios-do-jogo/ambiente-python.ts`):
 * a release ativa em staging e produção, que tem a extensão Turtle e o recurso
 * `project-missions-v1` (os objetivos de projeto Python).
 */
import { projetoPythonClassico } from '../../desafios-do-jogo/ambiente-python'

export const TARTARUGA_CURSO = 'jornada-construtor-extra-2'
export const TARTARUGA_PREFIXO = 'tartaruga'
export const TARTARUGA_PASTA = 'construtor/a-tartaruga'
export const EXTENSAO_TURTLE = 'python-turtle'

/** Uma linha por linha do arquivo, sempre com LF e uma linha em branco no fim. */
const arquivo = (...linhas: string[]) => `${linhas.join('\n')}\n`

/**
 * A tartaruga nasce com a forma de tartaruga (sem `shape`, o Turtle desenha uma seta) e a caneta de
 * espessura 3, para a linha dourada aparecer no fundo branco do Estúdio.
 */
const NOVA_TARTARUGA = ['t = turtle.Turtle(shape="turtle")', 't.color(COR)', 't.pensize(3)']

/**
 * Aula 1, o ponto de partida: uma estrela pronta. A virada de cada ponta (180 − 180 ÷ PONTAS)
 * fecha o desenho para qualquer número ímpar de pontas (com 5 são 144 graus, com 7 são uns 154):
 * com 3 sai um triângulo, e de 5 em diante, uma estrela. Com um número par, o desenho não fecha.
 */
export const ESTRELA_INICIO = arquivo(
  '# 📦 Bibliotecas',
  'import turtle',
  '',
  '# 🎛️ Configurações',
  'PONTAS = 5',
  'TAMANHO = 150',
  'COR = "gold"',
  '',
  '# ⚙️ Ao iniciar',
  ...NOVA_TARTARUGA,
  'for _ in range(PONTAS):',
  '    t.forward(TAMANHO)',
  '    t.right(180 - 180 / PONTAS)',
  'turtle.done()',
)

/** Aula 1, a referência: sete pontas, outra cor, um ponto no fim e o círculo do desafio extra. */
export const ESTRELA_GABARITO = arquivo(
  '# 📦 Bibliotecas',
  'import turtle',
  '',
  '# 🎛️ Configurações',
  'PONTAS = 7',
  'TAMANHO = 150',
  'COR = "deeppink"',
  '',
  '# ⚙️ Ao iniciar',
  ...NOVA_TARTARUGA,
  'for _ in range(PONTAS):',
  '    t.forward(TAMANHO)',
  '    t.right(180 - 180 / PONTAS)',
  't.dot(30)',
  't.circle(40)',
  'turtle.done()',
)

/** Aula 2, o ponto de partida: só a tartaruga e um número que ainda não repete nada. */
export const SPINNER_INICIO = arquivo(
  '# 📦 Bibliotecas',
  'import turtle',
  '',
  '# 🎛️ Configurações',
  'REPETICOES = 1',
  'TAMANHO = 100',
  'COR = "deepskyblue"',
  '',
  '# ⚙️ Ao iniciar',
  ...NOVA_TARTARUGA,
  'turtle.done()',
)

/**
 * Aula 2, a demonstração: o spinner como a criança monta na Parte 2, com o braço dentro do repetir
 * e sem a função do desafio extra. É o projeto em que a abertura da Aula 2 é gravada (a referência
 * tem a função `braco`, que a criança ainda não viu).
 */
export const SPINNER_DEMONSTRACAO = arquivo(
  '# 📦 Bibliotecas',
  'import turtle',
  '',
  '# 🎛️ Configurações',
  'REPETICOES = 6',
  'TAMANHO = 100',
  'COR = "deepskyblue"',
  '',
  '# ⚙️ Ao iniciar',
  ...NOVA_TARTARUGA,
  'for _ in range(REPETICOES):',
  '    t.forward(TAMANHO)',
  '    t.dot(30)',
  '    t.back(TAMANHO)',
  '    t.left(360 / REPETICOES)',
  'turtle.done()',
)

/**
 * Aula 2, a referência: seis braços com uma bolinha na ponta, girando 360 ÷ REPETICOES a cada
 * volta. O braço virou a função `braco` (o desafio extra da aula).
 */
export const SPINNER_GABARITO = arquivo(
  '# 📦 Bibliotecas',
  'import turtle',
  '',
  '# 🎛️ Configurações',
  'REPETICOES = 6',
  'TAMANHO = 100',
  'COR = "deepskyblue"',
  '',
  '# 🧩 Meus moldes',
  'def braco():',
  '    t.forward(TAMANHO)',
  '    t.dot(30)',
  '    t.back(TAMANHO)',
  '',
  '# ⚙️ Ao iniciar',
  ...NOVA_TARTARUGA,
  'for _ in range(REPETICOES):',
  '    braco()',
  '    t.left(360 / REPETICOES)',
  'turtle.done()',
)

/** O nome de cada projeto, como aparece no Estúdio. */
export const PROJETOS_DA_TARTARUGA = {
  'aula-1': {
    inicio: {
      id: 'tartaruga-estrela-inicio',
      nome: 'A estrela da tartaruga',
      fonte: ESTRELA_INICIO,
    },
    gabarito: {
      id: 'tartaruga-estrela-referencia',
      nome: 'A estrela da tartaruga',
      fonte: ESTRELA_GABARITO,
    },
  },
  'aula-2': {
    inicio: { id: 'tartaruga-spinner-inicio', nome: 'O meu spinner', fonte: SPINNER_INICIO },
    gabarito: {
      id: 'tartaruga-spinner-referencia',
      nome: 'O meu spinner',
      fonte: SPINNER_GABARITO,
    },
  },
} as const

export type AulaDaTartaruga = keyof typeof PROJETOS_DA_TARTARUGA

/** O projeto em que a abertura da Aula 2 é gravada (não entra no manifesto). */
export const DEMONSTRACAO_DO_SPINNER = {
  id: 'tartaruga-spinner-demonstracao',
  nome: 'O meu spinner',
  fonte: SPINNER_DEMONSTRACAO,
} as const

/** O projeto Python clássico do Estúdio (formato 3, modo Ponte), com a extensão Turtle. */
const projetoPython = (p: { id: string; nome: string; fonte: string }) =>
  projetoPythonClassico({ id: p.id, nome: p.nome, fonte: p.fonte, extensao: EXTENSAO_TURTLE })

export function projetoTartaruga(aula: AulaDaTartaruga, qual: 'inicio' | 'gabarito') {
  return projetoPython(PROJETOS_DA_TARTARUGA[aula][qual])
}

export const projetoDemonstracaoDoSpinner = () => projetoPython(DEMONSTRACAO_DO_SPINNER)

/**
 * A paleta de cada aula: só os blocos que a aula usa e os poucos que a criança pode querer para
 * mudar o desenho (virar para o outro lado, um círculo, a espessura da caneta). O Estúdio
 * acrescenta sozinho as dependências de cada bloco (`selectPythonPalette`).
 */
const PALETA_COMUM = [
  'sz_py_import_one',
  'sz_py_assign',
  'sz_py_variable',
  'sz_py_integer',
  'sz_py_text',
  'sz_py_arithmetic',
  'sz_py_repeat',
  'sz_py_turtle_new_turtle',
  'sz_py_turtle_turtle_color',
  'sz_py_turtle_turtle_forward',
  'sz_py_turtle_turtle_back',
  'sz_py_turtle_turtle_right',
  'sz_py_turtle_turtle_left',
  'sz_py_turtle_turtle_dot',
  'sz_py_turtle_turtle_circle',
  'sz_py_turtle_turtle_pensize',
  'sz_py_turtle_screen_mainloop',
]
export const PALETA_DA_TARTARUGA: Record<AulaDaTartaruga, string[]> = {
  'aula-1': PALETA_COMUM,
  // A Aula 2 acrescenta a função (o desafio extra do braço).
  'aula-2': [...PALETA_COMUM, 'sz_py_def', 'sz_py_run'],
}
