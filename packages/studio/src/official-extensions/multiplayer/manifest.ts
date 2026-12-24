import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import type { ExtensionManifest } from '#extensions'

/**
 * Manifesto do complemento Multiplayer. A versão é a mesma que o compilador de servidor exige
 * na composição (`multiplayer@1.0.0`, MP-08).
 *
 * ⚠️ Sem nenhuma permissão, de propósito: `network` desligaria a trava de rede da prévia
 * (`preview/permissionGuard.ts`) e o contrato proíbe rede no sandbox. A partida online, quando
 * existir, passa pela ponte do host confiável (MessageChannel), nunca por `fetch` do iframe.
 */
export const multiplayerManifest: ExtensionManifest = {
  id: 'multiplayer',
  role: 'companion',
  name: 'Multiplayer',
  version: MULTIPLAYER_AUTHORING_VERSION,
  description:
    'Complemento para jogar junto com até quatro pessoas. Os blocos separam o que aparece na sua tela das regras que a sala confere para todos: sala e jogadores, mundo compartilhado, cooperação, turnos e ação.',
  category: 'games',
  official: true,
  enabledByDefault: false,
  permissions: [],
  docs: `## Multiplayer

O Multiplayer é um complemento: ele funciona junto com um motor de jogo, nunca sozinho.
No JavaScript: Jogo 2D, Jogo 2D Avançado, Jogo 3D, Jogo 3D Avançado e Mundo 3D. No
Python: Turtle, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D.

- **🧩 Meus moldes**: as regras da sala (a configuração da partida, os valores
  compartilhados, os objetivos e a "Regra da ação") ficam aqui e valem para todos.
- **⚙️ Ao iniciar**: associe personagens aos jogadores e ligue os controles.
- **⚡ Quando acontecer**: os "Quando…" mostram na sua tela o que a sala confirmou.
- **🔁 Enquanto estiver rodando**: consulte valores confirmados e peça ações.

Na sua tela, um bloco só PEDE uma ação. Quem muda o placar, a vez ou o vencedor é a
regra, que roda na sala igual para todo mundo.

A prévia de uma tela só não roda a partida. Para jogar junto, abra uma sala na aba
"Jogar junto", quando a sua conta pode abrir salas: cabem até 4 pessoas, cada uma no
próprio aparelho.
`,
}
