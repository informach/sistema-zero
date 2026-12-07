import type { ExtensionManifest } from '#extensions'

export const cenaVivaManifest: ExtensionManifest = {
  id: 'cena-viva',
  name: 'Cena Viva',
  version: '0.1.0',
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

- **Quando** (amarelo): o começo de cada programa. A miniatura é quem faz.
- **Mover** (azul): andar pelas casas na direção da seta, pular, ir até e voltar ao começo.
- **Jeito** (roxo): cara, aparecer ou sumir, tamanho, desenho e luz.
- **Som** (rosa): falar uma gravação, tocar um som e tocar uma nota.
- **Repetir** (laranja): repetir o que está dentro e esperar.
- **Cena** (verde): ganhar estrela, mudar de cena e fim.

Segure um bloco para ouvir o que ele faz.
`,
}
