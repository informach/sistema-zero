# Etapa 6.2: sala Colyseus ligada ao kernel autoritativo (MP-18), 07/12/2026

Lote da nova ordem do plano (servidor online primeiro). Branch `feat/multiplayer-etapa6-servidor-20261207`, base `cb537dd03e` (6.1 integrada na staging local). Sem integrar e sem push na staging.

## O que funciona

**A sala.** Uma sala do Colyseus por reserva da 6.1 (`src/infrastructure/colyseus/`), com transporte Bun WebSockets nas versões do `compatibility.lock.json`. A autoridade (`src/application/rooms/room-authority.ts`) roda o kernel WASM qualificado.

**Como o cliente entra.**
- `POST /v1/rooms/:id/connect`, com a identidade da borda, troca a reserva de lugar pela reserva de socket do Colyseus. Só quem recebeu a reserva pode trocar.
- No socket, a sala consome a reserva no banco: uso único, prazo conferido, `reserved` → `connected`.
- A vaga vem do banco, nunca do cliente.

**O processo dono.**
- Abre a sala (`reserved` → `lobby`, mesma geração e mesmo processo).
- Renova `lease_until` a cada 3 s.
- Para de confirmar quando perde a posse: outra geração, outro dono ou sala fechada. Com o banco fora do ar, só confirma até o prazo da última renovação.
- A sala cercada não fecha nem altera a linha no banco.

**Kernel e regras.**
- O kernel vem pelo hash: só o qualificado e versionado no repositório (`committed-kernel.ts`, conferido no boot).
- Uma reserva com outro `kernelHash` recusa a sala (`PROTOCOL_MISMATCH`) e a fecha no banco (`kernel-mismatch`).
- As regras vêm só da fonte confiável (`RoomArtifactSource`), com o hash canônico conferido contra o gravado na reserva. Divergência: `RULES_INVALID`, `rules-mismatch`.
- Até a 6.4, a fonte de produção recusa tudo (`OWNERSHIP_UNRESOLVED`).

**Tick e relógio.**
- 30 Hz, sem recuperar ticks perdidos. Um tick que encontra a autoridade ocupada (recomeço do anfitrião) só pula.
- Prazos do kernel iguais aos da sala local (`watchdog.ts`, conferido contra `studio/.../roomDeadlines.ts`):
  - trabalho medido acima de 100 ms acaba a sala;
  - arranque com o prazo da preparação (20 s);
  - relógio de parede só para a chamada que nunca volta (2 s no passo).

**Processos do kernel** (`src/infrastructure/simulation/`).
- Até oito salas por processo, afinidade e uma chamada em voo por sala. A thread do Colyseus nunca roda WASM.
- Quadros com tamanho na frente, esquema, sequência, sala e geração; resposta fora do pedido em voo derruba o processo.
- Limites: 512 KiB por pedido, 4 MiB por resposta.
- Nenhuma variável do serviço no processo filho (`kernelProcessEnvironment()`). Código de aluno e renderizador nunca entram nele.
- Processo travado é morto: a sala travada acaba por orçamento e as vizinhas perdem o processo. Resposta tardia não existe.

**Comandos.**
- Comando com geração, dono e vaga conferidos.
- Comando de quem saiu é recusado. Como na sala local, a vaga vale até a saída ser aceita no kernel.
- Ação fora das regras: `RULES_INVALID`. Mensagem fora do protocolo: `PROTOCOL_MISMATCH`.
- Reenvio do mesmo `operationId` não duplica.

**Projeção e envio.**
- Projeção por destinatário (`createRecipientSnapshot`): o estado privado de uma vaga nunca vai a outra.
- O frame autoritativo bruto fica no processo do kernel.
- Envio no ritmo dos deltas (15 Hz). Efeito ou resultado próprio sai na hora.

**Pausa, recomeço e fim.**
- Pausa e recomeço pelo anfitrião.
- Pausada, a sala só não anda: o movimento guarda o último pedido e a ação espera na fila limitada (`maxPendingCommandsPerRoom`), sem derrubar ninguém. A mesma regra fixada na 4.1.
- O recomeço volta ao lobby com quem estava.

**Começo e entrada no meio.**
- Começar exige o mínimo de jogadores e todos prontos.
- Quem entra no meio espera a janela segura do kernel (`ADMISSION_PENDING`).
- Não existe socket de observador.

**Queda e volta.**
- Queda sem consentimento guarda lugar e época pelo prazo de reconexão.
- A volta passa de novo pela reserva da borda, que conserva lugar e época.
- Uma varredura tira do kernel quem não volta, ou quem pediu o lugar e nunca conectou.

**Orçamentos.**
- 30 controles por segundo (rajada de 10).
- 5 ações ou comandos por segundo (rajada de 5).
- 4 KiB por mensagem (acima disso, o transporte derruba só aquela conexão).
- Saída da sala: 256 KiB/s (rajada de 512 KiB).
- Cliente com a fila de envio acima de 256 KiB não recebe estado novo; lento por mais de 5 s, sai.

**Fim limpo.**
- Fim pedido por quem hospeda, sala vazia por 2 min, lobby parado por 5 min ou falha do kernel: o tick para, a rodada sai do kernel, todos saem, slot e vaga de anfitrião voltam.
- O desligamento do serviço fecha cada sala no banco.

**Matchmaking.** O matchmaking público do Colyseus fica sem nenhum método e sem CORS aberto. A sala só nasce pelo `RoomGateway`, com o runtime montado e um segredo de criação de uso único.

**Protocolo.** O protocolo da sala mora em `@sistemazero/multiplayer-client/room-protocol`, o mesmo para o servidor e o anfitrião do navegador (MP-21). Nenhum campo de vaga, época, semente, regra ou kernel vem do cliente.

## Paridade com a sala local

`tests/integration/local-room-parity.test.ts`: a mesma sequência de controles, ações, saída e volta de jogador na sala local do Estúdio (`createLocalRoom`, rede ideal) e na autoridade do servidor (pelo processo real do kernel), por 150 ticks em três cenários:

- cooperação 2D;
- turnos com cartas ocultas;
- ação competitiva 3D com rebobinar.

Nos três, o frame entregue ao kernel e o estado público e privado de cada vaga são iguais tick a tick. A comparação é feita no teste, sem o serviço importar o Estúdio.

Uma diferença que existia foi achada pelo teste e alinhada: a sala do servidor recusava o controle de quem tinha pedido para sair antes de a saída valer no kernel. A sala local aceita até o tick da saída; agora as duas fazem igual.

## Defeito achado no CI e corrigido pela causa

Fechar a sala no meio de um tick recusava o descarte da rodada como chamada em voo. O pool liberava a vaga, mas a sessão continuava no processo do kernel. Depois de oito sobras, o processo lotava e a partida seguinte não abria.

O teste dos cem ciclos achou na rodada 47950904422, perto do ciclo 90. Nas rodadas anteriores tinha passado, porque a colisão depende do momento do fechamento.

O teste novo do pool (`descartar com um passo em voo…`) reproduz de forma determinística: reprovou com `CAPACITY_REACHED` antes da correção (commit da correção: `43d8931a57`). Agora o descarte espera o passo em voo e só então tira a sessão.

## Provas

**Locais** (um arquivo por processo, Bun 1.3.11, sem banco):

| Arquivo | Resultado |
| --- | --- |
| `tests/unit/room-authority.test.ts` | 8 de 8 |
| `tests/integration/kernel-pool.test.ts` | 10 de 10 |
| `tests/integration/local-room-parity.test.ts` | 4 de 4 |
| `tests/unit/room-protocol-budget.test.ts` | 7 de 7 |
| `tests/unit/http-api.test.ts` | 10 de 10 |

**Com banco, Redis, Colyseus e kernel reais** (workflow só de QA, commit fora da branch):

- `tests/integration/authoritative-room.test.ts`:
  - quatro jogadores, quinto recusado;
  - o servidor decide a coleta;
  - recusas do que o cliente inventa;
  - reconexão dentro do prazo e saída de quem não volta;
  - pausa e retomada;
  - recomeço com a partida rodando;
  - posse tomada por outra geração;
  - reserva de uso único e só de quem recebeu;
  - kernel e regras divergentes;
  - fonte de produção recusando;
  - três salas simultâneas (cooperação, turnos com cartas ocultas, ação 3D);
  - mensagem acima do teto;
  - cem ciclos sem sobrar sala, processo, lugar ou slot.
- Rodadas:
  - `47948897013`: sala verde, tipos vermelhos;
  - `47949532350`: sala verde, tipos vermelhos;
  - `47950164313`: verde;
  - `47950904422`: cem ciclos vermelho, o defeito acima;
  - `47951656795`: verde, 78 de 78, tipos verdes.

**CI completo no código exato** `43d8931a57`: resultado na seção seguinte.

## CI completo

**Run `47952115639`** (ref `qa/multiplayer-etapa6-2-g`, `43d8931a57`): terminou como cancelada, sem prova do serviço de salas.
- O job `studio-e2e-firefox` estourou o limite de 20 min no passo com WebGL. É o problema que o lote 4.1 corrige com o job próprio `studio-e2e-firefox-webgl`, ainda fora desta base.
- O job `ci` falhou nos testes do `community-kids`, de outra frente, já na base. Essa falha pulou os passos seguintes, inclusive o do Multiplayer.

**Run `47957754146`** (ref `qa/multiplayer-etapa6-2-h`): o mesmo código mais um commit só de QA. Nele, o passo "Testes dos pacotes web e serviços" tem `continue-on-error`, para as falhas de outras frentes não pularem os passos do Multiplayer.
- **Verde:**
  - os quatro grupos de tipos;
  - os cinco jobs de e2e do Estúdio (Firefox inclusive);
  - Molda Cenários, Kids, kernel Multiplayer, Python, armazenamento, Arquipélago e desktop;
  - "Multiplayer (kernel, regras, cliente e paridade)";
  - **"Multiplayer (serviço de salas, banco e transporte reais)": 95 de 95, sem pular nenhum.**
- **Vermelho, fora deste lote** (o lote só mexe em `packages/multiplayer` e `packages/multiplayer-client`):
  - "Testes DB members (Postgres real)": Ajuda do Pinta, Pinta causal, adoção do Pinta, reconciliação do gravador, oportunidades de missão e leitor do Estúdio;
  - no passo dos pacotes (sem bloquear): `community-kids` e um teste de moderação do Hub no Admin.

## Revisão independente (07/12/2026)

Dez achados e quatro dúvidas. Cada um foi conferido no código e todos se confirmaram. O teste veio antes da correção.

**Onde a falha foi registrada:**
- Os testes que rodam aqui (autoridade, pool, paridade e posse) falharam localmente antes da correção.
- Os que precisam de banco e Colyseus falharam em rodadas só de QA sobre o código sem correção:
  - `47971696397`: posse e achado 4. O arquivo da sala tinha caracteres de controle, introduzidos por mim e corrigidos em `29c16f30e5`.
  - `47972586375`: os doze testes de achado falham; o 13º é a prova da fila do socket, que passa.

| Achado | Teste que reproduz | Correção |
| --- | --- | --- |
| 1 (ALTA): troca de ocupante herdava estado privado, controle e época | `room-authority-review.test.ts` (troca de ocupante) `88c4a5f771`; `room-review.test.ts` (achado 1) `a8100ff401` | `781d4ed6aa` (ocupante com identidade na autoridade), `245d483b9f` (sala: ocupante = perfil + época do banco; entrega e ação só para o dono da vaga no kernel; a varredura compara a identidade) |
| 2 (MÉDIA): entrada ou saída durante o começo | `room-authority-review.test.ts` (começo) `88c4a5f771` | `781d4ed6aa` (janela `starting`: saída vira `player-left`, entrada vai para a janela segura) |
| 3 (MÉDIA): posse com o banco fora | `room-lease.test.ts` (pendurado e recusando) `a8100ff401`; `lease-guard.test.ts` `1af133fd00` | `1af133fd00` (`LeaseGuard`: instante de antes do pedido, uma renovação em voo; prazos do cliente do banco), `245d483b9f` (tick e manutenção conferem a posse) |
| 4 (MÉDIA): sala aberta sem dono nunca fechava; reabria na mesma geração; falha depois de abrir | `tests/db/room-owner.test.ts` `a8100ff401` | `f76034de5f` (varredura fecha a posse vencida como `owner-lost`; só a reserva nova abre; falha da montagem fecha na hora) |
| 5 (MÉDIA): `POST /connect` não idempotente | `room-review.test.ts` (achado 5) `a8100ff401` | `245d483b9f` (uma reserva de socket por pessoa, reaproveitada por 8 s; o socket consome a reserva válida dessa pessoa) |
| 6 (BAIXA): queda tardia marcava como caído quem já voltou | `room-review.test.ts` (achado 6) `a8100ff401` | `245d483b9f` (gravações do lugar em fila, com conferência da conexão; a queda não marca quem tem volta em andamento) |
| 7 (BAIXA): saída durante o recomeço | `room-authority-review.test.ts` (recomeço) `88c4a5f771` | `781d4ed6aa` (janela `restarting`; quem pediu para sair sai da lista) |
| 8 (BAIXA): sessão esquecida no processo | `kernel-pool.test.ts` (pedido que não cabe no quadro, mais o teste fortalecido do frame fora do formato) `4c937bc904` | `efd23274df` (com o processo de pé, a sessão sai pelo descarte) |
| 9 (BAIXA): erro de banco engolido na saída e na queda | `room-review.test.ts` (achado 9) `a8100ff401` | `245d483b9f` (erro registrado e nova tentativa; a varredura grava a queda perdida) |
| 10 (BAIXA): `CAPACITY_REACHED` no começo encerrava a sala; recomeço recusado como `STALE_GENERATION` | `room-authority-review.test.ts` (capacidade e passo em voo) `88c4a5f771`; `room-review.test.ts` (achado 10) `a8100ff401` | `781d4ed6aa` (operações em fila, sem recusa por ocupada; abertura recusada deixa a sala no lobby), `245d483b9f` (sem rodada aberta, só o pedido é recusado) |

**Dúvidas:**
- **`markRunning` falhando depois do começo:** era real. Teste em `room-review.test.ts` (`a8100ff401`). Agora a sala grava "partida rodando" antes de abrir a rodada; sem a gravação, recusa `SERVICE_UNAVAILABLE` sem partida pela metade (`245d483b9f`).
- **Fila de envio do socket:** `client.ref.ws.getBufferedAmount()` existe no Bun 1.3.11 com o Colyseus 0.18.30. A prova com a sala de verdade está em `room-review.test.ts`.
- **Estado maior que a rajada de saída:** ficava parado em silêncio. Agora acaba a sala por `RUNTIME_BUDGET_EXCEEDED` (`planDelivery`, teste em `room-protocol-budget.test.ts`, `245d483b9f`).
- **Corpo HTTP:** o servidor do Colyseus aceita corpos grandes e o serviço lia tudo antes de medir. Agora lê em pedaços e para em 4 KiB. O corpo sem fim responde 422 sem esperar (`3b2d193430`, teste em `room-review.test.ts`).

**Lacuna da paridade (`c7ac629155`):**
- O cenário híbrido joga a fase de turnos ("passar a vez" e fim de vez pelo relógio da sala) e depois a ação.
- A cooperação 2D ganhou uma rajada de 40 ações num tick: as duas salas aceitam 32 e recusam 8.
- Os quatro cenários pausam dez passos e retomam.
- **Controle e ação durante a pausa** (depois do merge `45c80391c1`, que trouxe a regra da 4.1 para a sala local):
  - A cada passo pausado, cada jogador manda um controle diferente às duas salas, e o jogador 2 manda uma ação no meio.
  - Nas duas salas vale o último pedido: o frame da retomada leva o último controle de cada jogador, e algum controle anterior da pausa era diferente dele.
  - A ação entra no primeiro frame depois da pausa.
  - Frames e estados continuam iguais tick a tick nos quatro cenários. A sala do servidor já seguia a regra, sem divergência a corrigir.

**Provas da revisão:**
- Locais, sem banco: autoridade 8/8, revisão da autoridade 5/5, guarda da posse 4/4, protocolo e orçamentos 8/8, HTTP 10/10, pool 11/11, paridade 5/5.
- QA com banco real: `47973194894` (duas falhas de teste meu: a conta da varredura olhava o banco compartilhado e o ajudante não repassava as opções do kernel, corrigidas em `3dbaddc272`) e `47973743106`, verde, 103 de 103, tipos verdes.
- **CI completo** (variante de QA, com o passo dos pacotes sem bloquear o Multiplayer): run `47974238733`, sobre `3dbaddc272`.
  - Verde: os quatro grupos de tipos, os cinco jobs de e2e do Estúdio (Firefox inclusive), Molda Cenários, Kids, kernel, Python, armazenamento, Arquipélago, desktop e imagem do Members.
  - "Multiplayer (serviço de salas, banco e transporte reais)": 120 de 120, sem pular nenhum.
  - Vermelho, fora deste lote, já na base `cb537dd03e`: "Testes DB members" (Pinta, gravador, missões, leitor e escritor do Estúdio, paleta e `parent_controls`).

## O que ficou aberto

- **Publicação resolvida de verdade:** 6.4. Até lá, a fonte de regras de produção recusa tudo e nenhuma sala abre fora dos testes.
- **Borda e WSS:** 6.3.
- **Journal e checkpoint duráveis:** 6.5. Hoje um processo do kernel morto acaba as salas dele, sem recuperação.
- **Várias réplicas e Redis em produção:** 6.6. Até lá, a sala roda no processo que criou a reserva (presença e driver locais do Colyseus).
- **Direitos de verdade:** a regra continua `ConstructionTeamPolicy`, só a equipe.
- **Cliente lento:** provado só no orçamento (teste unitário com a fila simulada). O socket do Bun não deixa forçar uma fila cheia num teste com o SDK.
- **Prazos do kernel, decisão para ela:** o plano escrito pede um "deadline externo de 100 ms" na sala online. Segui a decisão de 06/12 para a sala local: 100 ms de trabalho medido e o relógio de parede só para a chamada travada (2 s). O recibo do relógio dizia que "os 100 ms do servidor online não mudam"; o limite de 100 ms continua, contado como trabalho. Se ela quiser 100 ms de parede no servidor, é uma linha em `watchdog.ts`. O teste de paridade passa a acusar a diferença com a sala local.
- **Ordem dos testes:** os testes negativos do núcleo (pool e autoridade) foram escritos junto com o código, não antes. A correção do descarte em voo foi feita com o teste antes.

## O que a 6.3 (borda e WSS) reaproveita

- `POST /v1/rooms/:id/connect`, que já troca a reserva da borda pela reserva de socket. A borda só precisa repassar o upgrade do WebSocket ao serviço (`/:processId/:roomId?sessionId=…`) e a rota HTTP com a identidade.
- Todas as rotas do serviço já moram no mesmo servidor e na mesma porta do Colyseus.
- Os códigos de fechamento da sala (`ROOM_CLOSE_CODES`) e as recusas tipadas, para a borda e o cliente.
