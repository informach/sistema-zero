import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from './explorador-intermediario'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Intermediário, acampamento 4 (com as soluções). Uso exclusivo
 * do gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos I13–I16 (“Garantir e operar”), como nos protótipos do canvas: R1 o objeto, R2 o desenho,
 * R3 o cartão A–E com o brinquedo para testar. As falas, as dicas e os porquês são os dos
 * protótipos; onde o protótipo e a spec divergem, vale o protótipo.
 */
const round = (
  prompt: string,
  /** A dica; com mais de uma parte na rodada, uma lista: a da primeira, a da segunda… */
  hint: string | readonly string[],
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({
  prompt,
  hints: typeof hint === 'string' ? [hint] : hint,
  config,
  solution,
})

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number, slug: string) => {
  const item = EXPLORADOR_INTERMEDIARIO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return {
    number,
    slug,
    title: item.title,
    skill: item.skill,
    island: item.island as 4,
    home: item.home,
  }
}

export const EXPLORADOR_I4_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  // ── I13 Certeza com azar ──
  {
    ...stop(13, 'certeza-com-azar'),
    rounds: [
      round(
        'No saco há 4 vermelhas, 3 azuis e 2 verdes. Quantas tirar, sem olhar, para ter CERTEZA de pegar DUAS azuis?',
        'Imagine que todas as outras saem primeiro.',
        {
          mechanic: 'certeza',
          stage: 'objeto',
          saco: [
            { cor: 'vermelha', n: 4 },
            { cor: 'azul', n: 3 },
            { cor: 'verde', n: 2 },
          ],
          quer: { cor: 'azul', n: 2 },
        },
        {
          mechanic: 'certeza',
          resposta: 8,
          explanation: 'Com azar saem 4 vermelhas e 2 verdes. A 7ª e a 8ª são azuis!',
        },
      ),
      round(
        'Toque numa caixa para pôr uma bola. Ponha o máximo de bolas sem nenhuma caixa ficar com 4.',
        ['Espalhe igual: 3 em cada.', 'Cada caixa já tem 3. Onde a próxima bola pode cair?'],
        { mechanic: 'certeza', stage: 'desenho', caixas: 3, limite: 4, options: [9, 10, 12, 4] },
        {
          mechanic: 'certeza',
          resposta: 10,
          whys: [
            { value: 9, text: 'Com 9, cada caixa pode ficar com 3.', marca: 'caixas' },
            { value: 12, text: 'Doze é cada caixa com 4: dá com menos.' },
            { value: 4, text: 'Quatro bolas podem se espalhar: nenhuma caixa fica com 4.' },
          ],
          explanation: 'Com 9 dá para espalhar 3 em cada. A 10ª sempre faz uma caixa com 4.',
        },
      ),
      round(
        'Com 5 caixas, quantas bolas garantem que alguma caixa fique com pelo menos 4?',
        'Espalhe 3 em cada caixa. Depois, mais uma.',
        {
          mechanic: 'certeza',
          stage: 'brinquedo',
          caixas: 5,
          limite: 4,
          card: {
            options: numbers(15, 16, 20, 4, 21),
            toyPrompt: 'Espalhe com azar: 3 em cada caixa. Depois ponha mais uma bola.',
          },
        },
        {
          mechanic: 'certeza',
          resposta: 16,
          explanation: 'Isso! Com 15, cada caixa pode ficar com 3. A 16ª faz uma caixa com 4.',
          card: {
            answer: 1,
            reasons: [
              'Com 15, cada caixa pode ficar com 3.',
              '',
              'Vinte é cada caixa com 4: dá com menos.',
              'Quatro bolas podem ir para caixas diferentes.',
              'Com 21 funciona, mas dá com menos.',
            ],
          },
        },
      ),
    ],
  },
  // ── I14 O cofre das pistas ──
  {
    ...stop(14, 'o-cofre-das-pistas'),
    rounds: [
      round(
        'Os 12 cubos vão para os saquinhos. Estrela mais lua dá 12, e a estrela tem 4 a mais. Toque no monte.',
        'Comece com 6 e 6. Depois passe cubos da lua para a estrela.',
        {
          mechanic: 'cofre',
          stage: 'objeto',
          simbolos: ['estrela', 'lua'],
          pistas: [
            { tipo: 'soma', termos: [1, 1], total: 12 },
            { tipo: 'diferenca', termos: [1, 1], total: 4 },
          ],
          cubos: 12,
        },
        {
          mechanic: 'cofre',
          valores: [8, 4],
          explanation: 'As duas pistas acendem: estrela 8, lua 4.',
        },
      ),
      round(
        'A regra da caixa: todo cartão triangular é listrado. Separe: pode estar na caixa ou não pode?',
        'A regra fala só dos triângulos.',
        {
          mechanic: 'cofre',
          stage: 'desenho',
          regra: 'triangulo',
          cartoes: [
            { forma: 'triangulo', listrado: true },
            { forma: 'circulo', listrado: true },
            { forma: 'quadrado', listrado: false },
            { forma: 'triangulo', listrado: false },
            { forma: 'circulo', listrado: false },
          ],
          placa: { quem: 'debinha', texto: 'este cartão é listrado, então é triangular.' },
          foco: 1,
        },
        {
          mechanic: 'cofre',
          porques: [
            'Triângulo listrado segue a regra: pode estar na caixa.',
            'A regra não proíbe círculo listrado. Ela só manda triângulo ser listrado.',
            'A regra não fala de quadrados: quadrado liso pode.',
            'Triângulo precisa ser listrado. Esse é liso: não pode.',
            'A regra não fala de círculos: círculo liso pode.',
          ],
          seConcordar: 'Olhe a caixa: tem um listrado que não é triângulo.',
          explanation: 'Listrado pode ser círculo. A regra só fala dos triângulos!',
        },
      ),
      round(
        'Três triângulos somam 300. Um triângulo e uma bola somam 140. Quanto vale a bola?',
        'Primeiro o triângulo: três iguais dão 300.',
        {
          mechanic: 'cofre',
          stage: 'brinquedo',
          simbolos: ['triangulo', 'bola'],
          pistas: [
            { tipo: 'soma', termos: [3, 0], total: 300 },
            { tipo: 'soma', termos: [1, 1], total: 140 },
          ],
          inicio: 50,
          passo: 10,
          maximo: 300,
          ask: 1,
          card: {
            options: numbers(100, 240, 40, 160, 70),
            toyPrompt: 'Mude os valores de 10 em 10 até as duas pistas acenderem.',
          },
        },
        {
          mechanic: 'cofre',
          valores: [100, 40],
          explanation: 'Isso! O triângulo vale 100. A bola vale 40.',
          card: {
            answer: 2,
            reasons: [
              'Cem é o triângulo.',
              'Somou 100 e 140.',
              '',
              'Fez 300 menos 140.',
              'Repartiu 140 ao meio.',
            ],
          },
        },
      ),
    ],
  },
  // ── I15 Agrupar e repartir ──
  {
    ...stop(15, 'agrupar-e-repartir'),
    rounds: [
      round(
        'Vamos pôr TODOS os biscoitos em pratos de 6. Quantos pratos ficam cheios? Primeiro toque nas caixas.',
        'Primeiro abra as caixas e conte tudo.',
        {
          mechanic: 'agrupar',
          stage: 'objeto',
          caixas: 3,
          porCaixa: 8,
          soltos: 5,
          prato: 6,
          pratos: 6,
          options: [4, 5, 29, 24],
        },
        {
          mechanic: 'agrupar',
          resposta: 4,
          whys: [
            { value: 5, text: 'O quinto prato fica com 5: não está cheio.', marca: 'parcial' },
            { value: 29, text: 'Vinte e nove são todos os biscoitos.', marca: 'contador' },
            {
              value: 24,
              text: 'Vinte e quatro são os biscoitos nos pratos. A pergunta é quantos pratos.',
              marca: 'cheios',
            },
          ],
          explanation: '29 biscoitos: 4 pratos cheios e sobram 5.',
        },
      ),
      round(
        'O auditório tem 6 fileiras de 8 cadeiras. Vêm 50 crianças. Sobram ou faltam cadeiras? Quantas?',
        'Conte as fileiras de 8 em 8.',
        {
          mechanic: 'agrupar',
          stage: 'desenho',
          fileiras: 6,
          porFileira: 8,
          criancas: 50,
          options: [2, 8, 48, 58],
        },
        {
          mechanic: 'agrupar',
          resposta: 2,
          palavra: 'faltam',
          palavraErrada: '48 é menos que 50: faltam!',
          whys: [
            { value: 8, text: 'Oito é uma fileira.', marca: 'fila' },
            { value: 48, text: 'Quarenta e oito são as cadeiras.', marca: 'comparar' },
            { value: 58, text: 'Somou em vez de comparar.', marca: 'comparar' },
          ],
          explanation: '48 cadeiras para 50 crianças: faltam 2.',
        },
      ),
      round(
        'Uma escola tem 3 turmas de 25 alunos. Cada van leva 10 alunos. Quantas vans, no mínimo, para levar todos?',
        'Encha vans de 10. E quem sobrar também precisa de van.',
        {
          mechanic: 'agrupar',
          stage: 'brinquedo',
          turmas: 3,
          porTurma: 25,
          van: 10,
          card: {
            options: numbers(7, 8, 75, 3, 10),
            toyPrompt: 'São 75 alunos. Encha uma van de cada vez até não sobrar ninguém.',
          },
        },
        {
          mechanic: 'agrupar',
          resposta: 8,
          explanation: 'Isso! Sete vans levam 70. Os outros 5 precisam de mais uma: 8.',
          card: {
            answer: 1,
            reasons: [
              'Sete vans levam 70: ficam 5 de fora!',
              '',
              'Setenta e cinco são os alunos.',
              'Três são as turmas.',
              'Dez é quanto cabe em cada van.',
            ],
          },
        },
      ),
    ],
  },
  // ── I16 Um quilo de muitos jeitos ──
  {
    ...stop(16, 'um-quilo-de-muitos-jeitos'),
    rounds: [
      round(
        'Equilibre o pacote de 1 quilo com os pesos. Depois ache outro jeito.',
        'Um quilo são 1000 gramas. Dois pesos de 500 fazem 1000.',
        {
          mechanic: 'quilo',
          stage: 'objeto',
          alvo: 1000,
          pesos: [500, 500, 200, 200, 200, 100, 100, 100, 100],
          jeitos: 2,
        },
        { mechanic: 'quilo', explanation: 'Dois jeitos de fazer 1000 gramas: um quilo!' },
      ),
      round(
        'A sacola aguenta 1 quilo e já tem 650 gramas. Quanto ainda cabe? Empilhe pesinhos até o 1000.',
        'Complete primeiro até o 700.',
        {
          mechanic: 'quilo',
          stage: 'desenho',
          alvo: 1000,
          tem: 650,
          pesinhos: [50, 100, 200],
          marca: 700,
        },
        {
          mechanic: 'quilo',
          explanation: 'Cinquenta até 700, trezentos até 1000: cabem 350 gramas.',
          outroCaminho: 'De 650 até 1000: cabem 350 gramas.',
        },
      ),
      round(
        'Uma garrafa tem 1 litro. Cada copo tem 250 mililitros. Quantos copos enchem a garrafa?',
        'Despeje copo a copo: 250, 500, 750…',
        {
          mechanic: 'quilo',
          stage: 'brinquedo',
          garrafa: 1000,
          copo: 250,
          card: {
            // O canvas tem 1000 na 4ª carta (“Mil é quanto cabe na garrafa, em mililitros.”), mas as
            // cartas de número vão até 999 (`comum.ts`): até o motor aceitar 1000, a carta é o 2.
            options: numbers(250, 4, 3, 2, 5),
            toyPrompt: 'Despeje copos de 250 mililitros até a garrafa encher. Conte os copos.',
          },
        },
        {
          mechanic: 'quilo',
          explanation: 'Isso! 250, 500, 750, 1000: quatro copos fazem 1 litro.',
          card: {
            answer: 1,
            reasons: [
              'Duzentos e cinquenta é o tamanho do copo.',
              '',
              'Três copos são 750: falta um.',
              'Dois copos são 500 mililitros: meia garrafa.',
              'Cinco copos passam de 1 litro: transborda.',
            ],
          },
        },
      ),
    ],
  },
]
