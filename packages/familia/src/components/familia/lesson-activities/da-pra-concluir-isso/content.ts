export const sources = [
  [
    ['Um canal que não diz quem é', 'Alguém que estuda o bicho', 'O vídeo não conta quem fez.'],
    ['Só um desenho', 'Um avestruz de verdade', 'Olhe de novo. É um desenho.'],
    [
      'Se alguém já viu isso acontecer',
      'Quanto pesa um avestruz',
      'É legal de saber. Só que não ajuda na pergunta do Dedé.',
    ],
  ],
  [
    [
      'Quem cuida dos avestruzes',
      'Um canal que não diz quem é',
      'Esta página diz quem escreveu. Olhe embaixo da foto.',
    ],
    ['Fotos do ninho e dos ovos', 'Só um desenho', 'Aqui tem foto do ninho, com os ovos.'],
    [
      'Outra pessoa que diga o mesmo',
      'O nome do avestruz da foto',
      'É uma curiosidade. Só que não ajuda na pergunta do Dedé.',
    ],
  ],
  [
    [
      'Não diz de onde tirou',
      'A equipe do zoológico',
      'Ela não falou de zoológico nenhum. Só respondeu.',
    ],
    ['Nada. Só respondeu com certeza', 'Uma foto do ninho', 'Não apareceu foto. Só o texto.'],
    [
      'De onde veio essa informação',
      'Se o avestruz corre rápido',
      'Boa pergunta pra outra hora. Ela não ajuda na do Dedé.',
    ],
  ],
] as const
export const clues = [
  {
    phrase: '“Isso é mentira, filho. Ele abaixa a cabeça pra cuidar dos ovos.”',
    reaction: 'Ah, tá.',
    line: 'Ele trocou uma resposta pronta por outra.',
    parts: [
      { who: 'Você', weight: 4, text: 'deu a resposta' },
      { who: 'Dedé', weight: 1, text: 'aceitou' },
    ],
    independent: false,
  },
  {
    phrase: '“O zoológico mostrou uma foto. E o vídeo, mostrou o quê?”',
    reaction: 'Um desenho. Ué, desenhar qualquer um desenha! O do zoológico é foto do ninho!',
    line: null,
    parts: [
      { who: 'Você', weight: 1, text: 'perguntou o que o vídeo mostrou' },
      { who: 'Dedé', weight: 4, text: 'comparou as provas e mudou de ideia' },
    ],
    independent: true,
  },
  {
    phrase: '“Pesquisa direito, filho.”',
    reaction: 'Mas eu já pesquisei!',
    line: 'Ele pesquisou mesmo. Faltou saber o que olhar.',
    parts: [
      { who: 'Você', weight: 1, text: 'mandou pesquisar de novo' },
      { who: 'Dedé', weight: 1, text: 'achou que já tinha feito' },
    ],
    independent: false,
  },
] as const
