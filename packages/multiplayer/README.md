# Multiplayer

Serviço de salas das partidas do Sistema Zero (porta 3019). O progresso está no [plano de implementação](../../docs/superpowers/plans/2026-11-29-multiplayer-completo.md), na ordem revisada em 07/12/2026: servidor online primeiro, direitos depois, um motor por vez de ponta a ponta.

## O que existe hoje (lotes 6.1 e 6.2)

- **Reserva atômica de sala e lugar (MP-17):** `RoomService` em `src/application/rooms/room.service.ts`.
  - Três salas abertas por perfil autor, entre todos os jogos dele (`author_room_slots`).
  - Uma sala por anfitrião (`host_room_leases`).
  - Quatro lugares por sala, com reservas e reconexões contando entre os quatro (`room_participants`).
  - Tudo numa transação com locks do autor e dos anfitriões, nunca contar e depois inserir.
  - A sala só reservada, sem processo dono, vence em 30 s e devolve o slot e a vaga do anfitrião (na criação seguinte do autor ou do anfitrião, ou na varredura a cada 5 s).
- **Ponto único da regra de quem pode jogar:** a porta `HostingPolicy` (`src/domain/ports/hosting-policy.port.ts`).
  - Durante a construção, a implementação é `ConstructionTeamPolicy`: só a equipe (`superadmin`, `admin`, `staff`), falando por si mesma, como no laboratório do editor.
  - Os direitos da Família, da Escola e dos convidados entram depois por essa mesma porta.
- **Origem do jogo da sala:** a porta `RoomOriginResolver` (`RoomOriginRouter`, um tipo explícito por pedido) decide autoria e o que a sala roda; nenhuma sala abre com o vínculo que o cliente mandar.
  - `saved-project` (6.4): a cópia selada do "Guardado na sua conta", lida nos endereços que o BFF assinou (`SavedProjectResolver`).
  - `publication` (MP-27): o jogo publicado no Mural, na revisão ativa presa à sala no studio-runtime (o pin). O autor vem do Members, a fonte vem do Worker com revisão e hash conferidos, e o serviço compila (`PublicationOriginSource`). A sala grava o lease do pin, renova enquanto está aberta e solta quando fecha (`ArtifactLeaseService`).
  - Sem a fonte configurada, o tipo é recusado com `OWNERSHIP_UNRESOLVED`.
- **Sala autoritativa (MP-18, lote 6.2):** uma sala do Colyseus por reserva (`src/infrastructure/colyseus/`), ligada à autoridade (`src/application/rooms/room-authority.ts`) que monta o frame canônico com as MESMAS regras da sala local do Estúdio (provado tick a tick por `tests/integration/local-room-parity.test.ts`).
  - O cliente entra consumindo a reserva da borda (uso único): `POST /v1/rooms/:id/connect` troca a reserva pela reserva de socket, e a sala sabe a vaga pelo banco.
  - O kernel roda em processos próprios (`src/infrastructure/simulation/`): até oito salas por processo, uma chamada em voo por sala, kernel versionado conferido pelo hash, nenhuma variável do serviço no processo.
  - Prazos iguais aos da sala local: trabalho medido acima de 100 ms acaba a sala; o relógio de parede só pega a chamada travada (2 s no passo), que mata o processo.
  - Processo dono: abre a sala (`reserved` → `lobby`), renova a posse a cada 3 s e para de confirmar ao perdê-la (outra geração, outro dono, sala fechada ou banco fora além do prazo).
  - Regras só da fonte confiável (`RoomArtifactSource`), com hash canônico conferido; kernel diferente do qualificado recusa a sala. Até a 6.4 a fonte de produção recusa tudo.
  - Pausada, a sala só não anda: o movimento guarda o último pedido, a ação espera na fila limitada.
- **HTTP:** `POST /v1/rooms` (com `Idempotency-Key`), `POST /v1/rooms/:id/seats`, `POST /v1/rooms/:id/connect` e `POST /v1/rooms/:id/close`, além de `/healthz` e `/readyz` (banco), no mesmo servidor do Colyseus. O matchmaking público do Colyseus fica sem nenhum método, e sem CORS aberto.
  - A identidade vem só dos `x-auth-*` da borda e do `x-internal-token`.
  - As recusas saem com o código de `MULTIPLAYER_ERRORS`, sem detalhe interno.
  - A borda (gateway) entra no lote 6.3.

## Deploy (staging)

A definição mora em `.railway/staging-services/multiplayer.json`, atrás do portão `RAILWAY_MULTIPLAYER_SERVICE_ID` (`.railway/staging-gates.mjs`), no molde do app Escola. Sem a variável, o serviço não entra na IaC nem na onda. O preDeploy roda `db:migrate`. As variáveis estão em `.railway/variables.ts`.

## Qualificação de dependências

Usar Bun 1.3.11 e Docker Desktop com containers Linux. A construção usa Rust 1.100.1 e Rapier 0.36.1, com locks versionados. A toolchain é construída pelo Dockerfile pinado; não depende do linker C++ do Windows.

Na raiz do repositório:

```powershell
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/multiplayer-sim verify:reproducibility
bun run --cwd packages/multiplayer qualify
bun --no-env-file scripts/multiplayer/test-foundation.ts
```

São construções limpas em volume Linux temporário. Só o WASM e relatórios pequenos ficam em `.cache/multiplayer-sim`. O volume temporário é removido automaticamente com o container; o cache de crates tem volume próprio. Não copiar intermediários grandes para a unidade do Windows.

A qualificação abre uma porta efêmera em loopback, cria Redis exclusivo identificado por execução, usa as APIs públicas de reserva/SDK/reconexão e remove o container ao terminar. Não consulta contas, bancos ou serviços reais. O teste negativo confere a resposta HTTP 401 a uma tentativa real de upgrade sem credencial.

## Banco de dados

`db:generate` e `db:migrate` usam exclusivamente `MP_DATABASE_URL`, no schema próprio `multiplayer`, com o histórico em `drizzle.multiplayer_migrations`. Não há fallback para o banco de outro serviço. As migrations saem do `db:generate` oficial (a 0002, de travas do estado da sala, do `--custom`); nunca escrever `when` à mão.

O runner `scripts/multiplayer/test-env.ts` exige URLs locais de teste, nome de banco `mp_test_<identificador>` e namespace correspondente. Ele substitui URLs herdadas por essas URLs verificadas e não repassa credenciais de serviços. `scripts/multiplayer/test-foundation.ts` sobe Postgres e Redis descartáveis em containers desta execução e roda `packages/multiplayer/tests`. Sem esses serviços (`bun run test`), só os testes unitários rodam: os de banco pulam calados, como nos outros pacotes. As armadilhas do serviço estão no [CLAUDE.md](CLAUDE.md).
