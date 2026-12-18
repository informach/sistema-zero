/** As versões já publicadas ainda incluem a apresentação do personagem na pergunta. */
export function falaDaRodada(texto: string) {
  if (texto.startsWith('O Zappy escolheu um monstrinho. '))
    return texto.replace('O Zappy escolheu', 'Escolhi')
  if (texto === 'Isso! Com duas perguntas você achou o monstrinho do Zappy.')
    return 'Isso! Com duas perguntas você achou o meu monstrinho.'
  if (!texto.startsWith('O Zappy diz: '))
    return texto.replace(/ O Zappy errou([.!])$/, ' Eu me enganei$1')
  return texto
    .replace(
      /^O Zappy diz: ([a-z])([^.!]*[.!]) /,
      (_, inicial, resto) => `${inicial.toUpperCase() + resto} Acertei? `,
    )
    .replace('Ligue os pares e mostre se ele acertou.', 'Ligue os pares para conferir.')
    .replace('no álbum dele.', 'no meu álbum.')
}
