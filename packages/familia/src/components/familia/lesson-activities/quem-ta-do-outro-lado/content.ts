export const conversations = [
  [
    {
      phrase: '“Foi a pipa dela. Prendeu na árvore.”',
      reaction: 'É, vó! Foi isso!',
      line: '3 de 4. Dois itens com "Você contou". "A avó entendeu quase tudo, e quem contou foi você."',
      parts: [
        { who: 'Você', weight: 4, text: 'contou a história no lugar dela' },
        { who: 'Debinha', weight: 1, text: 'concordou' },
      ],
      independent: false,
    },
    {
      phrase: '“A vó tá achando que é uma pessoa!”',
      reaction: 'Não, vó! Foi a minha pipa! Prendeu na árvore, e a gente já puxou com a vassoura!',
      line: '4 de 4. "Agora a avó sabe das quatro coisas. Você contou o que ela tinha entendido, e a Debinha achou sozinha o que faltava."',
      parts: [
        { who: 'Você', weight: 1, text: 'mostrou o que a avó entendeu' },
        { who: 'Debinha', weight: 4, text: 'percebeu o que faltava e contou na ordem' },
      ],
      independent: true,
    },
    {
      phrase: '“Explica direito, filha.”',
      reaction: 'Mas eu já expliquei!',
      line: '1 de 4. "A avó continua sabendo só de uma coisa. Pra Debinha, já tava tudo contado."',
      parts: [
        { who: 'Você', weight: 1, text: 'pediu pra explicar melhor' },
        { who: 'Debinha', weight: 1, text: 'achou que já tinha contado' },
      ],
      independent: false,
    },
  ],
  [
    {
      phrase: '“Escreve assim: é só até sexta.”',
      reaction: 'Tá bom.',
      line: 'É só até sexta',
      parts: [
        { who: 'Você', weight: 4, text: 'pensou na mensagem' },
        { who: 'Dedé', weight: 1, text: 'escreveu o que você falou' },
      ],
      independent: false,
    },
    {
      phrase: '“Se você recebesse ‘pode ficar’, ia entender o quê?”',
      reaction: 'Que era pra sempre! Faltou dizer até quando.',
      line: 'Pode ficar com ela até sexta! Aí você leva no treino.',
      parts: [
        { who: 'Você', weight: 1, text: 'pediu pra ele ler no lugar do amigo' },
        { who: 'Dedé', weight: 4, text: 'achou o que faltava e escreveu de novo' },
      ],
      independent: true,
    },
    {
      phrase: '“Mas por que você foi escrever isso?”',
      reaction: 'Ah, sei lá! Eu só respondi!',
      line: 'Nada. "O Tito ainda acha que a bola é dele."',
      parts: [
        { who: 'Você', weight: 1, text: 'perguntou por que ele escreveu' },
        { who: 'Dedé', weight: 1, text: 'ficou sem saber o que fazer' },
      ],
      independent: false,
    },
  ],
  [
    {
      phrase: '“Você tomou cuidado com a foto?”',
      reaction: 'Tomei.',
      line: 'Pode ser que tenha tomado mesmo. Só que você não ficou sabendo com o quê.',
      parts: [
        { who: 'Você', weight: 1, text: 'perguntou do cuidado' },
        { who: 'Dedé', weight: 1, text: 'respondeu com uma palavra' },
      ],
      independent: false,
    },
    {
      phrase: '“Não quero você mandando foto pra ninguém, viu?”',
      reaction: 'Tá... Mas eu nem te contei o que eu descobri.',
      line: 'A regra até ajuda. Só que o que ele aprendeu ficou sem contar.',
      parts: [
        { who: 'Você', weight: 3, text: 'deu uma regra' },
        { who: 'Dedé', weight: 1, text: 'ouviu' },
      ],
      independent: false,
    },
    {
      phrase: '“O que mais aparecia na foto, além da medalha?”',
      reaction: 'O nome da escola! Aí eu cortei. Senão todo mundo ia saber onde eu estudo.',
      line: 'Ele treinou com uma foto de mentirinha. Na foto de verdade, já sabe o que procurar.',
      parts: [
        { who: 'Você', weight: 1, text: 'quis saber da foto' },
        { who: 'Dedé', weight: 4, text: 'lembrou do que viu e explicou por que cortou' },
      ],
      independent: true,
    },
  ],
] as const
