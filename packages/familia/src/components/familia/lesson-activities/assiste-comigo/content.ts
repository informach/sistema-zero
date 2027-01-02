export const moments = [
  [
    {
      phrase: '“Caíram na lombada, olha ali atrás.”',
      reaction: 'Ah, é.',
      line: null,
      parts: [
        { who: 'Você', weight: 4, text: 'viu e contou' },
        { who: 'Debinha', weight: 1, text: 'olhou pra onde você mostrou' },
      ],
      independent: false,
    },
    {
      phrase: '“Sumiu melancia? Onde é que tinha mais?”',
      reaction: 'Peraí que eu volto! Antes tinha cinco. Agora só tem três!',
      line: null,
      parts: [
        { who: 'Você', weight: 1, text: 'ficou na dúvida e quis ver' },
        { who: 'Debinha', weight: 4, text: 'voltou a cena, contou e comparou' },
      ],
      independent: true,
    },
    {
      phrase: '“O que esse desenho tá te ensinando?”',
      reaction: 'Sei lá. É um caminhão!',
      line: null,
      parts: [
        { who: 'Você', weight: 1, text: 'perguntou da lição' },
        { who: 'Debinha', weight: 1, text: 'ficou sem saber o que dizer' },
      ],
      independent: false,
    },
  ],
  [
    {
      phrase: '“Já volto, tá? Fica aí vendo.”',
      reaction: 'Tá bom!',
      line: 'Ela continuou vendo, e ninguém falou das melancias.',
      parts: [
        { who: 'Você', weight: 1, text: 'foi atender o interfone' },
        { who: 'Debinha', weight: 1, text: 'continuou assistindo' },
      ],
      independent: false,
    },
    {
      phrase: '“A tampa tá aberta, é por isso que elas caem.”',
      reaction: 'Ah, é.',
      line: null,
      parts: [
        { who: 'Você', weight: 4, text: 'descobriu e contou' },
        { who: 'Debinha', weight: 1, text: 'concordou' },
      ],
      independent: false,
    },
    {
      phrase: '“Fica de olho na parte de trás do caminhão. Depois me conta!”',
      reaction: 'A tampa tá aberta! Toda vez que ele pula na lombada, cai uma!',
      line: 'Você mostrou onde olhar e foi atender o interfone.',
      parts: [
        { who: 'Você', weight: 1, text: 'disse onde olhar' },
        { who: 'Debinha', weight: 4, text: 'reparou na tampa e descobriu por que elas caem' },
      ],
      independent: true,
    },
  ],
  [
    {
      phrase: '“E aí, o que você aprendeu com o desenho?”',
      reaction: 'Nada. Foi legal.',
      line: null,
      parts: [
        { who: 'Você', weight: 1, text: 'perguntou da lição' },
        { who: 'Debinha', weight: 1, text: 'respondeu rapidinho' },
      ],
      independent: false,
    },
    {
      phrase: '“Me explica uma coisa: como é que as melancias sumiam?”',
      reaction:
        'A tampa tava aberta! Aí ele passava na lombada, pulava e caía uma. Chegou na feira com uma só!',
      line: 'O desenho já tinha acabado, e ela ainda tava pensando nele.',
      parts: [
        { who: 'Você', weight: 1, text: 'perguntou do que quis saber' },
        { who: 'Debinha', weight: 4, text: 'lembrou, colocou na ordem e explicou o motivo' },
      ],
      independent: true,
    },
    {
      phrase: '“Que pena que ele perdeu as melancias na estrada, né?”',
      reaction: 'É. Coitado.',
      line: null,
      parts: [
        { who: 'Você', weight: 3, text: 'contou o que aconteceu' },
        { who: 'Debinha', weight: 1, text: 'concordou' },
      ],
      independent: false,
    },
  ],
] as const
