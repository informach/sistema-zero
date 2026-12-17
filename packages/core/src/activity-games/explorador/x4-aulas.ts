import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 4 do curso do Explorador (arquivo do agente deste grupo),
 * com as falas, os números e os porquês dos protótipos do canvas de 17/12/2026: `E14-Codigo`,
 * `E15-Guardar`, `E16-Unidade`, `E17-Tempo` e `E18-Retangulos`. Nas aulas 14–18 a seção vem depois
 * do vídeo 2; o momento 1 é o exemplo do vídeo e o momento 2, o mesmo problema com um dado trocado.
 */
export const X4_AULAS: AulasFaiscaDoGrupo = {
  // E14 · O código dos símbolos
  14: [
    {
      prompt: 'As duas peças são iguais. Tire 6 cubinhos dos dois lados, um de cada vez.',
      hints: [
        'Toque num cubinho de um lado e depois num do outro. A balança fica reta.',
        'Depois reparta o que sobrou nas duas peças.',
      ],
      rever: 'No vídeo: duas peças e mais 6 dão 16. Retire 6: sobram 10. Divida por duas peças: 5.',
      config: { mechanic: 'aula_exp_codigo', momento: 1, soltas: 6, total: 16, cartas: [4, 5, 10] },
      solution: {
        mechanic: 'aula_exp_codigo',
        cada: 5,
        whys: [
          { value: 10, text: '10 é para as duas peças. Reparta o 10 nas duas.' },
          { value: 4, text: 'Duas peças de 4 dão 8, não 10.' },
        ],
        explanation: 'Isso! Cada peça vale 5: 5 mais 5 dá 10, e mais 6 dá 16.',
      },
    },
    {
      prompt: 'Cada símbolo esconde um número. Leve um cartão para a estrela.',
      hints: [
        'Na pista 1 só há estrelas: duas iguais que dão 12.',
        'Um símbolo vale o mesmo nas duas pistas. Depois, a lua.',
      ],
      rever:
        'No vídeo: estrela mais estrela vale 14, cada estrela 7. Estrela mais lua vale 11: a lua vale 4.',
      config: { mechanic: 'aula_exp_codigo', momento: 2, pistas: [12, 10], fichas: [4, 5, 6, 7] },
      solution: {
        mechanic: 'aula_exp_codigo',
        estrela: 6,
        lua: 4,
        explanation: 'A estrela vale 6 e a lua vale 4. O mesmo valor nas duas pistas.',
      },
    },
  ],
  // E15 · Guardar em caixas
  15: [
    {
      prompt: 'Guarde as 31 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
      hints: ['Toque numa caixa vazia: ela enche com 5.', 'A sobra também precisa de caixa.'],
      rever:
        'No vídeo: 31 peças, caixas de 5. 6 caixas guardam 30, mas sobra uma: é preciso a caixa 7.',
      config: {
        mechanic: 'aula_exp_guardar',
        momento: 1,
        pecas: 31,
        cabe: 5,
        caixas: 8,
        cartas: [6, 7, 8],
      },
      solution: {
        mechanic: 'aula_exp_guardar',
        caixas: 7,
        whys: [
          { value: 6, text: 'A peça que sobrou também precisa de caixa.' },
          { value: 8, text: 'A 8ª ficou vazia.' },
        ],
        explanation: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
      },
    },
    {
      prompt: 'Agora são 17 peças e cabem 3 em cada caixa. Guarde todas.',
      hints: [
        'Toque nas caixas até acabar as peças.',
        'Depois conte as caixas usadas, com a da sobra.',
      ],
      rever:
        'No vídeo: 6 caixas guardavam 30 e sobrava uma peça. A sobra também precisou de caixa.',
      config: {
        mechanic: 'aula_exp_guardar',
        momento: 2,
        pecas: 17,
        cabe: 3,
        caixas: 7,
        cartas: [5, 6, 17],
      },
      solution: {
        mechanic: 'aula_exp_guardar',
        caixas: 6,
        whys: [
          { value: 5, text: 'Com 5 caixas, sobram 2 peças fora.' },
          { value: 17, text: '17 são as peças, não as caixas.' },
        ],
        explanation: 'Isso! 5 caixas guardam 15. As 2 que sobram precisam da caixa 6.',
      },
    },
  ],
  // E16 · A unidade importa
  16: [
    {
      prompt: 'A caixa aguenta 6 kg e já tem 5650 g. Primeiro: 6 kg são quantos gramas?',
      hints: [
        'Um quilo são mil gramas.',
        'Ponha pesos até o ponteiro chegar na linha vermelha.',
        'Some só os pesos que você pôs.',
      ],
      rever: 'No vídeo: a caixa aguenta 6 kg e já tem 5650 g. O limite é 6000 g: sobram 350 g.',
      config: {
        mechanic: 'aula_exp_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 5000,
        cartasKg: [60, 600, 6000],
        pesos: [100, 50],
        cartas: [350, 450, 650],
      },
      solution: {
        mechanic: 'aula_exp_unidade',
        gramas: 6000,
        falta: 350,
        whys: [
          {
            value: 650,
            text: '650 vem do saco que já estava lá. Some só os pesos que você pôs.',
          },
          { value: 450, text: 'Some de novo os pesos que você pôs.' },
        ],
        explanation: 'Isso! 6000 menos 5650: a caixa ainda recebe 350 g.',
      },
    },
    {
      prompt: 'Agora a caixa aguenta 2 kg e já tem 1700 g. 2 kg são quantos gramas?',
      hints: [
        'Primeiro troque os quilos por gramas.',
        'Depois ponha pesos até a linha.',
        'Some só os pesos que você pôs.',
      ],
      rever: 'No vídeo: 6 kg viraram 6000 g. Depois, 6000 menos o que já estava na caixa.',
      config: {
        mechanic: 'aula_exp_unidade',
        momento: 2,
        kg: 2,
        ja: 1700,
        escala: 1000,
        cartasKg: [20, 200, 2000],
        pesos: [100, 50],
        cartas: [300, 700, 1700],
      },
      solution: {
        mechanic: 'aula_exp_unidade',
        gramas: 2000,
        falta: 300,
        whys: [
          { value: 1700, text: '1700 já estava na caixa. Some só os pesos que você pôs.' },
          {
            value: 700,
            text: '700 vem do saco que já estava lá. Some só os pesos que você pôs.',
          },
        ],
        explanation: 'Isso! 2000 menos 1700: cabem mais 300 g.',
      },
    },
  ],
  // E17 · A linha do tempo
  17: [
    {
      prompt: 'O evento começa às 9h45 e dura 90 minutos. Toque em +15 min para andar.',
      hints: ['Ande de 15 em 15 minutos.', 'Olhe a linha das 10h: conte só o que vem depois.'],
      rever: 'No vídeo: começa às 9h45 e dura 90 minutos. Faltam 15 para as dez. 90 menos 15: 75.',
      config: {
        mechanic: 'aula_exp_tempo',
        momento: 1,
        inicio: 585,
        passo: 15,
        blocos: 6,
        marco: 600,
        cartas: [15, 75, 90],
      },
      solution: {
        mechanic: 'aula_exp_tempo',
        resposta: 75,
        whys: [
          { value: 90, text: '90 é o evento todo, começando às 9h45.' },
          { value: 15, text: '15 é antes das 10h.' },
        ],
        explanation: 'Isso! 15 minutos até as 10h. Depois das 10h, 90 menos 15: 75 minutos.',
      },
    },
    {
      prompt: 'Hoje é segunda, dia 3. A festa é no dia 12. Ande uma casa por toque até a festa.',
      hints: ['Ande uma casa por toque.', 'Conte só os movimentos: a casa de partida não conta.'],
      rever: 'No vídeo: uma casa por dia. Não conte a casa de partida como movimento.',
      config: {
        mechanic: 'aula_exp_tempo',
        momento: 2,
        dias: 31,
        primeiro: 6,
        hoje: 3,
        festa: 12,
        cartas: [9, 10],
      },
      solution: {
        mechanic: 'aula_exp_tempo',
        resposta: 9,
        whys: [{ value: 10, text: 'A casa de partida não é um movimento.' }],
        explanation: 'Isso! Do dia 3 ao dia 12 são 9 movimentos.',
      },
    },
  ],
  // E18 · O menor contorno
  18: [
    {
      prompt: 'Com 12 quadradinhos, que retângulos dá para fazer? Mude as linhas e guarde.',
      hints: [
        'Mude as linhas uma de cada vez.',
        'Guarde cada retângulo novo.',
        'Compare os números do contorno.',
      ],
      rever: 'No vídeo: com 12 quadradinhos, 1 × 12, 2 × 6 e 3 × 4. Contornos 26, 16 e 14.',
      config: { mechanic: 'aula_exp_retangulos', momento: 1, quadradinhos: 12, linhasMax: 6 },
      solution: {
        mechanic: 'aula_exp_retangulos',
        contorno: 14,
        explanation: 'Isso! 3 × 4 tem o menor contorno: 14. Conferimos todas as escolhas.',
      },
    },
    {
      prompt: 'Agora são 16 quadradinhos. Teste as linhas e guarde cada retângulo.',
      hints: [
        'Teste todas as linhas.',
        'Só guarde os que fecham retângulo.',
        'Compare os números do contorno.',
      ],
      rever:
        'No vídeo: compare todas as escolhas e guarde numa tabela. Depois confira se existe outra melhor.',
      config: { mechanic: 'aula_exp_retangulos', momento: 2, quadradinhos: 16, linhasMax: 8 },
      solution: {
        mechanic: 'aula_exp_retangulos',
        contorno: 16,
        explanation: 'Isso! 4 × 4 tem o menor contorno: 16.',
      },
    },
  ],
}
