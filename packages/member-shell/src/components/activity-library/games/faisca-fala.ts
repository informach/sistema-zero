/** As versões já publicadas ainda incluem a apresentação do personagem na pergunta. */
export function falaDaRodada(texto: string) {
  if (!texto.startsWith('O Zappy diz: ')) return texto
  return texto
    .replace(
      /^O Zappy diz: ([a-z])([^.!]*[.!]) /,
      (_, inicial, resto) => `${inicial.toUpperCase() + resto} Acertei? `,
    )
    .replace('Ligue os pares e mostre se ele acertou.', 'Ligue os pares para conferir.')
    .replace('no álbum dele.', 'no meu álbum.')
}
