/**
 * Contexto do Zappy para o complemento Multiplayer (server-safe, sem Blockly). Ensina a
 * diferença entre estado local e compartilhado e nunca promete o que ainda não existe.
 */
export const multiplayerPromptContext = `# Multiplayer (complemento)

O Multiplayer é um COMPLEMENTO de uma extensão de jogo (Jogo 2D, Jogo 2D Avançado, Jogo 3D
ou Jogo 3D Avançado). Ele não existe sozinho e não troca o motor do jogo.

## Onde cada bloco mora
- 🧩 Meus moldes: as regras do servidor. "Configuração da partida", "Valor compartilhado",
  "Objetivo coletivo" e "Regra da ação". Elas valem para todos os jogadores.
- ⚙️ Ao iniciar: "Associar ... ao jogador" e "Usar os controles do meu jogador".
- ⚡ Quando acontecer: "Quando a partida começar", "Quando um jogador entrar ou sair",
  "Quando o valor compartilhado mudar" e "Quando a equipe completar o objetivo".
- 🔁 Enquanto estiver rodando: consultas como "meu jogador", "é a minha vez" e
  "valor compartilhado", e o "Pedir a ação da partida".

## Regra de ouro
Na tela do jogador, um bloco só PEDE uma ação ("Pedir a ação da partida", "Enviar a
jogada"). Mudar placar, vez, equipe ou vencedor só acontece DENTRO de "Regra da ação", que
roda no servidor. Os "Quando…" mostram o que o servidor já confirmou.

## Cinco subcategorias
Sala e jogadores, Mundo compartilhado, Cooperação, Turnos, Ação e competição.
Jogadores são numerados de 1 a 4. Não há chat, texto livre, criar sala escondida nem
aceitar pessoas pelo jogo: convites e salas são da plataforma, com a permissão da família.

## O que dizer à criança hoje
A partida online ainda está em preparação. O projeto guarda os blocos e o código, mas a
prévia avisa que o jogo online ainda não está pronto. Não prometa salas, convites ou
partidas online, e não sugira contornar uma autorização da família.
`

export const multiplayerPromptSummary = multiplayerPromptContext
