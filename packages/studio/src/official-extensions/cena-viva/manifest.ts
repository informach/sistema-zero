import type { ExtensionManifest } from '#extensions'

export const cenaVivaManifest: ExtensionManifest = {
  id: 'cena-viva',
  name: 'Cena Viva',
  version: '0.2.0',
  description:
    'Blocos só com figura para quem ainda não lê: cada programa começa num "Quando", com quem faz, e os comandos encaixam embaixo. Personagens andam pelas casas, pulam, mudam de cara, tocam sons e ganham estrelas, num palco 2D ou na mesa 3D. Os desenhos vêm do Pinta.',
  category: 'games',
  official: true,
  enabledByDefault: false,
  // mouse: tocar no personagem e arrumar o palco. audio: sons, notas e falas gravadas.
  // microphone: gravar as falas no editor, só com a autorização dos responsáveis.
  permissions: ['mouse', 'audio', 'microphone'],
  docs: `## Cena Viva

Blocos com figura para criar histórias e jogos sem precisar ler.

- **Quando** (amarelo): o começo de cada programa, inclusive quando chega um sinal. A miniatura é quem faz.
- **Mover** (azul): andar pelas casas na direção da seta, pular, ir até e voltar ao começo.
- **Jeito** (roxo): cara, aparecer ou sumir, tamanho, desenho, virar e luz.
- **Som** (rosa): falar uma gravação, tocar um som e tocar uma nota.
- **Repetir e decidir** (laranja): repetir, esperar, fazer se uma condição for verdadeira e repetir até uma condição.
- **Cena** (verde): contar estrelas, enviar um sinal, mudar de cena e fim.

As condições consultam a luz ou a quantidade exata no placar de três estrelas. O Se olha a situação
quando chega a ele; o Repetir até olha antes de cada volta. Se a condição já estiver satisfeita,
segue sem repetir. O teste fica visível no palco, nos dois modos.

Começar com guarda a quantidade inicial e a mostra no placar. Acrescentar e retirar ficam entre
zero e três; Voltar ao começo restaura a quantidade inicial. Sem um começo escolhido, ela é zero.
O Quando juntar reage ao acréscimo que chega à quantidade escolhida; definir o começo, retirar e
reiniciar não são uma conquista. O bloco Estrela de antes continua acrescentando uma estrela.

Sol, lua e coração são sinais: cada personagem com o Quando correspondente reage ao envio.
O envio não espera a reação terminar. Repetir até sem término e ciclos de sinais podem ser
interrompidos com um aviso para manter a prévia disponível. Parar cancela tudo; Rodar recomeça.

Segure um bloco para ouvir o que ele faz.
`,
}
