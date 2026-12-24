# MP-27: revisão retida e `authorizeArtifact` no Worker (24/12/2026)

Branch `feat/multiplayer-mp26-28-20261224`, código validado até `d788b04bfb`; CI completo no SHA final da branch
(ref `qa/multiplayer-mp26-28-20261224-c`; o commit deste recibo só acrescenta documentos).
Rodadas anteriores: run `51485805875` (ref sem sufixo, tipos reprovados e corrigidos em `e62c2711b7`
e `ad0a091a17`) e run `51491003032` (ref `-b`: tipos, `ci-pacotes`, `ci-banco`, `ci-multiplayer`
e `ci-demais` verdes; `ci-estudio` reprovou o código `PUBLICATION_CHANGED` sem texto no painel,
corrigido em `d788b04bfb`). O CÓDIGO do Worker entrou; o deploy do studio-runtime não foi feito (é da outra sessão).

## O que entrou

- **Core** (`@sistemazero/core/studio/artifact-authorization`): contexto tipado
  `{ playId, revision, roomId, generation, rightsEpoch, capability }` (`public-play` ou
  `room-source`), decisão presa à revisão exata e ao prazo, pedido/resposta do pin da sala e os
  caminhos das capacidades. `multiplayer/hosted-play` ganhou a rota privada do autor da publicação.
- **Worker** (`src/room-pins.ts`, `room-pins-store.ts`, `publications.ts`, `index.ts`):
  - `authorizeArtifact`: `public-play` só na revisão ativa e com o host decidindo (MP-26), por no
    máximo 30 s; `room-source` só com o pin da mesma sala, mesma revisão, no prazo, publicação no
    ar. Ninguém lê o histórico inteiro; a URL direta de r1 com r2 ativa é 404.
  - `room-pin` (BFF, token do runtime) prende a revisão ativa e devolve as capacidades assinadas pelo
    Worker (fonte por 10 min; lease para renovar e soltar só aquele pin). Pin primeiro, conferência
    depois.
  - Coletor: lê o registro e depois os pins; segura toda revisão presa por pin no prazo, mesmo fora do
    histórico; apaga pins vencidos; pin ilegível segura a publicação inteira. Moderação e retirada
    da reserva apagam os pins.
  - Nada guardado entre pedidos: mudou direito ou visibilidade, o pedido seguinte (também o
    condicional) já recebe a resposta nova; decisão vencida não serve.
  - `classic-shell.ts` e `python-distributions.ts` não mudaram: servem só a casca e o runtime
    compartilhado, sem código de jogo, e não têm cache que dependa de direito.
  - Perfil de validação regenerado com Bun 1.3.11 (`check:validation-profile` verde).
- **Serviço de salas** (`publication.resolver.ts`, `artifact-lease.service.ts`,
  `studio-runtime-room-leases.ts`, migrations `0023` gerada e `0024` `--custom`): a origem
  `publication` tem fonte. Confere o autor no Members, lê a fonte pela capacidade (origem exata do
  studio-runtime, sem redirecionamento, revisão e hash conferidos), compila com o mesmo compilador
  do projeto salvo, grava o lease na mesma transação da sala, solta no fechamento (idempotente;
  varredura repete) e renova as salas abertas. A retomada volta pela cópia durável, sem o Worker.
- **BFF** (`routes/multiplayer.ts`): `origin: { kind: 'publication', playId }`, só o autor, revisão
  ativa, pin no Worker e o pedido ao serviço de salas com as capacidades.
- **member-shell `studio-publication-snapshot.ts` e `studio-publication-cleanup.ts`**: sem mudança.
  O retrato inicial é privado e só sai pelo `/jogar` (agora com a regra da MP-26); a limpeza já
  chama o `purge`, que agora também apaga os pins.

## Testes

| Arquivo | Resultado |
| --- | --- |
| `packages/studio-runtime/tests/retained-room-revision.test.ts` (novo) | 12 aprovados, 0 falhas |
| `packages/studio-runtime/tests/publications.test.ts` | 15 aprovados, 0 falhas |
| `packages/studio-runtime/tests/classic-publications.test.ts` | 5 aprovados, 0 falhas |
| `packages/studio-runtime/tests/python-publications.test.ts` | 7 aprovados, 0 falhas |
| `packages/studio-runtime/tests/runtime-auth.test.ts` | 9 aprovados, 0 falhas |
| `packages/member-shell/tests/multiplayer-publication-room.test.ts` (novo) | 4 aprovados, 0 falhas |
| `packages/member-shell/tests/multiplayer-routes.test.ts` | 54 aprovados, 0 falhas |
| `packages/multiplayer/tests/unit/publication-origin.test.ts` (novo) | 17 aprovados, 0 falhas |
| `packages/multiplayer/tests/unit/publication-artifact-lease.test.ts` (novo) | 5 aprovados, 0 falhas |
| `packages/multiplayer/tests/unit/{room-origin,members-hosting-policy,saved-project-origin,http-api,rooms-http-routes}.test.ts` | 7, 24, 17, 32 e 2 aprovados |
| `packages/multiplayer/tests/db/publication-artifact-lease.test.ts` (novo, banco real) | só no CI (`ci-multiplayer` verde na run `51491003032`, depois de `ad0a091a17`: Date no SQL cru e a idempotência com a revisão obrigatória) |

O teste do plano ("somente a sala válida conserva acesso à revisão antiga") está em
`retained-room-revision.test.ts`, com o matcher de status do rig (`statusOf`). A corrida
fechar/coletar/restaurar tem casos próprios: link desligado entre gravar e conferir o pin, revisão
fora do histórico presa até o pin vencer, pin ilegível e restaurar r1 como ativa sem mudar a sala.

## Decisões tomadas pela recomendação

1. Contrato novo no Core `studio/artifact-authorization` (commit próprio).
2. As capacidades da sala são assinadas com o `INTERNAL_TOKEN` do Worker (a `INTERNAL_TOKEN_NEXT`
   também confere): nenhum segredo novo; o serviço de salas não recebe token do Worker.
3. O serviço de salas usa a mesma base `MP_WORLD_MAP_RUNTIME_URL` (a base do studio-runtime do
   ambiente) para aceitar as capacidades: nenhuma variável nova.
4. Pin de 24 h renovável; fonte de 10 min.
5. Onda de publicação: o Worker aceita a resposta antiga `{ visible: true }` do host só para a
   revisão ativa; o host aceita o pedido antigo `{ playId }`. Ordem segura: BFFs primeiro, Worker
   depois.
6. A `MembersHostingPolicy` abre a sala de publicação pela regra do editor do próprio autor.
7. A sala da publicação só devolve códigos que o painel já sabe dizer (`NOT_FOUND`,
   `SERVICE_UNAVAILABLE`, `OWNERSHIP_UNRESOLVED`): nenhum texto novo.
8. O pin de uma criação recusada depois do pin não é solto pelo serviço de salas (a mesma chave pode
   já ter criado a sala); ele vence sozinho no Worker em 24 h.
