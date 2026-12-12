# Etapa 5.3c (parte 1): expulsar e reconferir cada lugar (MP-19 e MP-25), 12/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md).

- **Onde:** branch `feat/multiplayer-etapa5-3-telas-lab-20261211` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:**
  - `74318e1cc2`: as rotas do BFF dos convites;
  - `2c4a613840`: a expulsão;
  - `ee45388323`: a reconferência por lugar;
  - `42f0f7cedb`: as correções da revisão;
  - `2895823652`: o teste antigo da tabela de rotas.

## O que funciona

- **As rotas do BFF (member-shell),** só para a equipe enquanto durar a trava, com atalhos no Kids e
  na Família:
  - `salas/[roomId]/convite`;
  - `salas/[roomId]/pedidos` e `pedidos/[requestId]/[aprovar|recusar]`;
  - `convites/consulta` e `convites/pedido`;
  - `pedidos/[requestId]`;
  - `salas/[roomId]/participantes/[profileId]/expulsar`.

  A tela do laboratório entra com a 5.5. Até lá, o perfil infantil não alcança as rotas do
  Multiplayer e o adulto da conta é o próprio anfitrião, então não há quem convidar.
- **Expulsar:** só quem hospeda tira alguém.
  - A pessoa sai do lugar e o pedido dela é revogado.
  - Ela fica bloqueada nesta sala (`room_blocks`, migration 0011): não pede nem reserva de novo,
    nem com convite novo. O convite atual gira.
  - A sala aberta é avisada, no processo ou no nó dono por `/internal/v1/rooms/:id/remove`, e tira a
    pessoa pela saída consentida. Se ela estava caída, o lugar é solto na hora.
  - Quem não hospeda recebe o mesmo que uma sala inexistente, e quem hospeda não se expulsa.
- **Reconferência por lugar:** cada lugar, menos o do anfitrião, tem uma vigia na sala. Ela confere
  na entrada e depois conforme o caso:
  - **Quem entrou por pedido aprovado** (e não é da equipe) é perguntado de novo pela decisão
    `participate`, sem sessão, com a conta e o público gravados no pedido. Na criança, a pergunta é
    a cada 5 min, pela chave dos pais e pelo limite do dia.
  - **Negado ou prazo vencido:** sai só essa pessoa, com o código do contrato, e os colegas seguem.
  - **Sem resposta do Members:** a pessoa sai em no máximo 15 min.
  - **Expulso (bloqueado):** sai na conferência mesmo que o aviso à sala tenha se perdido.
  - **Equipe e quem entrou sem pedido:** só conferem o bloqueio, de minuto em minuto, sem perguntar
    ao Members. A equipe que entra por pedido fica marcada nele (migration 0012,
    `participant_team`).

## Revisão independente

| Achado | Severidade | Correção |
| --- | --- | --- |
| As rotas novas (as da 5.3a, já na staging, e a da expulsão) estavam fora de `ROOMS_HTTP_ROUTES`: 404 no servidor de verdade | alta | entram na tabela; um teste novo confere a tabela contra a API nos dois sentidos |
| O expulso seguia jogando se o aviso à sala falhasse (a vigia desistia) | alta | `seatStanding`: bloqueado vira `denied`; a vigia vale para todos, menos o anfitrião |
| Lugar caído negado não soltava a vaga até o prazo de reconexão | média | `remove` de quem está caído solta o kernel e grava a saída |
| A equipe que entrou por pedido caía na chave dos pais | média | `participant_team` no pedido |
| Falha ao achar o dono depois da expulsão virava 500 | baixa | tratada; a vigia completa |

O CI do primeiro conserto (`48892606618`) caiu num teste antigo da mesma tabela, que tinha a lista
escrita à mão. O teste foi atualizado em `2895823652`.

## Testes

- **Locais, um arquivo por processo:**
  - Multiplayer: `http-api` 20/20, `members-hosting-policy` 17/17 e `rooms-http-routes` 2/2, com tipos limpos;
  - member-shell: `multiplayer-routes` 41/41;
  - borda: rotas e perfil infantil 2/2.
- **Banco real (CI):** a expulsão completa em `tests/db/invitations.test.ts`:
  - só quem hospeda expulsa;
  - a pessoa sai;
  - o pedido é revogado;
  - o bloqueio vale;
  - `seatStanding` responde `removed`;
  - o convite gira;
  - o código antigo não vale;
  - a pessoa não pede com o convite novo, mas outra pessoa da família pede.
- **CI completo:** o `48898566922` (`2895823652`) ficou **verde**, com 31 tarefas e 1 pulada (a publicação).

## Fica para depois

- **5.3c (parte 2):** reações prontas e silenciar, denúncias limitadas e a troca de anfitrião.
- **5.3b:** outra família.
- **5.4:** convidados.
- **5.5:** a prova da sessão, o aviso imediato do Members, a saída da trava da equipe e do perfil
  infantil na borda, e a tela do laboratório.
