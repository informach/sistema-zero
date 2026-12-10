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
    'Complemento para jogar junto com até quatro pessoas. Os blocos separam o que aparece na sua tela das regras que o servidor confere para todos: sala e jogadores, mundo compartilhado, cooperação, turnos e ação.',
  category: 'games',
  official: true,
  enabledByDefault: false,
  permissions: [],
  docs: `## Multiplayer

O Multiplayer é um complemento: ele funciona junto com uma extensão de jogo
(Jogo 2D, Jogo 2D Avançado, Jogo 3D ou Jogo 3D Avançado), nunca sozinho.

- **🧩 Meus moldes**: as regras do servidor (configuração da partida, valores
  compartilhados, objetivos e "Regra da ação") ficam aqui e valem para todos.
- **⚙️ Ao iniciar**: associe personagens aos jogadores e ligue os controles.
- **⚡ Quando acontecer**: os "Quando…" mostram na sua tela o que o servidor confirmou.
- **🔁 Enquanto estiver rodando**: consulte valores confirmados e peça ações.

Na sua tela, um bloco só PEDE uma ação. Quem muda o placar, a vez ou o vencedor é
a regra, que roda no servidor igual para todo mundo.

A partida online ainda está em preparação: por enquanto o projeto guarda os blocos
e o código, mas a prévia avisa que o jogo online ainda não está pronto.
`,
}
