export const descriptions = [
  'Avião igual ao modelo, pintado de cor 1',
  'Avião igual ao modelo, pintado de cor 2',
  'Avião igual ao modelo, pintado de cor 3',
  'Avião de lado',
  'Avião com uma nuvem',
  'Avião sem janelas',
  'Avião com um buraco no teto e o pescoço da girafa para fora',
  'Avião carregando a girafa numa cesta pendurada',
  'Avião bem comprido, com a girafa deitada dentro',
  'Avião com a porta que você sugeriu',
  'O mesmo avião, agora com uma rampa amarela pra girafa subir',
] as const
export const requests = [
  [
    '“Pinte este avião”',
    'Quase. Mudou a cor, e o avião é o mesmo nos três. Agora olhe o último pedido: cada criança resolveu a girafa de um jeito.',
  ],
  [
    '“Desenhe um avião”',
    'Cada uma fez o seu, e já aparece uma nuvem aqui, uma janela ali. Agora olhe o último pedido: lá tinha um problema pra resolver.',
  ],
  [
    '“Invente um avião pra levar uma girafa”',
    'No primeiro pedido, sim. No terceiro, uma abriu o teto, outra pendurou uma cesta e outra deitou a girafa. Tinha um problema pra resolver, e cada uma pensou de um jeito.',
  ],
] as const
export const responses = [
  {
    phrase: '“Ficou lindo, filha!”',
    reaction: 'Obrigada!',
    line: 'Ela ficou feliz, e isso é bom. O desenho parou ali.',
    parts: [
      { who: 'Você', weight: 1, text: 'elogiou' },
      { who: 'Debinha', weight: 1, text: 'guardou o desenho' },
    ],
    independent: false,
  },
  {
    phrase: '“Põe uma porta aqui do lado, senão ela não entra.”',
    reaction: 'Tá bom. Pus a porta.',
    line: 'A porta foi ideia sua. A dela ainda não apareceu.',
    parts: [
      { who: 'Você', weight: 4, text: 'viu o que faltava e resolveu' },
      { who: 'Debinha', weight: 1, text: 'desenhou a porta' },
    ],
    independent: false,
  },
  {
    phrase: '“Ficou lindo! Mostra pro seu irmão e pergunta por onde a girafa entra.”',
    reaction: 'Ih! Esqueci a porta! Porta não, ela é muito alta. Vai ser uma rampa!',
    line: 'Ela copiou o desenho e mudou só a cópia. A primeira ideia continua guardada.',
    parts: [
      { who: 'Você', weight: 1, text: 'elogiou e disse com quem testar' },
      { who: 'Debinha', weight: 4, text: 'viu o que faltava e inventou a rampa' },
    ],
    independent: true,
  },
] as const
